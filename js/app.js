(() => {
"use strict";

/* ==========================================================
   Helpers & shared tokens
   ========================================================== */
const C = window.CONTENT || {}, I = window.ICONS, L = C.links || {};
const SITE = (C.site && C.site.name) || "prodbyuxq";
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = s => isFinite(s) && s > 0 ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
const mobile = () => innerWidth < 700;
const store = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } }
};

/* Motion tokens — same values as the CSS custom properties */
const EASE = { out: "cubic-bezier(.22,1,.36,1)", in: "cubic-bezier(.5,0,.8,.3)", std: "cubic-bezier(.32,.72,0,1)" };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const animate = (node, frames, o) => node.animate(frames, { fill: "both", ...o, duration: reduced() ? 1 : o.duration });

const FOLDERS = {
  beats:    { label: "Beats",     glyph: "note", kind: "audio" },
  loops:    { label: "Loops",     glyph: "loop", kind: "audio" },
  drumkits: { label: "Drum Kits", glyph: "drum", kind: "kits"  }
};
const FKEYS = Object.keys(FOLDERS);
const LOCS = { home: { label: SITE, glyph: "house", kind: "home" }, ...FOLDERS };
const NAV = ["home", ...FKEYS];

const KIND = { mp3: "MP3 audio", wav: "WAV audio", m4a: "MPEG-4 audio", aac: "AAC audio", ogg: "Ogg audio", flac: "FLAC audio", aif: "AIFF audio", aiff: "AIFF audio" };
const kindOf = f => KIND[String(f || "").split(/[?#]/)[0].split(".").pop().toLowerCase()] || "Audio";

const openExternal = l => {
  if (!l || !l.url) return;
  if (/^mailto:/i.test(l.url)) location.href = l.url;
  else window.open(l.url, "_blank", "noopener,noreferrer");
};

I.mountDefs();

/* ==========================================================
   Spacebar fix
   The old build let Space re-activate whichever player button still had
   focus after a click (browsers "press" a focused button on Space), which
   toggled playback. We stop Space from activating anything unless the user
   is typing in a text field, and we also stop player buttons from keeping
   focus after a click. Every other key is untouched.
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
   Audio player (one shared <audio>, so playback never doubles up
   and survives navigating between folders inside a Finder window)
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
    track() { return list()[st.i] || null; },
    load(key, i, owner) {
      const l = C[key] || [];
      if (!l[i]) return;
      st.key = key; st.i = i; st.error = "";
      if (owner != null) st.owner = owner;
      a.src = l[i].file;
      a.play().catch(() => {});
      emit("track");
      setMediaSession();
    },
    toggle() { if (st.i < 0) return; if (a.paused) a.play().catch(() => {}); else a.pause(); },
    step(d) { const l = list(); if (!l.length) return; api.load(st.key, (st.i + d + l.length) % l.length); },
    seekBy(s) { if (!api.duration) return; a.currentTime = clamp(a.currentTime + s, 0, api.duration); },
    seekTo(f) { if (api.duration) a.currentTime = clamp(f, 0, 1) * api.duration; },
    setVolume(v) { vol = clamp(v, 0, 1); a.volume = vol; emit("vol"); },
    stop() {
      a.pause(); a.removeAttribute("src"); a.load();
      st.key = null; st.i = -1; st.owner = null; st.error = "";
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
const MIN_W = 420, MIN_H = 280;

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
  const w = Math.max(MIN_W, Math.min(860, wa.w - 80)), h = Math.max(MIN_H, Math.min(540, wa.h - 60));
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

function animOpen(w, from) {
  const node = w.el, r = node.getBoundingClientRect();
  let sc = .93;
  if (from) {
    node.style.transformOrigin = `${clamp(from.x - r.left, 0, r.width)}px ${clamp(from.y - r.top, 0, r.height)}px`;
    sc = .62;
  }
  const a = animate(node, [{ opacity: 0, transform: `scale(${sc})` }, { opacity: 1, transform: "scale(1)" }],
    { duration: from ? 340 : 250, easing: EASE.out });
  const done = () => { a.cancel(); node.style.transformOrigin = ""; };
  a.onfinish = done;
}

function closeWin(w) {
  if (w.closing) return;
  w.closing = true;
  if (w.unsub) w.unsub();
  if (Player.state.owner === w.id) Player.stop();
  const wasActive = w.el.classList.contains("active");
  const a = animate(w.el, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.94)" }],
    { duration: 170, easing: EASE.in });
  const fin = () => {
    w.el.remove();
    const i = wins.indexOf(w); if (i > -1) wins.splice(i, 1);
    if (wasActive) focusTop();
  };
  a.onfinish = fin; a.oncancel = fin;
}

/* "Genie"-style minimize toward the Finder icon in the Dock.
   CSS can't warp a mesh, so the window is scaled, moved and its bottom edge is
   pinched with clip-path toward the icon, which gives the same suction feel. */
function genieFrames(w) {
  const r = w.el.getBoundingClientRect(), t = Dock.rectOf("finder");
  const tx = t.left + t.width / 2 - (r.left + r.width / 2);
  const ty = t.top + t.height * .45 - (r.top + r.height / 2);
  const px = clamp((t.left + t.width / 2 - r.left) / r.width * 100, 10, 90);
  const poly = (a, b) => `polygon(0 0,100% 0,${b}% 100%,${a}% 100%)`;
  return [
    { transform: "translate(0,0) scale(1,1)", clipPath: "polygon(0 0,100% 0,100% 100%,0 100%)", opacity: 1, easing: "cubic-bezier(.45,0,.85,.5)" },
    { offset: .55, transform: `translate(${tx * .3}px,${ty * .3}px) scale(.78,.7)`, clipPath: poly(px - 24, px + 24), opacity: 1, easing: "cubic-bezier(.35,0,.9,.6)" },
    { transform: `translate(${tx}px,${ty}px) scale(.1,.06)`, clipPath: poly(px - 3, px + 3), opacity: .35 }
  ];
}
function minimize(w) {
  if (w.mini || w.minimizing || w.closing) return;
  w.minimizing = true;
  w.el.classList.remove("active");
  const a = animate(w.el, genieFrames(w), { duration: 520, easing: "linear" });
  a.onfinish = () => {
    w.mini = true; w.minimizing = false;
    w.el.classList.add("mini");
    a.cancel();
    focusTop();
  };
}
function restore(w) {
  if (!w.mini) return;
  const frames = genieFrames(w);               // measured while still at its resting place
  w.mini = false;
  w.el.classList.remove("mini");
  activate(w);
  const a = animate(w.el, frames, { duration: 460, easing: "linear", direction: "reverse" });
  a.onfinish = () => a.cancel();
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
  w.geoT = setTimeout(() => node.classList.remove("geo"), 420);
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
  const w = { id: ++seq, nav: { stack: [loc], i: 0 }, mini: false, max: false, rest: null, q: "", unsub: null, onSearch: null };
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
  const live = wins.filter(w => !w.closing);
  if (!live.length) return openFinder("home", { from: Dock.pointOf("finder") });
  const minis = live.filter(w => w.mini).sort((x, y) => (y.miniAt || 0) - (x.miniAt || 0));
  /* Like macOS: first click brings Finder forward, a click while it is already
     frontmost brings back the most recently minimized window. */
  if (live.some(w => !w.mini) && !activeWin()) return focusTop();
  if (minis.length) return restore(minis[0]);
  focusTop();
}

function go(w, loc, push = true) {
  if (!LOCS[loc] || loc === cur(w)) return;
  if (push) { w.nav.stack.splice(w.nav.i + 1); w.nav.stack.push(loc); w.nav.i++; }
  render(w);
}
function back(w) { if (w.nav.i > 0) { w.nav.i--; render(w); } }
function fwd(w) { if (w.nav.i < w.nav.stack.length - 1) { w.nav.i++; render(w); } }

/* ----- Window markup & behaviour ----- */
function template() {
  const lights = `<div class="lights" role="group" aria-label="Window controls">
    <button class="r" type="button" aria-label="Close"><svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1.6 1.6l4.8 4.8M6.4 1.6L1.6 6.4" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg></button>
    <button class="y" type="button" aria-label="Minimize"><svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1.2 4h5.6" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/></svg></button>
    <button class="g" type="button" aria-label="Zoom"><svg viewBox="0 0 8 8" aria-hidden="true"><path fill="currentColor" d="M1.3 6.7V3.2L4.8 6.7zM6.7 1.3v3.5L3.2 1.3z"/></svg></button>
  </div>`;
  const side = NAV.map(k => `<button class="si" type="button" data-k="${k}">${I.sym(LOCS[k].glyph)}<span>${esc(LOCS[k].label)}</span></button>`).join("");
  return `${lights}
    <aside class="side"><div class="sidetop drag"></div><h6>Favorites</h6>${side}</aside>
    <div class="pane">
      <div class="toolbar drag">
        <div class="navb"><button class="tbtn bk" type="button" aria-label="Back">${I.sym("chevL")}</button><button class="tbtn fw" type="button" aria-label="Forward">${I.sym("chevR")}</button></div>
        <div class="tbtitle"></div>
        <label class="search">${I.sym("search")}<input type="search" placeholder="Search" aria-label="Search" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      </div>
      <div class="content"></div>
      <div class="status" aria-live="polite"></div>
    </div>
    ${["n", "s", "e", "w", "ne", "nw", "se", "sw"].map(d => `<i class="rz ${d}" data-d="${d}"></i>`).join("")}`;
}

function wire(w) {
  const n = w.el;
  n.addEventListener("pointerdown", () => { Desktop.clearSel(); if (!w.mini) activate(w); }, true);

  $(".r", n).addEventListener("click", () => closeWin(w));
  $(".y", n).addEventListener("click", () => { w.miniAt = performance.now(); minimize(w); });
  $(".g", n).addEventListener("click", () => zoom(w));
  $(".bk", n).addEventListener("click", () => back(w));
  $(".fw", n).addEventListener("click", () => fwd(w));
  $$(".si", n).forEach(b => b.addEventListener("click", () => go(w, b.dataset.k)));

  const input = $(".search input", n);
  input.addEventListener("input", () => { w.q = input.value; if (w.onSearch) w.onSearch(); });
  input.addEventListener("keydown", e => { if (e.key === "Escape" && input.value) { input.value = ""; w.q = ""; if (w.onSearch) w.onSearch(); e.stopPropagation(); } });

  /* Move the window by its toolbar / sidebar header */
  $$(".drag", n).forEach(h => {
    h.addEventListener("dblclick", e => { if (!e.target.closest("button,input,label,a")) zoom(w); });
    h.addEventListener("pointerdown", e => {
      if (e.button || e.target.closest("button,input,label,a") || w.max || mobile()) return;
      const sx = e.clientX, sy = e.clientY, s = rectOf(w), wa = work();
      h.setPointerCapture(e.pointerId);
      n.classList.add("dragging");
      const mv = ev => {
        n.style.left = clamp(s.x + ev.clientX - sx, -s.w + 110, wa.w - 110) + "px";
        n.style.top = clamp(s.y + ev.clientY - sy, 0, deskEl.clientHeight - 36) + "px";
      };
      const up = () => { n.classList.remove("dragging"); h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); };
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
    const mv = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      let { x, y, w: ww, h: hh } = s;
      if (dir.includes("e")) ww = clamp(s.w + dx, MIN_W, Math.max(MIN_W, wa.w - s.x));
      if (dir.includes("s")) hh = clamp(s.h + dy, MIN_H, Math.max(MIN_H, wa.h - s.y));
      if (dir.includes("w")) { ww = clamp(s.w - dx, MIN_W, Math.max(MIN_W, s.x + s.w)); x = s.x + s.w - ww; }
      if (dir.includes("n")) { hh = clamp(s.h - dy, MIN_H, Math.max(MIN_H, s.y + s.h)); y = s.y + s.h - hh; }
      setRect(w, { x, y, w: ww, h: hh });
    };
    const up = () => { n.classList.remove("resizing"); h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up); };
    h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
  }));
}

/* ----- Rendering the current location ----- */
function setStatus(w, count) { $(".status", w.el).textContent = count + (count === 1 ? " item" : " items"); }

function render(w) {
  const loc = cur(w), meta = LOCS[loc], n = w.el;
  if (w.unsub) { w.unsub(); w.unsub = null; }
  w.onSearch = null; w.q = "";
  $(".search input", n).value = "";
  $(".tbtitle", n).innerHTML = `${I.sym(meta.glyph)}<span>${esc(meta.label)}</span>`;
  n.setAttribute("aria-label", meta.label + " — Finder");
  $$(".si", n).forEach(b => b.classList.toggle("on", b.dataset.k === loc));
  $(".bk", n).disabled = w.nav.i === 0;
  $(".fw", n).disabled = w.nav.i >= w.nav.stack.length - 1;
  const c = $(".content", n), v = el("div", "view");
  c.replaceChildren(v); c.scrollTop = 0;
  if (meta.kind === "home") homeView(w, v);
  else if (meta.kind === "audio") audioView(w, v, loc);
  else kitsView(w, v);
}

function homeView(w, v) {
  const draw = () => {
    const q = w.q.trim().toLowerCase();
    const list = FKEYS.filter(k => FOLDERS[k].label.toLowerCase().includes(q));
    v.innerHTML = list.length
      ? `<div class="icongrid">${list.map(k => `<div class="fi" tabindex="0" role="button" data-k="${k}" aria-label="${esc(FOLDERS[k].label)} folder"><div class="gi">${I.folder(FOLDERS[k].glyph)}</div><span>${esc(FOLDERS[k].label)}</span></div>`).join("")}</div>`
      : `<div class="empty">No results for “${esc(w.q)}”</div>`;
    setStatus(w, list.length);
  };
  const select = f => { $$(".fi", v).forEach(x => x.classList.toggle("sel", x === f)); };
  v.addEventListener("click", e => {
    const f = e.target.closest(".fi");
    select(f);
    if (f && matchMedia("(pointer:coarse)").matches) go(w, f.dataset.k);
  });
  v.addEventListener("dblclick", e => { const f = e.target.closest(".fi"); if (f) go(w, f.dataset.k); });
  v.addEventListener("keydown", e => { const f = e.target.closest(".fi"); if (f && e.key === "Enter") go(w, f.dataset.k); });
  w.onSearch = draw; draw();
}

function kitsView(w, v) {
  const all = C.drumkits || [];
  const draw = () => {
    const q = w.q.trim().toLowerCase();
    const list = all.filter(d => (d.title + " " + (d.desc || "")).toLowerCase().includes(q));
    v.innerHTML = list.length
      ? `<div class="grid">${list.map(d => `<article class="card"><div class="cv">${I.sym("drum")}${d.cover ? `<img src="${esc(d.cover)}" alt="${esc(d.title)} cover" loading="lazy" draggable="false">` : ""}</div><div class="tx"><b>${esc(d.title)}</b><p>${esc(d.desc)}</p>${d.url ? `<a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Get</a>` : ""}</div></article>`).join("")}</div>`
      : `<div class="empty">${all.length ? "No results for “" + esc(w.q) + "”" : "This folder is empty."}</div>`;
    $$(".cv img", v).forEach(img => img.addEventListener("error", () => img.remove()));
    setStatus(w, list.length);
  };
  w.onSearch = draw; draw();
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
    <div class="lh"><span>Name</span><span>Details</span><span>Kind</span></div>
    <div class="list" role="list"></div>`;
  const q = s => $(s, v);
  const seek = q(".seek"), vl = q(".vl"), pl = q(".pl"), art = q(".art"), listEl = q(".list");
  const titleEl = q(".t"), subEl = q(".s"), tc = q(".tc"), td = q(".td");
  const paint = (inp, val, max) => inp.style.setProperty("--p", (val / max * 100) + "%");
  let seeking = false;

  const drawRows = () => {
    const f = w.q.trim().toLowerCase();
    const shown = all.map((s, i) => ({ s, i })).filter(({ s }) => (s.title + " " + (s.info || "")).toLowerCase().includes(f));
    listEl.innerHTML = shown.length
      ? shown.map(({ s, i }) => `<div class="row" role="listitem" tabindex="0" data-i="${i}"><span class="nm"><span class="fic">${I.file()}<span class="eq"><i></i><i></i><i></i></span></span><b>${esc(s.title)}</b></span><span class="dt">${esc(s.info)}</span><span class="kd">${esc(kindOf(s.file))}</span></div>`).join("")
      : `<div class="empty">${all.length ? "No results for “" + esc(w.q) + "”" : "This folder is empty."}</div>`;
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
    $$(".row", listEl).forEach(r => {
      const on = s.key === key && +r.dataset.i === s.i;
      r.classList.toggle("on", on);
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
  listEl.addEventListener("click", e => { const r = e.target.closest(".row"); if (r) play(+r.dataset.i); });
  listEl.addEventListener("keydown", e => { const r = e.target.closest(".row"); if (r && e.key === "Enter") play(+r.dataset.i); });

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
  w.onSearch = drawRows;
  paint(seek, 0, 1000);
  drawRows();
}

/* ==========================================================
   Dock
   ========================================================== */
const Dock = (() => {
  const dock = $("#dock"), wrap = $("#dockwrap"), root = document.documentElement;
  const DEFS = [
    { id: "beats",    kind: "folder", label: "Beats",     icon: () => I.folder("note", false, true) },
    { id: "loops",    kind: "folder", label: "Loops",     icon: () => I.folder("loop", false, true) },
    { id: "drumkits", kind: "folder", label: "Drum Kits", icon: () => I.folder("drum", false, true) },
    { id: "finder",   kind: "finder", label: "Finder",    icon: () => I.finder() },
    { sep: true },
    { id: "youtube",   kind: "link", icon: () => I.youtube() },
    { id: "instagram", kind: "link", icon: () => I.instagram() },
    { id: "traktrain", kind: "link", icon: () => I.traktrain() },
    { id: "email",     kind: "link", icon: () => I.mail() }
  ];
  const items = [];
  let base = 56, gap = 6, restW = 0, mouseX = null, raf = 0, last = 0, cur = [];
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
    if (d.kind === "finder") n.classList.add("run");      // Finder is always running, exactly one icon
    if (link && conf.icon) {                              // optional custom image, falls back to the built-in SVG
      const img = new Image(); img.alt = ""; img.draggable = false;
      img.onload = () => { $(".ic", n).replaceChildren(img); };
      img.src = conf.icon;
    }
    n.addEventListener("click", () => {
      bounce(it);
      if (d.kind === "folder") openFolder(d.id, { from: pointOf(d.id) });
      else if (d.kind === "finder") finderClick();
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
    gap = innerWidth < 700 ? 4 : 6;
    const avail = innerWidth - 12 - 18 - gap * (items.length - 1) - seps * 9;
    base = clamp(Math.floor(avail / n), 30, innerWidth >= 1800 ? 64 : 56);
    root.style.setProperty("--base", base + "px");
    dock.style.gap = gap + "px";
    restW = 18 + n * base + seps * 9 + gap * (items.length - 1);
    cur = items.map(() => 1);
    items.forEach(i => { if (!i.sep) i.el.style.width = i.el.style.height = base + "px"; });
  }

  /* Centres of the icons at rest. Distances are measured against these so the
     magnification doesn't feed back on itself while icons are growing. */
  function restCentres() {
    let x = (innerWidth - restW) / 2 + 9;
    return items.map(i => { const w = i.sep ? 9 : base, c = x + (i.sep ? 4.5 : base / 2); x += w + gap; return c; });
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

  dock.addEventListener("pointermove", e => { if (e.pointerType === "touch") return; mouseX = e.clientX; kick(); });
  dock.addEventListener("pointerleave", () => { mouseX = null; kick(); });

  /* Dock context menus (Finder & folders; links keep the browser's own menu) */
  dock.addEventListener("contextmenu", e => {
    const n = e.target.closest(".di"); if (!n) return;
    const d = n.__it.d; if (d.kind === "link") return;
    e.preventDefault();
    let menu;
    if (d.kind === "folder") menu = [
      { label: "Open", run: () => openFolder(d.id, { from: pointOf(d.id) }) },
      { label: "Open in New Finder Window", run: () => openFinder(d.id, { from: pointOf(d.id) }) }
    ];
    else {
      const live = wins.filter(w => !w.closing), top = activeWin();
      menu = live.map(w => ({ label: LOCS[cur_(w)].label, check: w === top, hint: w.mini ? "Minimized" : "", run: () => focusWin(w) }));
      if (menu.length) menu.push({ sep: true });
      menu.push({ label: "New Finder Window", run: () => openFinder("home", { from: pointOf("finder") }) });
    }
    Menu.open(menu, e.clientX, e.clientY - 4);
  });
  const cur_ = w => w.nav.stack[w.nav.i];

  return { layout, rectOf, pointOf, bounce, items };
})();

/* ==========================================================
   Desktop: blue folders you can select, marquee-select and drag
   ========================================================== */
const Desktop = (() => {
  const layer = $("#icons"), root = document.documentElement;
  const items = FKEYS.map((k, i) => ({ k, col: 0, row: i, sel: false, el: null }));
  let CW = 96, CH = 104, MR = 14, MT = 10, last = { k: null, t: 0 };
  const KEY = "uxq.desktop.v1";

  const saved = store.get(KEY);
  if (saved) items.forEach(it => { const s = saved[it.k]; if (Array.isArray(s)) { it.col = s[0] | 0; it.row = s[1] | 0; } });

  const W = () => layer.clientWidth;
  const px = c => W() - MR - (c + 1) * CW, py = r => MT + r * CH;
  function bounds() {
    return { maxCol: Math.max(0, Math.floor((W() - MR) / CW) - 1), maxRow: Math.max(0, Math.floor((work().h - MT) / CH) - 1) };
  }
  const cellAt = (cx, cy) => ({ col: Math.floor((W() - MR - cx) / CW), row: Math.floor((cy - MT) / CH) });
  function nearestFree(col, row, taken) {
    const { maxCol, maxRow } = bounds();
    let best = null, bd = Infinity;
    for (let c = 0; c <= maxCol; c++) for (let r = 0; r <= maxRow; r++) {
      if (taken.has(c + "," + r)) continue;
      const d = (c - col) ** 2 + (r - row) ** 2;
      if (d < bd) { bd = d; best = { col: c, row: r }; }
    }
    return best || { col: clamp(col, 0, maxCol), row: clamp(row, 0, maxRow) };
  }
  const place = it => { it.el.style.left = px(it.col) + "px"; it.el.style.top = py(it.row) + "px"; };
  const save = () => store.set(KEY, Object.fromEntries(items.map(i => [i.k, [i.col, i.row]])));

  function resolveAll() {
    const taken = new Set();
    items.forEach(it => {
      const c = nearestFree(it.col, it.row, taken);
      it.col = c.col; it.row = c.row; taken.add(c.col + "," + c.row); place(it);
    });
  }

  function layout() {
    const small = innerWidth < 700;
    CW = small ? 80 : 96; CH = small ? 92 : 104;
    root.style.setProperty("--cw", CW + "px"); root.style.setProperty("--ch", CH + "px"); root.style.setProperty("--is", (small ? 56 : 68) + "px");
    resolveAll();
  }

  const setSel = (it, on) => { it.sel = on; it.el.classList.toggle("sel", on); };
  const clearSel = () => items.forEach(i => { if (i.sel) setSel(i, false); });
  const selectAll = () => items.forEach(i => setSel(i, true));

  function openItem(it, o = {}) {
    const g = $(".gi", it.el).getBoundingClientRect();
    const from = { x: g.left + g.width / 2, y: g.top + g.height / 2 };
    Dock.bounce(Dock.items.find(d => d.id === it.k));
    openFolder(it.k, { from, fresh: !!o.fresh });
  }

  function drop(starts) {
    const group = starts.map(s => s.it);
    const taken = new Set(items.filter(i => !group.includes(i)).map(i => i.col + "," + i.row));
    group.sort((a, b) => a.el.offsetTop - b.el.offsetTop || b.el.offsetLeft - a.el.offsetLeft);
    group.forEach(it => {
      const want = cellAt(it.el.offsetLeft + CW / 2, it.el.offsetTop + CH / 2);
      const c = nearestFree(want.col, want.row, taken);
      it.col = c.col; it.row = c.row; taken.add(c.col + "," + c.row);
      it.el.classList.remove("dragging"); it.el.classList.add("settle");
      place(it);
    });
    save();
    setTimeout(() => group.forEach(i => i.el.classList.remove("settle")), 260);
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
      let moved = false, starts = null;
      n.setPointerCapture(e.pointerId);
      const mv = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved) {
          if (Math.hypot(dx, dy) < 4) return;
          moved = true;
          starts = items.filter(i => i.sel).map(i => ({ it: i, x: i.el.offsetLeft, y: i.el.offsetTop }));
          starts.forEach(s => { s.it.el.classList.remove("settle"); s.it.el.classList.add("dragging"); });
        }
        const w = layer.clientWidth, h = layer.clientHeight;
        starts.forEach(s => {
          s.it.el.style.left = clamp(s.x + dx, 0, w - CW) + "px";
          s.it.el.style.top = clamp(s.y + dy, 0, h - CH) + "px";
        });
      };
      const up = ev => {
        n.removeEventListener("pointermove", mv); n.removeEventListener("pointerup", up); n.removeEventListener("pointercancel", up);
        if (moved) { drop(starts); return; }
        if (toggleOff) { setSel(it, false); return; }
        if (collapse) { clearSel(); setSel(it, true); }
        const now = performance.now();
        if (ev.pointerType === "touch" || (last.k === it.k && now - last.t < 420)) { last = { k: null, t: 0 }; openItem(it); }
        else last = { k: it.k, t: now };
      };
      n.addEventListener("pointermove", mv); n.addEventListener("pointerup", up); n.addEventListener("pointercancel", up);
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
    const hit = (it, r) => {
      const a = $(".gi", it.el).getBoundingClientRect(), b = $(".lb", it.el).getBoundingClientRect();
      const L_ = Math.min(a.left, b.left) - lr.left, T = a.top - lr.top, R = Math.max(a.right, b.right) - lr.left, B = b.bottom - lr.top;
      return L_ < r.x + r.w && R > r.x && T < r.y + r.h && B > r.y;
    };
    const mv = ev => {
      const x = ev.clientX - lr.left, y = ev.clientY - lr.top;
      if (!started) { if (Math.hypot(x - sx, y - sy) < 4) return; started = true; marquee.hidden = false; }
      const r = { x: Math.min(x, sx), y: Math.min(y, sy), w: Math.abs(x - sx), h: Math.abs(y - sy) };
      Object.assign(marquee.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
      items.forEach(it => setSel(it, hit(it, r) || base.has(it)));
    };
    const up = () => {
      marquee.hidden = true;
      layer.removeEventListener("pointermove", mv); layer.removeEventListener("pointerup", up); layer.removeEventListener("pointercancel", up);
    };
    layer.addEventListener("pointermove", mv); layer.addEventListener("pointerup", up); layer.addEventListener("pointercancel", up);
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
        { label: "Clean Up", run: cleanUp },
        { label: "Select All", run: selectAll }
      ], e.clientX, e.clientY);
    }
  });
  function cleanUp() {
    items.forEach((it, i) => { it.col = 0; it.row = i; it.el.classList.add("settle"); });
    resolveAll(); save();
    setTimeout(() => items.forEach(i => i.el.classList.remove("settle")), 260);
  }

  return { layout, clearSel, selectAll };
})();

/* ==========================================================
   Menu bar
   ========================================================== */
const MENUS = [
  { id: "apple", logo: true, items: () => [
    { label: "About " + SITE, run: () => openFolder("home") },
    { sep: true },
    { label: "Spotify", run: () => openExternal(L.spotify) },
    { label: "Apple Music", run: () => openExternal(L.appleMusic) }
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
      ...FKEYS.map(k => ({ label: "Open " + FOLDERS[k].label, run: () => openFolder(k) })),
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
      { label: "Forward", disabled: !w || w.nav.i >= w.nav.stack.length - 1, run: () => w && fwd(w) },
      { sep: true },
      ...NAV.map(k => ({ label: LOCS[k].label, check: !!w && cur(w) === k, run: () => (activeWin() ? go(activeWin(), k) : openFolder(k)) }))
    ];
  } },
  { id: "window", label: "Window", hide: true, items: () => {
    const w = activeWin(), live = wins.filter(x => !x.closing);
    return [
      { label: "Minimize", disabled: !w, run: () => { if (w) { w.miniAt = performance.now(); minimize(w); } } },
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
  if (L.spotify) { sp.href = L.spotify.url; sp.title = sp.ariaLabel = L.spotify.label; }
  if (L.appleMusic) { am.href = L.appleMusic.url; am.title = am.ariaLabel = L.appleMusic.label; }
})();

/* Clock — "Sun Dec 20 5:55 PM" */
(() => {
  const c = $("#clock");
  const tick = () => {
    const d = new Date();
    const date = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).replace(/,/g, "");
    const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    c.innerHTML = `<span class="d">${esc(date)} </span>${esc(time)}`;
  };
  tick(); setInterval(tick, 5000);
})();

/* Wallpaper: user image if present, otherwise the built-in one from the CSS */
(() => {
  const src = (C.site && C.site.wallpaper) || "assets/wallpaper.jpg";
  const im = new Image();
  im.onload = () => { $("#wall").style.backgroundImage = `url("${src}")`; };
  im.src = src;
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

Dock.layout();
Desktop.layout();
requestAnimationFrame(() => $("#dockwrap").classList.add("enter"));
setTimeout(() => { if (!wins.length) openFolder("beats", { from: Dock.pointOf("beats") }); }, 450);
})();
