/**
 * Studio orchestration: where the rule engine and (optionally) Claude meet.
 *
 *   rules only   message → parse → Style DNA / edit → engine → look
 *   AI connected message → (Claude reads it) → engine shortlist → Claude chooses
 *                → client re-validates budget, locks and structure → look
 *
 * Provenance is explicit: every look and message carries `source: 'rules' | 'claude'`,
 * and Claude's output is only ever shown as Claude's. If its answer breaks a hard
 * rule, or the call fails, the rule-based result is shown and the reason is stated.
 */
import { compressImage } from '../lib/image/compress';
import {
  buildLook,
  composeLooks,
  poolFor,
  totalOf,
  validateCombo,
  type Constraints,
} from '../lib/styledna/compose';
import { CATALOG } from '../lib/styledna/catalog';
import { planEdits } from '../lib/styledna/edits';
import { findForRequirement } from '../lib/styledna/requirements';
import { inr, TONE_LABEL } from '../lib/styledna/format';
import {
  parseRequest,
  slotFromText,
  toneFromText,
  type ParsedRequest,
} from '../lib/styledna/intent';
import {
  FOLLOW_UP_CHIPS,
  NOT_UNDERSTOOD_CHIPS,
  narrateEdit,
  narrateEmpty,
  narrateNewLook,
  narrateNotUnderstood,
} from '../lib/styledna/narrate';
import {
  SLOT_LABEL,
  type Garment,
  type Look,
  type Slot,
  type StyleDNA,
  type Tone,
} from '../lib/styledna/types';
import { memoryProfile, useStudioStore } from '../store/studioStore';
import { AIServiceError, type ImageAnalysis, type StyleContext } from '../types/ai';
import {
  requestAiStatus,
  requestImageAnalysis,
  requestOutfit,
  requestStyleContext,
} from './stylingClient';
import { userMessageFor } from './stylingErrors';

const store = () => useStudioStore.getState();

/* ----------------------------------------------------------- AI status */

let statusPromise: Promise<void> | null = null;

/** Checks once per page load whether a model is connected. */
export function initStudio(): Promise<void> {
  statusPromise ??= requestAiStatus().then((available) => store().setAi(available));
  return statusPromise;
}

/** Test hook. */
export function resetStudioServiceForTests(): void {
  statusPromise = null;
}

/* ------------------------------------------------------ AI guardrails */

export interface PickCheck {
  ok: boolean;
  reason?: string;
}

/**
 * Verifies a model-chosen outfit against the user's hard rules. The model is never
 * trusted with budget, locks or structure; these are checked here every time.
 */
export function checkAiPick(
  ids: string[],
  pool: Garment[],
  rules: { budgetInr: number; locks: string[]; constraints?: Constraints },
): PickCheck & { garments: Garment[] } {
  const byId = new Map(pool.map((g) => [g.id, g]));
  const garments = ids.map((id) => byId.get(id)).filter((g): g is Garment => Boolean(g));
  if (garments.length !== ids.length) return { ok: false, reason: 'it picked a piece that is not in the shortlist', garments };
  if (new Set(ids).size !== ids.length) return { ok: false, reason: 'it picked the same piece twice', garments };
  const valid = validateCombo(garments);
  if (!valid.ok) return { ok: false, reason: valid.reason?.replace(/\.$/, '').toLowerCase() ?? 'the outfit is incomplete', garments };
  const missing = rules.locks.filter((id) => !ids.includes(id));
  if (missing.length) return { ok: false, reason: 'it left out a piece you locked', garments };
  const total = totalOf(garments);
  const ceiling = Math.min(rules.budgetInr, rules.constraints?.maxTotalInr ?? Infinity);
  if (total > ceiling) return { ok: false, reason: `it came to ${inr(total)}, over your ${inr(ceiling)} budget`, garments };
  return { ok: true, garments };
}

const asContext = (dna: StyleDNA, base?: StyleContext | null): StyleContext => ({
  occasion: base?.occasion ?? (dna.occasions.join(', ') || null),
  mood: base?.mood ?? (dna.aesthetics.join(', ') || null),
  bodyType: base?.bodyType ?? null,
  season: base?.season ?? null,
  formality: base?.formality ?? null,
  colorPreferences: base?.colorPreferences?.length ? base.colorPreferences : dna.palette.map((t) => TONE_LABEL[t].toLowerCase()),
  constraints: [...(base?.constraints ?? []), `Total budget ${inr(dna.budgetInr)}`],
  summary: base?.summary ?? 'Style DNA brief',
});

