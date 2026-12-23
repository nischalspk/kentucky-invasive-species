"""Build the compact data files the map reads (public/data/).

Run from the project folder:
    python -P scripts/build_data.py             # reuses downloads in data_raw/
    python -P scripts/build_data.py --refresh   # downloads everything again
"""
import argparse
import csv
import datetime as dt
import io
import json
import math
import time
import zipfile
from pathlib import Path

import numpy as np
import requests
import shapefile  # pyshp
import shapely
from PIL import Image
from pyproj import Transformer
from shapely.geometry import LineString, MultiLineString, Point, box, mapping, shape
from shapely.ops import linemerge, unary_union

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data_raw"
OUT = ROOT / "public" / "data"
REPORT = ROOT / "reports" / "phase1_data_report.md"
CSV_PATH = ROOT / "ky_county_records.csv"

COUNTY_URL = "https://www2.census.gov/geo/tiger/GENZ2025/shp/cb_2025_us_county_500k.zip"
TILE_URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
FABRIC_URL = "https://api.water.usgs.gov/fabric/pygeoapi/collections/{name}/items"
GBIF = "https://api.gbif.org/v1"
PLACES_URL = "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_gaz_place_21.txt"
POPULATION_URL = "https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/cities/totals/sub-est2025.csv"
GADM_KY = "USA.18_1"

# The first nine match the columns of ky_county_records.csv; the rest were added from the official
# Kentucky and federal lists cited in src/content/species.ts.
CSV_SPECIES = 9
SPECIES = [
    ("kudzu", "Kudzu", "Pueraria montana"),
    ("amur_honeysuckle", "Amur honeysuckle", "Lonicera maackii"),
    ("callery_pear", "Callery pear", "Pyrus calleryana"),
    ("japanese_stiltgrass", "Japanese stiltgrass", "Microstegium vimineum"),
    ("emerald_ash_borer", "Emerald ash borer", "Agrilus planipennis"),
    ("hemlock_woolly_adelgid", "Hemlock woolly adelgid", "Adelges tsugae"),
    ("spotted_lanternfly", "Spotted lanternfly", "Lycorma delicatula"),
    ("silver_carp", "Silver carp", "Hypophthalmichthys molitrix"),
    ("zebra_mussel", "Zebra mussel", "Dreissena polymorpha"),
    ("tree_of_heaven", "Tree-of-heaven", "Ailanthus altissima"),
    ("garlic_mustard", "Garlic mustard", "Alliaria petiolata"),
    ("multiflora_rose", "Multiflora rose", "Rosa multiflora"),
    ("oriental_bittersweet", "Oriental bittersweet", "Celastrus orbiculatus"),
    ("burning_bush", "Burning bush", "Euonymus alatus"),
    ("japanese_knotweed", "Japanese knotweed", "Reynoutria japonica"),
    ("chinese_silvergrass", "Chinese silvergrass", "Miscanthus sinensis"),
    ("purple_loosestrife", "Purple loosestrife", "Lythrum salicaria"),
    ("japanese_honeysuckle", "Japanese honeysuckle", "Lonicera japonica"),
    ("autumn_olive", "Autumn olive", "Elaeagnus umbellata"),
    ("winter_creeper", "Winter creeper", "Euonymus fortunei"),
    ("poison_hemlock", "Poison hemlock", "Conium maculatum"),
    ("chinese_privet", "Chinese privet", "Ligustrum sinense"),
    ("sericea_lespedeza", "Sericea lespedeza", "Lespedeza cuneata"),
    ("japanese_beetle", "Japanese beetle", "Popillia japonica"),
    ("stink_bug", "Brown marmorated stink bug", "Halyomorpha halys"),
    ("feral_hog", "Feral hog", "Sus scrofa"),
    ("mute_swan", "Mute swan", "Cygnus olor"),
    ("bighead_carp", "Bighead carp", "Hypophthalmichthys nobilis"),
    ("grass_carp", "Grass carp", "Ctenopharyngodon idella"),
    ("black_carp", "Black carp", "Mylopharyngodon piceus"),
    ("hydrilla", "Hydrilla", "Hydrilla verticillata"),
    ("curlyleaf_pondweed", "Curly-leaf pondweed", "Potamogeton crispus"),
    ("eurasian_watermilfoil", "Eurasian watermilfoil", "Myriophyllum spicatum"),
    ("giant_salvinia", "Giant salvinia", "Salvinia molesta"),
    ("asian_clam", "Asian clam", "Corbicula fluminea"),
]

