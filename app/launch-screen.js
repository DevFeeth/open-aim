// da-v2-launch (DA v2 board 7): extras on the game's drill loading screen (.al-wkload, restyled in
// theme-esports.css). Only adds its own elements; the game's own ones are left as they are.
// - the map name in outline behind the agent (from the minimap's label)
// - "Step 3 of 6" on the loading bar (data-step, shown by the CSS)
(() => {
  if (window.__esLaunchScreen) return;
  window.__esLaunchScreen = true;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // The minimap (and its label) can arrive after the first paint.
  function mapName(root) {
    const map = root.querySelector(".al-wkload-plan-top b")?.textContent.trim();
    if (map && !root.querySelector(".es-wl-map")) { const b = el("b", "es-wl-map", map); b.setAttribute("aria-hidden", "true"); root.append(b); }
  }

  function steps(root) {
    const ticks = [...root.querySelectorAll(".al-wkload-ticks > span")], line = root.querySelector(".al-wkload-line");
    if (!line || !ticks.length) return;
    let at = ticks.findIndex((t) => t.classList.contains("active"));
    if (at < 0) at = ticks.every((t) => t.classList.contains("done")) ? ticks.length - 1 : 0;
    const text = (window.__aimLang?.t || String)(`Step ${at + 1} of ${ticks.length}`); // an attribute: translated here
    if (line.dataset.step !== text) line.dataset.step = text;
  }

  // The loader is put straight into <body> (Vue Teleport), so watching body's children is enough.
  let current = null, inner = null;
  new MutationObserver(() => {
    const root = document.querySelector("body > .al-wkload");
    if (root === current) return;
    inner?.disconnect(); inner = null; current = root;
    if (!root) return;
    mapName(root);
    steps(root);
    inner = new MutationObserver(() => { mapName(root); steps(root); });
    inner.observe(root, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
  }).observe(document.body, { childList: true });
})();
