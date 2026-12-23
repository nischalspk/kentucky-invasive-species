import type { Lens } from "../lenses/lenses";
import { icon } from "./icons";

export function createToolbar(nav: HTMLElement, lenses: Lens[], choose: (lens: Lens) => void) {
  const buttons = lenses.map((lens) => {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `${icon(lens.id)}<span></span>`;
    button.querySelector("span")!.textContent = lens.name;
    button.addEventListener("click", () => choose(lens));
    nav.append(button);
    return button;
  });
  // A mouse wheel only scrolls vertically, so turn it sideways over the row.
  nav.addEventListener(
    "wheel",
    (event) => {
      if (nav.scrollWidth <= nav.clientWidth || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      nav.scrollLeft += event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 33 : 1);
    },
    { passive: false },
  );
  return (current: Lens) =>
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(lenses[i] === current));
      // On a phone the toolbar scrolls, so keep the chosen lens in sight.
      if (lenses[i] === current) button.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
}
