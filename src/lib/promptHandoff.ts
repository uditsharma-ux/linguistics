/**
 * One-time consumption of a prompt handed to the studio through router state.
 *
 * Router state lives in history.state, which survives reloads and back/forward
 * navigation, so a component-level ref is not enough: the prompt would be sent again
 * after every refresh. A handoff is identified by its history entry key. Keys that were
 * consumed are remembered for the tab session (sessionStorage, with an in-memory
 * fallback), and the caller also clears the router state so the prompt is gone from
 * the history entry itself.
 */
const STORAGE_KEY = 'linguistics-consumed-prompts';
const memory = new Set<string>();

function read(): Set<string> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set(memory);
  }
}

export function wasPromptConsumed(key: string): boolean {
  return memory.has(key) || read().has(key);
}

export function markPromptConsumed(key: string): void {
  memory.add(key);
  try {
    const all = read();
    all.add(key);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...all].slice(-50)));
  } catch {
    /* in-memory record still protects this page load */
  }
}

/** Test hook. */
export function resetPromptHandoffForTests(): void {
  memory.clear();
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
