/** Totals and ranks, all computed from the data files. */
import type { MapData } from "./data";

export interface CountyStats {
  index: number;
  name: string;
  fips: string;
  population: number;
  landSqMi: number;
  meanElevationM: number;
  /** Records per species, in the order of counts.species. */
  counts: number[];
  records: number;
  species: number;
}

/** 1 + how many counties have more, so equal counties share a rank. */
export function rank(all: CountyStats[], county: CountyStats, key: "records" | "species") {
  return {
    place: 1 + all.filter((c) => c[key] > county[key]).length,
    tied: all.filter((c) => c[key] === county[key]).length > 1,
  };
}

export function countyStats({ counties, counts, hexes }: MapData): CountyStats[] {
  const byFips = new Map(counts.counties.map((c) => [c.fips, c.counts]));
  const elevation = counties.features.map(() => ({ sum: 0, n: 0 }));
  for (const [, , county, metres] of hexes.hexes) {
    elevation[county].sum += metres;
    elevation[county].n++;
  }
  return counties.features.map(({ properties }, index) => {
    const row = byFips.get(properties.fips)!;
    return {
      ...properties,
      index,
      meanElevationM: elevation[index].sum / elevation[index].n,
      counts: row,
      records: row.reduce((a, b) => a + b, 0),
      species: row.filter((c) => c > 0).length,
    };
  });
}

export const number = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 0 });
