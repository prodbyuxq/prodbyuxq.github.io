/* iOS-style icons (inline SVG). Used only by the phone version. */
(() => {
  "use strict";
  const IOS = window.IOS = window.IOS || {};

  /* Continuous-corner "squircle" like iPhone app icons */
  const SQ = (() => {
    let d = "";
    for (let i = 0; i < 96; i++) {
      const t = i / 96 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      d += (i ? "L" : "M") + (50 + 50 * Math.sign(c) * Math.pow(Math.abs(c), 2 / 5)).toFixed(2) + " " + (50 + 50 * Math.sign(s) * Math.pow(Math.abs(s), 2 / 5)).toFixed(2);
    }
    return d + "Z";
  })();

  const GRADS = {
    beats: ["#ffa13d", "#ff2d6a"], loops: ["#34dcc5", "#0a7cff"], kits: ["#c25cf6", "#4f46d8"],
    music: ["#ff6a80", "#f8183a"], mail: ["#62d2ff", "#1674f6"], tt: ["#3b3b43", "#0b0b0f"], white: ["#ffffff", "#ececf0"]
  };
  const mount = () => {
    const grads = Object.entries(GRADS).map(([k, [a, b]]) => `<linearGradient id="ix-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("");
    document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${grads}<radialGradient id="ix-ig" cx=".3" cy="1.05" r="1.25"><stop offset="0" stop-color="#ffdd55"/><stop offset=".1" stop-color="#ffdd55"/><stop offset=".5" stop-color="#ff543e"/><stop offset=".62" stop-color="#c837ab"/><stop offset="1" stop-color="#4c68d7"/></radialGradient></defs></svg>`);
  };

  const NOTE = '<circle cx="6.9" cy="17.4" r="2.8"/><circle cx="16.9" cy="15.2" r="2.8"/><path d="M9.7 17.4V6.4l10-2.2v11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.7 6.4l10-2.2v3.6l-10 2.2z"/>';
  const LOOP = '<path d="M4.5 11.4V10a4 4 0 0 1 4-4H17.5M19.5 12.6V14a4 4 0 0 1-4 4H6.5M15 3l3.2 3L15 9M9 21l-3.2-3L9 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  const DRUM = '<ellipse cx="12" cy="10.8" rx="8" ry="3"/><path d="M4 12.4v4.8c0 1.7 3.6 3 8 3s8-1.3 8-3v-4.8M7.2 3.6l4.6 5.4M16.8 3.6l-4.6 5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
  const WAVE = '<rect x="2.4" y="9" width="2.7" height="6" rx="1.35"/><rect x="6.5" y="5.5" width="2.7" height="13" rx="1.35"/><rect x="10.65" y="2.5" width="2.7" height="19" rx="1.35"/><rect x="14.8" y="6.5" width="2.7" height="11" rx="1.35"/><rect x="18.9" y="9.5" width="2.7" height="5" rx="1.35"/>';

  const big = g => `<g transform="translate(20 20) scale(2.5)" fill="#fff" color="#fff">${g}</g>`;
  const APPS = {
    beats: ["url(#ix-beats)", big(WAVE)],
    loops: ["url(#ix-loops)", big(LOOP)],
    drumkits: ["url(#ix-kits)", big(DRUM)],
    spotify: ["#000", '<circle cx="50" cy="50" r="34" fill="#1ed760"/><g fill="none" stroke="#000" stroke-linecap="round"><path d="M30 40C45 35.5 62 37 73 44" stroke-width="6"/><path d="M33 51.5C45 48 60 49.5 69 55.5" stroke-width="5"/><path d="M36 62.5C46 60 56 61 64 65.5" stroke-width="4.2"/></g>'],
    applemusic: ["url(#ix-music)", big(NOTE)],
    youtube: ["url(#ix-white)", '<rect x="16" y="28" width="68" height="44" rx="13" fill="#ff0033"/><path d="M43.5 39v22L63 50z" fill="#fff"/>'],
    instagram: ["url(#ix-ig)", '<g fill="none" stroke="#fff" stroke-width="6"><rect x="22" y="22" width="56" height="56" rx="17"/><circle cx="50" cy="50" r="13"/></g><circle cx="67" cy="33.5" r="4" fill="#fff"/>'],
    traktrain: ["url(#ix-tt)", '<rect x="23" y="25" width="54" height="16" rx="8" fill="#fff"/><rect x="42.5" y="36" width="15" height="40" rx="7.5" fill="#fff"/>'],
    email: ["url(#ix-mail)", '<rect x="16" y="27" width="68" height="46" rx="8" fill="#fff"/><path d="M19 33.5 50 57l31-23.5" fill="none" stroke="#2586f7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>']
  };
  const app = id => {
    const [fill, inner] = APPS[id];
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${SQ}" fill="${fill}"/>${inner}<path d="${SQ}" fill="none" stroke="#000" stroke-opacity=".08"/></svg>`;
  };

  const SYM = {
    chevL: '<path d="M15 4.5 7.5 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    chevD: '<path d="m4.5 9 7.5 7 7.5-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="M7.5 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72L9 4.34a1 1 0 0 0-1.5.86z"/>',
    pause: '<rect x="5.8" y="4.5" width="4.4" height="15" rx="1.3"/><rect x="13.8" y="4.5" width="4.4" height="15" rx="1.3"/>',
    prev: '<path d="M11.2 6.3v4.4l7-4.4a.8.8 0 0 1 1.3.67v10a.8.8 0 0 1-1.3.67l-7-4.34v4.4a.8.8 0 0 1-1.3.63L2 12.7a.8.8 0 0 1 0-1.4l7.9-5.63a.8.8 0 0 1 1.3.63z"/>',
    next: '<path d="M12.8 6.3v4.4l-7-4.4a.8.8 0 0 0-1.3.67v10a.8.8 0 0 0 1.3.67l7-4.34v4.4a.8.8 0 0 0 1.3.63L22 12.7a.8.8 0 0 0 0-1.4l-7.9-5.63a.8.8 0 0 0-1.3.63z"/>',
    vol0: '<path d="M4 9.6v4.8h3.2l4.4 3.7a.6.6 0 0 0 1-.46V6.36a.6.6 0 0 0-1-.46L7.2 9.6z"/>',
    vol3: '<path d="M3 9.6v4.8h3.2l4.4 3.7a.6.6 0 0 0 1-.46V6.36a.6.6 0 0 0-1-.46L6.2 9.6z"/><path d="M14.6 9.2a4.2 4.2 0 0 1 0 5.6M17.2 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    note: NOTE, loop: LOOP, drum: DRUM
  };
  const sym = name => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">${SYM[name]}</svg>`;

  IOS.icons = { mount, app, sym };
})();
