/** The passes that turn a lit picture into a drawn one (AnimeRenderer.tsx runs them). */

export const FULL = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const HEAD = /* glsl */ `
precision highp float;
precision highp sampler2D;
layout(location = 0) out highp vec4 fragColor;
`;

const PEOPLE = /* glsl */ `
// how much of a texel is people (1), from the code in its alpha
float people(float a) { return clamp((a - 1.0) / 999.0, 0.0, 1.0); }
float letters(float a) { return clamp(-a / 400.0, 0.0, 1.0); }
`;

/** Which way the colours run, at half size: the brush follows it. */
export const FLOW = /* glsl */ `${HEAD}
uniform sampler2D tColor;
uniform vec2 uTexel;
vec3 at(vec2 uv) { vec3 c = max(texture(tColor, uv).rgb, 0.0); return sqrt(c / (1.0 + c)); }
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel * 2.0;
  vec2 e = uTexel * 1.5;
  vec3 x = -at(uv + e * vec2(-1, -1)) - 2.0 * at(uv + e * vec2(-1, 0)) - at(uv + e * vec2(-1, 1))
         + at(uv + e * vec2(1, -1)) + 2.0 * at(uv + e * vec2(1, 0)) + at(uv + e * vec2(1, 1));
  vec3 y = -at(uv + e * vec2(-1, -1)) - 2.0 * at(uv + e * vec2(0, -1)) - at(uv + e * vec2(1, -1))
         + at(uv + e * vec2(-1, 1)) + 2.0 * at(uv + e * vec2(0, 1)) + at(uv + e * vec2(1, 1));
  fragColor = vec4(dot(x, x), dot(x, y), dot(y, y), 1.0);
}`;

export const FLOW_BLUR = /* glsl */ `${HEAD}
uniform sampler2D tFlow;
uniform vec2 uStep;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 top = textureSize(tFlow, 0) - 1;
  vec3 sum = vec3(0.0);
  float all = 0.0;
  for (int i = -4; i <= 4; i++) {
    float w = exp(-float(i * i) / 8.0);
    sum += texelFetch(tFlow, clamp(p + ivec2(uStep) * i, ivec2(0), top), 0).rgb * w;
    all += w;
  }
  fragColor = vec4(sum / all, 1.0);
}`;

/**
 * The brush: an anisotropic Kuwahara filter. Of the patches round a texel, drawn out
 * along the flow, the calmest wins, which leaves flat strokes with clean edges. People
 * and lettering are neither painted over nor let into the paint beside them.
 */
export const PAINT = /* glsl */ `${HEAD}${PEOPLE}
uniform sampler2D tColor;
uniform sampler2D tFlow;
uniform vec2 uTexel;
uniform float uRadius;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 mid = texelFetch(tColor, p, 0);
  if (uRadius < 0.5 || people(mid.a) > 0.9 || letters(mid.a) > 0.5) { fragColor = mid; return; }
  vec3 g = texture(tFlow, gl_FragCoord.xy * uTexel).xyz;
  float root = sqrt(max(0.0, (g.x - g.z) * (g.x - g.z) + 4.0 * g.y * g.y));
  float l1 = 0.5 * (g.x + g.z + root);
  float l2 = 0.5 * (g.x + g.z - root);
  vec2 v = vec2(l1 - g.x, -g.y);
  vec2 t = dot(v, v) > 1e-9 ? normalize(v) : vec2(0.0, 1.0);
  float aniso = l1 + l2 > 1e-6 ? (l1 - l2) / (l1 + l2) : 0.0;
  float a = uRadius * clamp(1.0 + aniso, 1.0, 1.7);
  float b = uRadius * clamp(1.0 / (1.0 + aniso), 0.55, 1.0);
  mat2 turn = mat2(t.x, t.y, -t.y, t.x);
  vec3 m[8];
  vec3 s[8];
  float w[8];
  for (int k = 0; k < 8; k++) { m[k] = vec3(0.0); s[k] = vec3(0.0); w[k] = 1e-5; }
  ivec2 top = textureSize(tColor, 0) - 1;
  int R = int(ceil(uRadius));
  for (int y = -R; y <= R; y++) for (int x = -R; x <= R; x++) {
    vec2 q = vec2(x, y) / uRadius;
    float r2 = dot(q, q);
    if (r2 > 1.1) continue;
    vec4 c = texelFetch(tColor, clamp(p + ivec2(round(turn * (q * vec2(a, b)))), ivec2(0), top), 0);
    if (abs(c.a) > 60.0) continue;
    vec3 k = c.rgb / (1.0 + max(c.r, max(c.g, c.b)));
    float near = exp(-2.2 * r2);
    float turnAt = atan(q.y, q.x) * 1.2732395 + 8.0;
    int i0 = int(floor(turnAt)) % 8;
    float f = fract(turnAt);
    float w0 = near * (r2 < 1e-4 ? 0.5 : 1.0 - f);
    float w1 = near * (r2 < 1e-4 ? 0.5 : f);
    int i1 = (i0 + 1) % 8;
    m[i0] += k * w0; s[i0] += k * k * w0; w[i0] += w0;
    m[i1] += k * w1; s[i1] += k * k * w1; w[i1] += w1;
  }
  vec3 sum = vec3(0.0);
  float all = 0.0;
  for (int i = 0; i < 8; i++) {
    if (w[i] < 0.02) continue;
    vec3 c = m[i] / w[i];
    vec3 var = abs(s[i] / w[i] - c * c);
    float sigma = sqrt(var.r + var.g + var.b);
    float k = 1.0 / (1.0 + pow(60.0 * sigma, 6.0));
    sum += c * k;
    all += k;
  }
  if (all < 1e-6) { fragColor = mid; return; }
  vec3 c = sum / all;
  c /= max(0.02, 1.0 - max(c.r, max(c.g, c.b)));
  fragColor = vec4(mix(c, mid.rgb, max(people(mid.a), letters(mid.a))), mid.a);
}`;

