/** Drag, pinch, wheel, double-click and keyboard input. */
import type { Camera } from "./camera";

export function attachControls(
  canvas: HTMLCanvasElement,
  camera: Camera,
  onClick: (x: number, y: number, fromKeyboard?: boolean) => void,
) {
  let press: { x: number; y: number } | null = null; // a click, unless it moves
  const pointers = new Map<number, { x: number; y: number }>();

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    press = pointers.size ? null : { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.classList.add("dragging");
  });

  canvas.addEventListener("pointermove", (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const next = { x: event.clientX, y: event.clientY };
    if (press && Math.hypot(next.x - press.x, next.y - press.y) > 5) press = null;
    const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
    pointers.set(event.pointerId, next);
    if (!other) {
      camera.pan(previous.x - next.x, previous.y - next.y);
      return;
    }
    // Two fingers: zoom by the change in spread, pan by the movement of the midpoint.
    const spread = Math.hypot(next.x - other.x, next.y - other.y);
    const before = Math.hypot(previous.x - other.x, previous.y - other.y);
    if (before > 0) camera.zoomAt(spread / before, (next.x + other.x) / 2, (next.y + other.y) / 2, false);
    camera.pan((previous.x - next.x) / 2, (previous.y - next.y) / 2);
  });

  const release = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (!pointers.size) canvas.classList.remove("dragging");
  };
  canvas.addEventListener("pointerup", (event) => {
    release(event);
    if (press) onClick(event.clientX, event.clientY);
    press = null;
  });
  canvas.addEventListener("pointercancel", release);

  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 33 : 1;
      camera.zoomAt(Math.exp(-event.deltaY * lines * 0.0018), event.clientX, event.clientY);
    },
    { passive: false },
  );

  canvas.addEventListener("dblclick", (event) => {
    camera.zoomAt(event.shiftKey ? 0.5 : 2, event.clientX, event.clientY);
  });

  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof HTMLInputElement) return;
    if (document.querySelector("dialog[open]")) return;
    const step = 120;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => camera.pan(-step, 0, true),
      ArrowRight: () => camera.pan(step, 0, true),
      ArrowUp: () => camera.pan(0, -step, true),
      ArrowDown: () => camera.pan(0, step, true),
      "+": () => camera.zoomAt(1.5),
      "=": () => camera.zoomAt(1.5),
      "-": () => camera.zoomAt(1 / 1.5),
      "0": () => camera.reset(),
    };
    // Arrows scroll panels and move between tabs; they pan only from the map itself.
    const onMap = event.target === canvas || event.target === document.body;
    if (event.key.startsWith("Arrow") && !onMap) return;
    if (event.key === "Enter" && event.target === canvas) {
      // Select the county under the crosshair.
      event.preventDefault();
      onClick(camera.width / 2, camera.height / 2, true);
      return;
    }
    const action = actions[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  });

  document.getElementById("zoom-in")!.addEventListener("click", () => camera.zoomAt(1.6));
  document.getElementById("zoom-out")!.addEventListener("click", () => camera.zoomAt(1 / 1.6));
  document.getElementById("zoom-reset")!.addEventListener("click", () => camera.reset());
}
