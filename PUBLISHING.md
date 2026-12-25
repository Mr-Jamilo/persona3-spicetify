# Publishing Dark Hour to Spicetify Marketplace

The repository is in the Marketplace theme format. No build step is needed.

## Checklist

1. Create a public GitHub repository named `persona3-spicetify` under `Mr-Jamilo`, with `main` as the default branch.
   The manifest's `include` URL points at:
   `https://raw.githubusercontent.com/Mr-Jamilo/persona3-spicetify/main/DarkHour/theme.js`
   If the owner, repository name or branch differs, update `include` in `manifest.json` to match.
2. Push the contents of this folder to the repository root.
3. Add the GitHub topic **`spicetify-themes`** to the repository (About > Topics).
4. Wait for GitHub's topic search to index the repository, then find **Dark Hour** in Marketplace > Themes.

## Pushing from this folder

```bash
git init -b main
git add .
git commit -m "Initial commit"
git remote add origin git@github.com:Mr-Jamilo/persona3-spicetify.git
git push -u origin main
```

## Notes

- Marketplace currently rewrites GitHub raw script URLs to jsDelivr, so `include` works without GitHub Pages. If you prefer Pages, enable it from the `main` branch root and change `include` to:
  `https://mr-jamilo.github.io/persona3-spicetify/DarkHour/theme.js`
- `DarkHour/` holds the source files. The existing `install.sh` / `install.ps1` scripts still work for manual installs.
- `preview.png` is a real screenshot of the theme in Spotify.
