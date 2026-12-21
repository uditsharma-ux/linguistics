import React from 'react';
import { useStudioStore } from '../../store/studioStore';
import { getGarment } from '../../lib/styledna/catalog';
import { inr } from '../../lib/styledna/format';
import { SLOT_LABEL, type Garment, type LookSource } from '../../lib/styledna/types';
import { SourceBadge, focusRing } from './primitives';

interface Col { key: string; title: string; items: Garment[]; total: number; score: number; source: LookSource }

export const ComparePanel: React.FC = () => {
  const compare = useStudioStore((s) => s.compare);
  const looks = useStudioStore((s) => s.looks);
  const active = useStudioStore((s) => s.activeLook);
  const saved = useStudioStore((s) => s.savedLooks);
  const setCompare = useStudioStore((s) => s.setCompare);
  const budget = useStudioStore((s) => s.dna.budgetInr);
  if (!compare) return null;

  const resolveKey = (key: string): Col | null => {
    const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
    if (kind === 'live') {
      const l = [...looks, ...(active ? [active] : [])].find((x) => x.id === id);
      return l ? { key, title: l.title, items: l.items.map((i) => i.garment), total: l.totalInr, score: l.score, source: l.source } : null;
    }
    const s = saved.find((x) => x.id === id);
    if (!s) return null;
    const items = s.itemIds.map((i) => getGarment(i) ?? s.owned.find((o) => o.id === i)).filter(Boolean) as Garment[];
    return { key, title: s.name, items, total: s.totalInr, score: s.score, source: s.source };
  };

  const cols = compare.map(resolveKey).filter(Boolean) as Col[];
  if (cols.length < 2) return null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Compare looks" className="fixed inset-0 z-50 bg-[#0A0A0A]/90 overflow-y-auto">
      <div className="mx-auto max-w-4xl p-4 lg:p-8">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-3xl text-[#F7F6F2]">Compare looks</h2>
          <button autoFocus type="button" onClick={() => setCompare(null)} className={`min-h-[44px] px-5 rounded-full bg-[#F7F6F2] text-[#0A0A0A] text-[15px] font-medium ${focusRing}`}>Close</button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 lg:gap-6">
          {cols.map((c) => (
            <section key={c.key} className="bg-[#F7F6F2] text-[#0A0A0A] rounded-sm p-3 lg:p-5" aria-label={c.title}>
              <SourceBadge source={c.source} />
              <h3 className="mt-2 font-serif text-[20px] lg:text-[26px] leading-tight">{c.title}</h3>
              <p className="text-[14px]">{inr(c.total)}{c.total > budget ? ' (over current budget)' : ''}</p>
              <p className="text-[14px] text-[#4a463f]">Score {c.score}</p>
              <ul className="mt-3 space-y-2">
                {c.items.map((g) => (
                  <li key={g.id} className="flex gap-2 items-center">
                    <img src={g.image} alt={g.name} width={40} height={50} className="h-[50px] w-10 object-cover rounded-sm bg-[#e8e2d4]" />
                    <span className="text-[14px] leading-snug"><span className="block text-[#4a463f]">{SLOT_LABEL[g.slot]}</span>{g.name}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-4 text-[14px] text-[#d6d4cf]">
          Price difference: {inr(Math.abs(cols[0].total - cols[1].total))}. Score difference: {Math.abs(cols[0].score - cols[1].score)} points.
        </p>
      </div>
    </div>
  );
};
