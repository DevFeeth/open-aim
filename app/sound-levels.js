// sound-levels-v1 (13 Dec 2026): every skin sound as loud as the base one of its kind (tools/measure-sound-levels.cjs
// writes the gains in /aim-audio/levels.json). Applied once, when the sound is decoded, so every code path that plays it
// (local-customization.js, the skin modules, the Collection) gets the same level and the files stay as they are.
// The decoder only sees bytes: each /media/ download is remembered by a fingerprint of its bytes (size + samples),
// which also matches the copies some code makes with .slice(0) before decoding.
(() => {
  if (window.__aimSoundLevels) return;
  const table = fetch("/aim-audio/levels.json").then((r) => (r.ok ? r.json() : null)).then((j) => j?.gain || {}, () => ({}));
  const sources = new Map(); // fingerprint -> path
  const fingerprint = (buffer) => {
    const bytes = new Uint8Array(buffer), n = bytes.length;
    let h = n;
    for (let i = 0; i < 64 && n; i++) h = (Math.imul(h, 31) + bytes[Math.floor((i * (n - 1)) / 63)]) | 0;
    return n + ":" + h;
  };
  window.__aimSoundLevels = { table, fingerprint, sources };

  const read = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function () {
    const buffer = await read.call(this);
    try {
      const p = new URL(this.url).pathname;
      if (p.startsWith("/media/")) sources.set(fingerprint(buffer), p);
    } catch {}
    return buffer;
  };

  const decode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (data, onSuccess, onError) {
    const p = data instanceof ArrayBuffer ? sources.get(fingerprint(data)) : null; // before decoding detaches the bytes
    const done = Promise.all([decode.call(this, data), p ? table : null]).then(([buffer, gains]) => {
      const g = p && gains?.[p];
      if (typeof g === "number" && g > 0 && g !== 1) {
        for (let c = 0; c < buffer.numberOfChannels; c++) {
          const d = buffer.getChannelData(c);
          for (let i = 0; i < d.length; i++) d[i] *= g;
        }
      }
      return buffer;
    });
    if (onSuccess || onError) done.then(onSuccess, onError);
    return done;
  };
})();
