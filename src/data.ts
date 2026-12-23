import type { FeatureCollection, LineString, MultiLineString, MultiPolygon, Polygon } from "geojson";

export type Counties = FeatureCollection<Polygon | MultiPolygon, { name: string; fips: string }>;

export interface Water {
  rivers: FeatureCollection<LineString | MultiLineString, { name: string; drainageKm2: number }>;
  lakes: FeatureCollection<Polygon, { name: string }>;
}

export interface Hexes {
  /** Centre-to-corner size in metres (EPSG:5070). */
  radius: number;
  /** [q, r, county index, mean elevation in metres] */
  hexes: [number, number, number, number][];
}

export interface Counts {
  species: { key: string; commonName: string; scientificName: string; gbifTaxonKey: number; records: number }[];
  /** Records per species (same order) for each hex index that has any. */
  hexes: Record<string, number[]>;
}

export interface Sources {
  retrieved: string;
}

async function getJson<T>(name: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`);
  if (!response.ok) throw new Error(`Could not load ${name}.json (${response.status})`);
  return response.json() as Promise<T>;
}

export async function loadMapData() {
  const [counties, water, hexes, counts, sources] = await Promise.all([
    getJson<Counties>("counties"),
    getJson<Water>("water"),
    getJson<Hexes>("hexes"),
    getJson<Counts>("counts"),
    getJson<Sources>("sources"),
  ]);
  return { counties, water, hexes, counts, sources };
}
