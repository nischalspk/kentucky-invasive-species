"""Check every number the site shows against the downloaded source files.

    python -P scripts/audit_numbers.py            # after build_data.py, which fills data_raw/
    python -P scripts/audit_numbers.py --expected public/_audit.json

It shares no code with build_data.py: records are recounted from the raw GBIF
pages and placed into counties straight from the Census outlines.
"""
import argparse
import csv
import io
import json
import re
import zipfile
from collections import Counter
from pathlib import Path

import shapefile
from shapely import STRtree
from shapely.geometry import Point, shape

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data_raw"
data = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in (ROOT / "public" / "data").glob("*.json")}
failures = 0


def check(label, ok, detail=""):
    global failures
    failures += not ok
    print(f"{'ok  ' if ok else 'FAIL'} {label}{f': {detail}' if detail else ''}")


keys = [s["key"] for s in data["counts"]["species"]]

# Records, recounted from the raw GBIF pages.
raw = {key: [r for page in sorted((RAW / "gbif").glob(f"{key}_*.json"))
             for r in json.loads(page.read_text(encoding="utf-8"))["results"]] for key in keys}
check("record totals per species match the raw GBIF pages",
      all(len(raw[s["key"]]) == s["records"] == len({r["key"] for r in raw[s["key"]]}) for s in data["counts"]["species"]),
      f"{sum(map(len, raw.values()))} records")

# Records per species also match the column totals of the CSV supplied with the guide.
with open(ROOT / "ky_county_records.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
check("species totals match ky_county_records.csv",
      all(sum(int(row[k]) for row in rows) == len(raw[k]) for k in keys if k in rows[0]))

# County of each record, from the Census outlines (lon/lat); records just offshore take the nearest.
archive = zipfile.ZipFile(RAW / "counties.zip")
member = {Path(n).suffix: n for n in archive.namelist()}
reader = shapefile.Reader(**{ext: io.BytesIO(archive.read(member[f".{ext}"])) for ext in ("shp", "shx", "dbf")})
census = {r.record["GEOID"]: (r.record["NAME"], shape(r.shape.__geo_interface__), r.record["ALAND"])
          for r in reader.iterShapeRecords() if r.record["STATEFP"] == "21"}
fips = list(census)
tree = STRtree([census[f][1] for f in fips])
tally = {f: Counter() for f in fips}
for key in keys:
    for r in raw[key]:
        point = Point(r["decimalLongitude"], r["decimalLatitude"])
        inside = tree.query(point, predicate="intersects")
        tally[fips[inside[0] if len(inside) else tree.nearest(point)]][key] += 1
counts = {f: [tally[f][k] for k in keys] for f in fips}
wrong = [c["name"] for c in data["counts"]["counties"] if c["counts"] != counts[c["fips"]]]
check("county counts match an independent point-in-county recount", not wrong, ", ".join(wrong[:5]))

# Hex counts (the legend) add up to the same records.
totals = [sum(col) for col in zip(*data["counts"]["hexes"].values())]
check("hex counts add up to the species totals", totals == [len(raw[k]) for k in keys])

# Census figures.
population = {"21" + r["COUNTY"]: int(r["POPESTIMATE2025"])
              for r in csv.DictReader(io.StringIO((RAW / "population.csv").read_text(encoding="latin-1")))
              if r["STATE"] == "21" and r["SUMLEV"] == "050"}
properties = [f["properties"] for f in data["counties"]["features"]]
check("county populations match the Census estimates", all(p["population"] == population[p["fips"]] for p in properties))
check("county land areas match the Census outlines",
      all(p["landSqMi"] == round(census[p["fips"]][2] / 2_589_988.11) for p in properties))

# The one figure typed in by hand.
source = (ROOT / "src" / "content" / "species.ts").read_text(encoding="utf-8")
check("Division of Forestry emerald ash borer figure is 105",
      re.search(r"KDF_EAB_COUNTIES = (\d+)", source).group(1) == "105", "verified by reading the 2024 report")


def expected():
    """What each county panel should show."""
    records = {f: sum(c) for f, c in counts.items()}
    species = {f: sum(x > 0 for x in c) for f, c in counts.items()}
    elevation = {}
    for _, _, county, metres in data["hexes"]["hexes"]:
        elevation.setdefault(properties[county]["fips"], []).append(metres)

    def place(table, f):
        number = 1 + sum(v > table[f] for v in table.values())
        tail = "th" if 11 <= number % 100 <= 13 else {1: "st", 2: "nd", 3: "rd"}.get(number % 10, "th")
        tied = "Tied " if list(table.values()).count(table[f]) > 1 else ""
        return f"{tied}{number}{tail}" if table[f] else "—"

    return {f: {
        "facts": [f"{population[f]:,}", f"{round(census[f][2] / 2_589_988.11):,} sq mi",
                  f"{int(sum(elevation[f]) / len(elevation[f]) * 3.28084 + 0.5):,} ft",
                  f"{records[f]:,}", f"{species[f]} of {len(keys)}"],
        "ranks": [place(records, f), place(species, f)],
        "bars": sorted(f"{s['commonName']}={f'{n:,}' if n else 'no record'}"
                       for s, n in zip(data["counts"]["species"], counts[f])),
    } for f in fips}


parser = argparse.ArgumentParser()
parser.add_argument("--expected", type=Path)
args = parser.parse_args()
if args.expected:
    args.expected.write_text(json.dumps(expected()), encoding="utf-8")
print(f"{failures} failed")
raise SystemExit(failures > 0)
