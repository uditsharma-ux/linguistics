/**
 * Server-side request handler for the styling API. Framework-agnostic: the Vite
 * dev middleware and the Vercel function both delegate here. It is the ONLY
 * place the browser's requests reach the Anthropic SDK, so ANTHROPIC_API_KEY
 * never enters the client bundle.
 */
import {
  analyzeOutfitFromImage,
  analyzeStyleContext,
  generateOutfitRecommendation,
} from '../lib/anthropic/styling';
import { toAIServiceError } from '../lib/anthropic/client';
import { AIServiceError, type AIErrorCode, type StyleContext } from '../types/ai';
import type { GarmentCard } from '../store/atelierStore';
import { generateDemoStyleContext, generateDemoOutfitResult } from '../lib/demo/demoOutfits';

export type StylingAction = 'analyze' | 'image' | 'outfit';
export const STYLING_ACTIONS: readonly StylingAction[] = ['analyze', 'image', 'outfit'];

export interface StylingApiResponse {
  status: number;
  body: unknown;
}

export interface StylingErrorBody {
  error: { code: AIErrorCode; message: string; retryable: boolean };
}

const STATUS_BY_CODE: Record<AIErrorCode, number> = {
  missing_api_key: 500,
  authentication: 401,
  rate_limit: 429,
  timeout: 504,
  connection: 502,
  refusal: 422,
  invalid_response: 502,
  invalid_input: 400,
  api_error: 502,
  unknown: 500,
};

function errorResponse(error: AIServiceError): StylingApiResponse {
  const status = error.code === 'api_error' && error.status ? error.status : STATUS_BY_CODE[error.code];
  const body: StylingErrorBody = {
    error: { code: error.code, message: error.message, retryable: error.retryable },
  };
  return { status, body };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function isGarment(v: unknown): v is GarmentCard {
  return (
    isRecord(v) &&
    typeof v.id === 'string' &&
    typeof v.type === 'string' &&
    typeof v.name === 'string' &&
    typeof v.specifications === 'string' &&
    typeof v.why === 'string'
  );
}

function requireString(body: unknown, key: string): string {
  const value = isRecord(body) ? body[key] : undefined;
  if (typeof value !== 'string') {
    throw new AIServiceError('invalid_input', `"${key}" must be a string.`);
  }
  return value;
}

const isApiKeySet = (): boolean => {
  return typeof process.env.ANTHROPIC_API_KEY === 'string' && process.env.ANTHROPIC_API_KEY.trim().length > 0;
};

export async function handleStylingRequest(action: string, body: unknown): Promise<StylingApiResponse> {
  try {
    const demoMode = !isApiKeySet();

    switch (action) {
      case 'analyze': {
        const message = requireString(body, 'message');
        const context = demoMode
          ? generateDemoStyleContext(message)
          : await analyzeStyleContext(message);
        return { status: 200, body: { context, demoMode } };
      }
      case 'image': {
        const imageUrl = requireString(body, 'imageUrl');
        if (demoMode) {
          return { status: 200, body: {
            analysis: {
              garments: [
                { type: 'Top', name: 'Blazer', color: 'Black', details: 'Professional tailored piece' }
              ],
              colors: ['Black', 'White', 'Gray'],
              styleInsights: 'Professional, minimalist aesthetic.',
              context: generateDemoStyleContext('professional'),
            },
            demoMode: true,
          }};
        }
        return { status: 200, body: { analysis: await analyzeOutfitFromImage(imageUrl) } };
      }
      case 'outfit': {
        const b = isRecord(body) ? body : {};
        const wardrobe = b.wardrobe;
        if (!isRecord(b.context) || !Array.isArray(wardrobe) || !wardrobe.every(isGarment)) {
          throw new AIServiceError('invalid_input', 'Outfit request needs a context and a wardrobe.');
        }
        const context = b.context as unknown as StyleContext;
        const outfit = demoMode
          ? generateDemoOutfitResult(context)
          : await generateOutfitRecommendation(context, wardrobe);
        return { status: 200, body: { outfit, demoMode } };
      }
      default:
        return { status: 404, body: { error: { code: 'invalid_input', message: 'Unknown action.', retryable: false } } };
    }
  } catch (error) {
    return errorResponse(toAIServiceError(error));
  }
}
