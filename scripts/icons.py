"""app icons and splash from assets/icon.svg (the light icon): asteroid 22 kalliope and its moon linus. dark and tinted
swap the colours, splash = the dark drawing without background or stars.
docker run --rm -v "$PWD:/app" -w /app python:3.14-slim sh -c "apt-get -qq update && apt-get -qq install -y libcairo2 >/dev/null && pip -q install cairosvg && python scripts/icons.py" """
import re

import cairosvg

LIGHT = open("assets/icon.svg").read()
COLORS = ["#22364D", "#101B29", "#F6F3EF", "#5E93C4", "#3B6C9C"]


def variant(*colors):
    swap = dict(zip(COLORS, colors))
    return re.sub("|".join(COLORS), lambda m: swap[m[0]], LIGHT)


dark = variant("#242428", "#0E0E10", "#CFE2F5", "#5E93C4", "#35608A")
out = {
    "icon.png": (LIGHT, 1024),
    "icon-dark.png": (dark, 1024),
    "icon-tinted.png": (variant("#000000", "#000000", "#F2F2F2", "#9A9A9A", "#626262"), 1024),
    "splash.png": (re.sub(r'<rect .*/>\n|<g id="stars".*</g>\n', "", dark), 512),
}
for name, (svg, size) in out.items():
    cairosvg.svg2png(bytestring=svg.encode(), write_to=f"assets/{name}", output_width=size, output_height=size)
