import React from 'react';
import { useStudioStore } from '../../store/studioStore';
import { describeDiff } from '../../lib/styledna/diff';
import {
  AESTHETIC_LABEL, FIT_LABEL, OCCASION_LABEL, SILHOUETTE_HINT, SILHOUETTE_LABEL, TONE_HEX, TONE_LABEL, inr,
} from '../../lib/styledna/format';
import {
  AESTHETICS, BUDGET_MAX, BUDGET_MIN, BUDGET_STEP, FITS, OCCASIONS, SILHOUETTES, TONES,
  type Aesthetic, type Occasion, type Silhouette, type Tone,
} from '../../lib/styledna/types';
import { Chip, focusRing } from './primitives';

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export const DnaSummary: React.FC<{ className?: string }> = ({ className = '' }) => {
  const dna = useStudioStore((s) => s.dna);
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-label="Style DNA summary">
      <div className="flex -space-x-1.5" aria-hidden="true">
        {dna.palette.map((t) => (
          <span key={t} className="h-6 w-6 rounded-full border border-[#F7F6F2]/40" style={{ background: TONE_HEX[t] }} />
        ))}
      </div>
      <span className="text-[14px] text-[#d6d4cf]">{inr(dna.budgetInr)}</span>
    </div>
  );
};

export const DnaPanel: React.FC = () => {
  const dna = useStudioStore((s) => s.dna);
  const touched = useStudioStore((s) => s.dnaTouched);
  const setDna = useStudioStore((s) => s.setDna);
  const resetDna = useStudioStore((s) => s.resetDna);
  const diff = useStudioStore((s) => s.diff);
  const nonce = useStudioStore((s) => s.diffNonce);
  const lines = diff ? describeDiff(diff) : [];

  const group = 'mt-6';
  const h3 = 'font-serif text-[20px] text-[#F7F6F2]';
  const hint = 'text-[14px] text-[#b9b7b2]';

  return (
    <section aria-label="Style DNA" className="px-4 py-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-[#F7F6F2]">Style DNA</h2>
          <p className={`${hint} mt-0.5 max-w-[40ch]`}>
            {touched
              ? 'Only what you chose. Change anything and the looks update at once.'
              : 'A sample profile. Change anything and it becomes yours.'}
          </p>
        </div>
        {touched && (
          <button type="button" onClick={resetDna} className={`min-h-[44px] px-2 text-[14px] underline underline-offset-4 text-[#b9b7b2] hover:text-[#F7F6F2] ${focusRing}`}>
            Reset
          </button>
        )}
      </div>

      <div role="status" aria-live="polite" key={nonce} className={`mt-4 rounded-sm border border-[#3a3a3a] p-3 text-[14px] text-[#F7F6F2] ${lines.length ? '' : 'sr-only'}`} data-testid="dna-diff">
        {lines.length > 0 && (
          <>
            <p className="font-medium">What changed</p>
            <ul className="mt-1 list-disc pl-5 space-y-0.5 text-[#d6d4cf]">
              {lines.map((l) => <li key={l}>{l}</li>)}
            </ul>
          </>
        )}
      </div>

      <fieldset className={group}>
        <legend className={h3}>Palette</legend>
        <p className={hint}>Colours you want to wear.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {TONES.map((t: Tone) => {
            const on = dna.palette.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => setDna({ palette: toggle(dna.palette, t) })}
                className={`inline-flex items-center gap-2 min-h-[44px] pl-2 pr-4 rounded-full border text-[14px] ${on ? 'bg-[#F7F6F2] text-[#0A0A0A] border-[#F7F6F2]' : 'border-[#5a5a5a] text-[#F7F6F2] hover:border-[#F7F6F2]'} ${focusRing}`}
              >
                <span className="h-6 w-6 rounded-full border border-[#8a8a8a]" style={{ background: TONE_HEX[t] }} aria-hidden="true" />
                {TONE_LABEL[t]}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={group}>
        <legend className={h3}>Silhouette</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SILHOUETTES.map((s: Silhouette) => (
            <Chip key={s} pressed={dna.silhouettes.includes(s)} title={SILHOUETTE_HINT[s]} onClick={() => setDna({ silhouettes: toggle(dna.silhouettes, s) })}>
              {SILHOUETTE_LABEL[s]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className={group}>
        <legend className={h3}>Occasions</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {OCCASIONS.map((o: Occasion) => (
            <Chip key={o} pressed={dna.occasions.includes(o)} onClick={() => setDna({ occasions: toggle(dna.occasions, o) })}>
              {OCCASION_LABEL[o]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className={group}>
        <legend className={h3}>Fit</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="group">
          {FITS.map((f) => (
            <Chip key={f} pressed={dna.fit === f} onClick={() => setDna({ fit: dna.fit === f ? null : f })}>
              {FIT_LABEL[f]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className={group}>
        <legend className={h3}>Aesthetic</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {AESTHETICS.map((a: Aesthetic) => (
            <Chip key={a} pressed={dna.aesthetics.includes(a)} onClick={() => setDna({ aesthetics: toggle(dna.aesthetics, a) })}>
              {AESTHETIC_LABEL[a]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div className={group}>
        <label htmlFor="dna-budget" className={`${h3} block`}>Budget: {inr(dna.budgetInr)}</label>
        <p className={hint}>The most the whole look may cost.</p>
        <input
          id="dna-budget"
          type="range"
          min={BUDGET_MIN}
          max={BUDGET_MAX}
          step={BUDGET_STEP}
          value={dna.budgetInr}
          onChange={(e) => setDna({ budgetInr: Number(e.target.value) })}
          aria-valuetext={inr(dna.budgetInr)}
          style={{ height: 44 }} className={`mt-2 w-full accent-[#C98A97] ${focusRing}`}
        />
        <div className="flex justify-between text-[14px] text-[#b9b7b2]">
          <span>{inr(BUDGET_MIN)}</span><span>{inr(BUDGET_MAX)}</span>
        </div>
      </div>
    </section>
  );
};
