import { useEffect, useRef } from "react";
import "../../styles/scene.css";
import {
  createCelestialSprites, drawCelestialStar, makeFilaments, drawFilaments,
  drawOrbitalTrail, drawCoreDust, drawBirthRipple,
} from "./celestial-rendering";

type Vec = { x: number; y: number; z: number };
type Camera = { yaw: number; pitch: number; zoom: number; panX: number; panY: number };
const initialCamera: Camera = { yaw: -0.13, pitch: 0.43, zoom: 1, panX: 0, panY: 0 };
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const colors = ["#b8d8ff", "#fff0d2", "#d4e5ff", "#ffd29a", "#e8d5ff"];

export default function Scene() {
    const canvas = useRef<HTMLCanvasElement>(null);
    const surface = useRef<HTMLDivElement>(null);
    const camera = useRef<Camera>({ ...initialCamera });
    const target = useRef<Camera>({ ...initialCamera });
    const drag = useRef<{ x: number; y: number; id: number; pan: boolean } | null>(null);
    function zoomBy(factor: number) {
        target.current.zoom = clamp(target.current.zoom * factor, 0.55, 2.5);
    }
    function reset() {
        target.current = { ...initialCamera };
    }
    useEffect(() => {
        const el = canvas.current;
        const ctx = el?.getContext("2d");
        const input = surface.current;
        if (!el || !ctx || !input)
            return;
        let seed = 1289;
        const rand = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        const dust = Array.from({ length: 850 }, () => ({
            x: rand(), y: rand(), r: 0.22 + rand() ** 4 * 1.1,
            alpha: 0.18 + rand() * 0.65, warm: rand() > 0.76,
        }));
        const stars = Array.from({ length: 38 }, (_, i) => {
            const a = i * 2.399963;
            const r = 0.9 + 4.85 * Math.sqrt(i / 37);
            return {
                x: Math.cos(a) * r, z: Math.sin(a) * r, y: rand() * 0.7,
                color: colors[Math.floor(rand() * colors.length)],
                size: 0.7 + rand() * 0.8, phase: rand() * Math.PI * 2,
            };
        });
        const sprites = createCelestialSprites(colors);
        const filaments = makeFilaments(stars);
        const hover = new Float32Array(stars.length);
        let hoverIndex = -1;
        let bornAt: number | undefined;
        let hitTargets: { x: number; y: number; radius: number }[] = [];
        const rings = [0.82, 1.38, 2.02, 2.76, 3.52, 4.31, 5.08, 5.85].map(r => Array.from({ length: 97 }, (_, i) => {
            const a = i / 96 * Math.PI * 2;
            return { x: r * Math.cos(a), y: 0, z: r * Math.sin(a) };
        }));
        let dirty = true;
        let previousCamera = "";
        const background = document.createElement("canvas");
        const bg = background.getContext("2d")!;
        let width = 0, height = 0, dpr = 1, frame = 0, last = 0;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const workspace = el.closest(".main-workspace");
        let centerX = 0, centerY = 0, fitWidth = 0, fitHeight = 0;
        const resize = () => {
            const rect = el.getBoundingClientRect();
            const area = workspace?.getBoundingClientRect() ?? rect;
            centerX = area.left + area.width / 2 - rect.left;
            centerY = area.top + area.height / 2.5 - rect.top;
            fitWidth = area.width;
            fitHeight = area.height;
            dirty = true;
            width = rect.width;
            height = rect.height;
            if (!width || !height)
                return;
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            el.width = Math.round(width * dpr);
            el.height = Math.round(height * dpr);
            background.width = el.width;
            background.height = el.height;
            bg.setTransform(dpr, 0, 0, dpr, 0, 0);
            for (const s of dust) {
                bg.globalAlpha = s.alpha;
                bg.fillStyle = s.warm ? "#ffdfb3" : "#c5d9ff";
                bg.beginPath();
                bg.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
                bg.fill();
            }
            bg.globalAlpha = 1;
        };
        const draw = (time: number) => {
            frame = 0;
            if (document.hidden)
                return;
            // Cap rendering at 30 fps. Use elapsed time for camera easing.
            if (time - last >= 1000 / 30 - 1 || !last) {
                const dt = Math.min(time - (last || time), 100);
                last = time;
                const c = camera.current, t = target.current;
                const blend = motion.matches ? 1 : 1 - Math.exp(-Math.max(dt, 16) / 85);
                for (const key of ["yaw", "pitch", "zoom", "panX", "panY"] as const) {
                    c[key] += (t[key] - c[key]) * blend;
                }
                const signature = motion.matches ? JSON.stringify(c) : "";
                if (width && height && (!motion.matches || dirty || signature !== previousCamera)) {
                    dirty = false;
                    previousCamera = signature;
                    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    ctx.clearRect(0, 0, width, height);
                    ctx.drawImage(background, 0, 0, width, height);
                    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
                    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
                    const unit = Math.min(fitWidth / 13.1, fitHeight / 6.8) * c.zoom;
                    // Center the projected map's horizontal bounds in the workspace.
                    // Keep explicit user panning independent of this correction.
                    let minX = Infinity, maxX = -Infinity;
                    const measureX = (v: Vec) => {
                        const x = v.x * cy - v.z * sy;
                        const z = v.x * sy + v.z * cy;
                        const scale = unit * 22 / (22 - z * cp - v.y * sp);
                        const screenX = x * scale;
                        minX = Math.min(minX, screenX);
                        maxX = Math.max(maxX, screenX);
                    };
                    for (const point of rings[rings.length - 1])
                        measureX(point);
                    for (const star of stars)
                        measureX(star);
                    const offsetX = -(minX + maxX) / 2;
                    const project = (v: Vec) => {
                        const x = v.x * cy - v.z * sy;
                        const z = v.x * sy + v.z * cy;
                        const scale = unit * 22 / (22 - z * cp - v.y * sp);
                        return {
                            x: centerX + c.panX + offsetX + x * scale,
                            y: centerY + c.panY + (z * sp - v.y * cp) * scale,
                            scale,
                        };
                    };
                    // Only the drawing changes. Projection and camera controls stay intact.
                    bornAt ??= time;
                    const age = time - bornAt;
                    const hoverBlend = motion.matches ? 1 : 1 - Math.exp(-Math.max(dt, 16) / 100);
                    for (let i = 0; i < stars.length; i++) {
                        const desired = !drag.current && i === hoverIndex ? 1 : 0;
                        hover[i] += (desired - hover[i]) * hoverBlend;
                    }
                    rings.forEach((ring, i) => drawOrbitalTrail(ctx, ring.map(project), i));
                    const projected = stars.map(project);
                    drawFilaments(ctx, projected, filaments, hover);
                    hitTargets = projected.map((p, i) => ({
                        x: p.x, y: p.y, radius: Math.max(10, clamp(p.scale * 0.027 * stars[i].size, 1.2, 5) * 7),
                    }));
                    stars.forEach((star, i) => {
                        const p = projected[i];
                        const r = clamp(p.scale * 0.027 * star.size, 1.2, 5);
                        // Depth affects light only, leaving the original positions unchanged.
                        const depth = clamp((p.scale / Math.max(unit, 0.001) - 0.72) / 0.65, 0, 1);
                        const twinkle = motion.matches ? 1 : 0.94 + 0.06 * Math.sin(time * 0.0014 + star.phase);
                        const birth = motion.matches ? 1 : clamp((age - i * 14) / 650, 0, 1);
                        const size = r * 24 * (0.94 + depth * 0.06) * twinkle * (1 + hover[i] * 0.55);
                        drawCelestialStar(ctx, sprites, star.color, p, size,
                          star.size > 1.25 || hover[i] > 0.15,
                          (0.72 + depth * 0.28) * (0.85 + twinkle * 0.15) * birth);
                        drawBirthRipple(ctx, p, star.color, birth);
                    });
                    const center = project({ x: 0, y: 0, z: 0 });
                    const breath = motion.matches ? 1 : 1 + 0.035 * Math.sin(time * 0.0018);
                    const coreSize = clamp(center.scale * 0.12, 5, 20) * 24 * breath;
                    drawCelestialStar(ctx, sprites, "#ffc77d", center, coreSize, true, 1);
                    drawCoreDust(ctx, center, coreSize, time, motion.matches);
                }
            }
            frame = requestAnimationFrame(draw);
        };
        const start = () => {
            if (!document.hidden && !frame) {
                last = 0;
                frame = requestAnimationFrame(draw);
            }
        };
        const onVisibility = () => {
            if (document.hidden) {
                cancelAnimationFrame(frame);
                frame = 0;
            }
            else
                start();
        };
        const observer = new ResizeObserver(resize);
        observer.observe(el);
        if (workspace)
            observer.observe(workspace);
        window.addEventListener("resize", resize);
        resize();
        start();
        const wheel = (e: WheelEvent) => {
            // Keep browser zoom available. Once the scene or its controls have
            // focus, consume wheel input even at the scene's zoom limits.
            if (e.ctrlKey || e.metaKey)
                return;
            if (!input.parentElement?.contains(document.activeElement))
                return;
            e.preventDefault();
            const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1);
            if (e.shiftKey) {
                target.current.panX -= delta;
                return;
            }
            const next = clamp(target.current.zoom * Math.exp(-clamp(delta, -100, 100) * 0.0018), 0.55, 2.5);
            target.current.zoom = next;
        };
        // Observe pointer position for presentation without changing the existing handlers.
        const updateHover = (e: PointerEvent) => {
            const rect = el.getBoundingClientRect();
            const x = e.clientX - rect.left, y = e.clientY - rect.top;
            let closest = -1, distance = Infinity;
            if (!drag.current) hitTargets.forEach((p, i) => {
                const d = Math.hypot(x - p.x, y - p.y);
                if (d <= p.radius && d < distance) { closest = i; distance = d; }
            });
            if (closest !== hoverIndex) { hoverIndex = closest; dirty = true; }
        };
        const clearHover = () => { hoverIndex = -1; dirty = true; };
        input.addEventListener("pointermove", updateHover, { passive: true });
        input.addEventListener("pointerleave", clearHover);
        input.addEventListener("wheel", wheel, { passive: false });
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", resize);
            cancelAnimationFrame(frame);
            input.removeEventListener("wheel", wheel);
            input.removeEventListener("pointermove", updateHover);
            input.removeEventListener("pointerleave", clearHover);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, []);
    return (
      <div className="scene-view">
        <canvas ref={canvas} className="scene-canvas" aria-hidden="true" />
        <div ref={surface} className="scene-surface" tabIndex={0} role="region"
          aria-label="Космічна сцена. Перетягуйте для обертання. Стрілки обертають сцену, плюс і мінус змінюють масштаб, Home скидає вигляд."
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (!e.isPrimary || (e.button !== 0 && e.button !== 2)) return;
            e.preventDefault();
            e.currentTarget.focus({ preventScroll: true });
            drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, pan: e.shiftKey || e.button === 2 };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const dx = e.clientX - d.x, dy = e.clientY - d.y;
            if (d.pan) {
              target.current.panX += dx;
              target.current.panY += dy;
            } else {
              target.current.yaw += dx * 0.006;
              target.current.pitch = clamp(target.current.pitch + dy * 0.005, 0.1, 1.3);
            }
            d.x = e.clientX;
            d.y = e.clientY;
          }}
          onLostPointerCapture={(e) => {
            if (drag.current?.id === e.pointerId) drag.current = null;
          }}
          onPointerUp={(e) => {
            if (drag.current?.id === e.pointerId) drag.current = null;
          }}
          onPointerCancel={(e) => {
            if (drag.current?.id === e.pointerId) drag.current = null;
          }}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            const t = target.current;
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "=", "-", "Home"].includes(e.key)) return;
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
          <button type="button" onClick={() => zoomBy(1 / 1.25)} aria-label="Віддалити">−</button>
          <button type="button" onClick={reset} aria-label="Скинути вигляд">↺</button>
          <button type="button" onClick={() => zoomBy(1.25)} aria-label="Наблизити">+</button>
        </div>
      </div>
    );
}
