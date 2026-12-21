/**
 * Rule-based request parser. Turns natural language into (a) changes to the
 * user's Style DNA and (b) explicit edit commands for the current look, and
 * reports exactly what it understood so the user can correct it.
 *
 * It is a keyword/pattern parser, not a language model. Anything it does not
 * recognise is reported as not understood rather than guessed.
 */
import { CATALOG } from './catalog';
import { extractRequirements, type Requirement } from './requirements';
import { inr, AESTHETIC_LABEL, FIT_LABEL, OCCASION_LABEL, SILHOUETTE_LABEL, TONE_LABEL, joinList } from './format';
import {
  BUDGET_MAX,
  BUDGET_MIN,
  type Aesthetic,
  type Fit,
  type Occasion,
  type Silhouette,
  type Slot,
  type StyleDNA,
  type Tone,
} from './types';

export type EditCommand =
  | { type: 'swap'; slot: Slot }
  | { type: 'set'; garmentId: string }
  | { type: 'shuffle' }
  | { type: 'cheaper' }
  | { type: 'formal' }
  | { type: 'casual' }
  | { type: 'addLayer' }
  | { type: 'noLayer' }
  | { type: 'addAccessory' }
  | { type: 'noAccessory' }
  | { type: 'lock'; slot: Slot }
  | { type: 'unlock'; slot: Slot };

export interface Understood {
  label: string;
  value: string;
}

export interface ParsedRequest {
  dnaPatch: Partial<StyleDNA>;
  edits: EditCommand[];
  understood: Understood[];
  notes: string[];
  /** Explicit garment + colour asks such as "black trousers". Not general colour preferences. */
  requirements: Requirement[];
  recognized: boolean;
}

const SLOT_WORDS: Record<Slot, RegExp> = {
  shoes: /\b(shoes?|footwear|flats|sneakers|trainers)\b/,
  top: /\b(top|tops|shirt|tee|t-shirt|sweater|jumper|knit|camisole|cami|polo|turtleneck)\b/,
  bottom: /\b(bottoms?|trousers|pants|jeans|skirt|shorts|denim)\b/,
  dress: /\b(dress)\b/,
  layer: /\b(layer|jacket|coat|blazer|cardigan|outerwear)\b/,
  accessory: /\b(belt|accessor(?:y|ies))\b/,
};

/** Specific garment names → catalogue id. Ambiguous words (coat, trousers) are left to slot matching. */
const NAME_WORDS: [RegExp, string][] = [
  [/\b(ballet|flats)\b/, 'g-ballet-flats'],
  [/\bcardigan\b/, 'g-cardigan'],
  [/\b(cashmere|sweater|jumper)\b/, 'g-cashmere-sweater'],
  [/\b(jeans|denim)\b/, 'g-denim-jeans'],
  [/\bbelt\b/, 'g-leather-belt'],
  [/\b(linen blazer|blazer)\b/, 'g-linen-blazer'],
  [/\b(linen (trousers|pants)|drawstring)\b/, 'g-linen-pants'],
  [/\b(maxi|skirt)\b/, 'g-maxi-skirt'],
  [/\b(moto|biker|leather jacket)\b/, 'g-moto-jacket'],
  [/\bpolo\b/, 'g-polo-shirt'],
  [/\b(camisole|cami)\b/, 'g-silk-camisole'],
  [/\b(slip dress|silk dress|dress)\b/, 'g-silk-dress'],
  [/\b(striped|tee|t-shirt)\b/, 'g-striped-tee'],
  [/\bshorts\b/, 'g-tailored-shorts'],
  [/\btrench\b/, 'g-trench-coat'],
  [/\b(pleated|wide trousers)\b/, 'g-trousers'],
  [/\b(poplin|white shirt|button[- ]?down)\b/, 'g-white-shirt'],
  [/\b(sneakers|trainers)\b/, 'g-white-sneakers'],
  [/\b(wool coat|overcoat|burgundy coat)\b/, 'g-wool-coat'],
  [/\b(turtleneck|merino|polo neck)\b/, 'g-wool-turtleneck'],
];

