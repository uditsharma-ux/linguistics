/**
 * Styling service: the three AI entry points used by the Atelier.
 *
 * Each call uses structured outputs (JSON schema) so Claude's reply is
 * machine-parseable, then validates it with a type guard before returning.
 * Server-side refusal fallback is enabled ("default" routing) so a policy
 * decline on the primary model is retried on a fallback model in the same call.
 */
import type Anthropic from '@anthropic-ai/sdk';
import {
  AIServiceError,
  type GarmentCard,
  type ImageAnalysis,
  type OutfitRecommendation,
  type RecommendationExplanation,
  type Season,
  type StyleContext,
} from '../../types/ai.js';
import {
  describeWardrobe,
  rankByWardrobe,
  type WardrobeProfile,
} from '../recommendation/personalization.js';
import { DEFAULT_MODEL, getAnthropicClient, toAIServiceError } from './client.js';

const FALLBACK_BETA = 'server-side-fallback-2026-07-01';
const MAX_INPUT_CHARS = 8_000;

export const EDITORIAL_VOICE = `You are the stylist behind LINGUISTICS, an editorial fashion atelier.
Voice: calm, precise, quietly confident — like a fashion editor writing a caption, never a salesperson.
Avoid exclamation marks, emoji, and filler. Never comment negatively on anyone's body; describe fit and proportion neutrally.`;

/* ---------------------------------------------------------------- schemas */

const nullableString = { type: ['string', 'null'] } as const;

const STYLE_CONTEXT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'occasion', 'mood', 'bodyType', 'season', 'formality',
    'colorPreferences', 'constraints', 'summary',
  ],
  properties: {
    occasion: nullableString,
    mood: nullableString,
    bodyType: nullableString,
    season: { type: ['string', 'null'], enum: ['spring', 'summer', 'autumn', 'winter', 'any', null] },
    formality: {
      type: ['string', 'null'],
      enum: ['casual', 'smart-casual', 'business', 'formal', 'black-tie', null],
    },
    colorPreferences: { type: 'array', items: { type: 'string' } },
    constraints: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
} as const;

const IMAGE_ANALYSIS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['garments', 'colors', 'styleInsights', 'context'],
  properties: {
    garments: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['type', 'name', 'color', 'details'],
        properties: {
          type: { type: 'string' },
          name: { type: 'string' },
          color: { type: 'string' },
          details: { type: 'string' },
        },
      },
    },
    colors: { type: 'array', items: { type: 'string' } },
    styleInsights: { type: 'string' },
    context: STYLE_CONTEXT_SCHEMA,
  },
} as const;

const OUTFIT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['category', 'title', 'description', 'garmentIds', 'garmentNotes', 'rationale'],
  properties: {
    category: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    garmentIds: { type: 'array', items: { type: 'string' } },
    garmentNotes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'why'],
        properties: { id: { type: 'string' }, why: { type: 'string' } },
      },
    },
    rationale: { type: 'string' },
  },
} as const;

const EXPLANATION_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['why'],
  properties: { why: { type: 'string' } },
} as const;

/* ------------------------------------------------------------ type guards */

const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter', 'any'];
const FORMALITIES = ['casual', 'smart-casual', 'business', 'formal', 'black-tie'] as const;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
const isStringOrNull = (v: unknown): v is string | null => v === null || typeof v === 'string';
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

export function isStyleContext(v: unknown): v is StyleContext {
  return (
    isRecord(v) &&
    isStringOrNull(v.occasion) &&
    isStringOrNull(v.mood) &&
    isStringOrNull(v.bodyType) &&
    (v.season === null || SEASONS.includes(v.season as Season)) &&
    (v.formality === null || (FORMALITIES as readonly unknown[]).includes(v.formality)) &&
    isStringArray(v.colorPreferences) &&
    isStringArray(v.constraints) &&
    typeof v.summary === 'string'
  );
}

export function isImageAnalysis(v: unknown): v is ImageAnalysis {
  return (
    isRecord(v) &&
    Array.isArray(v.garments) &&
    v.garments.every(
      (g) =>
        isRecord(g) &&
        typeof g.type === 'string' &&
        typeof g.name === 'string' &&
        typeof g.color === 'string' &&
        typeof g.details === 'string',
    ) &&
    isStringArray(v.colors) &&
    typeof v.styleInsights === 'string' &&
    isStyleContext(v.context)
  );
}

interface RawOutfit {
  category: string
  title: string
  description: string
  garmentIds: string[]
  garmentNotes: { id: string; why: string }[]
  rationale: string
}

