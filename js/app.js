(() => {
"use strict";

/* ==========================================================
   Helpers & shared motion tokens
   ========================================================== */
const C = window.CONTENT || {}, I = window.ICONS, L = C.links || {};
const SITE = (C.site && C.site.name) || "prodbyuxq";
const root = document.documentElement;
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const fmt = s => isFinite(s) && s > 0 ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
const mobile = () => innerWidth < 700;
const HAS_TRANSLATE = !!(window.CSS && CSS.supports && CSS.supports("translate", "1px 1px"));

/* Coalesce pointer-move work to one update per frame */
const perFrame = fn => {
  let a = null, id = 0;
  const run = () => { id = 0; fn(a); };
  const f = e => { a = e; if (!id) id = requestAnimationFrame(run); };
  f.flush = () => { if (id) { cancelAnimationFrame(id); id = 0; fn(a); } };
  return f;
};

/* Cubic-bezier easing as a function (used for the genie) */
const bezier = (x1, y1, x2, y2) => {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const e = X(t) - x; if (Math.abs(e) < 1e-5) break; const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
    return Y(t);
  };
};

/* Spring (damped oscillator) as a CSS linear() easing, like macOS window pop-ins */
const LINEAR_OK = !!(window.CSS && CSS.supports && CSS.supports("animation-timing-function", "linear(0,1)"));
const spring = (zeta, omega, dur = 1) => {
  const pts = [], N = 36, wd = omega * Math.sqrt(1 - zeta * zeta);
  for (let i = 0; i <= N; i++) {
    const t = i / N * dur;
    const v = 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + (zeta * omega / wd) * Math.sin(wd * t));
    pts.push(+(i === N ? 1 : v).toFixed(4));
  }
  return "linear(" + pts.join(",") + ")";
};

const EASE = { out: "cubic-bezier(.22,1,.36,1)", in: "cubic-bezier(.5,0,.8,.3)", std: "cubic-bezier(.4,0,.12,1)" };
const POP = LINEAR_OK ? spring(.8, 15, 1) : EASE.out;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const animate = (node, frames, o) => node.animate(frames, { fill: "both", ...o, duration: reduced() ? 1 : o.duration });

const FOLDERS = {
  beats:    { label: "Beats",     glyph: "note", kind: "audio" },
  loops:    { label: "Loops",     glyph: "loop", kind: "audio" },
  drumkits: { label: "Drum Kits", glyph: "drum", kind: "kits"  }
};
const FKEYS = Object.keys(FOLDERS);
const LOCS = { home: { label: SITE, glyph: "house", kind: "home" }, ...FOLDERS, settings: { label: "Settings", glyph: "house", kind: "settings" } };
const idsOf = key => (C[key] || []).map(t => t.id);

const KIND = { mp3: "MP3 audio", wav: "WAV audio", m4a: "MPEG-4 audio", aac: "AAC audio", ogg: "Ogg audio", flac: "FLAC audio", aif: "AIFF audio", aiff: "AIFF audio" };
const extOf = f => String(f || "").split(/[?#]/)[0].split(".").pop().toLowerCase();
const kindOf = f => KIND[extOf(f)] || "Audio";

const openExternal = l => {
  if (!l || !l.url) return;
  if (/^mailto:/i.test(l.url)) location.href = l.url;
  else window.open(l.url, "_blank", "noopener,noreferrer");
};

I.mountDefs();

/* ==========================================================
   Spacebar fix
   The old build let Space re-activate whichever player button still had
   focus after a click, which toggled playback. Space now never activates
   anything unless the user is typing in a text field, and player buttons
   don't keep focus after a click. Every other key is untouched.
   ========================================================== */
const NON_TEXT = /^(range|button|checkbox|radio|submit|reset|file|color|image)$/i;
const isTyping = t => !!t && (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "SELECT" ||
  (t.tagName === "INPUT" && !NON_TEXT.test(t.type)));
const swallowSpace = e => {
  if ((e.code === "Space" || e.key === " " || e.key === "Spacebar") && !isTyping(e.target)) {
    e.preventDefault();
    e.stopPropagation();
  }
};
addEventListener("keydown", swallowSpace, true);
addEventListener("keyup", swallowSpace, true);

/* ==========================================================
   Cursor: crisp macOS arrow + "shake to find" enlargement
   Shaking the mouse grows the pointer (up to 4x) and it eases back to
   normal size shortly after you stop, like macOS.
   ========================================================== */
const Cursor = (() => {
  const SVG = s => {
    const w = Math.round(17 * s), h = Math.round(25 * s);
    return `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 17 25'><path d='M2 1.5v18.3l4.5-4.3 3.1 7.3 3-1.3-3.1-7.2h6.5z' fill='#000' stroke='#fff' stroke-width='1.4' stroke-linejoin='round'/></svg>`;
  };
  const uri = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const SET = window.CSS && CSS.supports && CSS.supports("cursor", "-webkit-image-set(url(a.png) 1x) 0 0, auto");
  const STEPS = [1, 1.25, 1.5, 1.85, 2.25, 2.7, 3.2, 3.6, 4];
  const cache = {};
  const css = s => cache[s] || (cache[s] = (() => {
    const hx = Math.round(2 * s), hy = Math.round(s);
    if (SET && 25 * s * 2 <= 128) return `-webkit-image-set(${uri(SVG(s))} 1x, ${uri(SVG(s * 2))} 2x) ${hx} ${hy}, default`;
    return `${uri(SVG(s))} ${hx} ${hy}, default`;
  })());

  if (!matchMedia("(pointer:fine)").matches) return {};
  let curStep = 1, size = 1, target = 1, lastShake = 0, raf = 0;
  const apply = s => { root.style.cursor = css(s); };
  apply(1);

  const frame = now => {
    const shaking = now - lastShake < 420;
    const goal = shaking ? target : 1;
    size += (goal - size) * (goal > size ? .3 : .09);
    if (Math.abs(goal - size) < .02) size = goal;
    const step = STEPS.reduce((a, b) => Math.abs(b - size) < Math.abs(a - size) ? b : a);
    if (step !== curStep) { curStep = step; apply(step); }
    raf = (size !== 1 || shaking) ? requestAnimationFrame(frame) : 0;
  };

  const S = [];
  const reversals = axis => {
    let dir = 0, travel = 0, rev = 0, total = 0, prev = S[0][axis];
    for (let i = 1; i < S.length; i++) {
      const d = S[i][axis] - prev;
      if (Math.abs(d) < 2) continue;
      prev = S[i][axis];
      const sg = d > 0 ? 1 : -1;
      total += Math.abs(d);
      if (!dir) { dir = sg; travel = Math.abs(d); }
      else if (sg === dir) travel += Math.abs(d);
      else { if (travel >= 30) rev++; dir = sg; travel = Math.abs(d); }
    }
    return { rev, total };
  };
  let lastEval = 0;
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const t = performance.now();
    S.push({ x: e.clientX, y: e.clientY, t });
    while (S.length && t - S[0].t > 520) S.shift();
    if (S.length < 6 || t - lastEval < 25) return;
    lastEval = t;
    const a = reversals("x"), b = reversals("y"), best = a.rev >= b.rev ? a : b;
    if (best.rev >= 3 && best.total >= 300) {
      target = clamp(1.8 + (best.rev - 3) * .6, 1.8, 4);
      lastShake = t;
      if (!raf) raf = requestAnimationFrame(frame);
    }
  }, { passive: true });
  return { get size() { return size; } };
})();

/* ==========================================================
   Audio player (one shared <audio>: playback never doubles up and
   survives navigating between folders inside a Finder window)
   ========================================================== */
