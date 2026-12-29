/** Colors are 0 to 1, lengths are art pixels, y goes down, and z comes out of the back wall toward the player. */
export const MAX_LIGHTS = 14;
export const MAX_FIGURES = 10;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

const BAYER = `
const int B4[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
float bayer(ivec2 p) { return float(B4[(p.y & 3) * 4 + (p.x & 3)]) / 16.0; }
`;

export const FIGURE_VS = `${HEAD}
uniform vec2 uStage;
uniform vec4 uTo;
uniform vec4 uFrom;
uniform float uFlip;
out vec2 vAt;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vAt = uFrom.xy + vec2(mix(c.x, 1.0 - c.x, uFlip), c.y) * uFrom.zw;
  vec2 p = (uTo.xy + c * uTo.zw) / uStage * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
}`;

export const FIGURE_FS = `${HEAD}
uniform sampler2D uColor;
uniform sampler2D uWay;
uniform float uFlip;
uniform float uWho;
in vec2 vAt;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oWay;
void main() {
  ivec2 at = ivec2(floor(vAt));
  vec4 c = texelFetch(uColor, at, 0);
  if (c.a < 0.5) discard;
  vec2 n = texelFetch(uWay, at, 0).rg;
  oColor = vec4(c.rgb, 1.0);
  oWay = vec4(uFlip > 0.5 ? 1.0 - n.x : n.x, n.y, uWho / 255.0, 1.0);
}`;

export const FULL_VS = `${HEAD}
void main() { gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }`;

export const STAGE_FS = `${HEAD}
uniform vec2 uStage;
uniform ivec2 uCorner;
uniform ivec2 uRoom;
uniform float uFloor;
uniform sampler2D uWhat;
uniform sampler2D uSide;
uniform sampler2D uRamps;
uniform sampler2D uBody;
uniform sampler2D uBodyWay;
uniform vec3 uAir;
uniform float uDim;
uniform int uLights;
uniform vec4 uLightAt[${MAX_LIGHTS}];
uniform vec4 uLightHue[${MAX_LIGHTS}];
uniform float uHalo[${MAX_LIGHTS}];
uniform int uFigures;
uniform vec4 uShadow[${MAX_FIGURES}];
uniform vec4 uMood[${MAX_FIGURES}];
uniform vec4 uGlaze[${MAX_FIGURES}];
out vec4 oColor;
${BAYER}
float fall(float d, float reach) { float a = clamp(1.0 - pow(d / (reach * 1.9), 2.0), 0.0, 1.0); return a * a / (1.0 + pow(d / reach, 2.0) * 0.9); }
vec3 gray(vec3 c, float keep) { float y = dot(c, vec3(0.299, 0.587, 0.114)); return y + (c - y) * keep; }

vec3 roomAt(vec2 p, ivec2 at, float b) {
  if (at.x < 0 || at.y < 0 || at.x >= uRoom.x || at.y >= uRoom.y) return vec3(0.0);
  vec3 what = texelFetch(uWhat, at, 0).rgb, side = texelFetch(uSide, at, 0).rgb;
  vec2 xy = side.rg * 2.0 - 1.0;
  vec3 n = vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy))));
  float z = side.b * 127.5, tone = (what.g * 255.0 - 128.0) / 160.0, closed = what.b;
  float amount = 0.16 * (0.72 + 0.28 * clamp(-n.y + 0.3, 0.0, 1.0));
  vec3 hue = amount * uAir;
  for (int i = 0; i < uLights; i++) {
    vec3 to = vec3(uLightAt[i].xy - p, uLightAt[i].z - z);
    float d = length(to) + 1e-4;
    float q = uLightHue[i].a * clamp(dot(n, to) / d * 0.85 + 0.15, 0.0, 1.0) * fall(d, uLightAt[i].w);
    amount += q;
    hue += q * uLightHue[i].rgb;
  }
  for (int i = 0; i < uFigures; i++) {
    vec4 s = uShadow[i];
    if (s.z <= 0.0 || p.y < uFloor) continue;
    float d = length((p - s.xy) / s.zw);
    amount *= 1.0 - 0.82 * smoothstep(1.0, 0.25, d) * uGlaze[i].a;
  }
  vec3 tint = hue / (dot(hue, vec3(0.35, 0.5, 0.15)) + 1e-4);
  float v = (amount * (1.0 + tone * 1.6) + tone * 0.1) * closed;
  int step8 = int(clamp(floor(clamp(v, 0.0, 1.1) * 7.0 + b * 0.62 - 0.02), 0.0, 7.0));
  vec3 c = texelFetch(uRamps, ivec2(step8, int(what.r * 255.0 + 0.5)), 0).rgb;
  return c * (0.22 + 0.78 * tint) * clamp(v * 3.2, 0.16, 1.0);
}

vec3 bodyAt(vec2 p, vec4 base, vec3 way, float b) {
  int who = int(way.b * 255.0 + 0.5);
  vec4 mood = uMood[who], glaze = uGlaze[who];
  vec2 xy = vec2(way.r * 2.0 - 1.0, 1.0 - way.g * 2.0);
  vec3 n = vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy))));
  float z = 46.0;
  vec3 light = uAir * 0.40 + 0.22;
  vec3 edge = vec3(0.0);
  for (int i = 0; i < uLights; i++) {
    vec3 to = vec3(uLightAt[i].xy - p, (uLightAt[i].z - z) * 0.35 + 26.0);
    float d = length(to) + 1e-4, f = uLightHue[i].a * fall(d, uLightAt[i].w * 1.25);
    float face = dot(n, to) / d;
    light += uLightHue[i].rgb * f * (0.35 + 0.95 * clamp(face, 0.0, 1.0));
    edge += uLightHue[i].rgb * f * pow(1.0 - n.z, 2.0) * clamp(dot(n.xy, to.xy / d), 0.0, 1.0);
  }
  vec3 c = pow(base.rgb, vec3(0.92)) * light * mood.x + edge * 0.42;
  // Bright metal keeps its shape instead of burning out to white.
  float top = max(c.r, max(c.g, c.b));
  if (top > 0.7) c *= (0.7 + (top - 0.7) * 0.42) / top;
  c = mix(c, vec3(1.0, 0.97, 0.9), mood.y);
  c = mix(c, glaze.rgb * (0.35 + 0.65 * dot(c, vec3(0.6))), mood.z);
  return floor(c * 21.0 + b * 0.8) / 21.0;
}

void main() {
  ivec2 px = ivec2(gl_FragCoord.x, uStage.y - gl_FragCoord.y);
  ivec2 at = px + uCorner;
  vec2 p = vec2(at) + 0.5;
  float b = bayer(px);
  vec4 body = texelFetch(uBody, ivec2(gl_FragCoord.xy), 0);
  vec3 c = body.a > 0.5 ? bodyAt(p, body, texelFetch(uBodyWay, ivec2(gl_FragCoord.xy), 0).rgb, b) : roomAt(p, at, b);
  for (int i = 0; i < uLights; i++) {
    if (uHalo[i] <= 0.0) continue;
    float d = length(uLightAt[i].xy - p) / uHalo[i];
    if (d < 1.0) c += uLightHue[i].rgb * floor(pow(1.0 - d, 1.7) * 9.0 + b * 0.9) / 9.0 * 0.42 * min(1.2, uLightHue[i].a);
  }
  c = gray(c, 0.8);
  vec2 v = (vec2(px) - uStage * vec2(0.5, 0.48)) / (uStage * vec2(0.62, 0.86));
  float edge = pow(clamp(length(v), 0.0, 1.2), 2.6) * 0.62;
  c *= floor((1.0 - edge) * 14.0 + b * 0.9) / 14.0;
  oColor = vec4(c * uDim, 1.0);
}`;

