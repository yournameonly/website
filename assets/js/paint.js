// Erzeugt die Bildflächen: Farbe und Relief (Höhenkarte) für jedes Werk.
// Ohne Foto wird ein Platzhalter mit Pinselstrichen gemalt.
// Mit Foto wird das Foto benutzt; das Relief kommt aus einem Streiflicht-Foto oder wird geschätzt.

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));

function rand(seed) {
  let a = seed * 9973 + 1;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function size(work, long) {
  const ar = work.w / work.h;
  return ar >= 1 ? [long, Math.round(long / ar)] : [Math.round(long * ar), long];
}

// Ein Pinselstrich aus vielen Borsten. Auf der Höhenkarte bauen sich die Ränder auf, wie bei echter Acrylfarbe.
function stroke(S, o) {
  const { x, hx, u } = S;
  const r = rand(Math.floor(S.r() * 1e9));
  const { x0, y0, a, len, wid, col, curve = 0, load = 1 } = o;
  const n = Math.min(26, Math.max(7, Math.round(wid / (u * 0.007))));
  const steps = Math.max(10, Math.round(len / (u * 0.012)));
  const cos = Math.cos(a), sin = Math.sin(a), px = -sin, py = cos;
  const [cr, cg, cb] = hex(col);
  x.lineCap = 'round';
  if (hx) hx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    const off = t * wid + (r() - 0.5) * wid / n;
    const lw = wid / n * (1.3 + r() * 0.9);
    const v = (r() - 0.5) * 26;
    const s0 = r() * 0.06 * len, s1 = len * (0.84 + r() * 0.16);
    x.beginPath();
    if (hx) hx.beginPath();
    for (let k = 0; k <= steps; k++) {
      const s = s0 + (s1 - s0) * k / steps;
      const bend = Math.sin(s / len * Math.PI) * curve * len;
      const X = x0 + cos * s + px * (off + bend), Y = y0 + sin * s + py * (off + bend);
      if (k) { x.lineTo(X, Y); if (hx) hx.lineTo(X, Y); } else { x.moveTo(X, Y); if (hx) hx.moveTo(X, Y); }
    }
    x.strokeStyle = `rgba(${clamp(cr + v)},${clamp(cg + v)},${clamp(cb + v)},${0.5 + 0.5 * Math.min(1, load * (0.4 + r()))})`;
    x.lineWidth = lw;
    x.stroke();
    if (hx) {
      const edge = Math.abs(t) > 0.38 ? 2.2 : 1;
      hx.strokeStyle = `rgba(255,255,255,${(0.025 + r() * 0.06) * edge * load})`;
      hx.lineWidth = lw * 0.75;
      hx.stroke();
    }
  }
}

function weave(hx, W, H, u) {
  const step = Math.max(2, Math.round(u / 260));
  hx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 0; y < H; y += step * 2) hx.fillRect(0, y, W, step);
  for (let x = 0; x < W; x += step * 2) hx.fillRect(x, 0, step, H);
}

function canvasArt(S, w) {
  const { r, u, W, H } = S, P = w.palette;
  const pick = (...i) => P[i[Math.floor(r() * i.length)]];
  // Grundierung: breite, flache Striche über die ganze Fläche
  for (let i = 0, n = Math.ceil((S.hn + 0.1) / 0.07); i < n; i++) {
    stroke(S, { x0: -u * 0.05, y0: (i * 0.07 - 0.05) * u, a: (r() - 0.5) * 0.08, len: W + u * 0.1, wid: u * 0.11, col: P[0], load: 0.5 });
  }
  if (w.style === 'felder') {
    const bands = 3 + Math.floor(r() * 2);
    let y = 0;
    for (let b = 0; b < bands; b++) {
      const bh = S.hn / bands * (0.7 + r() * 0.6), col = P[1 + (b % 3)];
      for (let j = 0, n = Math.ceil(bh / 0.045); j < n; j++) {
        stroke(S, { x0: -u * 0.03 + r() * u * 0.06, y0: (y + j * 0.045) * u, a: (r() - 0.5) * 0.06, len: W * (0.9 + r() * 0.2), wid: u * 0.07, col, load: 0.8, curve: (r() - 0.5) * 0.02 });
      }
      y += bh;
    }
    for (let i = 0; i < 9; i++) {
      stroke(S, { x0: r() * W * 0.8, y0: r() * H, a: (r() - 0.5) * 1.2, len: u * (0.2 + r() * 0.35), wid: u * (0.04 + r() * 0.05), col: pick(3, 4), load: 1.4, curve: (r() - 0.5) * 0.25 });
    }
  } else if (w.style === 'gesten') {
    for (let i = 0; i < 26; i++) {
      stroke(S, { x0: r() * W - u * 0.2, y0: r() * H, a: -0.9 + r() * 1.4, len: u * (0.4 + r() * 0.8), wid: u * (0.06 + r() * 0.08), col: pick(1, 2, 0), load: 1, curve: (r() - 0.5) * 0.35 });
    }
    for (let i = 0; i < 7; i++) {
      stroke(S, { x0: r() * W * 0.7, y0: r() * H, a: -0.6 + r() * 1.2, len: u * (0.5 + r() * 0.6), wid: u * (0.05 + r() * 0.05), col: pick(3, 4), load: 1.5, curve: (r() - 0.5) * 0.4 });
    }
  } else {
    for (let i = 0; i < 14; i++) {
      stroke(S, { x0: r() * W - u * 0.1, y0: r() * H, a: (r() - 0.5) * 0.5, len: u * (0.5 + r() * 0.6), wid: u * 0.1, col: pick(0, 2), load: 0.8 });
    }
    const cx = W * (0.4 + r() * 0.2), cy = H * (0.42 + r() * 0.16), R = u * (0.24 + r() * 0.06);
    for (let ring = 0; ring < 5; ring++) {
      const rr = R * (1 - ring * 0.18), segs = 10 + ring * 2;
      for (let k = 0; k < segs; k++) {
        const ang = k / segs * Math.PI * 2 + r() * 0.3;
        stroke(S, { x0: cx + Math.cos(ang) * rr, y0: cy + Math.sin(ang) * rr, a: ang + Math.PI / 2, len: rr * 0.75, wid: u * 0.06, col: ring < 2 ? P[1] : P[3], load: 1.2, curve: -0.12 });
      }
    }
    for (let i = 0; i < 6; i++) {
      stroke(S, { x0: r() * W, y0: r() * H, a: r() * 3, len: u * (0.12 + r() * 0.2), wid: u * 0.035, col: P[4], load: 1.6, curve: 0.2 });
    }
  }
  // Pastose Tupfer: kurze, dicke Striche mit viel Farbe
  for (let i = 0; i < 10; i++) {
    stroke(S, { x0: r() * W, y0: r() * H, a: r() * 3, len: u * (0.05 + r() * 0.08), wid: u * (0.03 + r() * 0.03), col: pick(1, 3, 4), load: 2.4 });
  }
}