/** Claude chooses among the engine's shortlist; the client verifies the choice. */
export async function composeWithClaude(context: StyleContext): Promise<Look> {
  const s = store();
  const memory = memoryProfile();
  const shortlist = composeLooks({ dna: s.dna, owned: s.owned, locks: s.locks, memory, limit: 6 });
  if (!shortlist.looks.length) throw new AIServiceError('invalid_input', 'No looks fit your budget.');
  const pool = poolFor({ owned: s.owned });
  const ids = new Set<string>(s.locks);
  for (const l of shortlist.looks) for (const i of l.items) ids.add(i.garment.id);
  const candidates = pool.filter((g) => ids.has(g.id));
  const cards = candidates.map((g) => ({
    id: g.id,
    type: SLOT_LABEL[g.slot],
    name: g.name,
    specifications: `${g.colorName} · ${g.material} · ${g.silhouette} · ${g.owned ? 'owned by the client, no cost' : inr(g.priceInr)}`,
    why: '',
    imageUrl: g.image,
  }));
  const outfit = await requestOutfit(context, cards, { budgetInr: s.dna.budgetInr, mustInclude: s.locks });
  const check = checkAiPick(
    outfit.garments.map((g) => g.id),
    candidates,
    { budgetInr: s.dna.budgetInr, locks: s.locks },
  );
  if (!check.ok) throw new GuardrailError(check.reason ?? 'it broke one of your rules');
  const why = Object.fromEntries(outfit.garments.filter((g) => g.why).map((g) => [g.id, g.why]));
  return buildLook(check.garments, { dna: s.dna, locks: s.locks, memory }, 'claude', {
    aiWhy: why,
    aiRationale: `${outfit.description} ${outfit.rationale}`.trim(),
    title: outfit.title,
  });
}

export class GuardrailError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'GuardrailError';
  }
}

/* ------------------------------------------------------------ messaging */

function reply(source: 'rules' | 'claude' | 'system', content: string, extra: { chips?: string[]; understood?: ParsedRequest['understood'] } = {}): void {
  store().addMessage({ role: 'assistant', source, content, ...extra });
}

/** Turns an AI context into words the rule parser can map onto Style DNA. */
const contextToText = (c: StyleContext): string =>
  [c.occasion, c.mood, c.formality, ...c.colorPreferences, ...c.constraints].filter(Boolean).join(', ');

async function presentNewLook(parsed: ParsedRequest, viaAi: StyleContext | null): Promise<void> {
  const s = store();
  if (!s.activeLook) {
    reply('rules', s.empty ? narrateEmpty(s.empty) : 'I could not build a look from that.', {
      understood: parsed.understood,
      chips: s.empty?.reason === 'budget' && s.empty.minimumInr ? [`Raise budget to ${inr(Math.ceil(s.empty.minimumInr / 500) * 500)}`] : NOT_UNDERSTOOD_CHIPS,
    });
    return;
  }
  if (s.ai.available) {
    try {
      const look = await composeWithClaude(asContext(s.dna, viaAi));
      store().setActiveLook(look);
      reply('claude', look.aiRationale ?? look.title, { understood: parsed.understood, chips: FOLLOW_UP_CHIPS });
      return;
    } catch (cause) {
      const why =
        cause instanceof GuardrailError
          ? `Claude's pick was rejected because ${cause.message}.`
          : cause instanceof AIServiceError
            ? `Claude could not help just now (${userMessageFor(cause)}).`
            : 'Claude could not help just now.';
      reply('system', `${why} Showing the rule-based look instead.`);
    }
  }
  reply('rules', narrateNewLook(store().activeLook!, store().dna), { understood: parsed.understood, chips: FOLLOW_UP_CHIPS });
}

