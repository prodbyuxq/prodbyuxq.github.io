/* ==========================================================
   Icon library (inline SVG, no external requests)
   - folder(glyph)  : macOS-style blue folder
   - finder / youtube / instagram / traktrain / mail : Dock app icons
   - spotify / appleMusic / apple : menu bar icons
   - sym(name)      : SF-Symbols-like glyphs (use currentColor)
   ========================================================== */
(() => {
  "use strict";

  /* Superellipse ("squircle") path, like macOS app icons */
  const squircle = (inset = 3, n = 5, pts = 96) => {
    const a = (100 - inset * 2) / 2, c = 50;
    let d = "";
    for (let i = 0; i < pts; i++) {
      const t = (i / pts) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
      const x = c + a * Math.sign(cs) * Math.pow(Math.abs(cs), 2 / n);
      const y = c + a * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
      d += (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2);
    }
    return d + "Z";
  };
  const SQ = squircle();

  /* Glyphs on a 24x24 grid. The parent <g>/<svg> decides fill & stroke colour. */
  const GLYPH = {
    note: '<circle cx="6.9" cy="17.4" r="2.8" stroke="none"/><circle cx="16.9" cy="15.2" r="2.8" stroke="none"/><path d="M9.7 17.4V6.4l10-2.2v11" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.7 6.4l10-2.2v3.6l-10 2.2z" stroke="none"/>',
    loop: '<path d="M4.5 11.4V10a4 4 0 0 1 4-4H17.5M19.5 12.6V14a4 4 0 0 1-4 4H6.5" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 3l3.2 3L15 9M9 21l-3.2-3L9 15" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    drum: '<ellipse cx="12" cy="10.6" rx="8" ry="3" stroke="none"/><path d="M4 12.2v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5" fill="none" stroke-width="1.9" stroke-linecap="round"/><path d="M7.2 3.4l4.6 5.4M16.8 3.4l-4.6 5.4" fill="none" stroke-width="1.9" stroke-linecap="round"/>',
    house: '<path d="M12 3.1 2.9 10.7a.9.9 0 0 0-.3.7V20a1 1 0 0 0 1 1h5.2v-6h6.4v6h5.2a1 1 0 0 0 1-1v-8.6a.9.9 0 0 0-.3-.7z" stroke="none"/>'
  };

  /* Standalone symbols (24x24, currentColor) */
  const SYM = {
    chevL: '<path d="M14.8 5.2 8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    chevR: '<path d="M9.2 5.2 16 12l-6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path fill="currentColor" d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.6-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z"/>',
    pause: '<rect x="6" y="4.8" width="4.2" height="14.4" rx="1.2" fill="currentColor"/><rect x="13.8" y="4.8" width="4.2" height="14.4" rx="1.2" fill="currentColor"/>',
    prev: '<rect x="4.6" y="5.4" width="2.4" height="13.2" rx="1" fill="currentColor"/><path fill="currentColor" d="M19.6 6.4v11.2a.8.8 0 0 1-1.24.67L9.5 12.67a.8.8 0 0 1 0-1.34l8.86-5.6a.8.8 0 0 1 1.24.67z"/>',
    next: '<rect x="17" y="5.4" width="2.4" height="13.2" rx="1" fill="currentColor"/><path fill="currentColor" d="M4.4 6.4v11.2a.8.8 0 0 0 1.24.67l8.86-5.6a.8.8 0 0 0 0-1.34l-8.86-5.6a.8.8 0 0 0-1.24.67z"/>',
    back10: '<path d="M12 4.6a7.6 7.6 0 1 1-7.4 5.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M12.6 1.6 9 4.6l3.6 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="15.2" text-anchor="middle" font-size="7.6" font-weight="700" fill="currentColor" font-family="inherit">10</text>',
    fwd10: '<path d="M12 4.6a7.6 7.6 0 1 0 7.4 5.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M11.4 1.6 15 4.6l-3.6 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><text x="12" y="15.2" text-anchor="middle" font-size="7.6" font-weight="700" fill="currentColor" font-family="inherit">10</text>',
    vol0: '<path fill="currentColor" d="M4 9.6v4.8h3.2l4.4 3.7a.6.6 0 0 0 1-.46V6.36a.6.6 0 0 0-1-.46L7.2 9.6z"/>',
    vol3: '<path fill="currentColor" d="M3 9.6v4.8h3.2l4.4 3.7a.6.6 0 0 0 1-.46V6.36a.6.6 0 0 0-1-.46L6.2 9.6z"/><path d="M14.6 9.2a4.2 4.2 0 0 1 0 5.6M17.2 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    search: '<circle cx="10.4" cy="10.4" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m15 15 5.2 5.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    check: '<path d="m5 12.8 4.4 4.4L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    note: '<g fill="currentColor" stroke="currentColor">' + GLYPH.note + "</g>",
    loop: '<g fill="currentColor" stroke="currentColor">' + GLYPH.loop + "</g>",
    drum: '<g fill="currentColor" stroke="currentColor">' + GLYPH.drum + "</g>",
    house: '<g fill="currentColor" stroke="currentColor">' + GLYPH.house + "</g>"
  };
  const sym = (name, cls = "") =>
    `<svg class="sym ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${SYM[name] || ""}</svg>`;

  /* Shared gradient defs, mounted once (referenced by every icon) */
  const DEFS = `
  <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="fBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34a0f7"/><stop offset="1" stop-color="#1573e3"/></linearGradient>
    <linearGradient id="fFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fdcff"/><stop offset=".35" stop-color="#58c0ff"/><stop offset="1" stop-color="#2b97f4"/></linearGradient>
    <linearGradient id="fShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0a3d99" stop-opacity=".22"/></linearGradient>
    <linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
    <linearGradient id="fndL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fdcff"/><stop offset="1" stop-color="#2aa4f6"/></linearGradient>
    <linearGradient id="fndR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f86f7"/><stop offset="1" stop-color="#1550d6"/></linearGradient>
    <clipPath id="fndRC"><path d="M57 0H100V100H64V70C64 63 59 62 57 54Z"/></clipPath>
    <linearGradient id="ytBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9e9ee"/></linearGradient>
    <radialGradient id="igBg" cx=".3" cy="1.05" r="1.25"><stop offset="0" stop-color="#ffdd55"/><stop offset=".1" stop-color="#ffdd55"/><stop offset=".5" stop-color="#ff543e"/><stop offset=".62" stop-color="#c837ab"/><stop offset="1" stop-color="#4c68d7"/></radialGradient>
    <linearGradient id="ttBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a42"/><stop offset="1" stop-color="#0c0c10"/></linearGradient>
    <linearGradient id="mailBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ad3ff"/><stop offset="1" stop-color="#1b78f5"/></linearGradient>
    <linearGradient id="amBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6d83"/><stop offset="1" stop-color="#f6193a"/></linearGradient>
  </defs></svg>`;
  const mountDefs = () => {
    if (document.getElementById("fBack")) return;
    document.body.insertAdjacentHTML("afterbegin", DEFS);
  };

  /* ---------- Blue folder (Big Sur+ style) ---------- */
  const FOLDER_BACK = "M14 8H46C50 8 53 9.5 55.5 12L61 18H114C119 18 122 21 122 26V90C122 96 118 100 112 100H16C10 100 6 96 6 90V16C6 11.5 9 8 14 8Z";
  const FOLDER_FRONT = "M6 34C6 29 9.5 26 14 26H114C118.5 26 122 29 122 34V90C122 96 118 100 112 100H16C10 100 6 96 6 90Z";
  const folder = (glyph, plain, dock) => {
    const g = GLYPH[glyph];
    const emblem = g && !plain
      ? `<g transform="translate(46 47) scale(1.5)"><g transform="translate(0 -.7)" fill="#0b4fae" stroke="#0b4fae" opacity=".38">${g}</g><g fill="#f4faff" stroke="#f4faff" opacity=".95">${g}</g></g>`
      : "";
    return `<svg class="ic-folder" viewBox="${dock ? "4 6 120 98" : "0 0 128 106"}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <path d="${FOLDER_BACK}" fill="url(#fBack)"/>
      <path d="M14 8H46C50 8 53 9.5 55.5 12L61 18H114" fill="none" stroke="#7cc8ff" stroke-opacity=".55" stroke-width="1"/>
      <path d="${FOLDER_FRONT}" fill="url(#fFront)"/>
      <path d="${FOLDER_FRONT}" fill="url(#fShade)"/>
      <path d="M14.5 26.6H113.5" stroke="#d9f3ff" stroke-opacity=".85" stroke-width="1.2" stroke-linecap="round"/>
      ${emblem}
    </svg>`;
  };

  /* ---------- App icons (viewBox 0 0 100 100) ---------- */
  const app = (inner, fill) =>
    `<svg class="ic-app" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path d="${SQ}" fill="${fill}"/>${inner}
      <path d="${SQ}" fill="url(#gloss)" opacity=".55"/>
      <path d="${SQ}" fill="none" stroke="url(#edge)" stroke-width="1"/>
    </svg>`;

  const finder = () => app(`
    <path d="${SQ}" fill="url(#fndR)" clip-path="url(#fndRC)"/>
    <rect x="29" y="29" width="7" height="18" rx="3.5" fill="#0d2f73"/>
    <rect x="69" y="29" width="7" height="18" rx="3.5" fill="#0d2f73"/>
    <path d="M57 26V50C57 56 55 58 51 59" fill="none" stroke="#0d2f73" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M23 64C34 80 66 83 79 64" fill="none" stroke="#0d2f73" stroke-width="4" stroke-linecap="round"/>`, "url(#fndL)");

  const youtube = () => app(`
    <rect x="15" y="29" width="70" height="42" rx="13" fill="#ff0033"/>
    <path d="M44 39.5v21l18.5-10.5z" fill="#fff"/>`, "url(#ytBg)");

  const instagram = () => app(`
    <rect x="25" y="25" width="50" height="50" rx="15" fill="none" stroke="#fff" stroke-width="5.6"/>
    <circle cx="50" cy="50" r="12" fill="none" stroke="#fff" stroke-width="5.6"/>
    <circle cx="65.2" cy="34.8" r="3.4" fill="#fff"/>`, "url(#igBg)");

  const traktrain = () => app(`
    <rect x="24" y="26" width="52" height="15" rx="7.5" fill="#fff"/>
    <rect x="43" y="36" width="14" height="38" rx="7" fill="#fff"/>
    <circle cx="30" cy="72" r="3.6" fill="#fff" opacity=".55"/><circle cx="70" cy="72" r="3.6" fill="#fff" opacity=".55"/>`, "url(#ttBg)");

  const mail = () => app(`
    <rect x="18" y="28" width="64" height="44" rx="8" fill="#fff"/>
    <path d="M21 34.5 50 56l29-21.5" fill="none" stroke="#2f86f7" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`, "url(#mailBg)");

  /* ---------- Menu bar icons ---------- */
  const apple = () =>
    `<svg viewBox="0 0 384 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>`;

  const spotify = () =>
    `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="49" fill="#1ed760"/>
      <path d="M21 35.5C42 29 67 31 82 41" fill="none" stroke="#000" stroke-width="8.4" stroke-linecap="round"/>
      <path d="M25 52C42 47 62 49 76 57.5" fill="none" stroke="#000" stroke-width="6.8" stroke-linecap="round"/>
      <path d="M29.5 67.5C42 64 57 65 68 71.5" fill="none" stroke="#000" stroke-width="5.6" stroke-linecap="round"/></svg>`;

  const appleMusic = () =>
    `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${squircle(0)}" fill="url(#amBg)"/>
      <g transform="translate(21.5 20) scale(2.5)" fill="#fff" stroke="#fff">${GLYPH.note}</g></svg>`;

  /* Tiny audio-file icon for list rows */
  const file = () =>
    `<svg class="ic-file" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${squircle(0)}" fill="url(#amBg)"/>
      <g transform="translate(21.5 20) scale(2.5)" fill="#fff" stroke="#fff">${GLYPH.note}</g></svg>`;

  window.ICONS = { mountDefs, sym, folder, finder, youtube, instagram, traktrain, mail, apple, spotify, appleMusic, file, GLYPH };
})();
