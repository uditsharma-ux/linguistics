/**
 * Vercel serverless entry for POST /api/styling/:action. Reads ANTHROPIC_API_KEY
 * from the project's server-side environment variables (never VITE_-prefixed).
 */
import { handleStylingRequest } from '../../src/server/stylingApi';

interface Req {
  method?: string;
  query: Record<string, string | string[] | undefined>;
  body?: unknown;
}
interface Res {
  status(code: number): Res;
  setHeader(name: string, value: string): void;
  json(body: unknown): void;
}

export default async function handler(req: Req, res: Res): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: { code: 'invalid_input', message: 'Method not allowed.', retryable: false } });
    return;
  }
  const action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
  const result = await handleStylingRequest(action ?? '', req.body);
  res.status(result.status).json(result.body);
}
