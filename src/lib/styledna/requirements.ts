/**
 * Explicit garment requirements ("black trousers") are different from general colour
 * preferences ("I like black"). A preference nudges scores; a requirement names a piece
 * and a colour, and is either met exactly, or not met and said so.
 *
 * The matcher compares the garment's own colour name ("Charcoal", "Black"), not the
 * broad tone bucket, so charcoal trousers never count as black ones.
 */
import { CATALOG } from './catalog';
import type { Garment, Slot, Tone } from './types';

export interface Requirement {
  /** As the user said it, e.g. "black trousers". */
  phrase: string;
  colour: string;
  kind: string;
  slot: Slot;
}

interface Kind {
  key: string;
  words: RegExp;
  name: RegExp;
  slot: Slot;
}

const KINDS: Kind[] = [
  { key: 'trousers', words: /trousers?|pants/, name: /trousers|pants/i, slot: 'bottom' },
  { key: 'jeans', words: /jeans|denim/, name: /jeans/i, slot: 'bottom' },
  { key: 'skirt', words: /skirts?/, name: /skirt/i, slot: 'bottom' },
  { key: 'shorts', words: /shorts/, name: /shorts/i, slot: 'bottom' },
  { key: 't-shirt', words: /t-?shirts?|tees?/, name: /tee/i, slot: 'top' },
  { key: 'shirt', words: /shirts?|button[- ]?down/, name: /shirt/i, slot: 'top' },
  { key: 'polo', words: /polo/, name: /polo/i, slot: 'top' },
  { key: 'sweater', words: /sweater|jumper/, name: /sweater/i, slot: 'top' },
  { key: 'turtleneck', words: /turtleneck/, name: /turtleneck/i, slot: 'top' },
  { key: 'camisole', words: /camisole|cami/, name: /camisole/i, slot: 'top' },
  { key: 'dress', words: /dress/, name: /dress/i, slot: 'dress' },
  { key: 'coat', words: /coat/, name: /coat/i, slot: 'layer' },
  { key: 'jacket', words: /jacket/, name: /jacket/i, slot: 'layer' },
  { key: 'blazer', words: /blazer/, name: /blazer/i, slot: 'layer' },
  { key: 'cardigan', words: /cardigan/, name: /cardigan/i, slot: 'layer' },
  { key: 'sneakers', words: /sneakers|trainers/, name: /sneakers/i, slot: 'shoes' },
  { key: 'flats', words: /flats/, name: /flats/i, slot: 'shoes' },
  { key: 'shoes', words: /shoes|footwear/, name: /./, slot: 'shoes' },
  { key: 'belt', words: /belt/, name: /belt/i, slot: 'accessory' },
];

/** colour word → pattern that must appear in the garment's colour name. */
const COLOURS: Record<string, RegExp> = {
  black: /black/i,
  white: /white/i,
  cream: /cream/i,
  ivory: /ivory/i,
  champagne: /champagne/i,
  charcoal: /charcoal/i,
  grey: /gr[ae]y/i,
  gray: /gr[ae]y/i,
  navy: /navy/i,
  indigo: /indigo/i,
  blue: /blue|navy|indigo/i,
  burgundy: /burgundy/i,
  red: /\bred\b/i,
  camel: /camel/i,
  oatmeal: /oatmeal/i,
  beige: /beige/i,
};

/** Broad tone of a colour word, used only to rank the closest alternative. */
const COLOUR_TONE: Record<string, Tone> = {
  black: 'noir', charcoal: 'noir', grey: 'noir', gray: 'noir',
  white: 'ivory', cream: 'ivory', ivory: 'ivory', champagne: 'ivory',
  navy: 'indigo', indigo: 'indigo', blue: 'indigo',
  burgundy: 'burgundy', red: 'burgundy',
  camel: 'sand', oatmeal: 'sand', beige: 'sand',
};

const COLOUR_ALT = Object.keys(COLOURS).join('|');
const norm = (kinds: Kind[]): string => kinds.map((k) => k.words.source).join('|');
const KIND_ALT = norm(KINDS);
const FRONT = new RegExp(`\\b(${COLOUR_ALT})\\s+(${KIND_ALT})\\b`, 'g');
const BACK = new RegExp(`\\b(${KIND_ALT})\\s+in\\s+(${COLOUR_ALT})\\b`, 'g');
const NEGATION = /\b(no|not|avoid|without|except|skip|nothing)\b[^.,;]{0,14}$/;
/** Verbs that make a garment phrase an edit ("use the white shirt"), handled by the edit parser. */
const EDIT_VERB = /\b(swap|change|replace|switch|use|wear|add|try|put|instead|lock|keep|unlock|remove|drop|skip|ditch|no|without)\b/;

const kindFor = (word: string): Kind | undefined => KINDS.find((k) => new RegExp(`^(?:${k.words.source})$`).test(word));

/** Pulls explicit "colour + garment" phrases out of a request. Returns the text with them removed. */
export function extractRequirements(text: string): { requirements: Requirement[]; rest: string } {
  if (EDIT_VERB.test(text)) return { requirements: [], rest: text };
  const found: Requirement[] = [];
  let rest = text;
  const take = (m: RegExpExecArray, colour: string, word: string): void => {
    if (NEGATION.test(text.slice(Math.max(0, m.index - 20), m.index))) return;
    const kind = kindFor(word);
    if (!kind) return;
    if (found.some((r) => r.kind === kind.key && r.colour === colour)) return;
    found.push({ phrase: `${colour} ${word}`, colour, kind: kind.key, slot: kind.slot });
  };
  for (const m of text.matchAll(FRONT)) take(m as RegExpExecArray, m[1], m[2]);
  for (const m of text.matchAll(BACK)) take(m as RegExpExecArray, m[2], m[1]);
  for (const r of found) {
    const word = r.phrase.split(' ')[1];
    rest = rest
      .replace(new RegExp(`\\b${r.colour}\\s+${word}\\b`, 'g'), ' ')
      .replace(new RegExp(`\\b${word}\\s+in\\s+${r.colour}\\b`, 'g'), ' ');
  }
  return { requirements: found, rest };
}

const kindOf = (r: Requirement): Kind => KINDS.find((k) => k.key === r.kind)!;

export function matchesExactly(g: Garment, r: Requirement): boolean {
  return g.slot === r.slot && kindOf(r).name.test(g.name) && COLOURS[r.colour].test(g.colorName);
}

export interface RequirementMatch {
  exact: Garment[];
  /** Same kind of piece first (nearest colour tone first), then anything in the same slot. */
  closest: Garment[];
}

export function findForRequirement(r: Requirement, owned: Garment[] = []): RequirementMatch {
  const pool = [...CATALOG, ...owned];
  const exact = pool.filter((g) => matchesExactly(g, r));
  const tone = COLOUR_TONE[r.colour];
  const rank = (g: Garment): number => {
    const sameKind = kindOf(r).name.test(g.name) ? 0 : 2;
    const sameTone = tone && g.tones.includes(tone) ? 0 : 1;
    return sameKind + sameTone;
  };
  const closest = pool
    .filter((g) => g.slot === r.slot && !exact.includes(g))
    .sort((a, b) => rank(a) - rank(b) || a.priceInr - b.priceInr);
  return { exact, closest };
}
