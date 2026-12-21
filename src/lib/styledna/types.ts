/**
 * Style DNA domain types.
 *
 * Style DNA is exactly what the user has told us — nothing inferred. Every
 * field is a user selection from a fixed taxonomy, so every recommendation can
 * be traced back to a choice the user made and can change.
 */

export const SLOTS = ['top', 'bottom', 'dress', 'layer', 'shoes', 'accessory'] as const;
export type Slot = (typeof SLOTS)[number];

export const SLOT_LABEL: Record<Slot, string> = {
  top: 'Top',
  bottom: 'Bottom',
  dress: 'Dress',
  layer: 'Layer',
  shoes: 'Footwear',
  accessory: 'Accessory',
};

export const TONES = ['ivory', 'sand', 'noir', 'burgundy', 'indigo'] as const;
export type Tone = (typeof TONES)[number];

export const SILHOUETTES = ['tailored', 'fluid', 'voluminous'] as const;
export type Silhouette = (typeof SILHOUETTES)[number];

export const FITS = ['relaxed', 'regular', 'fitted'] as const;
export type Fit = (typeof FITS)[number];

export const OCCASIONS = ['work', 'evening', 'weekend', 'travel', 'celebration'] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const AESTHETICS = ['quiet-luxury', 'minimal', 'classic', 'edgy', 'romantic'] as const;
export type Aesthetic = (typeof AESTHETICS)[number];

/** What the user chose. Empty arrays mean "no preference" (the factor is skipped). */
export interface StyleDNA {
  palette: Tone[];
  silhouettes: Silhouette[];
  occasions: Occasion[];
  fit: Fit | null;
  aesthetics: Aesthetic[];
  /** Maximum total for one complete look, in Indian rupees. */
  budgetInr: number;
}

/** Shown until the user edits it; clearly labelled as a sample profile in the UI. */
export const DEFAULT_DNA: StyleDNA = {
  palette: ['ivory', 'noir', 'burgundy'],
  silhouettes: ['tailored', 'fluid'],
  occasions: ['evening'],
  fit: 'regular',
  aesthetics: ['quiet-luxury', 'romantic'],
  budgetInr: 12000,
};

export const BUDGET_MIN = 2000;
export const BUDGET_MAX = 25000;
export const BUDGET_STEP = 500;

/** A garment in the sample catalogue (or one the user owns). */
export interface Garment {
  id: string;
  name: string;
  slot: Slot;
  /** Colour as it is actually visible in the photograph. */
  colorName: string;
  tones: Tone[];
  silhouette: Silhouette;
  fit: Fit;
  /** 1 (very casual) … 5 (very formal). */
  formality: 1 | 2 | 3 | 4 | 5;
  occasions: Occasion[];
  aesthetics: Aesthetic[];
  material: string;
  priceInr: number;
  image: string;
  images: string[];
  /** Belts only suit bottoms that have belt loops. */
  beltLoops?: boolean;
  /** True for pieces the user uploaded; they cost ₹0 and carry their own thumbnail. */
  owned?: boolean;
}

export type FactorId = 'palette' | 'occasion' | 'aesthetic' | 'silhouette' | 'fit' | 'memory';

export interface Factor {
  id: FactorId;
  label: string;
  /** Points earned out of `max` (max is already normalised so active factors sum to 100). */
  points: number;
  max: number;
  /** Plain-language reason shown to the user. */
  detail: string;
  matched: boolean;
}

export interface ScoredGarment {
  garment: Garment;
  /** 0–100, computed only from active factors. */
  score: number;
  factors: Factor[];
}

export interface Adjustment {
  label: string;
  points: number;
}

export type LookSource = 'rules' | 'claude';

export interface LookItem extends ScoredGarment {
  locked: boolean;
  /** Claude's one-sentence reason, only when the look came from the AI path. */
  aiWhy?: string;
}

export interface Look {
  id: string;
  title: string;
  items: LookItem[];
  totalInr: number;
  budgetInr: number;
  /** 0–100 after adjustments. */
  score: number;
  /** Mean of item scores before adjustments. */
  baseScore: number;
  adjustments: Adjustment[];
  /** Per-factor average across items, for the breakdown bars. */
  factorSummary: Factor[];
  source: LookSource;
  /** Short factual explanation generated from the factors. */
  rationale: string;
  /** Claude's own summary, only on AI looks. */
  aiRationale?: string;
  /** ISO timestamp. */
  createdAt: string;
}

export interface Alternative {
  scored: ScoredGarment;
  priceDeltaInr: number;
  scoreDelta: number;
  withinBudget: boolean;
}

export interface ComposeResult {
  looks: Look[];
  /** Why there are no looks (budget too low, conflicting locks…), else null. */
  empty: null | {
    reason: 'budget' | 'locks' | 'exclusions';
    message: string;
    /** For `budget`: the lowest total at which any complete look exists. */
    minimumInr?: number;
  };
  /** How many complete looks fit the budget and constraints before ranking. */
  candidateCount: number;
}
