// da-v2-settings (DA v2 board 12): the right-hand panel of the Settings page.
// General: your sensitivity as a real distance (cm per 360° at your mouse DPI), eDPI, counts per turn, and the
// VALORANT import. Audio: the mixer, one bar per volume of the list. Controls, Video, Visuals, Language: a tip.
// Crosshair keeps its own lab on top of the list, so it has no panel. Reads the page, changes nothing but the DPI.
(() => {
  if (window.__aimSettingsPanel) return;
  window.__aimSettingsPanel = true;

  const DPI_KEY = "es-mouse-dpi"; // shared with Tools > Sens tools (player-tools.js)
  const DPIS = [400, 800, 1600, 3200];
  const YAW = 0.07; // degrees per mouse count at sensitivity 1, as in VALORANT
  const TIPS = {
    controls: ["Same defaults as VALORANT", "Click a key, then press the new one. Esc cancels."],
    video: ["Stutter? Lower 3D render scale first", "The training view FOV is fixed at 103°, like VALORANT. Frame rate and latency are what you feel the most."],
    range: ["What you see in VALORANT", "Outlines, tracers and hit effects use the same options as the game, so your eyes train on what they'll see in a match."],
    language: ["More languages", "Translations come from the community. Missing text falls back to English."],
  };
  const MIX_NAMES = { "Master volume": "Master", "Your weapons": "Weapons", Footsteps: "Steps", "Hit sounds": "Hits", Interface: "UI" };

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const dpiNow = () => { try { return parseInt(localStorage.getItem(DPI_KEY), 10) || 800; } catch { return 800; } };
  const sensNow = (view) => parseFloat(view.querySelector(".st-sens-value")?.value || document.querySelector(".hall-sens input")?.value) || 0;

  function general(view, box) {
    const sens = sensNow(view), dpi = dpiNow(), counts = sens > 0 ? 360 / (YAW * sens) : 0, cm = counts / dpi * 2.54;
    const head = el("span", "lbl", "Your sensitivity, in real distance");
    const big = el("div", "big");
    big.append(el("b", "", sens > 0 ? cm.toFixed(1) : "—"), el("span", "", "cm / 360°"));
    const ruler = el("div", "ruler"), fill = el("i");
    fill.style.width = `${Math.min(100, cm / 60 * 100).toFixed(1)}%`;
    fill.append(el("span", "", "One full turn"));
    ruler.append(fill, el("small", "a", "0"), el("small", "z", "60 cm"));
    const dpiRow = el("div", "dpi"), seg = el("span", "seg");
    seg.setAttribute("role", "radiogroup");
    seg.setAttribute("aria-label", "Mouse DPI");
    for (const d of DPIS.includes(dpi) ? DPIS : [...DPIS, dpi].sort((a, b) => a - b)) {
      const b = el("button", d === dpi ? "on" : "", String(d));
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(d === dpi));
      b.addEventListener("click", () => { try { localStorage.setItem(DPI_KEY, String(d)); } catch {} paint(); });
      seg.append(b);
    }
    dpiRow.append(el("span", "lbl", "Mouse DPI"), seg);
    const tiles = el("div", "tiles"), t1 = el("div"), t2 = el("div");
    t1.append(el("span", "lbl", "eDPI"), el("b", "", sens > 0 ? String(Math.round(sens * dpi)) : "—"));
    t2.append(el("span", "lbl", "360° turn"), el("b", "", sens > 0 ? Math.round(counts).toLocaleString("en-US") : "—"), el("small", "", " counts"));
    tiles.append(t1, t2);
    box.append(head, big, ruler, dpiRow, tiles, el("p", "", "0.07° per mouse count, like VALORANT. Raw input, no acceleration. The same number gives the same turn in both."));
    if (window.__aimValorantImporter) {
      const imp = el("div", "import"), go = el("button", "go", "Import from VALORANT");
      go.type = "button";
      go.addEventListener("click", () => window.__aimValorantImporter.open());
      imp.append(el("b", "", "Bring your VALORANT settings"), el("span", "", "Reads your VALORANT config on this PC: sensitivity, scoped multipliers, crosshair and key binds. You check everything before it applies."), go);
      box.append(imp);
    }
  }

  function audio(view, box) {
    const bars = el("div", "mix");
    for (const field of view.querySelectorAll(".st-list .al-number-field")) {
      const range = field.querySelector("input[type=range]"), name = field.querySelector("label > span")?.textContent.trim();
      if (!range || !name || !/volume|weapons|enemies|footsteps|kills|hit sounds|abilities|interface/i.test(name)) continue;
      const share = Math.round((range.value - range.min) / ((range.max - range.min) || 1) * 100), col = el("div", name === "Master volume" ? "master" : "");
      const tube = el("div", "tube"), level = el("i");
      level.style.height = `${share}%`;
      tube.append(level);
      col.append(el("b", "", String(Math.round(range.value))), tube, el("span", "", MIX_NAMES[name] || name));
      bars.append(col);
    }
    if (!bars.children.length) return;
    box.append(el("span", "lbl", "Mixer · each sound has its own level"), bars,
      el("p", "", "Master scales everything. Skin sounds are levelled when they load, so a loud skin never drowns your footsteps."));
  }

  function paint() {
    const view = document.querySelector(".hall-center.st-view"), main = view?.querySelector(":scope > .st-main");
    if (!main) return;
    const tab = view.dataset.tab || "general";
    let aside = main.querySelector(":scope > .es-st-aside");
    if (!aside) { aside = el("aside", "es-st-aside"); aside.setAttribute("aria-label", "What this changes"); main.append(aside); }
    const box = el("div", `es-st-panel is-${tab}`);
    if (tab === "general") general(view, box);
    else if (tab === "audio") audio(view, box);
    else if (TIPS[tab]) { const tip = el("div", "tip"); tip.append(el("b", "", TIPS[tab][0]), el("span", "", TIPS[tab][1])); box.append(tip); }
    aside.hidden = !box.children.length;
    view.classList.toggle("es-st-has-aside", !aside.hidden);
    aside.replaceChildren(box);
  }

  // Repaint when the page or its tab changes, and while a value is typed or dragged (one paint per frame).
  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } };
  const watch = window.__aimWatchPage || ((fn, opts) => new MutationObserver(fn).observe(document.body, opts));
  watch((records) => {
    if (records.some((r) => r.target.nodeType === 1 && (r.target.closest?.(".hall-center.st-view") || r.target.querySelector?.(".hall-center.st-view")) && !r.target.closest?.(".es-st-aside"))) later();
  }, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-tab"] });
  document.addEventListener("input", (e) => { if (e.target.closest?.(".hall-center.st-view .st-list, .hall-sens")) later(); }, true);
  document.addEventListener("change", (e) => { if (e.target.closest?.(".hall-center.st-view .st-list, .hall-sens")) later(); }, true);
  document.addEventListener("click", (e) => { if (e.target.closest?.(".hall-center.st-view .st-sens-step")) later(); }, true);
  later();
})();
