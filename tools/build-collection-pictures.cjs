// collection-framed-pictures-v1 (13 Dec 2026): one picture per Collection skin, all framed the same way and as sharp as
//   we have. For each skin, the source with the most pixels across the gun wins: our render (/aim-ui/collection/
//   <gun>--<skin>.webp|png) or the official one (info.json, tools/import-skin-info.cjs). It is cropped to the gun with
//   the same margin on every side, never resized (no blur), and saved as
//   app/site/aim-ui/collection/framed/<gun>--<skin>.webp + framed.json (path and width, read by app/collection.js).
//   Runs in Electron (Chromium decodes and encodes WebP; no image library needed):
//   cd app && npx electron ../tools/build-collection-pictures.cjs
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'app/site/aim-ui/collection');
const MARGIN = 0.04; // of the gun's width, on every side

function collection() {
  const src = fs.readFileSync(path.join(ROOT, 'app/collection.js'), 'utf8');
  return new Function(src.slice(src.indexOf('const IMG ='), src.indexOf('const equipped =')) + ';return { IMG, WEAPONS }')();
}
const local = url => path.join(DIR, url.replace(/^\/aim-ui\/collection\//, ''));
const dataUrl = file => `data:image/${file.endsWith('.png') ? 'png' : 'webp'};base64,` + fs.readFileSync(file).toString('base64');

// in the page: gun box of each source, the widest one cropped with its margin, as WebP
const FRAME = `async (sources, margin) => {
  const box = async url => {
    const image = await createImageBitmap(await (await fetch(url)).blob());
    const c = new OffscreenCanvas(image.width, image.height), g = c.getContext('2d'); g.drawImage(image, 0, 0);
    const d = g.getImageData(0, 0, image.width, image.height).data;
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++)
      if (d[(y * image.width + x) * 4 + 3] > 16) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { image, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
  const boxes = []; for (const s of sources) boxes.push(await box(s));
  const best = boxes.reduce((a, b) => b.w > a.w ? b : a), pad = Math.round(best.w * margin);
  const out = new OffscreenCanvas(best.w + 2 * pad, best.h + 2 * pad);
  out.getContext('2d').drawImage(best.image, best.x0, best.y0, best.w, best.h, pad, pad, best.w, best.h);
  const bytes = new Uint8Array(await (await out.convertToBlob({ type: 'image/webp', quality: 0.92 })).arrayBuffer());
  let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { from: boxes.indexOf(best), width: out.width, height: out.height, webp: btoa(bin) };
}`;

async function main() {
  const { app, BrowserWindow } = require('electron');
  await app.whenReady();
  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  await win.loadURL('about:blank');
  const { IMG, WEAPONS } = collection();
  const info = JSON.parse(fs.readFileSync(path.join(DIR, 'info.json'), 'utf8'));
  fs.mkdirSync(path.join(DIR, 'framed'), { recursive: true });
  const manifest = {}, official = [];
  for (const w of WEAPONS) for (const s of w.skins) {
    const key = `${w.id}/${s.id}`, ours = local(IMG(w.id, s.id)), theirs = info.skins[key]?.image && local(info.skins[key].image);
    const sources = [ours, theirs].filter(f => f && fs.existsSync(f));
    if (!sources.length) throw new Error(`${key}: no picture`);
    const r = await win.webContents.executeJavaScript(`(${FRAME})(${JSON.stringify(sources.map(dataUrl))}, ${MARGIN})`);
    const name = `framed/${w.id}--${s.id}.webp`;
    fs.writeFileSync(path.join(DIR, name), Buffer.from(r.webp, 'base64'));
    manifest[key] = { src: `/aim-ui/collection/${name}`, width: r.width, height: r.height };
    if (sources[r.from] === theirs) official.push(key);
  }
  fs.writeFileSync(path.join(DIR, 'framed.json'), JSON.stringify(manifest, null, 1) + '\n');
  const widths = Object.values(manifest).map(m => m.width).sort((a, b) => a - b);
  console.log(`${widths.length} pictures, ${official.length} from the official set; width ${widths[0]}..${widths.at(-1)} px, median ${widths[widths.length >> 1]}`);
  app.exit(0);
}
main().catch(e => { console.error(e); require('electron').app.exit(1); });
