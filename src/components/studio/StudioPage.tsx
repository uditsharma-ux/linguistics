import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  const live = ai.checked && ai.available;
  const label = live ? 'Claude-assisted' : 'Interactive demo';
  const summary = !ai.checked
    ? 'Checking the recommendation engine…'
    : live
      ? 'Claude helps interpret requests. Every result is labelled Rule-based or Claude-assisted.'
      : 'Recommendations come from a rule-based engine, not an AI model.';
  return (
    <section aria-label="About these recommendations" className="shrink-0 border-b border-[#2a2a2a] bg-[#0A0A0A]">
      <div className="mx-auto max-w-[1500px] px-4 lg:px-8 flex flex-wrap items-center gap-x-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#4a4a4a] px-3 py-1 text-[13px] font-medium text-[#F7F6F2] my-1.5">
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-[#E9C9CF]' : 'bg-[#b9b7b2]'}`} />
          {label}
        </span>
        <p className="hidden sm:block text-[14px] text-[#b9b7b2]" data-testid="mode-status">{summary}</p>
        <span className="sr-only sm:hidden" data-testid="mode-status-sr">{summary}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="mode-explainer"
          onClick={() => setOpen((o) => !o)}
          className={`ml-auto min-h-[44px] px-1 text-[14px] underline underline-offset-4 text-[#d6d4cf] hover:text-[#F7F6F2] ${focusRing}`}
        >
          How it works
        </button>
      </div>
      {open && (
        <div id="mode-explainer" className="mx-auto max-w-[1500px] px-4 lg:px-8 pb-4 text-[14px] text-[#d6d4cf] grid gap-3 md:grid-cols-3">
          <p><span className="text-[#F7F6F2] font-medium">Rule-based engine.</span> It scores every catalogue piece on palette, occasion, aesthetic, silhouette, fit and your saved looks, then builds complete looks inside your budget and locks. No AI model is involved in this demo, and each point is shown under “Why this look”.</p>
          <p><span className="text-[#F7F6F2] font-medium">Claude, when connected.</span> A Claude key would let Claude read phrasing the rules don’t know and pick from the engine’s shortlist. The app re-checks that pick and falls back to rules if it breaks a limit. It isn’t switched on in this preview.</p>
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
  const navigate = useNavigate();
  const prompt = (location.state as { prompt?: string } | null)?.prompt;
  // Drop the prompt from this history entry once it has been handed to the chat, so a reload
  // or back/forward navigation can never send it again.
  const clearPrompt = useCallback(() => {
    if (prompt) navigate(location.pathname, { replace: true, state: null });
  }, [prompt, navigate, location.pathname]);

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
          <ChatPanel initialPrompt={prompt} promptKey={location.key} onPromptConsumed={clearPrompt} onViewLook={() => setTab('look')} />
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
