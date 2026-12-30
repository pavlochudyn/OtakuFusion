/// <reference types="@webgpu/types" />
import {
  buildChain,
  pickChain,
  type UpscaleChain,
  type UpscaleLevel,
} from './upscaleModels';
import { CINEMA, presentShader } from './upscalePresent';

export async function upscale(
  video: HTMLVideoElement,
  signal: AbortSignal,
  ready: (size: { width: number; height: number; level: number }) => void,
  fail: (slow?: boolean) => void
) {
  const { videoWidth: width, videoHeight: height } = video;
  if (!width || !height || width * height > 1920 * 1080)
    throw Error('Unsupported frame size');
  const adapter = await navigator.gpu.requestAdapter();
  signal.throwIfAborted();
  if (!adapter) throw Error('No GPU');
  const device = await adapter.requestDevice();
  if (signal.aborted) {
    device.destroy();
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.className = 'way-upscale';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  const context = canvas.getContext('webgpu');
  let callback = 0;
  const failure = () => {
    if (!signal.aborted) fail();
  };
  signal.addEventListener(
    'abort',
    () => {
      video.cancelVideoFrameCallback(callback);
      canvas.remove();
      context?.unconfigure();
      device.destroy();
    },
    { once: true }
  );
  device.addEventListener('uncapturederror', failure, { signal });
  void device.lost.then(failure);
  if (!context) throw Error('No WebGPU canvas');
  const inputTexture = device.createTexture({
    size: [width, height],
    format: 'rgba8unorm',
    usage:
      GPUTextureUsage.COPY_DST |
      GPUTextureUsage.TEXTURE_BINDING |
      GPUTextureUsage.RENDER_ATTACHMENT,
  });
  const picked = await pickChain(device, inputTexture);
  signal.throwIfAborted();
  let level: UpscaleLevel = picked.level;
  let chain: UpscaleChain = picked.chain;
  canvas.width = chain.output.width;
  canvas.height = chain.output.height;
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'opaque' });
  const shader = device.createShaderModule({ code: presentShader });
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module: shader, entryPoint: 'vertex' },
    fragment: { module: shader, entryPoint: 'fragment', targets: [{ format }] },
  });
  if (signal.aborted) return;
  const settings = device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  });
  // Bands are as wide as the source blocks, so the reach follows the enlargement.
  const reach = canvas.width / width;
  device.queue.writeBuffer(
    settings,
    0,
    new Float32Array([CINEMA.shadows, CINEMA.contrast, CINEMA.vibrance, reach])
  );
  const bind = () =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: chain.output.createView() },
        { binding: 1, resource: { buffer: settings } },
      ],
    });
  let group = bind();
  video.after(canvas);
  let missed = 0,
    busy = false,
    skipped = 0,
    first = true;
  const draw = () => {
    if (
      signal.aborted ||
      video.readyState < 2 ||
      video.seeking ||
      document.hidden
    )
      return;
    if (busy) {
      // Fall back when the GPU repeatedly misses the frame budget.
      missed += 2;
      if (++skipped < 6 && missed < 20) return;
      if (!level) {
        fail(true);
        return;
      }
      // Step down to lighter models before giving up. The output size stays the same.
      level = (level - 1) as UpscaleLevel;
      chain = buildChain(device, inputTexture, level);
      group = bind();
      missed = 0;
      // Building the models takes a moment and must not count against them.
      skipped = -24;
      return;
    }
    missed = Math.max(0, missed - 1);
    if (video.videoWidth !== width || video.videoHeight !== height) return;
    try {
      device.queue.copyExternalImageToTexture(
        { source: video },
        { texture: inputTexture },
        [width, height]
      );
      const encoder = device.createCommandEncoder();
      for (const stage of chain.stages) stage.pass(encoder);
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: context.getCurrentTexture().createView(),
            loadOp: 'clear',
            storeOp: 'store',
            clearValue: [0, 0, 0, 1],
          },
        ],
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
      pass.draw(3);
      pass.end();
      device.queue.submit([encoder.finish()]);
      busy = true;
      void device.queue
        .onSubmittedWorkDone()
        .then(() => {
          busy = false;
          if (signal.aborted || video.seeking) return;
          if (skipped && video.paused) {
            skipped = 0;
            draw();
            return;
          }
          skipped = 0;
          canvas.hidden = false;
          if (first) {
            first = false;
            ready({ width: canvas.width, height: canvas.height, level });
          }
        })
        .catch(failure);
    } catch {
      failure();
    }
  };
  const tick = () => {
    if (signal.aborted) return;
    callback = video.requestVideoFrameCallback(tick);
    draw();
  };
  video.addEventListener(
    'seeking',
    () => {
      canvas.hidden = true;
    },
    { signal }
  );
  video.addEventListener('seeked', draw, { signal });
  document.addEventListener('visibilitychange', draw, { signal });
  tick();
}