const Player = (() => {
  const a = new Audio();
  a.preload = "metadata";
  let vol = .8;
  a.volume = vol;
  const st = { key: null, i: -1, owner: null, error: "" };
  const subs = new Set();
  const emit = k => subs.forEach(f => f(k));
  const list = () => C[st.key] || [];

  const api = {
    state: st,
    on(f) { subs.add(f); return () => subs.delete(f); },
    get playing() { return !a.paused && !a.ended; },
    get time() { return a.currentTime || 0; },
    get duration() { return isFinite(a.duration) ? a.duration : 0; },
    get volume() { return vol; },
    track() { api.remap(); return list()[st.i] || null; },
    remap() { if (st.id) { const j = list().findIndex(t => t.id === st.id); if (j > -1) st.i = j; } },
    load(key, i, owner) {
      const l = C[key] || [];
      if (!l[i]) return;
      st.key = key; st.i = i; st.id = l[i].id; st.error = "";
      if (owner != null) st.owner = owner;
      a.src = l[i].file;
      a.play().catch(() => {});
      emit("track");
      setMediaSession();
    },
    toggle() { if (st.i < 0) return; if (a.paused) a.play().catch(() => {}); else a.pause(); },
    play(key, i, owner) {
      const t = (C[key] || [])[i]; if (!t) return;
      if (st.key === key && st.id === t.id && !st.error) { st.i = i; if (owner != null) st.owner = owner; if (a.paused) a.play().catch(() => {}); emit("track"); }
      else api.load(key, i, owner);
    },
    step(d) { api.remap(); const l = list(); if (!l.length) return; api.load(st.key, (st.i + d + l.length) % l.length); },
    seekBy(s) { if (!api.duration) return; a.currentTime = clamp(a.currentTime + s, 0, api.duration); },
    seekTo(f) { if (api.duration) a.currentTime = clamp(f, 0, 1) * api.duration; },
    setVolume(v) { vol = clamp(v, 0, 1); a.volume = vol; emit("vol"); },
    stop() {
      a.pause(); a.removeAttribute("src"); a.load();
      st.key = null; st.i = -1; st.id = null; st.owner = null; st.error = "";
      emit("track");
    }
  };

  a.addEventListener("timeupdate", () => emit("time"));
  ["play", "pause", "playing", "loadedmetadata", "durationchange"].forEach(ev => a.addEventListener(ev, () => emit(ev)));
  a.addEventListener("ended", () => api.step(1));
  a.addEventListener("error", () => {
    if (st.i < 0) return;
    const t = api.track();
    st.error = "Couldn’t find " + (t ? t.file : "the audio file");
    emit("error");
  });

  function setMediaSession() {
    try {
      if (!("mediaSession" in navigator)) return;
      const t = api.track(); if (!t) return;
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: SITE, album: FOLDERS[st.key].label });
    } catch { /* optional API */ }
  }
  try {
    if ("mediaSession" in navigator) {
      const ms = navigator.mediaSession;
      ms.setActionHandler("play", () => a.play().catch(() => {}));
      ms.setActionHandler("pause", () => a.pause());
      ms.setActionHandler("previoustrack", () => api.step(-1));
      ms.setActionHandler("nexttrack", () => api.step(1));
    }
  } catch { /* optional API */ }
  return api;
})();

/* ==========================================================
   Menus (menu bar drop-downs + context menus)
   ========================================================== */
const Menu = (() => {
  const layer = $("#menu-layer");
  let cur = null;

  function close(fade) {
    if (!cur) return;
    const { node, owner } = cur; cur = null;
    if (owner) owner.classList.remove("open");
    if (fade) { node.classList.add("out"); setTimeout(() => node.remove(), 170); } else node.remove();
  }

  function build(items) {
    const m = el("div", "menu"); m.setAttribute("role", "menu");
    items.forEach(it => {
      if (it.sep) { m.append(el("div", "msep")); return; }
      const r = el("div", "mi" + (it.disabled ? " dis" : ""));
      r.setAttribute("role", "menuitem");
      if (it.disabled) r.setAttribute("aria-disabled", "true");
      r.innerHTML = `<span class="ck">${it.check ? I.sym("check") : ""}</span><span class="ml">${esc(it.label)}</span><span class="mh">${esc(it.hint || "")}</span>`;
      if (!it.disabled) r.addEventListener("click", e => {
        e.stopPropagation();
        const run = it.run;
        r.classList.add("blink");                       // macOS blinks the chosen item
        setTimeout(() => r.classList.remove("blink"), 50);
        setTimeout(() => close(true), 100);
        if (run) run();
      });
      m.append(r);
    });
    return m;
  }

  function open(items, x, y, owner) {
    close();
    const m = build(items);
    layer.append(m);
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = clamp(x, 6, Math.max(6, innerWidth - w - 6)) + "px";
    m.style.top = (y + h > innerHeight - 6 ? Math.max(6, y - h) : y) + "px";
    cur = { node: m, owner };
    if (owner) owner.classList.add("open");
  }

  document.addEventListener("pointerdown", e => {
    if (cur && !cur.node.contains(e.target) && !(cur.owner && cur.owner.contains(e.target))) close();
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  addEventListener("blur", () => close());
  addEventListener("resize", () => close());

  return { open, close, get isOpen() { return !!cur; }, get owner() { return cur && cur.owner; } };
})();

/* ==========================================================
   Windows: one Finder app, many Finder windows
   ========================================================== */
const winLayer = $("#windows"), deskEl = $("#desk");
const wins = [];
let seq = 0, zTop = 10;
const MIN_W = 460, MIN_H = 300;

/* Usable area (relative to #desk): from under the menu bar down to the top of the Dock */
function work() {
  const d = deskEl.getBoundingClientRect(), k = $("#dock").getBoundingClientRect();
  return { x: 0, y: 0, w: Math.round(d.width), h: Math.max(220, Math.round(k.top - d.top)) };
}
const rectOf = w => ({ x: w.el.offsetLeft, y: w.el.offsetTop, w: w.el.offsetWidth, h: w.el.offsetHeight });
const setRect = (w, r) => {
  const s = w.el.style;
  s.left = Math.round(r.x) + "px"; s.top = Math.round(r.y) + "px";
  s.width = Math.round(r.w) + "px"; s.height = Math.round(r.h) + "px";
};
function defaultRect(n) {
  const wa = work();
  if (mobile()) return { x: 6, y: 8, w: wa.w - 12, h: wa.h - 16 };
  const w = Math.max(MIN_W, Math.min(880, wa.w - 80)), h = Math.max(MIN_H, Math.min(540, wa.h - 60));
  const off = (n % 7) * 28;
  return {
    x: clamp(Math.round((wa.w - w) / 2 - 40 + off), 0, Math.max(0, wa.w - w)),
    y: clamp(Math.round((wa.h - h) / 2 - 10 + off), 0, Math.max(0, wa.h - h)),
    w: Math.min(w, wa.w), h: Math.min(h, wa.h)
  };
}

const cur = w => w.nav.stack[w.nav.i];
const activeWin = () => wins.find(w => w.el.classList.contains("active") && !w.mini) || null;

function activate(w) {
  wins.forEach(x => x.el.classList.toggle("active", x === w));
  w.el.style.zIndex = ++zTop;
}
function blurWins() { wins.forEach(x => x.el.classList.remove("active")); }
function focusTop() {
  const t = wins.filter(x => !x.mini && !x.closing).sort((a, b) => (+b.el.style.zIndex || 0) - (+a.el.style.zIndex || 0))[0];
  if (t) activate(t);
}
function focusWin(w) { if (w.mini) restore(w); else activate(w); }

/* Open: spring pop (and a zoom from the icon when it comes from one) */
function animOpen(w, from) {
  const node = w.el, r = node.getBoundingClientRect();
  let sc = .93;
  if (from) {
    node.style.transformOrigin = `${clamp(from.x - r.left, 0, r.width)}px ${clamp(from.y - r.top, 0, r.height)}px`;
    sc = .6;
  }
  const fade = animate(node, [{ opacity: 0 }, { opacity: 1 }], { duration: from ? 200 : 170, easing: "ease-out" });
  const pop = animate(node, [{ transform: `scale(${sc})` }, { transform: "scale(1)" }], { duration: from ? 460 : 400, easing: from ? EASE.out : POP });
  pop.onfinish = () => { pop.cancel(); fade.cancel(); node.style.transformOrigin = ""; };
}

function closeWin(w) {
  if (w.closing) return;
  w.closing = true;
  if (w.unsub) w.unsub();
  if (Player.state.owner === w.id) Player.stop();
  const wasActive = w.el.classList.contains("active");
  const a = animate(w.el, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.95)" }],
    { duration: 170, easing: EASE.in });
  const fin = () => {
    w.el.remove();
    const i = wins.indexOf(w); if (i > -1) wins.splice(i, 1);
    Dock.sync();
    if (wasActive) focusTop();
  };
  a.onfinish = fin; a.oncancel = fin;
}

/* Genie minimize toward the Finder icon.
   CSS can't warp a mesh, so the window collapses toward the icon while its
   outline is pinched into a curved funnel with clip-path — the funnel forms
   first, then the whole window is pulled into the Dock. */
const GENIE_EASE = bezier(.5, 0, .35, 1);
const smooth = x => x * x * (3 - 2 * x);
function genie(w) {
  const node = w.el, W = node.offsetWidth, H = node.offsetHeight;
  const r = node.getBoundingClientRect(), t = Dock.rectOf(w.kind === "settings" ? "settings" : "finder");
  const tx = t.left + t.width / 2 - r.left, ty = t.top + t.height * .5 - r.top;
  const N = 24, M = 10, frames = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = GENIE_EASE(u);
    const pinch = smooth(clamp(p / .6, 0, 1));
    const sy = 1 - .965 * Math.pow(p, 1.45), sx = 1 - .93 * Math.pow(p, 1.15);
    const L = [], R = [];
    for (let j = 0; j <= M; j++) {
      const v = j / M, S = pinch * Math.pow(v, 1.75);
      const cx = lerp(W / 2, tx, S), hw = W / 2 * (1 - .94 * S);
      L.push(`${(cx - hw).toFixed(1)}px ${(v * H).toFixed(1)}px`);
      R.unshift(`${(cx + hw).toFixed(1)}px ${(v * H).toFixed(1)}px`);
    }
    frames.push({ offset: u, transform: `scale(${sx.toFixed(4)},${sy.toFixed(4)})`, clipPath: `polygon(${L.concat(R).join(",")})`, opacity: u > .9 ? 1 - (u - .9) * 7 : 1 });
  }
  return { frames, origin: `${tx}px ${ty}px` };
}
function minimize(w) {
  if (w.mini || w.minimizing || w.closing) return;
  w.minimizing = true;
  w.miniAt = performance.now();
  w.el.classList.remove("active");
  const g = genie(w);
  w.el.style.transformOrigin = g.origin;
  const a = animate(w.el, g.frames, { duration: 560, easing: "linear" });
  a.onfinish = () => {
    w.mini = true; w.minimizing = false;
    w.el.classList.add("mini");
    a.cancel(); w.el.style.transformOrigin = "";
    focusTop();
  };
}
function restore(w) {
  if (!w.mini) return;
  const g = genie(w);                           // measured while still at its resting place
  w.mini = false;
  w.el.classList.remove("mini");
  activate(w);
  w.el.style.transformOrigin = g.origin;
  const a = animate(w.el, g.frames, { duration: 500, easing: "linear", direction: "reverse" });
  a.onfinish = () => { a.cancel(); w.el.style.transformOrigin = ""; };
}

