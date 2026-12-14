// DA v2 shared pieces, injected on every page before the other UI scripts (main.js, UI_SCRIPTS).
// - window.esToast(text, kind): short news after an action, bottom centre above the lobby bar, one at a time
//   (the newest replaces the old one), 4 s. kind: "ok" | "info" | "warn" | "err".
// - Tooltips: every title="" in the page shows as one light bubble instead of the native one,
//   500 ms after the pointer stops on it, at once on keyboard focus.
(() => {
  if (window.esToast) return;
  const style = document.createElement("style");
  style.id = "es-ui-kit";
  style.textContent = `
.es-toast { position: fixed; left: 50%; bottom: 140px; z-index: 2147483600; transform: translateX(-50%); display: flex; align-items: center; gap: 12px;
  width: max-content; min-width: 320px; max-width: min(640px, calc(100vw - 40px)); min-height: 56px; padding: 8px 14px 8px 0; box-sizing: border-box;
  background: #1a1f28; border-left: 5px solid var(--c); box-shadow: 0 20px 50px rgba(0, 0, 0, .6); color: #f4f5f7;
  font: 600 16px/1.3 "Bahnschrift", "Segoe UI", sans-serif; animation: es-toast-in .14s ease-out; }
.es-toast > b { flex: none; width: 44px; text-align: center; font-size: 19px; color: var(--c); }
.es-toast > span { flex: 1; }
.es-toast > button { flex: none; border: 0; background: transparent; color: #9aa1ae; font-size: 15px; cursor: pointer; padding: 4px 6px; }
.es-toast > button:hover { color: #fff; }
@keyframes es-toast-in { from { opacity: 0; transform: translate(-50%, 8px); } }
.es-tip { position: fixed; z-index: 2147483647; max-width: 300px; width: max-content; padding: 9px 13px; pointer-events: none;
  background: #f4f5f7; color: #0b0d11; font: 500 15px/1.35 "Bahnschrift", "Segoe UI", sans-serif; text-align: left;
  box-shadow: 0 10px 30px rgba(0, 0, 0, .5); white-space: pre-line; }
.es-tip > i { position: absolute; left: var(--x, 50%); margin-left: -6px; border: 6px solid transparent; }
.es-tip.is-above > i { top: 100%; border-top-color: #f4f5f7; }
.es-tip.is-below > i { bottom: 100%; border-bottom-color: #f4f5f7; }
html[data-es-ui="performance"] .es-toast { animation: none; }`;
  (document.head || document.documentElement).append(style);

  // ---------- toasts ----------
  const KINDS = { ok: ["✓", "#4ade80"], info: ["i", "#9aa1ae"], warn: ["!", "#ffb84d"], err: ["✕", "#ff6b77"] };
  let toast = null, toastTimer = 0;
  const closeToast = () => { clearTimeout(toastTimer); toast?.remove(); toast = null; };
  window.esToast = (text, kind = "info") => {
    const [icon, color] = KINDS[kind] || KINDS.info;
    closeToast();
    toast = document.createElement("div");
    toast.className = "es-toast";
    toast.setAttribute("role", kind === "err" || kind === "warn" ? "alert" : "status");
    toast.style.setProperty("--c", color);
    const mark = document.createElement("b"), words = document.createElement("span"), x = document.createElement("button");
    mark.textContent = icon; mark.setAttribute("aria-hidden", "true");
    words.textContent = text;
    x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "Dismiss"); x.onclick = closeToast;
    toast.append(mark, words, x);
    document.body.append(toast);
    toastTimer = setTimeout(closeToast, 4000);
  };

  // ---------- tooltips ----------
  let tip = null, tipFor = null, showTimer = 0;
  const hideTip = () => { clearTimeout(showTimer); tip?.remove(); tip = null; tipFor = null; };
  // The text moves from title to data-es-tip so the native tooltip stays away; screen readers keep it.
  const textOf = (el) => {
    const title = el.getAttribute("title");
    if (title) {
      el.dataset.esTip = title;
      el.removeAttribute("title");
      if (!el.hasAttribute("aria-label") && !el.textContent.trim()) el.setAttribute("aria-label", title);
      else if (!el.hasAttribute("aria-description")) el.setAttribute("aria-description", title);
    }
    return el.dataset.esTip || "";
  };
  const showTip = (el) => {
    const text = textOf(el);
    if (!text || !el.isConnected) return;
    tip?.remove();
    tip = document.createElement("div");
    tip.className = "es-tip";
    tip.setAttribute("role", "tooltip");
    tip.textContent = text;
    tip.append(document.createElement("i"));
    document.body.append(tip);
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    const above = r.top - h - 10 >= 4;
    const left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2));
    tip.classList.add(above ? "is-above" : "is-below");
    tip.style.left = left + "px";
    tip.style.top = (above ? r.top - h - 10 : r.bottom + 10) + "px";
    tip.style.setProperty("--x", Math.max(10, Math.min(w - 10, r.left + r.width / 2 - left)) + "px");
  };
  const target = (node) => node?.closest?.("[title], [data-es-tip]") || null;
  document.addEventListener("pointerover", (event) => {
    const el = target(event.target);
    if (el === tipFor) return;
    hideTip();
    if (!el || !textOf(el)) return;
    tipFor = el;
    showTimer = setTimeout(() => showTip(el), 500);
  }, true);
  document.addEventListener("pointerout", (event) => {
    if (tipFor && !tipFor.contains(event.relatedTarget)) hideTip();
  }, true);
  document.addEventListener("focusin", (event) => {
    const el = target(event.target);
    if (!el || !el.matches(":focus-visible")) return;
    hideTip(); tipFor = el; showTip(el);
  }, true);
  document.addEventListener("focusout", hideTip, true);
  document.addEventListener("pointerdown", hideTip, true);
  document.addEventListener("wheel", hideTip, { capture: true, passive: true });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") hideTip(); }, true);
})();
