/** Geometry prepared once, in world coordinates, so each frame only has to paint it. */
import type { Polygon } from "geojson";
import type { Counties, Hexes, Water } from "../data";
import { worldPath } from "./projection";

export type Bounds = [minX: number, minY: number, maxX: number, maxY: number];

export interface CountyLabel {
  name: string;
  x: number;
  y: number;
  /** Width of the county in world metres, to decide whether its name fits. */
  width: number;
  area: number;
}

export interface Scene {
  /** Hexes grouped by colour, so a frame needs one fill per colour. */
  terrain: { color: string; path: Path2D }[];
  hexEdges: Path2D;
  /** A path covering the given hexes (by index). */
  hexPath: (indices: number[]) => Path2D;
  countyBorders: Path2D;
  stateOutline: Path2D;
  rivers: { width: number; path: Path2D }[];
  lakes: Path2D;
  labels: CountyLabel[];
  /** One outline and bounding box per county, in the data's order. */
  shapes: { path: Path2D; bounds: Bounds }[];
  bounds: Bounds;
}

// Elevation (m) to colour, lowland green to ridge tan.
const RAMP: [number, number, number, number][] = [
  [80, 53, 87, 63],
  [150, 74, 106, 66],
  [220, 104, 124, 67],
  [300, 139, 140, 73],
  [400, 178, 158, 95],
  [550, 196, 171, 122],
  [750, 207, 181, 134],
  [1070, 233, 221, 196],
];

function terrainColor(elevation: number, shade: number): string {
  let i = 1;
  while (i < RAMP.length - 1 && elevation > RAMP[i][0]) i++;
  const [e0, ...low] = RAMP[i - 1];
  const [e1, ...high] = RAMP[i];
  const t = Math.min(1, Math.max(0, (elevation - e0) / (e1 - e0)));
  const rgb = low.map((c, k) => Math.round(Math.min(255, (c + (high[k] - c) * t) * shade)));
  return `rgb(${rgb.join(",")})`;
}

function buildTerrain({ radius, hexes }: Hexes) {
  const dx = radius * Math.sqrt(3);
  const dy = radius * 1.5;
  const elevation = new Map(hexes.map(([q, r, , e]) => [`${q},${r}`, e]));
  const groups = new Map<string, Path2D>();
  const edges = new Path2D();
  const bounds: Bounds = [Infinity, Infinity, -Infinity, -Infinity];

  const corners = Array.from({ length: 6 }, (_, i) => {
    const angle = ((60 * i + 30) * Math.PI) / 180;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
  const addHex = (path: Path2D, x: number, y: number, scale: number) => {
    corners.forEach(([cx, cy], i) => path[i ? "lineTo" : "moveTo"](x + cx * scale, y + cy * scale));
    path.closePath();
  };

  const centers = hexes.map(([q, r]) => [dx * (q + r / 2), -dy * r]);
  const hexPath = (indices: number[]) => {
    const path = new Path2D();
    for (const i of indices) addHex(path, centers[i][0], centers[i][1], 1.015);
    return path;
  };

  for (const [q, r, , e] of hexes) {
    const x = dx * (q + r / 2);
    const y = -dy * r;
    const at = (dq: number, dr: number) => elevation.get(`${q + dq},${r + dr}`) ?? e;
    // Hillshade: light from the north-west, so slopes facing it are brighter.
    const slope = at(1, 0) + at(1, -1) - at(-1, 0) - at(-1, 1);
    // A little fixed per-hex variation keeps flat country from looking blank.
    const grain = (((q * 73856093) ^ (r * 19349663)) >>> 0) % 5;
    const shade = 1 + Math.max(-0.22, Math.min(0.22, slope / 500)) + (grain - 2) * 0.018;
    // Round elevation and shade so there are a few hundred colours, not one per hex.
    const color = terrainColor(Math.round(e / 15) * 15, Math.round(shade * 40) / 40);
    let path = groups.get(color);
    if (!path) groups.set(color, (path = new Path2D()));
    addHex(path, x, y, 1.015); // slight overlap hides seams
    addHex(edges, x, y, 1);
    bounds[0] = Math.min(bounds[0], x - dx / 2);
    bounds[1] = Math.min(bounds[1], y - radius);
    bounds[2] = Math.max(bounds[2], x + dx / 2);
    bounds[3] = Math.max(bounds[3], y + radius);
  }
  return { terrain: [...groups].map(([color, path]) => ({ color, path })), hexEdges: edges, hexPath, bounds };
}

/** Outer edges only: county segments that no neighbouring county shares. */
function stateOutline(counties: Counties): Path2D {
  const segments = new Map<string, [number[], number[]] | null>();
  for (const { geometry } of counties.features) {
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    for (const ring of polygons.flat()) {
      for (let i = 1; i < ring.length; i++) {
        const [a, b] = [ring[i - 1], ring[i]];
        const key = [`${a}`, `${b}`].sort().join("|");
        segments.set(key, segments.has(key) ? null : [a, b]);
      }
    }
  }
  const lines = [...segments.values()].filter((s) => s !== null);
  return new Path2D(worldPath({ type: "MultiLineString", coordinates: lines })!);
}

function countyLabels(counties: Counties): CountyLabel[] {
  return counties.features.map(({ geometry, properties }) => {
    // Label the largest part (Fulton County has a detached bend).
    const parts: Polygon[] =
      geometry.type === "Polygon"
        ? [geometry]
        : geometry.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }));
    const largest = parts.reduce((a, b) => (worldPath.area(b) > worldPath.area(a) ? b : a));
    const [x, y] = worldPath.centroid(largest);
    const [[x0], [x1]] = worldPath.bounds(largest);
    return { name: properties.name, x, y, width: x1 - x0, area: worldPath.area(largest) };
  });
}

export function buildScene(counties: Counties, water: Water, hexes: Hexes): Scene {
  const rivers = [
    { min: 20000, width: 850 },
    { min: 5000, width: 500 },
    { min: 0, width: 260 },
  ].map((tier) => ({ ...tier, path: new Path2D() }));
  for (const river of water.rivers.features) {
    const tier = rivers.find((t) => river.properties.drainageKm2 >= t.min)!;
    tier.path.addPath(new Path2D(worldPath(river)!));
  }
  return {
    ...buildTerrain(hexes),
    countyBorders: new Path2D(worldPath(counties)!),
    stateOutline: stateOutline(counties),
    rivers,
    lakes: new Path2D(worldPath(water.lakes)!),
    shapes: counties.features.map((county) => ({
      path: new Path2D(worldPath(county)!),
      bounds: worldPath.bounds(county).flat() as Bounds,
    })),
    labels: countyLabels(counties).sort((a, b) => b.area - a.area),
  };
}