export function isRawOutfit(v: unknown): v is RawOutfit {
  return (
    isRecord(v) &&
    typeof v.category === 'string' &&
    typeof v.title === 'string' &&
    typeof v.description === 'string' &&
    isStringArray(v.garmentIds) &&
    Array.isArray(v.garmentNotes) &&
    v.garmentNotes.every((n) => isRecord(n) && typeof n.id === 'string' && typeof n.why === 'string') &&
    typeof v.rationale === 'string'
  );
}

function isExplanation(v: unknown): v is { why: string } {
  return isRecord(v) && typeof v.why === 'string' && v.why.trim() !== '';
}

/* ---------------------------------------------------------------- helpers */

export async function requestJSON(
  system: string,
  userContent: string | Anthropic.Beta.BetaContentBlockParam[],
  schema: Record<string, unknown>,
  maxTokens: number,
): Promise<unknown> {
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await getAnthropicClient().beta.messages.create({
      model: DEFAULT_MODEL,
      max_tokens: maxTokens,
      betas: [FALLBACK_BETA],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
      system,
      messages: [{ role: 'user', content: userContent }],
    });
  } catch (error) {
    throw toAIServiceError(error);
  }

  if (response.stop_reason === 'refusal') {
    throw new AIServiceError('refusal', 'The stylist declined this request.');
  }
  if (response.stop_reason === 'max_tokens') {
    throw new AIServiceError('invalid_response', 'The styling response was cut off.', {
      retryable: true,
    });
  }

  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');

  try {
    return JSON.parse(text) as unknown;
  } catch (cause) {
    throw new AIServiceError('invalid_response', 'The styling response was not valid JSON.', { cause });
  }
}

export function requireInput(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new AIServiceError('invalid_input', `${label} must not be empty.`);
  if (trimmed.length > MAX_INPUT_CHARS) {
    throw new AIServiceError('invalid_input', `${label} exceeds ${MAX_INPUT_CHARS} characters.`);
  }
  return trimmed;
}

export function newId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  return c?.randomUUID ? c.randomUUID() : `outfit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/* --------------------------------------------------------------- services */

/** Extracts occasion, mood, body type, season and constraints from free text. */
export async function analyzeStyleContext(userInput: string): Promise<StyleContext> {
  const input = requireInput(userInput, 'User input');
  const system = `${EDITORIAL_VOICE}

Task: read the client's message and extract their styling context.
Use null for anything not stated or clearly implied — do not invent details.
bodyType should only restate how the client describes themselves, in neutral terms.
summary is 2-4 words joined by " · ", e.g. "Evening · Intimate · Autumn".`;

  const parsed = await requestJSON(system, `<client_message>\n${input}\n</client_message>`, STYLE_CONTEXT_SCHEMA, 2_000);
  if (!isStyleContext(parsed)) {
    throw new AIServiceError('invalid_response', 'Style context response did not match the expected shape.');
  }
  return parsed;
}

const IMAGE_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;
type ImageMediaType = (typeof IMAGE_MEDIA_TYPES)[number];

function imageBlock(imageUrl: string): Anthropic.Beta.BetaImageBlockParam {
  const data = /^data:([^;,]+);base64,(.+)$/s.exec(imageUrl);
  if (data) {
    const mediaType = data[1];
    if (!(IMAGE_MEDIA_TYPES as readonly string[]).includes(mediaType)) {
      throw new AIServiceError('invalid_input', 'Image must be JPG, PNG, GIF or WebP.');
    }
    return {
      type: 'image',
      source: { type: 'base64', media_type: mediaType as ImageMediaType, data: data[2] },
    };
  }
  if (/^https:\/\//i.test(imageUrl)) {
    return { type: 'image', source: { type: 'url', url: imageUrl } };
  }
  throw new AIServiceError('invalid_input', 'Image must be a base64 data URL or an https URL.');
}

/**
 * Reads an uploaded outfit photo: garments, colours, style insights and the
 * styling context they imply (which feeds generateOutfitRecommendation).
 */
export async function analyzeOutfitFromImage(imageUrl: string): Promise<ImageAnalysis> {
  const block = imageBlock(imageUrl.trim());
  const system = `${EDITORIAL_VOICE}