/**
 * Lines. r: people, g: places, b: light caught on an edge. What is measured is the share of
 * a small disc that lies across an edge, so a line has a soft side and tapers by itself.
 */
export const LINES = /* glsl */ `${HEAD}
uniform sampler2D tGeo;
uniform sampler2D tDepth;
uniform float uNear;
uniform float uFar;
uniform float uPx;
uniform float uGrazing;
// large talking figures live in the first hundredth of the depth (busts.ts)
float far(ivec2 p) {
  float r = texelFetch(tDepth, p, 0).r;
  if (r < 0.01) return (uNear * uFar) / (uFar - r * 100.0 * (uFar - uNear)) * 0.1 - 10.0;
  return (uNear * uFar) / (uFar - r * (uFar - uNear));
}
uniform int uFine;
void main() {
  ivec2 top = textureSize(tDepth, 0) - 1;
  float people = 0.0;
  float places = 0.0;
  float light = 0.0;
  float all = 0.0;
  // where normals and depth are finer than the picture, every one of them is a centre of its own
  int centres = uFine * uFine;
  for (int k = 0; k < centres; k++) {
    ivec2 p = ivec2(gl_FragCoord.xy) * uFine + ivec2(k % uFine, k / uFine);
    vec4 g = texelFetch(tGeo, p, 0);
    float d = far(p);
    vec3 n = g.xyz * 2.0 - 1.0;
    // people carry a number below one in alpha, places one
    bool person = g.a < 0.95;
    bool bust = d < 0.0;
    bool drawn = g.a < 0.025;
    for (int ring = 1; ring <= 2; ring++) {
      float r = (bust ? 1.75 : person ? 1.1 : 1.0) * uPx * float(uFine) * float(ring);
      for (int i = 0; i < 8; i++) {
        float a = (float(i) + 0.5 * float(ring) + float(k) * 0.25) * 0.7853982;
        vec2 o = vec2(cos(a), sin(a)) * r;
        ivec2 q = clamp(p + ivec2(round(o)), ivec2(0), top);
        vec4 h = texelFetch(tGeo, q, 0);
        float e = far(q);
        bool other = h.a < 0.95;
        float w = ring == 1 ? 1.0 : 0.7;
        all += w;
        // seen at a low angle flat ground falls away too, but evenly: that is slope, not an edge
        float fall = e - d;
        if (uGrazing > 0.5 && !bust) fall = min(fall, fall + far(clamp(p - ivec2(round(o)), ivec2(0), top)) - d);
        bool cliff = fall > (bust ? 0.008 : 0.12 + d * 0.004);
        if (person) {
          // an outline, a part before another part, or the seam between two colours; never round what is drawn on
          if (!other ? e > d - 0.02 : (cliff || (!drawn && h.a > 0.025 && h.a > g.a + 0.02 && e > d - 0.3))) people += w;
        } else if (!other) {
          vec3 m = h.xyz * 2.0 - 1.0;
          if (cliff) places += w;
          else if (dot(n, m) < 0.62 && abs(e - d) < 0.5) {
            places += w * 0.3;
            if (n.y > m.y + 0.3) light += w;
          }
        }
      }
    }
  }
  fragColor = vec4(smoothstep(0.08, 0.4, people / all), smoothstep(0.1, 0.5, places / all), smoothstep(0.1, 0.5, light / all), 1.0);
}`;

