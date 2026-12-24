/* Shared by the desktop and phone versions: reads data/notifications.json and
   works out which publications this visitor hasn't received yet. No UI here. */
(() => {
  "use strict";
  const base = new URL("../", document.currentScript.src);       // site root, also on GitHub Pages sub-paths
  const KEY = "pbx.notify.v1", EVERY = 5 * 60 * 1000;
  const C = window.CONTENT || (window.CONTENT = {});
  const subs = { fresh: [], change: [] };
  let state = { init: false, seen: [], history: [] };
  const load = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.seen) && Array.isArray(s.history)) state = s; } catch { /* storage blocked */ }
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ } };

  const listOf = type => C[type === "beat" ? "beats" : "loops"] || [];
  const find = (type, itemId) => listOf(type).findIndex(t => t.id === itemId);

  const valid = e => e && typeof e.id === "string" && typeof e.itemId === "string" && (e.type === "beat" || e.type === "loop") && !isNaN(Date.parse(e.date));

  /* A page that stays open may need the newly published track: reload content.js in place */
  const refreshContent = () => new Promise(done => {
    const s = document.createElement("script");
    const keep = C;
    s.src = new URL("data/content.js?t=" + Date.now(), base).href;
    s.onload = () => { if (window.CONTENT !== keep) { Object.assign(keep, window.CONTENT); window.CONTENT = keep; } s.remove(); done(); };
    s.onerror = () => { s.remove(); done(); };
    document.head.append(s);
  });

  let busy = false;
  async function check() {
    if (busy) return;
    busy = true;
    try {
      const res = await fetch(new URL("data/notifications.json", base), { cache: "no-store" });
      if (!res.ok) return;
      const events = ((await res.json()).events || []).filter(valid);
      load();                                                    // another tab may have handled some
      if (!state.init) {                                         // first visit: remember, don't announce
        state = { init: true, seen: events.map(e => e.id), history: [] };
        save();
        return;
      }
      const seen = new Set(state.seen);
      const fresh = events.filter(e => !seen.has(e.id)).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
      if (!fresh.length) return;
      if (fresh.some(e => find(e.type, e.itemId) < 0)) await refreshContent();
      load();
      const added = [];
      fresh.forEach(e => {
        if (state.seen.includes(e.id)) return;
        const i = find(e.type, e.itemId);
        const name = String(e.name || (i >= 0 && listOf(e.type)[i].title) || e.itemId);
        const item = { id: e.id, itemId: e.itemId, type: e.type, name, date: e.date };
        state.seen.push(e.id); state.history.push(item); added.push(item);
      });
      state.history = state.history.slice(-100);
      save();
      if (added.length) { subs.change.forEach(f => f()); added.forEach(e => subs.fresh.forEach(f => f(e))); }
    } catch { /* offline, or opened from disk */ } finally { busy = false; }
  }

  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(() => { check(); schedule(); }, EVERY);
  };

  window.Publications = {
    on(type, fn) { subs[type].push(fn); },
    history: () => (load(), state.history.slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date))),
    index: find,
    folder: type => type === "beat" ? "Beats" : "Loops",
    key: type => type === "beat" ? "beats" : "loops",
    check,
    start() {
      load();
      document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); schedule(); });
      addEventListener("storage", e => { if (e.key === KEY) subs.change.forEach(f => f()); });
      check(); schedule();
    }
  };
})();
