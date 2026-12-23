import { loadMapData } from "./data";
import { Camera } from "./map/camera";
import { attachControls } from "./map/controls";
import { createMinimap } from "./map/minimap";
import { createPainter } from "./map/render";
import { buildScene } from "./map/scene";
import "./style.css";

async function start() {
  const canvas = document.getElementById("map") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const { counties, water, hexes } = await loadMapData();
  const scene = buildScene(counties, water, hexes);

  let frame = 0;
  let last = 0;
  let changed = -Infinity; // when the view last changed
  let settle = 0;
  const requestDraw = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const paint = createPainter(ctx, scene);
  const camera = new Camera(scene.bounds, () => {
    changed = performance.now();
    requestDraw();
  });
  const minimap = createMinimap(document.getElementById("minimap") as HTMLCanvasElement, scene, camera);

  // Draw only when something changes; keep drawing while the camera is gliding.
  function draw(time: number) {
    frame = 0;
    const moving = camera.step(Math.min(50, last ? time - last : 16));
    last = moving ? time : 0;
    const dpr = window.devicePixelRatio || 1;
    const busy = moving || performance.now() - changed < 140;
    paint(camera.view, camera.width, camera.height, dpr, camera.zoom, busy);
    clearTimeout(settle);
    if (busy && !moving) settle = window.setTimeout(requestDraw, 150);
    minimap.draw();
    if (moving) requestDraw();
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    minimap.resize();
    camera.resize(canvas.clientWidth, canvas.clientHeight);
    requestDraw();
  }

  attachControls(canvas, camera);
  window.addEventListener("resize", resize);
  resize();
  document.getElementById("status")!.hidden = true;
}

start().catch((error: unknown) => {
  console.error(error);
  document.getElementById("status")!.textContent = "The map could not be loaded. Please reload the page.";
});
