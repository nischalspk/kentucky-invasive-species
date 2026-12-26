# Kentucky Invasive Species Map

A full-screen hex map of 35 invasive species recorded in Kentucky, with county
panels, a field guide and shareable links. It is a static site: no server and no
API keys.

**Live site:** https://nischalspk.github.io/kentucky-invasive-species/

![Demo of the map](docs/demo.gif)

[Watch the demo as an MP4](docs/demo.mp4)

| All species | Plants and a county panel |
| --- | --- |
| ![All species](docs/screenshots/01-all-species.png) | ![Plants lens with the Fayette County panel](docs/screenshots/02-plants-county.png) |
| **Aquatic species** | **Terrain** |
| ![Aquatic lens](docs/screenshots/03-aquatic.png) | ![Terrain lens](docs/screenshots/04-terrain.png) |
| **Field guide** | **Phone** |
| ![Field guide](docs/screenshots/05-field-guide.png) | <img src="docs/screenshots/06-phone.png" alt="Phone layout" width="240"> |

## Read the numbers with care

- A record is one report, not one organism or an infested area.
- No record does not mean a species is absent.
- Counts and county ranks follow where people look and which agencies publish.

## Run it

    npm install
    npm run dev

## Rebuild and check the data

    pip install -r scripts/requirements.txt
    python -P scripts/build_data.py
    python -P scripts/audit_numbers.py
    python -P scripts/check_colors.py

`build_data.py` uses its cached downloads; add `--refresh` to fetch new ones.

## Sources and licences

- Occurrence records: [GBIF.org](https://www.gbif.org/occurrence/search?gadm_gid=USA.18_1).
  Each record keeps its publisher's licence (CC0, CC BY or CC BY-NC). CC BY-NC
  records are for non-commercial use only. Datasets and citations are listed in
  `public/data/sources.json` and in the site's field guide.
- Counties, places and population: U.S. Census Bureau.
- Elevation: Terrain Tiles on AWS (Mapzen;
  [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)).
- Rivers and lakes: USGS NHDPlus Version 2.1.
- Photos: CC0 or CC BY, credited under each photo and in `public/data/photos.json`.
- Species facts: cited with each entry in `src/content/species.ts`.

The layout was inspired by [usaciv](https://karpathy.ai/usaciv/); the code, icons
and artwork here are original.