const OCCASION_WORDS: [Occasion, RegExp][] = [
  ['work', /\b(work|office|meeting|interview|business|professional|corporate)\b/],
  ['evening', /\b(dinner|date|evening|night out|party|cocktails?|drinks)\b/],
  ['celebration', /\b(wedding|festive|celebration|engagement|reception|anniversary|gala|formal event|diwali|sangeet|ceremony)\b/],
  ['weekend', /\b(weekend|brunch|casual|errands|coffee|day out|everyday|lunch)\b/],
  ['travel', /\b(travel|trip|flight|airport|vacation|holiday|journey|road trip)\b/],
];

const AESTHETIC_WORDS: [Aesthetic, RegExp][] = [
  ['quiet-luxury', /\b(quiet luxury|old money|understated|elevated basics)\b/],
  ['minimal', /\b(minimal|minimalist|clean|simple)\b/],
  ['classic', /\b(classic|timeless|preppy|traditional)\b/],
  ['edgy', /\b(edgy|rock|grunge|punk|rebellious)\b/],
  ['romantic', /\b(romantic|feminine|soft|delicate|dreamy)\b/],
];

const SILHOUETTE_WORDS: [Silhouette, RegExp][] = [
  ['tailored', /\b(tailored|structured|sharp|crisp)\b/],
  ['fluid', /\b(fluid|flowy|flowing|draped|drapey)\b/],
  ['voluminous', /\b(voluminous|oversized|boxy|baggy|wide)\b/],
];

const TONE_WORDS: [Tone, RegExp][] = [
  ['ivory', /\b(ivory|cream|white|off-white|champagne)\b/],
  ['sand', /\b(sand|beige|camel|natural|oatmeal|tan|khaki|neutrals?)\b/],
  ['noir', /\b(black|charcoal|noir|grey|gray)\b/],
  ['burgundy', /\b(burgundy|wine|maroon|red|bordeaux|oxblood)\b/],
  ['indigo', /\b(navy|blue|indigo)\b/],
];

const NEGATION = /\b(no|not|avoid|without|except|skip|nothing)\b[^.,;]{0,14}$/;

/** Words that signal an edit and must not be re-read as preferences. */
const EDIT_PHRASES: Record<string, RegExp> = {
  cheaper: /\b(cheaper|less expensive|lower (the )?price|save (some )?money|more affordable|cut (the )?cost)\b/,
  formal: /\b(more formal|dress(ier| it up)|smarter|more polished|elevate it|step it up)\b/,
  casual: /\b(more casual|dress(ed)? (it )?down|laid[- ]back|less formal|relax it|tone it down)\b/,
  shuffle: /\b(something (else|different)|another (option|look|one)|different look|try again|regenerate|shuffle|new look|show me more|start over)\b/,
};

export function parseBudget(text: string): { value: number; clamped: boolean } | null {
  const t = text.toLowerCase().replace(/,/g, '');
  const patterns = [
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)\s*(k|l|lakh|thousand)?/,
    /(\d+(?:\.\d+)?)\s*(k|thousand)\b/,
    /\b(?:under|below|within|upto|up to|budget(?: of| is)?|max(?:imum)?|at most|around)\s*(\d{4,6})\b/,
    /(\d{4,6})\s*(?:rupees|rs\b|inr)/,
  ];
  for (const p of patterns) {
    const m = p.exec(t);
    if (!m) continue;
    let n = parseFloat(m[1]);
    const unit = m[2];
    if (unit === 'k' || unit === 'thousand') n *= 1000;
    if (unit === 'l' || unit === 'lakh') n *= 100000;
    if (!Number.isFinite(n) || n <= 0) continue;
    const clamped = Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, Math.round(n / 500) * 500));
    return { value: clamped, clamped: clamped !== n };
  }
  return null;
}

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];

function slotsMentioned(t: string): Slot[] {
  return (Object.keys(SLOT_WORDS) as Slot[]).filter((s) => SLOT_WORDS[s].test(t));
}

function namedGarments(t: string): string[] {
  return uniq(NAME_WORDS.filter(([re]) => re.test(t)).map(([, id]) => id));
}

