#!/bin/bash
# Rebuild the broadcast card from the sprite sheet _na no da!_
# Needs imagemagick and chafa >= 1.14 _no da_.
set -e
cd "$(dirname "$0")"
SHEET=art/diagonal_characterchip_combine_all.gif

# 1. grab me out of the sheet -- top-right cell of the first frame _no da_
magick "$SHEET[0]" -coalesce +repage -crop 73x64+217+0 +repage -trim +repage /tmp/zc.png

# 2. Knock out ONLY the white that touches the edge _na no da!_ A global
#    -transparent white ALSO deletes my face, my skin and my shirt, because those
#    are nearly white too. Ehhhh?! I was a floating pair of eyes for a while there
#    _no da_. Flood fill in from the corners instead.
magick /tmp/zc.png -alpha set -fuzz 12% \
  -fill none -floodfill +0+0 white   -fill none -floodfill +52+0 white \
  -fill none -floodfill +0+56 white  -fill none -floodfill +52+56 white \
  +repage /tmp/zc-alpha.png

# 3. Sextants (Unicode 13, widely shipped) at native vertical resolution _no da_.
#    The sprite is 57px tall and sextants give 3 subpixel rows per cell, so 19
#    rows reproduces me 1:1 _na no da!_ Octants would be denser, but Unicode 16
#    fonts are rare and tofu boxes look terrible on television _ehehe~_
chafa -f symbols --colors=truecolor --symbols=sextant --fg-only \
      -t .4 -w 9 --color-space din99d -s 38x19 /tmp/zc-alpha.png > art.txt

python3 compose-card.py