HEX_RADIUS = 2500.0      # metres, centre to corner: 5 km corner to corner
ELEV_ZOOM = 10           # about 120 m per pixel in Kentucky
MIN_DRAINAGE_KM2 = 1000  # rivers kept
MIN_WATER_KM2 = 1.0      # lakes and wide-river polygons kept
SQRT3 = math.sqrt(3)

to_albers = Transformer.from_crs(4326, 5070, always_xy=True)
to_lonlat = Transformer.from_crs(5070, 4326, always_xy=True)
session = requests.Session()
session.headers["User-Agent"] = "ky-map-data-build"
REFRESH = False


def fetch(url, cache_name, params=None):
    """Download once into data_raw/, with retries. Returns the bytes."""
    path = RAW / cache_name
    if path.exists() and not REFRESH:
        return path.read_bytes()
    for attempt in range(5):
        try:
            response = session.get(url, params=params, timeout=180)
            response.raise_for_status()
            break
        except requests.RequestException:
            if attempt == 4:
                raise
            time.sleep(3 * (attempt + 1))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(response.content)
    return response.content


def write_json(name, data):
    path = OUT / name
    path.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"  wrote {path.relative_to(ROOT)} ({path.stat().st_size / 1024:.0f} KB)")


def rounded(coords, places=4):
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], places), round(coords[1], places)]
    return [rounded(c, places) for c in coords]


def geojson_geometry(geom):
    # d3-geo wants clockwise outer rings (the reverse of the GeoJSON standard).
    if geom.geom_type in ("Polygon", "MultiPolygon"):
        geom = shapely.orient_polygons(geom, exterior_cw=True)
    g = mapping(geom)
    return {"type": g["type"], "coordinates": rounded(g["coordinates"])}


def project(geom):
    return shapely.transform(geom, to_albers.transform, interleaved=False)


def unproject(geom):
    return shapely.transform(geom, to_lonlat.transform, interleaved=False)


# ---------- 1. Counties ----------
def load_counties():
    print("Counties")
    archive = zipfile.ZipFile(io.BytesIO(fetch(COUNTY_URL, "counties.zip")))
    stem = next(n[:-4] for n in archive.namelist() if n.endswith(".shp"))
    reader = shapefile.Reader(**{ext: io.BytesIO(archive.read(f"{stem}.{ext}")) for ext in ("shp", "shx", "dbf")})
    counties = []
    for item in reader.iterShapeRecords():
        record = item.record.as_dict()
        if record["STATEFP"] == "21":
            geom = shape(item.shape.__geo_interface__)
            counties.append({"name": record["NAME"], "fips": record["GEOID"], "geom": geom, "albers": project(geom),
                             "landSqMi": round(record["ALAND"] / 2_589_988.11)})
    counties.sort(key=lambda c: c["name"])
    assert len(counties) == 120, f"expected 120 counties, got {len(counties)}"
    population = load_population()
    for c in counties:
        c["population"] = population["counties"][c["fips"]]
    write_json("counties.json", {
        "type": "FeatureCollection",
        "features": [{"type": "Feature", "properties": {k: c[k] for k in ("name", "fips", "population", "landSqMi")},
                      "geometry": geojson_geometry(c["geom"])} for c in counties],
    })
    return counties