function zoom(w) {
  if (w.mini || w.closing) return;
  const node = w.el;
  node.classList.add("geo");
  if (!w.max) {
    w.rest = rectOf(w); w.max = true;
    node.classList.add("max");
    setRect(w, work());
  } else {
    w.max = false;
    node.classList.remove("max");
    const wa = work(), r = w.rest || defaultRect(0);
    setRect(w, { x: clamp(r.x, 0, Math.max(0, wa.w - r.w)), y: clamp(r.y, 0, Math.max(0, wa.h - r.h)), w: Math.min(r.w, wa.w), h: Math.min(r.h, wa.h) });
  }
  clearTimeout(w.geoT);
  w.geoT = setTimeout(() => node.classList.remove("geo"), 460);
  $(".g", node).setAttribute("aria-label", w.max ? "Exit zoom" : "Zoom");
}

function relayoutWins() {
  const wa = work();
  wins.forEach(w => {
    w.el.classList.remove("geo");
    if (w.max) { setRect(w, wa); return; }
    if (mobile()) { setRect(w, { x: 6, y: 8, w: wa.w - 12, h: wa.h - 16 }); return; }
    const r = rectOf(w), ww = Math.min(Math.max(r.w, MIN_W), wa.w), hh = Math.min(Math.max(r.h, MIN_H), wa.h);
    setRect(w, { x: clamp(r.x, Math.min(0, wa.w - ww), Math.max(0, wa.w - ww)), y: clamp(r.y, 0, Math.max(0, wa.h - hh)), w: ww, h: hh });
  });
}

function minimizeAll() { wins.filter(w => !w.mini).forEach(minimize); }
function closeAll() { [...wins].forEach(closeWin); }

/* ----- Opening / navigating ----- */
function openFinder(loc = "home", o = {}) {
  const w = { id: ++seq, nav: { stack: [loc], i: 0 }, mini: false, max: false, rest: null, q: "", view: "icons", userView: false, unsub: null, onSearch: null, redraw: null };
  const node = el("section", "win");
  node.dataset.id = w.id;
  node.setAttribute("role", "group");
  node.innerHTML = template();
  w.el = node;
  winLayer.append(node);
  setRect(w, defaultRect(wins.length));
  wins.push(w);
  wire(w);
  render(w);
  activate(w);
  animOpen(w, o.from);
  return w;
}

/* Reuse a window that already shows the folder; otherwise open a new Finder window */
function openFolder(key, o = {}) {
  if (!LOCS[key]) return null;
  if (!o.fresh) {
    const w = [...wins].reverse().find(x => !x.closing && cur(x) === key);
    if (w) { focusWin(w); return w; }
  }
  return openFinder(key, o);
}

function finderClick() {
  const live = wins.filter(w => !w.closing && w.kind !== "settings");
  if (!live.length) return openFinder("home", { from: Dock.pointOf("finder") });
  const minis = live.filter(w => w.mini).sort((x, y) => (y.miniAt || 0) - (x.miniAt || 0));
  /* Like macOS: first click brings Finder forward, a click while it is already
     frontmost brings back the most recently minimized window. */
  if (live.some(w => !w.mini) && !activeWin()) return focusTop();
  if (minis.length) return restore(minis[0]);
  focusTop();
}

/* System Settings: one window, reused */
function openSettings() {
  let w = wins.find(x => x.kind === "settings" && !x.closing);
  if (w) { focusWin(w); return w; }
  w = { id: ++seq, kind: "settings", nav: { stack: ["settings"], i: 0 }, mini: false, max: false, rest: null, unsub: null };
  const node = el("section", "win settings-win");
  node.setAttribute("role", "group");
  node.setAttribute("aria-label", "Settings");
  node.innerHTML = window.PBXSettings.template(lightsMarkup(), resizeMarkup());
  w.el = node;
  winLayer.append(node);
  const wa = work(), r = defaultRect(wins.length);
  if (!mobile()) { r.w = Math.max(MIN_W, Math.min(720, wa.w - 80)); r.x = clamp(r.x + 70, 0, Math.max(0, wa.w - r.w)); }
  setRect(w, r);
  wins.push(w);
  wire(w);
  window.PBXSettings.mount(node);
  activate(w);
  animOpen(w, Dock.pointOf("settings"));
  Dock.sync();
  return w;
}

