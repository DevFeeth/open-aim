// import-skin-info-v1 (13 Dec 2026): rarity (content tier) and collection (theme) of the Collection's skins, from
//   https://valorant-api.com (public VALORANT data). The game blocks the Internet, so this runs by hand and writes
//   app/site/aim-ui/collection/info.json + the five rarity icons in app/site/aim-ui/collection/tiers/.
//   Run again after adding skins to app/collection.js:   node tools/import-skin-info.cjs
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'app/site/aim-ui/collection');
const API = 'https://valorant-api.com/v1';

// our name -> the game's name, where they differ ("Standard <gun>" = the base skins; no rarity)
const NAMES = {
  'VCT 2025 Vandal': 'Champions 2025 Vandal',
  'Prime Karambit': 'Prime//2.0 Karambit',
  'Tactical Knife': 'Melee',
};
const NOT_IN_VALORANT = new Set(['Half Life Crowbar']);
const GUN = { ghost: 'Ghost', sheriff: 'Sheriff', vandal: 'Vandal', phantom: 'Phantom', guardian: 'Guardian', operator: 'Operator', melee: '' };

function collectionWeapons() {
  const src = fs.readFileSync(path.join(ROOT, 'app/collection.js'), 'utf8');
  return new Function(src.slice(src.indexOf('const IMG ='), src.indexOf('const equipped =')) + ';return WEAPONS')();
}
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

// the game's names our skin can have: as written, with the gun added, the base skin's "Standard <gun>"
function candidates(weapon, skin) {
  const name = NAMES[skin.name] ?? skin.name, gun = GUN[weapon];
  const out = [name, name + ' ' + gun];
  if (gun && norm(name) === norm(gun)) out.push('Standard ' + gun);
  return out.map(norm);
}

async function get(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r;
}

async function main() {
  const [skins, tiers, themes] = await Promise.all(['weapons/skins', 'contenttiers', 'themes']
    .map(p => get(`${API}/${p}`).then(r => r.json()).then(j => j.data)));
  const theme = Object.fromEntries(themes.map(t => [t.uuid, t.displayName]));
  const tierKey = Object.fromEntries(tiers.map(t => [t.uuid, t.devName.toLowerCase()]));
  const byName = new Map(skins.map(s => [norm(s.displayName), s]));

  fs.mkdirSync(path.join(OUT, 'tiers'), { recursive: true });
  const info = { source: 'https://valorant-api.com', fetched: new Date().toISOString().slice(0, 10), tiers: {}, skins: {} };
  for (const t of [...tiers].sort((a, b) => a.rank - b.rank)) {
    const key = t.devName.toLowerCase(), file = `tiers/${key}.png`;
    fs.writeFileSync(path.join(OUT, file), Buffer.from(await (await get(t.displayIcon)).arrayBuffer()));
    info.tiers[key] = { name: t.devName, rank: t.rank, color: '#' + t.highlightColor.slice(0, 6), icon: `/aim-ui/collection/${file}` };
  }

  const missing = [];
  for (const w of collectionWeapons()) for (const s of w.skins) {
    if (NOT_IN_VALORANT.has(s.name)) continue;
    const hit = candidates(w.id, s).map(n => byName.get(n)).find(Boolean);
    if (!hit) { missing.push(`${w.id}/${s.id} (${s.name})`); continue; }
    info.skins[`${w.id}/${s.id}`] = { name: hit.displayName, tier: tierKey[hit.contentTierUuid] ?? null, collection: theme[hit.themeUuid] ?? null };
  }
  fs.writeFileSync(path.join(OUT, 'info.json'), JSON.stringify(info, null, 1) + '\n');
  console.log(`${Object.keys(info.skins).length} skins, ${Object.keys(info.tiers).length} rarities -> ${path.relative(ROOT, OUT)}`);
  if (missing.length) { console.error('Not found on valorant-api.com (add them to NAMES or NOT_IN_VALORANT):\n ' + missing.join('\n ')); process.exitCode = 1; }
}
module.exports = { collectionWeapons, NOT_IN_VALORANT };
if (require.main === module) main().catch(e => { console.error(e.message); process.exitCode = 1; });
