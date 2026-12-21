// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConversationPanel } from '../../../src/components/features/ConversationPanel';
import { MessageBubble } from '../../../src/components/features/MessageBubble';
import { useAtelierStore } from '../../../src/store/atelierStore';
import type { ConversationMessage } from '../../../src/store/atelierStore';

const msg = (over: Partial<ConversationMessage> = {}): ConversationMessage => ({
  id: Math.random().toString(36).slice(2),
  role: 'assistant',
  content: 'Hello',
  timestamp: new Date('2026-01-01T10:00:00Z'),
  ...over,
});

const scrollSpy = vi.fn();

beforeEach(() => {
  scrollSpy.mockClear();
  Element.prototype.scrollIntoView = scrollSpy as unknown as typeof Element.prototype.scrollIntoView;
  act(() => {
    useAtelierStore.getState().clearConversation();
    useAtelierStore.setState({ aiError: null, pendingRequests: 0 });
  });
});
afterEach(cleanup);

describe('MessageBubble', () => {
  it('right-aligns user and left-aligns assistant messages', () => {
    const { rerender } = render(<MessageBubble message={msg({ role: 'user' })} />);
    expect(screen.getByTestId('message-bubble').style.alignSelf).toBe('flex-end');
    expect(screen.getByText('You')).toBeTruthy();
    rerender(<MessageBubble message={msg({ role: 'assistant' })} />);
    expect(screen.getByTestId('message-bubble').style.alignSelf).toBe('flex-start');
    expect(screen.getByText('AI Stylist')).toBeTruthy();
  });

  it('uses semantic elements', () => {
    render(<MessageBubble message={msg()} />);
    const el = screen.getByTestId('message-bubble');
    expect(el.tagName).toBe('ARTICLE');
    expect(el.querySelector('time')).toBeTruthy();
  });

  it('renders context highlight with gray background only when contextBox is set', () => {
    const { rerender } = render(<MessageBubble message={msg()} />);
    expect(screen.queryByTestId('context-highlight')).toBeNull();
    rerender(<MessageBubble message={msg({ contextBox: 'Linen blazer' })} />);
    const ctx = screen.getByTestId('context-highlight');
    expect(ctx.textContent).toBe('Linen blazer');
    expect(ctx.style.fontStyle).toBe('italic');
    expect(ctx.style.background).not.toBe('');
  });
});

describe('ConversationPanel', () => {
  it('shows empty state with no messages', () => {
    render(<ConversationPanel />);
    expect(screen.getByTestId('empty-state').textContent).toContain('Start a Conversation');
    expect(screen.queryByTestId('typing-indicator')).toBeNull();
  });

  it('renders messages from the store and updates on add', () => {
    render(<ConversationPanel />);
    act(() => useAtelierStore.getState().addMessage(msg({ content: 'First' })));
    act(() => useAtelierStore.getState().addMessage(msg({ role: 'user', content: 'Second' })));
    const list = screen.getByTestId('message-list');
    expect(within(list).getAllByTestId('message-bubble')).toHaveLength(2);
    expect(screen.queryByTestId('empty-state')).toBeNull();
    expect(screen.getByText('Second')).toBeTruthy();
  });

  it('has a scrollable log region and the input composer', () => {
    render(<ConversationPanel />);
    const list = screen.getByRole('log');
    expect(list.style.overflowY).toBe('auto');
    expect(screen.getByRole('button', { name: 'Send message' })).toBeTruthy();
  });

  it('constrains width to a single column', () => {
    render(<ConversationPanel />);
    expect(screen.getByRole('region', { name: 'Conversation' }).style.maxWidth).toBe('640px');
  });

  it('shows typing indicator while an AI request is in flight', () => {
    render(<ConversationPanel />);
    act(() => useAtelierStore.getState().addMessage(msg({ role: 'user' })));
    expect(screen.queryByTestId('typing-indicator')).toBeNull();
    act(() => useAtelierStore.getState().beginRequest());
    expect(screen.getByTestId('typing-indicator')).toBeTruthy();
    expect(screen.getAllByTestId('typing-dot')).toHaveLength(3);
    act(() => useAtelierStore.getState().endRequest());
    expect(screen.queryByTestId('typing-indicator')).toBeNull();
  });

  it('shows an AI error with a working Retry button when retryable', () => {
    const onRetry = vi.fn();
    render(<ConversationPanel onRetry={onRetry} />);
    act(() =>
      useAtelierStore.getState().setAiError({ code: 'rate_limit', message: 'Too many requests, please wait...', retryable: true }),
    );
    expect(screen.getByRole('alert').textContent).toContain('Too many requests');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    act(() => useAtelierStore.getState().setAiError({ code: 'authentication', message: 'API key invalid—check environment', retryable: false }));
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('honors explicit isTyping prop', () => {
    const { rerender } = render(<ConversationPanel isTyping />);
    expect(screen.getByTestId('typing-indicator')).toBeTruthy();
    rerender(<ConversationPanel isTyping={false} />);
    expect(screen.queryByTestId('typing-indicator')).toBeNull();
  });

  it('scrolls to the bottom when messages are added', () => {
    render(<ConversationPanel />);
    scrollSpy.mockClear();
    act(() => useAtelierStore.getState().addMessage(msg()));
    expect(scrollSpy).toHaveBeenCalled();
  });
});
