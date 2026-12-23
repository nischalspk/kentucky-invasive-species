/** Search box for counties and cities; "/" focuses it. */
import { el } from "./dom";

export interface SearchItem {
  label: string;
  detail: string;
  choose: () => void;
}

export function createSearch(input: HTMLInputElement, list: HTMLElement, items: SearchItem[]) {
  let matches: SearchItem[] = [];
  let active = 0;

  function render() {
    const query = input.value.trim().toLowerCase();
    // Names that start with the query first; otherwise keep the given order.
    const starts = (item: SearchItem) => (item.label.toLowerCase().startsWith(query) ? 0 : 1);
    matches = query
      ? items
          .filter((item) => item.label.toLowerCase().includes(query))
          .sort((a, b) => starts(a) - starts(b))
          .slice(0, 8)
      : [];
    active = Math.min(active, Math.max(0, matches.length - 1));
    list.replaceChildren(
      ...matches.map((item, i) => {
        const option = el(
          "li",
          { role: "option", id: `result-${i}`, "aria-selected": String(i === active) },
          el("span", {}, item.label),
          el("small", {}, item.detail),
        );
        option.addEventListener("pointerdown", (event) => {
          event.preventDefault(); // keep focus until chosen
          pick(item);
        });
        return option;
      }),
    );
    if (query && !matches.length) list.append(el("li", { class: "nothing" }, "No county or city by that name"));
    list.hidden = !query;
    input.setAttribute("aria-expanded", String(!!query));
    if (matches.length) input.setAttribute("aria-activedescendant", `result-${active}`);
    else input.removeAttribute("aria-activedescendant");
  }

  function clear() {
    input.value = "";
    render();
    input.blur();
  }

  function pick(item: SearchItem) {
    clear();
    item.choose();
  }

  input.addEventListener("input", () => {
    active = 0;
    render();
  });
  input.addEventListener("blur", () => {
    list.hidden = true;
  });
  input.addEventListener("focus", render);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      clear();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!matches.length) return;
      active = (active + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length;
      render();
    } else if (event.key === "Enter" && matches[active]) {
      pick(matches[active]);
    }
  });
  window.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.target === input || document.querySelector("dialog[open]")) return;
    event.preventDefault();
    input.focus();
  });
}
