#!/usr/bin/env python3
"""Apply the one Glow grade to every catalogue image.

Reads images-raw/*.jpg, writes public/images/*.jpg. See photography.md
for the direction this implements.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "images-raw"
OUT = ROOT / "public" / "images"

WB = np.array([1.045, 1.000, 0.885], dtype=np.float32)
OVERLAY = np.array([255.0, 236.0, 214.0], dtype=np.float32) / 255.0
OVERLAY_ALPHA = 0.06


def grade(path_in: Path, path_out: Path) -> None:
    im = Image.open(path_in).convert("RGB")
    x = np.asarray(im, dtype=np.float32) / 255.0

    x = x * WB                                     # white balance
    x = np.clip(x, 0.0, 1.0)

    x = x * (1.0 - 0.06) + 0.030                   # shadow lift
    x = 1.0 - np.power(1.0 - np.clip(x, 0.0, 1.0), 1.18)   # highlight rolloff
    x = 0.5 + (x - 0.5) * 0.92                     # contrast

    x = x * (1.0 - OVERLAY_ALPHA) + OVERLAY * OVERLAY_ALPHA   # warm overlay

    grey = x.mean(axis=2, keepdims=True)
    x = grey + (x - grey) * 0.94                   # saturation trim

    x = np.clip(x, 0.0, 1.0)
    Image.fromarray((x * 255.0 + 0.5).astype(np.uint8)).save(
        path_out, "JPEG", quality=92, subsampling=1, optimize=True
    )


def main() -> int:
    files = sorted(RAW.glob("*.jpg"))
    if not files:
        print(f"no raw files in {RAW}", file=sys.stderr)
        return 1
    for f in files:
        grade(f, OUT / f.name)
    print(f"graded {len(files)} images from {RAW} into {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
