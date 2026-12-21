import { motion, useReducedMotion } from 'framer-motion';
import { colors } from '../../config/designTokensRefined';
import type { ConversationMessage } from '../../store/atelierStore';

const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export interface MessageBubbleProps {
  message: ConversationMessage;
}

const formatTime = (d: Date): string =>
  Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

/** A single message: user right-aligned, assistant left-aligned, optional context highlight. */
export function MessageBubble({ message }: MessageBubbleProps) {
  const reduce = useReducedMotion();
  const isUser = message.role === 'user';
  const label = isUser ? 'You' : 'AI Stylist';
  const timestamp = message.timestamp instanceof Date ? message.timestamp : new Date(message.timestamp);

  return (
    <motion.article
      data-testid="message-bubble"
      data-role={message.role}
      aria-label={`${label} message`}
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.4, ease: 'easeOut' }}
      style={{
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        maxWidth: '85%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
        gap: 6,
        fontFamily: FONT,
      }}
    >
      <header style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: colors.burgundyLight,
          }}
        >
          {label}
        </span>
        <time
          dateTime={Number.isNaN(timestamp.getTime()) ? undefined : timestamp.toISOString()}
          style={{ fontSize: 11, color: colors.burgundyLight }}
        >
          {formatTime(timestamp)}
        </time>
      </header>

      {message.contextBox && (
        <aside
          data-testid="context-highlight"
          aria-label="Referenced context"
          style={{
            background: 'rgba(139, 90, 110, 0.15)',
            borderLeft: `2px solid ${colors.burgundyLight}`,
            padding: '12px 16px',
            fontSize: 13,
            fontStyle: 'italic',
            color: colors.burgundyLight,
            lineHeight: 1.5,
            textAlign: 'left',
          }}
        >
          {message.contextBox}
        </aside>
      )}

      <p
        style={{
          margin: 0,
          fontSize: 14,
          lineHeight: 1.6,
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          textAlign: 'left',
          color: isUser ? colors.ivory : colors.ivory,
          background: isUser ? 'rgba(88, 37, 45, 0.3)' : 'transparent',
          padding: isUser ? '10px 14px' : 0,
          borderRadius: isUser ? 4 : 0,
        }}
      >
        {message.content}
      </p>
    </motion.article>
  );
}
