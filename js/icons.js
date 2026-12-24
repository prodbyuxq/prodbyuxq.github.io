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
    viewIcons: '<g fill="currentColor"><rect x="4" y="4" width="6.6" height="6.6" rx="1.5"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.5"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.5"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.5"/></g>',
    more: '<circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/>',
    brush: '<path fill="currentColor" d="M20.7 3.3a1.8 1.8 0 0 0-2.5 0l-8 8 2.5 2.5 8-8a1.8 1.8 0 0 0 0-2.500zM9 12.600c-2 0-3.400 1.500-3.400 3.400 0 1.600-1 2.6-2.6 3 1 1.200 2.500 1.800 4 1.800 2.600 0 4.5-1.9 4.500-4.400z"/>',
    viewList: '<g fill="currentColor"><circle cx="5" cy="6.6" r="1.4"/><rect x="8.4" y="5.5" width="11.6" height="2.2" rx="1.1"/><circle cx="5" cy="12" r="1.4"/><rect x="8.4" y="10.9" width="11.6" height="2.2" rx="1.1"/><circle cx="5" cy="17.4" r="1.4"/><rect x="8.4" y="16.3" width="11.6" height="2.2" rx="1.1"/></g>',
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
    <linearGradient id="fBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#66b9f1"/><stop offset="1" stop-color="#4ba6e8"/></linearGradient>
    <linearGradient id="fFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6defb"/><stop offset=".3" stop-color="#84cdf7"/><stop offset="1" stop-color="#58b3ee"/></linearGradient>
    <linearGradient id="fShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0a5aa8" stop-opacity=".16"/></linearGradient>
    <linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
    <linearGradient id="fndBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#31bdff"/><stop offset=".5" stop-color="#2a98ff"/><stop offset="1" stop-color="#3d62ee"/></linearGradient>
    <linearGradient id="fndFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e9f2ff"/><stop offset="1" stop-color="#b9d3fb"/></linearGradient>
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
  const alts = (studio, cassette) => `<g class="alt alt-studio">${studio}</g><g class="alt alt-cassette">${cassette}</g>`;
  const mini = (g, x, y, k, c) => g ? `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}" stroke="${c}">${g}</g>` : "";
  const folder = (glyph, plain, dock) => {
    const g = GLYPH[glyph];
    const emblem = g && !plain
      ? `<g transform="translate(47 46) scale(1.45)"><g transform="translate(0 .9)" fill="#fff" stroke="#fff" opacity=".42">${g}</g><g fill="#2d86c8" stroke="#2d86c8" opacity=".62">${g}</g></g>`
      : "";
    return `<svg class="ic-folder" viewBox="${dock ? "4 6 120 98" : "0 0 128 106"}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <g class="base"><path d="${FOLDER_BACK}" fill="url(#fBack)"/>
      <path d="M14 8H46C50 8 53 9.5 55.5 12L61 18H114" fill="none" stroke="#a9e0ff" stroke-opacity=".6" stroke-width="1"/>
      <path d="${FOLDER_FRONT}" fill="url(#fFront)"/>
      <path d="${FOLDER_FRONT}" fill="url(#fShade)"/>
      <path d="M14.5 26.6H113.5" stroke="#e6f7ff" stroke-opacity=".8" stroke-width="1.1" stroke-linecap="round"/>
      ${emblem}</g>
      ${alts(
        `<rect x="8" y="14" width="112" height="86" rx="10" fill="#23262d" stroke="#5a606b" stroke-width="2"/><rect x="18" y="24" width="92" height="7" rx="3.5" fill="#b6ff3b"/><circle cx="20" cy="88" r="3" fill="#8b919c"/><circle cx="108" cy="88" r="3" fill="#8b919c"/>${plain ? "" : mini(g, 44, 42, 1.7, "#e9edf3")}`,
        `<rect x="6" y="18" width="116" height="80" rx="7" fill="#f3ddb0" stroke="#4a2c1d" stroke-width="4"/><rect x="18" y="28" width="92" height="44" rx="4" fill="#e8662f"/><rect x="30" y="42" width="68" height="20" rx="10" fill="#4a2c1d"/><circle cx="42" cy="52" r="6" fill="#f3ddb0"/><circle cx="86" cy="52" r="6" fill="#f3ddb0"/><path d="M32 98l8-18h48l8 18" fill="none" stroke="#4a2c1d" stroke-width="4"/>${plain ? "" : mini(g, 55, 43, .75, "#f3ddb0")}`)}
    </svg>`;
  };

  /* ---------- App icons (viewBox 0 0 100 100) ---------- */
  const themed = (svg, studio, cassette) => svg.replace(/(<svg[^>]*>)([\s\S]*)<\/svg>/, (m, open, body) => `${open}<g class="base">${body}</g>${alts(studio, cassette)}</svg>`);
  const app = (inner, fill) =>
    `<svg class="ic-app" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <path d="${SQ}" fill="${fill}"/>${inner}
      <path d="${SQ}" fill="url(#gloss)" opacity=".55"/>
      <path d="${SQ}" fill="none" stroke="url(#edge)" stroke-width="1"/>
    </svg>`;

  const finder = () => themed(app(`
    <path d="M56 8C52 8 49 11 49 16L46 36C44.4 44 40.4 50 38.6 54C37.6 57 39 59.2 42 59.2L49 61V79C49 87 54 91 61 91H80C88 91 93 85 93 76V22C93 13 88 8 80 8Z" fill="url(#fndFace)"/>
    <rect x="23.6" y="28" width="3.6" height="11" rx="1.8" fill="#1d2744"/>
    <rect x="69" y="28" width="3.6" height="11" rx="1.8" fill="#1d2744"/>
    <path d="M19 65.5Q48 91 77 65.5" fill="none" stroke="#1d2744" stroke-width="2.6" stroke-linecap="round"/>`, "url(#fndBg)"),
    `<rect x="4" y="4" width="92" height="92" rx="18" fill="#23262d" stroke="#5a606b" stroke-width="2"/><g fill="#3a3f49"><rect x="18" y="18" width="29" height="29" rx="6"/><rect x="53" y="53" width="29" height="29" rx="6"/><rect x="18" y="53" width="29" height="29" rx="6"/></g><rect x="53" y="18" width="29" height="29" rx="6" fill="#b6ff3b"/>`,
    `<rect x="5" y="14" width="90" height="72" rx="9" fill="#f3ddb0" stroke="#4a2c1d" stroke-width="5"/><rect x="17" y="27" width="66" height="34" rx="4" fill="#2f8f83"/><circle cx="35" cy="44" r="8" fill="#f3ddb0" stroke="#4a2c1d" stroke-width="3"/><circle cx="65" cy="44" r="8" fill="#f3ddb0" stroke="#4a2c1d" stroke-width="3"/><path d="M27 86l7-16h32l7 16" fill="none" stroke="#4a2c1d" stroke-width="5"/>`);

  const gearPath = (() => {
    let d = "";
    for (let i = 0; i < 10; i++) {
      [[-.20, 27], [-.12, 34], [.12, 34], [.20, 27]].forEach(([o, r], j) => {
        const a = (i + o) / 10 * Math.PI * 2;
        d += (i + j ? "L" : "M") + (50 + r * Math.cos(a)).toFixed(1) + " " + (50 + r * Math.sin(a)).toFixed(1);
      });
    }
    return d + "Z";
  })();
  const gear = () => themed(app(`<path d="${gearPath}" fill="#f4f5f7"/><circle cx="50" cy="50" r="17" fill="#7d8088"/><circle cx="50" cy="50" r="7" fill="#f4f5f7"/>`, "#7d8088"),
    `<rect x="4" y="4" width="92" height="92" rx="18" fill="#23262d" stroke="#5a606b" stroke-width="2"/><circle cx="50" cy="52" r="27" fill="#3a3f49" stroke="#8b919c" stroke-width="3"/><path d="M50 52L68 36" stroke="#b6ff3b" stroke-width="7" stroke-linecap="round"/>`,
    `<rect x="5" y="5" width="90" height="90" rx="12" fill="#f3ddb0" stroke="#4a2c1d" stroke-width="5"/><circle cx="50" cy="50" r="28" fill="#e8662f" stroke="#4a2c1d" stroke-width="5"/><path d="M50 50V27" stroke="#4a2c1d" stroke-width="7" stroke-linecap="round"/>`);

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
    `<svg viewBox="0 0 384 512" aria-hidden="true" focusable="false"><path class="base" fill="currentColor" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/>${alts(`<g fill="currentColor"><rect x="10" y="196" width="56" height="120" rx="28"/><rect x="88" y="116" width="56" height="280" rx="28"/><rect x="166" y="56" width="56" height="400" rx="28"/><rect x="244" y="146" width="56" height="220" rx="28"/><rect x="322" y="206" width="56" height="100" rx="28"/></g>`, `<g fill="none" stroke="currentColor" stroke-width="36"><rect x="18" y="116" width="348" height="280" rx="40"/><circle cx="126" cy="256" r="46"/><circle cx="258" cy="256" r="46"/></g>`)}</svg>`;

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

  const audioDoc = ext => `<svg class="ic-doc" viewBox="0 0 100 120" aria-hidden="true" focusable="false">
      <path d="M18 6H62L88 32V106C88 111 84 114 79 114H21C16 114 12 111 12 106V14C12 9 14 6 18 6Z" fill="#fff"/>
      <path d="M18 6H62L88 32V106C88 111 84 114 79 114H21C16 114 12 111 12 106V14C12 9 14 6 18 6Z" fill="none" stroke="#c9c9cf" stroke-width="1.4"/>
      <path d="M62 6V26C62 29 64 32 68 32H88Z" fill="#e4e4e9" stroke="#c9c9cf" stroke-width="1.2" stroke-linejoin="round"/>
      <g transform="translate(26 40) scale(2.1)" fill="url(#amBg)" stroke="#f6334f">${GLYPH.note}</g>
      <text x="50" y="104" text-anchor="middle" font-size="11" font-weight="700" fill="#9a9aa2" font-family="inherit">${String(ext || "").toUpperCase()}</text></svg>`;

  window.ICONS = { gear, audioDoc, mountDefs, sym, folder, finder, youtube, instagram, traktrain, mail, apple, spotify, appleMusic, file, GLYPH };
})();
