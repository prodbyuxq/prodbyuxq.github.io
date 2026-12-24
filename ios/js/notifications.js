/* Notification Center (swipe down from the top) and iOS-style banners for new uploads. */
(() => {
  "use strict";
  const IOS = window.IOS, Pub = window.Publications;
  const { esc, reduced, SPRING, SITE } = IOS;
  const root = document.getElementById("ios"), status = document.getElementById("status");
  const make = (id, html) => { const n = document.createElement("div"); n.id = id; if (html) n.innerHTML = html; root.insertBefore(n, status); return n; };
  const anim = (n, frames, o) => n.animate(frames, { ...o, duration: reduced() ? 1 : o.duration });

  const pull = make("pull");                                   // invisible strip over the status bar
  pull.setAttribute("role", "button"); pull.setAttribute("aria-label", "Notification Center");
  const wrap = make("nc", `<div class="nc-clock"><span class="nc-date"></span><span class="nc-time"></span></div><h2>Notification Center</h2><div class="nc-list"></div><i class="nc-grab"></i>`);
  wrap.hidden = true;
  wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-label", "Notification Center");
  const list = wrap.querySelector(".nc-list");
  let isOpen = false, items = [];

  const ago = n => new Date(n.date).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const card = (n, time) => `<span class="nt-ico">${IOS.icons.app(Pub.key(n.type))}</span><span class="nt-body"><span class="nt-head"><b>${esc(SITE)}</b><time>${time}</time></span><span class="nt-msg">@${esc(SITE)} subió: ${esc(n.name)}</span><span class="nt-folder">Carpeta: ${Pub.folder(n.type)}</span></span>`;
  const render = () => {
    const d = new Date();
    wrap.querySelector(".nc-date").textContent = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    wrap.querySelector(".nc-time").textContent = (d.getHours() % 12 || 12) + ":" + String(d.getMinutes()).padStart(2, "0");
    items = Pub.history();
    list.innerHTML = items.length ? items.map((n, i) => `<button type="button" class="nt glass" data-n="${i}"${Pub.index(n.type, n.itemId) < 0 ? " disabled" : ""}>${card(n, ago(n))}</button>`).join("") : `<p class="nc-empty">No Notifications</p>`;
  };
  list.addEventListener("click", e => {
    const b = e.target.closest(".nt"); if (!b) return;
    const n = items[+b.dataset.n];
    IOS.nav.reveal(Pub.key(n.type), n.itemId);
  });

  let anims = null;
  IOS.center = {
    get open() { return isOpen; },
    show(from) {
      if (anims) anims.cancel();
      render(); isOpen = true; wrap.hidden = false; wrap.style.transform = "";
      root.classList.add("nc-open");
      anims = anim(wrap, [{ transform: `translateY(${from == null ? "-100%" : from})`, opacity: from == null ? .6 : 1 }, { transform: "translateY(0)", opacity: 1 }], { duration: 480, easing: SPRING });
    },
    hide() {
      if (!isOpen) return;
      isOpen = false; root.classList.remove("nc-open");
      if (anims) anims.cancel();
      anims = anim(wrap, [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-100%)", opacity: .6 }], { duration: 320, easing: "cubic-bezier(.32,.72,0,1)", fill: "forwards" });
      anims.onfinish = () => { if (!isOpen) wrap.hidden = true; };
    }
  };

  /* swipe down from the top: the panel follows the finger */
  let y0 = null, dy = 0, t0 = 0;
  const follow = () => { wrap.style.transform = `translateY(calc(-100% + ${dy}px))`; };
  pull.addEventListener("pointerdown", e => { if (isOpen) return; y0 = e.clientY; t0 = e.timeStamp; dy = 0; pull.setPointerCapture(e.pointerId); });
  pull.addEventListener("pointermove", e => {
    if (y0 === null) return;
    dy = Math.max(0, e.clientY - y0);
    if (dy > 6) { if (wrap.hidden) { if (anims) anims.cancel(); render(); wrap.hidden = false; } follow(); }
  });
  const release = e => {
    if (y0 === null) return;
    y0 = null;
    const open = e.type === "pointerup" && (dy > 90 || (dy > 30 && dy / Math.max(1, e.timeStamp - t0) > .5));
    wrap.style.transform = "";
    if (open) {
      const from = `calc(-100% + ${dy}px)`;
      IOS.nav.openCenter(); if (anims) anims.cancel();
      anims = anim(wrap, [{ transform: `translateY(${from})` }, { transform: "translateY(0)" }], { duration: 440, easing: SPRING });
    } else if (!wrap.hidden && !isOpen) {
      anim(wrap, [{ transform: `translateY(calc(-100% + ${dy}px))` }, { transform: "translateY(-100%)" }], { duration: 240, easing: "ease-out" }).onfinish = () => { if (!isOpen) wrap.hidden = true; };
    }
  };
  pull.addEventListener("pointerup", release);
  pull.addEventListener("pointercancel", release);

  /* swipe up to close (only once the list is at its end, so normal scrolling still works) */
  let sy = null, atEnd = false;
  wrap.addEventListener("touchstart", e => { sy = e.touches[0].clientY; atEnd = !list.contains(e.target) || list.scrollTop + list.clientHeight >= list.scrollHeight - 2; }, { passive: true });
  wrap.addEventListener("touchend", e => { if (sy !== null && atEnd && sy - e.changedTouches[0].clientY > 70) IOS.nav.back(); sy = null; }, { passive: true });

  /* banner for a new upload: 5 seconds, one at a time */
  const queue = [];
  let banner = null;
  const next = () => {
    if (banner || document.hidden || !queue.length) return;
    const n = queue.shift();
    banner = document.createElement("button");
    banner.type = "button"; banner.id = "banner"; banner.className = "nt glass";
    banner.innerHTML = card(n, "now");
    root.insertBefore(banner, status);
    const mine = banner;
    anim(mine, [{ transform: "translateY(-160%)" }, { transform: "translateY(0)" }], { duration: 480, easing: SPRING });
    let gone = false, start = null;
    const leave = () => {
      if (gone) return; gone = true; clearTimeout(timer);
      anim(mine, [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-160%)", opacity: 0 }], { duration: 250, easing: "ease-in", fill: "forwards" })
        .onfinish = () => { mine.remove(); banner = null; next(); };
    };
    const timer = setTimeout(leave, 4750);
    mine.addEventListener("pointerdown", e => { start = e.clientY; });
    mine.addEventListener("pointerup", e => { if (start !== null && start - e.clientY > 20) leave(); });
    mine.addEventListener("click", () => { if (gone) return; IOS.nav.reveal(Pub.key(n.type), n.itemId); leave(); });
  };
  document.addEventListener("visibilitychange", next);
  Pub.on("fresh", n => { queue.push(n); next(); });
  Pub.on("change", () => { if (isOpen) render(); });
  Pub.start();
})();
