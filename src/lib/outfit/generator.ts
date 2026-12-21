/**
 * Outfit composition engine.
 *
 * Pipeline: conversation messages → StyleContext (analyzeStyleContext) →
 * Claude composes a complete outfit (generateOutfitRecommendation) → parsed into
 * an OutfitResult → added to the Atelier store, where OutfitCanvas renders it.
 *
 * Like src/lib/anthropic, this must run server-side (it needs ANTHROPIC_API_KEY).
 */
import {
  AIServiceError,
  type GarmentCard,
  type OutfitRecommendation,
  type StyleContext,
} from '../../types/ai';
import { useAtelierStore, type ConversationMessage } from '../../store/atelierStore';
import {
  EDITORIAL_VOICE,
  analyzeStyleContext,
  newId,
  requestJSON,
} from '../anthropic/styling';

export { analyzeStyleContext };

const MAX_CONTEXT_MESSAGES = 6;
const MIN_GARMENTS = 2;
const MAX_GARMENTS = 6;

export const GARMENT_CATEGORIES = ['top', 'bottom', 'outerwear', 'dress', 'footwear', 'accessory'] as const;
export type GarmentCategory = (typeof GARMENT_CATEGORIES)[number];

const CATEGORY_LABEL: Record<GarmentCategory, string> = {
  top: 'Top',
  bottom: 'Bottom',
  outerwear: 'Layer',
  dress: 'Dress',
  footwear: 'Footwear',
  accessory: 'Accessory',
};

/** One garment as returned by Claude, before mapping to the store's GarmentCard. */
export interface RawGarment {
  category: GarmentCategory
  name: string
  color: string
  style: string
  occasionSuitability: string
  why: string
}

export interface RawComposedOutfit {
  category: string
  title: string
  description: string
  garments: RawGarment[]
  rationale: string
}

const OUTFIT_COMPOSITION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['category', 'title', 'description', 'garments', 'rationale'],
  properties: {
    category: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    garments: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['category', 'name', 'color', 'style', 'occasionSuitability', 'why'],
        properties: {
          category: { type: 'string', enum: [...GARMENT_CATEGORIES] },
          name: { type: 'string' },
          color: { type: 'string' },
          style: { type: 'string' },
          occasionSuitability: { type: 'string' },
          why: { type: 'string' },
        },
      },
    },
    rationale: { type: 'string' },
  },
} as const;

/* ------------------------------------------------------------ type guards */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isNonEmptyString = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

export function isRawGarment(v: unknown): v is RawGarment {
  return (
    isRecord(v) &&
    (GARMENT_CATEGORIES as readonly unknown[]).includes(v.category) &&
    isNonEmptyString(v.name) &&
    isNonEmptyString(v.color) &&
    isNonEmptyString(v.style) &&
    isNonEmptyString(v.occasionSuitability) &&
    isNonEmptyString(v.why)
  );
}

export function isRawComposedOutfit(v: unknown): v is RawComposedOutfit {
  return (
    isRecord(v) &&
    isNonEmptyString(v.category) &&
    isNonEmptyString(v.title) &&
    isNonEmptyString(v.description) &&
    isNonEmptyString(v.rationale) &&
    Array.isArray(v.garments) &&
    v.garments.every(isRawGarment)
  );
}

/* ---------------------------------------------------------------- context */

/**
 * Joins the most recent user messages into one block for context extraction.
 * Assistant turns are excluded so the stylist's own wording is not mistaken for
 * client preferences.
 */
export function collectUserContext(
  messages: Pick<ConversationMessage, 'role' | 'content'>[],
): string {
  return messages
    .filter((m) => m.role === 'user' && m.content.trim() !== '')
    .slice(-MAX_CONTEXT_MESSAGES)
    .map((m) => m.content.trim())
    .join('\n');
}

/** Extracts occasion, mood, style, body type, preferences and constraints from the conversation. */
export async function analyzeConversationContext(
  messages: Pick<ConversationMessage, 'role' | 'content'>[],
): Promise<StyleContext> {
  const text = collectUserContext(messages);
  if (!text) {
    throw new AIServiceError('invalid_input', 'There are no user messages to build an outfit from.');
  }
  return analyzeStyleContext(text);
}

/* ------------------------------------------------------------- generation */

/** Maps a parsed garment to the store's GarmentCard. */
export function toGarmentCard(g: RawGarment): GarmentCard {
  return {
    id: newId(),
    type: CATEGORY_LABEL[g.category],
    name: g.name.trim(),
    specifications: `${g.color.trim()} · ${g.style.trim()}`,
    why: `${g.why.trim()} ${g.occasionSuitability.trim()}`.trim(),
  };
}

/**
 * Asks Claude to compose a complete, cohesive outfit for the context and
 * parses the reply into an OutfitResult (id and createdAt assigned here).
 */
export async function generateOutfitRecommendation(
  context: StyleContext,
): Promise<OutfitRecommendation> {
  const system = `${EDITORIAL_VOICE}

Task: compose ONE complete, cohesive outfit for the client's context, e.g. a 3-piece summer outfit for a casual dinner with an effortless mood.
Choose ${MIN_GARMENTS}-${MAX_GARMENTS} garments covering the essentials (top and bottom, or a dress; add footwear, layers or accessories where they complete the look).
Respect every constraint and colour preference in the context. Palette, fabrics and formality must agree across pieces and suit the season.
For each garment give: category, name, color, style (cut/fabric), occasionSuitability (one short clause on where it works) and a one-sentence editorial "why".
outfit category: 2-4 words joined by " · ". title: an evocative 2-3 word name. description: one sentence.
rationale: 2-3 sentences on why the pieces work together for this occasion and mood.`;

  const user = `<style_context>\n${JSON.stringify(context)}\n</style_context>`;
  const parsed = await requestJSON(system, user, OUTFIT_COMPOSITION_SCHEMA, 4_000);

  if (!isRawComposedOutfit(parsed)) {
    throw new AIServiceError('invalid_response', 'Outfit response did not match the expected shape.');
  }
  if (parsed.garments.length < MIN_GARMENTS) {
    throw new AIServiceError('invalid_response', 'Outfit response contained too few garments.');
  }

  return {
    id: newId(),
    category: parsed.category.trim(),
    title: parsed.title.trim(),
    description: parsed.description.trim(),
    garments: parsed.garments.slice(0, MAX_GARMENTS).map(toGarmentCard),
    rationale: parsed.rationale.trim(),
    createdAt: new Date(),
  };
}

/**
 * End-to-end: reads the conversation (defaults to the store's), extracts
 * context, generates an outfit, adds it to the store and returns it.
 * OutfitCanvas subscribes to the store, so it displays the result immediately.
 */
export async function generateAndStoreOutfit(
  messages: Pick<ConversationMessage, 'role' | 'content'>[] = useAtelierStore.getState()
    .conversationMessages,
): Promise<OutfitRecommendation> {
  const context = await analyzeConversationContext(messages);
  const outfit = await generateOutfitRecommendation(context);
  useAtelierStore.getState().addOutfitResult(outfit);
  return outfit;
}
