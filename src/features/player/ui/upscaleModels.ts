/// <reference types="@webgpu/types" />
import {
  CNNM,
  CNNVL,
  CNNx2M,
  CNNx2VL,
  type Anime4KPipeline,
} from 'anime4k-webgpu';

/** 0 only enlarges. 1 and 2 first redraw blurred lines, then enlarge. */
export type UpscaleLevel = 0 | 1 | 2;
export type UpscaleChain = { stages: Anime4KPipeline[]; output: GPUTexture };

/** Videos up to 960 px wide are doubled twice, so 480p also reaches a large screen. */
export function upscaleFactor(width: number) {
  return width <= 960 ? 4 : 2;
}

export function buildChain(
  device: GPUDevice,
  input: GPUTexture,
  level: UpscaleLevel
): UpscaleChain {
  const stages: Anime4KPipeline[] = [];
  let output = input;
  const add = (stage: Anime4KPipeline) => {
    stages.push(stage);
    output = stage.getOutputTexture();
  };
  if (level === 2) add(new CNNVL({ device, inputTexture: output }));
  if (level === 1) add(new CNNM({ device, inputTexture: output }));
  add(
    level === 2
      ? new CNNx2VL({ device, inputTexture: output })
      : new CNNx2M({ device, inputTexture: output })
  );
  if (upscaleFactor(input.width) === 4)
    add(new CNNx2M({ device, inputTexture: output }));
  return { stages, output };
}

/** Wall time in ms until the GPU reports `frames` frames as done. */
async function timeFrames(
  device: GPUDevice,
  chain: UpscaleChain,
  frames: number
) {
  const started = performance.now();
  const encoder = device.createCommandEncoder();
  for (let i = 0; i < frames; i++)
    for (const stage of chain.stages) stage.pass(encoder);
  device.queue.submit([encoder.finish()]);
  await device.queue.onSubmittedWorkDone();
  return performance.now() - started;
}

/**
 * GPU time of one frame in ms. Browsers may report finished work up to 20 ms late,
 * so the cost is the difference between a batch and a single frame.
 */
export async function measureChain(
  device: GPUDevice,
  chain: UpscaleChain,
  warmUp = 0
) {
  const extra = 5;
  let single = Infinity;
  let batch = Infinity;
  // The first run compiles shaders. An idle GPU also needs steady work to speed up.
  const warm = performance.now() + warmUp;
  for (let run = 0; run < 4 || performance.now() < warm; run++) {
    const time = await timeFrames(device, chain, 1);
    if (run) single = Math.min(single, time);
    // Clearly too slow: do not hold up the start of the video.
    if (run > 1 && single > 60) return single;
  }
  for (let run = 0; run < 3; run++)
    batch = Math.min(batch, await timeFrames(device, chain, 1 + extra));
  return Math.min(single, Math.max(0, (batch - single) / extra));
}

// A 24 fps frame lasts about 41 ms. Leave room for decoding and the page itself.
// If playback still falls behind, upscale.ts steps down to lighter models.
const BUDGET = 20;

/** Picks the strongest models this GPU can run within the frame budget. */
export async function pickChain(
  device: GPUDevice,
  input: GPUTexture,
  measure = measureChain,
  build = buildChain
): Promise<{ level: UpscaleLevel; chain: UpscaleChain }> {
  const base = build(device, input, 0);
  const cost = await measure(device, base, 200);
  // The large models cost several times more: do not even load them on a weak GPU.
  for (const level of [2, 1] as const) {
    if (cost > BUDGET) break;
    const chain = build(device, input, level);
    if ((await measure(device, chain)) <= BUDGET) return { level, chain };
  }
  return { level: 0, chain: base };
}
