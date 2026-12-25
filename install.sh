#!/usr/bin/env bash
set -euo pipefail
command -v spicetify >/dev/null || { echo "Install Spicetify first: https://spicetify.app" >&2; exit 1; }
DEST="$(dirname "$(spicetify -c)")/Themes/DarkHour"
mkdir -p "$DEST"
cp "$(dirname "$0")"/DarkHour/* "$DEST/"
spicetify config current_theme DarkHour color_scheme darkhour
spicetify config inject_css 1 replace_colors 1 inject_theme_js 1
spicetify apply || spicetify backup apply
