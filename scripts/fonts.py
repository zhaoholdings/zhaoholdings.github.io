"""One-off: subset the two OFL variable fonts the site uses.

Sources are the Fontsource packages (@fontsource-variable/newsreader and
@fontsource-variable/instrument-sans), which ship the Google Fonts files.
Run:  python3 scripts/fonts.py <newsreader-latin-opsz-normal.woff2> <instrument-sans-latin-wght-normal.woff2>
Needs:  pip install fonttools brotli
"""
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

# Basic Latin + the typographic punctuation the copy uses.
TEXT = "".join(chr(c) for c in range(0x20, 0x7F)) + "—–‘’“”·←→↗…éè"

def build(src, out, limits):
    font = TTFont(src)
    font = instancer.instantiateVariableFont(font, limits)
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["kern", "liga", "calt", "case", "lnum", "tnum", "ss01"]
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]  # keep copyright + licence
    opts.hinting = False
    opts.desubroutinize = True
    s = subset.Subsetter(opts)
    s.populate(text=TEXT)
    s.subset(font)
    font.flavor = "woff2"
    font.save(out)
    print(out)

build(sys.argv[1], "public/fonts/newsreader.woff2", {"wght": (300, 400)})
build(sys.argv[2], "public/fonts/instrument-sans.woff2", {"wght": (400, 600)})
