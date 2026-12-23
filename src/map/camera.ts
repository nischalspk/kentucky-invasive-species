/** Where the view is looking, with smooth motion toward a target. */
import type { Bounds } from "./scene";

export interface View {
  /** World coordinates at the centre of the screen. */
  x: number;
  y: number;
  /** Screen pixels per world metre. */
  k: number;
}

const MAX_ZOOM = 16; // relative to the whole-state view
const MIN_ZOOM = 0.8;

export class Camera {
  view: View = { x: 0, y: 0, k: 1 };
  private target: View = { x: 0, y: 0, k: 1 };
  private fitK = 1;
  width = 1;
  height = 1;

  constructor(private bounds: Bounds, private onChange: () => void) {}

  get zoom() {
    return this.view.k / this.fitK;
  }

  resize(width: number, height: number) {
    const first = this.width === 1 && this.height === 1;
    const zoom = this.zoom;
    this.width = width;
    this.height = height;
    const [x0, y0, x1, y1] = this.bounds;
    // Leave room for the cards around the edges.
    const across = width <= 800 ? 0.98 : 0.94; // phones need every pixel
    this.fitK = Math.min((width * across) / (x1 - x0), (height * 0.68) / (y1 - y0));
    if (first) this.reset(false);
    else {
      this.view.k = this.target.k = this.fitK * zoom;
      this.onChange();
    }
  }

  reset(animate = true) {
    const [x0, y0, x1, y1] = this.bounds;
    // Sit a little above centre, so the western tip clears the minimap.
    const lift = (this.height * 0.025) / this.fitK;
    this.moveTo({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 + lift, k: this.fitK }, animate);
  }

  /** Move the centre by a number of screen pixels. */
  pan(dx: number, dy: number, animate = false) {
    const from = animate ? this.target : this.view;
    this.moveTo({ x: from.x + dx / from.k, y: from.y + dy / from.k, k: from.k }, animate);
  }

  centerOn(x: number, y: number, animate = false) {
    this.moveTo({ x, y, k: this.target.k }, animate);
  }

  /**
   * Glide to a world point at a zoom relative to the whole-state view. `left` and
   * `up` move it off centre by screen pixels, to clear a side panel or bottom sheet.
   */
  focus(x: number, y: number, zoom: number, { left = 0, up = 0, animate = true } = {}) {
    const k = this.clampK(this.fitK * zoom);
    this.moveTo({ x, y, k }, animate, left / k, up / k);
  }

  /** The zoom at which a box of this many world metres comfortably fits. */
  zoomToFit(width: number, height: number, screenWidth = this.width, screenHeight = this.height) {
    return Math.min((screenWidth * 0.5) / width, (screenHeight * 0.5) / height) / this.fitK;
  }

  /** The view being glided to, with zoom relative to the whole state. */
  get destination() {
    return { x: this.target.x, y: this.target.y, zoom: this.target.k / this.fitK };
  }

  /** Zoom by a factor, keeping the world point under (sx, sy) where it is. */
  zoomAt(factor: number, sx = this.width / 2, sy = this.height / 2, animate = true) {
    const from = animate ? this.target : this.view;
    const k = this.clampK(from.k * factor);
    const ox = sx - this.width / 2;
    const oy = sy - this.height / 2;
    this.moveTo({ x: from.x + ox / from.k - ox / k, y: from.y + oy / from.k - oy / k, k }, animate);
  }

  /** Advance the animation. Returns true while still moving. */
  step(dt: number): boolean {
    const v = this.view;
    const t = this.target;
    const done =
      Math.abs(t.x - v.x) * v.k < 0.4 && Math.abs(t.y - v.y) * v.k < 0.4 && Math.abs(t.k / v.k - 1) < 0.001;
    if (done) {
      this.view = { ...t };
      return false;
    }
    const a = 1 - Math.exp(-dt / 70);
    // Ease the zoom in log space, moving the centre so the zoom anchor stays still.
    const k = v.k * Math.pow(t.k / v.k, a);
    const b = Math.abs(t.k - v.k) > 1e-9 ? (1 / v.k - 1 / k) / (1 / v.k - 1 / t.k) : a;
    this.view = { x: v.x + (t.x - v.x) * b, y: v.y + (t.y - v.y) * b, k };
    return true;
  }

  private clampK(k: number) {
    return Math.min(this.fitK * MAX_ZOOM, Math.max(this.fitK * MIN_ZOOM, k));
  }

  /** The centre stays over the state; the offset is applied after that limit. */
  private moveTo(next: View, animate: boolean, dx = 0, dy = 0) {
    const [x0, y0, x1, y1] = this.bounds;
    this.target = {
      x: Math.min(x1, Math.max(x0, next.x)) + dx,
      y: Math.min(y1, Math.max(y0, next.y)) + dy,
      k: this.clampK(next.k),
    };
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches) this.view = { ...this.target };
    this.onChange();
  }
}
