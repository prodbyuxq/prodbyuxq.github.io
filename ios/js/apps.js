/* The three in-house apps. Each fills its screen and returns a cleanup function. */
(() => {
  "use strict";
  const IOS = window.IOS, C = window.CONTENT || {};
  const { esc, url } = IOS;
  const empty = what => `<p class="empty">No ${what} yet.</p>`;
  const count = (n, one) => `<p class="count">${n} ${one}${n === 1 ? "" : "s"}</p>`;
  const EQ = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';

  /* Beats and Loops share behaviour: tap to play, the current item follows the player */
  function audio(box, key) {
    const subs = [];
    const sync = () => {
      const s = IOS.player.state;
      box.querySelectorAll("[data-i]").forEach(el => {
        const on = s.key === key && +el.dataset.i === s.i;
        el.classList.toggle("on", on);
        el.classList.toggle("playing", on && IOS.player.playing);
        if (on) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
      });
    };
    box.addEventListener("click", e => { const el = e.target.closest("[data-i]"); if (el) IOS.player.load(key, +el.dataset.i); });
    subs.push(IOS.player.on(type => { if (type !== "time") sync(); }));
    sync();
    return () => subs.forEach(off => off());
  }

  IOS.apps = {
    beats: {
      label: "Beats",
      build(box) {
        const list = C.beats || [];
        box.innerHTML = list.length
          ? `<div class="group">${list.map((t, i) => `<button type="button" class="row" data-i="${i}" data-id="${esc(t.id)}">${IOS.art(t, "beats")}<span class="tx"><b>${esc(t.title)}</b><small>${esc(t.info)}</small></span>${EQ}</button>`).join("")}</div>${count(list.length, "beat")}`
          : empty("beats");
        return audio(box, "beats");
      }
    },
    loops: {
      label: "Loops",
      build(box) {
        const list = C.loops || [];
        box.innerHTML = list.length
          ? `<div class="tiles">${list.map((t, i) => `<button type="button" class="tile" data-i="${i}" data-id="${esc(t.id)}"><span class="cover">${IOS.art(t, "loops")}${EQ}</span><b>${esc(t.title)}</b><small>${esc(t.info)}</small></button>`).join("")}</div>${count(list.length, "loop")}`
          : empty("loops");
        return audio(box, "loops");
      }
    },
    drumkits: {
      label: "Drum Kits",
      build(box) {
        const list = C.drumkits || [];
        box.innerHTML = list.length
          ? list.map(k => `<article class="kit">${IOS.art(k, "kits")}<div class="kit-body"><h2>${esc(k.title)}</h2>${k.desc ? `<p>${esc(k.desc)}</p>` : ""}${k.url ? `<a class="get" href="${esc(url(k.url))}" target="_blank" rel="noopener noreferrer">Get</a>` : ""}</div></article>`).join("")
          : empty("drum kits");
        return () => {};
      }
    }
  };
})();
