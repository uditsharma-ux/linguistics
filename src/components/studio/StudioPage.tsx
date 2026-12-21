import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useStudioStore } from '../../store/studioStore';
import { initStudio } from '../../services/studio';
import { ChatPanel } from './ChatPanel';
import { LookCanvas } from './LookCanvas';
import { DnaPanel, DnaSummary } from './DnaPanel';
import { SavedPanel } from './SavedPanel';
import { ComparePanel } from './ComparePanel';
import { focusRing } from './primitives';

type Tab = 'stylist' | 'look' | 'dna' | 'saved';
const TABS: { id: Tab; label: string }[] = [
  { id: 'stylist', label: 'Stylist' },
  { id: 'look', label: 'Look' },
  { id: 'dna', label: 'Style DNA' },
  { id: 'saved', label: 'Saved' },
];

const ModeBanner: React.FC = () => {
  const ai = useStudioStore((s) => s.ai);
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="How results are made" className="bg-[#14090b] border-b border-[#2a2a2a] shrink-0">
      <div className="mx-auto max-w-[1500px] px-4 lg:px-8 py-0.5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <p className="text-[14px] text-[#F7F6F2]" data-testid="mode-status">
          {!ai.checked
            ? 'Checking whether Claude is connected…'
            : ai.available
              ? 'Claude is connected. Results are labelled Rule-based or Claude-assisted.'
              : 'Claude isn’t connected. Results are rule-based.'}
        </p>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={`min-h-[44px] text-[14px] underline underline-offset-4 text-[#e9c9cf] ${focusRing}`}
        >
          How this works
        </button>
      </div>
      {open && (
        <div className="mx-auto max-w-[1500px] px-4 lg:px-8 pb-4 text-[14px] text-[#d6d4cf] grid gap-3 md:grid-cols-3">
          <p><span className="text-[#F7F6F2] font-medium">Rule-based.</span> A scoring engine ranks every catalogue piece on palette, occasion, aesthetic, silhouette, fit and your saved looks. It always enforces your budget and locks.</p>
          <p><span className="text-[#F7F6F2] font-medium">Claude-assisted.</span> When connected, Claude reads phrasing the rules don’t know and picks from the engine’s budget-checked shortlist. The app re-checks its pick and falls back to rules if it breaks a limit.</p>
          <p><span className="text-[#F7F6F2] font-medium">Edits.</span> Swap, lock, cheaper, more formal and the like are always done by rules, so they are predictable.</p>
        </div>
      )}
    </section>
  );
};

export const StudioPage: React.FC = () => {
  const [tab, setTab] = useState<Tab>('stylist');
  const notice = useStudioStore((s) => s.notice);
  const setNotice = useStudioStore((s) => s.setNotice);
  const location = useLocation();
  const prompt = (location.state as { prompt?: string } | null)?.prompt;

  useEffect(() => { void initStudio(); }, []);

  const panel = (id: Tab) => `${tab === id ? 'block' : 'hidden'} lg:block`;

  return (
    <div className="bg-[#0A0A0A] text-[#F7F6F2] h-[calc(100dvh-56px)] lg:h-[calc(100dvh-64px)] flex flex-col">
      <ModeBanner />
      {notice && (
        <div role="alert" className="bg-[#58252D] text-[#F7F6F2] px-4 py-2 text-[14px] flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className={`min-h-[44px] px-3 underline ${focusRing}`}>Dismiss</button>
        </div>
      )}
      <main
        id="studio"
        data-testid="studio"
        className="flex-1 min-h-0 mx-auto w-full max-w-[1500px] lg:grid lg:grid-cols-[minmax(340px,400px)_minmax(0,1fr)_minmax(320px,380px)]"
      >
        <h1 className="sr-only">Styling studio</h1>
        <div className={`${panel('stylist')} h-full min-h-0 lg:border-r border-[#2a2a2a]`}>
          <ChatPanel initialPrompt={prompt} onViewLook={() => setTab('look')} />
        </div>
        <div className={`${panel('look')} h-full min-h-0 overflow-y-auto p-4 lg:p-8`}>
          <LookCanvas />
        </div>
        <aside className={`${tab === 'dna' || tab === 'saved' ? 'block' : 'hidden'} lg:block h-full min-h-0 overflow-y-auto lg:border-l border-[#2a2a2a]`}>
          <div className={`${tab === 'dna' ? 'block' : 'hidden'} lg:block`}><DnaPanel /></div>
          <div className={`${tab === 'saved' ? 'block' : 'hidden'} lg:block lg:border-t border-[#2a2a2a]`}><SavedPanel /></div>
        </aside>
      </main>

      <nav aria-label="Studio sections" className="lg:hidden shrink-0 bg-[#0A0A0A] border-t border-[#2a2a2a]">
        <ul className="grid grid-cols-4">
          {TABS.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={() => setTab(t.id)}
                className={`w-full min-h-[64px] flex flex-col items-center justify-center gap-0.5 text-[14px] ${
                  tab === t.id ? 'text-[#F7F6F2] font-semibold' : 'text-[#b9b7b2]'
                } ${focusRing}`}
              >
                <span className={`h-0.5 w-6 rounded-full ${tab === t.id ? 'bg-[#F7F6F2]' : 'bg-transparent'}`} aria-hidden="true" />
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <ComparePanel />
    </div>
  );
};

export { DnaSummary };
export default StudioPage;