def load_population():
    """July 2025 estimates for Kentucky counties and incorporated places, keyed by GEOID."""
    text = fetch(POPULATION_URL, "population.csv").decode("latin-1")
    found = {"counties": {}, "places": {}}
    for row in csv.DictReader(io.StringIO(text)):
        if row["STATE"] != "21":
            continue
        if row["SUMLEV"] == "050":
            found["counties"]["21" + row["COUNTY"]] = int(row["POPESTIMATE2025"])
        elif row["SUMLEV"] == "162":
            found["places"]["21" + row["PLACE"]] = int(row["POPESTIMATE2025"])
    return found


def build_places(index):
    """Incorporated cities with their population and the county their centre falls in."""
    population = load_population()["places"]
    text = fetch(PLACES_URL, "places.txt").decode("utf-8-sig")
    special = {"Louisville/Jefferson County metro government (balance)": "Louisville",
               "Lexington-Fayette urban county": "Lexington"}
    places = []
    for row in csv.DictReader(io.StringIO(text), delimiter="|"):
        if row["GEOID"] not in population:
            continue
        name = special.get(row["NAME"], row["NAME"].removesuffix(" city"))
        lon, lat = float(row["INTPTLONG"]), float(row["INTPTLAT"])
        county = index.locate(*to_albers.transform(lon, lat))[0]
        places.append([name, round(lon, 4), round(lat, 4), population[row["GEOID"]], county])
    places.sort(key=lambda p: -p[3])
    write_json("places.json", {"columns": ["name", "lon", "lat", "population", "county"], "places": places})


class CountyIndex:
    def __init__(self, counties):
        self.tree = shapely.STRtree([c["albers"] for c in counties])

    def locate(self, x, y):
        """(county index, metres outside it). 0 metres means inside."""
        point = Point(x, y)
        hits = self.tree.query(point, predicate="intersects")
        if len(hits):
            return int(hits[0]), 0.0
        nearest = int(self.tree.nearest(point))
        return nearest, float(self.tree.geometries[nearest].distance(point))


# ---------- 2. Hex grid ----------
def hex_center(q, r):
    return HEX_RADIUS * SQRT3 * (q + r / 2), HEX_RADIUS * 1.5 * r


def hex_of(x, y):
    """Axial (q, r) of the pointy-top hex containing each point (arrays)."""
    r = np.asarray(y) / (HEX_RADIUS * 1.5)
    q = np.asarray(x) / (HEX_RADIUS * SQRT3) - r / 2
    s = -q - r
    rq, rr, rs = np.round(q), np.round(r), np.round(s)
    dq, dr, ds = np.abs(rq - q), np.abs(rr - r), np.abs(rs - s)
    fix_q = (dq > dr) & (dq > ds)
    fix_r = ~fix_q & (dr > ds)
    rq = np.where(fix_q, -rr - rs, rq)
    rr = np.where(fix_r, -rq - rs, rr)
    return rq.astype(np.int64), rr.astype(np.int64)


def hexes_inside(state):
    minx, miny, maxx, maxy = state.bounds
    shapely.prepare(state)
    cells = []
    for r in range(math.floor(miny / (HEX_RADIUS * 1.5)), math.ceil(maxy / (HEX_RADIUS * 1.5)) + 1):
        q0 = math.floor(minx / (HEX_RADIUS * SQRT3) - r / 2)
        q1 = math.ceil(maxx / (HEX_RADIUS * SQRT3) - r / 2)
        for q in range(q0, q1 + 1):
            if state.contains(Point(*hex_center(q, r))):
                cells.append((q, r))
    return cells


# ---------- Elevation ----------
def tile_of(lon, lat, z):
    n = 2 ** z
    lat_rad = math.radians(lat)
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(lat_rad)) / math.pi) / 2 * n)