function sign(S, w) {
  const { x, hx, r, u, W, H } = S, P = w.palette;
  for (let i = 0, n = Math.ceil((S.hn + 0.1) / 0.06); i < n; i++) {
    stroke(S, { x0: -u * 0.05, y0: (i * 0.06 - 0.05) * u, a: (r() - 0.5) * 0.03, len: W + u * 0.1, wid: u * 0.09, col: P[0], load: 0.6 });
  }
  // gemalter Rand
  const m = u * 0.09, bw = u * 0.018;
  [[m, m, 0, W - 2 * m], [m, H - m, 0, W - 2 * m], [m, m, Math.PI / 2, H - 2 * m], [W - m, m, Math.PI / 2, H - 2 * m]]
    .forEach(([x0, y0, a, len]) => stroke(S, { x0, y0, a, len, wid: bw, col: P[2], load: 1.2 }));
  const lines = w.text.split('\n');
  let s = H * (lines.length > 1 ? 0.3 : 0.55);
  const font = () => w.font.replace('{s}', s.toFixed(1));
  x.font = font();
  const widest = () => Math.max(...lines.map(l => x.measureText(l).width));
  while (widest() > W * 0.72 && s > 8) { s *= 0.94; x.font = font(); }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const lh = s * 1.08, y0 = H / 2 - (lines.length - 1) * lh / 2 + s * 0.04;
  x.fillStyle = P[1];
  lines.forEach((l, i) => x.fillText(l, W / 2, y0 + i * lh));
  if (hx) {
    hx.font = font(); hx.textAlign = 'center'; hx.textBaseline = 'middle';
    hx.filter = `blur(${Math.max(1, u / 500)}px)`;
    hx.fillStyle = 'rgba(255,255,255,0.32)';
    lines.forEach((l, i) => hx.fillText(l, W / 2, y0 + i * lh));
    hx.filter = 'none';
    hx.strokeStyle = 'rgba(255,255,255,0.18)'; hx.lineWidth = Math.max(1, u / 400);
    lines.forEach((l, i) => hx.strokeText(l, W / 2, y0 + i * lh));
  }
}

// Platzhalter malen. long = Pixel auf der langen Seite.
export function paint(work, long, withHeight = true) {
  const [W, H] = size(work, long);
  const c = mk(W, H), x = c.getContext('2d');
  const hc = withHeight ? mk(W, H) : null, hx = hc && hc.getContext('2d', { willReadFrequently: true });
  const u = Math.min(W, H) * (work.kind === 'schild' ? 1.6 : 1);
  x.fillStyle = work.palette[0]; x.fillRect(0, 0, W, H);
  if (hx) { hx.fillStyle = '#383838'; hx.fillRect(0, 0, W, H); weave(hx, W, H, u); hx.globalCompositeOperation = 'lighter'; }
  const k = work.kind === 'schild' ? 1.6 : 1, ar = work.w / work.h;
  const S = { x, hx, r: rand(work.seed), u, W, H, wn: Math.max(ar, 1) / k, hn: Math.max(1 / ar, 1) / k };
  work.kind === 'schild' ? sign(S, work) : canvasArt(S, work);
  if (hx) hx.globalCompositeOperation = 'source-over';
  return { color: c, height: hc };
}

