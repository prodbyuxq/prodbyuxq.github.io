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

## Phone version (iOS style)
Phones (touch screen, no hover, short side 500 px or less) are redirected to `ios/`. Computers and tablets always get the macOS desktop.

```
ios/index.html        phone page
ios/css/ios.css       phone styles only
ios/js/icons.js       app icons and symbols
ios/js/player.js      shared audio + compact and expanded players
ios/js/apps.js        Beats, Loops, Drum Kits
ios/js/home.js        home screen, status bar, transitions, navigation
ios/assets/           phone wallpaper
```
Both versions read `data/content.js`, so you add content once. Tracks and drum kits accept an optional `cover` image on phones (tracks) and on both versions (drum kits).
The detection snippet is at the top of `index.html` and `ios/index.html`; if you change one, change the other.
To preview the phone version on a computer, use your browser's device toolbar with a phone preset, then reload.

## MIDI and stems for a loop (desktop)
1. Upload the files to `assets/midi/` and `assets/stems/` (stems as one .zip).
2. In `data/content.js`, add either or both fields to that loop:
   `{ id: "loop-03", title: "Dreaming", file: "assets/audio/loops/dreaming.mp3", midiUrl: "assets/midi/dreaming.mid", stemsUrl: "assets/stems/dreaming.zip" }`
An option without a file path appears greyed out. Links to other sites open in a new tab.

## Announce a new beat or loop (desktop and phone)
1. Add the track to `data/content.js` with a new, permanent `id`.
2. Add one event to `data/notifications.json` (keep the older ones):
```json
{
  "events": [
    { "id": "2027-01-05-dreaming", "itemId": "loop-03", "type": "loop", "name": "Dreaming", "date": "2027-01-05T18:00:00Z" }
  ]
}
```
`id` is unique per announcement, `itemId` is the track's id, `type` is `beat` or `loop`.
Visitors are told only about events added after their first visit. Open pages check on load, when the tab becomes visible and every 5 minutes.

## Appearance and themes
Desktop: Settings (gear in the Dock) → Themes. Phone: follows the phone's light/dark setting. Choices are stored in each visitor's browser.
To add a theme: add its name in `js/mac-extras.js` (`THEMES`), in the list at the top of `index.html`, and a block in `css/themes.css`.

## Spotlight (desktop)
Ctrl + K searches beats, loops and drum kits by name, folder, details and optional `tags`.
