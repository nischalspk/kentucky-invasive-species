# Phase 1 data report

GBIF records retrieved 2026-12-23.

## Built

- 120 counties, 6537 hexes (100 just outside the state line, added because they hold records)
- Hex mean elevation from 86 m to 1065 m
- 269 river lines, 106 lake and wide-river polygons

## Comparison with ky_county_records.csv

| Species | CSV records | Map records | CSV counties | Map counties | County values that differ |
|---|---|---|---|---|---|
| Kudzu | 143 | 143 | 44 | 44 | 2 |
| Amur honeysuckle | 2212 | 2212 | 97 | 97 | 4 |
| Callery pear | 455 | 455 | 84 | 84 | 0 |
| Japanese stiltgrass | 544 | 544 | 87 | 87 | 6 |
| Emerald ash borer | 51 | 51 | 21 | 21 | 0 |
| Hemlock woolly adelgid | 86 | 86 | 22 | 22 | 0 |
| Spotted lanternfly | 238 | 238 | 12 | 13 | 4 |
| Silver carp | 3819 | 3819 | 38 | 38 | 16 |
| Zebra mussel | 208 | 208 | 32 | 32 | 2 |

34 county/species values differ.

The map places each record with the Census county outlines it draws. Counting instead by the county name GBIF attaches to each record (GADM boundaries) leaves 0 values different from the CSV.

| County | Species | CSV | Map |
|---|---|---|---|
| Anderson | zebra_mussel | 0 | 1 |
| Boone | spotted_lanternfly | 92 | 91 |
| Boone | silver_carp | 28 | 26 |
| Breckinridge | silver_carp | 2352 | 2354 |
| Bullitt | silver_carp | 37 | 33 |
| Estill | amur_honeysuckle | 5 | 4 |
| Gallatin | spotted_lanternfly | 7 | 6 |
| Gallatin | silver_carp | 31 | 33 |
| Grayson | silver_carp | 10 | 8 |
| Hardin | silver_carp | 74 | 67 |
| Jefferson | silver_carp | 214 | 226 |
| Kenton | spotted_lanternfly | 73 | 74 |
| Laurel | japanese_stiltgrass | 7 | 6 |
| Livingston | silver_carp | 58 | 50 |
| Lyon | japanese_stiltgrass | 12 | 10 |
| Lyon | silver_carp | 44 | 47 |
| Madison | amur_honeysuckle | 191 | 192 |
| Marshall | silver_carp | 42 | 46 |
| McCreary | kudzu | 4 | 3 |
| Menifee | japanese_stiltgrass | 9 | 8 |
| Muhlenberg | silver_carp | 2 | 1 |
| Nelson | silver_carp | 4 | 3 |
| Nicholas | amur_honeysuckle | 5 | 6 |
| Ohio | silver_carp | 2 | 3 |
| Oldham | silver_carp | 24 | 21 |
| Owen | spotted_lanternfly | 0 | 1 |
| Powell | japanese_stiltgrass | 9 | 10 |
| Robertson | amur_honeysuckle | 7 | 6 |
| Trigg | japanese_stiltgrass | 36 | 38 |
| Trimble | silver_carp | 27 | 30 |
| Union | silver_carp | 15 | 16 |
| Whitley | kudzu | 8 | 9 |
| Whitley | japanese_stiltgrass | 11 | 12 |
| Woodford | zebra_mussel | 1 | 0 |

## Records outside every county outline

131 records fall just outside the Census outlines and were given the nearest county (farthest: 271 m).

## Where the records come from

| Species | Largest dataset | Share | Records with uncertainty over 5 km |
|---|---|---|---|
| Kudzu | iNaturalist Research-grade Observations | 90% | 16 |
| Amur honeysuckle | iNaturalist Research-grade Observations | 91% | 130 |
| Callery pear | iNaturalist Research-grade Observations | 92% | 40 |
| Japanese stiltgrass | iNaturalist Research-grade Observations | 95% | 35 |
| Emerald ash borer | iNaturalist Research-grade Observations | 100% | 5 |
| Hemlock woolly adelgid | iNaturalist Research-grade Observations | 99% | 12 |
| Spotted lanternfly | iNaturalist Research-grade Observations | 100% | 50 |
| Silver carp | USGS Nonindigenous Aquatic Species database | 99% | 0 |
| Zebra mussel | USGS Nonindigenous Aquatic Species database | 78% | 0 |
| Tree-of-heaven | iNaturalist Research-grade Observations | 90% | 39 |
| Garlic mustard | iNaturalist Research-grade Observations | 83% | 65 |
| Multiflora rose | iNaturalist Research-grade Observations | 95% | 96 |
| Oriental bittersweet | iNaturalist Research-grade Observations | 96% | 14 |
| Burning bush | iNaturalist Research-grade Observations | 72% | 31 |
| Japanese knotweed | iNaturalist Research-grade Observations | 90% | 15 |
| Chinese silvergrass | iNaturalist Research-grade Observations | 81% | 8 |
| Purple loosestrife | iNaturalist Research-grade Observations | 85% | 2 |
| Japanese honeysuckle | iNaturalist Research-grade Observations | 79% | 79 |
| Autumn olive | iNaturalist Research-grade Observations | 88% | 39 |
| Winter creeper | iNaturalist Research-grade Observations | 98% | 115 |
| Poison hemlock | iNaturalist Research-grade Observations | 94% | 43 |
| Chinese privet | iNaturalist Research-grade Observations | 69% | 16 |
| Sericea lespedeza | iNaturalist Research-grade Observations | 95% | 41 |
| Japanese beetle | iNaturalist Research-grade Observations | 77% | 140 |
| Brown marmorated stink bug | iNaturalist Research-grade Observations | 99% | 106 |
| Feral hog | iNaturalist Research-grade Observations | 83% | 1 |
| Mute swan | EOD – eBird Observation Dataset | 97% | 5 |
| Bighead carp | USGS Nonindigenous Aquatic Species database | 98% | 0 |
| Grass carp | USGS Nonindigenous Aquatic Species database | 94% | 3 |
| Black carp | USGS Nonindigenous Aquatic Species database | 94% | 0 |
| Hydrilla | USGS Nonindigenous Aquatic Species database | 69% | 0 |
| Curly-leaf pondweed | iNaturalist Research-grade Observations | 79% | 1 |
| Eurasian watermilfoil | iNaturalist Research-grade Observations | 72% | 1 |
| Giant salvinia | iNaturalist Research-grade Observations | 100% | 0 |
| Asian clam | iNaturalist Research-grade Observations | 41% | 22 |

## Silver carp in Breckinridge County

- 2354 of 2354: USGS Nonindigenous Aquatic Species database (2015-2024; 2255 distinct locations)
