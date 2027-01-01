import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "../../styles/scene.css";
import {
  CELESTIAL_COLORS, createCelestialSystem, createDistantStars,
  createNebulaFlow, seededRandom, type SceneEntry, type SceneStar,
} from "./celestial-rendering";
import { createNebula, createNoiseTexture } from "./nebula-volume";
import { ResourceScope } from "./resource-scope";

export type { SceneEntry, CelestialKind } from "./celestial-rendering";
export type SceneProps = {
  entries?: readonly SceneEntry[];
  onSelectStar?: (entry: SceneEntry) => void;
};

type CameraState = { yaw: number; pitch: number; zoom: number; panX: number; panY: number };
const initialCamera: CameraState = { yaw: -0.13, pitch: 0.72, zoom: 1, panX: 0, panY: 0 };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

function makeStars(entries?: readonly SceneEntry[]): SceneStar[] {
  if (entries !== undefined) return entries.map((entry, i) => ({
    ...entry,
    color: /^#[0-9a-f]{6}$/i.test(entry.color ?? "") ? entry.color! : CELESTIAL_COLORS[i % CELESTIAL_COLORS.length],
    size: entry.size ?? 1, phase: entry.phase ?? i * 2.399963, kind: entry.kind ?? "star",
  }));
  const rand = seededRandom(1289);
  // Keep the procedural map's original random sequence after its 850 dust stars.
  for (let i = 0; i < 850 * 5; i++) rand();
  return Array.from({ length: 38 }, (_, i) => {
    const a = i * 2.399963, r = 0.9 + 4.85 * Math.sqrt(i / 37);
    const height = (rand() - 0.5) * 1.9 + Math.sin(a * 2) * 0.15;
    return {
      id: `demo-${i}`, x: Math.cos(a) * r, y: height, z: Math.sin(a) * r,
      color: CELESTIAL_COLORS[Math.floor(rand() * CELESTIAL_COLORS.length)],
      size: 0.7 + rand() * 0.8, phase: rand() * Math.PI * 2,
      kind: i % 7 === 2 ? "planet" : i % 9 === 4 ? "cluster" : "star",
    };
  });
}

