/**
 * Plain-language assistant messages for the rule engine. Every sentence is
 * assembled from values the engine computed, so the stylist never states
 * anything the engine does not know.
 */
import { inr, joinList, OCCASION_LABEL } from './format';
import { describeEdit, EDIT_EXAMPLES, SUGGESTED_PROMPTS, type EditCommand } from './intent';
import type { ComposeResult, Look, StyleDNA } from './types';

const names = (l: Look): string => joinList(l.items.map((i) => i.garment.name));

export function narrateNewLook(look: Look, dna: StyleDNA): string {
  const occ = dna.occasions.length ? joinList(dna.occasions.map((o) => OCCASION_LABEL[o].toLowerCase())) : 'any occasion';
  const spare = look.budgetInr - look.totalInr;
  return `For ${occ}, under ${inr(dna.budgetInr)}: ${names(look)}. ${inr(look.totalInr)} in total, ${inr(spare)} under budget, and ${look.score} out of 100 against your Style DNA. Open "Why this look" to see the points.`;
}

export function narrateEdit(before: Look | null, after: Look, edits: EditCommand[]): string {
  const prev = new Set((before?.items ?? []).map((i) => i.garment.name));
  const next = new Set(after.items.map((i) => i.garment.name));
  const out = [...prev].filter((n) => !next.has(n));
  const inn = [...next].filter((n) => !prev.has(n));
  const what = edits.map(describeEdit).join(', ');
  const diff = inn.length || out.length
    ? ` ${out.length ? `Out: ${joinList(out)}. ` : ''}${inn.length ? `In: ${joinList(inn)}.` : ''}`
    : ' Nothing else needed to change.';
  const delta = before ? after.totalInr - before.totalInr : 0;
  const price = before ? ` Total ${inr(after.totalInr)} (${delta === 0 ? 'unchanged' : `${delta > 0 ? '+' : '−'}${inr(Math.abs(delta))}`}), score ${after.score}.` : '';
  return `Done: ${what}.${diff}${price}`;
}

export function narrateEmpty(empty: NonNullable<ComposeResult['empty']>): string {
  return empty.message;
}

export function narrateNotUnderstood(): string {
  return 'I did not recognise an occasion, budget, colour or edit in that. The rule engine reads plain phrases such as the ones below. Connect an AI model to understand freer wording.';
}

export const NOT_UNDERSTOOD_CHIPS: string[] = [SUGGESTED_PROMPTS[0], EDIT_EXAMPLES[1], EDIT_EXAMPLES[2]];
export const FOLLOW_UP_CHIPS: string[] = ['Swap the shoes', 'Make it cheaper', 'More formal', 'Add a layer'];
