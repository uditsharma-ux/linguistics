/**
 * Turns parsed edit commands into a concrete compose plan against the current
 * look. Edits never change the user's saved Style DNA: they are one-shot
 * constraints on the next look, so "make it cheaper" does not silently lower
 * the budget the user set.
 */
import { CATALOG } from './catalog';
import { SLOT_LABEL, type Garment, type Look, type Slot } from './types';
import type { Constraints } from './compose';
import type { EditCommand } from './intent';

export interface EditPlan {
  /** Pieces to keep exactly as they are while composing the replacement. */
  tempLocks: string[];
  /** Pieces the next look must not contain. */
  excluded: string[];
  constraints: Constraints;
  /** Persistent lock changes the user asked for. */
  lock: string[];
  unlock: string[];
  /** The user asked for variety: if nothing fits, fall back to the next-best look. */
  shuffle: boolean;
  /** Anything that should be said to the user. */
  messages: string[];
  /** Set when an edit cannot be carried out; nothing is changed. */
  error?: string;
  /** True if the plan asks for a new look (vs only changing locks). */
  recompose: boolean;
}

const slotWord = (s: Slot): string => SLOT_LABEL[s].toLowerCase();
const itemInSlot = (look: Look, s: Slot) => look.items.find((i) => i.garment.slot === s);

export function planEdits(edits: EditCommand[], look: Look | null, userLocks: string[]): EditPlan {
  const plan: EditPlan = {
    tempLocks: [], excluded: [], constraints: {}, lock: [], unlock: [], shuffle: false, messages: [], recompose: false,
  };
  const fail = (error: string): EditPlan => ({ ...plan, error, recompose: false });
  const requireSlots = new Set<Slot>();
  const forbidSlots = new Set<Slot>();
  const changed = new Set<Slot>();
  let setGarment: Garment | undefined;

  if (!look && edits.some((e) => e.type !== 'shuffle')) {
    return fail('There is no look to change yet. Describe an occasion first.');
  }

  for (const e of edits) {
    switch (e.type) {
      case 'lock':
      case 'unlock': {
        const it = look ? itemInSlot(look, e.slot) : undefined;
        if (!it) return fail(`There is no ${slotWord(e.slot)} in this look to ${e.type}.`);
        (e.type === 'lock' ? plan.lock : plan.unlock).push(it.garment.id);
        break;
      }
      case 'swap': {
        if (!look) break;
        const it = itemInSlot(look, e.slot);
        if (!it) {
          if (e.slot === 'layer') requireSlots.add('layer');
          else if (e.slot === 'accessory') requireSlots.add('accessory');
          else return fail(`This look has no ${slotWord(e.slot)} to change.`);
          plan.recompose = true;
          break;
        }
        if (userLocks.includes(it.garment.id)) return fail(`The ${slotWord(e.slot)} is locked. Unlock it first, then I can change it.`);
        plan.excluded.push(it.garment.id);
        changed.add(e.slot);
        plan.recompose = true;
        break;
      }
      case 'set': {
        const g = CATALOG.find((x) => x.id === e.garmentId);
        if (!g) break;
        const existing = look ? itemInSlot(look, g.slot) : undefined;
        if (existing && userLocks.includes(existing.garment.id) && existing.garment.id !== g.id) {
          return fail(`The ${slotWord(g.slot)} is locked. Unlock it first, then I can use the ${g.name}.`);
        }
        setGarment = g;
        changed.add(g.slot);
        plan.recompose = true;
        break;
      }
      case 'shuffle':
        plan.shuffle = true;
        plan.recompose = true;
        break;
      case 'cheaper':
        if (!look) return fail('There is no look to make cheaper yet.');
        plan.constraints.maxTotalInr = look.totalInr - 1;
        plan.recompose = true;
        break;
      case 'formal':
      case 'casual': {
        if (!look) return fail('There is no look to change yet.');
        const clothes = look.items.filter((i) => i.garment.slot !== 'accessory');
        const avg = clothes.reduce((s, i) => s + i.garment.formality, 0) / Math.max(1, clothes.length);
        if (e.type === 'formal') plan.constraints.minFormality = Math.min(5, avg + 0.4);
        else plan.constraints.maxFormality = Math.max(1, avg - 0.4);
        plan.recompose = true;
        break;
      }
      case 'addLayer': requireSlots.add('layer'); plan.recompose = true; break;
      case 'noLayer': {
        const it = look ? itemInSlot(look, 'layer') : undefined;
        if (it && userLocks.includes(it.garment.id)) return fail('The layer is locked. Unlock it first, then I can remove it.');
        forbidSlots.add('layer'); plan.recompose = true; break;
      }
      case 'addAccessory': requireSlots.add('accessory'); plan.recompose = true; break;
      case 'noAccessory': {
        const it = look ? itemInSlot(look, 'accessory') : undefined;
        if (it && userLocks.includes(it.garment.id)) return fail('The belt is locked. Unlock it first, then I can remove it.');
        forbidSlots.add('accessory'); plan.recompose = true; break;
      }
    }
  }

  if (requireSlots.size) plan.constraints.requireSlots = [...requireSlots];
  if (forbidSlots.size) plan.constraints.forbidSlots = [...forbidSlots];

  // Keep everything the user did not ask to change.
  if (look && plan.recompose && !plan.shuffle) {
    const keep = look.items.filter((i) => !changed.has(i.garment.slot)).map((i) => i.garment.id);
    // A dress swap/set breaks top+bottom; a top/bottom set breaks a dress.
    const dropSlots = new Set<Slot>();
    if (setGarment?.slot === 'dress') { dropSlots.add('top'); dropSlots.add('bottom'); }
    if (setGarment && (setGarment.slot === 'top' || setGarment.slot === 'bottom')) dropSlots.add('dress');
    for (const s of forbidSlots) dropSlots.add(s);
    const kept = look.items.filter((i) => keep.includes(i.garment.id) && !dropSlots.has(i.garment.slot));
    // Only freeze the slots that were not explicitly changed or required.
    plan.tempLocks = kept.map((i) => i.garment.id);
    // "Cheaper / more formal / more casual" without a named slot may change anything but user locks.
    const global = edits.every((e) => ['cheaper', 'formal', 'casual', 'addLayer', 'addAccessory', 'noLayer', 'noAccessory'].includes(e.type));
    if (global) plan.tempLocks = userLocks.filter((id) => look.items.some((i) => i.garment.id === id));
  }
  if (setGarment) plan.tempLocks = [...new Set([...plan.tempLocks, setGarment.id])];

  if (plan.shuffle && look) {
    plan.excluded.push(...look.items.filter((i) => !userLocks.includes(i.garment.id)).map((i) => i.garment.id));
    plan.tempLocks = [];
  }
  return plan;
}
