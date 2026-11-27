"""Make fixed-width before/after previews and report screenshot color statistics."""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageStat

round_name = sys.argv[1]
baseline = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("cook/refs")
stills = Path("cook/stills") / round_name
output = Path("cook/compare") / round_name
output.mkdir(parents=True, exist_ok=True)
font = ImageFont.load_default(size=15)
padding = 12
baseline_label = "Previous Taskora" if baseline.parent.name == "stills" else "Original app"


def save_pair(path, left, right, labels, size):
    width, height = size
    sheet = Image.new("RGB", (width * 2 + padding * 3, height + 52), "#eaece7")
    draw = ImageDraw.Draw(sheet)
    for index, (label, picture) in enumerate(zip(labels, (left, right))):
        x = padding + index * (width + padding)
        draw.text((x, 10), label, fill="#202624", font=font)
        preview = ImageOps.contain(picture, size, Image.Resampling.LANCZOS)
        sheet.paste(preview, (x + (width - preview.width) // 2, 36 + (height - preview.height) // 2))
    sheet.save(path, quality=90, optimize=True)

for after_path in sorted(stills.glob("S*.png")):
    before_path = baseline / after_path.name
    if not before_path.exists():
        continue
    before = Image.open(before_path).convert("RGB")
    after = Image.open(after_path).convert("RGB")
    if after_path.stem == "S03" and before.width == after.width and before.height > after.height:
        before = before.crop((0, before.height - after.height, before.width, before.height))
    elif "--brilliant" in sys.argv[3:] and before.width == after.width and before.height > after.height:
        before = before.crop((0, 0, before.width, after.height))
    assert before.size == after.size
    colors = [ImageStat.Stat(image.convert("HSV")).mean for image in (before, after)]
    print(f"{after_path.stem}: saturation {colors[0][1]/255:.3f} → {colors[1][1]/255:.3f}, brightness {colors[0][2]/255:.3f} → {colors[1][2]/255:.3f}")
    width = min(after.width, 740)
    height = round(after.height * width / after.width)
    save_pair(output / f"{after_path.stem}.jpg", before, after, (baseline_label, "Redesigned Taskora"), (width, height))

if "--awwwards" in sys.argv[3:]:
    reference_folder = Path("cook/refs/awwwards")
    references = {
        "S01": ("R02.png", "Elevate Homescriptions · Display typography", None),
        "S02": ("R01.png", "DC Carpentry & Construction · Working photography", None),
        "S04": ("R03.jpg", "Woday · Navigation and work panes", (225, 820, 1375, 1200)),
        "S05": ("R04.png", "Kivo · Modular information and action colour", None),
    }
elif "--brilliant" in sys.argv[3:]:
    reference_folder = Path("cook/refs/brilliant")
    references = {
        "S01": ("landing.png", "Brilliant · Display typography and graphic accents", None),
        "S02": ("mobile.png", "Brilliant · Rounded media and copy", None),
        "S04": ("courses.png", "Brilliant · Rounded content groups", None),
    }
else:
    references = {}

for shot, (filename, label, crop) in references.items():
    reference = Image.open(reference_folder / filename).convert("RGB")
    if crop:
        reference = reference.crop(crop)
    after = Image.open(stills / f"{shot}.png").convert("RGB")
    save_pair(output / f"{shot}-reference.jpg", reference, after, (label, "Taskora"), (740, 540))
