import * as THREE from "three";
import type { ResourceScope } from "./resource-scope";

export type CelestialKind = "star" | "planet" | "cluster";
export type SceneEntry = {
  id: string;
  x: number;
  y: number;
  z: number;
  color?: string;
  size?: number;
  phase?: number;
  kind?: CelestialKind;
};
export type SceneStar = Required<SceneEntry>;
export const CELESTIAL_COLORS = ["#9fb2c9", "#c49aa4", "#8cb0ab", "#d4be92", "#b3aac9"];

export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function haloTexture(scope: ResourceScope, rays: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.07, "rgba(255,255,255,.95)");
  g.addColorStop(0.17, "rgba(255,255,255,.45)");
  g.addColorStop(0.38, "rgba(255,255,255,.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  if (rays) {
    ctx.translate(64, 64);
    for (let i = 0; i < 2; i++) {
      const ray = ctx.createLinearGradient(-51, 0, 51, 0);
      ray.addColorStop(0, "rgba(255,255,255,0)");
      ray.addColorStop(0.5, "rgba(255,255,255,.85)");
      ray.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(-51, 0); ctx.lineTo(0, -1.2); ctx.lineTo(51, 0); ctx.lineTo(0, 1.2);
      ctx.closePath(); ctx.fill();
      ctx.rotate(Math.PI / 2);
    }
  }
  const texture = scope.own(new THREE.CanvasTexture(canvas));
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const sunVertex = /* glsl */ `
  varying vec3 vLocal;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vLocal = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const sunFragment = /* glsl */ `
  uniform highp sampler3D uNoise;
  uniform float uTime;
  varying vec3 vLocal;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec3 p = normalize(vLocal);
    float n = texture(uNoise, p * 1.8 + vec3(0.0, uTime * 0.006, 0.0)).r;
    float grain = texture(uNoise, p * 7.5 + vec3(n * 0.15)).r;
    float hot = smoothstep(0.27, 0.76, n * 0.65 + grain * 0.35);
    float limb = pow(max(dot(normalize(vNormal), normalize(vView)), 0.0), 0.38);
    vec3 color = mix(vec3(1.5, 0.34, 0.045), vec3(3.2, 1.85, 0.65), hot);
    color *= mix(0.58, 1.15, limb);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

type StarVisual = {
  group: THREE.Group;
  baseSize: number;
  halo: THREE.Sprite;
  ripple: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
};

