import { loadMapData } from "./data";
import { buildLenses, type Lens } from "./lenses/lenses";
import { createBanners } from "./map/banners";
import { Camera } from "./map/camera";
import { attachControls } from "./map/controls";
import { createMinimap } from "./map/minimap";
import { buildLayer, createPainter, highlightLayer } from "./map/render";
import { buildScene } from "./map/scene";
import { countyStats, number, type CountyStats } from "./stats";
import "./style.css";
import { el } from "./ui/dom";
import { createGuide } from "./ui/guide";
import { createLegend } from "./ui/legend";
import { createPanel } from "./ui/panel";
import { createSearch } from "./ui/search";
import { createToolbar } from "./ui/toolbar";
import { readAddress, writeAddress } from "./url";

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

async function start() {
  const canvas = byId<HTMLCanvasElement>("map");
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const data = await loadMapData();
  const { counties, water, hexes, counts, sources, places } = data;
  const scene = buildScene(counties, water, hexes);
  const lenses = buildLenses(hexes, counts, sources);
  const stats = countyStats(data);
  let lens = lenses[0];
  let layer = buildLayer(scene, lens);
  let selected: CountyStats | null = null;
  let viewIsDefault = true;

  let frame = 0;
  let last = 0;
  let changed = -Infinity; // when the view last changed
  let settle = 0;
  let addressTimer = 0;
  const requestDraw = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const saveAddress = () => {
    clearTimeout(addressTimer);
    addressTimer = window.setTimeout(() => {
      const { x, y, zoom } = camera.destination;
      writeAddress({ lens: lens.id, county: selected?.fips, view: viewIsDefault ? undefined : [x, y, zoom] });
    }, 250);
  };
  const painter = createPainter(ctx, scene, layer);
  const banners = createBanners(places, stats);
  const camera = new Camera(scene.bounds, () => {
    changed = performance.now();
    viewIsDefault = false;
    saveAddress();
    requestDraw();
  });
  const minimap = createMinimap(byId<HTMLCanvasElement>("minimap"), scene, camera, layer);

  /** The selected county's outline, then the banners; returns what names must avoid. */
  function overlay() {
    const { x, y, k } = camera.view;
    const dpr = window.devicePixelRatio || 1;
    if (selected) {
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (camera.width / 2 - x * k), dpr * (camera.height / 2 - y * k));
      const { path } = scene.shapes[selected.index];
      ctx.lineJoin = "round";
      ctx.fillStyle = "rgba(255, 236, 170, 0.13)";
      ctx.fill(path);
      ctx.strokeStyle = "rgba(11, 18, 32, 0.9)";
      ctx.lineWidth = 6 / k;
      ctx.stroke(path);
      ctx.strokeStyle = "#ffe29a";
      ctx.lineWidth = 3 / k;
      ctx.stroke(path);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return banners.draw(ctx, camera.view, camera.width, camera.height, camera.zoom);
  }

  // Draw only when something changes; keep drawing while the camera is gliding.
  function draw(time: number) {
    frame = 0;
    const moving = camera.step(Math.min(50, last ? time - last : 16));
    last = moving ? time : 0;
    const dpr = window.devicePixelRatio || 1;
    const busy = moving || performance.now() - changed < 140;
    painter.paint(camera.view, camera.width, camera.height, dpr, camera.zoom, busy, overlay);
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
    const wasDefault = viewIsDefault;
    camera.resize(canvas.clientWidth, canvas.clientHeight);
    viewIsDefault = wasDefault;
    requestDraw();
  }

  const showLegend = createLegend(byId("legend"), (range) => {
    painter.setLayer(highlightLayer(scene, lens, layer, range));
    requestDraw();
  });
  const markLens = createToolbar(byId("lenses"), lenses, choose);
  function choose(next: Lens) {
    lens = next;
    layer = buildLayer(scene, lens);
    painter.setLayer(layer);
    minimap.setLayer(layer);
    markLens(lens);
    showLegend(lens);
    legendToggle.textContent = `Legend: ${lens.name}`;
    saveAddress();
    requestDraw();
  }

  const narrow = matchMedia("(max-width: 800px)"); // county panel is a bottom sheet
  const legendToggle = byId<HTMLButtonElement>("legend-toggle");
  const showLegendCard = (open: boolean) => {
    legendToggle.setAttribute("aria-expanded", String(open));
    legendToggle.parentElement!.classList.toggle("open", open);
  };
  legendToggle.addEventListener("click", () => showLegendCard(legendToggle.getAttribute("aria-expanded") !== "true"));

  const panel = createPanel(byId("panel"), data, stats, {
    close: () => select(null),
    lens: (key) => choose(lenses.find((l) => l.id === key)!),
  });
  function select(county: CountyStats | null, takeFocus = false) {
    const hadFocus = byId("panel").contains(document.activeElement);
    selected = county;
    if (county) {
      panel.show(county);
      showLegendCard(false);
    } else panel.hide();
    // Keyboard users land in the panel, and return to the map when it closes.
    if (county && takeFocus) byId("panel").querySelector<HTMLElement>(".close")!.focus({ preventScroll: true });
    else if (!county && hadFocus) canvas.focus({ preventScroll: true });
    document.body.classList.toggle("panel-open", !!county);
    markLens(lens); // the row just changed width, so bring the chosen lens back into sight
    saveAddress();
    requestDraw();
  }

  /** Select a county and glide to it (or to a point inside it, for a city). */
  function visit(county: CountyStats, point?: { x: number; y: number }, takeFocus = true) {
    select(county, takeFocus);
    const [x0, y0, x1, y1] = scene.shapes[county.index].bounds;
    const sheet = narrow.matches ? byId("panel").offsetHeight : 0;
    const side = narrow.matches ? 0 : byId("panel").offsetWidth;
    const bar = narrow.matches ? 64 : 0;
    const fit = camera.zoomToFit(x1 - x0, y1 - y0, camera.width - side, camera.height - sheet - bar);
    camera.focus(point?.x ?? (x0 + x1) / 2, point?.y ?? (y0 + y1) / 2, point ? Math.max(4, fit) : fit, {
      left: side / 2,
      up: sheet ? (sheet - bar) / 2 : 0,
    });
  }

  function countyAt(sx: number, sy: number): CountyStats | null {
    const banner = banners.hit(sx, sy);
    if (banner !== undefined) return stats[banner];
    const { x, y, k } = camera.view;
    const wx = (sx - camera.width / 2) / k + x;
    const wy = (sy - camera.height / 2) / k + y;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const index = scene.shapes.findIndex(({ path }) => ctx.isPointInPath(path, wx, wy, "evenodd"));
    ctx.restore();
    return index < 0 ? null : stats[index];
  }

  attachControls(canvas, camera, (sx, sy, fromKeyboard) => {
    const county = countyAt(sx, sy);
    // On a phone the sheet would cover the county, so move it into view.
    if (county && narrow.matches) visit(county, undefined, fromKeyboard);
    else select(county, fromKeyboard);
  });

  createSearch(byId<HTMLInputElement>("search"), byId("results"), [
    ...stats.map((county) => ({ label: `${county.name} County`, detail: "county", choose: () => visit(county) })),
    ...banners.cities.map((city) => ({
      label: city.name,
      detail: `city · ${stats[city.county].name} County`,
      choose: () => visit(stats[city.county], city),
    })),
  ]);

  const openGuide = createGuide(byId<HTMLDialogElement>("guide"), data, stats);
  byId("guide-button").addEventListener("click", openGuide);

  let toastTimer = 0;
  function toast(message: string) {
    const box = byId("toast");
    box.textContent = message;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (box.hidden = true), 4000);
  }
  byId("share").addEventListener("click", async () => {
    const { x, y, zoom } = camera.destination;
    writeAddress({ lens: lens.id, county: selected?.fips, view: viewIsDefault ? undefined : [x, y, zoom] });
    try {
      // Phones get their share sheet; elsewhere the link is copied.
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: document.title, url: location.href });
      } else {
        await navigator.clipboard.writeText(location.href);
        toast("Link copied. It reopens this lens, county and view.");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast("Copy the link from the address bar to share this view.");
    }
  });

  window.addEventListener("keydown", (event) => {
    // An open field guide handles Escape itself.
    if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) select(null);
  });

  const total = counts.species.reduce((sum, s) => sum + s.records, 0);
  const figures: [string, number][] = [
    ["records", total],
    ["species", counts.species.length],
    ["counties with records", stats.filter((c) => c.records > 0).length],
  ];
  byId("totals").replaceChildren(
    ...figures.map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", {}, number(value)))),
  );

  function restore() {
    const address = readAddress();
    choose(lenses.find((l) => l.id === address.lens) ?? lenses[0]);
    select(stats.find((c) => c.fips === address.county) ?? null);
    if (address.view) camera.focus(...address.view, { animate: false });
    else {
      camera.reset(false);
      viewIsDefault = true;
    }
  }

  window.addEventListener("resize", resize);
  window.addEventListener("hashchange", restore);
  resize();
  restore();
  byId("status").hidden = true;
}

start().catch((error: unknown) => {
  console.error(error);
  byId("status").textContent = "The map could not be loaded. Please reload the page.";
});
