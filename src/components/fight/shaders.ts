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

/** How far the front of the floor is from the back wall, in art pixels: the blue of a room's `way` goes from 0 to this. */
export const DEEP = 220;

export const STAGE_FS = `${HEAD}
uniform vec2 uStage;
uniform ivec2 uCorner;
uniform ivec2 uRoom;
uniform float uFloor;
uniform sampler2D uPaint;
uniform sampler2D uSide;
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
const float ROOM = 0.95, KEY = 1.05, FILL = 0.34, RIM = 0.5;
float fall(float d, float reach) { float a = clamp(1.0 - pow(d / (reach * 1.9), 2.0), 0.0, 1.0); return a * a / (1.0 + pow(d / reach, 2.0) * 0.9); }
vec3 gray(vec3 c, float keep) { float y = dot(c, vec3(0.299, 0.587, 0.114)); return y + (c - y) * keep; }
vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 facing(vec2 xy) { return vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy)))); }

/** How much of what is around this spot is somebody's body: the wall gets darker there, so every outline can be read. Around a black one (y) it gets lighter. */
vec2 crowded(ivec2 at) {
  vec2 n = vec2(0.0);
  for (int i = 0; i < 24; i++) {
    float turn = float(i) * 2.39996, far = 1.5 + 9.0 * float(i) / 23.0;
    ivec2 near = at + ivec2(round(vec2(cos(turn), sin(turn)) * far));
    if (texelFetch(uBody, near, 0).a < 0.5) continue;
    float black = uMood[int(texelFetch(uBodyWay, near, 0).b * 255.0 + 0.5)].w;
    n += (1.0 - 0.6 * float(i) / 23.0) * vec2(1.0 - black, black);
  }
  return clamp(n / 7.0, 0.0, 1.0);
}

vec3 roomAt(vec2 p, ivec2 at) {
  // A window wider than the room sees it go on, mirrored.
  int turn = uRoom.x * 2, x = ((at.x % turn) + turn) % turn;
  ivec2 spot = ivec2(x < uRoom.x ? x : turn - 1 - x, clamp(at.y, 0, uRoom.y - 1));
  vec3 paint = linear(texelFetch(uPaint, spot, 0).rgb), side = texelFetch(uSide, spot, 0).rgb;
  vec3 n = facing(side.rg * 2.0 - 1.0);
  if (x >= uRoom.x) n.x = -n.x;
  float z = side.b * ${DEEP}.0;
  vec3 light = uAir * (0.75 + 0.25 * clamp(-n.y, 0.0, 1.0));
  for (int i = 0; i < uLights; i++) {
    vec3 to = vec3(uLightAt[i].xy - p, uLightAt[i].z - z);
    float d = length(to) + 1e-4;
    light += uLightHue[i].rgb * uLightHue[i].a * clamp(dot(n, to) / d * 0.8 + 0.2, 0.0, 1.0) * fall(d, uLightAt[i].w);
  }
  for (int i = 0; i < uFigures; i++) {
    vec4 s = uShadow[i];
    if (s.z <= 0.0 || p.y < uFloor) continue;
    light *= 1.0 - 0.8 * smoothstep(1.0, 0.1, length((p - s.xy) / s.zw)) * uGlaze[i].a;
  }
  return gray(paint, 0.85) * light * ROOM;
}

vec3 bodyAt(vec2 p, vec4 base, vec3 way) {
  int who = int(way.b * 255.0 + 0.5);
  vec4 mood = uMood[who], glaze = uGlaze[who];
  vec3 n = facing(vec2(way.r * 2.0 - 1.0, 1.0 - way.g * 2.0));
  // The same light for everybody, from above and in front, so a body looks the same wherever it stands.
  vec3 light = vec3(1.0, 0.92, 0.8) * KEY * pow(clamp(dot(n, vec3(-0.12, -0.6, 0.79)) * 0.75 + 0.25, 0.0, 1.0), 1.5) + vec3(0.8, 0.9, 1.0) * FILL;
  // The fires only tint it.
  vec3 fire = vec3(0.0);
  for (int i = 0; i < uLights; i++) {
    vec3 to = vec3(uLightAt[i].xy - p, 60.0);
    float d = length(to);
    fire += uLightHue[i].rgb * uLightHue[i].a * fall(d, uLightAt[i].w) * clamp(dot(n, to) / d * 0.7 + 0.1, 0.0, 1.0);
  }
  light += fire / (1.0 + dot(fire, vec3(0.6)));
  vec3 skin = gray(linear(base.rgb), 0.86), c = skin * light * mood.x;
  float edge = pow(1.0 - n.z, 2.5) * (0.55 - 0.45 * n.y);
  c += (skin * 1.4 + 0.04) * vec3(0.85, 0.95, 1.1) * edge * RIM;
  float y = dot(c, vec3(0.3, 0.6, 0.1));
  c /= 1.0 + y * 0.55;
  c = mix(c * (1.0 + mood.y * 6.0), vec3(1.0, 0.95, 0.85), mood.y * mood.y * mood.y);
  return mix(c, linear(glaze.rgb) * (0.35 + 0.65 * dot(c, vec3(0.6))), mood.z);
}

void main() {
  ivec2 px = ivec2(gl_FragCoord.x, uStage.y - gl_FragCoord.y), on = ivec2(gl_FragCoord.xy);
  ivec2 at = px + uCorner;
  vec2 p = vec2(at) + 0.5;
  vec4 body = texelFetch(uBody, on, 0);
  vec3 c;
  if (body.a > 0.5) c = bodyAt(p, body, texelFetch(uBodyWay, on, 0).rgb);
  else {
    vec2 near = crowded(on);
    c = roomAt(p, at) * (1.0 - 0.6 * near.x + 0.6 * near.y) + vec3(0.028, 0.03, 0.036) * near.y;
    for (int i = 0; i < uLights; i++) {
      if (uHalo[i] <= 0.0) continue;
      float d = length(uLightAt[i].xy - p) / uHalo[i];
      if (d < 1.0) c += uLightHue[i].rgb * pow(1.0 - d, 2.2) * 0.3 * min(1.2, uLightHue[i].a);
    }
    vec2 v = (vec2(px) - uStage * vec2(0.5, 0.5)) / (uStage * vec2(0.62, 0.8));
    c *= 1.0 - pow(clamp(length(v), 0.0, 1.2), 2.6) * 0.6;
  }
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  // Just enough grain to keep the dark from showing steps.
  oColor = vec4((c + (bayer(px) - 0.5) / 72.0) * uDim, 1.0);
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
uniform sampler2D uBody;
uniform float uBehind;
out vec4 oColor;
void main() {
  if (uBehind > 0.5 && texelFetch(uBody, ivec2(gl_FragCoord.xy), 0).a > 0.5) discard;
  float d = length(gl_PointCoord - 0.5) * 2.0, soft = 2.0 / vSize, a;
  vec3 c = vHue.rgb;
  if (vKind < 0.5) a = vHue.a * (vSize < 3.0 ? 1.0 : 1.0 - smoothstep(1.0 - soft, 1.0 + soft * 0.4, d));
  else if (vKind < 1.5) {
    a = 1.0 - smoothstep(0.7, 1.0, d);
    c = mix(vec3(1.0), c, smoothstep(0.15, 0.7, d));
  } else if (vKind < 2.5) a = vHue.a * (1.0 - smoothstep(0.0, soft * 1.6, abs(d - 1.0 + soft * 1.6)));
  else a = vHue.a * pow(max(0.0, 1.0 - d), 1.5) * 0.9;
  if (a < 0.02) discard;
  // What shines adds its light to what is behind it. Dust and blood cover it.
  float shine = smoothstep(0.55, 0.95, max(c.r, max(c.g, c.b))) * (vKind > 2.5 ? 0.85 : 0.5);
  oColor = vec4(c * a, a * (1.0 - shine));
}`;

/** The path of a blade: bright at its newest end, gone at its oldest. */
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
void main() {
  float a = pow(clamp(vFresh, 0.0, 1.0), 1.6) * 0.8;
  oColor = vec4(mix(vHue, vec3(1.0), 0.6 * vFresh) * a, a * 0.6);
}`;
