/** The lens, county and view live in the address, so a link reopens the same map. */
export interface Address {
  lens?: string;
  county?: string; // FIPS code
  view?: [x: number, y: number, zoom: number];
}

export function readAddress(): Address {
  const params = new URLSearchParams(location.hash.slice(1));
  const view = params.get("view")?.split(",").map(Number);
  return {
    lens: params.get("lens") ?? undefined,
    county: params.get("county") ?? undefined,
    view: view?.length === 3 && view.every(Number.isFinite) ? (view as [number, number, number]) : undefined,
  };
}

export function writeAddress({ lens, county, view }: Address) {
  const parts = [
    lens && lens !== "terrain" && `lens=${lens}`,
    county && `county=${county}`,
    view && `view=${Math.round(view[0])},${Math.round(view[1])},${+view[2].toFixed(2)}`,
  ].filter(Boolean);
  history.replaceState(null, "", parts.length ? `#${parts.join("&")}` : location.pathname + location.search);
}
