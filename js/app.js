(() => {
const C = window.CONTENT, $ = (s, e = document) => e.querySelector(s);
const META = {
  beats:    { label: "Beats",     c: ["#ff6a88", "#ff2d55"], g: '<path d="M40 70V32l28-6v36" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="34" cy="70" r="8" fill="#fff"/><circle cx="62" cy="62" r="8" fill="#fff"/>' },
  loops:    { label: "Loops",     c: ["#5ac8fa", "#0a84ff"], g: '<path d="M30 50a20 20 0 0 1 34-14M70 50a20 20 0 0 1-34 14" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M66 24v16H50M34 76V60h16" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
  drumkits: { label: "Drum Kits", c: ["#ffcc00", "#ff9500"], g: '<ellipse cx="50" cy="42" rx="26" ry="10" fill="#fff"/><path d="M24 42v22c0 6 12 10 26 10s26-4 26-10V42" fill="none" stroke="#fff" stroke-width="6"/><path d="M34 22l16 14M66 22L50 36" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' }
};
const KEYS = Object.keys(META);
let uid = 0;
const icon = k => { const m = META[k], id = "g" + ++uid;
  return `<svg viewBox="0 0 100 100"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${m.c[0]}"/><stop offset="1" stop-color="${m.c[1]}"/></linearGradient></defs><rect x="5" y="5" width="90" height="90" rx="22" fill="url(#${id})"/><rect x="5" y="5" width="90" height="45" rx="22" fill="#fff" opacity=".18"/>${m.g}</svg>`; };
const SV = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zM20 6v12L9 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM4 6v12l11-6z"/></svg>'
};
const fmt = s => isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* Fondo */
const im = new Image(); im.onload = () => $("#wall").style.backgroundImage = "url(assets/wallpaper.jpg)"; im.src = "assets/wallpaper.jpg";

/* Reloj */
const clock = () => $("#clock").textContent = new Date().toLocaleString("es", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(/\./g, "");
clock(); setInterval(clock, 20000);

/* Dock */
const dock = $("#dock"), desk = $("#desk");
KEYS.forEach(k => {
  const b = document.createElement("button");
  b.className = "di"; b.dataset.l = META[k].label; b.dataset.k = k; b.setAttribute("aria-label", META[k].label);
  b.innerHTML = icon(k); b.onclick = () => { b.classList.add("bounce"); setTimeout(() => b.classList.remove("bounce"), 1000); openWin(k); };
  dock.appendChild(b);
});
let centers = [];
dock.addEventListener("mouseenter", () => { centers = [...dock.children].map(c => { const r = c.getBoundingClientRect(); return r.left + r.width / 2; }); });
dock.addEventListener("mousemove", e => { if (!centers.length) return;
  [...dock.children].forEach((c, i) => { const d = Math.abs(e.clientX - centers[i]); c.style.setProperty("--s", 1 + Math.max(0, 1 - d / 120) * 0.85); }); });
dock.addEventListener("mouseleave", () => { centers = []; [...dock.children].forEach(c => c.style.setProperty("--s", 1)); });

/* Iconos de escritorio (doble clic; un toque en móvil) */
KEYS.forEach((k, i) => {
  const d = document.createElement("div"); d.className = "dsk"; d.style.top = 14 + i * 100 + "px";
  d.innerHTML = icon(k) + `<span>${META[k].label}</span>`;
  d.addEventListener(matchMedia("(pointer:coarse)").matches ? "click" : "dblclick", () => openWin(k));
  desk.appendChild(d);
});

/* Ventanas */
const W = {}; let z = 10;
const dockIcon = k => dock.querySelector(`[data-k="${k}"]`);
function focusWin(w) { Object.values(W).forEach(x => x.el.classList.remove("active")); w.el.classList.add("active"); w.el.style.zIndex = ++z; }
function openWin(k) {
  let w = W[k];
  if (w) { if (w.el.classList.contains("mini")) { w.el.style.transform = ""; w.el.classList.remove("mini"); } return focusWin(w); }
  const el = document.createElement("section"), n = Object.keys(W).length;
  const wd = Math.min(780, innerWidth - 20), ht = Math.min(500, innerHeight - 150);
  el.className = "win";
  el.style.cssText = `width:${wd}px;height:${ht}px;left:${Math.max(10, (innerWidth - wd) / 2 + n * 34 - 30)}px;top:${50 + n * 32}px`;
  el.innerHTML = `<div class="tb"><div class="lights"><button class="r" aria-label="Cerrar">×</button><button class="y" aria-label="Minimizar">−</button><button class="g" aria-label="Maximizar">+</button></div><div class="tt">${META[k].label}</div></div>
  <div class="body"><aside class="side"><small>Favoritos</small>${KEYS.map(x => `<div data-k="${x}" class="${x === k ? "on" : ""}">${icon(x)}${META[x].label}</div>`).join("")}</aside><div class="main"></div></div>`;
  desk.appendChild(el);
  w = W[k] = { el, k, stop: () => {} };
  dockIcon(k).classList.add("run");
  const main = $(".main", el);
  k === "drumkits" ? kits(main) : (w.stop = player(k, main));
  el.addEventListener("pointerdown", () => focusWin(w));
  el.querySelectorAll(".side div").forEach(s => s.onclick = () => openWin(s.dataset.k));
  $(".r", el).onclick = () => { w.stop(); el.classList.add("closing"); setTimeout(() => { el.remove(); delete W[k]; dockIcon(k).classList.remove("run"); }, 220); };
  $(".y", el).onclick = () => { const a = dockIcon(k).getBoundingClientRect(), b = el.getBoundingClientRect();
    el.style.transform = `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px,${a.top - (b.top + b.height / 2) + 20}px) scale(.06)`; el.classList.add("mini"); };
  $(".g", el).onclick = () => el.classList.toggle("max");
  $(".tb", el).addEventListener("dblclick", e => { if (!e.target.closest(".lights")) el.classList.toggle("max"); });
  drag(el); focusWin(w);
}
function drag(el) {
  const tb = $(".tb", el);
  tb.addEventListener("pointerdown", e => {
    if (e.target.closest(".lights") || el.classList.contains("max") || innerWidth < 700) return;
    const dx = e.clientX - el.offsetLeft, dy = e.clientY - el.offsetTop;
    tb.setPointerCapture(e.pointerId); el.classList.add("drag");
    const mv = ev => { el.style.left = Math.min(innerWidth - 60, Math.max(-el.offsetWidth + 100, ev.clientX - dx)) + "px"; el.style.top = Math.min(innerHeight - 40, Math.max(0, ev.clientY - dy)) + "px"; };
    const up = () => { el.classList.remove("drag"); tb.removeEventListener("pointermove", mv); tb.removeEventListener("pointerup", up); };
    tb.addEventListener("pointermove", mv); tb.addEventListener("pointerup", up);
  });
}

/* Drum Kits */
function kits(main) {
  const list = C.drumkits || [];
  main.innerHTML = list.length ? `<div class="grid">${list.map(d => `<article class="card"><div class="cv" style="background-image:url('${esc(d.cover)}')">${"🥁"}</div><div class="tx"><b>${esc(d.title)}</b><p>${esc(d.desc)}</p><a href="${esc(d.url)}" target="_blank" rel="noopener">Obtener</a></div></article>`).join("")}</div>` : `<div class="empty">Aún no hay drum kits. Agrégalos en data/content.js</div>`;
  main.querySelectorAll(".cv").forEach(cv => { const u = cv.style.backgroundImage.slice(5, -2), t = new Image(); t.onload = () => cv.textContent = ""; t.src = u; });
}

/* Reproductor */
function player(k, main) {
  const list = C[k] || [], a = new Audio(); a.preload = "metadata"; let cur = -1, seeking = false;
  main.innerHTML = `<div class="np"><div class="art">♪</div><div class="inf"><div class="t">Elige un archivo</div><div class="s">${META[k].label}</div>
  <input class="seek" type="range" min="0" max="1000" value="0" aria-label="Progreso"><div class="tm"><span class="c">0:00</span><span class="d">0:00</span></div>
  <div class="ctl"><button class="pv" aria-label="Anterior">${SV.prev}</button><button class="b" aria-label="Retroceder 10 s">−10</button><button class="pl" aria-label="Reproducir">${SV.play}</button><button class="f" aria-label="Adelantar 10 s">+10</button><button class="nx" aria-label="Siguiente">${SV.next}</button>
  <div class="vol"><span class="m">🔈</span><input class="vl" type="range" min="0" max="100" value="80" aria-label="Volumen"></div></div></div></div>
  <div class="list">${list.length ? list.map((s, i) => `<div class="row" data-i="${i}"><span class="n">${i + 1}</span><span class="tt2">${esc(s.title)}</span><span class="m">${esc(s.info)}</span></div>`).join("") : '<div class="empty">Aún no hay archivos. Agrégalos en data/content.js</div>'}</div>`;
  const q = s => $(s, main), seek = q(".seek"), vl = q(".vl"), pl = q(".pl"), rows = main.querySelectorAll(".row");
  const paint = (el, v, m) => el.style.setProperty("--p", (v / m * 100) + "%");
  a.volume = .8; paint(vl, 80, 100); paint(seek, 0, 1000);
  function load(i) { if (!list[i]) return; cur = i; a.src = list[i].file;
    q(".t").textContent = list[i].title; q(".s").textContent = META[k].label + " · " + list[i].info;
    rows.forEach((r, j) => r.classList.toggle("on", j === i)); a.play().catch(() => {}); }
  const step = d => list.length && load((cur + d + list.length) % list.length);
  rows.forEach(r => r.onclick = () => load(+r.dataset.i));
  pl.onclick = () => { if (cur < 0) return load(0); a.paused ? a.play().catch(() => {}) : a.pause(); };
  q(".pv").onclick = () => step(-1); q(".nx").onclick = () => step(1);
  q(".b").onclick = () => a.currentTime = Math.max(0, a.currentTime - 10);
  q(".f").onclick = () => a.currentTime = Math.min(a.duration || 0, a.currentTime + 10);
  seek.oninput = () => { seeking = true; paint(seek, seek.value, 1000); q(".c").textContent = fmt(seek.value / 1000 * a.duration); };
  seek.onchange = () => { if (isFinite(a.duration)) a.currentTime = seek.value / 1000 * a.duration; seeking = false; };
  vl.oninput = () => { a.volume = vl.value / 100; paint(vl, vl.value, 100); };
  a.ontimeupdate = () => { if (seeking || !a.duration) return; seek.value = a.currentTime / a.duration * 1000; paint(seek, seek.value, 1000); q(".c").textContent = fmt(a.currentTime); };
  a.onloadedmetadata = () => q(".d").textContent = fmt(a.duration);
  a.onplay = () => { pl.innerHTML = SV.pause; q(".art").classList.add("spin"); };
  a.onpause = () => { pl.innerHTML = SV.play; q(".art").classList.remove("spin"); };
  a.onended = () => step(1);
  a.onerror = () => { q(".s").textContent = "No se encontró " + list[cur].file; };
  return () => { a.pause(); a.removeAttribute("src"); a.load(); };
}

/* Abrir Beats al cargar para dar la bienvenida */
setTimeout(() => openWin("beats"), 400);
})();
