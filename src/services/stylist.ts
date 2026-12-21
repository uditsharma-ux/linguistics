/**
 * Orchestrates the live styling flow against the Zustand store:
 *   user message  → style context → outfit → assistant reply + OutfitCanvas
 *   uploaded image → image analysis → outfit → assistant reply + OutfitCanvas
 * Context accumulates across messages. Failures land in `aiError` (with retry).
 */
import { useAtelierStore } from '../store/atelierStore';
import type { ConversationMessage, UploadedImage } from '../store/atelierStore';
import { AIServiceError, type StyleContext } from '../types/ai';
import { requestImageAnalysis, requestOutfit, requestStyleContext } from './stylingClient';
import { userMessageFor } from './stylingErrors';
import { getWardrobe } from './wardrobe';

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const unique = (xs: string[]): string[] => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];

/** Newer non-null values win; list fields accumulate. */
export function mergeStyleContext(prev: StyleContext | null, next: StyleContext): StyleContext {
  if (!prev) return next;
  return {
    occasion: next.occasion ?? prev.occasion,
    mood: next.mood ?? prev.mood,
    bodyType: next.bodyType ?? prev.bodyType,
    season: next.season ?? prev.season,
    formality: next.formality ?? prev.formality,
    colorPreferences: unique([...prev.colorPreferences, ...next.colorPreferences]),
    constraints: unique([...prev.constraints, ...next.constraints]),
    summary: next.summary || prev.summary,
  };
}

function say(content: string, contextBox?: string): void {
  const message: ConversationMessage = {
    id: newId(),
    role: 'assistant',
    content,
    contextBox,
    timestamp: new Date(),
  };
  useAtelierStore.getState().addMessage(message);
}

let lastAction: (() => Promise<void>) | null = null;

/** Runs `work` with typing-indicator + error bookkeeping. Never throws. */
async function run(work: () => Promise<void>, retry: () => Promise<void>): Promise<void> {
  const store = useAtelierStore.getState();
  lastAction = retry;
  store.setAiError(null);
  store.beginRequest();
  try {
    await work();
    lastAction = null;
  } catch (cause) {
    const error =
      cause instanceof AIServiceError ? cause : new AIServiceError('unknown', 'Unexpected error.', { cause });
    if (error.code === 'refusal') {
      // Server-side refusal fallback: surface as the stylist's reply.
      say(userMessageFor(error));
      lastAction = null;
    } else {
      useAtelierStore.getState().setAiError({
        code: error.code,
        message: userMessageFor(error),
        retryable: error.retryable || error.code === 'invalid_response',
      });
    }
  } finally {
    useAtelierStore.getState().endRequest();
  }
}

async function composeOutfit(context: StyleContext): Promise<void> {
  const outfit = await requestOutfit(context, getWardrobe());
  const store = useAtelierStore.getState();
  store.addOutfitResult(outfit);
  store.setSelectedOutfitId(outfit.id);
  say(`${outfit.title} — ${outfit.description} ${outfit.rationale}`, context.summary || outfit.category);
}

/** Call after the user's message has been added to the store. */
export function handleUserMessage(content: string): Promise<void> {
  const retry = () => handleUserMessage(content);
  return run(async () => {
    const fresh = await requestStyleContext(content);
    const merged = mergeStyleContext(useAtelierStore.getState().styleContext, fresh);
    useAtelierStore.getState().setStyleContext(merged);
    await composeOutfit(merged);
  }, retry);
}

/** Call after the image has been added to the store. */
export function handleImageUpload(image: UploadedImage): Promise<void> {
  const retry = () => handleImageUpload(image);
  return run(async () => {
    const analysis = await requestImageAnalysis(image.url);
    const merged = mergeStyleContext(useAtelierStore.getState().styleContext, analysis.context);
    useAtelierStore.getState().setStyleContext(merged);
    const pieces = analysis.garments.map((g) => `${g.color} ${g.name}`.trim()).join(', ');
    say(
      `${analysis.styleInsights}${pieces ? ` I see: ${pieces}.` : ''}`,
      analysis.colors.length ? `Palette · ${analysis.colors.join(', ')}` : undefined,
    );
    await composeOutfit(merged);
  }, retry);
}

/** Manual "generate outfit" from the accumulated context. */
export function generateOutfitFromContext(): Promise<void> {
  return run(async () => {
    const context = useAtelierStore.getState().styleContext;
    if (!context) {
      throw new AIServiceError('invalid_input', 'Tell your stylist about the occasion first.');
    }
    await composeOutfit(context);
  }, generateOutfitFromContext);
}

/** Re-runs the action that last failed. */
export function retryLastAction(): Promise<void> {
  return lastAction ? lastAction() : Promise.resolve();
}
