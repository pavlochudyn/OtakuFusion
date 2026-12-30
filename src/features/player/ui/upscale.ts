/// <reference types="@webgpu/types" />
import { CNNx2M } from 'anime4k-webgpu';

// Present the model output at its native 2x resolution. CSS handles letterboxing.
const present = `
@group(0) @binding(0) var outputImage: texture_2d<f32>;
@vertex fn vertex(@builtin(vertex_index) n:u32) -> @builtin(position) vec4f {
  let x = f32((n << 1u) & 2u);
  let y = f32(n & 2u);
  return vec4f(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);
}
@fragment fn fragment(@builtin(position) p:vec4f) -> @location(0) vec4f {
  let q = vec2i(p.xy);
  let edge = vec2i(textureDimensions(outputImage)) - vec2i(1);
  let center = textureLoad(outputImage,q,0).rgb;
  let left = textureLoad(outputImage,max(q-vec2i(1,0),vec2i(0)),0).rgb;
  let right = textureLoad(outputImage,min(q+vec2i(1,0),edge),0).rgb;
  let up = textureLoad(outputImage,max(q-vec2i(0,1),vec2i(0)),0).rgb;
  let down = textureLoad(outputImage,min(q+vec2i(0,1),edge),0).rgb;
  // Enhance luma around line art, limiting ringing and ignoring flat areas.
  let luma = vec3f(0.2126,0.7152,0.0722);
  let detail = dot(center - 0.25*(left+right+up+down),luma);
  let gain = smoothstep(0.003,0.025,abs(detail));
  let sharpen = clamp(detail*1.3,-0.065,0.065)*gain;
  return vec4f(center+vec3f(sharpen),1.0);
}`;

export async function upscale(
  video: HTMLVideoElement,
  signal: AbortSignal,
  ready: () => void,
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
  const model = new CNNx2M({ device, inputTexture });
  const output = model.getOutputTexture();
  canvas.width = output.width;
  canvas.height = output.height;
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'opaque' });
  const shader = device.createShaderModule({ code: present });
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module: shader, entryPoint: 'vertex' },
    fragment: { module: shader, entryPoint: 'fragment', targets: [{ format }] },
  });
  if (signal.aborted) return;
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: output.createView() }],
  });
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
      if (++skipped >= 6 || missed >= 20) fail(true);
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
      model.pass(encoder);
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
            ready();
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