def mean_elevation(cells):
    """Mean of every terrain pixel that falls in each hex."""
    lookup = {cell: i for i, cell in enumerate(cells)}
    centers = np.array([hex_center(q, r) for q, r in cells])
    lons, lats = to_lonlat.transform(centers[:, 0], centers[:, 1])
    tiles = set()
    pad = 0.04  # degrees, more than one hex
    for lon, lat in zip(lons, lats):
        x0, y0 = tile_of(lon - pad, lat + pad, ELEV_ZOOM)
        x1, y1 = tile_of(lon + pad, lat - pad, ELEV_ZOOM)
        tiles.update((x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1))
    print(f"Elevation: {len(tiles)} terrain tiles")

    total = np.zeros(len(cells))
    count = np.zeros(len(cells))
    n = 2 ** ELEV_ZOOM
    offsets = (np.arange(256) + 0.5) / 256
    for i, (x, y) in enumerate(sorted(tiles)):
        raw = fetch(TILE_URL.format(z=ELEV_ZOOM, x=x, y=y), f"terrain/{ELEV_ZOOM}_{x}_{y}.png")
        rgb = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), dtype=np.float64)
        elevation = rgb[:, :, 0] * 256 + rgb[:, :, 1] + rgb[:, :, 2] / 256 - 32768
        lon = (x + offsets) / n * 360 - 180
        lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * (y + offsets) / n))))
        grid_lon, grid_lat = np.meshgrid(lon, lat)
        px, py = to_albers.transform(grid_lon.ravel(), grid_lat.ravel())
        q, r = hex_of(px, py)
        keys, inverse = np.unique(np.stack([q, r], axis=1), axis=0, return_inverse=True)
        target = np.array([lookup.get((int(a), int(b)), -1) for a, b in keys])[inverse.ravel()]
        keep = target >= 0
        total += np.bincount(target[keep], weights=elevation.ravel()[keep], minlength=len(cells))
        count += np.bincount(target[keep], minlength=len(cells))
        if (i + 1) % 50 == 0:
            print(f"  {i + 1}/{len(tiles)}")
    assert count.min() > 0, "a hex received no elevation pixels"
    return total / count


# ---------- 3. Water ----------
def fabric_features(name, cql, bbox):
    features, offset = [], 0
    while True:
        raw = fetch(FABRIC_URL.format(name=name), f"water/{name}_{offset}.json",
                    {"f": "json", "bbox": ",".join(map(str, bbox)), "filter": cql, "limit": 1000, "offset": offset})
        page = json.loads(raw)
        features += page["features"]
        offset += len(page["features"])
        if not page["features"] or offset >= page["numberMatched"]:
            assert len(features) == page["numberMatched"]
            return features


def build_water(state):
    print("Water")
    area = state.buffer(2500)  # keep the border rivers, drop water well outside the state
    shapely.prepare(area)
    w, s, e, n = unproject(area).bounds
    bbox = (round(w, 2), round(s, 2), round(e, 2), round(n, 2))

    by_river = {}
    for f in fabric_features("nhdflowline_network", f"totdasqkm>{MIN_DRAINAGE_KM2}", bbox):
        p = f["properties"]
        geom = shapely.force_2d(shape(f["geometry"]))
        by_river.setdefault((p["levelpathi"], (p.get("gnis_name") or "").strip()), []).append((geom, p["totdasqkm"]))

    rivers = []
    for (_, name), parts in by_river.items():
        lines = []
        for geom, _ in parts:
            lines += list(getattr(geom, "geoms", [geom]))
        merged = linemerge(MultiLineString(lines))
        clipped = project(merged).intersection(area).simplify(150)
        pieces = [g for g in getattr(clipped, "geoms", [clipped]) if isinstance(g, LineString) and not g.is_empty]
        if pieces:
            line = unproject(MultiLineString(pieces) if len(pieces) > 1 else pieces[0])
            rivers.append({"type": "Feature",
                           "properties": {"name": name, "drainageKm2": round(max(d for _, d in parts))},
                           "geometry": geojson_geometry(line)})

    lakes = []
    for layer in ("nhdwaterbody", "nhdarea"):
        for f in fabric_features(layer, f"areasqkm>{MIN_WATER_KM2}", bbox):
            p = f["properties"]
            # Skip swamps, flood zones and land drowned only at high water.
            if p["ftype"] not in ("LakePond", "Reservoir", "StreamRiver"):
                continue
            clipped = project(shapely.make_valid(shapely.force_2d(shape(f["geometry"])))).intersection(area)
            simplified = clipped.simplify(120)
            polygons = [g for g in getattr(simplified, "geoms", [simplified])
                        if g.geom_type == "Polygon" and not g.is_empty]
            for polygon in polygons:
                lakes.append({"type": "Feature", "properties": {"name": (p.get("gnis_name") or "").strip()},
                              "geometry": geojson_geometry(unproject(polygon))})
    write_json("water.json", {"rivers": {"type": "FeatureCollection", "features": rivers},
                              "lakes": {"type": "FeatureCollection", "features": lakes}})
    return len(rivers), len(lakes)