export function parseRequest(raw: string, current: StyleDNA): ParsedRequest {
  let t = ` ${raw.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()} `;
  const understood: Understood[] = [];
  const notes: string[] = [];
  const edits: EditCommand[] = [];
  const dnaPatch: Partial<StyleDNA> = {};

  /* ---- budget */
  const budget = parseBudget(t);
  if (budget) {
    dnaPatch.budgetInr = budget.value;
    understood.push({ label: 'Budget', value: inr(budget.value) });
    if (budget.clamped) notes.push(`I can style between ${inr(BUDGET_MIN)} and ${inr(BUDGET_MAX)}, so I set your budget to ${inr(budget.value)}.`);
    t = t.replace(/(?:₹|\brs\.?|\binr)\s*[\d,.]*\d[\d,.]*\s*(?:k|l|lakh|thousand)?|[\d,.]+\s*(?:k|thousand)\b|\b(?:under|below|within|upto|up to|budget(?: of| is)?|max(?:imum)?|at most|around)\s*\d{4,6}\b|\d{4,6}\s*(?:rupees|rs\b|inr)/g, ' ');
  }

  /* ---- explicit garment requirements ("black trousers"), kept apart from colour preferences */
  const ex = extractRequirements(t);
  const requirements = ex.requirements;
  t = ex.rest;
  for (const r of requirements) understood.push({ label: 'Requirement', value: r.phrase });

  /* ---- edit commands (matched first, then removed so they are not re-read as preferences) */
  for (const [key, re] of Object.entries(EDIT_PHRASES)) {
    if (re.test(t)) {
      edits.push({ type: key as 'cheaper' | 'formal' | 'casual' | 'shuffle' });
      t = t.replace(re, ' ');
    }
  }
  if (/\b(warmer|it'?s cold|chilly|winter)\b/.test(t)) edits.push({ type: 'addLayer' });

  const names = namedGarments(t);
  const slots = slotsMentioned(t);
  const verbSwap = /\b(swap|change|replace|switch|different)\b/.test(t);
  const verbUse = /\b(use|wear|add|try|put|with)\b/.test(t);
  const verbRemove = /\b(no|without|remove|drop|skip|lose|ditch)\b/.test(t);
  const verbLock = /\b(lock|keep|freeze|hold on to|stay with)\b/.test(t);
  const verbUnlock = /\b(unlock|unfreeze|release)\b/.test(t);

  if (verbUnlock && slots.length) {
    for (const s of slots) edits.push({ type: 'unlock', slot: s });
  } else if (verbLock && slots.length && !/\bkeep (it|the budget|the price)\b/.test(t)) {
    for (const s of slots) edits.push({ type: 'lock', slot: s });
  } else if (verbRemove && /\b(layer|jacket|coat|blazer|cardigan|outerwear)\b/.test(t)) {
    edits.push({ type: 'noLayer' });
  } else if (verbRemove && /\b(belt|accessor(?:y|ies))\b/.test(t)) {
    edits.push({ type: 'noAccessory' });
  } else if (names.length && (verbSwap || verbUse || /\b(for|instead)\b/.test(t))) {
    // "swap the shirt for the polo" → last named garment is the replacement.
    edits.push({ type: 'set', garmentId: names[names.length - 1] });
  } else if (verbSwap && slots.length) {
    for (const s of slots) edits.push({ type: 'swap', slot: s });
  } else if (/\b(add|with|need|want)\b/.test(t) && /\b(layer|jacket|outerwear)\b/.test(t)) {
    edits.push({ type: 'addLayer' });
  } else if (/\b(add|with)\b/.test(t) && /\bbelt\b/.test(t)) {
    edits.push({ type: 'addAccessory' });
  }
  if (edits.length) {
    t = t.replace(/\b(swap|change|replace|switch|lock|keep|unlock|add|use|wear|try|remove|drop|skip|ditch)\b/g, ' ');
    // Words inside a garment name ("Pleated Wide Trousers") are not style preferences ("wide" is not a silhouette request).
    for (const [re] of NAME_WORDS) t = t.replace(new RegExp(re.source, 'g'), ' ');
  }

  /* ---- colours */
  const wanted: Tone[] = [];
  const avoided: Tone[] = [];
  for (const [tone, re] of TONE_WORDS) {
    const g = new RegExp(re.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = g.exec(t))) {
      const before = t.slice(Math.max(0, m.index - 20), m.index);
      (NEGATION.test(before) ? avoided : wanted).push(tone);
    }
  }
  // A colour used as part of a garment name ("white shirt") should not rewrite the palette during an edit.
  const editOnly = edits.length > 0 && !/\b(in|palette|colou?rs?|wear)\b/.test(t);
  if (!editOnly) {
    if (wanted.length) {
      dnaPatch.palette = uniq(wanted);
      understood.push({ label: 'Palette', value: joinList(uniq(wanted).map((x) => TONE_LABEL[x])) });
    }
    if (avoided.length) {
      const base = (dnaPatch.palette ?? current.palette).filter((x) => !avoided.includes(x));
      dnaPatch.palette = base;
      understood.push({ label: 'Avoid', value: joinList(uniq(avoided).map((x) => TONE_LABEL[x])) });
    }
  }

  /* ---- occasion, aesthetic, silhouette, fit */
  const occasions = OCCASION_WORDS.filter(([, re]) => re.test(t)).map(([o]) => o);
  if (occasions.length) {
    dnaPatch.occasions = occasions;
    understood.push({ label: 'Occasion', value: joinList(occasions.map((o) => OCCASION_LABEL[o])) });
  }
  const aesthetics = AESTHETIC_WORDS.filter(([, re]) => re.test(t)).map(([a]) => a);
  if (aesthetics.length) {
    dnaPatch.aesthetics = aesthetics;
    understood.push({ label: 'Aesthetic', value: joinList(aesthetics.map((a) => AESTHETIC_LABEL[a])) });
  }
  const silhouettes = SILHOUETTE_WORDS.filter(([, re]) => re.test(t)).map(([s]) => s);
  if (silhouettes.length) {
    dnaPatch.silhouettes = silhouettes;
    understood.push({ label: 'Silhouette', value: joinList(silhouettes.map((s) => SILHOUETTE_LABEL[s])) });
  }
  let fit: Fit | null = null;
  if (/\b(relaxed|loose|roomy|oversized|baggy)\b/.test(t)) fit = 'relaxed';
  else if (/\b(fitted|slim|snug|close[- ]fitting)\b/.test(t)) fit = 'fitted';
  else if (/\b(regular fit|true to size)\b/.test(t)) fit = 'regular';
  if (fit) {
    dnaPatch.fit = fit;
    understood.push({ label: 'Fit', value: FIT_LABEL[fit] });
  }

  for (const e of edits) understood.push({ label: 'Edit', value: describeEdit(e) });

  const recognized = understood.length > 0;
  return { dnaPatch, edits, understood, notes, requirements, recognized };
}

export function describeEdit(e: EditCommand): string {
  const slotName: Record<Slot, string> = { top: 'top', bottom: 'bottom', dress: 'dress', layer: 'layer', shoes: 'shoes', accessory: 'belt' };
  switch (e.type) {
    case 'swap': return `change the ${slotName[e.slot]}`;
    case 'set': return `use the ${CATALOG.find((g) => g.id === e.garmentId)?.name ?? 'chosen piece'}`;
    case 'shuffle': return 'show a different look';
    case 'cheaper': return 'make it cheaper';
    case 'formal': return 'make it more formal';
    case 'casual': return 'make it more casual';
    case 'addLayer': return 'add a layer';
    case 'noLayer': return 'remove the layer';
    case 'addAccessory': return 'add a belt';
    case 'noAccessory': return 'remove the belt';
    case 'lock': return `lock the ${slotName[e.slot]}`;
    case 'unlock': return `unlock the ${slotName[e.slot]}`;
  }
}

/** Applies a parsed DNA patch to the current DNA. */
export function applyPatch(current: StyleDNA, patch: Partial<StyleDNA>): StyleDNA {
  return { ...current, ...patch };
}

export const SUGGESTED_PROMPTS: readonly string[] = [
  'Dinner on Saturday, under ₹10,000',
  'Office week, minimal, under ₹8k',
  'Wedding guest in burgundy',
  'Weekend trip, relaxed fit, ₹6,000',
];

export const EDIT_EXAMPLES: readonly string[] = [
  'Swap the shoes',
  'Make it cheaper',
  'More formal',
  'Add a layer',
  'Use the trench coat',
  'Lock the top',
];

/** Best-guess slot for free text such as "Trousers" or "knit top". Null if unclear. */
export function slotFromText(text: string): Slot | null {
  const t = text.toLowerCase();
  for (const s of ['dress', 'shoes', 'layer', 'bottom', 'top', 'accessory'] as Slot[]) {
    if (SLOT_WORDS[s].test(t)) return s;
  }
  return null;
}

/** Best-guess tone for a colour word such as "navy" or "cream". Null if unknown. */
export function toneFromText(text: string): Tone | null {
  const t = text.toLowerCase();
  for (const [tone, re] of TONE_WORDS) if (re.test(t)) return tone;
  return null;
}
