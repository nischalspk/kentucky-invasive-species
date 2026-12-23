import type { FeatureCollection, LineString, MultiLineString, MultiPolygon, Polygon } from "geojson";

export type Counties = FeatureCollection<Polygon | MultiPolygon, { name: string; fips: string; population: number; landSqMi: number }>;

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
  counties: { name: string; fips: string; counts: number[] }[];
  /** Records per species (same order) for each hex index that has any. */
  hexes: Record<string, number[]>;
}

export interface Sources {
  retrieved: string;
  sources: { id: string; title: string; url: string }[];
  datasets: { key: string; title: string; doi: string; citation: string }[];
}

export interface Places {
  /** [name, lon, lat, population, county index] by falling population */
  places: [string, number, number, number, number][];
}

export type Photos = Record<
  string,
  { file: string; author: string; license: string; licenseUrl: string; source: string }
>;

export type MapData = Awaited<ReturnType<typeof loadMapData>>;

async function getJson<T>(name: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`);
  if (!response.ok) throw new Error(`Could not load ${name}.json (${response.status})`);
  return response.json() as Promise<T>;
}

export async function loadMapData() {
  const [counties, water, hexes, counts, sources, places, photos] = await Promise.all([
    getJson<Counties>("counties"),
    getJson<Water>("water"),
    getJson<Hexes>("hexes"),
    getJson<Counts>("counts"),
    getJson<Sources>("sources"),
    getJson<Places>("places"),
    getJson<Photos>("photos"),
  ]);
  return { counties, water, hexes, counts, sources, places, photos };
}
