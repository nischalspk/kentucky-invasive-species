import type { Lens } from "../lenses/lenses";
import { icon } from "./icons";

/**
 * Two rows: terrain, all species and the groups; above them, the species of the group in use.
 */
export function createToolbar(nav: HTMLElement, lenses: Lens[], choose: (lens: Lens) => void) {
  const makeRow = (label: string) => {
    const row = document.createElement("div");
    row.className = "lens-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", label);
    // A mouse wheel only scrolls vertically, so turn it sideways over the row.
    row.addEventListener(
      "wheel",
      (event) => {
        if (row.scrollWidth <= row.clientWidth || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        event.preventDefault();
        row.scrollLeft += event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 33 : 1);
      },
      { passive: false },
    );
    nav.append(row);
    return row;
  };
  const speciesRow = makeRow("Species in this group");
  const groupRow = makeRow("Groups");

  const buttons = lenses.map((lens) => {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `${icon(lens.id, lens.category)}<span></span>`;
    button.querySelector("span")!.textContent = lens.name;
    button.addEventListener("click", () => choose(lens));
    (lens.category && !lens.isCategory ? speciesRow : groupRow).append(button);
    return button;
  });

  let shown: Lens | undefined;
  return (current: Lens) => {
    if (current !== shown) speciesRow.scrollLeft = 0;
    shown = current;
    speciesRow.hidden = !current.category;
    buttons.forEach((button, i) => {
      const lens = lenses[i];
      const inSpeciesRow = !!lens.category && !lens.isCategory;
      if (inSpeciesRow) button.hidden = lens.category !== current.category;
      button.setAttribute("aria-pressed", String(lens === current));
      // The group stays lit while one of its species is showing.
      button.classList.toggle("within", !!lens.isCategory && lens !== current && lens.category === current.category);
    });
    // The rows scroll when narrow, so keep the chosen lens in sight.
    for (const button of nav.querySelectorAll<HTMLElement>('[aria-pressed="true"], .within'))
      button.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
}
