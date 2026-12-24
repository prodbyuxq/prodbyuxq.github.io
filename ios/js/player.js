/* One shared <audio> for the whole phone interface, plus the compact and expanded players. */
(() => {
  "use strict";
  const IOS = window.IOS, C = window.CONTENT || {};
  const SITE = (C.site && C.site.name) || "prodbyuxq";
  const LABEL = { beats: "Beats", loops: "Loops" };

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = s => isFinite(s) && s > 0 ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
  /* paths in content.js are relative to the site root; this page lives in /ios/ */
  const url = p => /^([a-z]+:|\/\/|\/)/i.test(p || "") ? p : "../" + p;

  /* ---------- motion ---------- */
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LINEAR = !!(window.CSS && CSS.supports && CSS.supports("animation-timing-function", "linear(0,1)"));
  const SPRING = (() => {
    if (!LINEAR) return "cubic-bezier(.32,.72,0,1)";
    const p = [], z = .92, w = 12, wd = w * Math.sqrt(1 - z * z);
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      p.push(i === 32 ? 1 : +(1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t))).toFixed(4));
    }
    return "linear(" + p.join(",") + ")";
  })();
  Object.assign(IOS, { esc, clamp, url, reduced, SPRING, SITE });

  /* Artwork: optional cover image over a gradient placeholder */
  IOS.art = (item, kind) => `<span class="art art-${kind}">${IOS.icons.sym(kind === "beats" ? "note" : kind === "loops" ? "loop" : "drum")}${item && item.cover ? `<img data-art src="${esc(url(item.cover))}" alt="" loading="lazy" decoding="async" draggable="false">` : ""}</span>`;
  document.addEventListener("error", e => { if (e.target.matches && e.target.matches("img[data-art]")) e.target.remove(); }, true);

  /* ---------- audio engine ---------- */
  const a = new Audio();
  a.preload = "none";                       // nothing is downloaded until the user taps a track
  const st = { key: null, i: -1, error: "" };
  const subs = new Set();
  const emit = type => subs.forEach(f => f(type));
  const list = () => C[st.key] || [];
  /* iOS Safari ignores audio.volume, so the slider is only shown where it works */
  a.volume = .5;
  const canVolume = a.volume === .5;
  a.volume = 1;

  const player = IOS.player = {
    state: st, canVolume,
    on(f) { subs.add(f); return () => subs.delete(f); },
    track: () => { if (st.id) { const j = list().findIndex(t => t.id === st.id); if (j > -1) st.i = j; } return list()[st.i] || null; },
    get playing() { return !a.paused && !a.ended; },
    get time() { return a.currentTime || 0; },
    get duration() { return isFinite(a.duration) ? a.duration : 0; },
    get volume() { return a.volume; },
    setVolume(v) { a.volume = clamp(v, 0, 1); },
    load(key, i) {
      const l = C[key] || [];
      if (!l[i]) return;
      if (st.key === key && st.i === i && !st.error) { player.toggle(); return; }
      st.key = key; st.i = i; st.id = l[i].id; st.error = "";
      a.src = url(l[i].file);
      a.play().catch(() => {});             // runs inside the tap, as mobile browsers require
      emit("track");
      mediaSession();
    },
    play(key, i) {                            // used by notifications: never pauses
      const t = (C[key] || [])[i]; if (!t) return;
      if (st.key === key && st.id === t.id && !st.error) { st.i = i; if (a.paused) a.play().catch(() => {}); emit("track"); }
      else { st.key = null; player.load(key, i); }
    },
    toggle() { if (st.i < 0) return; if (a.paused) a.play().catch(() => {}); else a.pause(); },
    step(d) {
      const n = list().length; if (!n) return;
      const next = (st.i + d + n) % n;
      if (next === st.i) { a.currentTime = 0; a.play().catch(() => {}); return; }
      player.load(st.key, next);
    },
    seekTo(f) { if (player.duration) a.currentTime = clamp(f, 0, 1) * player.duration; }
  };
  a.addEventListener("timeupdate", () => emit("time"));
  ["play", "pause", "playing", "loadedmetadata", "durationchange", "emptied"].forEach(t => a.addEventListener(t, () => emit("state")));
  a.addEventListener("ended", () => player.step(1));
  a.addEventListener("error", () => {
    if (st.i < 0) return;
    st.error = "Couldn’t find " + (player.track() || {}).file;
    emit("state");
  });

  function mediaSession() {                  // lock screen / control centre controls
    try {
      const t = player.track(), ms = navigator.mediaSession;
      if (!ms || !t) return;
      ms.metadata = new MediaMetadata({ title: t.title, artist: SITE, album: LABEL[st.key], artwork: t.cover ? [{ src: new URL(url(t.cover), location.href).href }] : [] });
      ms.setActionHandler("play", () => a.play().catch(() => {}));
      ms.setActionHandler("pause", () => a.pause());
      ms.setActionHandler("previoustrack", () => player.step(-1));
      ms.setActionHandler("nexttrack", () => player.step(1));
    } catch { /* optional API */ }
  }

  const subtitle = () => st.error || [LABEL[st.key], (player.track() || {}).info].filter(Boolean).join(" · ");
  const setPlayBtn = btn => {
    const p = player.playing;
    if (btn.dataset.p === String(p)) return;
    btn.dataset.p = p;
    btn.innerHTML = IOS.icons.sym(p ? "pause" : "play");
    btn.setAttribute("aria-label", p ? "Pause" : "Play");
  };

  /* ---------- compact player (created on first play) ---------- */
  let mini = null;
  function buildMini() {
    mini = document.createElement("div");
    mini.id = "mini"; mini.className = "glass";
    mini.innerHTML = `<button type="button" class="mn-open" aria-label="Open player"><span class="mn-art"></span><span class="mn-txt"><b></b><small></small></span></button><button type="button" class="mn-play"></button><i class="mn-prog"><b></b></i>`;
    document.getElementById("ios").insertBefore(mini, document.getElementById("status"));
    mini.querySelector(".mn-open").addEventListener("click", () => IOS.nav.openSheet());
    mini.querySelector(".mn-play").addEventListener("click", () => player.toggle());
    document.getElementById("ios").classList.add("has-mini");
    if (!reduced()) mini.animate([{ transform: "translateY(24px) scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 460, easing: SPRING });
  }

  /* ---------- expanded player (created on first open) ---------- */
  let sheet = null, card, scrub, vol, seeking = false, isOpen = false, anims = [];
  const q = s => sheet.querySelector(s);
  function buildSheet() {
    sheet = document.createElement("div");
    sheet.id = "sheet"; sheet.hidden = true;
    sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-label", "Now Playing");
    sheet.innerHTML = `<div class="sh-dim"></div><div class="sh-card">
      <button type="button" class="sh-grab drag" aria-label="Minimize player"><i></i></button>
      <div class="sh-artwrap drag"><div class="sh-art"></div></div>
      <div class="sh-panel">
        <div class="sh-meta drag"><b></b><span></span></div>
        <input class="scrub" type="range" min="0" max="1000" value="0" aria-label="Seek">
        <div class="sh-times"><span class="tc">0:00</span><span class="td">0:00</span></div>
        <div class="sh-ctl">
          <button type="button" class="pv" aria-label="Previous">${IOS.icons.sym("prev")}</button>
          <button type="button" class="pl"></button>
          <button type="button" class="nx" aria-label="Next">${IOS.icons.sym("next")}</button>
        </div>
        ${canVolume ? `<div class="sh-vol">${IOS.icons.sym("vol0")}<input class="vl" type="range" min="0" max="100" value="${Math.round(a.volume * 100)}" aria-label="Volume">${IOS.icons.sym("vol3")}</div>` : ""}
      </div></div>`;
    document.getElementById("ios").insertBefore(sheet, document.getElementById("status"));
    card = q(".sh-card"); scrub = q(".scrub"); vol = q(".vl");
    q(".sh-grab").addEventListener("click", () => IOS.nav.back());
    q(".pv").addEventListener("click", () => player.step(-1));
    q(".nx").addEventListener("click", () => player.step(1));
    q(".pl").addEventListener("click", () => player.toggle());
    scrub.addEventListener("input", () => { seeking = true; paint(scrub, scrub.value / 10); q(".tc").textContent = fmt(scrub.value / 1000 * player.duration); });
    scrub.addEventListener("change", () => { player.seekTo(scrub.value / 1000); seeking = false; tick(); });
    if (vol) { paint(vol, vol.value); vol.addEventListener("input", () => { player.setVolume(vol.value / 100); paint(vol, vol.value); }); }
    sheet.querySelectorAll(".drag").forEach(dragToDismiss);
  }

  /* Swipe the artwork / title / grabber down to minimize */
  function dragToDismiss(h) {
    h.addEventListener("pointerdown", e => {
      const y0 = e.clientY; let dy = 0, lastY = y0, lastT = e.timeStamp, v = 0;
      h.setPointerCapture(e.pointerId);
      const move = ev => {
        dy = Math.max(0, ev.clientY - y0);
        v = (ev.clientY - lastY) / Math.max(1, ev.timeStamp - lastT); lastY = ev.clientY; lastT = ev.timeStamp;
        card.style.transform = `translateY(${dy}px)`;
      };
      const up = ev => {
        h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); h.removeEventListener("pointercancel", up);
        if (ev.type === "pointerup" && (dy > 120 || (dy > 30 && v > .6))) { IOS.nav.back(); return; }
        card.style.transform = "";
        if (dy > 4 && !reduced()) card.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 380, easing: SPRING });
      };
      h.addEventListener("pointermove", move); h.addEventListener("pointerup", up); h.addEventListener("pointercancel", up);
    });
  }

  const stage = () => document.getElementById("stage");
  const run = (el, frames, o) => { const x = el.animate(frames, { fill: "both", ...o }); anims.push(x); return x; };
  const stop = () => { anims.forEach(x => x.cancel()); anims = []; };

  IOS.playerUI = {
    get open() { return isOpen; },
    show() {
      if (st.i < 0) return;
      if (!sheet) buildSheet();
      stop(); isOpen = true; sheet.hidden = false; card.style.transform = "";
      stage().style.visibility = "";
      render();
      const root = document.getElementById("ios");
      root.classList.add("sheet-open");
      if (reduced()) { run(sheet, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 }); return; }
      run(card, [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 560, easing: SPRING });
      run(q(".sh-dim"), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out" });
      run(stage(), [{ transform: "none", borderRadius: "0px" }, { transform: "translateY(10px) scale(.92)", borderRadius: "38px" }], { duration: 560, easing: SPRING });
    },
    hide() {
      if (!isOpen) return;
      isOpen = false;
      const from = card.style.transform || "translateY(0)";
      stop();
      document.getElementById("ios").classList.remove("sheet-open");
      const done = () => { if (isOpen) return; sheet.hidden = true; card.style.transform = ""; stop(); };
      if (reduced()) { run(sheet, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).onfinish = done; return; }
      run(q(".sh-dim"), [{ opacity: 1 }, { opacity: 0 }], { duration: 340 });
      run(stage(), [{ transform: "translateY(10px) scale(.92)", borderRadius: "38px" }, { transform: "none", borderRadius: "0px" }], { duration: 420, easing: "cubic-bezier(.32,.72,0,1)" });
      run(card, [{ transform: from }, { transform: "translateY(100%)" }], { duration: 380, easing: "cubic-bezier(.32,.72,0,1)" }).onfinish = done;
    }
  };

  /* ---------- UI sync ---------- */
  const paint = (input, pct) => input.style.setProperty("--p", pct + "%");
  let artKey = "";
  function tick() {
    const d = player.duration, t = player.time, f = d ? t / d : 0;
    if (mini) mini.querySelector(".mn-prog b").style.transform = `scaleX(${f})`;
    if (!sheet || sheet.hidden || seeking) return;
    scrub.value = f * 1000; paint(scrub, f * 100);
    q(".tc").textContent = fmt(t);
    q(".td").textContent = d ? "-" + fmt(d - t) : "0:00";
  }
  function render() {
    const t = player.track(); if (!t) return;
    const key = st.key + st.i;
    if (mini) {
      mini.querySelector("b").textContent = t.title;
      const s = mini.querySelector("small"); s.textContent = subtitle(); s.classList.toggle("err", !!st.error);
      if (mini.dataset.k !== key) { mini.dataset.k = key; mini.querySelector(".mn-art").innerHTML = IOS.art(t, st.key); }
      setPlayBtn(mini.querySelector(".mn-play"));
    }
    if (sheet && !sheet.hidden) {
      if (artKey !== key) { artKey = key; q(".sh-art").innerHTML = IOS.art(t, st.key); card.dataset.kind = st.key; }
      q(".sh-meta b").textContent = t.title;
      const s = q(".sh-meta span"); s.textContent = subtitle(); s.classList.toggle("err", !!st.error);
      sheet.classList.toggle("paused", !player.playing);
      setPlayBtn(q(".pl"));
      tick();
    }
  }
  player.on(type => {
    if (type === "time") return tick();
    if (st.i < 0) return;
    if (!mini) buildMini();
    render();
  });
})();
