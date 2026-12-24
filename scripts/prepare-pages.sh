#!/bin/bash
# Regenerate web-only illustrations and archive thumbnails with cwebp.
set -eu
cd "$(dirname "$0")/../src/press/assets"
variant(){
  cwebp -quiet -m 4 -q "$3" -resize "$2" 0 "$1" -o "press/web-$4.webp"
}
variant press/sun-dial.webp 620 80 sun-dial
variant press/sol-pass.webp 760 82 sol-pass
variant press/cloud.webp 700 75 cloud
variant press/atlas-pass.webp 800 82 atlas-pass
variant press/fortuna-atlas.webp 960 79 fortuna-atlas
variant press/desk.webp 1152 74 desk
variant press/stationery.webp 740 78 stationery
variant press/envelope.webp 740 78 envelope
variant press/draw-atlas.webp 1120 75 draw-atlas
variant back.jpg 400 82 back
variant press/luna-natal.webp 480 80 luna-natal
variant press/night-vault.webp 1152 78 night-vault
variant press/night-shore.webp 1160 78 night-shore
variant annual.webp 600 78 annual
variant archive.webp 600 78 archive
variant letter.webp 600 78 letter
variant press/fortuna-book.webp 650 78 fortuna-book
for face in ../../../assets/art/*.webp; do
  cwebp -quiet -m 4 -q 76 -resize 176 0 "$face" -o "deck/thumb-${face##*/}"
done