/* Show one exact beat / loop / kit in Finder (and optionally play it) */
function reveal(key, id, o = {}) {
  const items = C[key] || [];
  const i = items.findIndex(t => t.id === id);
  const finders = wins.filter(x => x.kind !== "settings" && !x.closing);
  let w = finders.find(x => cur(x) === key)
    || finders.sort((a, b) => (+b.el.style.zIndex || 0) - (+a.el.style.zIndex || 0))[0];
  if (w) {
    focusWin(w);
    if (cur(w) !== key) go(w, key); else render(w);          // re-render picks up newly published items
  } else w = openFinder(key, { from: Dock.pointOf("finder") });
  if (i < 0) return w;
  w.pick = id;
  if (w.redraw) w.redraw();
  if (o.play && key !== "drumkits") Player.play(key, i, w.id);  // synchronous: still inside the user's click
  const target = $(`[data-id="${CSS.escape(id)}"]`, w.el);
  if (target) { const box = $(".content", w.el); let y = 0; for (let n = target; n && n !== box; n = n.offsetParent) y += n.offsetTop;
    if (y < box.scrollTop + 30 || y + target.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = y - box.clientHeight / 2; }
  return w;
}

function go(w, loc, push = true) {
  if (!LOCS[loc] || loc === cur(w)) return;
  if (push) { w.nav.stack.splice(w.nav.i + 1); w.nav.stack.push(loc); w.nav.i++; }
  render(w);
}
function back(w) { if (w.nav.i > 0) { w.nav.i--; render(w); } }
function fwd(w) { if (w.nav.i < w.nav.stack.length - 1) { w.nav.i++; render(w); } }

/* ----- Window markup & behaviour ----- */
const lightsMarkup = () => `<div class="lights" role="group" aria-label="Window controls">
    <button class="r" type="button" aria-label="Close"><svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1.6 1.6l4.8 4.8M6.4 1.6L1.6 6.4" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg></button>
    <button class="y" type="button" aria-label="Minimize"><svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1.2 4h5.6" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg></button>
    <button class="g" type="button" aria-label="Zoom"><svg viewBox="0 0 8 8" aria-hidden="true"><path fill="currentColor" d="M1.3 6.7V3.2L4.8 6.7zM6.7 1.3v3.5L3.2 1.3z"/></svg></button>
  </div>`;
const resizeMarkup = () => ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map(d => `<i class="rz ${d}" data-d="${d}"></i>`).join("");

function template() {
  const lights = lightsMarkup();
  const item = k => `<button class="si" type="button" data-k="${k}">${I.sym(LOCS[k].glyph)}<span>${esc(LOCS[k].label)}</span></button>`;
  return `${lights}
    <aside class="side"><div class="sidetop drag"></div>
      <div class="sgrp">${item("home")}</div>
      <h6>Favorites</h6>
      <div class="sgrp">${FKEYS.map(item).join("")}</div>
    </aside>
    <div class="pane">
      <div class="toolbar drag">
        <div class="pill navb"><button class="tbtn bk" type="button" aria-label="Back">${I.sym("chevL")}</button><button class="tbtn fw" type="button" aria-label="Forward">${I.sym("chevR")}</button></div>
        <div class="tbtitle"></div>
        <div class="pill seg"><button class="tbtn vi" type="button" data-v="icons" aria-label="as Icons">${I.sym("viewIcons")}</button><button class="tbtn vl" type="button" data-v="list" aria-label="as List">${I.sym("viewList")}</button></div>
        <label class="search" aria-label="Search">${I.sym("search")}<input type="search" placeholder="Search" aria-label="Search" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      </div>
      <div class="content"></div>
      <div class="status" aria-live="polite"></div>
    </div>
    ${resizeMarkup()}`;
}

function wire(w) {
  const n = w.el;
  n.addEventListener("pointerdown", () => { Desktop.clearSel(); if (!w.mini) activate(w); }, true);

  $(".r", n).addEventListener("click", () => closeWin(w));
  $(".y", n).addEventListener("click", () => minimize(w));
  $(".g", n).addEventListener("click", () => zoom(w));
  if (w.kind !== "settings") wireFinder(w);
  wireChrome(w);
}

function wireFinder(w) {
  const n = w.el;
  $(".bk", n).addEventListener("click", () => back(w));
  $(".fw", n).addEventListener("click", () => fwd(w));
  $$(".si", n).forEach(b => b.addEventListener("click", () => go(w, b.dataset.k)));
  $$(".seg .tbtn", n).forEach(b => b.addEventListener("click", () => { w.view = b.dataset.v; w.userView = true; paintView(w); if (w.redraw) w.redraw(); }));

  /* Search pill: a magnifier that expands into a field, as in Tahoe */
  const box = $(".search", n), input = $("input", box);
  const openSearch = () => { box.classList.add("open"); input.focus(); };
  const closeSearch = () => { if (!input.value) box.classList.remove("open"); };
  box.addEventListener("click", () => { if (!box.classList.contains("open")) openSearch(); });
  input.addEventListener("blur", closeSearch);
  input.addEventListener("input", () => { w.q = input.value; if (w.onSearch) w.onSearch(); });
  input.addEventListener("keydown", e => {
    if (e.key === "Escape") { input.value = ""; w.q = ""; if (w.onSearch) w.onSearch(); input.blur(); e.stopPropagation(); }
  });

  /* Toolbar divider appears once the content scrolls under it */
  const content = $(".content", n), pane = $(".pane", n);
  content.addEventListener("scroll", () => pane.classList.toggle("scrolled", content.scrollTop > 2), { passive: true });

}

function wireChrome(w) {
  const n = w.el;
  /* Move the window by its toolbar / sidebar header (GPU-translated, committed on release) */
  $$(".drag", n).forEach(h => {
    h.addEventListener("dblclick", e => { if (!e.target.closest("button,input,label,a")) zoom(w); });
    h.addEventListener("pointerdown", e => {
      if (e.button || e.target.closest("button,input,label,a") || w.max || mobile()) return;
      const sx = e.clientX, sy = e.clientY, s = rectOf(w), wa = work();
      let nx = s.x, ny = s.y;
      h.setPointerCapture(e.pointerId);
      n.classList.add("dragging");
      const apply = ev => {
        if (!ev) return;
        nx = clamp(s.x + ev.clientX - sx, -s.w + 110, wa.w - 110);
        ny = clamp(s.y + ev.clientY - sy, 0, deskEl.clientHeight - 36);
        if (HAS_TRANSLATE) n.style.translate = `${nx - s.x}px ${ny - s.y}px`;
        else { n.style.left = nx + "px"; n.style.top = ny + "px"; }
      };
      const mv = perFrame(apply);
      const up = () => {
        mv.flush();
        h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up);
        n.style.left = nx + "px"; n.style.top = ny + "px"; n.style.translate = "";
        n.classList.remove("dragging");
      };
      h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
    });
  });

  /* Resize from any edge or corner */
  $$(".rz", n).forEach(h => h.addEventListener("pointerdown", e => {
    if (e.button || w.max || mobile()) return;
    e.preventDefault();
    const dir = h.dataset.d, s = rectOf(w), sx = e.clientX, sy = e.clientY, wa = work();
    h.setPointerCapture(e.pointerId);
    n.classList.add("resizing");
    const mv = perFrame(ev => {
      if (!ev) return;
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      let { x, y, w: ww, h: hh } = s;
      if (dir.includes("e")) ww = clamp(s.w + dx, MIN_W, Math.max(MIN_W, wa.w - s.x));
      if (dir.includes("s")) hh = clamp(s.h + dy, MIN_H, Math.max(MIN_H, wa.h - s.y));
      if (dir.includes("w")) { ww = clamp(s.w - dx, MIN_W, Math.max(MIN_W, s.x + s.w)); x = s.x + s.w - ww; }
      if (dir.includes("n")) { hh = clamp(s.h - dy, MIN_H, Math.max(MIN_H, s.y + s.h)); y = s.y + s.h - hh; }
      setRect(w, { x, y, w: ww, h: hh });
    });
    const up = () => { mv.flush(); n.classList.remove("resizing"); h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); };
    h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
  }));
}

/* ----- Rendering the current location ----- */
function setStatus(w, count) { $(".status", w.el).textContent = count + (count === 1 ? " item" : " items"); }
function paintView(w) {
  $$(".seg .tbtn", w.el).forEach(b => b.classList.toggle("on", b.dataset.v === w.view));
}

