import { useEffect, useRef } from "react";

export type CosmicVariant = "hero" | "canvas" | "ambient";
export interface CosmicBackgroundProps {
  variant: CosmicVariant;
  /** #RGB, #RRGGBB or #RRGGBBAA. Alpha is ignored. */
  moodTint?: string;
}

// Cloud intensity, star density, light rays, vignette, drift speed, parallax.
type Settings = [number, number, number, number, number, number];
const PRESETS: Record<CosmicVariant, Settings> = {
  hero: [1.05, 0.82, 1.0, 0.38, 0.095, 1.0],
  canvas: [0.24, 0.32, 0.0, 0.48, 0.04, 0.0],
  ambient: [0.08, 0.12, 0.0, 0.72, 0.015, 0.0],
};
const DEFAULT_TINT = "#0D9488";
type RGB = [number, number, number];

function parseTint(hex?: string): RGB {
  const value = (hex ?? DEFAULT_TINT).trim();
  const match = /^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.exec(value);
  if (!match) return parseTint(DEFAULT_TINT);
  let digits = match[1];
  if (digits.length === 3)
    digits = digits
      .split("")
      .map((c) => c + c)
      .join("");
  return [0, 2, 4].map(
    (i) => parseInt(digits.slice(i, i + 2), 16) / 255,
  ) as RGB;
}