function runEdits(parsed: ParsedRequest): void {
  const s = store();
  const plan = planEdits(parsed.edits, s.activeLook, s.locks);
  if (plan.error) {
    reply('rules', plan.error, { understood: parsed.understood });
    return;
  }
  if (plan.lock.length || plan.unlock.length) {
    const next = [...s.locks.filter((id) => !plan.unlock.includes(id)), ...plan.lock];
    store().setLocks(next);
  }
  if (!plan.recompose) {
    const l = store().activeLook;
    const names = (ids: string[]): string => ids.map((id) => l?.items.find((i) => i.garment.id === id)?.garment.name).filter(Boolean).join(', ');
    reply('rules', plan.lock.length
      ? `Locked: ${names(plan.lock)}. It stays in every look until you unlock it.`
      : `Unlocked: ${names(plan.unlock)}.`, { understood: parsed.understood, chips: FOLLOW_UP_CHIPS });
    return;
  }

  const st = store();
  const memory = memoryProfile();
  const locks = [...new Set([...st.locks, ...plan.tempLocks])];
  const result = composeLooks({ dna: st.dna, owned: st.owned, locks, excluded: plan.excluded, constraints: plan.constraints, memory, limit: 4 });
  const candidates = plan.shuffle ? result.looks.filter((l) => l.id !== st.activeLook?.id) : result.looks;
  const best = candidates[0];
  if (!best) {
    reply('rules', result.empty ? narrateEmpty(result.empty) : 'Nothing else fits those requests. Try relaxing one.', { understood: parsed.understood });
    return;
  }
  // Re-score against the user's real locks only, so temporary locks are not shown as locked.
  const next = buildLook(best.items.map((i) => i.garment), { dna: st.dna, locks: st.locks, memory }, 'rules');
  const before = st.activeLook;
  store().setActiveLook(next);
  reply('rules', narrateEdit(before, next, parsed.edits), { understood: parsed.understood, chips: FOLLOW_UP_CHIPS });
}

/**
 * Explicit asks such as "black trousers". An exact match is used and locked. If there is none,
 * the user is told so plainly and the closest piece is shown as a proposal to accept or decline.
 * It is never presented as the thing that was asked for.
 */
function presentWithRequirements(parsed: ParsedRequest): void {
  const st = store();
  const memory = memoryProfile();
  const locks = [...st.locks];
  const temp: string[] = [];
  const notes: string[] = [];
  const chips: string[] = [];
  const best = (cands: Garment[]): { g: Garment; score: number } | null => {
    let out: { g: Garment; score: number } | null = null;
    for (const g of cands.slice(0, 8)) {
      const l = composeLooks({ dna: st.dna, owned: st.owned, locks: [...locks, ...temp, g.id], memory, limit: 1 }).looks[0];
      if (l && (!out || l.score > out.score)) out = { g, score: l.score };
    }
    return out;
  };
  for (const r of parsed.requirements) {
    const { exact, closest } = findForRequirement(r, st.owned);
    const lockedHere = [...CATALOG, ...st.owned].find((g) => locks.includes(g.id) && g.slot === r.slot && !exact.some((e) => e.id === g.id));
    if (lockedHere && exact.length) {
      notes.push(`I have ${r.phrase} (${exact[0].name}), but your ${SLOT_LABEL[r.slot].toLowerCase()} is locked to the ${lockedHere.name}. Unlock it and ask again.`);
      continue;
    }
    const pick = best(exact);
    if (pick) {
      locks.push(pick.g.id);
      notes.push(`${r.phrase}: using the ${pick.g.name} (${pick.g.colorName.toLowerCase()}). It is locked, so it stays in every look until you unlock it.`);
      continue;
    }
    if (exact.length) {
      notes.push(`I have ${r.phrase} (${exact[0].name}), but it does not fit your budget with a complete look. Raise the budget or ask for something cheaper elsewhere.`);
      continue;
    }
    // Closest means nearest first, not highest scoring: take the first piece that makes a valid look.
    const alt = closest.slice(0, 8).map((g) => ({ g })).find(({ g }) => composeLooks({ dna: st.dna, owned: st.owned, locks: [...locks, ...temp, g.id], memory, limit: 1 }).looks.length > 0) ?? null;
    if (alt) {
      temp.push(alt.g.id);
      notes.push(`I do not have ${r.phrase} in this sample catalogue. The closest I have is the ${alt.g.name} in ${alt.g.colorName.toLowerCase()}. I have put it in the look as a proposal, not as ${r.phrase}.`);
      chips.push(`Keep the ${alt.g.name}`, `Use a different ${SLOT_LABEL[r.slot].toLowerCase()}`);
    } else {
      notes.push(`I do not have ${r.phrase} in this sample catalogue, and nothing close fits your budget.`);
    }
  }
  const finalLocks = [...locks, ...temp];
  const result = composeLooks({ dna: st.dna, owned: st.owned, locks: finalLocks, memory, limit: 3 });
  const top = result.looks[0];
  if (locks.length !== st.locks.length) store().setLocks(locks);
  if (!top) {
    reply('rules', [...notes, result.empty ? narrateEmpty(result.empty) : 'I could not build a look from that.'].join(' '), { understood: parsed.understood, chips: NOT_UNDERSTOOD_CHIPS });
    return;
  }
  const s2 = store();
  store().setActiveLook(buildLook(top.items.map((i) => i.garment), { dna: s2.dna, locks: s2.locks, memory }, 'rules'));
  reply('rules', `${notes.join(' ')} ${narrateNewLook(store().activeLook!, store().dna)}`.trim(), {
    understood: parsed.understood,
    chips: [...chips, ...FOLLOW_UP_CHIPS].slice(0, 4),
  });
}