function render(w) {
  const loc = cur(w), meta = LOCS[loc], n = w.el;
  if (w.unsub) { w.unsub(); w.unsub = null; }
  w.onSearch = null; w.redraw = null; w.q = ""; w.pick = null;
  const input = $(".search input", n);
  input.value = ""; $(".search", n).classList.remove("open");
  if (!w.userView) w.view = meta.kind === "home" ? "icons" : "list";
  $(".seg", n).style.display = meta.kind === "kits" ? "none" : "";
  paintView(w);
  $(".tbtitle", n).textContent = meta.label;
  n.setAttribute("aria-label", meta.label + " — Finder");
  $$(".si", n).forEach(b => b.classList.toggle("on", b.dataset.k === loc));
  $(".bk", n).disabled = w.nav.i === 0;
  $(".fw", n).disabled = w.nav.i >= w.nav.stack.length - 1;
  const c = $(".content", n), v = el("div", "view");
  c.replaceChildren(v); c.scrollTop = 0;
  $(".pane", n).classList.remove("scrolled");
  if (meta.kind === "home") homeView(w, v);
  else if (meta.kind === "audio") audioView(w, v, loc);
  else kitsView(w, v);
}

function homeView(w, v) {
  const draw = () => {
    const q = w.q.trim().toLowerCase();
    const list = FKEYS.filter(k => FOLDERS[k].label.toLowerCase().includes(q));
    if (!list.length) v.innerHTML = `<div class="empty">No results for “${esc(w.q)}”</div>`;
    else if (w.view === "list") v.innerHTML = `<div class="lh"><span>Name</span><span>Details</span><span>Kind</span></div>` +
      list.map(k => `<div class="row" tabindex="0" role="button" data-k="${k}"><span class="nm"><span class="fic">${I.folder(FOLDERS[k].glyph, true)}</span><b>${esc(FOLDERS[k].label)}</b></span><span class="dt">${k === "drumkits" ? (C.drumkits || []).length : (C[k] || []).length} items</span><span class="kd">Folder</span></div>`).join("");
    else v.innerHTML = `<div class="icongrid">${list.map(k => `<div class="fi" tabindex="0" role="button" data-k="${k}" aria-label="${esc(FOLDERS[k].label)} folder"><div class="gi">${I.folder(FOLDERS[k].glyph)}</div><span>${esc(FOLDERS[k].label)}</span></div>`).join("")}</div>`;
    setStatus(w, list.length);
  };
  const select = f => { $$(".fi,.row", v).forEach(x => x.classList.toggle(x.classList.contains("fi") ? "sel" : "on", x === f)); };
  const target = e => e.target.closest(".fi,.row");
  v.addEventListener("click", e => {
    const f = target(e);
    select(f);
    if (f && matchMedia("(pointer:coarse)").matches) go(w, f.dataset.k);
  });
  v.addEventListener("dblclick", e => { const f = target(e); if (f) go(w, f.dataset.k); });
  v.addEventListener("keydown", e => { const f = target(e); if (f && e.key === "Enter") go(w, f.dataset.k); });
  w.onSearch = w.redraw = draw; draw();
}

function kitsView(w, v) {
  const all = C.drumkits || [];
  const draw = () => {
    const q = w.q.trim().toLowerCase();
    const list = all.filter(d => (d.title + " " + (d.desc || "")).toLowerCase().includes(q));
    v.innerHTML = list.length
      ? `<div class="grid">${list.map(d => `<article class="card${w.pick && w.pick === d.id ? " picked" : ""}" data-id="${esc(d.id)}"><div class="cv">${I.sym("drum")}${d.cover ? `<img src="${esc(d.cover)}" alt="${esc(d.title)} cover" loading="lazy" decoding="async" draggable="false">` : ""}</div><div class="tx"><b>${esc(d.title)}</b><p>${esc(d.desc)}</p>${d.url ? `<a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Get</a>` : ""}</div></article>`).join("")}</div>`
      : `<div class="empty">${all.length ? "No results for “" + esc(w.q) + "”" : "This folder is empty."}</div>`;
    $$(".cv img", v).forEach(img => img.addEventListener("error", () => img.remove()));
    setStatus(w, list.length);
  };
  w.onSearch = w.redraw = draw; draw();
}

function audioView(w, v, key) {
  const meta = FOLDERS[key], all = C[key] || [];
  v.innerHTML = `
    <div class="np">
      <div class="art">${I.sym("note")}</div>
      <div class="inf">
        <div class="t">Not Playing</div><div class="s">${esc(meta.label)}</div>
        <div class="seekrow"><span class="tc">0:00</span><input class="seek" type="range" min="0" max="1000" value="0" aria-label="Seek"><span class="td">0:00</span></div>
        <div class="ctl">
          <button class="cb pv" type="button" aria-label="Previous">${I.sym("prev")}</button>
          <button class="cb bk10" type="button" aria-label="Back 10 seconds">${I.sym("back10")}</button>
          <button class="cb big pl" type="button" aria-label="Play">${I.sym("play")}</button>
          <button class="cb fw10" type="button" aria-label="Forward 10 seconds">${I.sym("fwd10")}</button>
          <button class="cb nx" type="button" aria-label="Next">${I.sym("next")}</button>
          <div class="vol">${I.sym("vol0")}<input class="vl" type="range" min="0" max="100" value="80" aria-label="Volume">${I.sym("vol3")}</div>
        </div>
      </div>
    </div>
    <div class="files"></div>`;
  const q = s => $(s, v);
  const seek = q(".seek"), vl = q(".vl"), pl = q(".pl"), art = q(".art"), listEl = q(".files");
  const titleEl = q(".t"), subEl = q(".s"), tc = q(".tc"), td = q(".td");
  const paint = (inp, val, max) => inp.style.setProperty("--p", (val / max * 100) + "%");
  let seeking = false;

  const drawRows = () => {
    const f = w.q.trim().toLowerCase();
    const shown = all.map((s, i) => ({ s, i })).filter(({ s }) => (s.title + " " + (s.info || "")).toLowerCase().includes(f));
    const more = s => key === "loops" ? `<button type="button" class="more" aria-haspopup="menu" aria-label="More options for ${esc(s.title)}">${I.sym("more")}</button>` : "";
    if (!shown.length) listEl.innerHTML = `<div class="empty">${all.length ? "No results for “" + esc(w.q) + "”" : "This folder is empty."}</div>`;
    else if (w.view === "icons") listEl.innerHTML = `<div class="icongrid">${shown.map(({ s, i }) => `<div class="fi" role="button" tabindex="0" data-i="${i}" data-id="${esc(s.id)}" aria-label="${esc(s.title)}"><div class="gi">${I.audioDoc(extOf(s.file))}</div><span>${esc(s.title)}</span>${more(s)}</div>`).join("")}</div>`;
    else listEl.innerHTML = `<div class="lh"><span>Name</span><span>Details</span><span>Kind</span></div><div class="list" role="list">${shown.map(({ s, i }) => `<div class="row${key === "loops" ? " has-more" : ""}" role="listitem" tabindex="0" data-i="${i}" data-id="${esc(s.id)}"><span class="nm"><span class="fic">${I.file()}<span class="eq"><i></i><i></i><i></i></span></span><b>${esc(s.title)}</b></span><span class="dt">${esc(s.info)}</span><span class="kd">${esc(kindOf(s.file))}</span>${more(s)}</div>`).join("")}</div>`;
    setStatus(w, shown.length);
    sync();
  };

  const sync = () => {
    const s = Player.state, t = s.i >= 0 ? Player.track() : null;
    titleEl.textContent = t ? t.title : "Not Playing";
    subEl.classList.toggle("err", !!s.error);
    subEl.textContent = s.error ? s.error : t ? [FOLDERS[s.key].label, t.info].filter(Boolean).join(" · ") : meta.label;
    pl.innerHTML = I.sym(Player.playing ? "pause" : "play");
    pl.setAttribute("aria-label", Player.playing ? "Pause" : "Play");
    art.classList.toggle("spin", Player.playing);
    $$("[data-i]", listEl).forEach(r => {
      const on = s.key === key && +r.dataset.i === s.i;
      r.classList.toggle(r.classList.contains("fi") ? "sel" : "on", on || (!!w.pick && r.dataset.id === w.pick));
      r.classList.toggle("playing", on && Player.playing);
    });
    if (!seeking) vl.value = Math.round(Player.volume * 100);
    paint(vl, vl.value, 100);
    tick();
  };
  const tick = () => {
    if (seeking) return;
    const d = Player.duration, t = Player.time;
    tc.textContent = fmt(t); td.textContent = fmt(d);
    seek.value = d ? t / d * 1000 : 0;
    paint(seek, seek.value, 1000);
  };

  const play = i => Player.load(key, i, w.id);
  listEl.addEventListener("click", e => { if (e.target.closest(".more")) return; const r = e.target.closest("[data-i]"); if (r) { w.pick = null; play(+r.dataset.i); sync(); } });
  listEl.addEventListener("keydown", e => { if (e.target.closest(".more")) return; const r = e.target.closest("[data-i]"); if (r && e.key === "Enter") play(+r.dataset.i); });

  /* Player buttons never keep focus, so a later Space can't "press" them again */
  const ctl = q(".ctl");
  ctl.addEventListener("mousedown", e => { if (e.target.closest("button")) e.preventDefault(); });
  ctl.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const loaded = Player.state.i >= 0;
    if (b.classList.contains("pl")) { loaded ? Player.toggle() : play(0); }
    else if (b.classList.contains("pv")) { loaded ? Player.step(-1) : all.length && play(all.length - 1); }
    else if (b.classList.contains("nx")) { loaded ? Player.step(1) : all.length && play(0); }
    else if (b.classList.contains("bk10")) Player.seekBy(-10);
    else if (b.classList.contains("fw10")) Player.seekBy(10);
    b.blur();
  });

  seek.addEventListener("input", () => { seeking = true; paint(seek, seek.value, 1000); tc.textContent = fmt(seek.value / 1000 * Player.duration); });
  seek.addEventListener("change", () => { Player.seekTo(seek.value / 1000); seeking = false; tick(); });
  vl.addEventListener("input", () => { Player.setVolume(vl.value / 100); });

  w.unsub = Player.on(ev => { if (ev === "time") tick(); else sync(); });
  w.onSearch = w.redraw = drawRows;
  paint(seek, 0, 1000);
  drawRows();
}

