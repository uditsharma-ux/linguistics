import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { colors } from '../../config/designTokensRefined';
import { useAtelierStore } from '../../store/atelierStore';
import { InputComposer } from './InputComposer';
import { MessageBubble } from './MessageBubble';

const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export interface ConversationPanelProps {
  /**
   * Show the assistant typing indicator. When omitted, it is shown while an AI
   * request is in flight (store `pendingRequests`).
   */
  isTyping?: boolean;
  /** Forwarded to the composer: runs AI analysis for a sent message. */
  onSend?: (content: string) => void;
  /** Invoked by the error banner's Retry button. */
  onRetry?: () => void;
}

function TypingIndicator() {
  const reduce = useReducedMotion();
  return (
    <div
      role="status"
      aria-label="AI Stylist is typing"
      data-testid="typing-indicator"
      style={{ alignSelf: 'flex-start', display: 'flex', gap: 4, padding: '8px 0' }}
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          data-testid="typing-dot"
          aria-hidden="true"
          animate={reduce ? { opacity: 0.6 } : { opacity: [0.25, 1, 0.25] }}
          transition={
            reduce ? { duration: 0 } : { duration: 1.2, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }
          }
          style={{ width: 6, height: 6, borderRadius: '50%', background: colors.burgundy, display: 'block' }}
        />
      ))}
    </div>
  );
}

export function ConversationPanel({ isTyping, onSend, onRetry }: ConversationPanelProps = {}) {
  const messages = useAtelierStore((s) => s.conversationMessages);
  const pending = useAtelierStore((s) => s.pendingRequests);
  const aiError = useAtelierStore((s) => s.aiError);
  const reduce = useReducedMotion();
  const endRef = useRef<HTMLDivElement>(null);

  const typing = isTyping ?? pending > 0;

  // Smooth scroll to the newest message / typing indicator.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'end' });
  }, [messages.length, typing, aiError, reduce]);

  return (
    <section
      aria-label="Conversation"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 56px)',
        width: '100%',
        maxWidth: 640,
        margin: '0 auto',
        background: colors.charcoal,
        fontFamily: FONT,
      }}
    >
      <div
        role="log"
        aria-live="polite"
        aria-label="Message history"
        data-testid="message-list"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          scrollbarWidth: 'thin',
          scrollbarColor: `${colors.burgundy} transparent`,
        }}
      >
        {messages.length === 0 ? (
          <div
            data-testid="empty-state"
            style={{
              margin: 'auto',
              textAlign: 'center',
              color: colors.burgundyLight,
              fontSize: 14,
              lineHeight: 1.6,
            }}
          >
            <p style={{ margin: 0, fontWeight: 600, color: colors.ivory }}>Start a Conversation</p>
            <p style={{ margin: '4px 0 0', color: colors.burgundyLight }}>Tell your stylist about the moment you're dressing for.</p>
          </div>
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}
        {typing && <TypingIndicator />}
        {aiError && (
          <div
            role="alert"
            data-testid="ai-error"
            style={{
              alignSelf: 'flex-start',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              padding: '12px 16px',
              border: `1px solid ${colors.burgundyLight}`,
              borderRadius: 2,
              backgroundColor: 'rgba(139, 90, 110, 0.1)',
              color: colors.ivory,
              fontSize: 14,
              lineHeight: 1.5,
            }}
          >
            <span>{aiError.message}</span>
            {aiError.retryable && onRetry && (
              <button
                type="button"
                onClick={onRetry}
                style={{
                  minHeight: 44,
                  padding: '0 16px',
                  fontFamily: FONT,
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: colors.burgundy,
                  background: 'transparent',
                  border: `1px solid ${colors.burgundy}`,
                  borderRadius: 2,
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            )}
          </div>
        )}
        <div ref={endRef} aria-hidden="true" />
      </div>

      <div style={{ flexShrink: 0 }}>
        <InputComposer onSend={onSend} />
      </div>

      {/* Demo mode indicator */}
      <div
        data-testid="demo-mode-indicator"
        style={{
          flexShrink: 0,
          padding: '12px 32px',
          backgroundColor: colors.ivory,
          borderTop: `1px solid ${colors.burgundyLight}`,
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: colors.burgundyLight,
          textAlign: 'center',
        }}
      >
        🤖 DEMO MODE • AI responses are simulated. Set ANTHROPIC_API_KEY for real recommendations.
      </div>
    </section>
  );
}
