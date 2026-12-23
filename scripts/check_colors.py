"""Check that both colour scales stay in order of lightness for colour-blind readers.

    python -P scripts/check_colors.py

Simulation matrices: Machado, Oliveira and Fernandes (2009), severity 1.0.
"""
import re
from pathlib import Path

SIMULATE = {
    "normal": ((1, 0, 0), (0, 1, 0), (0, 0, 1)),
    "protan": ((0.152286, 1.052583, -0.204868), (0.114503, 0.786281, 0.099216), (-0.003882, -0.048116, 1.051998)),
    "deutan": ((0.367322, 0.860646, -0.227968), (0.280085, 0.672501, 0.047413), (-0.011820, 0.042940, 0.968881)),
    "tritan": ((1.255528, -0.076749, -0.178779), (-0.078411, 0.930809, 0.147602), (0.004733, 0.691367, 0.303900)),
}


def lightness(color, matrix):
    """OKLab lightness of a #rrggbb colour as seen through the matrix."""
    linear = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in linear]
    r, g, b = (min(1, max(0, sum(m * c for m, c in zip(row, linear)))) for row in matrix)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s


source = (Path(__file__).resolve().parent.parent / "src" / "lenses" / "lenses.ts").read_text(encoding="utf-8")
failed = False
for name in ("RAMP", "ELEVATION_COLORS"):
    colors = re.findall(r"#[0-9a-f]{6}", re.search(rf"const {name} = \[(.*?)\]", source).group(1))
    for vision, matrix in SIMULATE.items():
        values = [lightness(c, matrix) for c in colors]
        smallest = min(b - a for a, b in zip(values, values[1:]))
        failed |= smallest < 0.04
        print(f"{name:17} {vision:7} smallest lightness step {smallest:+.3f} {'ok' if smallest >= 0.04 else 'FAIL'}")
raise SystemExit(failed)