/** Halve, with thirteen taps; the first time only what shines is let through in full. */
export const DOWN = /* glsl */ `${HEAD}
uniform sampler2D tFrom;
uniform vec2 uTexel;
uniform float uFirst;
vec3 at(vec2 uv) {
  vec3 c = min(max(texture(tFrom, uv).rgb, 0.0), 12.0);
  if (uFirst > 0.5) {
    float m = max(c.r, max(c.g, c.b));
    c *= smoothstep(0.7, 2.0, m) / (1.0 + m * 0.3);
  }
  return c;
}
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel * 2.0;
  vec3 c = at(uv) * 0.125;
  c += (at(uv + uTexel * vec2(-2, -2)) + at(uv + uTexel * vec2(2, -2)) + at(uv + uTexel * vec2(-2, 2)) + at(uv + uTexel * vec2(2, 2))) * 0.03125;
  c += (at(uv + uTexel * vec2(0, -2)) + at(uv + uTexel * vec2(0, 2)) + at(uv + uTexel * vec2(-2, 0)) + at(uv + uTexel * vec2(2, 0))) * 0.0625;
  c += (at(uv + uTexel * vec2(-1, -1)) + at(uv + uTexel * vec2(1, -1)) + at(uv + uTexel * vec2(-1, 1)) + at(uv + uTexel * vec2(1, 1))) * 0.125;
  fragColor = vec4(c, 1.0);
}`;

export const UP = /* glsl */ `${HEAD}
uniform sampler2D tFrom;
uniform vec2 uTexel;
uniform float uShare;
void main() {
  vec2 uv = gl_FragCoord.xy * uTexel * 0.5;
  vec2 e = uTexel;
  vec3 c = texture(tFrom, uv).rgb * 4.0;
  c += (texture(tFrom, uv + e * vec2(-1, 0)).rgb + texture(tFrom, uv + e * vec2(1, 0)).rgb + texture(tFrom, uv + e * vec2(0, -1)).rgb + texture(tFrom, uv + e * vec2(0, 1)).rgb) * 2.0;
  c += texture(tFrom, uv + e * vec2(-1, -1)).rgb + texture(tFrom, uv + e * vec2(1, -1)).rgb + texture(tFrom, uv + e * vec2(-1, 1)).rgb + texture(tFrom, uv + e * vec2(1, 1)).rgb;
  fragColor = vec4(c / 16.0 * uShare, 1.0);
}`;

