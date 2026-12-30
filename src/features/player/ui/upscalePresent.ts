/** Deeper shadows and richer muted colours. Player.scss holds a close CSS version. */
export const CINEMA = { shadows: 0.3, contrast: 0.7, vibrance: 0.22 };

/**
 * The last step for every frame: smooths colour bands, sharpens lines and applies
 * the cinema look. CSS handles letterboxing.
 */
export const presentShader = `
struct Look { shadows:f32, contrast:f32, vibrance:f32, deband:f32 }
@group(0) @binding(0) var image: texture_2d<f32>;
@group(0) @binding(1) var<uniform> look: Look;

const LUMA = vec3f(0.2126,0.7152,0.0722);

@vertex fn vertex(@builtin(vertex_index) n:u32) -> @builtin(position) vec4f {
  let x = f32((n << 1u) & 2u);
  let y = f32(n & 2u);
  return vec4f(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);
}
fn at(q:vec2i) -> vec3f {
  let edge = vec2i(textureDimensions(image)) - vec2i(1);
  return textureLoad(image,clamp(q,vec2i(0),edge),0).rgb;
}
fn noise(p:vec2f) -> f32 {
  return fract(52.9829189 * fract(dot(p,vec2f(0.06711056,0.00583715))));
}
// Averages four far samples when all of them are nearly equal: a gradient, never a line.
fn deband(q:vec2i, color:vec3f, reach:f32) -> vec3f {
  let turn = noise(vec2f(q)) * 6.2831853;
  let a = vec2i(round(vec2f(cos(turn),sin(turn)) * reach));
  let b = vec2i(-a.y,a.x);
  let s0 = at(q+a); let s1 = at(q-a); let s2 = at(q+b); let s3 = at(q-b);
  let far = max(max(abs(s0-color),abs(s1-color)),max(abs(s2-color),abs(s3-color)));
  let flat = 1.0 - smoothstep(0.010,0.018,max(far.r,max(far.g,far.b)));
  return mix(color,(s0+s1+s2+s3)*0.25,flat);
}
@fragment fn fragment(@builtin(position) p:vec4f) -> @location(0) vec4f {
  let q = vec2i(p.xy);
  let center = at(q);
  // Enhance luma around line art, limiting ringing and ignoring flat areas.
  let around = at(q-vec2i(1,0)) + at(q+vec2i(1,0)) + at(q-vec2i(0,1)) + at(q+vec2i(0,1));
  let detail = dot(center - 0.25*around,LUMA);
  let gain = smoothstep(0.003,0.025,abs(detail));
  var color = center;
  if (look.deband > 0.0) {
    color = deband(q,color,7.0*look.deband);
    color = mix(color,deband(q,color,18.0*look.deband),0.5);
  }
  color = clamp(color + vec3f(clamp(detail*1.3,-0.065,0.065)*gain),vec3f(0.0),vec3f(1.0));

  // Tone works on brightness and keeps the hue. Black and white stay where they are.
  let y = max(dot(color,LUMA),0.0001);
  let lifted = y + look.shadows * y * pow(1.0 - y,3.0);
  // Deepen the dark half fully, brighten the light half less, so skies keep their colour.
  let curve = smoothstep(0.0,1.0,lifted) - lifted;
  let toned = lifted + look.contrast * curve * select(1.0,0.4,curve > 0.0);
  color = color * (toned / y);
  // Bright saturated colours fade to white instead of clipping to a wrong hue.
  let peak = max(color.r,max(color.g,color.b));
  if (peak > 1.0) {
    color = mix(vec3f(toned),color,(1.0 - toned) / max(peak - toned,0.0001));
  }
  // Vibrance lifts muted colours most and leaves vivid ones and skin alone.
  let spread = max(color.r,max(color.g,color.b)) - min(color.r,min(color.g,color.b));
  color = mix(vec3f(toned),color,1.0 + look.vibrance * (1.0 - spread));

  // Less than one step of noise keeps the smoothed gradients smooth on an 8-bit screen.
  let dither = (noise(p.xy) - 0.5) / 255.0;
  return vec4f(clamp(color + vec3f(dither),vec3f(0.0),vec3f(1.0)),1.0);
}`;
