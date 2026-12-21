import React from 'react';
import type { LookSource } from '../../lib/styledna/types';
import type { MessageSource } from '../../store/studioStore';

export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9C9CF]';

/** Provenance badge: says plainly whether a result came from rules or from Claude. */
export const SourceBadge: React.FC<{ source: LookSource | MessageSource }> = ({ source }) => {
  if (source === 'user') return null;
  const map: Record<string, { text: string; cls: string; title: string }> = {
    rules: {
      text: 'Rule-based',
      cls: 'bg-[#1c1c1c] text-[#F7F6F2] border-[#4a4a4a]',
      title: 'Computed by the Style DNA scoring engine. No AI model was used.',
    },
    claude: {
      text: 'Claude-assisted',
      cls: 'bg-[#58252D] text-[#F7F6F2] border-[#8b4a56]',
      title: 'Claude chose or interpreted this. The engine checked it against your budget and locks.',
    },
    system: {
      text: 'Note',
      cls: 'bg-transparent text-[#d6d4cf] border-[#4a4a4a]',
      title: 'A message from the app, not from the stylist.',
    },
  };
  const m = map[source];
  return (
    <span
      title={m.title}
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${m.cls}`}
    >
      {m.text}
    </span>
  );
};

export const Chip: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean; tone?: 'dark' | 'light' }
> = ({ pressed, tone = 'dark', className = '', children, ...rest }) => {
  const base =
    'inline-flex items-center justify-center min-h-[44px] px-4 rounded-full border text-[14px] font-medium transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed';
  const look =
    tone === 'dark'
      ? pressed
        ? 'bg-[#F7F6F2] text-[#0A0A0A] border-[#F7F6F2]'
        : 'bg-transparent text-[#F7F6F2] border-[#5a5a5a] hover:border-[#F7F6F2]'
      : pressed
        ? 'bg-[#58252D] text-[#F7F6F2] border-[#58252D]'
        : 'bg-transparent text-[#0A0A0A] border-[#9a958b] hover:border-[#0A0A0A]';
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={`${base} ${look} ${tone === 'light' ? focusRing.replace('#E9C9CF', '#58252D') : focusRing} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

export const IconLock: React.FC<{ locked: boolean }> = ({ locked }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="1.5" />
    {locked ? <path d="M8 11V8a4 4 0 0 1 8 0v3" /> : <path d="M8 11V8a4 4 0 0 1 7.5-1.9" />}
  </svg>
);

export const IconSwap: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M4 8h13l-3-3M20 16H7l3 3" />
  </svg>
);

export const IconSend: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

export const IconUpload: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M12 16V5M7 9l5-5 5 5M5 20h14" />
  </svg>
);

export const IconClose: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