const VERTEX = `#version 300 es
// One oversized triangle, no vertex buffer or diagonal seam.
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uResolution;
uniform vec2 uCssSize;
uniform vec2 uPointer;
uniform vec4 uLook;
uniform vec3 uMood;
uniform float uTime;
uniform float uFlight;
uniform float uParallax;

// Stable hash functions keep the sky and dither fixed to the screen.
float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yxz + 33.33);
  return fract((q.x + q.y) * q.z);
}
float valueNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x),
             mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, amplitude = 0.5;
  mat2 rotate = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; ++i) {
    sum += amplitude * valueNoise(p);
    p = rotate * p * 2.03 + vec2(13.1, 7.7);
    amplitude *= 0.5;
  }
  return sum;
}
// Sparse subpixel discs measured in CSS pixels, independent of DPR.
vec3 microStars(vec2 px, float spacing, float density, float twinkle) {
  vec2 q = px / spacing;
  vec2 cell = floor(q);
  float h = hash21(cell + 21.4);
  vec2 center = 0.12 + 0.76 * vec2(hash21(cell + 4.2), hash21(cell + 71.8));
  vec2 delta = (fract(q) - center) * spacing;
  float radius = mix(0.48, 0.82, hash21(cell + 43.2));
  float disc = 1.0 - smoothstep(radius * 0.28, radius + 0.55, length(delta));
  float threshold = 1.0 - density;
  float selected = smoothstep(threshold - 0.045, threshold + 0.045, h);
  float pulse = 1.0 - twinkle * (0.5 + 0.5 * sin(uTime * 2.0 + h * 39.0));
  vec3 tint = mix(vec3(0.58, 0.72, 1.0), vec3(1.0, 0.81, 0.64), hash21(cell + 9.1));
  return tint * disc * selected * pulse * mix(0.15, 0.4, h);
}
// Perspective flight: stars expand away from the vanishing point as depth falls.
// Fade at both ends of each depth cycle to hide recycling.
vec3 flightStars(vec2 p, float density) {
  vec3 light = vec3(0.0);
  vec2 radial = normalize(p + vec2(0.00001));
  vec2 tangent = vec2(-radial.y, radial.x);
  for (int i = 0; i < 6; ++i) {
    float layer = float(i);
    float phase = fract(uFlight * 2.1 + layer / 6.0);
    float depth = 1.0 - phase * 0.95;
    float fade = smoothstep(0.05, 0.22, depth) * (1.0 - smoothstep(0.78, 1.0, depth));
    vec2 q = p * (32.0 * depth) + vec2(layer * 37.1, layer * 19.7);
    vec2 cell = floor(q);
    float h = hash21(cell + layer * 11.3);
    vec2 center = 0.18 + 0.64 * vec2(hash21(cell + 5.4), hash21(cell + 39.8));
    vec2 delta = (fract(q) - center) * (uCssSize.y / (32.0 * depth));
    float along = dot(delta, radial);
    float across = dot(delta, tangent);
    float trail = mix(0.65, 3.2, phase * phase);
    float d = length(vec2(along / trail, across));
    float radius = mix(0.45, 0.95, hash21(cell + 83.1));
    float dotLight = 1.0 - smoothstep(radius * 0.2, radius + 0.65, d);
    float picked = smoothstep(1.0 - density * 0.55 - 0.03,
                              1.0 - density * 0.55 + 0.03, h);
    vec3 tint = mix(vec3(0.52, 0.68, 1.0), vec3(1.0, 0.82, 0.65), hash21(cell + 17.6));
    light += tint * dotLight * picked * fade * (0.16 + 0.19 * phase);
  }
  return light;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float aspect = uCssSize.x / max(uCssSize.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 drift = vec2(uTime * 0.55, -uTime * 0.35);
  vec2 parallax = uPointer * uParallax;
  vec2 cloudP = p + parallax * 0.025;

  // Warped fBm creates diffuse gas and a narrow, softly bending wisp.
float warp = fbm(cloudP * 2.1 + drift * 0.65 + 5.3
                 + vec2(0.28 * sin(uTime * 1.4), 0.24 * cos(uTime * 1.1)));
    
  float cloud = fbm(cloudP * 3.4 + vec2(warp * 2.0, warp * 1.4) + drift);
  float detail = fbm(cloudP * 7.5 - drift * 0.46 + 17.2);
  float ribbon = exp(-pow(abs(cloudP.y + 0.09 + 0.18 * sin(cloudP.x * 3.5)
                           + (warp - 0.48) * 0.24) / 0.29, 2.0));
  float gas = smoothstep(0.26, 0.78, cloud) * (0.32 + detail) * ribbon;
  float cool = smoothstep(0.30, 0.72, warp);
  vec3 gasColor = mix(vec3(0.118, 0.106, 0.294), vec3(0.051, 0.580, 0.533), cool);
  gasColor = mix(gasColor, uMood, 0.16);
  vec3 color = vec3(4.0, 7.0, 15.0) / 255.0;
  color += gasColor * gas * uLook.x * 0.72;

  // Soft shafts originate above the frame; only the hero preset enables them.
  vec2 rayP = cloudP - vec2(-0.30 * aspect, 0.72);
  float angle = atan(rayP.y, rayP.x + 0.00001);
  float beams = pow(0.5 + 0.5 * sin(angle * 32.0 + warp * 1.6 + uTime * 0.13), 8.0);
  float rays = beams * exp(-length(rayP) * 1.8) * uLook.z;
  color += vec3(0.20, 0.29, 0.46) * rays * 0.18;

  vec2 starPx = uv * uCssSize + parallax * 7.0;
  color += microStars(starPx, 30.0, uLook.y * 0.52, 0.07 * uLook.z + 0.015) * 0.78;
  color += microStars(starPx + 183.7, 49.0, uLook.y * 0.26, 0.04 * uLook.z + 0.01) * 0.48;
  // Flight stays behind foreground content; ambient uses a much slower clock.
  color += flightStars(p + parallax * 0.012, uLook.y);

  // Radial vignette protects foreground contrast, including in ambient mode.
  float edge = smoothstep(0.20, 0.76, length((uv - 0.5) * vec2(1.08, 1.0)));
  color *= 1.0 - edge * uLook.w;
  // Stable monochrome dither breaks up dark 8-bit gradients without flicker.
  float grain = (hash21(gl_FragCoord.xy) - 0.5) / 255.0;
  outColor = vec4(clamp(color + grain, 0.0, 1.0), 1.0);
}
`;

