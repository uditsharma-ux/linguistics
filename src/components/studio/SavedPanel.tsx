import React, { useRef, useState } from 'react';
import { useStudioStore, MAX_OWNED } from '../../store/studioStore';
import { getGarment } from '../../lib/styledna/catalog';
import { inr, TONE_LABEL } from '../../lib/styledna/format';
import { SLOTS, SLOT_LABEL, TONES, type Slot, type Tone } from '../../lib/styledna/types';
import { addOwnPiece, prepareOwnPiece, type PieceDraft } from '../../services/studio';
import { SourceBadge, IconClose, IconUpload, focusRing } from './primitives';

export const SavedPanel: React.FC = () => {
  const saved = useStudioStore((s) => s.savedLooks);
  const loadSaved = useStudioStore((s) => s.loadSaved);
  const deleteSaved = useStudioStore((s) => s.deleteSaved);
  const setCompare = useStudioStore((s) => s.setCompare);
  const active = useStudioStore((s) => s.activeLook);
  const [picked, setPicked] = useState<string | null>(null);

  const compareWith = (id: string) => {
    if (active) setCompare([`live:${active.id}`, `saved:${id}`]);
  };

  return (
    <section aria-label="Saved looks" className="px-4 py-5">
      <h2 className="font-serif text-2xl text-[#F7F6F2]">Saved looks</h2>
      {saved.length === 0 ? (
        <div className="mt-3">
          <p className="text-[15px] text-[#d6d4cf] max-w-[42ch]">
            Nothing saved yet. Save a look from the Look tab and it will be kept on this device. Saved looks also nudge future scores toward what you like.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-5">
          {saved.map((l) => {
            const items = l.itemIds.map((id) => getGarment(id) ?? l.owned.find((o) => o.id === id)).filter(Boolean);
            return (
              <li key={l.id} className="border-t border-[#2a2a2a] pt-4">
                <div className="flex gap-1.5">
                  {items.slice(0, 5).map((g) => (
                    <img key={g!.id} src={g!.image} alt={g!.name} width={56} height={70} loading="lazy" className="h-[70px] w-14 object-cover rounded-sm bg-[#e8e2d4]" />
                  ))}
                </div>
                <h3 className="mt-2 font-serif text-[20px] text-[#F7F6F2]">{l.name}</h3>
                <p className="text-[14px] text-[#b9b7b2]">{inr(l.totalInr)}, score {l.score}</p>
                <div className="mt-1"><SourceBadge source={l.source} /></div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => loadSaved(l.id)} className={`min-h-[44px] px-4 rounded-full border border-[#5a5a5a] text-[14px] text-[#F7F6F2] hover:border-[#F7F6F2] ${focusRing}`}>Open</button>
                  <button type="button" disabled={!active} onClick={() => compareWith(l.id)} className={`min-h-[44px] px-4 rounded-full border border-[#5a5a5a] text-[14px] text-[#F7F6F2] hover:border-[#F7F6F2] disabled:opacity-40 ${focusRing}`}>Compare with current</button>
                  {picked === l.id ? (
                    <>
                      <button type="button" onClick={() => { deleteSaved(l.id); setPicked(null); }} className={`min-h-[44px] px-4 rounded-full bg-[#58252D] text-[14px] text-[#F7F6F2] ${focusRing}`}>Confirm delete</button>
                      <button type="button" onClick={() => setPicked(null)} className={`min-h-[44px] px-3 text-[14px] underline ${focusRing} text-[#d6d4cf]`}>Cancel</button>
                    </>
                  ) : (
                    <button type="button" aria-label={`Delete ${l.name}`} onClick={() => setPicked(l.id)} className={`min-h-[44px] px-3 text-[14px] underline underline-offset-4 text-[#b9b7b2] hover:text-[#F7F6F2] ${focusRing}`}>Delete</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Wardrobe />
    </section>
  );
};

const Wardrobe: React.FC = () => {
  const owned = useStudioStore((s) => s.owned);
  const remove = useStudioStore((s) => s.removeOwned);
  const aiAvailable = useStudioStore((s) => s.ai.available);
  const [draft, setDraft] = useState<PieceDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    setBusy(true);
    try {
      setDraft(await prepareOwnPiece(f));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not use that photo.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const field = `block w-full min-h-[44px] rounded-sm bg-[#161616] border border-[#4a4a4a] px-3 text-[16px] text-[#F7F6F2] ${focusRing}`;

  return (
    <div className="mt-10 border-t border-[#2a2a2a] pt-6">
      <h2 className="font-serif text-2xl text-[#F7F6F2]">Your clothes</h2>
      <p className="mt-1 text-[14px] text-[#b9b7b2] max-w-[44ch]">
        Add a photo of something you own. It costs ₹0 and is scored on colour only
        {aiAvailable ? '; Claude pre-fills the tags and you can correct them.' : ', and you tag it yourself.'}{' '}
        Photos stay on this device.
      </p>

      {owned.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3">
          {owned.map((g) => (
            <li key={g.id} className="relative">
              <img src={g.image} alt={`${g.name}, ${g.colorName}`} width={160} height={200} className="w-full aspect-[4/5] object-cover rounded-sm bg-[#e8e2d4]" />
              <p className="mt-1 text-[14px] text-[#F7F6F2]">{g.name}</p>
              <p className="text-[14px] text-[#b9b7b2]">{SLOT_LABEL[g.slot]}</p>
              <button type="button" aria-label={`Remove ${g.name}`} onClick={() => remove(g.id)} className={`absolute top-1 right-1 h-11 w-11 rounded-full bg-[#0A0A0A]/80 text-[#F7F6F2] inline-flex items-center justify-center ${focusRing}`}>
                <IconClose />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!draft && (
        <>
          <input ref={input} id="own-file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
          <label
            htmlFor="own-file"
            className={`mt-4 inline-flex items-center gap-2 min-h-[48px] px-5 rounded-full border border-[#F7F6F2] text-[15px] text-[#F7F6F2] cursor-pointer hover:bg-[#F7F6F2] hover:text-[#0A0A0A] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#E9C9CF] ${owned.length >= MAX_OWNED ? 'opacity-40 pointer-events-none' : ''}`}
          >
            <IconUpload /> {busy ? 'Reading photo…' : 'Add a piece'}
          </label>
        </>
      )}
      {error && <p role="alert" className="mt-2 text-[14px] text-[#F2B8B8]">{error}</p>}

      {draft && (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (addOwnPiece(draft)) setDraft(null);
          }}
        >
          <img src={draft.thumb} alt="Preview of your piece" width={120} height={150} className="h-[150px] w-[120px] object-cover rounded-sm" />
          {draft.suggestedByAi && <p className="text-[14px] text-[#b9b7b2]">Claude suggested these tags. Check them.</p>}
          <div>
            <label htmlFor="own-name" className="text-[14px] text-[#d6d4cf]">Name</label>
            <input id="own-name" className={field} value={draft.name} maxLength={40} placeholder="e.g. Grey wool coat" onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          </div>
          <div>
            <label htmlFor="own-slot" className="text-[14px] text-[#d6d4cf]">Type</label>
            <select id="own-slot" className={field} value={draft.slot} onChange={(e) => setDraft({ ...draft, slot: e.target.value as Slot })}>
              {SLOTS.map((s) => <option key={s} value={s}>{SLOT_LABEL[s]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="own-tone" className="text-[14px] text-[#d6d4cf]">Closest colour</label>
            <select id="own-tone" className={field} value={draft.tone} onChange={(e) => setDraft({ ...draft, tone: e.target.value as Tone, colorName: TONE_LABEL[e.target.value as Tone] })}>
              {TONES.map((t) => <option key={t} value={t}>{TONE_LABEL[t]}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className={`min-h-[48px] px-5 rounded-full bg-[#F7F6F2] text-[#0A0A0A] text-[15px] font-medium ${focusRing}`}>Add to my clothes</button>
            <button type="button" onClick={() => setDraft(null)} className={`min-h-[48px] px-4 text-[15px] underline text-[#d6d4cf] ${focusRing}`}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
};