/** Sparks, dust, orbs and rings. `kind`: 0 a square, 1 an orb with a white heart, 2 a ring, 3 a soft puff. */
export const DOT_VS = `${HEAD}
uniform vec2 uStage;
uniform vec2 uCorner;
layout(location = 0) in vec4 aAt;
layout(location = 1) in vec4 aHue;
out vec4 vHue;
flat out float vKind;
flat out float vSize;
void main() {
  float size = aAt.z;
  vec2 p = floor(aAt.xy - uCorner) + (mod(size, 2.0) < 0.5 ? 0.0 : 0.5);
  gl_Position = vec4(p.x / uStage.x * 2.0 - 1.0, 1.0 - p.y / uStage.y * 2.0, 0.0, 1.0);
  gl_PointSize = size;
  vHue = aHue; vKind = aAt.w; vSize = size;
}`;

export const DOT_FS = `${HEAD}
in vec4 vHue;
flat in float vKind;
flat in float vSize;
out vec4 oColor;
${BAYER}
void main() {
  float b = bayer(ivec2(gl_FragCoord.xy));
  if (vKind < 0.5) { if (vHue.a < b) discard; oColor = vec4(vHue.rgb, 1.0); return; }
  float d = length(gl_PointCoord - 0.5) * 2.0 + (b - 0.5) * 2.6 / vSize;
  if (vKind < 1.5) {
    if (d > 1.0) discard;
    vec3 c = d < 0.4 ? mix(vHue.rgb, vec3(1.0), 0.82) : d < 0.66 ? mix(vHue.rgb, vec3(1.0), 0.3) : vHue.rgb * 0.62;
    oColor = vec4(c, 1.0);
  } else if (vKind < 2.5) {
    float w = 4.0 / vSize;
    if (abs(d - 1.0 + w) > w || vHue.a < b) discard;
    oColor = vec4(vHue.rgb, 1.0);
  } else {
    if ((1.0 - d) * vHue.a * 1.4 < b) discard;
    oColor = vec4(vHue.rgb, 1.0);
  }
}`;

/** The path of a blade: solid at its newest end, scattered at its oldest. */
export const TRAIL_VS = `${HEAD}
uniform vec2 uStage;
uniform vec2 uCorner;
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aHue;
out float vFresh;
out vec3 vHue;
void main() {
  vec2 p = aAt.xy - uCorner;
  gl_Position = vec4(p.x / uStage.x * 2.0 - 1.0, 1.0 - p.y / uStage.y * 2.0, 0.0, 1.0);
  vFresh = aAt.z; vHue = aHue;
}`;

export const TRAIL_FS = `${HEAD}
in float vFresh;
in vec3 vHue;
out vec4 oColor;
${BAYER}
void main() {
  float v = vFresh + (bayer(ivec2(gl_FragCoord.xy)) - 0.5) * 0.36;
  if (v < 0.2) discard;
  oColor = vec4(v > 0.8 ? mix(vHue, vec3(1.0), 0.75) : v > 0.5 ? vHue : vHue * 0.55, 1.0);
}`;
