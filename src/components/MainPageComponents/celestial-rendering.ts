// Canvas-only decoration. These helpers never change scene coordinates or input state.
export type ScreenPoint = { x: number; y: number };
type StarPosition = { x: number; y: number; z: number };
type Edge = readonly [number, number];

const palette: Record<string, string> = {
  "#b8d8ff": "#2DD4BF",
  "#fff0d2": "#FBBF24",
  "#d4e5ff": "#818CF8",
  "#ffd29a": "#FB7185",
  "#e8d5ff": "#A5A0FF",
  "#ffc77d": "#FBBF24",
};
const tintFor = (color: string) => palette[color] ?? color;

// Prepaint halos and diffraction rays so the frame loop only draws images.
export function createCelestialSprites(colors: string[]) {
  const sprites = new Map<string, HTMLCanvasElement>();
  for (const color of [...colors, "#ffc77d"]) {
    for (const bright of [false, true]) {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = 160;
      const ctx = sprite.getContext("2d")!;
      const tint = tintFor(color);
      const halo = ctx.createRadialGradient(80, 80, 0, 80, 80, 76);
      halo.addColorStop(0, "#ffffff");
      halo.addColorStop(0.035, "#fff9eb");
      halo.addColorStop(0.09, tint + "df");
      halo.addColorStop(0.19, tint + "70");
      halo.addColorStop(0.42, tint + "25");
      halo.addColorStop(1, tint + "00");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, 160, 160);
      if (bright) {
        ctx.save();
        ctx.translate(80, 80);
        for (let axis = 0; axis < 2; axis++) {
          const length = axis ? 47 : 61;
          const ray = ctx.createLinearGradient(-length, 0, length, 0);
          ray.addColorStop(0, tint + "00");
          ray.addColorStop(0.42, tint + "75");
          ray.addColorStop(0.5, "#ffffffee");
          ray.addColorStop(0.58, tint + "75");
          ray.addColorStop(1, tint + "00");
          ctx.fillStyle = ray;
          ctx.beginPath();
          ctx.moveTo(-length, 0);
          ctx.quadraticCurveTo(0, -0.8, length, 0);
          ctx.quadraticCurveTo(0, 0.8, -length, 0);
          ctx.fill();
          ctx.rotate(Math.PI / 2);
        }
        ctx.restore();
      }
      sprites.set(color + (bright ? ":bright" : ":soft"), sprite);
    }
  }
  return sprites;
}

export function drawCelestialStar(
  ctx: CanvasRenderingContext2D,
  sprites: Map<string, HTMLCanvasElement>,
  color: string,
  p: ScreenPoint,
  size: number,
  bright: boolean,
  opacity: number,
) {
  const sprite = sprites.get(color + (bright ? ":bright" : ":soft"));
  if (!sprite) return;
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
  ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size);
  ctx.globalAlpha = 1;
}

// Decorative proximity only. The source scene has no topic/tag relationships.
export function makeFilaments(stars: StarPosition[]): Edge[] {
  const edges: Edge[] = [];
  const seen = new Set<string>();
  stars.forEach((a, i) => {
    const neighbors = stars
      .map((b, j) => ({
        j,
        distance: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2,
      }))
      .filter((b) => b.j !== i)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 2);
    for (const { j } of neighbors) {
      const pair: Edge = i < j ? [i, j] : [j, i];
      const key = pair.join(":");
      if (!seen.has(key)) {
        seen.add(key);
        edges.push(pair);
      }
    }
  });
  return edges;
}

export function drawFilaments(
  ctx: CanvasRenderingContext2D,
  points: ScreenPoint[],
  edges: Edge[],
  hover: Float32Array,
) {
  ctx.save();
  for (const [a, b] of edges) {
    const p = points[a],
      q = points[b];
    const glow = Math.max(hover[a], hover[b]);
    ctx.strokeStyle = `rgba(154,192,255,${0.1 + glow * 0.43})`;
    ctx.lineWidth = 0.55 + glow * 0.8;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawOrbitalTrail(
  ctx: CanvasRenderingContext2D,
  points: ScreenPoint[],
  index: number,
) {
  const xs = points.map((p) => p.x);
  const left = Math.min(...xs),
    right = Math.max(...xs);
  if (right - left < 0.01) return;
  ctx.save();
  const fade = ctx.createLinearGradient(left, 0, right, 0);
  fade.addColorStop(0, "rgba(150,178,239,0)");
  fade.addColorStop(0.23, "rgba(150,178,239,.10)");
  fade.addColorStop(0.65, "rgba(150,178,239,.14)");
  fade.addColorStop(1, "rgba(150,178,239,0)");
  ctx.strokeStyle = fade;
  ctx.lineWidth = 0.65;
  ctx.setLineDash([2, 5 + index * 0.4]);
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

export function drawCoreDust(
  ctx: CanvasRenderingContext2D,
  center: ScreenPoint,
  size: number,
  time: number,
  reduced: boolean,
) {
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const angle =
      i * 2.399963 + (reduced ? 0 : time * 0.00014) * (1 + (i % 4) * 0.12);
    const radius = size * (0.1 + ((i * 17) % 29) / 100);
    ctx.fillStyle = `rgba(255,209,140,${0.18 + (i % 5) * 0.06})`;
    ctx.beginPath();
    ctx.arc(
      center.x + Math.cos(angle) * radius,
      center.y + Math.sin(angle) * radius * 0.48,
      0.65 + (i % 3) * 0.2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

export function drawBirthRipple(
  ctx: CanvasRenderingContext2D,
  p: ScreenPoint,
  color: string,
  progress: number,
) {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  ctx.strokeStyle = tintFor(color);
  ctx.globalAlpha = (1 - progress) * 0.45;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3 + progress * 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
