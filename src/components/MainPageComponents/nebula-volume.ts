import * as THREE from "three";
import type { ResourceScope } from "./resource-scope";

export const NEBULA = {
  radius: 6.2,
  halfHeight: 2.65,
  density: 0.68,
  speed: 1,
} as const;

function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1597334677);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function periodicNoise(x: number, y: number, z: number, period: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), mask = period - 1;
  let u = x - ix, v = y - iy, w = z - iz;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const h = (a: number, b: number, c: number) => hash(a & mask, b & mask, c & mask);
  const plane = (k: number) => {
    const a = h(ix, iy, k), b = h(ix + 1, iy, k);
    const c = h(ix, iy + 1, k), d = h(ix + 1, iy + 1, k);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  };
  return plane(iz) * (1 - w) + plane(iz + 1) * w;
}

// Periodic 3D fBm. Hardware trilinear interpolation supplies the continuous field.
export function createNoiseTexture(scope: ResourceScope, size = 64) {
  const data = new Uint8Array(size * size * size);
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let value = 0, weight = 0.5;
    for (const period of [4, 8, 16, 32]) {
      value += weight * periodicNoise(x / size * period, y / size * period, z / size * period, period);
      weight *= 0.5;
    }
    data[(z * size + y) * size + x] = Math.round(value / 0.9375 * 255);
  }
  const tex = scope.own(new THREE.Data3DTexture(data, size, size, size));
  tex.format = THREE.RedFormat;
  tex.type = THREE.UnsignedByteType;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
  tex.unpackAlignment = 1;
  tex.needsUpdate = true;
  return tex;
}

const volumeVertex = /* glsl */ `
  varying vec3 vLocal;
  void main() {
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const volumeFragment = /* glsl */ `
  uniform highp sampler3D uNoise;
  uniform vec3 uCameraLocal;
  uniform vec3 uScale;
  uniform float uTime;
  uniform float uDensity;
  varying vec3 vLocal;

  // The field is evaluated in the volume's local 3D coordinates.
  float gasDensity(vec3 p) {
    float r = length(p.xz);
    float edge = (1.0 - smoothstep(0.69, 1.0, r)) * smoothstep(0.025, 0.15, r);
    edge *= 1.0 - smoothstep(0.82, 1.0, abs(p.y));
    if (edge < 0.001) return 0.0;
    float theta = atan(p.z, p.x + 0.00001);
    float spin = uTime * (0.015 + 0.012 / (r + 0.22));
    float a = theta - spin + 0.72 * log(r + 0.16);
    vec2 q = r * vec2(cos(a), sin(a));
    float warp = texture(uNoise, vec3(q * 0.72 + vec2(0.23, 0.57), p.y * 0.22 + 0.31)).r;
    // The phase moves outward as well as rotating.
    float phase = 2.0 * theta - 5.9 * log(r + 0.11) + uTime * 0.035;
    float arm = pow(0.5 + 0.5 * cos(phase + (warp - 0.5) * 3.2), 2.4);
    float lane = pow(0.5 + 0.5 * cos(phase - 0.72), 12.0);
    float midplane = 0.19 * sin(theta * 2.0 + r * 5.0) * smoothstep(0.1, 0.8, r);
    float thickness = 0.23 + arm * 0.52;
    float h = (p.y - midplane) / thickness;
    float vertical = exp(-h * h);
    vec3 npos = vec3(q.x * 2.0, p.y * 0.68, q.y * 2.0);
    float cloud = texture(uNoise, npos + vec3(warp * 0.18, 0.0, warp * 0.12)).r;
    float fine = texture(uNoise, npos * 4.7 + vec3(0.13, 0.37, 0.71)).r;
    float structure = smoothstep(0.28, 0.70, cloud * 0.77 + fine * 0.23);
    float wisps = vertical * (0.025 + 1.15 * arm) * structure * (1.0 - lane * 0.78);
    float diffuse = 0.08 * exp(-p.y * p.y * 3.0) * smoothstep(0.42, 0.70, cloud);
    return edge * (wisps + diffuse);
  }

  void main() {
    vec3 ro = uCameraLocal;
    vec3 rd = normalize(vLocal - ro);
    vec3 inv = 1.0 / (rd + vec3(0.0000001));
    vec3 lo = (-vec3(1.0) - ro) * inv;
    vec3 hi = ( vec3(1.0) - ro) * inv;
    vec3 mn = min(lo, hi), mx = max(lo, hi);
    float entry = max(max(mn.x, mn.y), mn.z);
    float exitT = min(min(mx.x, mx.y), mx.z);
    entry = max(entry, 0.0);
    if (exitT <= entry) discard;
    float dt = (exitT - entry) / float(STEPS);
    float ds = length(rd * uScale) * dt;
    // Stable per-pixel jitter reduces visible marching bands.
    float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    vec3 accum = vec3(0.0);
    float trans = 1.0;
    for (int i = 0; i < STEPS; i++) {
      vec3 p = ro + rd * (entry + (float(i) + jitter) * dt);
      float density = gasDensity(p);
      if (density > 0.002) {
        float r = length(p.xz);
        float hue = texture(uNoise, p * vec3(0.62, 0.37, 0.62) + 0.29).r;
        vec3 cold = mix(vec3(0.035, 0.080, 0.24), vec3(0.025, 0.32, 0.29),
                        smoothstep(0.38, 0.67, hue));
        cold = mix(cold, vec3(0.37, 0.10, 0.18), smoothstep(0.60, 0.77, hue) * 0.75);
        float warm = exp(-r * 4.0);
        vec3 tint = mix(cold, vec3(1.0, 0.45, 0.13), warm);
        // Approximate central illumination and local self-shadowing.
        float light = 0.45 + 2.3 * exp(-r * 3.3);
        float rim = exp(-density * 2.2);
        vec3 radiance = tint * light * (0.73 + 0.27 * rim);
        float alpha = 1.0 - exp(-density * ds * uDensity);
        accum += trans * alpha * radiance;
        trans *= 1.0 - alpha;
        if (trans < 0.025) break;
      }
    }
    float alpha = 1.0 - trans;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(accum / max(alpha, 0.001), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createNebula(scope: ResourceScope, noise: THREE.Data3DTexture, lowQuality: boolean) {
  const scale = new THREE.Vector3(NEBULA.radius, NEBULA.halfHeight, NEBULA.radius);
  const uniforms = {
    uNoise: { value: noise },
    uCameraLocal: { value: new THREE.Vector3() },
    uScale: { value: scale },
    uTime: { value: 0 },
    uDensity: { value: NEBULA.density as number },
  };
  const material = scope.own(new THREE.ShaderMaterial({
    uniforms,
    defines: { STEPS: lowQuality ? 24 : 40 },
    vertexShader: volumeVertex,
    fragmentShader: volumeFragment,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    depthTest: true,
  }));
  const mesh = new THREE.Mesh(scope.own(new THREE.BoxGeometry(2, 2, 2)), material);
  mesh.scale.copy(scale);
  mesh.renderOrder = 1;
  const localCamera = new THREE.Vector3();
  return {
    object: mesh,
    update(camera: THREE.Camera, seconds: number) {
      localCamera.copy(camera.position);
      mesh.worldToLocal(localCamera);
      uniforms.uCameraLocal.value.copy(localCamera);
      uniforms.uTime.value = seconds * NEBULA.speed;
    },
  };
}
