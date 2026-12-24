/* Desktop-only features: appearance & themes, Settings, loop downloads,
   Spotlight (Ctrl+K) and notifications. Never loaded by the phone version. */
(() => {
  "use strict";
  const { Menu, reveal, openSettings } = window.PBX;
  const C = window.CONTENT, I = window.ICONS, Pub = window.Publications;
  const SITE = (C.site && C.site.name) || "prodbyuxq";
  const root = document.documentElement;
  const $ = (s, e = document) => e.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = "cubic-bezier(.22,1,.36,1)";
  const anim = (n, frames, o) => n.animate(frames, { ...o, duration: reduced() ? 1 : o.duration });
  const FOLDER = { beats: "Beats", loops: "Loops", drumkits: "Drum Kits" };

  /* ========== Appearance & themes (saved per browser) ========== */
  const KEYS = { mode: "pbx.mac.mode", theme: "pbx.mac.theme" };
  const MODES = { light: "Light Mode", dark: "Dark Mode" };
  const THEMES = { macos: "macOS", studio: "Studio", cassette: "Cassette" };   // add future themes here + in css/themes.css

  function setLook(kind, value) {
    if (root.dataset[kind] === value) return;
    const apply = () => {
      root.dataset[kind] = value;
      document.querySelectorAll(`[data-set="${kind}"]`).forEach(b => b.setAttribute("aria-checked", b.dataset.value === value));
    };
    try { localStorage.setItem(KEYS[kind], value); } catch { /* private mode */ }
    if (document.startViewTransition && !reduced()) document.startViewTransition(apply);   // smooth cross-fade, nothing reloads
    else { root.classList.add("theme-fade"); apply(); setTimeout(() => root.classList.remove("theme-fade"), 400); }
  }

  /* ========== Settings app ========== */
  const choice = (kind, value, label) => `<button type="button" class="st-opt" role="radio" data-set="${kind}" data-value="${value}" aria-checked="${root.dataset[kind] === value}"><span class="st-prev st-${kind}-${value}"><i></i><i></i><i></i></span><span>${label}</span></button>`;
  window.PBXSettings = {
    template: (lights, resize) => `${lights}
      <aside class="side"><div class="sidetop drag"></div><div class="sgrp"><button type="button" class="si on">${I.sym("brush")}<span>Themes</span></button></div></aside>
      <div class="pane"><div class="toolbar drag"><div class="tbtitle">Themes</div></div>
        <div class="content"><div class="st">
          <h3>Appearance</h3>
          <div class="st-box" role="radiogroup" aria-label="Appearance">${Object.entries(MODES).map(([v, l]) => choice("mode", v, l)).join("")}</div>
          <p class="st-note">Light and Dark apply to the macOS theme. Your choice is kept while another theme is active.</p>
          <h3>Desktop theme</h3>
          <div class="st-box" role="radiogroup" aria-label="Desktop theme">${Object.entries(THEMES).map(([v, l]) => choice("theme", v, l)).join("")}</div>
        </div></div></div>${resize}`,
    mount: node => node.addEventListener("click", e => { const b = e.target.closest("[data-set]"); if (b) setLook(b.dataset.set, b.dataset.value); })
  };

  /* ========== Loops: "..." and right-click menu ========== */
  function flash(win, text) {
    const s = win && $(".status", win); if (!s) return;
    const old = s.textContent; s.textContent = text;
    setTimeout(() => { if (s.textContent === text) s.textContent = old; }, 3500);
  }
  async function download(path, win) {
    const u = new URL(path, document.baseURI);
    if (u.origin !== location.origin) { window.open(u.href, "_blank", "noopener,noreferrer"); return; }
    try { if (!(await fetch(u, { method: "HEAD", cache: "no-store" })).ok) throw 0; }
    catch { flash(win, "Couldn’t find " + path); return; }
    const a = el("a"); a.href = u.href; a.download = decodeURIComponent(u.pathname.split("/").pop());
    document.body.append(a); a.click(); a.remove();
  }
  const loopItems = (row) => {
    const t = (C.loops || []).find(x => x.id === row.dataset.id) || {}, win = row.closest(".win");
    return [
      { label: "Download MIDIs", disabled: !t.midiUrl, run: () => download(t.midiUrl, win) },
      { label: "Download Stems", disabled: !t.stemsUrl, run: () => download(t.stemsUrl, win) }
    ];
  };
  const loopRow = target => { const r = target.closest("[data-i]"); return r && r.querySelector(".more") ? r : null; };
  const winLayer = $("#windows");
  winLayer.addEventListener("click", e => {
    const btn = e.target.closest(".more"); if (!btn) return;
    e.stopPropagation();
    if (Menu.owner === btn) { Menu.close(); return; }
    const r = btn.getBoundingClientRect();
    Menu.open(loopItems(btn.closest("[data-i]")), r.right - 220, r.bottom + 4, btn);
  });
  winLayer.addEventListener("contextmenu", e => {
    const row = loopRow(e.target); if (!row) return;
    e.preventDefault();
    Menu.open(loopItems(row), e.clientX + 1, e.clientY + 1);
  });

  /* ========== Spotlight (Ctrl+K) ========== */
  const Spot = (() => {
    const wrap = el("div"); wrap.id = "spotlight"; wrap.hidden = true;
    wrap.innerHTML = `<div class="sp-panel" role="dialog" aria-label="Spotlight Search">
      <div class="sp-bar">${I.sym("search")}<input type="text" role="combobox" aria-expanded="false" aria-controls="sp-results" placeholder="Spotlight Search" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Spotlight Search"></div>
      <div class="sp-results" id="sp-results" role="listbox"></div></div>`;
    document.body.append(wrap);
    const panel = $(".sp-panel", wrap), input = $("input", wrap), out = $(".sp-results", wrap);
    const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const TYPE = { beats: "Beat", loops: "Loop", drumkits: "Drum Kit" };
    let index = [], hits = [], sel = 0, isOpen = false, lastFocus = null;

    const build = () => Object.keys(TYPE).flatMap(key => (C[key] || []).map(t => ({
      key, id: t.id, title: t.title, info: key === "drumkits" ? t.desc : t.info,
      name: norm(t.title), text: norm([t.title, FOLDER[key], TYPE[key], t.info, t.desc, (t.tags || []).join(" ")].join(" "))
    })));

    function search() {
      const q = norm(input.value).trim(), terms = q.split(/\s+/);
      hits = [];
      if (q) {
        const rank = h => h.name.startsWith(q) ? 0 : h.name.includes(q) ? 1 : 2;
        const order = Object.keys(TYPE);
        hits = index.filter(h => terms.every(t => h.text.includes(t)))
          .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key) || rank(a) - rank(b) || a.title.localeCompare(b.title));
      }
      sel = 0;
      let last = "";
      out.innerHTML = !q ? "" : !hits.length ? `<div class="sp-none">No Results</div>` : hits.map((h, i) => {
        const head = h.key !== last ? `<div class="sp-group" role="presentation">${FOLDER[h.key]}</div>` : "";
        last = h.key;
        return `${head}<div class="sp-hit" role="option" id="sp-${i}" data-n="${i}" data-key="${h.key}" data-id="${esc(h.id)}">${h.key === "drumkits" ? I.folder("drum") : I.file()}<span class="sp-name">${esc(h.title)}</span><span class="sp-info">${esc(h.info || "")}</span><span class="sp-type">${TYPE[h.key]}</span></div>`;
      }).join("");
      input.setAttribute("aria-expanded", !!hits.length);
      mark();
    }
    function mark() {
      out.querySelectorAll(".sp-hit").forEach(n => n.setAttribute("aria-selected", +n.dataset.n === sel));
      const cur = out.querySelector(`#sp-${sel}`);
      if (cur) { input.setAttribute("aria-activedescendant", cur.id); cur.scrollIntoView({ block: "nearest" }); }
      else input.removeAttribute("aria-activedescendant");
    }
    function choose(i) {
      const h = hits[i]; if (!h) return;
      close(); reveal(h.key, h.id);                             // selects it in Finder, no autoplay
    }
    function open() {
      NC.close(); Menu.close();
      index = build(); isOpen = true; lastFocus = document.activeElement;
      wrap.getAnimations({ subtree: true }).forEach(a => a.cancel());
      wrap.hidden = false; input.value = ""; search(); input.focus();
      anim(panel, [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "scale(1)" }], { duration: 200, easing: ease });
    }
    function close() {
      if (!isOpen) return;
      isOpen = false; input.blur();
      if (lastFocus && lastFocus.focus && lastFocus !== document.body) lastFocus.focus({ preventScroll: true });
      anim(panel, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.97)" }], { duration: 120, easing: "ease-in", fill: "forwards" })
        .onfinish = () => { if (!isOpen) wrap.hidden = true; };
    }
    input.addEventListener("input", search);
    input.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (hits.length) { sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; mark(); } }
      else if (e.key === "Enter") { e.preventDefault(); choose(sel); }
      else if (e.key === "Tab") e.preventDefault();
    });
    out.addEventListener("pointermove", e => { const h = e.target.closest(".sp-hit"); if (h && +h.dataset.n !== sel) { sel = +h.dataset.n; mark(); } });
    out.addEventListener("click", e => { const h = e.target.closest(".sp-hit"); if (h) choose(+h.dataset.n); });
    wrap.addEventListener("pointerdown", e => { if (e.target === wrap) close(); else if (e.target !== input) e.preventDefault(); });
    return { open, close, get isOpen() { return isOpen; }, input };
  })();

  const editable = t => !!t && (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "SELECT" ||
    (t.tagName === "INPUT" && !/^(range|button|checkbox|radio|submit|reset|file|color|image)$/i.test(t.type)));
  addEventListener("keydown", e => {
    if (e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K")) {
      if (Spot.isOpen && e.target === Spot.input) { e.preventDefault(); Spot.close(); return; }
      if (editable(e.target)) return;
      e.preventDefault();                                        // otherwise the browser takes Ctrl+K
      Spot.open();
    } else if (e.key === "Escape" && (Spot.isOpen || NC.isOpen)) { e.preventDefault(); e.stopPropagation(); Spot.close(); NC.close(); }
  }, true);

  /* ========== Notifications ========== */
  const message = n => `@${SITE} subió: ${esc(n.name)}`;
  const when = n => new Date(n.date).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const card = (n, extra) => `<span class="nt-ico">${I.file()}</span><span class="nt-body"><span class="nt-head"><b>${esc(SITE)}</b><time>${extra}</time></span><span class="nt-msg">${message(n)}</span><span class="nt-folder">Carpeta: ${Pub.folder(n.type)}</span></span>`;
  const act = n => { NC.close(); reveal(Pub.key(n.type), n.itemId, { play: true }); };

  const Toast = (() => {
    const queue = [];
    let node = null, timer = 0;
    const next = () => {
      if (node || document.hidden || !queue.length) return;
      const n = queue.shift();
      node = el("button", "toast", card(n, "now")); node.type = "button";
      node.setAttribute("aria-live", "polite");
      document.body.append(node);
      anim(node, [{ transform: "translateX(115%)", opacity: 0 }, { transform: "translateX(0)", opacity: 1 }], { duration: 420, easing: ease });
      const mine = node;
      const leave = () => {
        clearTimeout(timer);
        if (node !== mine) return;
        const done = () => { mine.remove(); node = null; next(); };
        anim(mine, [{ transform: "translateX(0)", opacity: 1 }, { transform: "translateX(115%)", opacity: 0 }], { duration: 250, easing: "ease-in", fill: "forwards" }).onfinish = done;
      };
      timer = setTimeout(leave, 4750);                           // 4.75 s + 0.25 s exit = gone at 5 s
      mine.addEventListener("click", () => { act(n); leave(); });
    };
    document.addEventListener("visibilitychange", next);
    return { push: n => { queue.push(n); next(); } };
  })();

  const NC = (() => {
    const wrap = el("div"); wrap.id = "nc"; wrap.hidden = true;
    wrap.innerHTML = `<aside class="nc-panel" role="dialog" aria-label="Notification Center"><h2>Notification Center</h2><div class="nc-list"></div></aside>`;
    document.body.append(wrap);
    const panel = $(".nc-panel", wrap), list = $(".nc-list", wrap), clock = $("#clock");
    let isOpen = false, items = [];
    const render = () => {
      items = Pub.history();
      list.innerHTML = items.length ? items.map((n, i) => {
        const gone = Pub.index(n.type, n.itemId) < 0;
        return `<button type="button" class="nc-item" data-n="${i}" data-item="${esc(n.itemId)}"${gone ? " disabled" : ""}>${card(n, when(n))}</button>`;
      }).join("") : `<div class="nc-empty">No Notifications</div>`;
    };
    function open() {
      Spot.close(); Menu.close(); render();
      isOpen = true; clock.setAttribute("aria-expanded", "true");
      wrap.getAnimations({ subtree: true }).forEach(a => a.cancel());
      wrap.hidden = false;
      anim(panel, [{ transform: "translateX(105%)" }, { transform: "translateX(0)" }], { duration: 380, easing: ease });
    }
    function close() {
      if (!isOpen) return;
      isOpen = false; clock.setAttribute("aria-expanded", "false");
      anim(panel, [{ transform: "translateX(0)" }, { transform: "translateX(105%)" }], { duration: 250, easing: "ease-in", fill: "forwards" })
        .onfinish = () => { if (!isOpen) wrap.hidden = true; };
    }
    clock.setAttribute("role", "button"); clock.tabIndex = 0; clock.setAttribute("aria-label", "Notification Center"); clock.setAttribute("aria-expanded", "false");
    clock.addEventListener("click", () => (isOpen ? close() : open()));
    clock.addEventListener("keydown", e => { if (e.key === "Enter") (isOpen ? close() : open()); });
    wrap.addEventListener("pointerdown", e => { if (e.target === wrap) close(); });
    list.addEventListener("click", e => { const b = e.target.closest(".nc-item"); if (b) act(items[+b.dataset.n]); });
    Pub.on("change", () => { if (isOpen) render(); });
    return { open, close, get isOpen() { return isOpen; } };
  })();

  Pub.on("fresh", Toast.push);
  Pub.start();
})();
