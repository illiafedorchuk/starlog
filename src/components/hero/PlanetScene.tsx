import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Stars } from "@react-three/drei";
import * as THREE from "three";
import {
  atmosphereFragment,
  atmosphereVertex,
  particleFragment,
  particleVertex,
  planetFragment,
  planetVertex,
  ringFragment,
  ringVertex,
} from "./shaders";

export type PointerRef = RefObject<{ x: number; y: number }>;

export interface PlanetLayout {
  cx: number;
  cy: number;
  r: number;
}

interface PlanetSceneProps {
  pointer: PointerRef;
  reduced: boolean;
  onLayout: (layout: PlanetLayout) => void;
}

const LIGHT_DIR = new THREE.Vector3(-0.85, 0.55, 0.75).normalize();
const RING_INNER = 1.42;
const RING_OUTER = 2.15;

function usePlanetPlacement() {
  const { viewport, size } = useThree();
  return useMemo(() => {
    const wide = size.width / size.height >= 1.1;
    if (wide) {
      const scale = Math.min(viewport.height * 0.27, viewport.width * 0.15);
      return { wide, scale, x: viewport.width * 0.22, y: -viewport.height * 0.02 };
    }
    const scale = Math.min(viewport.width * 0.29, viewport.height * 0.15);
    return { wide, scale, x: 0, y: viewport.height * 0.22 };
  }, [viewport.width, viewport.height, size.width, size.height]);
}

function LayoutReporter({
  x,
  y,
  scale,
  onLayout,
}: {
  x: number;
  y: number;
  scale: number;
  onLayout: (layout: PlanetLayout) => void;
}) {
  const { viewport, size } = useThree();
  useEffect(() => {
    const pxPerUnit = size.height / viewport.height;
    onLayout({
      cx: size.width / 2 + x * pxPerUnit,
      cy: size.height / 2 - y * pxPerUnit,
      r: scale * pxPerUnit,
    });
  }, [x, y, scale, size.width, size.height, viewport.height, onLayout]);
  return null;
}

function OrbitParticles({ count, reduced }: { count: number; reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const dpr = useThree((s) => s.viewport.dpr);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.35 + Math.pow(Math.random(), 1.6) * 1.4;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 0.35;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
      sizes[i] = Math.random() < 0.06 ? 3.2 + Math.random() * 2 : 0.8 + Math.random() * 1.4;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    const mat = new THREE.ShaderMaterial({
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uColor: { value: new THREE.Color("#d9d2ff") },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry: geo, material: mat };
  }, [count, dpr]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame((state, delta) => {
    if (reduced) return;
    material.uniforms.uTime.value = state.clock.elapsedTime;
    if (ref.current) ref.current.rotation.y += delta * 0.035;
  });

  return <points ref={ref} geometry={geometry} material={material} />;
}

function Moon({
  radius,
  size,
  speed,
  tilt,
  offset,
  color,
  reduced,
}: {
  radius: number;
  size: number;
  speed: number;
  tilt: number;
  offset: number;
  color: string;
  reduced: boolean;
}) {
  const pivot = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!reduced && pivot.current) pivot.current.rotation.y += delta * speed;
  });
  return (
    <group rotation={[tilt, 0, 0]}>
      <group ref={pivot} rotation={[0, offset, 0]}>
        <mesh position={[radius, 0, 0]}>
          <sphereGeometry args={[size, 32, 32]} />
          <meshStandardMaterial color={color} roughness={0.95} metalness={0} />
        </mesh>
      </group>
    </group>
  );
}

