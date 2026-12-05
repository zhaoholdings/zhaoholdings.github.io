"""Writes public/favicon.svg: a lowercase "d" in Newsreader, bone on ink.

The glyph is taken from the font's own outline as an SVG path, so the icon
needs no font. Run once; then `npm run icons` rasterises it.
Needs: pip install fonttools brotli
"""
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen

SIZE = 512          # viewBox
GLYPH_H = 0.60      # glyph height as a share of the icon
INK, BONE = "#090909", "#EAE8E2"

font = instancer.instantiateVariableFont(TTFont("public/fonts/newsreader.woff2"), {"wght": 400, "opsz": 24})
gs = font.getGlyphSet()
name = font.getBestCmap()[ord("d")]

bp = BoundsPen(gs); gs[name].draw(bp)
xmin, ymin, xmax, ymax = bp.bounds
scale = SIZE * GLYPH_H / (ymax - ymin)
# Centre the glyph's bounding box; font units are y-up, SVG is y-down.
tx = SIZE / 2 - (xmin + xmax) / 2 * scale
ty = SIZE / 2 + (ymin + ymax) / 2 * scale

pen = SVGPathPen(gs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
gs[name].draw(pen)

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}">
  <rect width="{SIZE}" height="{SIZE}" fill="{INK}"/>
  <path fill="{BONE}" transform="translate({tx:.2f} {ty:.2f}) scale({scale:.5f} {-scale:.5f})" d="{pen.getCommands()}"/>
</svg>
'''
open("public/favicon.svg", "w").write(svg)
print("public/favicon.svg", len(svg), "bytes")
