import { expect, it, vi } from 'vitest';
import { pickChain, upscaleFactor, type UpscaleChain } from './upscaleModels';

vi.mock('anime4k-webgpu', () => ({}));
const device = {} as GPUDevice;
const input = {} as GPUTexture;

function run(costs: [number, number, number]) {
  const built: number[] = [];
  const build = vi.fn((_: GPUDevice, __: GPUTexture, level: 0 | 1 | 2) => {
    built.push(level);
    return { level } as unknown as UpscaleChain;
  });
  const measure = vi.fn(
    async (_: GPUDevice, chain: UpscaleChain) =>
      costs[(chain as unknown as { level: number }).level]
  );
  return pickChain(device, input, measure, build).then(({ level }) => ({
    level,
    built,
  }));
}

it('uses the strongest models on a fast GPU', async () => {
  expect(await run([1, 2, 8])).toEqual({ level: 2, built: [0, 2] });
});
it('steps down when the large models miss the frame budget', async () => {
  expect(await run([3, 6, 30])).toEqual({ level: 1, built: [0, 2, 1] });
});
it('does not load larger models on a weak GPU', async () => {
  expect(await run([25, 45, 90])).toEqual({ level: 0, built: [0] });
});
it('enlarges small videos twice', () => {
  expect([640, 854, 1280, 1920].map(upscaleFactor)).toEqual([4, 4, 2, 2]);
});