/* ==========================================================
   Dock: Finder + your links
   ========================================================== */
const Dock = (() => {
  const dock = $("#dock");
  const DEFS = [
    { id: "finder", kind: "finder", label: "Finder", icon: () => I.finder() },
    { id: "settings", kind: "settings", label: "Settings", icon: () => I.gear() },
    { sep: true },
    { id: "youtube",   kind: "link", icon: () => I.youtube() },
    { id: "instagram", kind: "link", icon: () => I.instagram() },
    { id: "traktrain", kind: "link", icon: () => I.traktrain() },
    { id: "email",     kind: "link", icon: () => I.mail() }
  ];
  const PAD = 15, SEP = 3;                         // Dock padding, separator width incl. margins
  const items = [];
  let base = 56, gap = 14, restW = 0, mouseX = null, raf = 0, last = 0, cur = [];
  const MAXS = 1.75;

  DEFS.forEach(d => {
    if (d.sep) {
      const s = el("span", "dsep"); s.setAttribute("role", "separator");
      dock.append(s); items.push({ sep: true, el: s }); return;
    }
    const link = d.kind === "link", conf = L[d.id] || {};
    d.label = d.label || conf.label || d.id;
    const n = el(link ? "a" : "button", "di");
    if (link) {
      n.href = conf.url || "#";
      if (!/^mailto:/i.test(n.href)) { n.target = "_blank"; n.rel = "noopener noreferrer"; }
    } else n.type = "button";
    n.setAttribute("aria-label", d.label);
    n.innerHTML = `<span class="tip">${esc(d.label)}</span><span class="ic">${d.icon()}</span><i class="dot"></i>`;
    if (d.kind === "finder") n.classList.add("run");      // Finder is always running: exactly one icon
    if (link && conf.icon) {                              // optional custom image, falls back to the built-in SVG
      const img = new Image(); img.alt = ""; img.draggable = false;
      img.onload = () => { $(".ic", n).replaceChildren(img); };
      img.src = conf.icon;
    }
    n.addEventListener("click", () => {
      bounce(it);
      if (d.kind === "finder") finderClick();
      else if (d.kind === "settings") openSettings();
    });
    n.addEventListener("dragstart", e => e.preventDefault());
    const it = { id: d.id, d, el: n };
    n.__it = it;
    dock.append(n); items.push(it);
  });
  cur = items.map(() => 1);

  const find = id => items.find(i => i.id === id);
  const rectOf = id => find(id).el.getBoundingClientRect();
  const pointOf = id => { const r = rectOf(id); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  /* macOS-style bounce: rise, fall, smaller second hop */
  function bounce(it) {
    const ic = $(".ic", it.el); if (!ic || reduced()) return;
    const h = Math.round(it.el.offsetHeight * .5);
    ic.animate([
      { transform: "translateY(0)", easing: "cubic-bezier(.2,.7,.35,1)" },
      { offset: .3, transform: `translateY(${-h}px)`, easing: "cubic-bezier(.65,0,.85,.4)" },
      { offset: .6, transform: "translateY(0)", easing: "cubic-bezier(.2,.7,.35,1)" },
      { offset: .78, transform: `translateY(${-h * .3}px)`, easing: "cubic-bezier(.65,0,.85,.4)" },
      { transform: "translateY(0)" }
    ], { duration: 720 });
  }

  /* Size the Dock so every icon fits the viewport */
  function layout() {
    const n = items.filter(i => !i.sep).length, seps = items.length - n;
    const max = innerWidth >= 1800 ? 64 : 56;
    let b = max;
    for (; b > 30; b--) {
      const g = Math.round(b * .25);
      if (PAD * 2 + n * b + seps * SEP + g * (items.length - 1) <= innerWidth - 12) break;
    }
    base = b; gap = Math.round(b * .25);
    root.style.setProperty("--base", base + "px");
    dock.style.gap = gap + "px";
    restW = PAD * 2 + n * base + seps * SEP + gap * (items.length - 1);
    cur = items.map(() => 1);
    items.forEach(i => { if (!i.sep) i.el.style.width = i.el.style.height = base + "px"; });
  }

  /* Centres of the icons at rest. Distances are measured against these so the
     magnification doesn't feed back on itself while icons are growing. */
  function restCentres() {
    let x = (innerWidth - restW) / 2 + PAD;
    return items.map(i => { const w = i.sep ? SEP : base, c = x + w / 2; x += w + gap; return c; });
  }
  const bell = x => x >= 1 ? 0 : (Math.cos(Math.PI * x) + 1) / 2;

  function frame(t) {
    const dt = Math.min(48, t - last || 16); last = t;
    const k = 1 - Math.exp(-dt / 50), rc = mouseX == null ? null : restCentres(), range = base * 2.5;
    let moving = false;
    items.forEach((it, i) => {
      if (it.sep) return;
      const target = rc ? 1 + (MAXS - 1) * bell(Math.abs(mouseX - rc[i]) / range) : 1;
      const d = target - cur[i];
      if (Math.abs(d) > .002) { cur[i] += d * k; moving = true; } else cur[i] = target;
      const px = (Math.round(base * cur[i] * 10) / 10) + "px";
      it.el.style.width = px; it.el.style.height = px;
    });
    raf = moving ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  dock.addEventListener("pointermove", e => { if (e.pointerType === "touch") return; mouseX = e.clientX; kick(); }, { passive: true });
  dock.addEventListener("pointerleave", () => { mouseX = null; kick(); });

  /* Finder context menu: window list + New Finder Window (links keep the browser's own menu) */
  dock.addEventListener("contextmenu", e => {
    const n = e.target.closest(".di"); if (!n || n.__it.d.kind === "link") return;
    if (n.__it.d.kind === "settings") { e.preventDefault(); Menu.open([{ label: "Open", run: openSettings }], e.clientX, e.clientY - 4); return; }
    e.preventDefault();
    const live = wins.filter(w => !w.closing && w.kind !== "settings"), top = activeWin();
    const menu = live.map(w => ({ label: LOCS[w.nav.stack[w.nav.i]].label, check: w === top, hint: w.mini ? "Minimized" : "", run: () => focusWin(w) }));
    if (menu.length) menu.push({ sep: true });
    menu.push({ label: "New Finder Window", run: () => openFinder("home", { from: pointOf("finder") }) });
    Menu.open(menu, e.clientX, e.clientY - 4);
  });

  const sync = () => find("settings").el.classList.toggle("run", wins.some(w => w.kind === "settings"));
  return { layout, rectOf, pointOf, bounce, items, sync };
})();

/* ==========================================================
   Desktop: blue folders. Free placement (no grid), marquee
   selection, drag & drop. Positions are randomised on every visit.
   ========================================================== */
const Desktop = (() => {
  const layer = $("#icons");
  const items = FKEYS.map(k => ({ k, fx: 0, fy: 0, sel: false, el: null }));
  let CW = 96, CH = 104, last = { k: null, t: 0 };
  const MX = 16, MY = 10;

  const area = () => ({ W: layer.clientWidth, H: work().h });
  const px = it => { const { W, H } = area(); return { x: it.fx * Math.max(0, W - CW - MX * 2) + MX, y: it.fy * Math.max(0, H - CH - MY * 2) + MY }; };
  const setFrac = (it, x, y) => {
    const { W, H } = area();
    it.fx = clamp((x - MX) / Math.max(1, W - CW - MX * 2), 0, 1);
    it.fy = clamp((y - MY) / Math.max(1, H - CH - MY * 2), 0, 1);
  };
  const place = it => { const p = px(it); it.el.style.left = p.x + "px"; it.el.style.top = p.y + "px"; };
  const overlaps = (a, b) => Math.abs(a.x - b.x) < CW * .86 && Math.abs(a.y - b.y) < CH * .9;
  const free = (pt, others) => others.every(o => !overlaps(pt, o));
  const bounded = pt => { const { W, H } = area(); return { x: clamp(pt.x, MX, W - CW - MX), y: clamp(pt.y, MY, H - CH - MY) }; };

  /* Closest non-overlapping spot to where the folder was dropped */
  function nudge(pt, others) {
    pt = bounded(pt);
    if (free(pt, others)) return pt;
    for (let r = 10; r < 700; r += 10) {
      for (let a = 0; a < 360; a += 20) {
        const c = bounded({ x: pt.x + Math.cos(a * Math.PI / 180) * r, y: pt.y + Math.sin(a * Math.PI / 180) * r });
        if (free(c, others)) return c;
      }
    }
    return pt;
  }

  /* New random arrangement, steering clear of where the first window opens */
  function randomise() {
    const { W, H } = area(), avoid = defaultRect(0), placed = [];
    const hitsWin = p => !mobile() && p.x + CW > avoid.x - 10 && p.x < avoid.x + avoid.w + 10 && p.y + CH > avoid.y - 10 && p.y < avoid.y + avoid.h + 10;
    items.forEach(it => {
      let pt = null;
      for (let pass = 0; pass < 2 && !pt; pass++) {
        for (let i = 0; i < 300 && !pt; i++) {
          const c = { x: MX + Math.random() * Math.max(1, W - CW - MX * 2), y: MY + Math.random() * Math.max(1, H - CH - MY * 2) };
          if (free(c, placed) && (pass || !hitsWin(c))) pt = c;
        }
      }
      pt = pt || nudge({ x: MX, y: MY }, placed);
      placed.push(pt); setFrac(it, pt.x, pt.y);
    });
  }

  function layout() {
    const small = innerWidth < 700;
    CW = small ? 80 : 96; CH = small ? 92 : 104;
    root.style.setProperty("--cw", CW + "px"); root.style.setProperty("--ch", CH + "px"); root.style.setProperty("--is", (small ? 56 : 68) + "px");
    items.forEach(place);
  }

  const setSel = (it, on) => { it.sel = on; it.el.classList.toggle("sel", on); };
  const clearSel = () => items.forEach(i => { if (i.sel) setSel(i, false); });
  const selectAll = () => items.forEach(i => setSel(i, true));

  function openItem(it, o = {}) {
    const g = $(".gi", it.el).getBoundingClientRect();
    openFolder(it.k, { from: { x: g.left + g.width / 2, y: g.top + g.height / 2 }, fresh: !!o.fresh });
  }

  function drop(starts, dx, dy) {
    const group = starts.map(s => s.it);
    const others = items.filter(i => !group.includes(i)).map(px);
    group.forEach(it => {
      const s = starts.find(x => x.it === it);
      const want = { x: s.x + dx, y: s.y + dy };
      const fin = nudge(want, others);
      others.push(fin);
      setFrac(it, fin.x, fin.y);
      const p = px(it);
      it.el.style.left = p.x + "px"; it.el.style.top = p.y + "px"; it.el.style.translate = "";
      it.el.classList.remove("dragging");
      const mx = want.x - p.x, my = want.y - p.y;          // glide from the drop point to the settled spot
      if (Math.abs(mx) + Math.abs(my) > 2 && !reduced()) it.el.animate([{ transform: `translate(${mx}px,${my}px)` }, { transform: "none" }], { duration: 240, easing: EASE.out });
    });
  }

  items.forEach(it => {
    const m = FOLDERS[it.k], n = el("div", "dsk");
    n.tabIndex = 0; n.setAttribute("role", "button"); n.setAttribute("aria-label", m.label + " folder");
    n.innerHTML = `<div class="gi">${I.folder(m.glyph)}</div><div class="lb">${esc(m.label)}</div>`;
    n.addEventListener("dragstart", e => e.preventDefault());
    it.el = n; layer.append(n);

    n.addEventListener("pointerdown", e => {
      if (e.button && e.pointerType === "mouse") return;
      e.stopPropagation();
      Menu.close(); blurWins();
      const mod = e.shiftKey || e.metaKey || e.ctrlKey;
      let toggleOff = false, collapse = false;
      if (!it.sel) { if (!mod) clearSel(); setSel(it, true); }
      else if (mod) toggleOff = true;
      else if (items.filter(i => i.sel).length > 1) collapse = true;

      const sx = e.clientX, sy = e.clientY;
      let moved = false, starts = null, dx = 0, dy = 0;
      n.setPointerCapture(e.pointerId);
      const mv = perFrame(ev => {
        if (!ev) return;
        dx = ev.clientX - sx; dy = ev.clientY - sy;
        if (!moved) {
          if (Math.hypot(dx, dy) < 4) return;
          moved = true;
          starts = items.filter(i => i.sel).map(i => ({ it: i, ...px(i) }));
          starts.forEach(s => s.it.el.classList.add("dragging"));
        }
        const { W, H } = area();
        starts.forEach(s => {
          const cx = clamp(s.x + dx, 0, W - CW), cy = clamp(s.y + dy, 0, H - CH);
          s.it.el.style.translate = `${cx - s.x}px ${cy - s.y}px`;
        });
      });
      const up = ev => {
        mv.flush();
        n.removeEventListener("pointermove", mv); n.removeEventListener("pointerup", up); n.removeEventListener("pointercancel", up);
        if (moved) { drop(starts, dx, dy); return; }
        if (toggleOff) { setSel(it, false); return; }
        if (collapse) { clearSel(); setSel(it, true); }
        const now = performance.now();
        if (ev.pointerType === "touch" || (last.k === it.k && now - last.t < 420)) { last = { k: null, t: 0 }; openItem(it); }
        else last = { k: it.k, t: now };
      };
      n.addEventListener("pointermove", mv, { passive: true }); n.addEventListener("pointerup", up); n.addEventListener("pointercancel", up);
    });
    n.addEventListener("keydown", e => { if (e.key === "Enter") openItem(it); });
  });

  /* Marquee selection on empty desktop */
  const marquee = el("div"); marquee.id = "marquee"; marquee.hidden = true; layer.append(marquee);
  layer.addEventListener("pointerdown", e => {
    if (e.target !== layer || (e.button && e.pointerType === "mouse")) return;
    Menu.close(); blurWins();
    const add = e.shiftKey || e.metaKey || e.ctrlKey;
    if (!add) clearSel();
    const lr = layer.getBoundingClientRect(), sx = e.clientX - lr.left, sy = e.clientY - lr.top;
    const base = new Set(items.filter(i => i.sel));
    let started = false;
    layer.setPointerCapture(e.pointerId);
    const boxes = items.map(it => {
      const a = $(".gi", it.el).getBoundingClientRect(), b = $(".lb", it.el).getBoundingClientRect();
      return { it, l: Math.min(a.left, b.left) - lr.left, t: a.top - lr.top, r: Math.max(a.right, b.right) - lr.left, b: b.bottom - lr.top };
    });
    const mv = perFrame(ev => {
      if (!ev) return;
      const x = ev.clientX - lr.left, y = ev.clientY - lr.top;
      if (!started) { if (Math.hypot(x - sx, y - sy) < 4) return; started = true; marquee.hidden = false; }
      const r = { x: Math.min(x, sx), y: Math.min(y, sy), w: Math.abs(x - sx), h: Math.abs(y - sy) };
      Object.assign(marquee.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
      boxes.forEach(b => setSel(b.it, (b.l < r.x + r.w && b.r > r.x && b.t < r.y + r.h && b.b > r.y) || base.has(b.it)));
    });
    const up = () => {
      mv.flush(); marquee.hidden = true;
      layer.removeEventListener("pointermove", mv); layer.removeEventListener("pointerup", up); layer.removeEventListener("pointercancel", up);
    };
    layer.addEventListener("pointermove", mv, { passive: true }); layer.addEventListener("pointerup", up); layer.addEventListener("pointercancel", up);
  });

  /* Context menus */
  layer.addEventListener("contextmenu", e => {
    e.preventDefault();
    const d = e.target.closest(".dsk"), it = d && items.find(i => i.el === d);
    if (it) {
      if (!it.sel) { clearSel(); setSel(it, true); }
      Menu.open([
        { label: "Open", run: () => openItem(it) },
        { label: "Open in New Finder Window", run: () => openItem(it, { fresh: true }) }
      ], e.clientX, e.clientY);
    } else {
      clearSel(); blurWins();
      Menu.open([
        { label: "New Finder Window", run: () => openFinder("home") },
        { sep: true },
        { label: "Select All", run: selectAll }
      ], e.clientX, e.clientY);
    }
  });

  return { layout, randomise, clearSel, selectAll };
})();

/* ==========================================================
   Menu bar
   ========================================================== */
const MENUS = [
  { id: "apple", logo: true, items: () => [
    { label: "About " + SITE, run: () => openFolder("home") }
  ] },
  { id: "finder", app: true, label: "Finder", items: () => [
    { label: "New Finder Window", run: () => openFinder("home") },
    { sep: true },
    { label: "Minimize All", disabled: !wins.some(w => !w.mini), run: minimizeAll },
    { label: "Close All Windows", disabled: !wins.length, run: closeAll }
  ] },
  { id: "file", label: "File", hide: true, items: () => {
    const w = activeWin();
    return [
      { label: "New Finder Window", run: () => openFinder("home") },
      { sep: true },
      { label: "Close Window", disabled: !w, run: () => w && closeWin(w) }
    ];
  } },
  { id: "edit", label: "Edit", hide: true, items: () => [
    { label: "Select All", run: () => Desktop.selectAll() }
  ] },
  { id: "view", label: "View", hide: true, items: () => [
    { label: document.fullscreenElement ? "Exit Full Screen" : "Enter Full Screen", disabled: !document.fullscreenEnabled,
      run: () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch { /* unsupported */ } } }
  ] },
  { id: "go", label: "Go", hide: true, items: () => {
    const w = activeWin();
    return [
      { label: "Back", disabled: !w || w.nav.i === 0, run: () => w && back(w) },
      { label: "Forward", disabled: !w || w.nav.i >= w.nav.stack.length - 1, run: () => w && fwd(w) }
    ];
  } },
  { id: "window", label: "Window", hide: true, items: () => {
    const w = activeWin(), live = wins.filter(x => !x.closing && cur(x) !== "home");
    return [
      { label: "Minimize", disabled: !w, run: () => w && minimize(w) },
      { label: "Zoom", disabled: !w, run: () => w && zoom(w) },
      ...(live.length ? [{ sep: true }, ...live.map(x => ({ label: LOCS[cur(x)].label, check: x === w, hint: x.mini ? "Minimized" : "", run: () => focusWin(x) }))] : [])
    ];
  } },
  { id: "help", label: "Help", hide: true, items: () => [
    { label: "Email " + SITE, run: () => openExternal(L.email) }
  ] }
];

(() => {
  const host = $("#menus");
  MENUS.forEach(m => {
    const b = el("button", "mb" + (m.logo ? " logo" : "") + (m.app ? " app" : "") + (m.hide ? " hide-sm" : ""));
    b.type = "button";
    b.innerHTML = m.logo ? I.apple() : esc(m.label);
    b.setAttribute("aria-haspopup", "menu");
    if (m.logo) b.setAttribute("aria-label", "Apple menu");
    const show = () => { const r = b.getBoundingClientRect(); Menu.open(m.items(), r.left, r.bottom + 2, b); };
    b.addEventListener("click", () => { if (Menu.owner === b) Menu.close(); else show(); });
    b.addEventListener("pointerenter", () => { if (Menu.isOpen && Menu.owner && Menu.owner !== b && Menu.owner.classList.contains("mb")) show(); });
    host.append(b);
  });

  const sp = $("#x-spotify"), am = $("#x-music");
  sp.innerHTML = I.spotify(); am.innerHTML = I.appleMusic();
  if (L.spotify) { sp.href = L.spotify.url; sp.title = L.spotify.label; sp.setAttribute("aria-label", L.spotify.label); }
  if (L.appleMusic) { am.href = L.appleMusic.url; am.title = L.appleMusic.label; am.setAttribute("aria-label", L.appleMusic.label); }
})();

/* Clock — "Mon Sep 15 11:14 PM", updated on the minute and paused while the tab is hidden */
(() => {
  const c = $("#clock");
  let t = 0;
  const tick = () => {
    const d = new Date();
    const date = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).replace(/,/g, "");
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    c.innerHTML = `<span class="d">${esc(date)} </span>${esc(time)}`;
    clearTimeout(t);
    if (!document.hidden) t = setTimeout(tick, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
  };
  document.addEventListener("visibilitychange", tick);
  tick();
})();

/* Wallpaper: your image if present, otherwise the built-in one. The menu bar
   text turns light or dark depending on how bright the top of the wallpaper is. */
(() => {
  const setBar = img => {
    try {
      const cv = document.createElement("canvas"); cv.width = 48; cv.height = 4;
      const cx = cv.getContext("2d", { willReadFrequently: true });
      cx.drawImage(img, 0, 0, img.naturalWidth, Math.max(1, img.naturalHeight * .04), 0, 0, 48, 4);
      const d = cx.getImageData(0, 0, 48, 4).data;
      let s = 0; for (let i = 0; i < d.length; i += 4) s += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
      root.dataset.bar = s / (d.length / 4) / 255 > .55 ? "light" : "dark";
    } catch { root.dataset.bar = "light"; }
  };
  const load = (src, ok, fail) => { const im = new Image(); im.onload = () => ok(im); if (fail) im.onerror = fail; im.src = src; };
  root.dataset.bar = "light";
  const mine = (C.site && C.site.wallpaper) || "assets/wallpaper.jpg";
  load("assets/wallpapers/default.webp", setBar);
  load(mine, im => { $("#wall").style.backgroundImage = `url("${mine}")`; setBar(im); });
})();

/* ==========================================================
   Boot
   ========================================================== */
function relayout() {
  Dock.layout();
  Desktop.layout();
  relayoutWins();
}
let rl = 0;
addEventListener("resize", () => { cancelAnimationFrame(rl); rl = requestAnimationFrame(relayout); });
addEventListener("orientationchange", () => setTimeout(relayout, 250));

window.PBX = { Menu, Player, openSettings, openFinder, reveal, wins };

Dock.layout();
Desktop.layout();
Desktop.randomise();
Desktop.layout();
requestAnimationFrame(() => $("#dockwrap").classList.add("enter"));
setTimeout(() => { if (!wins.length) openFolder("beats", { from: Dock.pointOf("finder") }); }, 450);
})();
