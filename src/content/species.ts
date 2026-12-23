/**
 * Field guide text. Every statement is paraphrased from the pages listed with it;
 * add a source before adding a fact.
 */
export interface Source {
  name: string;
  url: string;
}

export type ReportKind = "pest" | "forest" | "water" | "wildlife";

export type Category = "plants" | "insects" | "animals" | "aquatic";

export const CATEGORIES: { id: Category; name: string }[] = [
  { id: "plants", name: "Plants" },
  { id: "insects", name: "Insects" },
  { id: "animals", name: "Land animals" },
  { id: "aquatic", name: "Aquatic" },
];

export interface SpeciesInfo {
  category: Category;
  group: string;
  /** Left out where no source read for this entry states it. */
  nativeTo?: string;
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

const KDF_PLANTS: Source = {
  name: "Kentucky Division of Forestry, Invasive Plant Threats",
  url: "https://eec.ky.gov/Natural-Resources/Forestry/forest-health/Pages/Invasive-Plant-Threats.aspx",
};
const KY_EPPC: Source = { name: "Kentucky Exotic Pest Plant Council list", url: "https://www.se-eppc.org/ky/list.htm" };
const KDFWR_AIS: Source = {
  name: "Kentucky Fish and Wildlife, Aquatic Invasive Species",
  url: "https://fw.ky.gov/Fish/Pages/Nuisance-Species-Plans.aspx",
};
const KY_LAND_PLAN: Source = {
  name: "Kentucky Terrestrial Nuisance Species Plan",
  url: "https://fw.ky.gov/More/Documents/KYTerrestrialNuisanceSpeciesPlan.pdf",
};

/** Counties with confirmed emerald ash borer, as stated in KDF_REPORT. */
export const KDF_EAB_COUNTIES = 105;

export const SPECIES: Record<string, SpeciesInfo> = {
  kudzu: {
    category: "plants",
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
    category: "plants",
    group: "Shrub",
    nativeTo: "Northern China, Korea and parts of Japan",
    about:
      "Introduced in 1897 and later promoted for conservation and wildlife. A mature shrub can produce more than a million red seeds, which songbirds spread. All shrub-sized honeysuckles here are exotic and invasive.",
    report: ["pest"],
    sources: [ukForestry("bush_honeysuckle")],
  },
  callery_pear: {
    category: "plants",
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
    category: "plants",
    group: "Grass",
    nativeTo: "Japan, Korea, China, Malaysia and India",
    about:
      "A sprawling annual grass of disturbed ground, first reported in the United States in Knoxville, Tennessee, in 1919. It flowers in late summer, and its many small seeds float and move with wildlife.",
    report: ["pest"],
    sources: [ukForestry("jap_stilt_grass")],
  },
  emerald_ash_borer: {
    category: "insects",
    group: "Beetle",
    nativeTo: "Eastern Russia, northern China, Japan and Korea",
    about:
      "Found in the United States in 2002 and confirmed in Kentucky in 2009. Infested ash trees lose most of their canopy within two years and die within three to four.",
    action: "Do not move firewood: carrying infested wood spreads the beetle.",
    report: ["pest", "forest"],
    sources: [nisic("terrestrial/invertebrates/emerald-ash-borer"), KDF_REPORT],
  },
  hemlock_woolly_adelgid: {
    category: "insects",
    group: "Sap-feeding insect",
    nativeTo: "Japan",
    about:
      "Looks like tiny cotton balls on hemlock needles and can kill the tree. Found in Kentucky in 2006; about 98% of the state’s hemlocks are in its eastern third.",
    action: "The Division of Forestry treats hemlocks with insecticide and has released predatory beetles.",
    report: ["pest", "forest"],
    sources: [nisic("terrestrial/invertebrates/hemlock-woolly-adelgid"), KDF_REPORT],
  },
  spotted_lanternfly: {
    category: "insects",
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
    category: "aquatic",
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
    category: "aquatic",
    group: "Freshwater mussel",
    nativeTo: "Eurasia",
    about: "Arrived in 1988 in ships’ ballast water. It competes with native species and clogs pipes.",
    report: ["water"],
    sources: [nisic("aquatic/invertebrates/zebra-mussel")],
  },
  tree_of_heaven: {
    category: "plants",
    group: "Tree",
    nativeTo: "China",
    about:
      "Brought in as an ornamental in the late 1700s. It crowds out native species, and in towns it can damage pavement and building foundations.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/tree-heaven"), KY_EPPC],
  },
  garlic_mustard: {
    category: "plants",
    group: "Herb",
    nativeTo: "Europe",
    about:
      "Grown for food and medicine and first found in the United States in 1868. It enters forests through disturbances such as tree falls or trail building and soon dominates the ground cover.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/garlic-mustard"), KDF_PLANTS],
  },
  multiflora_rose: {
    category: "plants",
    group: "Shrub",
    nativeTo: "Eastern Asia",
    about:
      "Planted as an ornamental, for erosion control and as a living fence. It forms dense thickets that invade pastures and crowd out native plants.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/multiflora-rose"), KDF_PLANTS],
  },
  oriental_bittersweet: {
    category: "plants",
    group: "Vine",
    nativeTo: "Eastern Asia",
    about:
      "Introduced in the 1860s as an ornamental and for erosion control. It smothers plants, and its weight can uproot trees.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/oriental-bittersweet"), KDF_PLANTS],
  },
  burning_bush: {
    category: "plants",
    group: "Shrub",
    about:
      "Also called winged burning bush. Birds and other animals eat and spread its seeds, and it is now invading natural habitats.",
    report: ["pest"],
    sources: [KDF_PLANTS],
  },
  japanese_knotweed: {
    category: "plants",
    group: "Herb",
    nativeTo: "Asia",
    about:
      "Introduced as an ornamental in the late 1800s. It spreads quickly into dense thickets that exclude native species.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/japanese-knotweed"), KDF_PLANTS],
  },
  chinese_silvergrass: {
    category: "plants",
    group: "Grass",
    nativeTo: "Asia",
    about:
      "An ornamental grass that escapes old plantings to roadsides and forest edges and forms large infestations, especially after burning.",
    report: ["pest"],
    sources: [{ name: "Southeast Exotic Pest Plant Council manual", url: "https://www.se-eppc.org/manual/MISI.html" }, KDF_PLANTS],
  },
  purple_loosestrife: {
    category: "plants",
    group: "Wetland herb",
    nativeTo: "Eurasia",
    about:
      "Arrived in ships’ ballast and as an ornamental, and was established by the 1830s. It crowds out native plants and changes how wetlands work.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/purple-loosestrife"), KDF_PLANTS],
  },
  japanese_honeysuckle: {
    category: "plants",
    group: "Vine",
    nativeTo: "Eastern Asia",
    about:
      "Introduced in the 1800s as an ornamental. It crowds out native species.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/japanese-honeysuckle"), KY_EPPC],
  },
  autumn_olive: {
    category: "plants",
    group: "Shrub",
    nativeTo: "Asia",
    about:
      "Introduced in 1830 as an ornamental and later planted for wildlife habitat and erosion control. It displaces native species.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/autumn-olive"), KY_EPPC],
  },
  winter_creeper: {
    category: "plants",
    group: "Evergreen vine",
    nativeTo: "China",
    about:
      "Brought in as a landscape plant in the early 1900s and popular as ground cover. It spreads by side shoots and bird-carried seed, and outcompetes forest understory plants.",
    action: "Choose native ground covers such as wild ginger or Allegheny spurge instead.",
    report: ["pest"],
    sources: [{ name: "Kentucky’s Least Wanted Plant: wintercreeper", url: "https://bugwoodcloud.org/CDN/kyeppc/leastwanted/leastwanted_2002_wintercreeper.pdf" }],
  },
  poison_hemlock: {
    category: "plants",
    group: "Poisonous herb",
    nativeTo: "Europe",
    about:
      "Introduced in the 1800s as a garden plant. It is highly poisonous to people and livestock.",
    action: "Do not eat any part of it, and wear gloves and protective clothing if you work around it.",
    report: ["pest"],
    sources: [{ name: "National Park Service", url: "https://www.nps.gov/articles/poison-hemlock.htm" }, { name: "University of Minnesota Extension", url: "https://extension.umn.edu/identify-invasive-species/poison-hemlock" }, KY_EPPC],
  },
  chinese_privet: {
    category: "plants",
    group: "Shrub",
    nativeTo: "Asia",
    about:
      "Introduced as an ornamental in the 1800s. It forms dense thickets that displace native species.",
    report: ["pest"],
    sources: [nisic("terrestrial/plants/chinese-privet"), KY_EPPC],
  },
  sericea_lespedeza: {
    category: "plants",
    group: "Legume",
    nativeTo: "Asia",
    about:
      "Brought from Japan in 1896 to be tested as a crop, then used for forage, erosion control and wildlife plots. It threatens native grasslands.",
    report: ["pest"],
    sources: [{ name: "Southeast Exotic Pest Plant Council manual", url: "https://www.se-eppc.org/manual/LECU.html" }, KY_EPPC],
  },
  japanese_beetle: {
    category: "insects",
    group: "Beetle",
    nativeTo: "Japan",
    about:
      "First discovered in the United States in 1916. Adults feed on several hundred kinds of trees, shrubs, vines and crops, and the grubs eat grass roots.",
    report: ["pest"],
    sources: [nisic("terrestrial/invertebrates/japanese-beetle")],
  },
  stink_bug: {
    category: "insects",
    group: "True bug",
    nativeTo: "East Asia",
    about:
      "First confirmed in the United States in 2001, in Pennsylvania. It feeds on many plants, including fruit trees, ornamentals and some crops.",
    report: ["pest"],
    sources: [nisic("terrestrial/invertebrates/brown-marmorated-stink-bug")],
  },
  feral_hog: {
    category: "animals",
    group: "Mammal",
    nativeTo: "Eurasia",
    about:
      "Swine brought as food escaped or were released. They damage native plants and crops and compete with native species.",
    action: "Kentucky law prohibits releasing a pig into the wild, and importing or possessing wild or feral pigs.",
    report: ["wildlife"],
    sources: [nisic("terrestrial/vertebrates/wild-boar"), KY_LAND_PLAN, { name: "KRS 150.186", url: "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=40465" }],
  },
  mute_swan: {
    category: "animals",
    group: "Bird",
    about:
      "Brought in during the late 1800s and early 1900s for ornamental ponds. It competes with native waterfowl, destroys water plants and can be aggressive toward people.",
    action: "Keep your distance from nesting swans.",
    report: ["wildlife"],
    sources: [{ name: "USDA APHIS, Mute Swans", url: "https://www.aphis.usda.gov/sites/default/files/Mute-Swans-WDM-Technical-Series.pdf" }, KY_LAND_PLAN],
  },
  bighead_carp: {
    category: "aquatic",
    group: "Fish",
    nativeTo: "China",
    about:
      "Imported in 1973 for fish farming and plankton control. It may reduce native fish and mussels that rely on plankton.",
    report: ["water"],
    sources: [nisic("aquatic/fish-and-other-vertebrates/bighead-carp"), KDFWR_CARP],
  },
  grass_carp: {
    category: "aquatic",
    group: "Fish",
    nativeTo: "Eastern Asia",
    about:
      "Imported in 1963 for fish farming and control of growth in water. It competes with native fish and alters plant and animal communities. Kentucky restricts how it may be stocked for weed control.",
    report: ["water"],
    sources: [nisic("aquatic/fish-and-other-vertebrates/grass-carp"), KDFWR_AIS],
  },
  black_carp: {
    category: "aquatic",
    group: "Fish",
    nativeTo: "Asia",
    about:
      "First arrived in the early 1970s mixed in with grass carp. It is thought to threaten native mussels and snails, many of them endangered.",
    report: ["water"],
    sources: [nisic("aquatic/fish-and-other-vertebrates/black-carp"), KDFWR_AIS],
  },
  hydrilla: {
    category: "aquatic",
    group: "Water plant",
    nativeTo: "Eastern Hemisphere",
    about:
      "Arrived through the aquarium trade in the 1950s. It crowds out native plants and gets in the way of boating and irrigation.",
    action: "Clean, drain and dry boats and gear, and never release aquarium plants.",
    report: ["water"],
    sources: [nisic("aquatic/plants/hydrilla"), KDFWR_AIS],
  },
  curlyleaf_pondweed: {
    category: "aquatic",
    group: "Water plant",
    nativeTo: "Eurasia, Africa and Australia",
    about:
      "It can outcompete native water plants for light and space early in the growing season. Plant pieces can travel on boats and equipment.",
    report: ["water"],
    sources: [{ name: "USGS Nonindigenous Aquatic Species", url: "https://nas.er.usgs.gov/queries/FactSheet.aspx?SpeciesID=1134" }, KDFWR_AIS],
  },
  eurasian_watermilfoil: {
    category: "aquatic",
    group: "Water plant",
    nativeTo: "Europe, Asia and North Africa",
    about:
      "It forms thick mats in shallow water that block sunlight and crowd out native plants.",
    report: ["water"],
    sources: [nisic("aquatic/plants/eurasian-watermilfoil"), { name: "Kentucky Fish and Wildlife fact sheet", url: "https://fw.ky.gov/More/Documents/EurasionWaterMilfoil.pdf" }],
  },
  giant_salvinia: {
    category: "aquatic",
    group: "Floating fern",
    nativeTo: "Brazil",
    about:
      "It forms dense floating mats that block sunlight and lower oxygen. The first specimen in Kentucky Lake was found in 2025.",
    action: "If you see it, take a picture and call Kentucky Fish and Wildlife Fisheries, 1-800-858-1549.",
    report: ["water"],
    sources: [nisic("aquatic/plants/giant-salvinia"), KDFWR_AIS],
  },
  asian_clam: {
    category: "aquatic",
    group: "Freshwater clam",
    nativeTo: "Asia, Africa and Australia",
    about:
      "First found in the United States in 1938. It reproduces in large colonies that can clog waterways and pipes.",
    report: ["water"],
    sources: [nisic("aquatic/invertebrates/asian-clam")],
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
  wildlife: { label: "Wild animals (Fish and Wildlife)", text: "info.center@ky.gov", href: "mailto:info.center@ky.gov" },
  forest: { label: "Forest health (Division of Forestry)", text: "502-564-4496", href: "tel:+15025644496" },
  any: { label: "Any species", text: "EDDMapS.org", href: "https://www.eddmaps.org/" },
};
