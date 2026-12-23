/**
 * EPSG:5070 (CONUS Albers, GRS80 ellipsoid) as a d3-geo projection.
 *
 * d3's built-in conic equal-area assumes a sphere, which would shift borders by
 * kilometres against the hex grid that the data script builds on the ellipsoid.
 * World coordinates are EPSG:5070 metres with y pointing down (y = -northing).
 */
import { geoPath, geoProjection, type GeoProjection } from "d3-geo";

const RADIANS = Math.PI / 180;
const A = 6378137;
const F = 1 / 298.257222101;
const E = Math.sqrt(F * (2 - F));

const q = (phi: number) => {
  const es = E * Math.sin(phi);
  return (1 - E * E) * (Math.sin(phi) / (1 - es * es) - Math.log((1 - es) / (1 + es)) / (2 * E));
};
const m = (phi: number) => Math.cos(phi) / Math.sqrt(1 - (E * Math.sin(phi)) ** 2);

const phi1 = 29.5 * RADIANS;
const phi2 = 45.5 * RADIANS;
const n = (m(phi1) ** 2 - m(phi2) ** 2) / (q(phi2) - q(phi1));
const C = m(phi1) ** 2 + n * q(phi1);
const rho = (phi: number) => Math.sqrt(C - n * q(phi)) / n; // in units of A
const rho0 = rho(23 * RADIANS);

function albers(lambda: number, phi: number): [number, number] {
  const r = rho(phi);
  return [r * Math.sin(n * lambda), rho0 - r * Math.cos(n * lambda)];
}

function createProjection(): GeoProjection {
  const projection = geoProjection(albers).rotate([96, 0]).scale(A).translate([0, 0]).precision(0);
  // d3 recentres on (0, 0) lon/lat; move the origin back to that of EPSG:5070.
  const [x, y] = projection([-96, 23])!;
  return projection.translate([-x, -y]);
}

export const projection = createProjection();
export const worldPath = geoPath(projection);
