import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { colors } from '../../config/designTokensRefined';
import { useAtelierStore } from '../../store/atelierStore';

export const MAX_MESSAGE_LENGTH = 500;
export const INPUT_PLACEHOLDER = 'Tell me more about your moment or mood...';

const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const TRANSITION = '150ms ease-out';
const LINE_HEIGHT = 1.5;
const FONT_SIZE = 14;
const MIN_ROWS = 2;
const MAX_ROWS = 8;

export interface InputComposerProps {
  /** Optional hooks for the utility actions. */
  onMoodBoard?: () => void;
  onStyleQuiz?: () => void;
  /** Called after the user's message is added to the store (triggers AI analysis). */
  onSend?: (content: string) => void;
}

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export function InputComposer({ onMoodBoard, onStyleQuiz, onSend }: InputComposerProps = {}) {
  const addMessage = useAtelierStore((s) => s.addMessage);
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [sendHover, setSendHover] = useState(false);
  const [hoveredUtil, setHoveredUtil] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  const counterId = useId();

  const canSend = value.trim().length > 0;

  // Auto-resize: grow/shrink with content between MIN_ROWS and MAX_ROWS.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const minH = FONT_SIZE * LINE_HEIGHT * MIN_ROWS + 24;
    const maxH = FONT_SIZE * LINE_HEIGHT * MAX_ROWS + 24;
    el.style.height = `${Math.min(Math.max(el.scrollHeight, minH), maxH)}px`;
  }, [value]);

  const send = useCallback(() => {
    const content = value.trim();
    if (!content) return;
    addMessage({ id: newId(), role: 'user', content, timestamp: new Date() });
    setValue('');
    onSend?.(content);
  }, [value, addMessage, onSend]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      send();
    }
  };

  const textareaStyle: CSSProperties = {
    flex: 1,
    boxSizing: 'border-box',
    minHeight: FONT_SIZE * LINE_HEIGHT * MIN_ROWS + 24,
    padding: focused ? '11px 13px' : '12px 14px', // keeps size stable as border grows 1px -> 2px
    fontFamily: FONT,
    fontSize: FONT_SIZE,
    lineHeight: LINE_HEIGHT,
    color: colors.ivory,
    background: 'rgba(45, 29, 29, 0.6)',
    border: `${focused ? 2 : 1}px solid ${focused ? colors.burgundyLight : 'rgba(139, 90, 110, 0.3)'}`,
    borderRadius: 2,
    outline: 'none',
    resize: 'none',
    boxShadow: focused ? '0 0 0 3px rgba(88, 37, 45, 0.2)' : 'none',
    transition: `border-color ${TRANSITION}, box-shadow ${TRANSITION}`,
  };

  const sendStyle: CSSProperties = {
    alignSelf: 'flex-end',
    padding: '12px 28px',
    fontFamily: FONT,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: colors.ivory,
    background: canSend && sendHover ? colors.burgundyDark : colors.burgundy,
    border: 'none',
    borderRadius: 2,
    opacity: canSend ? 1 : 0.5,
    cursor: canSend ? 'pointer' : 'not-allowed',
    transition: `background-color ${TRANSITION}, opacity ${TRANSITION}`,
  };

  const utilStyle = (id: string): CSSProperties => {
    const hot = hoveredUtil === id;
    return {
      padding: '8px 14px',
      fontFamily: FONT,
      fontSize: 11,
      fontWeight: 600,
      textTransform: 'uppercase',
      color: hot ? colors.ivory : colors.burgundyLight,
      background: hot ? 'rgba(88, 37, 45, 0.15)' : 'transparent',
      border: `1px solid ${hot ? colors.burgundyLight : 'rgba(139, 90, 110, 0.4)'}`,
      borderRadius: 2,
      cursor: 'pointer',
      transition: `color ${TRANSITION}, border-color ${TRANSITION}, background-color ${TRANSITION}`,
    };
  };

  const utilities = [
    { id: 'mood', label: '📸 Mood Board', aria: 'Upload a mood board', onClick: onMoodBoard },
    { id: 'quiz', label: '✨ Style Quiz', aria: 'Take the style quiz', onClick: onStyleQuiz },
  ];

  return (
    <section
      aria-label="Message composer"
      style={{
        boxSizing: 'border-box',
        padding: 32,
        background: 'rgba(45, 29, 29, 0.4)',
        borderTop: `1px solid rgba(139, 90, 110, 0.3)`,
      }}
    >
      <div style={{ display: 'flex', gap: 10 }}>
        <textarea
          ref={ref}
          value={value}
          rows={MIN_ROWS}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder={INPUT_PLACEHOLDER}
          aria-label="Message"
          aria-describedby={counterId}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={textareaStyle}
        />
        <button
          type="button"
          aria-label="Send message"
          disabled={!canSend}
          onClick={send}
          onMouseEnter={() => setSendHover(true)}
          onMouseLeave={() => setSendHover(false)}
          style={sendStyle}
        >
          Send
        </button>
      </div>
      <div
        id={counterId}
        style={{
          marginTop: 6,
          fontFamily: FONT,
          fontSize: 11,
          color: colors.burgundyLight,
          textAlign: 'right',
        }}
      >
        {value.length}/{MAX_MESSAGE_LENGTH} · Ctrl+Enter to send
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {utilities.map((u) => (
          <button
            key={u.id}
            type="button"
            aria-label={u.aria}
            onClick={u.onClick}
            onMouseEnter={() => setHoveredUtil(u.id)}
            onMouseLeave={() => setHoveredUtil(null)}
            style={utilStyle(u.id)}
          >
            {u.label}
          </button>
        ))}
      </div>
    </section>
  );
}

export default InputComposer;
