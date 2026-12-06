#!/usr/bin/env bash
# Launcher icons and splash screens for both Android apps, from the web app's icons. Run from the repo root after
# changing public/icon-512.png or public/icon-maskable-512.png: bash android/icons.sh
set -euo pipefail
BG='#0B0B0B'
for res in android/bundled/app/src/main/res android/twa/app/src/main/res; do
  [ -d "$res" ] || continue
  for d in mdpi:1 hdpi:1.5 xhdpi:2 xxhdpi:3 xxxhdpi:4; do
    n=${d%%:*}; s=${d##*:}; dir="$res/mipmap-$n"; mkdir -p "$dir"
    px() { python3 -c "print(round($1*$s))"; }
    l=$(px 48); f=$(px 108)
    # adaptive foreground: the maskable icon fills the 108dp canvas; Android shows its middle 72dp
    convert public/icon-maskable-512.png -resize "${f}x${f}" "$dir/ic_launcher_foreground.png"
    # older phones: a rounded square and a circle
    convert public/icon-512.png -resize "${l}x${l}" \( +clone -alpha extract -fill black -colorize 100 -fill white \
      -draw "roundrectangle 0,0,$((l-1)),$((l-1)),$((l/5)),$((l/5))" \) -alpha off -compose CopyOpacity -composite "$dir/ic_launcher.png"
    convert public/icon-maskable-512.png -resize "${l}x${l}" \( +clone -alpha extract -fill black -colorize 100 -fill white \
      -draw "circle $((l/2)),$((l/2)) $((l/2)),0" \) -alpha off -compose CopyOpacity -composite "$dir/ic_launcher_round.png"
  done
  mkdir -p "$res/values" "$res/mipmap-anydpi-v26"
  printf '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">%s</color>\n</resources>\n' "$BG" > "$res/values/ic_launcher_background.xml"
  for k in ic_launcher ic_launcher_round; do
    printf '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n' > "$res/mipmap-anydpi-v26/$k.xml"
  done
done
# the bundled app's old-style splash images (Android 11 and earlier): the wolf on the app's dark background
for f in android/bundled/app/src/main/res/drawable*/splash.png; do
  [ -f "$f" ] || continue
  read -r w h < <(identify -format '%w %h\n' "$f"); m=$(( (w<h?w:h) * 2 / 5 ))
  convert -size "${w}x${h}" "xc:$BG" \( public/icon-maskable-512.png -resize "$((m*2))x$((m*2))" \) -gravity center -composite "$f"
done
