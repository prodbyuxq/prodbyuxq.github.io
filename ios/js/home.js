/* Home screen, status bar, app launching and navigation for phones. */
(() => {
  "use strict";
  const IOS = window.IOS, C = window.CONTENT || {}, L = C.links || {};
  const { esc, reduced, SPRING } = IOS;
  const root = document.getElementById("ios");
  const $ = id => document.getElementById(id);
  const home = $("home"), grid = $("grid"), dock = $("dock"), appsLayer = $("apps"), stage = $("stage");

  /* Lighter glass on low-memory / low-core Android phones (same look, no live blur) */
  const apple = /iP(hone|od|ad)/.test(navigator.userAgent);
  if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (!apple && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4))
    document.documentElement.classList.add("lite");

  IOS.icons.mount();

  /* ---------- home screen ---------- */
  const link = (id, conf, label, named) => {
    const href = conf && conf.url ? conf.url : "#";
    const ext = /^mailto:/i.test(href) ? "" : ' target="_blank" rel="noopener noreferrer"';
    return `<a class="app" data-link="${id}" href="${esc(href)}"${ext} aria-label="${esc(label)}" draggable="false"><span class="ic">${IOS.icons.app(id)}</span>${named ? `<span class="nm">${esc(label)}</span>` : ""}</a>`;
  };
  grid.innerHTML =
    ["beats", "loops", "drumkits"].map(id => `<button type="button" class="app" data-app="${id}"><span class="ic">${IOS.icons.app(id)}</span><span class="nm">${IOS.apps[id].label}</span></button>`).join("") +
    link("spotify", L.spotify, "Spotify", true) + link("applemusic", L.appleMusic, "Apple Music", true);
  dock.innerHTML = ["youtube", "instagram", "traktrain", "email"].map(id => link(id, L[id], (L[id] && L[id].label) || id, false)).join("");
  /* optional custom icons from content.js (e.g. your Traktrain logo) */
  ["youtube", "instagram", "traktrain", "email"].forEach(id => {
    if (!L[id] || !L[id].icon) return;
    const img = new Image(); img.alt = "";
    img.onload = () => dock.querySelector(`[data-link="${id}"] .ic`).replaceChildren(img);
    img.src = IOS.url(L[id].icon);
  });

  /* ---------- status bar ---------- */
  const status = $("status");
  status.innerHTML = `<span class="time"></span><span class="ind">
    <svg class="sig" viewBox="0 0 18 12"><rect x="0" y="8" width="3.2" height="4" rx=".9"/><rect x="4.9" y="5.6" width="3.2" height="6.4" rx=".9"/><rect x="9.8" y="3" width="3.2" height="9" rx=".9"/><rect x="14.7" y="0" width="3.2" height="12" rx=".9"/></svg>
    <svg class="wifi" viewBox="0 0 16 12"><path d="M8 2.3c2.3 0 4.4.9 6 2.4l1.3-1.3C13.4 1.500 10.8.4 8 .4S2.600 1.5.700 3.4L2 4.700c1.600-1.5 3.700-2.400 6-2.400z"/><path d="M8 5.9c1.300 0 2.500.5 3.400 1.400l1.300-1.3C11.400 4.800 9.800 4 8 4s-3.400.8-4.700 2l1.300 1.300c.9-.9 2.100-1.4 3.400-1.400z"/><path d="m8 11.600 2.300-2.3c-.6-.6-1.4-.9-2.3-.9s-1.700.3-2.3.9z"/></svg>
    <svg class="bat" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".38"/><path d="M25 4.400v4.200c.8-.3 1.400-1.1 1.400-2.100s-.6-1.8-1.4-2.100z" opacity=".45"/><rect class="lvl" x="2" y="2" width="20" height="9" rx="2.4"/></svg>
  </span>`;
  let clockT = 0;
  const tick = () => {
    const d = new Date(), h = d.getHours() % 12 || 12;
    status.firstElementChild.textContent = h + ":" + String(d.getMinutes()).padStart(2, "0");
    clearTimeout(clockT);
    if (!document.hidden) clockT = setTimeout(tick, 60050 - d.getSeconds() * 1000 - d.getMilliseconds());
  };
  document.addEventListener("visibilitychange", tick);
  tick();
  if (navigator.getBattery) navigator.getBattery().then(b => {
    const show = () => status.querySelector(".lvl").setAttribute("width", Math.max(2, 20 * b.level).toFixed(1));
    b.addEventListener("levelchange", show); show();
  }).catch(() => {});
  const net = () => status.querySelector(".wifi").style.opacity = navigator.onLine ? "" : ".3";
  addEventListener("online", net); addEventListener("offline", net); net();

  /* ---------- apps ---------- */
  let current = null;                       // { id, screen, destroy, icon }
  const closing = new Set();
  const iconOf = id => grid.querySelector(`[data-app="${id}"] .ic`);
  const fromIcon = icon => {
    const r = icon.getBoundingClientRect();
    return `translate(${r.left}px,${r.top}px) scale(${r.width / root.clientWidth},${r.height / root.clientHeight})`;
  };
  const REST = "translate(0px,0px) scale(1,1)";

  function openApp(id) {
    if (current) return;
    closing.forEach(finish => finish());    // don't stack a half-closed app under the new one
    const def = IOS.apps[id], icon = iconOf(id);
    const from = fromIcon(icon);            // measure before the home screen starts moving
    const screen = document.createElement("section");
    screen.className = "screen screen-" + id;
    screen.setAttribute("aria-label", def.label);
    screen.innerHTML = `<div class="screen-in">
      <header class="nav"><button type="button" class="back" aria-label="Back to Home Screen">${IOS.icons.sym("chevL")}<span>Home</span></button><span class="nav-title">${def.label}</span></header>
      <div class="scroller"><h1>${def.label}</h1><div class="body"></div></div></div>`;
    appsLayer.append(screen);
    const destroy = def.build(screen.querySelector(".body"));
    screen.querySelector(".back").addEventListener("click", () => nav.back());
    const nv = screen.querySelector(".nav");
    let io = null;
    if (window.IntersectionObserver) {       // small title appears once the large one scrolls away
      io = new IntersectionObserver(([e]) => nv.classList.toggle("scrolled", !e.isIntersecting), { root: screen.querySelector(".scroller"), threshold: 0 });
      io.observe(screen.querySelector("h1"));
    }
    const state = { destroy };
    current = { id, screen,
      rebuild: () => { state.destroy(); state.destroy = def.build(screen.querySelector(".body")); },
      destroy: () => { state.destroy(); if (io) io.disconnect(); } };
    root.dataset.app = id;
    root.dataset.tone = "dark";
    home.inert = true;

    const settle = () => { if (current && current.screen === screen) { home.style.visibility = "hidden"; screen.classList.remove("moving"); screen.getAnimations({ subtree: true }).forEach(a => a.cancel()); home.getAnimations().forEach(a => a.cancel()); } };
    if (reduced()) { screen.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }).onfinish = settle; return; }
    screen.classList.add("moving");
    const zoom = screen.animate([{ transform: from, borderRadius: "46px" }, { transform: REST, borderRadius: "0px" }], { duration: 520, easing: SPRING, fill: "both" });
    screen.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out", fill: "both" });
    screen.firstElementChild.animate([{ opacity: 0 }, { opacity: 0, offset: .28 }, { opacity: 1 }], { duration: 400, fill: "both" });
    home.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(1.1)", opacity: .35 }], { duration: 440, easing: "cubic-bezier(.32,.72,0,1)", fill: "both" });
    zoom.onfinish = settle;
  }

  function closeApp() {
    if (!current) return;
    const { id, screen, destroy } = current;
    current = null;
    delete root.dataset.app;
    root.dataset.tone = "light";
    home.inert = false;
    home.style.visibility = "";
    const now = getComputedStyle(screen).transform;   // may be interrupted while still opening
    screen.getAnimations({ subtree: true }).forEach(a => a.cancel());
    home.getAnimations().forEach(a => a.cancel());
    const finish = () => { closing.delete(finish); destroy(); screen.remove(); };
    closing.add(finish);
    screen.style.pointerEvents = "none";
    if (reduced()) { screen.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "both" }).onfinish = finish; return; }
    screen.classList.add("moving");
    const to = fromIcon(iconOf(id));
    screen.firstElementChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "both" });
    const zoom = screen.animate([{ transform: now === "none" ? REST : now, borderRadius: "0px" }, { transform: to, borderRadius: "46px" }], { duration: 400, easing: "cubic-bezier(.32,.72,0,1)", fill: "both" });
    screen.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 400, fill: "both" });
    home.animate([{ transform: "scale(1.1)", opacity: .35 }, { transform: "scale(1)", opacity: 1 }], { duration: 440, easing: "cubic-bezier(.32,.72,0,1)" });
    zoom.onfinish = finish;
  }

  /* ---------- navigation: in-app buttons, gestures and the phone's own Back button ---------- */
  let depth = 0, pending = null;
  /* mark one exact track in the open app and bring it into view */
  function pick(id) {
    if (!current) return;
    const find = () => [...current.screen.querySelectorAll("[data-id]")].find(n => n.dataset.id === id);
    let target = find();
    if (!target) { current.rebuild(); target = find(); }          // published after this list was drawn
    current.screen.querySelectorAll(".picked").forEach(n => n.classList.remove("picked"));
    if (!target) return;
    target.classList.add("picked");
    const box = current.screen.querySelector(".scroller");
    let y = 0; for (let n = target; n && n !== box; n = n.offsetParent) y += n.offsetTop;
    box.scrollTop = y - box.clientHeight / 2;
  }
  const push = () => { history.pushState({ ios: ++depth }, ""); };
  const nav = IOS.nav = {
    openApp(id) { if (current) return; push(); openApp(id); },
    openSheet() { if (IOS.playerUI.open) return; push(); IOS.playerUI.show(); home.inert = true; },
    back() { if (depth > 0) history.back(); },
    openCenter() { if (IOS.center.open) return; push(); IOS.center.show(); },
    /* open Beats/Loops on one exact file and play it */
    reveal(key, id) {
      const i = (C[key] || []).findIndex(t => t.id === id);
      if (i > -1) IOS.player.play(key, i);                      // inside the tap, as browsers require
      const other = current && current.id !== key;
      const layers = (IOS.center.open ? 1 : 0) + (IOS.playerUI.open ? 1 : 0) + (other ? 1 : 0);
      const then = () => { if (!current) { push(); openApp(key); } pick(id); };
      if (layers) { pending = then; history.go(-layers); } else then();
    }
  };
  addEventListener("popstate", e => {
    const target = (e.state && e.state.ios) || 0;
    if (target >= depth) { if (target > depth) history.go(depth - target); return; }  // ignore "forward"
    let steps = depth - target;
    depth = target;
    while (steps--) {
      if (IOS.center.open) IOS.center.hide();
      else if (IOS.playerUI.open) { IOS.playerUI.hide(); home.inert = !!current; }
      else closeApp();
    }
    if (pending) { const run = pending; pending = null; run(); }
  });
  if (history.state && history.state.ios) history.replaceState(null, "");   // fresh start after a reload

  grid.addEventListener("click", e => { const a = e.target.closest("[data-app]"); if (a) nav.openApp(a.dataset.app); });

  /* Home indicator: tap or swipe up to leave the current app / player */
  const bar = $("homebar");
  let y0 = null;
  bar.addEventListener("pointerdown", e => { y0 = e.clientY; bar.setPointerCapture(e.pointerId); });
  bar.addEventListener("pointerup", e => { if (y0 !== null && y0 - e.clientY > -8) nav.back(); y0 = null; });
  bar.addEventListener("pointercancel", () => { y0 = null; });

  document.addEventListener("contextmenu", e => e.preventDefault());
  /* iOS needs a touch listener for :active styles to show */
  document.addEventListener("touchstart", () => {}, { passive: true });
})();
