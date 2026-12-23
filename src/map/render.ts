import type { View } from "./camera";
import type { Scene } from "./scene";

const SEA = "#0b1220";
const WATER = "#3f7fb8";
const SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';

export function paintTerrain(ctx: CanvasRenderingContext2D, scene: Scene) {
  for (const { color, path } of scene.terrain) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }
}

/** Everything except the names. Too slow to repeat every frame, so see createPainter. */
function paintBase(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  view: View,
  width: number,
  height: number,
  dpr: number,
  zoom: number,
) {
  const { x, y, k } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = SEA;
  ctx.fillRect(0, 0, width, height);

  ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (width / 2 - x * k), dpr * (height / 2 - y * k));
  ctx.lineJoin = ctx.lineCap = "round";
  /** A line width in screen pixels, expressed in world units. */
  const px = (n: number) => n / k;

  // Soft shadow and halo around the state, so it lifts off the background.
  ctx.strokeStyle = "rgba(63, 127, 184, 0.16)";
  ctx.lineWidth = px(18);
  ctx.stroke(scene.stateOutline);
  ctx.lineWidth = px(9);
  ctx.stroke(scene.stateOutline);

  paintTerrain(ctx, scene);

  // Hex edges appear as the tiles get big enough to read.
  const hexAlpha = Math.min(0.26, Math.max(0, (zoom - 1.1) * 0.16));
  if (hexAlpha > 0) {
    ctx.strokeStyle = `rgba(10, 18, 30, ${hexAlpha})`;
    ctx.lineWidth = px(1);
    ctx.stroke(scene.hexEdges);
  }

  ctx.strokeStyle = "rgba(245, 232, 196, 0.5)";
  ctx.lineWidth = px(Math.min(1.6, 0.6 + zoom * 0.12));
  ctx.stroke(scene.countyBorders);

  ctx.fillStyle = WATER;
  ctx.fill(scene.lakes);
  ctx.strokeStyle = WATER;
  for (const river of scene.rivers) {
    ctx.lineWidth = Math.max(river.width, px(river.width / 450));
    ctx.stroke(river.path);
  }

  ctx.strokeStyle = "#d4b466";
  ctx.lineWidth = px(1.6);
  ctx.stroke(scene.stateOutline);
}

/**
 * Draws the map smoothly. While the view moves, a frame only stretches two
 * pictures (the last sharp frame over a whole-state overview); the sharp version
 * is painted again once the view comes to rest.
 */
export function createPainter(ctx: CanvasRenderingContext2D, scene: Scene) {
  const [x0, y0, x1, y1] = scene.bounds;
  const pad = 20000;
  const overview = document.createElement("canvas");
  const k = 2400 / (x1 - x0 + pad * 2);
  overview.width = 2400;
  overview.height = Math.round((y1 - y0 + pad * 2) * k);
  const overviewView = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k };
  paintBase(overview.getContext("2d")!, scene, overviewView, overview.width, overview.height, 1, 1.6);

  const sharp = document.createElement("canvas");
  const sharpCtx = sharp.getContext("2d", { alpha: false })!;
  let sharpView: View | null = null;

  return function paint(view: View, width: number, height: number, dpr: number, zoom: number, moving: boolean) {
    const resized = sharp.width !== ctx.canvas.width || sharp.height !== ctx.canvas.height;
    if (!moving || resized || !sharpView) {
      sharp.width = ctx.canvas.width;
      sharp.height = ctx.canvas.height;
      paintBase(sharpCtx, scene, view, width, height, dpr, zoom);
      sharpView = { ...view };
    }
    /** Place a picture painted for another view where it belongs in this one. */
    const place = (image: HTMLCanvasElement, from: View, w: number, h: number) => {
      const scale = view.k / from.k;
      ctx.drawImage(
        image,
        width / 2 + (from.x - view.x) * view.k - (w * scale) / 2,
        height / 2 + (from.y - view.y) * view.k - (h * scale) / 2,
        w * scale,
        h * scale,
      );
    };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = SEA;
    ctx.fillRect(0, 0, width, height);
    if (moving) place(overview, overviewView, overview.width, overview.height);
    place(sharp, sharpView, width, height);
    paintLabels(ctx, scene, view, width, height);
  };
}

function paintLabels(ctx: CanvasRenderingContext2D, scene: Scene, { x, y, k }: View, width: number, height: number) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const size = Math.min(19, Math.max(10, 4200 * k + 5));
  ctx.font = `small-caps 600 ${size}px ${SERIF}`;
  ctx.letterSpacing = "0.04em";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(11, 18, 32, 0.72)";
  ctx.fillStyle = "#f4ecd8";
  // Largest counties first; a name that would collide waits until you zoom in.
  const placed: [number, number, number][] = [];
  for (const label of scene.labels) {
    const sx = (label.x - x) * k + width / 2;
    const sy = (label.y - y) * k + height / 2;
    if (sx < -80 || sx > width + 80 || sy < -20 || sy > height + 20) continue;
    const textWidth = ctx.measureText(label.name).width;
    if (textWidth > label.width * k * 1.05) continue;
    if (placed.some(([px, py, pw]) => Math.abs(px - sx) < (pw + textWidth) / 2 + 3 && Math.abs(py - sy) < size)) continue;
    placed.push([sx, sy, textWidth]);
    ctx.strokeText(label.name, sx, sy);
    ctx.fillText(label.name, sx, sy);
  }
  ctx.letterSpacing = "0px";
}
