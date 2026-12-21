// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  INPUT_PLACEHOLDER,
  InputComposer,
  MAX_MESSAGE_LENGTH,
} from '../../../src/components/features/InputComposer';
import { useAtelierStore } from '../../../src/store/atelierStore';

beforeEach(() => {
  act(() => useAtelierStore.getState().clearConversation());
});
afterEach(cleanup);

const textarea = () => screen.getByPlaceholderText(INPUT_PLACEHOLDER) as HTMLTextAreaElement;
const sendBtn = () => screen.getByRole('button', { name: 'Send message' }) as HTMLButtonElement;
const type = (v: string) => fireEvent.change(textarea(), { target: { value: v } });

describe('InputComposer', () => {
  it('renders textarea with placeholder and max length', () => {
    render(<InputComposer />);
    expect(textarea().maxLength).toBe(MAX_MESSAGE_LENGTH);
    expect(textarea().style.resize).toBe('none');
  });

  it('renders send and utility buttons', () => {
    render(<InputComposer />);
    expect(sendBtn()).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Upload a mood board' }).textContent).toContain('Mood Board');
    expect(screen.getByRole('button', { name: 'Take the style quiz' }).textContent).toContain('Style Quiz');
  });

  it('disables send when empty or whitespace, enables with content', () => {
    render(<InputComposer />);
    expect(sendBtn().disabled).toBe(true);
    type('   ');
    expect(sendBtn().disabled).toBe(true);
    type('hello');
    expect(sendBtn().disabled).toBe(false);
  });

  it('sends a user message to the store and clears input', () => {
    render(<InputComposer />);
    type('  Dinner date  ');
    fireEvent.click(sendBtn());
    const msgs = useAtelierStore.getState().conversationMessages;
    expect(msgs).toHaveLength(1);
    expect(msgs[0]).toMatchObject({ role: 'user', content: 'Dinner date' });
    expect(msgs[0].id).toBeTruthy();
    expect(msgs[0].timestamp).toBeInstanceOf(Date);
    expect(textarea().value).toBe('');
    expect(sendBtn().disabled).toBe(true);
  });

  it('sends on Ctrl+Enter, not on plain Enter', () => {
    render(<InputComposer />);
    type('hi');
    fireEvent.keyDown(textarea(), { key: 'Enter' });
    expect(useAtelierStore.getState().conversationMessages).toHaveLength(0);
    fireEvent.keyDown(textarea(), { key: 'Enter', ctrlKey: true });
    expect(useAtelierStore.getState().conversationMessages).toHaveLength(1);
    expect(textarea().value).toBe('');
  });

  it('does not send empty input via Ctrl+Enter', () => {
    render(<InputComposer />);
    fireEvent.keyDown(textarea(), { key: 'Enter', ctrlKey: true });
    expect(useAtelierStore.getState().conversationMessages).toHaveLength(0);
  });

  it('applies burgundy focus border', () => {
    render(<InputComposer />);
    fireEvent.focus(textarea());
    expect(textarea().style.border).toContain('2px solid');
    fireEvent.blur(textarea());
    expect(textarea().style.border).toContain('1px solid');
  });

  it('calls utility callbacks', () => {
    const mood = vi.fn();
    const quiz = vi.fn();
    render(<InputComposer onMoodBoard={mood} onStyleQuiz={quiz} />);
    fireEvent.click(screen.getByRole('button', { name: 'Upload a mood board' }));
    fireEvent.click(screen.getByRole('button', { name: 'Take the style quiz' }));
    expect(mood).toHaveBeenCalledOnce();
    expect(quiz).toHaveBeenCalledOnce();
  });

  it('shows character count', () => {
    render(<InputComposer />);
    type('abc');
    expect(screen.getByText(/3\/500/)).toBeTruthy();
  });
});
