import React, { useEffect, useRef, useState } from 'react';
import { useStudioStore } from '../../store/studioStore';
import { sendMessage, regenerate } from '../../services/studio';
import { SUGGESTED_PROMPTS } from '../../lib/styledna/intent';
import { markPromptConsumed, wasPromptConsumed } from '../../lib/promptHandoff';
import { Chip, IconSend, SourceBadge, focusRing } from './primitives';

export const ChatPanel: React.FC<{ initialPrompt?: string; promptKey?: string; onPromptConsumed?: () => void; onViewLook?: () => void }> = ({ initialPrompt, promptKey, onPromptConsumed, onViewLook }) => {
  const messages = useStudioStore((s) => s.messages);
  const pending = useStudioStore((s) => s.pending);
  const aiAvailable = useStudioStore((s) => s.ai.available);
  const clearChat = useStudioStore((s) => s.clearChat);
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length, pending]);

  useEffect(() => {
    if (!initialPrompt || !promptKey) return;
    // Once per history entry, across reloads, remounts and back navigation (not just per mount).
    if (wasPromptConsumed(promptKey)) {
      onPromptConsumed?.();
      return;
    }
    markPromptConsumed(promptKey);
    onPromptConsumed?.();
    void sendMessage(initialPrompt);
  }, [initialPrompt, promptKey, onPromptConsumed]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || pending) return;
    setText('');
    void sendMessage(t);
  };

  return (
    <section aria-label="Stylist conversation" className="flex flex-col h-full min-h-0">
      <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3 border-b border-[#2a2a2a]">
        <div>
          <h2 className="font-serif text-2xl text-[#F7F6F2]">Stylist</h2>
          <p className="text-[14px] text-[#b9b7b2] mt-0.5 max-w-[34ch]">
            {aiAvailable
              ? 'Claude reads what the rules can’t. The engine still checks budget and locks.'
              : 'Running on the rule-based engine. Phrases it knows work best.'}
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={clearChat}
            className={`min-h-[44px] px-2 text-[14px] text-[#b9b7b2] underline underline-offset-4 hover:text-[#F7F6F2] ${focusRing}`}
          >
            Clear chat
          </button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-5" role="log" aria-live="polite" aria-label="Conversation">
        {messages.length === 0 && (
          <div>
            <p className="font-serif text-[22px] leading-snug text-[#F7F6F2] max-w-[22ch]">
              Tell me where you’re going and what you can spend.
            </p>
            <p className="text-[14px] text-[#b9b7b2] mt-2 max-w-[40ch]">
              Mention an occasion, colours, fit or a budget in ₹. You can change anything afterwards: “swap the shoes”, “make it cheaper”, “lock the top”.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((p) => (
                <Chip key={p} onClick={() => void sendMessage(p)} disabled={pending} className="text-left">
                  {p}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => {
          const isLast = i === messages.length - 1;
          return m.role === 'user' ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-[#58252D] px-4 py-2.5 text-[15px] text-[#F7F6F2]">
                {m.content}
              </p>
            </div>
          ) : (
            <div key={m.id} className="max-w-[92%]">
              <div className="mb-1.5">
                <SourceBadge source={m.source} />
              </div>
              <p className="text-[15px] leading-relaxed text-[#F7F6F2] whitespace-pre-line">{m.content}</p>
              {m.understood && m.understood.length > 0 && (
                <p className="mt-2 text-[14px] text-[#b9b7b2]">
                  <span className="text-[#F7F6F2]">I understood:</span>{' '}
                  {m.understood.map((u) => `${u.label} ${u.value}`).join(', ')}
                </p>
              )}
              {isLast && m.chips && m.chips.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {m.chips.map((c) => (
                    <Chip key={c} onClick={() => void sendMessage(c)} disabled={pending}>
                      {c}
                    </Chip>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {onViewLook && !pending && messages.length > 0 && messages[messages.length - 1].role === 'assistant' && (
          <button type="button" onClick={onViewLook} className={`lg:hidden min-h-[48px] px-5 rounded-full bg-[#F7F6F2] text-[#0A0A0A] text-[15px] font-medium ${focusRing}`}>
            View the look
          </button>
        )}
        {pending && (
          <p className="text-[14px] text-[#b9b7b2]" role="status">
            {aiAvailable ? 'Working it out with Claude…' : 'Working it out…'}
          </p>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="border-t border-[#2a2a2a] p-3 flex gap-2 items-end">
        <label className="sr-only" htmlFor="studio-input">Describe an occasion or ask for a change</label>
        <input
          id="studio-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          autoComplete="off"
          placeholder="e.g. dinner on Saturday, under ₹10,000"
          className={`flex-1 min-w-0 min-h-[48px] rounded-full bg-[#161616] border border-[#4a4a4a] px-5 text-[16px] text-[#F7F6F2] placeholder:text-[#9a9892] ${focusRing}`}
        />
        <button
          type="submit"
          disabled={!text.trim() || pending}
          aria-label="Send"
          className={`min-h-[48px] min-w-[48px] rounded-full bg-[#F7F6F2] text-[#0A0A0A] inline-flex items-center justify-center disabled:opacity-40 ${focusRing}`}
        >
          <IconSend />
        </button>
        <button
          type="button"
          onClick={regenerate}
          disabled={pending}
          className={`hidden sm:inline-flex min-h-[48px] px-4 rounded-full border border-[#5a5a5a] text-[14px] text-[#F7F6F2] items-center hover:border-[#F7F6F2] disabled:opacity-40 ${focusRing}`}
        >
          New look
        </button>
      </form>
    </section>
  );
};
