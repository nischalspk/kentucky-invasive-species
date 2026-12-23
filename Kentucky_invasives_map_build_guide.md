# Build guide: Kentucky invasive species strategy map

Goal: a full-screen, game-style map of Kentucky, inspired by the presentation of https://karpathy.ai/usaciv/.
Use it as a reference for layout and interaction only. Draw your own icons, colors and artwork.

## How to use this guide
1. Make an empty folder, `ky-invasives-map`.
2. Copy this file and `ky_county_records.csv` into it.
3. Open Claude Code in that folder.
4. Paste the prompts below one at a time. Check the result in the browser before the next one.

## What makes the reference work
| Element | Reference | Your version |
|---|---|---|
| Base map | Full-screen hex tiles with terrain, rivers, state borders | Kentucky hexes with elevation, rivers, lakes, county borders |
| Top bar | National totals, search, Share, Almanac | Total records, species count, counties with records, search, Share, Field guide |
| Map labels | City banners with population | City or county-seat banners with number of species recorded |
| Icons | Resources on tiles | One icon per species |
| Lenses | Terrain, Population, Income, Degrees | Terrain, All species, one lens per species |
| Legend | Scale with histogram; hover to filter | Same, for records per hex |
| Side panel | State facts, rankings, bar charts | County facts, rank among 120 counties, species bars, photos, What can you do? |
| Minimap | Bottom left, current view | Same |
| Almanac | Pop-up with About, Lenses, Sources | Field guide: species, What can you do?, Sources, data limits |
| Controls | Drag, zoom, keyboard, shareable address | Same |

## Project rules (paste first)
```
Read Kentucky_invasives_map_build_guide.md. We are building it in phases.
Rules:
- Stack: Vite + TypeScript, HTML Canvas for the map, plain HTML/CSS for panels, d3-geo for projection. Python scripts in scripts/ for data.
- Static site only, deployable to GitHub Pages. No server, no API keys.
- Every number shown must come from a data file with a listed source. Never invent data.
- Original artwork only. Do not copy assets or code from karpathy.ai.
- After each phase, run it, take a screenshot, fix what looks wrong, then stop and tell me what to check.
Propose a folder structure and plan before writing code.
```

## Phase 1: data
```
Write scripts/build_data.py that produces compact files in public/data/:
1. Kentucky county boundaries (Census cartographic boundary files).
2. A hex grid over Kentucky in an equal-area projection (EPSG:5070), hexes about 5 km corner to corner. Each hex gets its county and mean elevation (USGS 3DEP or AWS Terrain Tiles).
3. Major rivers and lakes (USGS National Hydrography Dataset or Natural Earth).
4. GBIF occurrence points inside Kentucky (gadmGid=USA.18_1) with coordinates, year, license and record ID for: Pueraria montana, Lonicera maackii, Pyrus calleryana, Microstegium vimineum, Agrilus planipennis, Adelges tsugae, Lycorma delicatula, Hypophthalmichthys molitrix, Dreissena polymorpha.
5. Count records per hex and per county for each species.
Compare county totals with ky_county_records.csv and report differences.
```

## Phase 2: the map
```
Draw a full-screen hex map on canvas: terrain colors from elevation, water, county borders, county names.
Add drag to pan, scroll and double-click to zoom, arrow keys, and a minimap bottom left.
Visual style: dark navy interface, thin gold borders, serif small caps for titles, clean sans for numbers. Keep it smooth at 60 fps.
```

## Phase 3: lenses and legend
```
Add a bottom toolbar of lenses: Terrain, All species (number of species per hex), and one per species (records per hex).
Each lens has a legend card with a color scale (logarithmic for counts), a small histogram, a one-line explanation and the source. Hovering a legend range highlights only those hexes.
Hexes with no record must look different from low counts.
```

## Phase 4: panels, search, guide
```
Add:
- Top bar with statewide totals, search for counties and cities ("/" focuses it), Share and Field guide buttons.
- Banners for major cities.
- Click a county to open a right side panel: records per species as bars, rank among 120 counties, and What can you do?
- Field guide pop-up: species pages with photos and credits, reporting contacts, sources, data limits.
- Put the lens, selected county and view in the address so links can be shared. Esc closes panels.
```

## Phase 5: polish and publish
```
Make it work on phones, add keyboard focus states and a colorblind-safe palette, check every number against the data files, then deploy to GitHub Pages and give me the link.
```

## Content to keep accurate
**Report sightings**
- Insects and plant pests: ReportAPest@uky.edu, or https://ose.uky.edu/report-a-pest
- Water species: info.center@ky.gov
- Forest health: Kentucky Division of Forestry, 502-564-4496
- Any species: https://www.eddmaps.org/

**Data limits to show on the site**
- A record is one report, not one organism or an infested area.
- No record does not mean the species is absent. Public data shows emerald ash borer in 21 counties; the Kentucky Division of Forestry's 2024 report lists 105.
- Some species' coordinates are deliberately blurred by data providers, so a hex location can be approximate.

**Photos:** use CC0 or CC BY images and show the photographer and license under each.

## Tips
- Ask for one change at a time and attach a screenshot of what you want fixed.
- Commit after each phase so you can go back.
- Build Phase 2 well before adding icons and effects. The map is most of the impression.
