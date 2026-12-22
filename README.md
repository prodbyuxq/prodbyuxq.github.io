# prodbyuxq – macOS desktop

A macOS-style desktop in the browser: Finder windows, Dock, menu bar and a built-in audio player.
Pure HTML/CSS/JS, no build step, no dependencies.

## Deploy to GitHub Pages
1. Create a public repository and upload ALL the contents of this folder (`index.html` at the root; keep `.nojekyll`).
2. Settings → Pages → Source: "Deploy from a branch" → branch `main`, folder `/ (root)`.
3. Your site will be live at https://YOUR-USERNAME.github.io/REPO-NAME/

## Add your content (you only edit `data/content.js`)
- **Beats**: upload the audio to `assets/audio/beats/` and add a line to `beats`.
- **Loops**: same, in `assets/audio/loops/`.
- **Drum kits**: put the cover in `assets/covers/` and add title, description, cover and link to `drumkits`.
- **Links** (YouTube, Instagram, Traktrain, Email, Spotify, Apple Music): edit the `links` block.
- **Wallpaper**: save your image as `assets/wallpaper.jpg` (optional, a built-in wallpaper is used otherwise). The menu bar text switches between light and dark automatically depending on the top of your wallpaper.
- **Traktrain icon**: drop your logo at `assets/icons/traktrain.png` and add `icon: "assets/icons/traktrain.png"` to its entry in `links`. Without it, a built-in icon is used.

## Project structure
```
index.html          page shell
css/style.css       all styles + shared motion tokens
js/icons.js         SVG icons (blue folder, Finder, apps, symbols)
js/app.js           windows, Finder, Dock, desktop, menus, player
data/content.js     your content and links
assets/             audio, covers, fonts (Inter), wallpapers (default.webp), icons
```

## Notes
- The Dock has Finder plus your links. Beats, Loops and Drum Kits are folders on the desktop (placed randomly on every visit and draggable anywhere) and inside Finder; they open as Finder windows. Minimized windows return from the Finder icon (click it while Finder is frontmost, or right-click it for the window list).
- Shake the mouse and the pointer grows, then returns to normal size, like macOS.
- On touch devices: tap a folder to open it, drag folders directly, and move windows by their toolbar.
- Font: SF Pro on Apple devices; Inter (bundled, SIL OFL) elsewhere.