# ---------- 4. GBIF records ----------
def gbif_json(path, cache_name, params=None):
    return json.loads(fetch(f"{GBIF}/{path}", f"gbif/{cache_name}", params))


def fetch_records():
    print("GBIF records")
    result = {}
    for key, _, scientific in SPECIES:
        taxon = gbif_json("species/match", f"match_{key}.json", {"name": scientific})["usageKey"]
        records, offset = [], 0
        while True:
            page = gbif_json("occurrence/search", f"{key}_{offset}.json", {
                "taxonKey": taxon, "gadmGid": GADM_KY, "hasCoordinate": "true",
                "occurrenceStatus": "PRESENT", "limit": 300, "offset": offset})
            records += page["results"]
            offset += 300
            if page["endOfRecords"]:
                break
        assert len(records) == page["count"] == len({r["key"] for r in records}), f"incomplete download for {key}"
        print(f"  {key}: {len(records)}")
        result[key] = (taxon, records)
    return result


def license_name(url):
    for part, name in (("zero", "CC0"), ("by-nc", "CC BY-NC"), ("/by/", "CC BY")):
        if part in (url or ""):
            return name
    return "Unspecified"


def main():
    global REFRESH
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true")
    REFRESH = parser.parse_args().refresh
    OUT.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)

    counties = load_counties()
    index = CountyIndex(counties)
    state = unary_union([c["albers"] for c in counties]).buffer(1).buffer(-1)
    build_places(index)

    downloads = fetch_records()
    species_keys = [s[0] for s in SPECIES]

    # Locate every record first: border records can need a hex just outside the state.
    located = {}
    for key in species_keys:
        records = downloads[key][1]
        x, y = to_albers.transform([r["decimalLongitude"] for r in records], [r["decimalLatitude"] for r in records])
        q, r_ = hex_of(x, y)
        located[key] = [(rec, (int(a), int(b)), *index.locate(px, py))
                        for rec, a, b, px, py in zip(records, q, r_, x, y)]

    inside = set(hexes_inside(state))
    with_records = {row[1] for rows in located.values() for row in rows}
    cells = sorted(inside | with_records, key=lambda c: (c[1], c[0]))
    cell_index = {cell: i for i, cell in enumerate(cells)}
    print(f"Hexes: {len(cells)} ({len(with_records - inside)} added on the border for records)")

    elevation = mean_elevation(cells)
    centers = [hex_center(*c) for c in cells]
    hex_county = [index.locate(x, y)[0] for x, y in centers]
    write_json("hexes.json", {
        "crs": "EPSG:5070", "radius": HEX_RADIUS, "orientation": "pointy",
        "columns": ["q", "r", "county", "elevationM"],
        "hexes": [[q, r, hex_county[i], round(float(elevation[i]))] for i, (q, r) in enumerate(cells)],
    })

    river_count, lake_count = build_water(state)

    datasets, dataset_index = [], {}

    def dataset_id(dataset_key):
        if dataset_key not in dataset_index:
            d = gbif_json(f"dataset/{dataset_key}", f"dataset_{dataset_key}.json")
            dataset_index[dataset_key] = len(datasets)
            datasets.append({"key": dataset_key, "title": d["title"], "doi": d.get("doi"),
                             "citation": d.get("citation", {}).get("text")})
        return dataset_index[dataset_key]

    licenses = ["CC0", "CC BY", "CC BY-NC", "Unspecified"]
    species_out, points = [], {}
    county_counts = [[0] * len(SPECIES) for _ in counties]
    hex_counts = {}
    outside = []
    for s, (key, common, scientific) in enumerate(SPECIES):
        rows = []
        for rec, cell, county, distance in located[key]:
            h = cell_index[cell]
            county_counts[county][s] += 1
            hex_counts.setdefault(h, [0] * len(SPECIES))[s] += 1
            uncertainty = rec.get("coordinateUncertaintyInMeters")
            rows.append([rec["key"], round(rec["decimalLongitude"], 5), round(rec["decimalLatitude"], 5),
                         rec.get("year"), licenses.index(license_name(rec.get("license"))),
                         None if uncertainty is None else round(uncertainty),
                         dataset_id(rec["datasetKey"]), h, county])
            if distance > 0:
                outside.append((key, rec["key"], counties[county]["name"], distance))
        points[key] = rows
        species_out.append({"key": key, "commonName": common, "scientificName": scientific,
                            "gbifTaxonKey": downloads[key][0], "records": len(rows)})

    write_json("points.json", {
        "columns": ["gbifId", "lon", "lat", "year", "license", "uncertaintyM", "dataset", "hex", "county"],
        "licenses": licenses, "points": points,
    })
    write_json("counts.json", {
        "species": species_out,
        "counties": [{"name": c["name"], "fips": c["fips"], "counts": county_counts[i]} for i, c in enumerate(counties)],
        "hexes": {str(h): v for h, v in sorted(hex_counts.items())},
    })
    today = dt.date.fromtimestamp((RAW / "gbif" / f"{species_keys[0]}_0.json").stat().st_mtime).isoformat()
    write_json("sources.json", {
        "retrieved": today,
        "sources": [
            {"id": "counties", "title": "U.S. Census Bureau, 2025 cartographic boundary files, counties 1:500,000", "url": COUNTY_URL},
            {"id": "population", "title": "U.S. Census Bureau, population estimates for July 1, 2025", "url": POPULATION_URL},
            {"id": "places", "title": "U.S. Census Bureau, 2025 Gazetteer, Kentucky places", "url": PLACES_URL},
            {"id": "elevation", "title": "Terrain Tiles on AWS (Mapzen terrarium tiles)", "url": "https://registry.opendata.aws/terrain-tiles/",
             "attribution": "https://github.com/tilezen/joerd/blob/master/docs/attribution.md"},
            {"id": "water", "title": "USGS NHDPlus Version 2.1, via the National Hydrologic Geospatial Fabric", "url": "https://api.water.usgs.gov/fabric/pygeoapi"},
            {"id": "records", "title": "GBIF occurrence search, Kentucky (gadmGid=USA.18_1)", "url": "https://www.gbif.org/occurrence/search?gadm_gid=USA.18_1"},
        ],
        "datasets": datasets,
    })

    write_report(counties, county_counts, located, datasets, outside, points,
                 len(cells), len(with_records - inside), elevation, river_count, lake_count, today)


