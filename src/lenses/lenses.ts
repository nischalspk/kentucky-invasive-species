/** What each lens colours: a value per hex, sorted into legend bins. */
import { CATEGORIES, SPECIES, type Category } from "../content/species";
import type { Counts, Hexes, Sources } from "../data";

export interface Bin {
  label: string;
  color: string;
  /** How many hexes fall in this range. */
  hexes: number;
}

export interface Lens {
  id: string;
  name: string;
  /** Set on a category lens and on the species in it. */
  category?: Category;
  /** True for the lens that covers a whole category. */
  isCategory?: boolean;
  title: string;
  unit: string;
  explain: string;
  source: { text: string; url: string };
  bins: Bin[];
  /** Bin of each hex; -1 means no record. */
  binOf: Int8Array;
  /** Set on record lenses: how many hexes have none. */
  none?: number;
}

export const NO_RECORD = "#1c2538";
/** One hue, dark to light, checked for even lightness steps on the dark map. */
const RAMP = ["#8c4a22", "#ac5c20", "#cc6f1e", "#e8842a", "#f7a04a", "#ffbf74", "#ffdfae"];
const COUNT_EDGES = [1, 2, 4, 10, 32, 100, 317]; // about half a power of ten each

const RICHNESS_EDGES = [1, 2, 3, 5, 8, 12, 18];

const ELEVATION_EDGES = [-Infinity, 150, 220, 300, 400, 550, 750];
const ELEVATION_COLORS = ["#35573f", "#4a6a42", "#687c43", "#8b8c49", "#b29e5f", "#cfb586", "#e9ddc4"];

function bin(values: number[], edges: number[], labels: string[], colors: string[]) {
  const binOf = new Int8Array(values.length).fill(-1);
  const bins = labels.map((label, i) => ({ label, color: colors[i], hexes: 0 }));
  values.forEach((value, hex) => {
    let i = edges.length - 1;
    while (i >= 0 && value < edges[i]) i--;
    if (i < 0) return;
    binOf[hex] = i;
    bins[i].hexes++;
  });
  return { bins, binOf };
}

/** Ranges from 1 up to the largest count on this lens. */
function countBins(values: number[], allEdges = COUNT_EDGES) {
  const max = Math.max(...values);
  const edges = allEdges.filter((edge) => edge <= max);
  const labels = edges.map((edge, i) => {
    const top = i === edges.length - 1 ? max : edges[i + 1] - 1;
    return top > edge ? `${edge}–${top}` : `${edge}`;
  });
  return { ...bin(values, edges, labels, RAMP), none: values.filter((v) => v === 0).length };
}

export function buildLenses(hexes: Hexes, counts: Counts, sources: Sources): Lens[] {
  const n = hexes.hexes.length;
  const perHex = (value: (row: number[]) => number) =>
    Array.from({ length: n }, (_, hex) => {
      const row = counts.hexes[hex];
      return row ? value(row) : 0;
    });
  const gbif = (taxon?: number) => ({
    text: `GBIF.org records, retrieved ${sources.retrieved}`,
    url: `https://www.gbif.org/occurrence/search?gadm_gid=USA.18_1${taxon ? `&taxon_key=${taxon}` : ""}`,
  });

  const terrain: Lens = {
    id: "terrain",
    name: "Terrain",
    title: "Terrain",
    unit: "m",
    explain: "Mean elevation of each hex, in metres. On the map, slopes are also shaded.",
    source: { text: "Terrain Tiles on AWS (Mapzen)", url: "https://registry.opendata.aws/terrain-tiles/" },
    ...bin(
      hexes.hexes.map((h) => h[3]),
      ELEVATION_EDGES,
      ["<150", "150–219", "220–299", "300–399", "400–549", "550–749", "750+"],
      ELEVATION_COLORS,
    ),
  };

  /** How many of the chosen species have at least one record in each hex. */
  const richness = (chosen: boolean[]) =>
    countBins(
      perHex((row) => row.filter((c, s) => c > 0 && chosen[s]).length),
      RICHNESS_EDGES,
    );
  const all: Lens = {
    id: "all",
    name: "All species",
    title: "All species",
    unit: "species",
    explain: `How many of the ${counts.species.length} species have at least one record in each hex.`,
    source: gbif(),
    ...richness(counts.species.map(() => true)),
  };

  const groups = CATEGORIES.map(({ id, name }): Lens => {
    const chosen = counts.species.map((s) => SPECIES[s.key].category === id);
    return {
      id,
      name,
      category: id,
      isCategory: true,
      title: name,
      unit: "species",
      explain: `How many of the ${chosen.filter(Boolean).length} species in this group have at least one record in each hex.`,
      source: gbif(),
      ...richness(chosen),
    };
  });

  const single = counts.species.map((species, s): Lens => ({
    id: species.key,
    name: species.commonName,
    category: SPECIES[species.key].category,
    title: species.commonName,
    unit: "records",
    explain: `Records of ${species.scientificName} in each hex, on a logarithmic scale. A record is one report, not one organism or an infested area.`,
    source: gbif(species.gbifTaxonKey),
    ...countBins(perHex((row) => row[s])),
  }));

  return [terrain, all, ...groups, ...single];
}
