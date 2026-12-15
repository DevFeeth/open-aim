// pause-menu-v1 (15 Dec 2026): DA v2 board 9. Esc opens the full pause menu (the game first shows a short "Paused"
// card whose "Open menu" row leads to it: we take that row at once), and the menu gets the board's header:
// "Paused" chip with the drill's map and type, the run so far (the HUD's chips) and the record. Layout is in
// theme-esports.css ("da-v2 board 9").
(() => {
  if (window.__aimPauseMenu) return;
  window.__aimPauseMenu = true;

  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const TAGS = { "Settings": "settings", "Crosshair settings": "crosshair" };

  function sync() {
    // the short card: open the full menu instead (its "Open menu" row carries the TAB key cap; Restart's key cap has the same class)
    for (const k of document.querySelectorAll(".al-pause-lite .al-pause-act-key")) if (k.textContent.trim() === "TAB") k.closest("button")?.click();

    const menu = document.querySelector(".al-pause-overlay");
    if (!menu) return;
    const id = menu.querySelector(".al-pause-id"), acts = menu.querySelector(".al-pause-acts");
    if (!id || !acts) return;

    // name the rows the game leaves unnamed, so the CSS can place them
    for (const b of acts.children) {
      if (b.dataset.es) continue;
      const t = b.textContent.trim();
      if (TAGS[t]) b.dataset.es = TAGS[t];
      else if (b.matches(".al-pause-act.is-second") && b.querySelector("kbd")) b.dataset.es = "restart";
    }

    const d = window.__aimLobby?.current?.();
    const art = d?.art ? `url("${d.art}")` : "none";
    if (menu.style.getPropertyValue("--pm-art") !== art) menu.style.setProperty("--pm-art", art);

    // appended after the game's own children (Vue keeps its nodes in place); CSS order puts them where the board has them
    let top = id.querySelector(":scope > .es-pm-top");
    if (!top) {
      top = el("div", "es-pm-top");
      top.append(el("span", "es-pm-chip", "Paused"), el("span", "es-pm-drill"));
      id.append(top, el("div", "es-pm-run"));
    }
    const say = d ? [d.map, d.type].filter(Boolean).join(" · ") : "";
    const drill = top.querySelector(".es-pm-drill");
    if (drill.textContent !== say) drill.textContent = say;

    // the run so far: the HUD's chips (Score, Time, Hit rate...), then the drill's record
    const parts = [...document.querySelectorAll(".al-hud-top .al-hud-chip")].map((c) => [c.querySelector("b")?.textContent || "", c.querySelector("span")?.textContent || ""]);
    if (d?.best) parts.push([d.best, "Record"]);
    const key = JSON.stringify(parts), run = id.querySelector(":scope > .es-pm-run");
    if (run.dataset.key === key) return;
    run.dataset.key = key;
    run.replaceChildren(...parts.map(([v, label]) => {
      const s = el("span", label === "Record" ? "is-record" : "");
      label === "Record" ? s.append(`${label} `, el("b", "", v)) : s.append(el("b", "", v), ` ${label.toLowerCase()}`);
      return s;
    }));
  }
  // run before the browser paints the menu, so the short card never shows and nothing moves into place
  // es-pm-on hides the in-round shot graph over the menu and the Settings window
  new MutationObserver(() => {
    const on = !!document.querySelector(".al-pause-lite, .al-pause-overlay, .hall-dialog.is-settings");
    if (document.body.classList.contains("es-pm-on") !== on) document.body.classList.toggle("es-pm-on", on);
    if (on) sync();
  }).observe(document.body, { childList: true, subtree: true });
  setInterval(sync, 500); // the run line and record, while the menu stays open
})();
