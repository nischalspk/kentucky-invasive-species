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

async function getJson<T>(name: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${name}.json`);
  if (!response.ok) throw new Error(`Could not load ${name}.json (${response.status})`);
  return response.json() as Promise<T>;
}

export async function loadMapData() {
  const [counties, water, hexes] = await Promise.all([
    getJson<Counties>("counties"),
    getJson<Water>("water"),
    getJson<Hexes>("hexes"),
  ]);
  return { counties, water, hexes };
}
