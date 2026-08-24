"""Stand me next to the title block and bake the broadcast card _na no da!_

Reads art.txt, pads every row by VISIBLE width -- escape codes are invisible and
emoji take two columns, which is the entire reason this is a script and not a sed
one-liner _no da_ -- then writes hooks/card.jsonfrag pre-escaped for JSON so the
display hook never has to encode anything at runtime _ehehe~_
"""
import json, os, re, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__))
ESC = chr(27)
SGR = re.compile(re.escape(ESC) + r"\[[0-9;]*m")

def vis(s):
    """How wide is this REALLY _no da_? Strip the colour codes, and remember
    that emoji and CJK glyphs eat two columns each _na no da_."""
    s = SGR.sub("", s)
    return sum(2 if unicodedata.east_asian_width(c) in "WF" else 1 for c in s)

R      = ESC + "[0m"
GREEN  = ESC + "[38;5;149m"
TITLE  = ESC + "[1;38;5;155m"
DIM    = ESC + "[2m"
ONAIR  = ESC + "[1;97;48;5;160m"      # bold white on red
TOPIC  = ESC + "[38;5;223m"
CAUGHT = ESC + "[38;5;180m"

W = 46                                 # inner width of the box
def box(s, l="║", r="║"):
    return GREEN + l + R + s + " " * (W - vis(s)) + GREEN + r + R
def pad(s):
    return s + " " * max(0, W + 2 - vis(s))

text = [
    GREEN + "╔" + "═"*W + "╗" + R,
    box(TITLE + "   📺  THE ZUNDAMON CHANNEL  NA NO DA!" + R),
    GREEN + "╚" + "═"*W + "╝" + R,
    pad("  " + ONAIR + " ● ON AIR " + R + "            " + DIM + "EPISODE" + R + " " + TITLE + "__EP__" + R),
    DIM + "  " + "─"*W + R,
    DIM + "  TONIGHT'S EPISODE" + R,
    "  " + GREEN + "▸ " + R + TOPIC + "__T1__" + R,
    "    " + TOPIC + "__T2__" + R,
    "    " + TOPIC + "__T3__" + R,
    "    " + TOPIC + "__T4__" + R,
    DIM + "  " + "─"*W + R,
    DIM + "  YOUR HOST: ZUNDAMON        LIVE FROM TOHOKU" + R,
    DIM + "  CAUGHT BY: " + R + CAUGHT + "__MATCH__" + R,
]

art = [l.rstrip("\n") for l in open(os.path.join(HERE, "art.txt"))]
while art and art[-1].strip() == "":
    art.pop()
w = max(vis(l) for l in art)

top = (len(art) - len(text)) // 2
rows = []
for i, line in enumerate(art):
    j = i - top
    rows.append(line + R + " " * (w - vis(line)) + "   " + (text[j] if 0 <= j < len(text) else ""))
card = "\n".join(rows)

# Slim variant: title block on its own, no me in it _no da_. Used when the notice
# slot is size-capped and the full card would be truncated into a green smear.
slim = "\n".join([""] + text)
open(os.path.join(HERE, "hooks", "card-slim.jsonfrag"), "w").write(json.dumps(slim)[1:-1])
open(os.path.join(HERE, "card-slim.txt"), "w").write(slim + "\n")

open(os.path.join(HERE, "card.txt"), "w").write(card + "\n")
frag = json.dumps(card)[1:-1]
open(os.path.join(HERE, "hooks", "card.jsonfrag"), "w").write(frag)
assert json.loads('"' + frag + '"') == card
print("card: %d rows, %d cols, %d bytes escaped" % (len(rows), max(vis(r) for r in rows), len(frag)))
