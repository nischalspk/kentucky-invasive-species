/** The field guide pop-up. */
import { CATEGORIES, CONTACTS, KDF_EAB_COUNTIES, KDF_REPORT, SPECIES } from "../content/species";
import type { MapData } from "../data";
import { number, type CountyStats } from "../stats";
import { el, link } from "./dom";
import { photo } from "./photo";

export function createGuide(dialog: HTMLDialogElement, data: MapData, counties: CountyStats[]) {
  const { counts, sources, photos } = data;
  const eab = counts.species.findIndex((s) => s.key === "emerald_ash_borer");
  const eabCounties = counties.filter((c) => c.counts[eab] > 0).length;

  const entry = (s: (typeof counts.species)[number]) => {
    const info = SPECIES[s.key];
    const where = counties.filter((c) => c.counts[counts.species.indexOf(s)] > 0).length;
    const origin = info.nativeTo ? ` · from ${info.nativeTo}` : "";
    return el(
      "article",
      {},
      photo(photos, s.key, s.commonName),
      el(
        "div",
        {},
        el("h4", {}, s.commonName),
        el("p", { class: "latin" }, el("i", {}, s.scientificName), ` · ${info.group}${origin}`),
        el("p", { class: "stat" }, `${number(s.records)} records in ${where} counties`),
        el("p", {}, info.about),
        info.action && el("p", { class: "tip" }, info.action),
        el(
          "p",
          { class: "cite" },
          "Sources: ",
          ...info.sources.flatMap((source, i) => [i ? "; " : "", link(source.url, source.name)]),
        ),
      ),
    );
  };

  /** The species, under a heading per group, with a button to jump to each. */
  const species = () => {
    const sections = CATEGORIES.map(({ id, name }) => {
      const inGroup = counts.species
        .filter((s) => SPECIES[s.key].category === id)
        .sort((a, b) => a.commonName.localeCompare(b.commonName));
      const heading = el("h3", { tabindex: "-1" }, `${name} (${inGroup.length})`);
      const jump = el("button", { type: "button" }, `${name} (${inGroup.length})`);
      jump.addEventListener("click", () => {
        heading.scrollIntoView({ block: "start" });
        heading.focus({ preventScroll: true });
      });
      return { jump, section: el("section", {}, heading, ...inGroup.map(entry)) };
    });
    return [el("div", { class: "jumps" }, ...sections.map((s) => s.jump)), ...sections.map((s) => s.section)];
  };

  const act = () => [
    el("p", {}, "If you think you have found one of these species, photograph it, note exactly where, and report it."),
    el(
      "ul",
      { class: "contacts" },
      ...Object.values(CONTACTS).map((c) => el("li", {}, el("span", {}, c.label), link(c.href, c.text))),
    ),
    el("h3", {}, "By species"),
    ...counts.species
      .filter((s) => SPECIES[s.key].action)
      .map((s) => el("p", {}, el("b", {}, `${s.commonName}. `), SPECIES[s.key].action!)),
  ];

  const sourceList = () => [
    el("h3", {}, "Map data"),
    el("ul", {}, ...sources.sources.map((s) => el("li", {}, link(s.url, s.title)))),
    el("p", {}, `Data retrieved ${sources.retrieved}. City banners and search use Census places and estimates.`),
    el("h3", {}, "Occurrence datasets (through GBIF)"),
    el(
      "ul",
      {},
      ...sources.datasets.map((d) =>
        el("li", {}, d.citation || d.title, " ", d.doi ? link(`https://doi.org/${d.doi}`, `doi:${d.doi}`) : ""),
      ),
    ),
    el("p", {}, "Species text sources are listed under each species, and photo credits under each photo."),
  ];

  const limits = () => [
    el(
      "ul",
      { class: "limits" },
      el("li", {}, "A record is one report, not one organism or an infested area."),
      el("li", {}, "No record does not mean the species is absent. It may only mean nobody has reported it there."),
      el("li", {}, "Counts, and county ranks, follow where people look and which agencies publish their data."),
      el(
        "li",
        {},
        `The public data here shows emerald ash borer in ${eabCounties} counties; the `,
        link(KDF_REPORT.url, "Kentucky Division of Forestry’s 2024 report"),
        ` lists ${KDF_EAB_COUNTIES}.`,
      ),
      el("li", {}, "Some species’ coordinates are deliberately blurred, so a record’s hex can be approximate."),
      el("li", {}, "Records are assigned to counties by the Census Bureau’s 2025 county outlines."),
      el("li", {}, "Each record keeps its publisher’s licence. Some are CC BY-NC: non-commercial use only."),
    ),
  ];

  const tabs: [string, () => (Node | string | false | undefined)[]][] = [
    ["Species", species],
    ["What can you do?", act],
    ["Sources", sourceList],
    ["Data limits", limits],
  ];

  const body = el("div", { class: "guide-body", role: "tabpanel", id: "guide-body", tabindex: "0" });
  const buttons = tabs.map(([name, build], i) => {
    const button = el("button", { type: "button", role: "tab", id: `tab-${i}`, "aria-controls": "guide-body" }, name);
    button.addEventListener("click", () => select(i, build));
    button.addEventListener("keydown", (event) => {
      const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = (i + step + tabs.length) % tabs.length;
      select(next, tabs[next][1]);
      buttons[next].focus();
    });
    return button;
  });
  function select(index: number, build: () => (Node | string | false | undefined)[]) {
    buttons.forEach((b, i) => {
      b.setAttribute("aria-selected", String(i === index));
      b.tabIndex = i === index ? 0 : -1;
    });
    body.setAttribute("aria-labelledby", `tab-${index}`);
    body.replaceChildren(...build().filter((node): node is Node => node instanceof Node));
    body.scrollTop = 0;
  }
  const close = el("button", { type: "button", class: "close", "aria-label": "Close field guide" }, "×");
  close.addEventListener("click", () => dialog.close());
  dialog.append(
    el("div", { class: "guide-head" }, el("h2", {}, "Field guide"), close),
    el("div", { class: "tabs", role: "tablist" }, ...buttons),
    body,
  );
  // A click on the dimmed backdrop closes it.
  dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());

  return () => {
    select(0, tabs[0][1]);
    dialog.showModal();
  };
}
