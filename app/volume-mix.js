// volume-mix-v1 (13 Dec 2026): Game and Kills volumes, under the game's Master volume (Settings > Audio). The game's
// audio class (OkAdunfX.js, tools/patch-volume-mix.cjs) sends kill / ace sounds, skin kill sounds and finishers and hit
// confirms to the Kills bus, everything else to the Game bus, at the levels in window.__aimVolumeMix. Saved in
// localStorage aim-volume-mix-v1 as { game, kills } from 0 to 1; nothing saved = 100 %, the sound as before.
(() => {
  if (window.__aimVolumeMixUi) return;
  window.__aimVolumeMixUi = true;
  const KEY = "aim-volume-mix-v1";
  const ROWS = [
    ["game", "Game volume", "Shots, bots, footsteps and abilities"],
    ["kills", "Kills volume", "Kill and ace sounds, skin kill sounds and finishers, hit sounds"],
  ];
  // The audio class reads this same object (it only loads it from localStorage when the page has not).
  const mix = (window.__aimVolumeMix ??= (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } })());
  const pct = (k) => (typeof mix[k] === "number" && mix[k] >= 0 && mix[k] <= 1 ? Math.round(mix[k] * 100) : 100);
  function set(k, value) {
    const n = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
    if (n === 100) delete mix[k]; else mix[k] = n / 100;
    try { if (Object.keys(mix).length) localStorage.setItem(KEY, JSON.stringify(mix)); else localStorage.removeItem(KEY); } catch {}
    return n;
  }
  // Same markup as the game's Master volume row, so the game's own styles apply.
  function row([k, name, hint]) {
    const box = document.createElement("div");
    box.className = "al-number-field aim-vm";
    box.dataset.mix = k;
    box.innerHTML = `<label><span>${name}</span><b></b></label><small class="al-number-hint">${hint}</small><div><input type="range" min="0" max="100" step="5"><input type="number" min="0" max="100" step="5"><small class="al-number-unit">%</small></div>`;
    const [range, number] = box.querySelectorAll("input"), label = box.querySelector("b");
    const show = (n) => { range.value = number.value = n; range.style.setProperty("--fill", `${n}%`); label.textContent = `${n} %`; };
    range.setAttribute("aria-label", name); number.setAttribute("aria-label", name);
    range.addEventListener("input", () => show(set(k, range.value)));
    number.addEventListener("change", () => show(set(k, number.value)));
    show(pct(k));
    return box;
  }
  function scan() {
    const master = document.querySelector('[data-setting="volume"]');
    if (!master || master.nextElementSibling?.classList.contains("aim-vm")) return;
    master.after(...ROWS.map(row));
  }
  let queued = false;
  const watch = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; scan(); }); };
  if (window.__aimWatchPage) window.__aimWatchPage(watch, { childList: true, subtree: true });
  else new MutationObserver(watch).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
