// Training History board. Replaces the records page's calendar, "This week", latest-run card,
// run table and task tiles with its own take on the same parts. The records component
// (ChJ6FlD4.js, RecordsOverview) computes the data with its own helpers and calls render()
// whenever it changes. Clicks go back to the component through `actions`, so the task drawer,
// delete dialog, play and paging work as before.
//
// da-v2-history (DA v2 board 6, 15 Dec 2026):
//   left:  the picked run (latest by default) over its map · recent runs, filters and search
//   right: this week · month calendar · most played tasks

const FEED_STEP = 10;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : null; };
const fmt = n => Math.round(n).toLocaleString('en-US');
const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
// hours-played-v1 (3 Dec 2026): time trained, counted by app/match-lobby.js into "al-hours-played-v1".
const hours = () => { try { const h = JSON.parse(localStorage.getItem('al-hours-played-v1')); return h && typeof h.total === 'number' ? h : null; } catch { return null; } };
const sayTime = s => s < 60 ? '<1 min' : s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(s < 360000 ? 1 : 0)} h`;
const timeParts = s => s < 3600 ? [Math.round(s / 60), 'min'] : [(s / 3600).toFixed(s < 360000 ? 1 : 0), 'h'];

const ICON = {
  play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.2v9.6L10.5 6z"/></svg>',
  crown: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 4.5l3.6 3 2.9-5 2.9 5 3.6-3-1.3 8H2.8z"/></svg>',
  trash: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 1.5h4l.6 1.5H14v1.5H2V3h3.4zM3.5 5.5h9l-.7 9H4.2z"/></svg>',
  left: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2L3.5 6l4 4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  right: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
};

// map name (the run's sub line ends with it) -> its cover picture; names from the local map list
const mapIds = new Map(); // map label -> cover picture
let mapsAsked = false;
function askMaps(redraw) {
  if (mapsAsked) return; mapsAsked = true;
  fetch('/local-api/maps').then(r => r.ok ? r.json() : null).then(j => {
    for (const m of (Array.isArray(j) ? j : j?.maps) ?? []) if (m?.label && m?.cover) mapIds.set(String(m.label).toLowerCase(), m.cover);
    redraw();
  }).catch(() => {});
}
const mapOf = sub => { const parts = String(sub ?? '').split(' · '); return parts.length > 1 ? parts[parts.length - 1] : ''; };
const artOf = sub => { const cover = mapIds.get(mapOf(sub).toLowerCase()); return cover ? `--hx-art:url('${esc(cover)}')` : ''; };

function chip(v) {
  if (!v) return '';
  if (v.kind === 'best') return `<span class="hx-chip is-best">${ICON.crown}PB</span>`;
  if (v.kind === 'first') return '<span class="hx-chip is-first">First run</span>';
  if (v.kind === 'dnf') return `<span class="hx-chip is-dnf" title="${esc(v.text)}">Unfinished</span>`;
  const arrow = /^[▲▼]/.test(v.text ?? '') ? '' : v.kind === 'up' ? '▲ ' : v.kind === 'down' ? '▼ ' : '';
  return `<span class="hx-chip is-${esc(v.kind)}" title="${esc(v.title ?? v.text)}">${arrow}${esc(v.text ?? '')}</span>`;
}

// ---------------------------------------------------------------- the picked run

function pickedCard(d) {
  const latest = d.latest, row = d.picked;
  if (!row) return '<section class="hx-hero is-empty"><span class="hx-kicker">Latest run</span><h1>Nothing played yet</h1></section>';
  const isLatest = latest?.row?.id === row.id;
  const tile = d.tiles.find(t => t.code === row.code), best = tile?.best ?? null;
  const isTime = (best?.unit ?? row.score.unit) === 'sec';
  const mine = num(row.score.value), top = num(best?.value), isBest = row.verdict?.kind === 'best';
  let gap = '', pct = null;
  if (mine !== null && top !== null && top > 0) {
    pct = Math.max(3, Math.min(100, isTime ? top / mine * 100 : mine / top * 100));
    const diff = isTime ? mine - top : top - mine;
    gap = isBest ? 'Personal best' : diff > 0 ? `▼ ${isTime ? `${diff.toFixed(2)} s` : fmt(diff)} short of record` : 'Level with your record';
  }
  const facts = (isLatest ? latest.facts : row.facts ?? row.stats) ?? []; // row.facts: history-run-facts-v1
  const cards = facts.map(f => `<div><dt>${esc(f.label)}</dt><dd class="${f.died ? 'is-died' : ''}">${esc(f.value)}<small>${esc(f.unit)}</small></dd></div>`).join('');
  const playable = isLatest ? latest.playable : !!tile?.type;
  return `<section class="hx-hero ${isBest ? 'is-best' : ''}" style="${artOf(row.sub)}" aria-label="Selected run">
    <div class="hx-hero-top">
      <div class="hx-hero-name"><span class="hx-eyebrow">${isLatest ? 'Latest run · ' : ''}${esc(row.when)}</span><h1>${esc(row.name)}</h1><p>${esc(row.sub)}</p></div>
      <div class="hx-hero-score"><span class="hx-kicker">Score</span><b>${esc(row.score.value)}${row.score.unit ? `<small>${esc(row.score.unit)}</small>` : ''}</b>
        ${gap ? `<span class="hx-gap ${isBest ? 'is-best' : ''}">${esc(gap)}</span>` : chip(row.verdict)}
        ${pct !== null ? `<span class="hx-recbar"><i style="width:${pct.toFixed(1)}%"></i><em></em></span><span class="hx-rec">${isBest ? 'New record' : 'Record'} ${esc(best.value)}${best.unit ? ` ${esc(best.unit)}` : ''}</span>` : ''}</div>
    </div>
    <div class="hx-hero-foot">
      <dl class="hx-facts">${cards}</dl>
      <button type="button" class="hx-btn" data-records="${esc(row.id)}">Records for this task</button>
      ${playable ? `<button type="button" class="hx-btn is-go" data-play="${esc(row.code)}">Play again</button>` : ''}
    </div>
  </section>`;
}

// ---------------------------------------------------------------- this week

function weekCard(d) {
  if (!d.today) return '<section class="hx-card hx-week"><h2>This week</h2><p class="hx-none">Loading…</p></section>';
  const t = parseDay(d.today), monday = new Date(t); monday.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  const days = WEEKDAYS.map((name, i) => {
    const day = new Date(monday); day.setDate(monday.getDate() + i);
    const key = dayKey(day), info = d.dayMap.get(key);
    return { name, key, runs: info?.runs ?? 0, pbs: info?.pbs ?? 0, today: key === d.today, future: key > d.today };
  });
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const range = `${MONTHS[monday.getMonth()].slice(0, 3)} ${monday.getDate()} – ${sunday.getMonth() !== monday.getMonth() ? `${MONTHS[sunday.getMonth()].slice(0, 3)} ` : ''}${sunday.getDate()}`;
  const max = Math.max(1, ...days.map(x => x.runs));
  const bars = days.map(x => `<div class="hx-wday ${x.today ? 'is-today' : ''} ${x.future ? 'is-future' : ''}" title="${esc(`${x.key}: ${plural(x.runs, 'run')}${x.pbs ? `, ${plural(x.pbs, 'personal best')}` : ''}`)}">
      <em>${x.runs || ''}</em><i class="${x.pbs ? 'is-pb' : ''}" style="height:${x.runs ? Math.max(6, x.runs / max * 100) : 0}%"></i><span>${x.name}</span></div>`).join('');
  const w = d.week ?? { runs: 0, pbs: 0, days: 0 };
  const hp = hours(), weekSec = hp ? days.reduce((a, x) => a + (hp.days?.[x.key] || 0), 0) : 0;
  const [tNum, tUnit] = timeParts(weekSec);
  const streak = d.streak > 1 ? `${d.streak}-day streak.${d.dayMap.get(d.today)?.runs ? '' : ' Play today to keep it.'}` : '';
  return `<section class="hx-card hx-week" aria-label="This week">
    <header><h2>This week</h2><span>${esc(range)}</span></header>
    <dl class="hx-wnums"><div><dd>${w.runs}</dd><dt>runs</dt></div><div><dd class="hx-gold">${w.pbs}</dd><dt>personal bests</dt></div><div><dd>${w.days}<small> / 7</small></dd><dt>days trained</dt></div>${hp ? `<div><dd>${tNum}<small> ${tUnit}</small></dd><dt>in drills</dt></div>` : ''}</dl>
    <div class="hx-wbars">${bars}</div>
    <p class="hx-legend"><span><i class="is-pb"></i>Day with a personal best</span>${streak ? `<span>${esc(streak)}</span>` : ''}</p>
  </section>`;
}

// ---------------------------------------------------------------- month calendar

function calendarCard(d, monthShift) {
  if (!d.today) return '<section class="hx-card hx-cal"></section>';
  const t = parseDay(d.today);
  const first = new Date(t.getFullYear(), t.getMonth() + monthShift, 1);
  const y = first.getFullYear(), m = first.getMonth();
  const lead = (first.getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate();
  let cells = '', monthRuns = 0, pbDays = 0;
  for (let i = 0; i < lead; i += 1) cells += '<i class="is-blank"></i>';
  for (let n = 1; n <= count; n += 1) {
    const key = `${y}-${pad(m + 1)}-${pad(n)}`, info = d.dayMap.get(key), runs = info?.runs ?? 0;
    monthRuns += runs; if (info?.pbs) pbDays += 1;
    const lvl = runs <= 0 ? 0 : runs < 4 ? 1 : runs < 8 ? 2 : runs < 16 ? 3 : 4;
    cells += `<i class="l${lvl} ${info?.pbs ? 'is-pb' : ''} ${key === d.today ? 'is-today' : ''} ${key > d.today ? 'is-future' : ''}" title="${esc(`${MONTHS[m]} ${n}: ${plural(runs, 'run')}${info?.pbs ? `, ${plural(info.pbs, 'personal best')}` : ''}`)}">${n}</i>`;
  }
  return `<section class="hx-card hx-cal" aria-label="${MONTHS[m]}">
    <header>
      <h2>${MONTHS[m]}${y !== t.getFullYear() ? ` ${y}` : ''}</h2>
      <span>${plural(monthRuns, 'run')} · ${plural(pbDays, 'day')} with a record</span>
      <button type="button" class="hx-nav" data-month="-1" aria-label="Previous month">${ICON.left}</button>
      <button type="button" class="hx-nav" data-month="1" aria-label="Next month" ${monthShift >= 0 ? 'disabled' : ''}>${ICON.right}</button>
    </header>
    <div class="hx-cal-grid">${WEEKDAYS.map(w => `<span>${w}</span>`).join('')}${cells}</div>
    <p class="hx-legend"><span>Lighter = more runs</span><span><i class="is-pb"></i>Personal best that day</span></p>
  </section>`;
}

// ---------------------------------------------------------------- most played

function mostPlayed(d) {
  const top = [...d.tiles].sort((a, b) => b.attempts - a.attempts || b.lastAt - a.lastAt).slice(0, 4);
  if (!top.length) return '';
  const rows = top.map(t => {
    const trend = t.trend?.kind === 'need' ? `${plural(t.trend.need, 'more run')} for a trend` : t.trend?.text ?? '';
    const spark = t.spark?.path ? `<svg class="hx-spark" viewBox="0 0 116 34" preserveAspectRatio="none" aria-hidden="true"><path d="${esc(t.spark.path)}"/>${t.spark.best ? `<circle cx="${t.spark.best.x}" cy="${t.spark.best.y}" r="3"/>` : ''}</svg>` : '<span class="hx-spark is-empty"></span>';
    return `<button type="button" class="hx-mp" data-task="${esc(t.code)}">
      <span class="hx-mp-name"><b>${esc(t.name)}</b><small>${esc(mapOf(t.sub) || t.sub)} · ${plural(t.attempts, 'run')}${trend ? ` · <span class="is-${esc(t.trend?.kind ?? 'flat')}">${esc(trend)}</span>` : ''}</small></span>
      ${spark}
      <span class="hx-mp-best"><small>Record</small><b>${esc(t.best?.value ?? '—')}${t.best?.unit ? `<em>${esc(t.best.unit)}</em>` : ''}</b></span>
    </button>`;
  }).join('');
  return `<section class="hx-card hx-most" aria-label="Most played"><header><h2>Most played</h2><span>${plural(d.tiles.length, 'task')}</span></header>${rows}</section>`;
}

// ---------------------------------------------------------------- recent runs

const FILTERS = [['all', 'All'], ['valorant', 'VALORANT training'], ['target', 'Target tasks'], ['pb', 'Personal bests']];
const keep = (row, filter, query) => {
  if (filter === 'pb' && row.verdict?.kind !== 'best') return false;
  if (filter === 'target' && row.type !== 'ball') return false; // the game's target tasks are type "ball"
  if (filter === 'valorant' && row.type === 'ball') return false;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const text = `${row.name} ${row.sub}`.toLowerCase();
  return words.every(w => text.includes(w));
};

function runList(d, st) {
  const list = d.rows.filter(r => keep(r, st.filter, st.query));
  const shown = list.slice(0, st.shown);
  let html = '', day = '';
  for (const row of shown) {
    if (row.day !== day) { day = row.day; html += `<div class="hx-day">${esc(row.dayLabel)}</div>`; }
    const kind = row.verdict?.kind ?? 'none';
    const stats = row.stats.map(s => `<span class="hx-stat ${s.died ? 'is-died' : ''}"><small>${esc(s.label)}</small><b>${esc(s.value)}<em>${esc(s.unit)}</em></b></span>`).join('');
    const form = (row.form ?? []).map(b => `<i class="${b.self ? 'is-self' : ''} ${b.best ? 'is-best' : ''} ${b.empty ? 'is-empty' : ''}" style="height:${b.empty ? 6 : b.height}%"></i>`).join('');
    html += `<div class="hx-row is-${esc(kind)} ${row.id === d.picked?.id ? 'is-on' : ''}" title="Double-click for every record of this task" role="option" aria-selected="${row.id === d.picked?.id}" data-pick="${esc(row.id)}" tabindex="0">
      <time>${esc(row.time)}</time>
      <span class="hx-map" style="${artOf(row.sub)}"><b>${esc(mapOf(row.sub) || 'Range')}</b></span>
      <span class="hx-rname"><b>${esc(row.name)}</b><small>${esc(row.sub)}</small></span>
      <span class="hx-stats">${stats}</span>
      <span class="hx-form" title="${esc(row.formTitle)}">${form}</span>
      <span class="hx-rscore"><b>${esc(row.score.value)}<em>${esc(row.score.unit)}</em></b>${row.note ? `<small>${esc(row.note)}</small>` : ''}</span>
      <span class="hx-rchip">${chip(row.verdict)}</span>
      <button type="button" class="hx-del" data-del="${esc(row.id)}" title="Delete this record" aria-label="Delete this record">${ICON.trash}</button>
    </div>`;
  }
  const more = st.shown < list.length || d.hasMore;
  const empty = d.loading ? 'Loading…' : d.rows.length ? `No run matches.${d.hasMore ? ' Older runs are not loaded yet.' : ''}` : 'No runs yet. Finish a run and it shows up here.';
  return `<section class="hx-runs" aria-label="Recent runs">
    <header>
      <h2>Recent runs</h2>
      <div class="hx-filters" role="radiogroup" aria-label="Show">${FILTERS.map(([id, label]) => `<button type="button" role="radio" aria-checked="${st.filter === id}" class="${st.filter === id ? 'is-on' : ''}" data-filter="${id}">${label}</button>`).join('')}</div>
      <input type="search" class="hx-search" placeholder="Search task or map" aria-label="Search task or map" value="${esc(st.query)}" spellcheck="false">
    </header>
    <div class="hx-list" role="listbox" aria-label="Runs">${html || `<p class="hx-none">${empty}</p>`}</div>
    ${more ? `<button type="button" class="hx-more" data-more ${d.loading ? 'disabled' : ''}>${d.loading ? 'Loading…' : `Show ${FEED_STEP} more`}</button>` : ''}
  </section>`;
}

// ---------------------------------------------------------------- render + events

const states = new WeakMap();

function bind(el, st) {
  el.addEventListener('click', event => {
    const a = st.data?.actions; if (!a) return;
    const t = event.target;
    const nav = t.closest('[data-month]');
    if (nav) { st.month = Math.min(0, st.month + Number(nav.dataset.month)); draw(el, st); return; }
    const del = t.closest('[data-del]');
    if (del) { event.stopPropagation(); a.deleteRun?.(del.dataset.del); return; }
    const play = t.closest('[data-play]');
    if (play) { a.play?.(play.dataset.play); return; }
    const filter = t.closest('[data-filter]');
    if (filter) { st.filter = filter.dataset.filter; st.shown = FEED_STEP; draw(el, st); return; }
    if (t.closest('[data-more]')) {
      st.shown += FEED_STEP;
      if (st.shown > st.data.rows.length && st.data.hasMore) a.loadMore?.();
      draw(el, st); return;
    }
    const rec = t.closest('[data-records]');
    if (rec) { st.activeId = rec.dataset.records; a.openRun?.(rec.dataset.records); return; }
    const task = t.closest('[data-task]');
    if (task) { a.openTask?.(task.dataset.task); return; }
    const pick = t.closest('[data-pick]');
    if (!pick) return;
    // double-click a run: its task's records at once. Timed by hand: the first click redraws the row, so no dblclick event comes.
    const id = pick.dataset.pick, now = Date.now(), twice = st.lastPick === id && now - st.lastPickAt < 450;
    st.lastPick = twice ? null : id; st.lastPickAt = now;
    if (twice) { st.picked = id; st.activeId = id; a.openRun?.(id); return; }
    st.picked = id; draw(el, st);
  });
  el.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.target.closest?.('button, input')) return;
    const pick = event.target.closest?.('[data-pick]');
    if (pick) { st.picked = pick.dataset.pick; draw(el, st); el.querySelector(`[data-pick="${CSS.escape(st.picked)}"]`)?.focus(); }
  });
  el.addEventListener('input', event => {
    if (!event.target.classList?.contains('hx-search')) return;
    st.query = event.target.value; st.shown = FEED_STEP;
    const caret = event.target.selectionStart;
    draw(el, st);
    const field = el.querySelector('.hx-search'); field.focus(); field.setSelectionRange(caret, caret);
  });
}

function draw(el, st) {
  const d = { ...st.data };
  d.picked = d.rows.find(r => r.id === st.picked) || d.rows.find(r => r.id === d.latest?.row?.id) || d.rows[0] || null;
  el.innerHTML = `<div class="hx ${st.drawn ? '' : 'is-entering'}">
    ${pickedCard(d)}${weekCard(d)}
    ${runList(d, st)}
    <aside class="hx-side">${calendarCard(d, st.month)}${mostPlayed(d)}</aside>
  </div>`;
  st.drawn = true;
}

function render(el, input) {
  if (!el) return;
  let st = states.get(el);
  if (!st) { st = { shown: FEED_STEP, drawn: false, activeId: '', month: 0, picked: '', filter: 'all', query: '' }; states.set(el, st); bind(el, st); ensureStyle(); }
  const days = input.days ?? [];
  st.data = {
    ...input, days, tiles: input.tiles ?? [],
    // each run knows its day, for the day headers and the picked run's "Today 18:16"
    rows: days.flatMap(day => day.rows.map(r => ({ ...r, day: day.main + day.sub, dayLabel: `${day.main}${day.sub ? ` · ${day.sub}` : ''}`, when: `${day.main} ${r.time}` }))),
    dayMap: new Map((input.overviewDays ?? []).map(x => [x.day, x])),
  };
  if (!input.drawerOpen) st.activeId = '';
  const focused = el.contains(document.activeElement) && document.activeElement.classList.contains('hx-search');
  draw(el, st);
  if (focused) el.querySelector('.hx-search')?.focus();
  askMaps(() => st.data && draw(el, st));
}

let styled = false;
function ensureStyle() {
  if (styled || document.getElementById('hx-style')) { styled = true; return; }
  const link = document.createElement('link');
  link.id = 'hx-style'; link.rel = 'stylesheet'; link.href = new URL('./history-board.css', import.meta.url).href;
  document.head.appendChild(link); styled = true;
}

globalThis.__aimHistoryBoard = { render };
export { render };
