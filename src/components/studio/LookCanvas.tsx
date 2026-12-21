import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useStudioStore, memoryProfile } from '../../store/studioStore';
import { alternativesFor } from '../../lib/styledna/compose';
import { inr } from '../../lib/styledna/format';
import { SLOT_LABEL, type Look, type LookItem } from '../../lib/styledna/types';
import { sendMessage } from '../../services/studio';
import { Chip, IconLock, IconSwap, SourceBadge, focusRing } from './primitives';

const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** Budget bar: spent vs ceiling, with a text equivalent. */
export const BudgetBar: React.FC<{ total: number; budget: number; tone?: 'dark' | 'light' }> = ({ total, budget, tone = 'light' }) => {
  const pct = Math.min(100, Math.round((total / Math.max(1, budget)) * 100));
  const light = tone === 'light';
  return (
    <div>
      <div className={`flex justify-between text-[14px] ${light ? 'text-[#0A0A0A]' : 'text-[#F7F6F2]'}`}>
        <span>{inr(total)} of {inr(budget)}</span>
        <span>{inr(Math.max(0, budget - total))} left</span>
      </div>
      <div
        role="progressbar"
        aria-label="Budget used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className={`mt-1.5 h-1.5 w-full rounded-full ${light ? 'bg-[#d9d4c8]' : 'bg-[#2e2e2e]'}`}
      >
        <div className="h-full rounded-full bg-[#58252D]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export const FactorBars: React.FC<{ look: Look }> = ({ look }) => (
  <ul className="space-y-3">
    {look.factorSummary.map((f) => (
      <li key={f.id}>
        <div className="flex justify-between text-[14px] text-[#0A0A0A]">
          <span className="font-medium">{f.label}</span>
          <span>{Math.round(f.points)} of {Math.round(f.max)} points</span>
        </div>
        <div className="mt-1 h-1.5 rounded-full bg-[#d9d4c8]" aria-hidden="true">
          <div className="h-full rounded-full bg-[#58252D]" style={{ width: `${(f.points / Math.max(1, f.max)) * 100}%` }} />
        </div>
        <p className="mt-1 text-[14px] text-[#4a463f]">{f.detail}</p>
      </li>
    ))}
  </ul>
);

const ItemRow: React.FC<{ item: LookItem; look: Look }> = ({ item, look }) => {
  const toggleLock = useStudioStore((s) => s.toggleLock);
  const swapItem = useStudioStore((s) => s.swapItem);
  const dna = useStudioStore((s) => s.dna);
  const owned = useStudioStore((s) => s.owned);
  const locks = useStudioStore((s) => s.locks);
  const [open, setOpen] = useState(false);
  const g = item.garment;
  const alts = useMemo(
    () => (open ? alternativesFor(look, g.id, { dna, owned, locks, memory: memoryProfile() }, 4) : []),
    [open, look, g.id, dna, owned, locks],
  );

  return (
    <li className="border-t border-[#cfc9bb] first:border-t-0 py-4">
      <div className="flex gap-4">
        <img
          src={g.image}
          alt={`${g.name}, ${g.colorName}`}
          width={96}
          height={120}
          className="w-24 h-[120px] object-cover rounded-sm bg-[#e8e2d4] shrink-0"
          loading="lazy"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] text-[#4a463f]">{SLOT_LABEL[g.slot]}</p>
          <h3 className="font-serif text-[20px] leading-tight text-[#0A0A0A]">{g.name}</h3>
          <p className="text-[14px] text-[#4a463f]">
            {g.colorName}{g.material && !g.owned ? `, ${g.material.toLowerCase()}` : ''}
          </p>
          <p className="mt-1 text-[16px] font-medium text-[#0A0A0A]">{g.owned ? 'Yours, ₹0' : inr(g.priceInr)}</p>
          {item.aiWhy && <p className="mt-1 text-[14px] text-[#58252D]">Claude: {item.aiWhy}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => toggleLock(g.id)}
              aria-pressed={item.locked}
              aria-label={`${item.locked ? 'Unlock' : 'Lock'} ${g.name}`}
              className={`inline-flex items-center gap-2 min-h-[44px] px-3 rounded-full border text-[14px] ${
                item.locked ? 'bg-[#58252D] text-[#F7F6F2] border-[#58252D]' : 'border-[#8a8579] text-[#0A0A0A] hover:border-[#0A0A0A]'
              } ${focusRing.replace('#E9C9CF', '#58252D')}`}
            >
              <IconLock locked={item.locked} />
              {item.locked ? 'Locked' : 'Lock'}
            </button>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className={`inline-flex items-center gap-2 min-h-[44px] px-3 rounded-full border border-[#8a8579] text-[14px] text-[#0A0A0A] hover:border-[#0A0A0A] ${focusRing.replace('#E9C9CF', '#58252D')}`}
            >
              <IconSwap />
              Alternatives
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="mt-3 pl-0 sm:pl-28">
          {alts.length === 0 ? (
            <p className="text-[14px] text-[#4a463f]">
              No other {SLOT_LABEL[g.slot].toLowerCase()} fits this look and your budget.
            </p>
          ) : (
            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {alts.map((a) => (
                <li key={a.scored.garment.id}>
                  <button
                    type="button"
                    onClick={() => {
                      swapItem(g.id, a.scored.garment);
                      setOpen(false);
                    }}
                    className={`w-full text-left rounded-sm border border-[#cfc9bb] hover:border-[#0A0A0A] p-2 min-h-[44px] ${focusRing.replace('#E9C9CF', '#58252D')}`}
                  >
                    <img
                      src={a.scored.garment.image}
                      alt=""
                      width={120}
                      height={150}
                      loading="lazy"
                      className="w-full aspect-[4/5] object-cover rounded-sm bg-[#e8e2d4]"
                    />
                    <span className="block mt-1.5 text-[14px] font-medium text-[#0A0A0A] leading-snug">{a.scored.garment.name}</span>
                    <span className="block text-[14px] text-[#4a463f]">
                      {inr(a.scored.garment.priceInr)}
                      {a.priceDeltaInr !== 0 && ` (${a.priceDeltaInr > 0 ? '+' : '−'}${inr(Math.abs(a.priceDeltaInr))})`}
                    </span>
                    <span className="block text-[14px] text-[#4a463f]">Look score {sign(a.scoreDelta)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
};

const SaveForm: React.FC<{ defaultName: string }> = ({ defaultName }) => {
  const saveLook = useStudioStore((s) => s.saveLook);
  const [name, setName] = useState('');
  const [done, setDone] = useState<string | null>(null);
  return (
    <form
      className="flex flex-wrap gap-2 items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const s = saveLook(name || defaultName);
        if (s) {
          setDone(s.name);
          setName('');
        }
      }}
    >
      <div className="flex-1 min-w-[180px]">
        <label htmlFor="save-name" className="text-[14px] text-[#4a463f]">Name this look</label>
        <input
          id="save-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder={defaultName}
          className={`block w-full min-h-[48px] rounded-sm border border-[#8a8579] bg-white px-3 text-[16px] text-[#0A0A0A] ${focusRing.replace('#E9C9CF', '#58252D')}`}
        />
      </div>
      <button
        type="submit"
        className={`min-h-[48px] px-5 rounded-full bg-[#58252D] text-[#F7F6F2] text-[15px] font-medium ${focusRing.replace('#E9C9CF', '#58252D')}`}
      >
        Save look
      </button>
      <p role="status" className="basis-full text-[14px] text-[#4a463f] min-h-[20px]">
        {done ? `Saved “${done}”. It now informs your “saved looks” score.` : ''}
      </p>
    </form>
  );
};

export const LookCanvas: React.FC = () => {
  const look = useStudioStore((s) => s.activeLook);
  const looks = useStudioStore((s) => s.looks);
  const empty = useStudioStore((s) => s.empty);
  const dnaTouched = useStudioStore((s) => s.dnaTouched);
  const setActiveLook = useStudioStore((s) => s.setActiveLook);
  const setCompare = useStudioStore((s) => s.setCompare);
  const setDna = useStudioStore((s) => s.setDna);
  const budget = useStudioStore((s) => s.dna.budgetInr);
  const locks = useStudioStore((s) => s.locks);
  const setLocks = useStudioStore((s) => s.setLocks);

  if (!look) {
    return (
      <section aria-label="Your look" className="bg-[#F7F6F2] text-[#0A0A0A] rounded-sm p-6 lg:p-8">
        <h2 className="font-serif text-3xl">No complete look yet</h2>
        <p className="mt-3 text-[16px] max-w-[52ch]">
          {empty?.message ?? 'Describe an occasion in the chat and the stylist will build a look from the catalogue.'}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {empty?.reason === 'budget' && empty.minimumInr && (
            <Chip tone="light" onClick={() => setDna({ budgetInr: Math.min(25000, Math.ceil(empty.minimumInr! / 500) * 500) })}>
              Raise budget to {inr(Math.ceil(empty.minimumInr / 500) * 500)}
            </Chip>
          )}
          {empty?.reason === 'locks' && locks.length > 0 && (
            <Chip tone="light" onClick={() => setLocks([])}>Clear all locks</Chip>
          )}
          {!empty && <Chip tone="light" onClick={() => void sendMessage('Dinner on Saturday, under ₹10,000')}>Try a dinner look</Chip>}
        </div>
      </section>
    );
  }

  const idx = looks.findIndex((l) => l.id === look.id);
  const other = looks.find((l) => l.id !== look.id);

  return (
    <motion.section
      key={look.id}
      initial={{ opacity: 0.6 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      aria-label="Your look"
      className="bg-[#F7F6F2] text-[#0A0A0A] rounded-sm p-5 lg:p-8"
    >
      <div className="flex flex-wrap items-center gap-2">
        <SourceBadge source={look.source} />
        {!dnaTouched && <span className="text-[14px] text-[#4a463f]">Built from a sample profile. Edit Style DNA to make it yours.</span>}
      </div>
      <h2 className="mt-2 font-serif text-[32px] lg:text-[40px] leading-[1.08]" data-testid="look-title">{look.title}</h2>
      <p className="mt-1 text-[14px] text-[#4a463f]">
        Score {look.score} of 100, from rule points. It isn’t a confidence level.
      </p>

      <div className="mt-5">
        <BudgetBar total={look.totalInr} budget={budget} />
      </div>

      <ul className="mt-4" aria-label="Pieces in this look">
        {look.items.map((it) => (
          <ItemRow key={it.garment.id} item={it} look={look} />
        ))}
      </ul>

      {look.adjustments.length > 0 && (
        <p className="text-[14px] text-[#4a463f] mb-3">
          Adjustments: {look.adjustments.map((a) => `${a.label} (${a.points})`).join(', ')}.
        </p>
      )}

      <details className="border-t border-[#cfc9bb] pt-3" open={false}>
        <summary className={`cursor-pointer min-h-[44px] flex items-center font-medium text-[16px] ${focusRing.replace('#E9C9CF', '#58252D')}`}>
          Why this look
        </summary>
        <p className="mt-2 text-[15px] max-w-[62ch]">{look.rationale}</p>
        {look.aiRationale && <p className="mt-2 text-[15px] max-w-[62ch] text-[#58252D]">Claude’s note: {look.aiRationale}</p>}
        <div className="mt-4"><FactorBars look={look} /></div>
      </details>

      <div className="mt-5 border-t border-[#cfc9bb] pt-4">
        <SaveForm defaultName={look.title} />
      </div>

      {looks.length > 1 && (
        <div className="mt-5 border-t border-[#cfc9bb] pt-4">
          <h3 className="font-serif text-xl">Other options</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {looks.map((l, i) => (
              <li key={l.id}>
                <Chip tone="light" pressed={l.id === look.id} onClick={() => setActiveLook(l)}>
                  {i + 1}. {l.title} · {inr(l.totalInr)}
                </Chip>
              </li>
            ))}
          </ul>
          {other && (
            <button
              type="button"
              onClick={() => setCompare([`live:${look.id}`, `live:${other.id}`])}
              className={`mt-3 min-h-[44px] underline underline-offset-4 text-[15px] ${focusRing.replace('#E9C9CF', '#58252D')}`}
            >
              Compare with {idx === 0 ? 'the next option' : 'the top pick'}
            </button>
          )}
        </div>
      )}
    </motion.section>
  );
};
