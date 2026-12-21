/**
 * "What changed" between two recommendation sets, computed mechanically from the
 * two ranked lists. Used by Style DNA so an edit is always followed by a factual
 * account of its effect, never a vague "updated".
 */
import type { Look } from './types';

export interface RankMove {
  title: string;
  from: number;
  to: number;
}

export interface LooksDiff {
  topChanged: boolean;
  previousTop?: string;
  newTop?: string;
  added: string[];
  removed: string[];
  moves: RankMove[];
  candidateDelta: number;
  scoreDelta: number | null;
  /** True if nothing visible changed. */
  same: boolean;
}

const names = (l: Look | undefined): string[] => (l ? l.items.map((i) => i.garment.name) : []);

export function diffLooks(
  prev: { looks: Look[]; candidateCount: number },
  next: { looks: Look[]; candidateCount: number },
): LooksDiff {
  const a = prev.looks[0];
  const b = next.looks[0];
  const pa = new Set(names(a));
  const pb = new Set(names(b));
  const added = [...pb].filter((n) => !pa.has(n));
  const removed = [...pa].filter((n) => !pb.has(n));
  const moves: RankMove[] = [];
  next.looks.forEach((l, i) => {
    const j = prev.looks.findIndex((p) => p.id === l.id);
    if (j !== -1 && j !== i) moves.push({ title: l.title, from: j + 1, to: i + 1 });
  });
  const topChanged = (a?.id ?? null) !== (b?.id ?? null);
  const candidateDelta = next.candidateCount - prev.candidateCount;
  const scoreDelta = a && b && !topChanged ? b.score - a.score : null;
  return {
    topChanged,
    previousTop: a?.title,
    newTop: b?.title,
    added,
    removed,
    moves,
    candidateDelta,
    scoreDelta,
    same: !topChanged && !moves.length && candidateDelta === 0 && !scoreDelta,
  };
}

/** One plain sentence per effect, in order of importance. */
export function describeDiff(d: LooksDiff): string[] {
  if (d.same) return ['No change to your top looks.'];
  const out: string[] = [];
  if (d.topChanged && d.newTop) {
    out.push(d.previousTop ? `Top look changed from ${d.previousTop} to ${d.newTop}.` : `Top look is now ${d.newTop}.`);
    if (d.added.length) out.push(`Now in: ${d.added.join(', ')}.`);
    if (d.removed.length) out.push(`Out: ${d.removed.join(', ')}.`);
  } else if (d.scoreDelta) {
    out.push(`Top look score ${d.scoreDelta > 0 ? 'rose' : 'fell'} by ${Math.abs(d.scoreDelta)}.`);
  }
  for (const m of d.moves) out.push(`${m.title} moved from #${m.from} to #${m.to}.`);
  if (d.candidateDelta) {
    out.push(`${Math.abs(d.candidateDelta)} ${Math.abs(d.candidateDelta) === 1 ? 'look' : 'looks'} ${d.candidateDelta > 0 ? 'now fit' : 'no longer fit'} your choices.`);
  }
  return out;
}
