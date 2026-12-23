/** The county side panel. */
import { CATEGORIES, CONTACTS, SPECIES } from "../content/species";
import type { MapData } from "../data";
import { number, rank, type CountyStats } from "../stats";
import { el, link } from "./dom";
import { photo } from "./photo";

const ordinal = (n: number) => {
  const tail = n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${tail}`;
};

export function createPanel(
  root: HTMLElement,
  data: MapData,
  counties: CountyStats[],
  actions: { close: () => void; lens: (speciesKey: string) => void },
) {
  const { counts, photos } = data;

  function show(county: CountyStats) {
    const rows = counts.species
      .map((species, i) => ({ ...species, count: county.counts[i] }))
      .sort((a, b) => b.count - a.count || a.commonName.localeCompare(b.commonName));
    const most = Math.max(1, rows[0].count);
    const recorded = rows.filter((row) => row.count > 0);

    const place = (key: "records" | "species", label: string) => {
      const { place, tied } = rank(counties, county, key);
      return el(
        "div",
        { class: "rank" },
        el("strong", {}, county[key] ? `${tied ? "Tied " : ""}${ordinal(place)}` : "—"),
        el("span", {}, `of ${counties.length} counties by ${label}`),
      );
    };
    const fact = (term: string, value: string) => el("div", {}, el("dt", {}, term), el("dd", {}, value));

    const close = el("button", { type: "button", class: "close", "aria-label": "Close county panel" }, "×");
    close.addEventListener("click", actions.close);

    const barFor = (row: (typeof rows)[number]) => {
      const bar = el("i", {});
      bar.style.width = row.count ? `${Math.max(2, (row.count / most) * 100)}%` : "0";
      const button = el(
        "button",
        { type: "button", class: row.count ? "bar-row" : "bar-row empty", title: `Show ${row.commonName} on the map` },
        el("span", { class: "name" }, row.commonName),
        el("span", { class: "value" }, row.count ? number(row.count) : "no record"),
        el("span", { class: "track" }, bar),
      );
      button.addEventListener("click", () => actions.lens(row.key));
      return el("li", {}, button);
    };
    // By group: what was recorded, with the rest folded away.
    const groups = CATEGORIES.flatMap(({ id, name }) => {
      const inGroup = rows.filter((row) => SPECIES[row.key].category === id);
      const found = inGroup.filter((row) => row.count > 0);
      const missing = inGroup.filter((row) => row.count === 0);
      return [
        el("h4", {}, name, el("span", {}, `${found.length} of ${inGroup.length} recorded`)),
        found.length > 0 && el("ul", { class: "bars" }, ...found.map(barFor)),
        missing.length > 0 &&
          el(
            "details",
            {},
            el("summary", {}, `${missing.length} with no record`),
            el("ul", { class: "bars" }, ...missing.map(barFor)),
          ),
      ];
    });

    const kinds = [...new Set(recorded.flatMap((row) => SPECIES[row.key].report)), "any" as const];
    const tips = recorded.filter((row) => SPECIES[row.key].action);

    const content = [
      close,
      el("h2", { id: "panel-title" }, `${county.name} County`),
      el(
        "dl",
        { class: "facts" },
        fact("Population (2025 est.)", number(county.population)),
        fact("Land area", `${number(county.landSqMi)} sq mi`),
        fact("Mean elevation", `${number(county.meanElevationM * 3.28084)} ft`),
        fact("Records", number(county.records)),
        fact("Species recorded", `${county.species} of ${counts.species.length}`),
      ),
      el("div", { class: "ranks" }, place("records", "records"), place("species", "species")),
      el("p", { class: "caveat" }, "Ranks show where people have reported, not only where species are."),
      el("h3", {}, "Records per species"),
      ...groups,
      !recorded.length && el("p", {}, "No records here. That does not mean these species are absent."),
      recorded.length > 0 && el("h3", {}, "Recorded here"),
      el(
        "div",
        { class: "photos" },
        ...recorded.map((row) => {
          const figure = photo(photos, row.key, row.commonName);
          figure.querySelector("figcaption")!.prepend(el("b", {}, row.commonName));
          return figure;
        }),
      ),
      el("h3", {}, "What can you do?"),
      el("p", {}, "Photograph what you found, note where, and report it:"),
      el(
        "ul",
        { class: "contacts" },
        ...kinds.map((kind) =>
          el("li", {}, el("span", {}, CONTACTS[kind].label), link(CONTACTS[kind].href, CONTACTS[kind].text)),
        ),
      ),
      ...tips.map((row) => el("p", { class: "tip" }, el("b", {}, `${row.commonName}. `), SPECIES[row.key].action!)),
    ];
    root.replaceChildren(...content.filter((node): node is Exclude<typeof node, false> => node !== false));
    root.hidden = false;
    root.scrollTop = 0;
  }

  return {
    show,
    hide: () => {
      root.hidden = true;
    },
  };
}