function Planet({ pointer, reduced, onLayout }: PlanetSceneProps) {
  const { x, y, scale } = usePlanetPlacement();
  const root = useRef<THREE.Group>(null);
  const surface = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const center = useMemo(() => new THREE.Vector3(), []);

  const planetMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: planetVertex,
        fragmentShader: planetFragment,
        uniforms: { uLightDir: { value: LIGHT_DIR }, uTime: { value: 0 } },
      }),
    [],
  );

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        uniforms: { uLightDir: { value: LIGHT_DIR } },
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const ringMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ringVertex,
        fragmentShader: ringFragment,
        uniforms: {
          uInner: { value: RING_INNER },
          uOuter: { value: RING_OUTER },
          uLightDir: { value: LIGHT_DIR },
          uPlanetCenter: { value: new THREE.Vector3() },
          uPlanetRadius: { value: 1 },
        },
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(
    () => () => {
      planetMaterial.dispose();
      atmosphereMaterial.dispose();
      ringMaterial.dispose();
    },
    [planetMaterial, atmosphereMaterial, ringMaterial],
  );

  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;

    const px = reduced ? 0 : pointer.current.x;
    const py = reduced ? 0 : pointer.current.y;
    const ease = 1 - Math.exp(-delta * 2.5);

    g.position.x += (x + px * 0.12 - g.position.x) * ease;
    g.position.y += (y - py * 0.08 - g.position.y) * ease;
    g.rotation.y += (px * 0.12 - g.rotation.y) * ease;
    g.rotation.x += (py * 0.08 - g.rotation.x) * ease;

    if (!reduced) {
      if (surface.current) surface.current.rotation.y += delta * 0.06;
      planetMaterial.uniforms.uTime.value = state.clock.elapsedTime;
    }

    g.getWorldPosition(center);
    ringMaterial.uniforms.uPlanetCenter.value.copy(center);
    ringMaterial.uniforms.uPlanetRadius.value = scale;
  });

  return (
    <>
      <LayoutReporter x={x} y={y} scale={scale} onLayout={onLayout} />
      <group ref={root} position={[x, y, 0]} scale={scale}>
        <group rotation={[0, 0, 0.32]}>
          <mesh ref={surface} material={planetMaterial}>
            <sphereGeometry args={[1, 128, 128]} />
          </mesh>
          <mesh material={atmosphereMaterial} scale={1.16}>
            <sphereGeometry args={[1, 64, 64]} />
          </mesh>
          <mesh ref={ring} material={ringMaterial} rotation={[-Math.PI / 2 + 0.28, 0, 0]}>
            <ringGeometry args={[RING_INNER, RING_OUTER, 256, 1]} />
          </mesh>
          <group rotation={[0.28, 0, 0]}>
            <OrbitParticles count={420} reduced={reduced} />
          </group>
        </group>
        <Moon radius={3.1} size={0.11} speed={0.12} tilt={0.35} offset={0.6} color="#8b86d6" reduced={reduced} />
        <Moon radius={3.7} size={0.065} speed={-0.08} tilt={-0.22} offset={2.4} color="#b8b0ec" reduced={reduced} />
        <Moon radius={2.75} size={0.045} speed={0.18} tilt={0.6} offset={4.1} color="#6f74c9" reduced={reduced} />
      </group>
    </>
  );
}

function Starfield({ pointer, reduced }: { pointer: PointerRef; reduced: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g || reduced) return;
    const ease = 1 - Math.exp(-delta * 1.5);
    g.rotation.y += (-pointer.current.x * 0.03 - g.rotation.y) * ease;
    g.rotation.x += (pointer.current.y * 0.02 - g.rotation.x) * ease;
  });
  return (
    <group ref={ref}>
      <Stars radius={60} depth={40} count={2600} factor={2.6} saturation={0} fade speed={reduced ? 0 : 0.6} />
      <Sparkles
        count={70}
        scale={[14, 8, 4]}
        position={[0, 0, -1]}
        size={1.6}
        speed={reduced ? 0 : 0.18}
        opacity={0.45}
        color="#c9c1f5"
        noise={0.6}
      />
    </group>
  );
}

export default function PlanetScene(props: PlanetSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 8], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={props.reduced ? "demand" : "always"}
      style={{ pointerEvents: "none" }}
    >
      <ambientLight intensity={0.08} />
      <directionalLight position={LIGHT_DIR.clone().multiplyScalar(10)} intensity={1.6} color="#d6d0ff" />
      <Starfield pointer={props.pointer} reduced={props.reduced} />
      <Planet {...props} />
    </Canvas>
  );
}