export function createCelestialSystem(scope: ResourceScope, stars: readonly SceneStar[], noise: THREE.Data3DTexture) {
  const group = new THREE.Group();
  const halo = haloTexture(scope, false);
  const rays = haloTexture(scope, true);
  const sphere = scope.own(new THREE.SphereGeometry(1, 20, 14));
  const crystal = scope.own(new THREE.OctahedronGeometry(1, 0));
  const ringGeometry = scope.own(new THREE.RingGeometry(0.071, 0.099, 48));
  const rippleGeometry = scope.own(new THREE.RingGeometry(0.96, 1, 64));
  const sunUniforms = { uNoise: { value: noise }, uTime: { value: 0 } };
  const sunMaterial = scope.own(new THREE.ShaderMaterial({
    uniforms: sunUniforms, vertexShader: sunVertex, fragmentShader: sunFragment,
  }));
  const sun = new THREE.Mesh(scope.own(new THREE.SphereGeometry(0.32, 48, 32)), sunMaterial);
  group.add(sun);
  const spriteMaterial = (color: THREE.ColorRepresentation, texture: THREE.Texture, opacity: number) =>
    scope.own(new THREE.SpriteMaterial({
      color, map: texture, opacity, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
  const corona = new THREE.Sprite(spriteMaterial("#ffae52", halo, 0.78));
  corona.scale.set(3.8, 3.8, 1);
  corona.renderOrder = 4;
  const innerGlow = new THREE.Sprite(spriteMaterial("#ffe4a7", rays, 0.66));
  innerGlow.scale.set(1.6, 1.6, 1);
  innerGlow.renderOrder = 5;
  group.add(corona, innerGlow);

  const visuals: StarVisual[] = [];
  stars.forEach((star, i) => {
    const anchor = new THREE.Group();
    anchor.position.set(star.x, star.y, star.z);
    const visual = new THREE.Group();
    anchor.add(visual);
    const tint = new THREE.Color(star.color);
    const bright = tint.clone().lerp(new THREE.Color("white"), 0.52);
    if (star.kind === "planet") {
      const planet = new THREE.Mesh(sphere, scope.own(new THREE.MeshStandardMaterial({
        color: tint, roughness: 0.7, metalness: 0.08,
      })));
      planet.scale.setScalar(0.052);
      const rings = new THREE.Mesh(ringGeometry, scope.own(new THREE.MeshBasicMaterial({
        color: tint, side: THREE.DoubleSide, transparent: true, opacity: 0.72, depthWrite: false,
      })));
      rings.rotation.set(1.08, 0.25, -0.32);
      rings.renderOrder = 3;
      visual.add(planet, rings);
    } else if (star.kind === "cluster") {
      const mat = scope.own(new THREE.MeshStandardMaterial({
        color: bright, emissive: tint, emissiveIntensity: 0.4, roughness: 0.35, flatShading: true,
      }));
      for (let j = 0; j < 6; j++) {
        const angle = j * Math.PI / 3;
        const shard = new THREE.Mesh(crystal, mat);
        shard.position.set(Math.cos(angle) * 0.028, Math.sin(angle) * 0.028, Math.sin(j * 2.4) * 0.016);
        shard.rotation.set(0.4 * Math.cos(angle), 0.3 * Math.sin(angle), angle - Math.PI / 2);
        shard.scale.set(0.016, 0.042, 0.016);
        visual.add(shard);
      }
    } else {
      const body = new THREE.Mesh(sphere, scope.own(new THREE.MeshBasicMaterial({ color: bright })));
      body.scale.setScalar(0.031);
      visual.add(body);
    }
    const glow = new THREE.Sprite(spriteMaterial(tint, star.size > 1.25 ? rays : halo, 0.68));
    glow.scale.set(0.58, 0.58, 1);
    glow.renderOrder = 4;
    visual.add(glow);
    const ripple = new THREE.Mesh(rippleGeometry, scope.own(new THREE.MeshBasicMaterial({
      color: tint, side: THREE.DoubleSide, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0,
    })));
    ripple.rotation.x = Math.PI / 2;
    ripple.renderOrder = 3;
    anchor.add(ripple);
    group.add(anchor);
    visuals.push({ group: visual, baseSize: star.size, halo: glow, ripple });
  });

  const light = new THREE.PointLight("#ffd098", 38, 24, 2);
  const ambient = new THREE.HemisphereLight("#c1d7ff", "#39304b", 1.8);
  group.add(light, ambient);

  const rings = [0.82, 1.38, 2.02, 2.76, 3.52, 4.31, 5.08, 5.85];
  const ringMat = scope.own(new THREE.LineDashedMaterial({
    color: "#8ca6c1", transparent: true, opacity: 0.22,
    dashSize: 0.25, gapSize: 0.07, depthWrite: false,
  }));
  for (const radius of rings) {
    const points = Array.from({ length: 161 }, (_, i) => {
      const a = i / 160 * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    });
    const line = new THREE.Line(scope.own(new THREE.BufferGeometry().setFromPoints(points)), ringMat);
    line.computeLineDistances();
    line.renderOrder = 2;
    group.add(line);
  }

  const edges: [number, number][] = [];
  const seen = new Set<string>();
  stars.forEach((a, i) => {
    const nearest = stars.map((b, j) => ({
      j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2,
    })).filter(b => b.j !== i).sort((a, b) => a.d - b.d).slice(0, 2);
    for (const { j } of nearest) {
      const pair: [number, number] = i < j ? [i, j] : [j, i];
      const key = pair.join(":");
      if (!seen.has(key)) { seen.add(key); edges.push(pair); }
    }
  });
  const positions = new Float32Array(edges.length * 6);
  const colors = new Float32Array(edges.length * 6);
  const lineColor = new THREE.Color("#8eaecb");
  edges.forEach(([a, b], i) => {
    for (const [j, index] of [a, b].entries()) {
      const s = stars[index], k = i * 6 + j * 3;
      positions.set([s.x, s.y, s.z], k);
      colors.set([lineColor.r, lineColor.g, lineColor.b], k);
    }
  });
  const lineGeo = scope.own(new THREE.BufferGeometry());
  lineGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const lineColors = new THREE.BufferAttribute(colors, 3);
  lineGeo.setAttribute("color", lineColors);
  const filaments = new THREE.LineSegments(lineGeo, scope.own(new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false,
  })));
  filaments.renderOrder = 2;
  group.add(filaments);

  return {
    object: group,
    update(time: number, hover: Float32Array, reduced: boolean, births: Map<string, number>) {
      sunUniforms.uTime.value = reduced ? 0 : time / 1000;
      const breath = reduced ? 1 : 1 + 0.035 * Math.sin(time * 0.0018);
      corona.scale.set(3.8 * breath, 3.8 * breath, 1);
      innerGlow.scale.set(1.6 * breath, 1.6 * breath, 1);
      visuals.forEach((v, i) => {
        const star = stars[i];
        const age = reduced ? 1 : Math.min(1, Math.max(0, (time - (births.get(star.id) ?? time)) / 650));
        const twinkle = reduced ? 1 : 0.96 + 0.04 * Math.sin(time * 0.0014 + star.phase);
        v.group.scale.setScalar(v.baseSize * twinkle * (1 + hover[i] * 0.55) * Math.max(0.001, age));
        v.halo.material.opacity = (0.64 + hover[i] * 0.32) * age;
        v.ripple.visible = age > 0 && age < 1;
        v.ripple.scale.setScalar(0.06 + age * 0.55);
        v.ripple.material.opacity = (1 - age) * 0.45;
      });
      edges.forEach(([a, b], i) => {
        const gain = 1 + Math.max(hover[a], hover[b]) * 4;
        for (let j = 0; j < 2; j++) {
          const k = i * 2 + j;
          lineColors.setXYZ(k, lineColor.r * gain, lineColor.g * gain, lineColor.b * gain);
        }
      });
      lineColors.needsUpdate = true;
    },
  };
}

const flowVertex = /* glsl */ `
  attribute vec4 aFlow;
  attribute float aSize;
  attribute vec3 aTint;
  uniform float uTime;
  uniform float uUnit;
  uniform float uDpr;
  varying vec3 vTint;
  varying float vAlpha;
  void main() {
    float progress = fract(aFlow.x + uTime * (0.009 + aSize * 0.002));
    float r = 0.18 + progress * 5.75;
    float angle = 2.95 * log(r / 6.2 + 0.11) + aFlow.y + aFlow.z + uTime * 0.009;
    vec3 p = vec3(cos(angle) * r, aFlow.w * (0.4 + progress), sin(angle) * r);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uUnit * uDpr * 22.0 / max(1.0, -mv.z), 1.0, 7.0 * uDpr);
    vTint = aTint;
    vAlpha = pow(max(0.0, sin(progress * 3.14159265)), 1.5) * 0.48;
  }
`;
const flowFragment = /* glsl */ `
  varying vec3 vTint;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = exp(-r * r * 4.5) * (1.0 - smoothstep(0.65, 1.0, r));
    gl_FragColor = vec4(vTint, a * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createNebulaFlow(scope: ResourceScope) {
  const rand = seededRandom(89123), count = 600;
  const positions = new Float32Array(count * 3), flow = new Float32Array(count * 4);
  const sizes = new Float32Array(count), tints = new Float32Array(count * 3);
  const palette = ["#efb779", "#65b9bc", "#8c9de4"].map(c => new THREE.Color(c));
  for (let i = 0; i < count; i++) {
    flow.set([rand(), rand() > 0.5 ? Math.PI : 0, (rand() + rand() - 1) * 0.43, (rand() - 0.5) * 1.2], i * 4);
    sizes[i] = 0.016 + rand() * 0.034;
    palette[Math.floor(rand() * palette.length)].toArray(tints, i * 3);
  }
  const geo = scope.own(new THREE.BufferGeometry());
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aFlow", new THREE.BufferAttribute(flow, 4));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aTint", new THREE.BufferAttribute(tints, 3));
  const uniforms = { uTime: { value: 0 }, uUnit: { value: 80 }, uDpr: { value: 1 } };
  const material = scope.own(new THREE.ShaderMaterial({
    uniforms, vertexShader: flowVertex, fragmentShader: flowFragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.renderOrder = 3;
  return {
    object: points,
    update(time: number, unit: number, dpr: number, reduced: boolean) {
      uniforms.uTime.value = reduced ? 0 : time / 1000;
      uniforms.uUnit.value = unit;
      uniforms.uDpr.value = dpr;
    },
  };
}

export function createDistantStars(scope: ResourceScope) {
  const rand = seededRandom(1289), count = 850;
  const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
  const cool = new THREE.Color("#b7cee9"), warm = new THREE.Color("#e4c49a");
  for (let i = 0; i < count; i++) {
    positions.set([(rand() - 0.5) * 85, (rand() - 0.5) * 48, -10 - rand() * 28], i * 3);
    (rand() > 0.78 ? warm : cool).toArray(colors, i * 3);
  }
  const geo = scope.own(new THREE.BufferGeometry());
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const mat = scope.own(new THREE.PointsMaterial({
    size: 0.065, map: haloTexture(scope, false), vertexColors: true, opacity: 0.62,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  const points = new THREE.Points(geo, mat);
  points.renderOrder = -1;
  return points;
}