Task: study the outfit or garments in the image. List each visible garment (type such as "Base Layer", "Layer", "Bottom", "Shoes", "Accessory"; a short name; its colour; one line of detail on fabric or cut).
colors lists the dominant palette. styleInsights is 1-2 sentences on the style direction.
context is the styling context the look suggests (occasion, mood, season, formality, colour preferences); use null where the image gives no signal. Do not identify or describe any person beyond their clothing.`;

  const parsed = await requestJSON(
    system,
    [block, { type: 'text', text: 'Analyze the outfit in this image.' }],
    IMAGE_ANALYSIS_SCHEMA,
    3_000,
  );
  if (!isImageAnalysis(parsed)) {
    throw new AIServiceError('invalid_response', 'Image analysis response did not match the expected shape.');
  }
  return parsed;
}

/** Builds an outfit from the given wardrobe, with an editorial rationale. */
export interface OutfitOptions {
  /** Hard ceiling for the total of the chosen pieces, in rupees. */
  budgetInr?: number
  /** Garment ids that must appear in the outfit (pieces the user locked). */
  mustInclude?: string[]
}

export async function generateOutfitRecommendation(
  context: StyleContext,
  wardrobe: GarmentCard[],
  profile?: WardrobeProfile,
  options: OutfitOptions = {},
): Promise<OutfitRecommendation> {
  if (wardrobe.length === 0) {
    throw new AIServiceError('invalid_input', 'Wardrobe must contain at least one garment.');
  }

  const system = `${EDITORIAL_VOICE}

Task: compose one outfit for the client using ONLY garments from the wardrobe provided, referenced by id.
Choose 2-6 pieces that work together for the context. For each chosen piece, write a one-sentence "why".
category: 2-4 words joined by " · ". title: an evocative 2-3 word name. description: one sentence.
rationale: 2-3 sentences on why the pieces work together for this occasion and mood.
If a <wardrobe_profile> is given, it summarises what the client already owns: favour pieces that complement it
(echo its recurring colours, build on its neutral bases, respect its layering habit) without repeating a look verbatim.
If <hard_constraints> are given they are rules, not preferences. A complete outfit is either one dress, or one top plus one bottom, plus exactly one pair of shoes;
add at most one layer and at most one accessory. Prices appear in each piece's specifications; the sum of the chosen pieces must not exceed the budget.
Every id in must_include must be in the outfit. Base each "why" only on facts present in the piece's type, name and specifications; do not invent fabric or fit details.`;

  const ranked = profile ? rankByWardrobe(wardrobe, profile) : wardrobe;
  const wardrobeForPrompt = ranked.map(({ id, type, name, specifications }) => ({ id, type, name, specifications }));
  const profileSummary = profile ? describeWardrobe(profile) : '';
  const hard: string[] = [];
  if (options.budgetInr !== undefined) hard.push(`budget_inr: ${Math.round(options.budgetInr)}`);
  if (options.mustInclude?.length) hard.push(`must_include: ${JSON.stringify(options.mustInclude)}`);
  const user =
    `<style_context>\n${JSON.stringify(context)}\n</style_context>\n` +
    (hard.length ? `<hard_constraints>\n${hard.join('\n')}\n</hard_constraints>\n` : '') +
    (profileSummary ? `<wardrobe_profile>\n${profileSummary}\n</wardrobe_profile>\n` : '') +
    `<wardrobe>\n${JSON.stringify(wardrobeForPrompt)}\n</wardrobe>`;

  const parsed = await requestJSON(system, user, OUTFIT_SCHEMA, 4_000);
  if (!isRawOutfit(parsed)) {
    throw new AIServiceError('invalid_response', 'Outfit response did not match the expected shape.');
  }

  const byId = new Map(wardrobe.map((g) => [g.id, g]));
  const notes = new Map(parsed.garmentNotes.map((n) => [n.id, n.why]));
  const garments: GarmentCard[] = [];
  for (const id of parsed.garmentIds) {
    const garment = byId.get(id);
    if (!garment) continue; // drop hallucinated ids
    garments.push({ ...garment, why: notes.get(id) ?? garment.why });
  }
  if (garments.length === 0) {
    throw new AIServiceError('invalid_response', 'Outfit referenced no garments from the wardrobe.');
  }

  return {
    id: newId(),
    category: parsed.category,
    title: parsed.title,
    description: parsed.description,
    garments,
    rationale: parsed.rationale,
    createdAt: new Date(),
  };
}

/** Writes a short editorial "why" for a single garment. */
export async function explainRecommendation(
  garment: GarmentCard,
  context?: StyleContext,
): Promise<RecommendationExplanation> {
  const system = `${EDITORIAL_VOICE}

Task: in 1-2 sentences, explain why this garment is a considered choice — fabric, proportion, colour, versatility.
Return it in the "why" field.`;

  const { id, type, name, specifications } = garment;
  let user = `<garment>\n${JSON.stringify({ type, name, specifications })}\n</garment>`;
  if (context) user += `\n<style_context>\n${JSON.stringify(context)}\n</style_context>`;

  const parsed = await requestJSON(system, user, EXPLANATION_SCHEMA, 1_000);
  if (!isExplanation(parsed)) {
    throw new AIServiceError('invalid_response', 'Explanation response did not match the expected shape.');
  }
  return { garmentId: id, why: parsed.why.trim() };
}