type Resources = {
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  uniforms: Record<
    | "resolution"
    | "cssSize"
    | "pointer"
    | "look"
    | "mood"
    | "time"
    | "flight"
    | "parallax",
    WebGLUniformLocation | null
  >;
};

function makeResources(gl: WebGL2RenderingContext): Resources | null {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("CosmicBackground shader:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  const program = gl.createProgram();
  if (program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!program) return null;
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("CosmicBackground program:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  const vao = gl.createVertexArray();
  if (!vao) {
    gl.deleteProgram(program);
    return null;
  }
  const loc = (name: string) => gl.getUniformLocation(program, name);
  return {
    program,
    vao,
    uniforms: {
      resolution: loc("uResolution"),
      cssSize: loc("uCssSize"),
      pointer: loc("uPointer"),
      look: loc("uLook"),
      mood: loc("uMood"),
      time: loc("uTime"),
      flight: loc("uFlight"),
      parallax: loc("uParallax"),
    },
  };
}

const shellStyle = {
  position: "fixed",
  inset: 0,
  zIndex: -10,
  pointerEvents: "none",
  overflow: "hidden",
  backgroundColor: "#04070F",
  // Static fallback remains visible when WebGL2 is unavailable or lost.
  backgroundImage:
    "radial-gradient(ellipse at 28% 48%, #092126 0%, transparent 55%), radial-gradient(ellipse at 72% 65%, #11112c 0%, transparent 58%)",
} as const;
const canvasStyle = {
  display: "block",
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
} as const;

export function CosmicBackground({ variant, moodTint }: CosmicBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef({
    settings: [...PRESETS[variant]] as Settings,
    mood: parseTint(moodTint),
  });
  const wake = useRef<() => void>(() => {});

  // Update targets without recreating WebGL on route or mood changes.
  useEffect(() => {
    target.current = {
      settings: [...PRESETS[variant]],
      mood: parseTint(moodTint),
    };
    wake.current();
  }, [variant, moodTint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
        preserveDrawingBuffer: false,
      });
    } catch {
      /* CSS fallback */
    }
    if (!gl) {
      canvas.style.visibility = "hidden";
      return;
    }
    const context = gl;
    let resources = makeResources(context);
    if (!resources) {
      canvas.style.visibility = "hidden";
      return;
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let settings = [...target.current.settings] as Settings;
    let mood = [...target.current.mood] as RGB;
    let pointerX = 0,
      pointerY = 0,
      pointerTargetX = 0,
      pointerTargetY = 0;
    let raf = 0,
      last = 0,
      drawn = 0,
      time = 0,
      cssWidth = 1,
      cssHeight = 1;
    let disposed = false,
      lost = false;
    let flightTime = 0,
      flightBoost = 0;
    let lastScrollY = window.scrollY,
      lastWheelAt = -Infinity;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssWidth = Math.max(1, rect.width);
      cssHeight = Math.max(1, rect.height);
      const maxSize = context.getParameter(
        context.MAX_RENDERBUFFER_SIZE,
      ) as number;
      // Bound both DPR and total pixels on large/high-density displays.
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt(4_000_000 / (cssWidth * cssHeight)),
        maxSize / cssWidth,
        maxSize / cssHeight,
      );
      const width = Math.max(1, Math.round(cssWidth * dpr));
      const height = Math.max(1, Math.round(cssHeight * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      context.viewport(0, 0, width, height);
      drawn = 0;
    };
    const render = (now: number) => {
      raf = 0;
      if (disposed || lost || !resources || document.hidden) return;
      // Cap expensive fragment work at 30 FPS; keep RAF for smooth transitions.
      if (!motion.matches && drawn && now - drawn < 1000 / 30 - 1) {
        raf = requestAnimationFrame(render);
        return;
      }
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 30;
      last = now;
      drawn = now;
      const blend = motion.matches ? 1 : 1 - Math.exp(-dt * 1.3);
      for (let i = 0; i < settings.length; i++)
        settings[i] += (target.current.settings[i] - settings[i]) * blend;
      for (let i = 0; i < 3; i++)
        mood[i] += (target.current.mood[i] - mood[i]) * blend;
      const pointerBlend = motion.matches ? 1 : 1 - Math.exp(-dt * 4);
      pointerX +=
        ((motion.matches ? 0 : pointerTargetX) - pointerX) * pointerBlend;
      pointerY +=
        ((motion.matches ? 0 : pointerTargetY) - pointerY) * pointerBlend;
      if (!motion.matches) {
        time += dt * settings[4];
        // Scroll adds a short impulse; the normal flight remains gentle.
        flightTime += dt * (settings[4] * 0.12 + flightBoost);
        flightBoost *= Math.exp(-dt * 3.4);
      }

      const u = resources.uniforms;
      context.useProgram(resources.program);
      context.bindVertexArray(resources.vao);
      context.uniform2f(u.resolution, canvas.width, canvas.height);
      context.uniform2f(u.cssSize, cssWidth, cssHeight);
      context.uniform2f(u.pointer, pointerX, pointerY);
      context.uniform4f(
        u.look,
        settings[0],
        settings[1],
        settings[2],
        settings[3],
      );
      context.uniform3f(u.mood, mood[0], mood[1], mood[2]);
      context.uniform1f(u.time, time);
      context.uniform1f(u.flight, flightTime);
      context.uniform1f(u.parallax, motion.matches ? 0 : settings[5]);
      context.drawArrays(context.TRIANGLES, 0, 3);
      if (!motion.matches) raf = requestAnimationFrame(render);
    };
    const schedule = () => {
      if (!raf && !disposed && !lost && resources && !document.hidden)
        raf = requestAnimationFrame(render);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      drawn = 0;
    };
    const sync = () => {
      stop();
      lastScrollY = window.scrollY;
      flightBoost = 0;
      schedule();
    };
    const onResize = () => {
      if (!lost) {
        resize();
        schedule();
      }
    };
    const addFlightImpulse = (distance: number) => {
      if (motion.matches || document.hidden) return;
      flightBoost = Math.min(0.38, flightBoost + Math.abs(distance) * 0.00035);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      lastWheelAt = performance.now();
      addFlightImpulse(e.deltaY * unit);
    };
    const onScroll = () => {
      const y = window.scrollY;
      // Keyboard/touch scrolling also accelerates flight. Avoid counting wheel twice.
      if (performance.now() - lastWheelAt > 150)
        addFlightImpulse(y - lastScrollY);
      lastScrollY = y;
    };
    const onMove = (e: PointerEvent) => {
      if (
        motion.matches ||
        target.current.settings[5] === 0 ||
        e.pointerType === "touch"
      )
        return;
      pointerTargetX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerTargetY = (0.5 - e.clientY / Math.max(window.innerHeight, 1)) * 2;
    };
    const onLeave = () => {
      pointerTargetX = pointerTargetY = 0;
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      stop();
      resources = null; // Objects are invalidated by context loss.
      canvas.style.visibility = "hidden";
    };
    const onRestored = () => {
      resources = makeResources(context);
      lost = !resources;
      canvas.style.visibility = resources ? "visible" : "hidden";
      if (resources) {
        resize();
        schedule();
      }
    };

    wake.current = sync;
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(onResize)
        : null;
    observer?.observe(canvas);
    window.addEventListener("resize", onResize);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    resize();
    schedule();

    return () => {
      disposed = true;
      stop();
      wake.current = () => {};
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (resources && !context.isContextLost()) {
        context.deleteVertexArray(resources.vao);
        context.deleteProgram(resources.program);
      }
      canvas.style.visibility = "";
    };
  }, []);

  return (
    <div aria-hidden="true" style={shellStyle}>
      <canvas ref={canvasRef} style={canvasStyle} />
    </div>
  );
}

export default CosmicBackground;