/** The camera stand: lines over paint, air, glow, the colour script. */
export const STAND = /* glsl */ `${HEAD}${PEOPLE}
uniform sampler2D tPaint;
uniform sampler2D tLines;
uniform sampler2D tGlow;
uniform sampler2D tDepth;
uniform sampler2D tBody;
uniform sampler2D tBodyDepth;
uniform float uBody;
uniform vec2 uTexel;
uniform float uAspect;
uniform float uNear;
uniform float uFar;
uniform vec3 uHaze;
uniform vec4 uHazeAt;
uniform vec2 uRay;
uniform vec3 uShadow;
uniform vec3 uLight;
uniform float uTint;
uniform float uExposure;
uniform float uContrast;
uniform float uSaturation;
uniform float uBloom;
uniform vec3 uWash;
uniform float uWashed;
uniform vec3 uDarkTop;
uniform vec3 uDarkLow;
uniform float uTime;
uniform float uTalk;
uniform sampler2D tSoft;
uniform int uFine;
float linear(float d) { return (uNear * uFar) / (uFar - d * (uFar - uNear)); }
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec4 paint = texelFetch(tPaint, p, 0);
  vec3 col = paint.rgb;
  float raw = texelFetch(tDepth, p * uFine, 0).r;
  bool nowhere = raw >= 0.99999;
  bool bust = raw < 0.01;
  float d = linear(raw);
  vec3 ink = texelFetch(tLines, p, 0).rgb;
  float person = people(paint.a);
  if (nowhere) {
    col = mix(toLinear(uDarkLow), toLinear(uDarkTop), smoothstep(0.0, 1.0, uv.y));
  } else {
    col *= 1.0 + ink.b * 0.55 * (1.0 - ink.g);
    // a line over paint is the colour of what it bounds, gone dark; on people it is ink
    col = mix(col, col * vec3(0.2, 0.17, 0.26), ink.g * 0.8);
    col = mix(col, col * vec3(0.07, 0.05, 0.1) + vec3(0.0025, 0.0015, 0.005), ink.r);
  }
  if (uHazeAt.z > 0.0 && !nowhere && !bust) {
    float away = clamp((d - uHazeAt.x) / (uHazeAt.y - uHazeAt.x), 0.0, 1.0);
    vec2 off = (uv * 2.0 - 1.0) * uRay;
    if (d * sqrt(1.0 + dot(off, off)) < uHazeAt.w) col = mix(col, uHaze, uHazeAt.z * away * (2.0 - away) * 1.25);
  }
  // the player behind something: his shape, as a shade on the glass
  if (uBody > 0.5) {
    float b = texelFetch(tBodyDepth, p, 0).r;
    if (b < 0.99999 && !bust && d < linear(b) - 0.4) {
      vec2 e = uTexel * 2.0;
      float in4 = step(texture(tBodyDepth, uv + vec2(e.x, 0)).r, 0.9999) * step(texture(tBodyDepth, uv - vec2(e.x, 0)).r, 0.9999) *
                  step(texture(tBodyDepth, uv + vec2(0, e.y)).r, 0.9999) * step(texture(tBodyDepth, uv - vec2(0, e.y)).r, 0.9999);
      col = mix(col, texelFetch(tBody, p, 0).rgb * 0.5, 0.45);
      col = mix(vec3(0.34, 0.22, 0.12), col, in4);
    }
  }
  // behind people who talk the place goes soft and dim
  if (uTalk > 0.0 && !bust) {
    col = mix(col, texture(tSoft, uv).rgb, uTalk * 0.55 * (nowhere ? 0.0 : 1.0));
    col *= 1.0 - uTalk * (0.28 + 0.4 * smoothstep(0.45, 0.0, uv.y));
  }
  vec3 glowing = texture(tGlow, uv).rgb * (bust ? 0.35 : 1.0);
  col += glowing * uBloom;
  // a sheet of light from the upper left, a shade from the lower right
  float across = clamp(dot(vec2(uv.x, 1.0 - uv.y), vec2(0.55, 0.65)), 0.0, 1.0);
  col += toLinear(uWash) * uWashed * (1.0 - across) * (0.35 + 0.65 * smoothstep(0.0, 0.2, dot(col, vec3(0.33)))) * (nowhere ? 0.4 : 1.0);
  vec2 vc = (uv - 0.5) * vec2(uAspect, 1.0);
  col *= 1.0 - (bust ? 0.25 : 0.62) * smoothstep(0.42, 1.08, length(vc));

  col *= uExposure;
  col = 1.0 - exp(-col * 1.35);
  col = toSRGB(col);
  // contrast about a dark middle, so that shadows close and lamps stay
  col = clamp(col, 0.0, 1.0);
  vec3 s = col * col * (3.0 - 2.0 * col);
  col = mix(col, s, (uContrast - 1.0) * 2.2);
  float y = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(y), col, uSaturation);
  col = mix(col, col + uShadow * 0.42 * (1.0 - smoothstep(0.0, 0.45, y)) * smoothstep(-0.05, 0.16, y), uTint);
  col = mix(col, col * mix(vec3(1.0), uLight, smoothstep(0.35, 0.95, y)), uTint);
  // film grain, twelve times a second as it was shot
  float f = floor(uTime * 12.0);
  col += (hash(gl_FragCoord.xy + mod(f, 97.0) * 31.7) - 0.5) * 0.028 * (0.35 + 0.65 * (1.0 - y));
  fragColor = vec4(clamp(col, 0.0, 1.0), dot(col, vec3(0.299, 0.587, 0.114)));
}`;

/** Takes the steps out of the lines (after FXAA 3.11, the plain version) and scales to the window. */
export const SMOOTH = /* glsl */ `${HEAD}
uniform sampler2D tPicture;
uniform vec2 uTexel;
uniform vec2 uScreen;
float l(vec2 uv) { return dot(textureLod(tPicture, uv, 0.0).rgb, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec2 uv = gl_FragCoord.xy / uScreen;
  vec3 mid = textureLod(tPicture, uv, 0.0).rgb;
  float M = dot(mid, vec3(0.299, 0.587, 0.114));
  float NW = l(uv + uTexel * vec2(-0.5, 0.5)), NE = l(uv + uTexel * vec2(0.5, 0.5));
  float SW = l(uv + uTexel * vec2(-0.5, -0.5)), SE = l(uv + uTexel * vec2(0.5, -0.5));
  float lo = min(M, min(min(NW, NE), min(SW, SE)));
  float hi = max(M, max(max(NW, NE), max(SW, SE)));
  if (hi - lo < max(0.03, hi * 0.1)) { fragColor = vec4(mid, 1.0); return; }
  vec2 dir = vec2(-((NW + NE) - (SW + SE)), (NW + SW) - (NE + SE));
  float least = max((NW + NE + SW + SE) * 0.03125, 0.0078125);
  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + least), -8.0, 8.0) * uTexel;
  vec3 A = 0.5 * (textureLod(tPicture, uv + dir * (1.0 / 3.0 - 0.5), 0.0).rgb + textureLod(tPicture, uv + dir * (2.0 / 3.0 - 0.5), 0.0).rgb);
  vec3 B = A * 0.5 + 0.25 * (textureLod(tPicture, uv - dir * 0.5, 0.0).rgb + textureLod(tPicture, uv + dir * 0.5, 0.0).rgb);
  float y = dot(B, vec3(0.299, 0.587, 0.114));
  fragColor = vec4(y < lo || y > hi ? A : B, 1.0);
}`;