/** Handles one chat message end to end. Never throws. */
export async function sendMessage(raw: string): Promise<void> {
  const text = raw.trim().slice(0, 500);
  if (!text || store().pending) return;
  store().addMessage({ role: 'user', source: 'user', content: text });
  store().setPending(true);
  try {
    const parsed = parseRequest(text, store().dna);
    for (const n of parsed.notes) reply('system', n);

    if (Object.keys(parsed.dnaPatch).length) store().setDna(parsed.dnaPatch);

    if (parsed.edits.length) {
      runEdits(parsed);
      return;
    }
    if (parsed.requirements.length) {
      presentWithRequirements(parsed);
      return;
    }
    if (parsed.recognized) {
      await presentNewLook(parsed, null);
      return;
    }

    // The rule parser found nothing. A connected model may still understand it.
    if (store().ai.available) {
      try {
        const context = await requestStyleContext(text);
        const mapped = parseRequest(contextToText(context), store().dna);
        if (mapped.recognized && Object.keys(mapped.dnaPatch).length) {
          store().setDna(mapped.dnaPatch);
          await presentNewLook({ ...mapped, understood: mapped.understood }, context);
          return;
        }
      } catch (cause) {
        const msg = cause instanceof AIServiceError ? userMessageFor(cause) : 'Claude could not read that.';
        reply('system', msg);
      }
    }
    reply('rules', narrateNotUnderstood(), { chips: NOT_UNDERSTOOD_CHIPS });
  } finally {
    store().setPending(false);
  }
}

/** Re-runs the current Style DNA through the engine and says so. */
export function regenerate(): void {
  const s = store();
  s.recompose();
  const l = store().activeLook;
  reply('rules', l ? narrateNewLook(l, store().dna) : store().empty ? narrateEmpty(store().empty!) : 'No looks fit.', { chips: FOLLOW_UP_CHIPS });
}

/* ------------------------------------------------------- own garments */

export interface PieceDraft {
  name: string;
  slot: Slot;
  tone: Tone;
  colorName: string;
  /** Compressed preview that is stored and shown. */
  thumb: string;
  /** True when Claude's photo analysis pre-filled the fields. */
  suggestedByAi: boolean;
}

const readFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read that file.'));
    r.readAsDataURL(file);
  });

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Validates, compresses and (if a model is connected) asks it to pre-fill the tags. */
export async function prepareOwnPiece(file: File): Promise<PieceDraft> {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) throw new Error('Use a JPG, PNG or WebP photo.');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('That photo is over 5 MB. Choose a smaller one.');
  const original = await readFile(file);
  const thumb = await compressImage(original, { maxWidth: 480, maxHeight: 600, quality: 0.72, maxSizeBytes: 400_000 });
  const draft: PieceDraft = { name: '', slot: 'top', tone: 'noir', colorName: 'Black', thumb, suggestedByAi: false };
  if (store().ai.available) {
    try {
      const forAi = await compressImage(original, { maxWidth: 900, maxHeight: 900, quality: 0.8 });
      const a: ImageAnalysis = await requestImageAnalysis(forAi);
      const g = a.garments[0];
      if (g) {
        const slot = slotFromText(`${g.type} ${g.name}`);
        const tone = toneFromText(g.color);
        draft.name = g.name;
        draft.colorName = g.color;
        if (slot) draft.slot = slot;
        if (tone) draft.tone = tone;
        draft.suggestedByAi = true;
      }
    } catch {
      /* tagging by hand still works */
    }
  }
  return draft;
}

export function addOwnPiece(d: Pick<PieceDraft, 'name' | 'slot' | 'tone' | 'colorName' | 'thumb'>): boolean {
  const piece: Garment = {
    id: `own-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: d.name.trim().slice(0, 40) || `My ${SLOT_LABEL[d.slot].toLowerCase()}`,
    slot: d.slot,
    colorName: d.colorName.trim().slice(0, 24) || TONE_LABEL[d.tone],
    tones: [d.tone],
    // Only the colour is known about a photo the user uploads; the engine skips the rest.
    silhouette: 'tailored',
    fit: 'regular',
    formality: 3,
    occasions: [],
    aesthetics: [],
    material: 'From your wardrobe',
    priceInr: 0,
    image: d.thumb,
    images: [d.thumb],
    owned: true,
  };
  return store().addOwned(piece);
}

