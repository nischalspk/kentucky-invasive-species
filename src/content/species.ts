/**
 * Field guide text. Every statement is paraphrased from the pages listed with it;
 * add a source before adding a fact.
 */
export interface Source {
  name: string;
  url: string;
}

export type ReportKind = "pest" | "forest" | "water";

export interface SpeciesInfo {
  group: string;
  nativeTo: string;
  about: string;
  action?: string;
  report: ReportKind[];
  sources: Source[];
}

const NISIC = "National Invasive Species Information Center";
const nisic = (path: string): Source => ({ name: NISIC, url: `https://www.invasivespeciesinfo.gov/${path}` });
const ukForestry = (path: string): Source => ({
  name: "University of Kentucky Forestry",
  url: `https://forestry.mgcafe.uky.edu/${path}`,
});
export const KDF_REPORT: Source = {
  name: "Kentucky Division of Forestry, 2024 Forest Health Highlights",
  url: "https://eec.ky.gov/Natural-Resources/Forestry/Forest%20Health%20Information/FHH_2024_KDF.pdf",
};
const KDFWR_CARP: Source = {
  name: "Kentucky Department of Fish and Wildlife Resources",
  url: "https://fw.ky.gov/Fish/Pages/Invasive-Carp-Information.aspx",
};

/** Counties with confirmed emerald ash borer, as stated in KDF_REPORT. */
export const KDF_EAB_COUNTIES = 105;

export const SPECIES: Record<string, SpeciesInfo> = {
  kudzu: {
    group: "Vine",
    nativeTo: "China",
    about:
      "Brought to the United States in the late 1800s as an ornamental, later planted for forage and to hold soil. It can grow two inches a day and takes over forest edges, rights-of-way, old homesteads and stream banks.",
    action:
      "Mowing, hand pulling and burning usually fail because the roots and tubers resprout. Intensive grazing can weaken a small patch.",
    report: ["pest"],
    sources: [ukForestry("kudzu")],
  },
  amur_honeysuckle: {
    group: "Shrub",
    nativeTo: "Northern China, Korea and parts of Japan",
    about:
      "Introduced in 1897 and later promoted for conservation and wildlife. A mature shrub can produce more than a million red seeds, which songbirds spread. All shrub-sized honeysuckles here are exotic and invasive.",
    report: ["pest"],
    sources: [ukForestry("bush_honeysuckle")],
  },
  callery_pear: {
    group: "Tree",
    nativeTo: "East Asia",
    about:
      "First imported in 1908; the ‘Bradford’ cultivar was sold from 1961. Birds spread its fruit into fencerows, pastures, roadsides and forest edges, where it forms dense, thorny thickets.",
    action:
      "Treat the cut stump, or it resprouts from the stump and roots. County Extension offices have held Bradford Pear Bounty events that trade a free native tree for a cut one.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/callery-pear"), ukForestry("Bounty")],
  },
  japanese_stiltgrass: {
    group: "Grass",
    nativeTo: "Japan, Korea, China, Malaysia and India",
    about:
      "A sprawling annual grass of disturbed ground, first reported in the United States in Knoxville, Tennessee, in 1919. It flowers in late summer, and its many small seeds float and move with wildlife.",
    report: ["pest"],
    sources: [ukForestry("jap_stilt_grass")],
  },
  emerald_ash_borer: {
    group: "Beetle",
    nativeTo: "Eastern Russia, northern China, Japan and Korea",
    about:
      "Found in the United States in 2002 and confirmed in Kentucky in 2009. Infested ash trees lose most of their canopy within two years and die within three to four.",
    action: "Do not move firewood: carrying infested wood spreads the beetle.",
    report: ["pest", "forest"],
    sources: [nisic("terrestrial/invertebrates/emerald-ash-borer"), KDF_REPORT],
  },
  hemlock_woolly_adelgid: {
    group: "Sap-feeding insect",
    nativeTo: "Japan",
    about:
      "Looks like tiny cotton balls on hemlock needles and can kill the tree. Found in Kentucky in 2006; about 98% of the state’s hemlocks are in its eastern third.",
    action: "The Division of Forestry treats hemlocks with insecticide and has released predatory beetles.",
    report: ["pest", "forest"],
    sources: [nisic("terrestrial/invertebrates/hemlock-woolly-adelgid"), KDF_REPORT],
  },
  spotted_lanternfly: {
    group: "Planthopper",
    nativeTo: "China",
    about:
      "First detected in the United States in 2014. It threatens vineyards, fruit trees, ornamentals and timber.",
    action:
      "Look for egg masses like splats of concrete on bark, rocks, rusty metal, outdoor furniture and vehicles.",
    report: ["pest"],
    sources: [nisic("terrestrial/invertebrates/spotted-lanternfly"), KDF_REPORT],
  },
  silver_carp: {
    group: "Fish",
    nativeTo: "Eastern Asia",
    about:
      "Imported in 1973 for fish farming and plankton control. It competes with native fish and mussels for plankton, and leaps from the water when startled, which can injure boaters.",
    action:
      "If you catch one in a new area, photograph it and call Kentucky Fish and Wildlife: Joshua Tompkins, fisheries biologist, 270-226-4192.",
    report: ["water"],
    sources: [nisic("aquatic/fish-and-other-vertebrates/silver-carp"), KDFWR_CARP],
  },
  zebra_mussel: {
    group: "Freshwater mussel",
    nativeTo: "Eurasia",
    about: "Arrived in 1988 in ships’ ballast water. It competes with native species and clogs pipes.",
    report: ["water"],
    sources: [nisic("aquatic/invertebrates/zebra-mussel")],
  },
};

export interface Contact {
  label: string;
  text: string;
  href: string;
}

export const CONTACTS: Record<ReportKind | "any", Contact> = {
  pest: { label: "Insects and plant pests", text: "ReportAPest@uky.edu", href: "https://ose.uky.edu/report-a-pest" },
  water: { label: "Water species", text: "info.center@ky.gov", href: "mailto:info.center@ky.gov" },
  forest: { label: "Forest health (Division of Forestry)", text: "502-564-4496", href: "tel:+15025644496" },
  any: { label: "Any species", text: "EDDMapS.org", href: "https://www.eddmaps.org/" },
};
