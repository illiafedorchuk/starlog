// Ashima Arts 3D simplex noise (MIT) — used for the planet surface.
const SIMPLEX_NOISE = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * snoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

vec3 hash3(vec3 p) {
  p = vec3(
    dot(p, vec3(127.1, 311.7, 74.7)),
    dot(p, vec3(269.5, 183.3, 246.1)),
    dot(p, vec3(113.5, 271.9, 124.6))
  );
  return fract(sin(p) * 43758.5453123);
}

// Distance to the nearest cell centre — produces crater-like bowls and rims.
float cellular(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  float d = 1.0;
  for (int x = -1; x <= 1; x++)
  for (int y = -1; y <= 1; y++)
  for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z));
    vec3 r = g + hash3(i + g) - f;
    d = min(d, dot(r, r));
  }
  return sqrt(d);
}
`;

export const planetVertex = /* glsl */ `
varying vec3 vObjPos;
varying vec3 vNormalV;
varying vec3 vViewPos;

void main() {
  vObjPos = position;
  vNormalV = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

export const planetFragment = /* glsl */ `
uniform vec3 uLightDir;
uniform float uTime;
varying vec3 vObjPos;
varying vec3 vNormalV;
varying vec3 vViewPos;

${SIMPLEX_NOISE}

void main() {
  vec3 p = normalize(vObjPos);

  float warp = fbm(p * 1.4 + vec3(0.0, uTime * 0.01, 0.0));
  float bands = sin((p.y + warp * 0.4) * 8.0) * 0.5 + 0.5;
  float detail = fbm(p * 5.5 + warp * 1.4) * 0.5 + 0.5;

  float craterMask = smoothstep(0.05, 0.35, fbm(p * 2.2 + 4.0));
  float c = cellular(p * 4.5);
  float bowl = (1.0 - smoothstep(0.0, 0.34, c)) * craterMask;
  float rim = smoothstep(0.3, 0.38, c) * (1.0 - smoothstep(0.38, 0.5, c)) * craterMask;
  float fine = cellular(p * 13.0);
  float microBowl = (1.0 - smoothstep(0.0, 0.25, fine)) * 0.5;

  vec3 deep = vec3(0.045, 0.055, 0.17);
  vec3 indigo = vec3(0.16, 0.18, 0.48);
  vec3 violet = vec3(0.34, 0.26, 0.62);
  vec3 lavender = vec3(0.72, 0.67, 0.95);

  vec3 col = mix(deep, indigo, bands * 0.85 + detail * 0.25);
  col = mix(col, violet, smoothstep(0.5, 0.85, detail) * 0.75);
  col = mix(col, lavender, smoothstep(0.72, 0.98, detail * bands + warp * 0.2) * 0.3);
  col *= 1.0 - bowl * 0.35 - microBowl * 0.12;
  col += lavender * rim * 0.14;

  vec3 n = normalize(vNormalV);
  vec3 v = normalize(-vViewPos);
  vec3 l = normalize(uLightDir);
  float ndl = dot(n, l);
  float diffuse = smoothstep(-0.18, 1.0, ndl);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);

  vec3 lit = col * (0.05 + diffuse * 1.2);
  vec3 h = normalize(l + v);
  lit += lavender * pow(max(dot(n, h), 0.0), 48.0) * 0.12 * diffuse;
  lit += vec3(0.5, 0.46, 1.0) * fresnel * (0.12 + 0.95 * smoothstep(-0.35, 0.65, ndl));

  gl_FragColor = vec4(lit, 1.0);
  #include <colorspace_fragment>
}
`;

export const atmosphereVertex = /* glsl */ `
varying vec3 vNormalV;
void main() {
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const atmosphereFragment = /* glsl */ `
uniform vec3 uLightDir;
varying vec3 vNormalV;
void main() {
  vec3 n = normalize(vNormalV);
  float intensity = pow(max(0.0, 0.62 - dot(n, vec3(0.0, 0.0, 1.0))), 3.2);
  float lightSide = 0.3 + 0.7 * smoothstep(-0.5, 0.7, dot(n, normalize(uLightDir)));
  vec3 color = vec3(0.47, 0.43, 1.0);
  gl_FragColor = vec4(color * intensity * lightSide, intensity);
}
`;

export const ringVertex = /* glsl */ `
varying float vRadius;
varying vec3 vWorldPos;
void main() {
  vRadius = length(position.xy);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const ringFragment = /* glsl */ `
uniform float uInner;
uniform float uOuter;
uniform vec3 uLightDir;
uniform vec3 uPlanetCenter;
uniform float uPlanetRadius;
varying float vRadius;
varying vec3 vWorldPos;

void main() {
  float t = (vRadius - uInner) / (uOuter - uInner);
  float bands = 0.55 + 0.45 * sin(t * 62.0) * sin(t * 21.0 + 1.3);
  float grain = fract(sin(floor(t * 160.0) * 12.9898) * 43758.5453);
  float edge = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.82, 1.0, t));
  float gap = 1.0 - 0.85 * smoothstep(0.4, 0.43, t) * (1.0 - smoothstep(0.47, 0.5, t));
  float alpha = edge * gap * (0.3 + 0.7 * bands) * (0.65 + 0.35 * grain);

  // Planet shadow: is the light ray from this ring point blocked by the sphere?
  vec3 l = normalize(uLightDir);
  vec3 d = vWorldPos - uPlanetCenter;
  float b = dot(d, l);
  float disc = b * b - (dot(d, d) - uPlanetRadius * uPlanetRadius);
  float shadow = (b < 0.0 && disc > 0.0) ? 0.18 : 1.0;

  vec3 col = mix(vec3(0.36, 0.36, 0.82), vec3(0.86, 0.82, 1.0), t * bands);
  gl_FragColor = vec4(col * shadow, alpha * 0.6);
  #include <colorspace_fragment>
}
`;

export const particleVertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uPixelRatio;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float twinkle = 0.55 + 0.45 * sin(uTime * 1.6 + aPhase);
  vAlpha = twinkle;
  gl_PointSize = aSize * uPixelRatio * (12.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

export const particleFragment = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor, a * a * vAlpha);
}
`;
