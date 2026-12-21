import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The Vercel function runs as native Node ESM, where extensionless relative imports fail with
 * ERR_MODULE_NOT_FOUND. Every runtime (non-type) import reachable from the API entry must end in .js.
 */
const IMPORT = /(?:import|export)\s+(?!type\b)[^;'"]*?from\s*(['"])(\.{1,2}\/[^'"]+)\1|import\s*\(\s*(['"])(\.{1,2}\/[^'"]+)\3/gs;

describe('serverless function ESM imports', () => {
  it('uses explicit .js extensions for every runtime import reachable from api/styling', () => {
    const queue = ['api/styling/[action].ts'];
    const seen = new Set<string>();
    const bad: string[] = [];
    while (queue.length) {
      const file = queue.pop() as string;
      if (seen.has(file)) continue;
      seen.add(file);
      const src = readFileSync(file, 'utf8');
      for (const m of src.matchAll(IMPORT)) {
        const spec = (m[2] ?? m[4]) as string;
        if (!spec.endsWith('.js') && !spec.endsWith('.json')) {
          bad.push(`${file} -> ${spec}`);
          continue;
        }
        const target = normalize(join(dirname(file), spec.replace(/\.js$/, '.ts')));
        if (existsSync(target)) queue.push(target);
      }
    }
    expect(seen.size).toBeGreaterThan(4);
    expect(bad).toEqual([]);
  });
});
