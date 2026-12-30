import { it, expect, vi } from 'vitest';
import { getOrCreateInflightResolve } from './dedupe';
it('makes a single lookup but returns independent response bodies', async () => {
  const load = vi.fn(async () => Response.json({ success: true }));
  const responses = await Promise.all(
    [1, 2].map(() => getOrCreateInflightResolve('same', load))
  );
  expect(await Promise.all(responses.map((r) => r.json()))).toEqual([
    { success: true },
    { success: true },
  ]);
  expect(load).toHaveBeenCalledOnce();
});