export default function Scene({ entries, onSelectStar }: SceneProps = {}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const camera = useRef<CameraState>({ ...initialCamera });
  const target = useRef<CameraState>({ ...initialCamera });
  const drag = useRef<{
    x: number; y: number; startX: number; startY: number; id: number; pan: boolean;
  } | null>(null);
  const pickStar = useRef<((x: number, y: number) => SceneEntry | undefined) | null>(null);
  const births = useRef(new Map<string, number>());
  const [error, setError] = useState<string | null>(null);

  function zoomBy(factor: number) {
    target.current.zoom = clamp(target.current.zoom * factor, 0.55, 2.5);
  }
  function reset() {
    target.current = { ...initialCamera };
  }

  useEffect(() => {
    const el = canvas.current, input = surface.current;
    if (!el || !input) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: el, alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      setError("Для 3D-сцени потрібен доступний WebGL 2.");
      return;
    }
    setError(null);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scope = new ResourceScope();
    const scene = new THREE.Scene();
    const view = new THREE.PerspectiveCamera(40, 1, 0.1, 160);
    const root = new THREE.Group();
    scene.add(root);
    const stars = makeStars(entries);
    const ids = new Set(stars.map(s => s.id));
    for (const id of births.current.keys()) if (!ids.has(id)) births.current.delete(id);
    const born = performance.now();
    stars.forEach((s, i) => {
      if (!births.current.has(s.id)) births.current.set(s.id, born + (entries === undefined ? i * 14 : 0));
    });
    const noise = createNoiseTexture(scope);
    const nebula = createNebula(scope, noise, window.innerWidth < 768);
    const system = createCelestialSystem(scope, stars, noise);
    const flow = createNebulaFlow(scope);
    root.add(nebula.object, system.object, flow.object);
    scene.add(createDistantStars(scope));

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const workspace = el.closest(".main-workspace");
    const hover = new Float32Array(stars.length);
    const hits = stars.map(() => ({ x: 0, y: 0, radius: 10, visible: false }));
    const point = new THREE.Vector3();
    const projected = new THREE.Vector3();
    let width = 0, height = 0, fitWidth = 0, fitHeight = 0, centerX = 0, centerY = 0;
    let dpr = 1, frame = 0, last = 0, dirty = true, hoverIndex = -1, lost = false;
    let previousCamera = "";

    const resize = () => {
      const rect = el.getBoundingClientRect();
      const area = workspace?.getBoundingClientRect() ?? rect;
      width = rect.width; height = rect.height;
      fitWidth = area.width; fitHeight = area.height;
      centerX = area.left + area.width / 2 - rect.left;
      centerY = area.top + area.height / 2.5 - rect.top;
      if (!width || !height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      view.aspect = width / height;
      dirty = true;
    };

    const render = (time: number) => {
      frame = 0;
      if (document.hidden || lost) return;
      if (!last || time - last >= 1000 / 30 - 1) {
        const dt = Math.min(time - (last || time), 100);
        last = time;
        const c = camera.current, t = target.current;
        const blend = motion.matches ? 1 : 1 - Math.exp(-Math.max(dt, 16) / 85);
        for (const key of ["yaw", "pitch", "zoom", "panX", "panY"] as const) {
          c[key] += (t[key] - c[key]) * blend;
        }
        const signature = JSON.stringify(c);
        if (width && height && fitWidth && fitHeight && (!motion.matches || dirty || signature !== previousCamera)) {
          dirty = false;
          previousCamera = signature;
          const unit = Math.min(fitWidth / 13.1, fitHeight / 6.8) * c.zoom;
          view.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / (2 * 22 * unit)));
          view.updateProjectionMatrix();
          view.position.set(0, Math.sin(c.pitch) * 22, Math.cos(c.pitch) * 22);
          view.lookAt(0, 0, 0);
          view.updateMatrixWorld(true);
          root.rotation.y = -c.yaw;
          root.updateMatrixWorld(true);

          // Center the projected outer bounds while keeping user panning independent.
          let minX = Infinity, maxX = -Infinity;
          const measure = (x: number, y: number, z: number) => {
            point.set(x, y, z).applyMatrix4(root.matrixWorld).project(view);
            minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
          };
          for (let i = 0; i < 96; i++) {
            const a = i / 96 * Math.PI * 2;
            measure(Math.cos(a) * 5.85, 0, Math.sin(a) * 5.85);
          }
          for (const s of stars) measure(s.x, s.y, s.z);
          const offset = -(minX + maxX) / 2;
          const shiftX = (centerX + c.panX) * 2 / width - 1 + offset;
          const shiftY = 1 - (centerY + c.panY) * 2 / height;
          view.projectionMatrix.elements[8] = -shiftX;
          view.projectionMatrix.elements[9] = -shiftY;
          view.projectionMatrixInverse.copy(view.projectionMatrix).invert();

          const hoverBlend = motion.matches ? 1 : 1 - Math.exp(-Math.max(dt, 16) / 100);
          stars.forEach((s, i) => {
            hover[i] += ((i === hoverIndex && !drag.current ? 1 : 0) - hover[i]) * hoverBlend;
            projected.set(s.x, s.y, s.z).applyMatrix4(root.matrixWorld).project(view);
            hits[i].x = (projected.x + 1) * width / 2;
            hits[i].y = (1 - projected.y) * height / 2;
            hits[i].radius = Math.max(10, Math.min(48, unit * 0.23 * s.size));
            hits[i].visible = projected.z >= -1 && projected.z <= 1;
          });
          nebula.update(view, motion.matches ? 0 : time / 1000);
          system.update(time, hover, motion.matches, births.current);
          flow.update(time, unit, dpr, motion.matches);
          renderer.render(scene, view);
        }
      }
      frame = requestAnimationFrame(render);
    };

    const start = () => {
      if (!document.hidden && !lost && !frame) {
        last = 0; frame = requestAnimationFrame(render);
      }
    };
    const onVisibility = () => {
      if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
      else { dirty = true; start(); }
    };
    const onLost = (event: Event) => {
      event.preventDefault();
      lost = true; cancelAnimationFrame(frame); frame = 0;
      setError("Контекст WebGL втрачено. Очікуємо відновлення.");
    };
    const onRestored = () => { lost = false; dirty = true; setError(null); start(); };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || !input.parentElement?.contains(document.activeElement)) return;
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1);
      if (e.shiftKey) target.current.panX -= delta;
      else target.current.zoom = clamp(target.current.zoom * Math.exp(-clamp(delta, -100, 100) * 0.0018), 0.55, 2.5);
    };
    const hitTest = (x: number, y: number) => {
      const rect = el.getBoundingClientRect();
      let closest = -1, distance = Infinity;
      hits.forEach((p, i) => {
        const d = Math.hypot(x - rect.left - p.x, y - rect.top - p.y);
        if (p.visible && d <= p.radius && d < distance) { closest = i; distance = d; }
      });
      return closest;
    };
    const move = (e: PointerEvent) => {
      const next = drag.current ? -1 : hitTest(e.clientX, e.clientY);
      if (next !== hoverIndex) { hoverIndex = next; dirty = true; }
    };
    const leave = () => { hoverIndex = -1; dirty = true; };
    pickStar.current = (x, y) => {
      const i = hitTest(x, y);
      return i < 0 ? undefined : (entries?.[i] ?? stars[i]);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    if (workspace) observer.observe(workspace);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    el.addEventListener("webglcontextlost", onLost);
    el.addEventListener("webglcontextrestored", onRestored);
    input.addEventListener("wheel", wheel, { passive: false });
    input.addEventListener("pointermove", move, { passive: true });
    input.addEventListener("pointerleave", leave);
    resize(); start();

    return () => {
      pickStar.current = null;
      observer.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      el.removeEventListener("webglcontextlost", onLost);
      el.removeEventListener("webglcontextrestored", onRestored);
      input.removeEventListener("wheel", wheel);
      input.removeEventListener("pointermove", move);
      input.removeEventListener("pointerleave", leave);
      scope.dispose(); renderer.dispose();
      scene.clear();
    };
  }, [entries]);

  return (
    <div className="scene-view">
      <canvas ref={canvas} className="scene-canvas" aria-hidden="true" />
      {error && (
        <div role="status" style={{ position: "absolute", top: "45%", left: "50%", transform: "translate(-50%, -50%)", color: "#e4eaf4", pointerEvents: "none", textAlign: "center" }}>
          {error}
        </div>
      )}
      <div
        ref={surface}
        className="scene-surface"
        tabIndex={0}
        role="region"
        aria-label="Космічна сцена. Перетягуйте для обертання. Стрілки обертають сцену, плюс і мінус змінюють масштаб, Home скидає вигляд."
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (!e.isPrimary || (e.button !== 0 && e.button !== 2)) return;
          e.preventDefault();
          e.currentTarget.focus({ preventScroll: true });
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            startX: e.clientX,
            startY: e.clientY,
            id: e.pointerId,
            pan: e.shiftKey || e.button === 2,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = e.clientX - d.x,
            dy = e.clientY - d.y;
          if (d.pan) {
            target.current.panX += dx;
            target.current.panY += dy;
          } else {
            target.current.yaw += dx * 0.006;
            target.current.pitch = clamp(
              target.current.pitch + dy * 0.005,
              0.1,
              1.3,
            );
          }
          d.x = e.clientX;
          d.y = e.clientY;
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          drag.current = null;
          if (
            !d.pan &&
            Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 5
          ) {
            const star = pickStar.current?.(e.clientX, e.clientY);
            if (star) onSelectStar?.(star);
          }
        }}
        onPointerCancel={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          const t = target.current;
          if (
            ![
              "ArrowLeft",
              "ArrowRight",
              "ArrowUp",
              "ArrowDown",
              "+",
              "=",
              "-",
              "Home",
            ].includes(e.key)
          ) {
            return;
          }
          e.preventDefault();
          if (e.shiftKey && e.key.startsWith("Arrow")) {
            if (e.key === "ArrowLeft") t.panX -= 24;
            if (e.key === "ArrowRight") t.panX += 24;
            if (e.key === "ArrowUp") t.panY -= 24;
            if (e.key === "ArrowDown") t.panY += 24;
            return;
          }
          if (e.key === "ArrowLeft") t.yaw -= 0.12;
          if (e.key === "ArrowRight") t.yaw += 0.12;
          if (e.key === "ArrowUp") t.pitch = clamp(t.pitch - 0.1, 0.1, 1.3);
          if (e.key === "ArrowDown") t.pitch = clamp(t.pitch + 0.1, 0.1, 1.3);
          if (e.key === "+" || e.key === "=") zoomBy(1.2);
          if (e.key === "-") zoomBy(1 / 1.2);
          if (e.key === "Home") reset();
        }}
      />
      <div className="scene-controls" aria-label="Керування сценою">
        <button
          type="button"
          onClick={() => zoomBy(1 / 1.25)}
          aria-label="Віддалити"
        >
          −
        </button>
        <button type="button" onClick={reset} aria-label="Скинути вигляд">
          ↺
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1.25)}
          aria-label="Наблизити"
        >
          +
        </button>
      </div>
    </div>
  );
}