def write_report(counties, county_counts, located, datasets, outside, points,
                 n_hexes, n_border, elevation, rivers, lakes, today):
    species_keys = [s[0] for s in SPECIES[:CSV_SPECIES]]
    with CSV_PATH.open(encoding="utf-8-sig", newline="") as f:
        reference = {row["county"]: row for row in csv.DictReader(f)}
    names = [c["name"] for c in counties]
    assert set(names) == set(reference), f"county names differ: {set(names) ^ set(reference)}"

    differences = [(name, key, int(reference[name][key]), county_counts[i][s])
                   for i, name in enumerate(names) for s, key in enumerate(species_keys)
                   if int(reference[name][key]) != county_counts[i][s]]

    # Cross-check: count again using the county name GBIF itself gives each record (from GADM).
    gadm = {}
    for key, rows in located.items():
        for rec, *_ in rows:
            pair = (rec["gadm"]["level2"]["name"], key)
            gadm[pair] = gadm.get(pair, 0) + 1
    gadm_differences = sum(int(reference[n][k]) != gadm.get((n, k), 0) for n in names for k in species_keys)

    lines = [f"# Phase 1 data report", "", f"GBIF records retrieved {today}.", "",
             "## Built", "",
             f"- 120 counties, {n_hexes} hexes ({n_border} just outside the state line, added because they hold records)",
             f"- Hex mean elevation from {elevation.min():.0f} m to {elevation.max():.0f} m",
             f"- {rivers} river lines, {lakes} lake and wide-river polygons", "",
             "## Comparison with ky_county_records.csv", "",
             "| Species | CSV records | Map records | CSV counties | Map counties | County values that differ |",
             "|---|---|---|---|---|---|"]
    for s, (key, common, _) in enumerate(SPECIES[:CSV_SPECIES]):
        csv_values = [int(reference[n][key]) for n in names]
        map_values = [row[s] for row in county_counts]
        lines.append(f"| {common} | {sum(csv_values)} | {sum(map_values)} | {sum(v > 0 for v in csv_values)} "
                     f"| {sum(v > 0 for v in map_values)} | {sum(a != b for a, b in zip(csv_values, map_values))} |")
    lines += ["", f"{len(differences)} county/species values differ.", "",
              "The map places each record with the Census county outlines it draws. Counting instead by the "
              f"county name GBIF attaches to each record (GADM boundaries) leaves {gadm_differences} values "
              "different from the CSV.", ""]
    if differences:
        lines += ["| County | Species | CSV | Map |", "|---|---|---|---|"]
        lines += [f"| {n} | {k} | {a} | {b} |" for n, k, a, b in differences]
        lines.append("")

    far = max((o[3] for o in outside), default=0)
    lines += ["## Records outside every county outline", "",
              f"{len(outside)} records fall just outside the Census outlines and were given the nearest county "
              f"(farthest: {far:.0f} m).", "",
              "## Where the records come from", "",
              "| Species | Largest dataset | Share | Records with uncertainty over 5 km |", "|---|---|---|---|"]
    for key, common, _ in SPECIES:
        rows = points[key]
        ids = [r[6] for r in rows]
        top = max(set(ids), key=ids.count)
        coarse = sum(1 for r in rows if (r[5] or 0) > 5000)
        lines.append(f"| {common} | {datasets[top]['title']} | {ids.count(top) / len(ids):.0%} | {coarse} |")

    lines += ["", "## Silver carp in Breckinridge County", ""]
    b = names.index("Breckinridge")
    rows = [r for r in points["silver_carp"] if r[8] == b]
    ids = [r[6] for r in rows]
    for d in sorted(set(ids), key=ids.count, reverse=True):
        years = sorted({r[3] for r in rows if r[6] == d and r[3]})
        lines.append(f"- {ids.count(d)} of {len(rows)}: {datasets[d]['title']} "
                     f"({years[0]}-{years[-1]}; {len({(r[1], r[2]) for r in rows if r[6] == d})} distinct locations)")
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"  wrote {REPORT.relative_to(ROOT)}; {len(differences)} values differ from the CSV")


if __name__ == "__main__":
    main()