// Echtes Foto: Farbe aus dem Foto, Relief aus Streiflicht-Foto oder aus feinen Helligkeitsunterschieden geschätzt.
export async function fromPhoto(work, long) {
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const img = await load(work.img);
  const [W, H] = size(work, long);
  const c = mk(W, H); c.getContext('2d').drawImage(img, 0, 0, W, H);
  const src = work.relief ? await load(work.relief) : img;
  const hc = mk(W, H), hx = hc.getContext('2d', { willReadFrequently: true });
  hx.filter = 'grayscale(1)'; hx.drawImage(src, 0, 0, W, H); hx.filter = 'none';
  const blur = mk(W, H), bx = blur.getContext('2d', { willReadFrequently: true });
  bx.filter = `blur(${Math.round(Math.min(W, H) / 60)}px)`; bx.drawImage(hc, 0, 0); bx.filter = 'none';
  const a = hx.getImageData(0, 0, W, H), b = bx.getImageData(0, 0, W, H).data, d = a.data;
  const gain = work.relief ? 1.6 : 0.8;
  for (let i = 0; i < d.length; i += 4) { const v = clamp(128 + (d[i] - b[i]) * gain); d[i] = d[i + 1] = d[i + 2] = v; }
  hx.putImageData(a, 0, 0);
  return { color: c, height: hc };
}

// Normal-Map aus der Höhenkarte, damit das Licht an den Farbkanten hängen bleibt.
export function normalMap(hc, strength = 5) {
  const W = hc.width, H = hc.height;
  const src = hc.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const out = mk(W, H), ox = out.getContext('2d'), img = ox.createImageData(W, H), d = img.data;
  const k = strength / 255;
  for (let y = 0; y < H; y++) {
    const ym = (y ? y - 1 : 0) * W, yp = (y < H - 1 ? y + 1 : y) * W, yr = y * W;
    for (let x = 0; x < W; x++) {
      const xm = x ? x - 1 : 0, xp = x < W - 1 ? x + 1 : x;
      const dx = (src[(yr + xp) * 4] - src[(yr + xm) * 4]) * k;
      const dy = (src[(yp + x) * 4] - src[(ym + x) * 4]) * k;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (yr + x) * 4;
      d[i] = (-dx * l * 0.5 + 0.5) * 255;
      d[i + 1] = (dy * l * 0.5 + 0.5) * 255;
      d[i + 2] = (l * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  ox.putImageData(img, 0, 0);
  return out;
}

// Kanten: die Farbe läuft um die Leinwand herum, wie beim echten Keilrahmen.
export function edges(color) {
  const W = color.width, H = color.height, t = 4;
  const side = (sx, sy, sw, sh, w, h) => { const c = mk(w, h); c.getContext('2d').drawImage(color, sx, sy, sw, sh, 0, 0, w, h); return c; };
  return {
    right: side(W - t, 0, t, H, 16, 512), left: side(0, 0, t, H, 16, 512),
    top: side(0, 0, W, t, 512, 16), bottom: side(0, H - t, W, t, 512, 16),
  };
}

// Rückseite: rohes Leinen mit Keilrahmen, beim Schild Holz.
export function back(work) {
  const [W, H] = size(work, 512), c = mk(W, H), x = c.getContext('2d'), r = rand(work.seed + 99);
  x.fillStyle = work.kind === 'schild' ? '#b89a72' : '#d8cfbd'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = `rgba(${work.kind === 'schild' ? '90,60,30' : '120,105,80'},${r() * 0.08})`;
    work.kind === 'schild' ? x.fillRect(0, r() * H, W, 1 + r() * 2) : x.fillRect(r() * W, r() * H, 1 + r() * 3, 1);
  }
  if (work.kind !== 'schild') {
    const b = Math.min(W, H) * 0.09; x.strokeStyle = '#a88c63'; x.lineWidth = b;
    x.strokeRect(b / 2, b / 2, W - b, H - b);
  }
  return c;
}

// Wie groß das Werk im Betrachter erscheint (für den nahtlosen Übergang vom Wandbild zur 3D-Ansicht).
export const FOV = 26;
export function stageFit(work, vw, vh) {
  const w = work.w / 100, h = work.h / 100, aspect = vw / vh;
  const t = 2 * Math.tan(FOV * Math.PI / 360);
  const narrow = aspect < 0.8;
  const dist = Math.max(h / (narrow ? 0.5 : 0.64) / t, w / (narrow ? 0.82 : 0.6) / (t * aspect));
  const visH = dist * t, lift = narrow ? visH * 0.1 : 0;
  const pxH = h / visH * vh, pxW = w / visH * vh;
  return { dist, lift, rect: { w: pxW, h: pxH, x: (vw - pxW) / 2, y: (vh - pxH) / 2 - lift / visH * vh } };
}
