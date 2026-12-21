/**
 * AI integration types for LINGUISTICS styling recommendations.
 *
 * Request/response shapes for the Claude API itself come from
 * `@anthropic-ai/sdk`; this file only defines the app-level domain types
 * that our service functions parse Claude's output into.
 */
import type { GarmentCard, OutfitResult } from '../store/atelierStore';

export type { GarmentCard, OutfitResult };

export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'any';

/** Structured context extracted from a user's free-form styling request. */
export interface StyleContext {
  occasion: string | null
  mood: string | null
  bodyType: string | null
  season: Season | null
  formality: 'casual' | 'smart-casual' | 'business' | 'formal' | 'black-tie' | null
  colorPreferences: string[]
  constraints: string[]
  /** Short editorial summary, e.g. "Evening · Intimate · Autumn". */
  summary: string
}

/** Result of analysing an uploaded outfit photo. */
export interface ImageAnalysis {
  garments: { type: string; name: string; color: string; details: string }[]
  colors: string[]
  styleInsights: string
  /** Styling context implied by the image; feeds outfit generation. */
  context: StyleContext
}

/** An outfit recommendation, aligned with the store's OutfitResult shape. */
export type OutfitRecommendation = OutfitResult;

/** Editorial explanation of why a garment was chosen. */
export interface RecommendationExplanation {
  garmentId: string
  why: string
}

export type AIErrorCode =
  | 'missing_api_key'
  | 'authentication'
  | 'rate_limit'
  | 'timeout'
  | 'connection'
  | 'refusal'
  | 'invalid_response'
  | 'invalid_input'
  | 'api_error'
  | 'unknown';

/** Normalised error thrown by every function in `src/lib/anthropic`. */
export class AIServiceError extends Error {
  readonly code: AIErrorCode;
  readonly status?: number;
  readonly retryable: boolean;
  readonly cause?: unknown;

  constructor(
    code: AIErrorCode,
    message: string,
    options: { status?: number; retryable?: boolean; cause?: unknown } = {},
  ) {
    super(message);
    this.name = 'AIServiceError';
    this.code = code;
    this.status = options.status;
    this.retryable = options.retryable ?? false;
    this.cause = options.cause;
  }
}

/** Discriminated result type for callers that prefer not to catch. */
export type AIResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: AIServiceError };
