/** The legend card: colour scale and histogram in one. Each column can be hovered or pinned. */
import { NO_RECORD, type Lens } from "../lenses/lenses";

/** A bin index, -1 for "no record", or null for no filter. */
export type Range = number | null;

const hexCount = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "hex" : "hexes"}`;

export function createLegend(card: HTMLElement, highlight: (range: Range) => void) {
  return function show(lens: Lens) {
    let pinned: Range = null;
    card.innerHTML = `
      <h2></h2>
      <p class="explain"></p>
      <div class="bins"></div>
      <button type="button" class="none" hidden><i></i><span></span></button>
      <p class="readout" aria-live="polite"></p>
      <p class="source">Source: <a target="_blank" rel="noopener"></a></p>`;
    const find = <T extends HTMLElement = HTMLElement>(selector: string) => card.querySelector<T>(selector)!;
    find("h2").textContent = lens.title;
    find(".explain").textContent = lens.explain;
    const link = find<HTMLAnchorElement>(".source a");
    link.textContent = lens.source.text;
    link.href = lens.source.url;

    const readout = find(".readout");
    const hint = "Hover or tap a range to find those hexes.";
    const describe = (range: Range) => {
      if (range === null) return hint;
      if (range === -1) return `No record: ${hexCount(lens.none!)}`;
      return `${lens.bins[range].label} ${lens.unit}: ${hexCount(lens.bins[range].hexes)}`;
    };
    const targets: [HTMLButtonElement, number][] = [];
    const apply = (range: Range) => {
      readout.textContent = describe(range);
      highlight(range);
    };
    const wire = (button: HTMLButtonElement, range: number) => {
      targets.push([button, range]);
      button.setAttribute("aria-label", describe(range));
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && apply(range));
      button.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && apply(pinned));
      button.addEventListener("focus", () => apply(range));
      button.addEventListener("blur", () => apply(pinned));
      button.addEventListener("click", () => {
        pinned = pinned === range ? null : range;
        for (const [other, r] of targets) other.setAttribute("aria-pressed", String(r === pinned));
        apply(pinned);
      });
    };

    const tallest = Math.max(1, ...lens.bins.map((b) => b.hexes));
    lens.bins.forEach((bin, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = `<span class="plot"><i class="bar"></i></span><i class="swatch"></i><span class="range"></span>`;
      const bar = button.querySelector<HTMLElement>(".bar")!;
      bar.style.height = bin.hexes ? `${Math.max(3, (bin.hexes / tallest) * 100)}%` : "0";
      bar.style.background = button.querySelector<HTMLElement>(".swatch")!.style.background = bin.color;
      button.querySelector(".range")!.textContent = bin.label;
      wire(button, i);
      find(".bins").append(button);
    });
    if (lens.none !== undefined) {
      const none = find<HTMLButtonElement>(".none");
      none.hidden = false;
      none.querySelector<HTMLElement>("i")!.style.background = NO_RECORD;
      none.querySelector("span")!.textContent = `No record (${hexCount(lens.none)}). This does not mean absent.`;
      wire(none, -1);
    }
    readout.textContent = hint;
  };
}
