"""Fetch the field guide photos: CC0 or CC BY only, from research-grade iNaturalist observations.

    python -P scripts/fetch_photos.py --candidates   # contact sheets to choose from, in data_raw/photos/
    python -P scripts/fetch_photos.py                # download the chosen photos and write photos.json
"""
import argparse
import io
import json
import time
from pathlib import Path

import requests
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data_raw" / "photos"
OUT = ROOT / "public" / "photos"
API = "https://api.inaturalist.org/v1"
LICENSES = {"cc0": ("CC0", "https://creativecommons.org/publicdomain/zero/1.0/"),
            "cc-by": ("CC BY", "https://creativecommons.org/licenses/by/4.0/")}

SPECIES = {
    "kudzu": "Pueraria montana",
    "amur_honeysuckle": "Lonicera maackii",
    "callery_pear": "Pyrus calleryana",
    "japanese_stiltgrass": "Microstegium vimineum",
    "emerald_ash_borer": "Agrilus planipennis",
    "hemlock_woolly_adelgid": "Adelges tsugae",
    "spotted_lanternfly": "Lycorma delicatula",
    "silver_carp": "Hypophthalmichthys molitrix",
    "zebra_mussel": "Dreissena polymorpha",
    "tree_of_heaven": "Ailanthus altissima",
    "garlic_mustard": "Alliaria petiolata",
    "multiflora_rose": "Rosa multiflora",
    "oriental_bittersweet": "Celastrus orbiculatus",
    "burning_bush": "Euonymus alatus",
    "japanese_knotweed": "Reynoutria japonica",
    "chinese_silvergrass": "Miscanthus sinensis",
    "purple_loosestrife": "Lythrum salicaria",
    "japanese_honeysuckle": "Lonicera japonica",
    "autumn_olive": "Elaeagnus umbellata",
    "winter_creeper": "Euonymus fortunei",
    "poison_hemlock": "Conium maculatum",
    "chinese_privet": "Ligustrum sinense",
    "sericea_lespedeza": "Lespedeza cuneata",
    "japanese_beetle": "Popillia japonica",
    "stink_bug": "Halyomorpha halys",
    "feral_hog": "Sus scrofa",
    "mute_swan": "Cygnus olor",
    "bighead_carp": "Hypophthalmichthys nobilis",
    "grass_carp": "Ctenopharyngodon idella",
    "black_carp": "Mylopharyngodon piceus",
    "hydrilla": "Hydrilla verticillata",
    "curlyleaf_pondweed": "Potamogeton crispus",
    "eurasian_watermilfoil": "Myriophyllum spicatum",
    "giant_salvinia": "Salvinia molesta",
    "asian_clam": "Corbicula fluminea",
}

# (observation id, photo id), chosen by eye from the candidate sheets.
CHOSEN: dict[str, tuple[int, int]] = {
    "kudzu": (221937027, 393080429),
    "amur_honeysuckle": (133840566, 228038281),
    "callery_pear": (150447412, 259422147),
    "japanese_stiltgrass": (94000904, 155875034),
    "emerald_ash_borer": (130125215, 221240011),
    "hemlock_woolly_adelgid": (40821229, 64712829),
    "spotted_lanternfly": (382565728, 700118389),
    "silver_carp": (57797084, 92221365),
    "zebra_mussel": (49789766, 79047844),
    "tree_of_heaven": (98275490, 163586049),
    "garlic_mustard": (21670658, 33553285),
    "multiflora_rose": (358644334, 654278277),
    "oriental_bittersweet": (412329299, 758688534),
    "burning_bush": (396223456, 726612974),
    "japanese_knotweed": (308060601, 555738257),
    "chinese_silvergrass": (187113714, 327154917),
    "purple_loosestrife": (30824089, 48180816),
    "japanese_honeysuckle": (6374044, 8043470),
    "autumn_olive": (154352620, 266693294),
    "winter_creeper": (303528568, 547088117),
    "poison_hemlock": (163427401, 282662969),
    "chinese_privet": (79489989, 130202496),
    "sericea_lespedeza": (309855488, 559180342),
    "japanese_beetle": (374816668, 685138781),
    "stink_bug": (240316467, 428135569),
    "feral_hog": (22481962, 34825790),
    "mute_swan": (332589646, 603624738),
    "bighead_carp": (79596338, 130386384),
    "grass_carp": (115404853, 194777649),
    "hydrilla": (34393232, 54124580),
    "curlyleaf_pondweed": (287209681, 516406246),
    "eurasian_watermilfoil": (295613361, 532193498),
    "giant_salvinia": (20404785, 31507403),
    "asian_clam": (391978900, 718292099),
}

session = requests.Session()
session.headers["User-Agent"] = "ky-map-data-build"


def get(url, **params):
    for attempt in range(4):
        response = session.get(url, params=params, timeout=60)
        if response.ok:
            time.sleep(1)  # iNaturalist asks for about one request a second
            return response
        time.sleep(5 * (attempt + 1))
    response.raise_for_status()


def image(photo, size):
    return Image.open(io.BytesIO(get(photo["url"].replace("square", size)).content)).convert("RGB")


def candidates(count=8):
    RAW.mkdir(parents=True, exist_ok=True)
    listing = {}
    for key, name in SPECIES.items():
        if key in CHOSEN:
            continue
        found = []
        # Kentucky first, then the rest of the United States.
        for place in (26, 1):
            results = get(f"{API}/observations", taxon_name=name, place_id=place, photo_license="cc0,cc-by",
                          quality_grade="research", order_by="votes", per_page=20).json()["results"]
            for obs in results:
                photo = next((p for p in obs["photos"] if p["license_code"] in LICENSES), None)
                if photo and len(found) < count and all(f[0] != obs["id"] for f in found):
                    found.append((obs["id"], photo["id"], photo))
        listing[key] = [f[:2] for f in found]
        sheet = Image.new("RGB", (1200, 2 * 300), "white")
        for i, (_, _, photo) in enumerate(found):
            thumb = image(photo, "small")
            thumb.thumbnail((300, 300))
            sheet.paste(thumb, ((i % 4) * 300, (i // 4) * 300))
            ImageDraw.Draw(sheet).text(((i % 4) * 300 + 6, (i // 4) * 300 + 4), str(i), fill="yellow")
        sheet.save(RAW / f"{key}.jpg")
        print(key, len(found))
    (RAW / "candidates.json").write_text(json.dumps(listing))


def download():
    OUT.mkdir(parents=True, exist_ok=True)
    meta = {}
    for key, (observation_id, photo_id) in CHOSEN.items():
        obs = get(f"{API}/observations/{observation_id}").json()["results"][0]
        photo = next(p for p in obs["photos"] if p["id"] == photo_id)
        picture = image(photo, "large")
        picture.thumbnail((900, 900))
        picture.save(OUT / f"{key}.jpg", quality=82, optimize=True)
        license_name, license_url = LICENSES[photo["license_code"]]
        meta[key] = {"file": f"photos/{key}.jpg", "author": obs["user"]["name"] or obs["user"]["login"],
                     "license": license_name, "licenseUrl": license_url,
                     "source": f"https://www.inaturalist.org/observations/{observation_id}"}
        print(key, meta[key]["author"], license_name)
    (ROOT / "public" / "data" / "photos.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidates", action="store_true")
    candidates() if parser.parse_args().candidates else download()
