import type { Camera } from "./camera";
import { paintHexes, type Layer } from "./render";
import type { Scene } from "./scene";

export function createMinimap(canvas: HTMLCanvasElement, scene: Scene, camera: Camera, initial: Layer) {
  let layer = initial;
  const [x0, y0, x1, y1] = scene.bounds;
  const pad = 6000;
  const worldWidth = x1 - x0 + pad * 2;
  const worldHeight = y1 - y0 + pad * 2;
  const ctx = canvas.getContext("2d")!;
  const base = document.createElement("canvas");
  let k = 1; // backing-store pixels per metre

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = canvas.clientWidth;
    canvas.style.height = `${(cssWidth * worldHeight) / worldWidth}px`;
    canvas.width = base.width = Math.round(cssWidth * dpr);
    canvas.height = base.height = Math.round((cssWidth * dpr * worldHeight) / worldWidth);
    k = canvas.width / worldWidth;
    const b = base.getContext("2d")!;
    b.setTransform(k, 0, 0, k, (pad - x0) * k, (pad - y0) * k);
    paintHexes(b, layer.fills);
    b.strokeStyle = "#3f7fb8";
    b.lineWidth = 1.2 / k;
    b.stroke(scene.rivers[0].path);
    b.stroke(scene.rivers[1].path);
    b.fillStyle = "#3f7fb8";
    b.fill(scene.lakes);
  }

  function draw() {
    if (!base.width) return; // hidden on narrow screens
    const { x, y, k: viewK } = camera.view;
    const w = (camera.width / viewK) * k;
    const h = (camera.height / viewK) * k;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0);
    ctx.strokeStyle = "#ffe9a8";
    ctx.lineWidth = 2;
    // Keep the view rectangle inside the minimap when zoomed far out.
    const left = Math.max(1, (x - x0 + pad) * k - w / 2);
    const top = Math.max(1, (y - y0 + pad) * k - h / 2);
    const right = Math.min(canvas.width - 1, (x - x0 + pad) * k + w / 2);
    const bottom = Math.min(canvas.height - 1, (y - y0 + pad) * k + h / 2);
    ctx.strokeRect(left, top, right - left, bottom - top);
  }

  function jump(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    camera.centerOn(
      x0 - pad + ((event.clientX - rect.left) / rect.width) * worldWidth,
      y0 - pad + ((event.clientY - rect.top) / rect.height) * worldHeight,
      event.type === "pointerdown",
    );
  }
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    jump(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (canvas.hasPointerCapture(event.pointerId)) jump(event);
  });

  function setLayer(next: Layer) {
    layer = next;
    resize();
  }

  return { resize, draw, setLayer };
}
