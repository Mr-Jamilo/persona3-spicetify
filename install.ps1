$ErrorActionPreference = "Stop"
$dest = Join-Path (Split-Path (spicetify -c)) "Themes\DarkHour"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item (Join-Path $PSScriptRoot "DarkHour\*") $dest -Force
spicetify config current_theme DarkHour color_scheme darkhour
spicetify config inject_css 1 replace_colors 1 inject_theme_js 1
spicetify apply
if ($LASTEXITCODE -ne 0) { spicetify backup apply }
