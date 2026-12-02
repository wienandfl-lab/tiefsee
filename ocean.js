// Ozean-Ebene: alles, was hinter dem Text lebt (ein einziges Canvas, fixiert)
(() => {
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = document.createElement('canvas'); cv.id = 'ocean'; document.body.prepend(cv);
const X0 = cv.getContext('2d', { alpha: true });
let x = X0;
// Weiche Ebene in Viertel-Aufloesung: Lichtstrahlen, Kaustik, Glows (spart ~94 % Pixel)
const Q = .25, sc = document.createElement('canvas'), SX = sc.getContext('2d');
const S = [...document.querySelectorAll('section')];
let W, H, DPR, ST = [], SH = [], AC = [];
function resize() {
  DPR = 1; W = innerWidth; H = innerHeight;
  cv.width = W; cv.height = H; sc.width = Math.ceil(W * Q); sc.height = Math.ceil(H * Q);
  ST = S.map(s => s.offsetTop); SH = S.map(s => s.offsetHeight);
  AC = S.map(s => getComputedStyle(s).getPropertyValue('--ac').trim() || '#FF7A3D');
}
resize(); addEventListener('resize', resize); document.fonts.ready.then(resize); setTimeout(resize, 1200);
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mod = (v, m) => ((v % m) + m) % m;
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const M = { x: -9999, y: -9999 };
addEventListener('pointermove', e => { M.x = e.clientX; M.y = e.clientY; });
document.addEventListener('pointerleave', () => { M.x = M.y = -9999; });
const SURF = () => H * .14;          // Wasseroberflaeche (Dokument-Y)
let sy = 0;
const vis = (a, b) => b > sy - 50 && a < sy + H + 50;

// ---------- 1+2: Himmel, Oberflaeche, Kaustik ----------
const CW = 120, CH = 60, cc = document.createElement('canvas'); cc.width = CW; cc.height = CH;
const ccx = cc.getContext('2d'), img = ccx.createImageData(CW, CH);
function caustics(t) {
  const d = img.data, TAU = 6.2831853, T = t * .5 + 23;
  for (let j = 0; j < CH; j++) {
    const fade = Math.pow(1 - j / CH, 1.4);
    for (let i = 0; i < CW; i++) {
      const px = (i / CW) * TAU * 1.6 - 250, py = (j / CH) * TAU * .8 - 250;
      let ix = px, iy = py, c = 1;
      for (let n = 0; n < 5; n++) {
        const tt = T * (1 - 3.5 / (n + 1));
        const nx = px + Math.cos(tt - ix) + Math.sin(tt + iy), ny = py + Math.sin(tt - iy) + Math.cos(tt + ix);
        ix = nx; iy = ny;
        c += 1 / Math.hypot(px / (Math.sin(ix + tt) / .005), py / (Math.cos(iy + tt) / .005));
      }
      c /= 5; c = 1.17 - Math.pow(c, 1.4);
      const v = Math.min(1, Math.pow(Math.abs(c), 8)) * fade * 255, k = (j * CW + i) * 4;
      d[k] = 215; d[k + 1] = 250; d[k + 2] = 255; d[k + 3] = v;
    }
  }
  ccx.putImageData(img, 0, 0);
}
function surface(t) {
  const y0 = SURF() - sy;
  if (y0 + H < 0) return;
  let g;
  // Himmel + Wellenkante
  const wave = xx => y0 + Math.sin(xx * .011 + t * 1.2) * 7 + Math.sin(xx * .027 - t * 1.9) * 4 + Math.sin(xx * .061 + t * 2.7) * 1.5;
  g = x.createLinearGradient(0, y0 - H * .14, 0, y0); g.addColorStop(0, '#FFE9C4'); g.addColorStop(.5, '#BEEBF5'); g.addColorStop(1, '#8FDCEE');
  x.fillStyle = g; x.beginPath(); x.moveTo(0, -10);
  for (let xx = 0; xx <= W + 12; xx += 12) x.lineTo(xx, wave(xx));
  x.lineTo(W, -10); x.closePath(); x.fill();
  x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,.18)'; x.beginPath();
  for (let xx = 0; xx <= W + 12; xx += 12) x.lineTo(xx, wave(xx) + 2); x.stroke();
  x.lineWidth = 1.6; x.strokeStyle = 'rgba(255,255,255,.9)'; x.beginPath();
  for (let xx = 0; xx <= W + 12; xx += 12) x.lineTo(xx, wave(xx)); x.stroke();
  // Glitzern auf der Kante
  x.fillStyle = 'rgba(255,255,255,.9)';
  for (let k = 0; k < 26; k++) { const xx = mod(k * 137.7 + t * 18 * (k % 3 + 1), W), a = Math.max(0, Math.sin(t * 3 + k * 1.7)); if (a > .6) x.fillRect(xx, wave(xx) - 1, 2 + a * 4, 1.5); }
}

function surfaceSoft() {
  const y0 = SURF() - sy;
  if (y0 + H < 0) return;
  x.globalCompositeOperation = 'lighter'; x.globalAlpha = .5;
  x.drawImage(cc, 0, y0 - 10, W, H * .95);
  x.globalAlpha = 1;
  let g = x.createLinearGradient(0, y0, 0, y0 + 160); g.addColorStop(0, 'rgba(220,250,255,.35)'); g.addColorStop(1, 'rgba(220,250,255,0)');
  x.fillStyle = g; x.fillRect(0, y0, W, 160);
  g = x.createRadialGradient(W * .72, y0 - 10, 0, W * .72, y0 - 10, H * .45); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)');
  x.fillStyle = g; x.fillRect(0, y0 - H * .5, W, H);
  x.globalCompositeOperation = 'source-over';
}

// ---------- 3: Lichtstrahlen ----------
const RAYS = [...Array(10)].map(() => ({ x: rnd(-.05, 1.05), w: rnd(30, 120), sp: rnd(.12, .35), ph: rnd(0, 6), a: rnd(.05, .11), tilt: rnd(-.18, .06) }));
function rays(t) {
  const y0 = SURF() - sy, L = H * 2.8;
  if (y0 + L < 0) return;
  x.globalCompositeOperation = 'lighter';
  for (const r of RAYS) {
    const bx = r.x * W + Math.sin(t * r.sp + r.ph) * 50, a = r.a * (.55 + .45 * Math.sin(t * r.sp * 2.3 + r.ph));
    const g = x.createLinearGradient(0, y0, 0, y0 + L);
    g.addColorStop(0, `rgba(230,252,255,${a})`); g.addColorStop(.45, `rgba(150,230,255,${a * .4})`); g.addColorStop(1, 'rgba(120,200,255,0)');
    x.fillStyle = g; x.beginPath();
    x.moveTo(bx - r.w * .25, y0); x.lineTo(bx + r.w * .25, y0);
    x.lineTo(bx + L * r.tilt + r.w * 1.4, y0 + L); x.lineTo(bx + L * r.tilt - r.w * 1.4, y0 + L); x.closePath(); x.fill();
  }
  x.globalCompositeOperation = 'source-over';
}

// ---------- 4+5: Fischschwaerme (fliehen vor der Maus) ----------
const SCH = [
  { sec: 0, yf: [.62, .95], n: 28, col: ['#D7EEF5', '#A9D3E2', '#E8F7FB'], s: [7, 11], v: 48, dir: 1 },
  { sec: 1, yf: [.15, .55], n: 22, col: ['#FFD86B', '#FFC94A', '#FFE7A1'], s: [9, 13], v: 62, dir: -1 },
  { sec: 1, yf: [.6, .9], n: 14, col: ['#7FB8E8', '#A6D6F5'], s: [13, 19], v: 40, dir: 1 },
  { sec: 2, yf: [.25, .8], n: 18, col: ['#FF8FB1', '#FFB3C9', '#F2E3EA'], s: [8, 12], v: 55, dir: -1 },
  { sec: 4, yf: [.2, .85], n: 16, col: ['#13202E'], s: [8, 11], v: 35, dir: 1, glow: '#5CF2D6' },
].map(sc => ({ ...sc, cx: rnd(0, 1), cyf: rnd(sc.yf[0], sc.yf[1]),
  f: [...Array(sc.n)].map(() => ({ ox: rnd(-170, 170), oy: rnd(-55, 55), ph: rnd(0, 6.3), s: rnd(sc.s[0], sc.s[1]), c: sc.col[Math.floor(Math.random() * sc.col.length)], fx: 0, fy: 0, x: 0, y: 0 })) }));
function drawFish(px, py, s, dir, ph, t, col, glow) {
  x.save(); x.translate(px, py); x.scale(dir, 1); x.rotate(Math.sin(t * 2.4 + ph) * .1);
  const w = Math.sin(t * 11 + ph) * .4;
  x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, s, s * .36, 0, 0, 6.2832); x.fill();
  x.beginPath(); x.moveTo(-s * .8, 0); x.lineTo(-s * 1.55, -s * .46 + w * s * .3); x.lineTo(-s * 1.4, w * s * .2); x.lineTo(-s * 1.55, s * .46 + w * s * .3); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(s * .1, s * .12, s * .6, s * .1, 0, 0, 6.2832); x.fill();
  x.fillStyle = 'rgba(5,20,35,.8)'; x.beginPath(); x.arc(s * .58, -s * .06, s * .085, 0, 6.2832); x.fill();
  if (glow) { x.globalCompositeOperation = 'lighter'; x.fillStyle = hexA(glow, .9); for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(s * (.45 - k * .3), s * .2, 1.4, 0, 6.2832); x.fill(); } x.fillStyle = hexA(glow, .12); x.beginPath(); x.arc(0, 0, s * 1.6, 0, 6.2832); x.fill(); x.globalCompositeOperation = 'source-over'; }
  x.restore();
}
function schools(t, dt) {
  for (const sc of SCH) {
    const top = ST[sc.sec] || 0, sh = SH[sc.sec] || H;
    sc.cx += sc.dir * sc.v * dt / W;
    if (sc.cx > 1.35) { sc.cx = -.35; sc.cyf = rnd(sc.yf[0], sc.yf[1]); } if (sc.cx < -.35) { sc.cx = 1.35; sc.cyf = rnd(sc.yf[0], sc.yf[1]); }
    const cxp = sc.cx * W, cyd = top + sc.cyf * sh + Math.sin(t * .23 + sc.sec) * 50;
    if (!vis(cyd - 200, cyd + 200)) continue;
    for (const f of sc.f) {
      const px = cxp + f.ox + Math.sin(t * 1.1 + f.ph) * 10 + f.fx, py = cyd - sy + f.oy + Math.cos(t * .9 + f.ph) * 7 + f.fy;
      const dx = px - M.x, dy = py - M.y, d = Math.hypot(dx, dy);
      if (d < 170 && d > 1) { const k = (1 - d / 170) * 900 * dt; f.fx += dx / d * k; f.fy += dy / d * k; }
      const dec = Math.exp(-dt * 1.2); f.fx *= dec; f.fy *= dec;
      const fleeing = Math.abs(f.fx) > 25 ? Math.sign(f.fx) : sc.dir;
      drawFish(px, py, f.s, fleeing, f.ph, t * (Math.abs(f.fx) > 25 ? 1.8 : 1), f.c, sc.glow);
    }
  }
}
window.__sonarFish = (mx, my) => { for (const sc of SCH) for (const f of sc.f) f.fx += (Math.random() - .5) * 260, f.fy += (Math.random() - .5) * 160; };

// Manta (Abschnitt Licht)
function manta(t) {
  const sec = 1, s = 120, mx = mod(t * 22, W + 600) - 300, my = (ST[sec] || 0) + (SH[sec] || H) * .72 + Math.sin(t * .4) * 30;
  if (!vis(my - s * 1.4, my + s * 1.4)) return;
  const f = Math.sin(t * 1.4) * .35, y = my - sy;
  x.save(); x.translate(mx, y);
  x.fillStyle = 'rgba(8,32,52,.55)'; x.beginPath(); x.moveTo(s * .55, 0);
  x.quadraticCurveTo(s * .25, -s * (.85 + f), -s * .35, -s * (1.15 + f)); x.quadraticCurveTo(-s * .15, -s * .3, -s * .5, 0);
  x.quadraticCurveTo(-s * .15, s * .3, -s * .35, s * (1.15 + f)); x.quadraticCurveTo(s * .25, s * (.85 + f), s * .55, 0); x.fill();
  x.strokeStyle = 'rgba(8,32,52,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-s * .5, 0); x.quadraticCurveTo(-s * 1, Math.sin(t * 2) * 15, -s * 1.6, Math.sin(t * 2 + 1) * 10); x.stroke();
  x.fillStyle = 'rgba(8,32,52,.55)'; x.beginPath(); x.moveTo(s * .55, -s * .12); x.lineTo(s * .75, -s * .2); x.lineTo(s * .6, -s * .04); x.moveTo(s * .55, s * .12); x.lineTo(s * .75, s * .2); x.lineTo(s * .6, s * .04); x.fill();
  x.restore();
}

// ---------- 6: Blasen ----------
const BUB = [...Array(40)].map(() => ({ x: rnd(0, 1), y: rnd(0, 1), r: rnd(1.5, 5), v: rnd(25, 70), ph: rnd(0, 6) }));
function bubbles(t, dt) {
  const top = SURF(), bot = (ST[2] || H * 2);
  if (!vis(top, bot)) return;
  x.lineWidth = 1;
  for (const b of BUB) {
    b.y -= b.v * dt / (bot - top); if (b.y < 0) { b.y = 1; b.x = rnd(0, 1); }
    const px = b.x * W + Math.sin(t * 2 + b.ph) * 6, py = top + b.y * (bot - top) - sy;
    x.strokeStyle = 'rgba(230,250,255,.45)'; x.beginPath(); x.arc(px, py, b.r, 0, 6.2832); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(px - b.r * .4, py - b.r * .5, 1.5, 1.5);
  }
}

// ---------- 7: Meeresschnee + 8: Leucht-Plankton + Taschenlampe ----------
const SNOW = [...Array(170)].map(() => ({ x: rnd(0, 1), y: rnd(0, 1), s: rnd(.3, 1), v: rnd(6, 22), ph: rnd(0, 6) }));
const PLK = [...Array(90)].map(() => ({ x: rnd(0, 1), y: rnd(0, 1), s: rnd(.4, 1), ph: rnd(0, 6), sp: rnd(.6, 2.2), c: ['#5CF2D6', '#7DF9FF', '#B9A6FF', '#C6FF3D', '#FF5FA2'][Math.floor(Math.random() * 5)], b: 0 }));
function deepness() { return clamp((sy - (ST[3] || 3 * H) + H * .6) / H); }
function particles(t, dt) {
  const dp = deepness(); if (dp <= 0) return;
  x.fillStyle = `rgba(220,235,240,${.45 * dp})`;
  for (const p of SNOW) {
    const px = mod(p.x * W + Math.sin(t * .3 + p.ph) * 14, W), py = mod(p.y * H + t * p.v - sy * .35 * p.s, H + 10) - 5;
    const r = 1 + p.s * 1.6; x.fillRect(px, py, r, r);
  }
  const zone = clamp((sy - (ST[4] || 4 * H) + H) / H);
  if (zone > 0) {
    x.globalCompositeOperation = 'lighter';
    for (const p of PLK) {
      const px = mod(p.x * W + Math.sin(t * .2 + p.ph) * 20, W), py = mod(p.y * H - sy * .55 * p.s + Math.cos(t * .25 + p.ph) * 12, H);
      const d = Math.hypot(px - M.x, py - M.y); if (d < 140) p.b = Math.min(1, p.b + dt * 4); else p.b = Math.max(0, p.b - dt * .7);
      const a = zone * (.18 + .22 * Math.max(0, Math.sin(t * p.sp + p.ph)) + p.b * .8);
      x.fillStyle = hexA(p.c, a * .18); x.beginPath(); x.arc(px, py, 6 + p.b * 10, 0, 6.2832); x.fill();
      x.fillStyle = hexA(p.c, Math.min(1, a * 1.4)); x.beginPath(); x.arc(px, py, 1.2 + p.s, 0, 6.2832); x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  }
}
function flashlight() {
  const dp = deepness();
  if (M.x > -999 && dp > .15) {
    x.globalCompositeOperation = 'lighter';
    const g = x.createRadialGradient(M.x, M.y, 0, M.x, M.y, 240); g.addColorStop(0, `rgba(150,225,255,${.12 * dp})`); g.addColorStop(1, 'rgba(150,225,255,0)');
    x.fillStyle = g; x.fillRect(M.x - 240, M.y - 240, 480, 480);
    x.globalCompositeOperation = 'source-over';
  }
}

// ---------- 9: Quallen ----------
const JEL = [[4, .78, .3, 34, '#FF8FD8'], [4, .9, .65, 22, '#7DF9FF'], [4, .66, .82, 16, '#B9A6FF'], [3, .12, .7, 26, '#E05CFF'], [8, .82, .35, 30, '#7DF9FF'], [8, .7, .75, 18, '#FF8FD8'], [9, .15, .3, 20, '#FF5FA2']]
  .map(([sec, xf, yf, s, c]) => ({ sec, xf, yf, s, c, ph: rnd(0, 6) }));
function jellies(t) {
  for (const j of JEL) {
    const top = ST[j.sec] || 0, sh = SH[j.sec] || H, p = Math.sin(t * 1.8 + j.ph);
    const px = j.xf * W + Math.sin(t * .17 + j.ph) * 40, pd = top + j.yf * sh + Math.sin(t * .3 + j.ph) * 50 - Math.max(0, p) * 6;
    if (!vis(pd - j.s * 3, pd + j.s * 5)) continue;
    const py = pd - sy, s = j.s, rx = s * (1 + .12 * p), ry = s * .8 * (1 - .14 * p);
    x.globalCompositeOperation = 'lighter';
    const g = x.createRadialGradient(px, py, 0, px, py, s * 3); g.addColorStop(0, hexA(j.c, .22)); g.addColorStop(1, hexA(j.c, 0));
    x.fillStyle = g; x.fillRect(px - s * 3, py - s * 3, s * 6, s * 6);
    x.strokeStyle = hexA(j.c, .4); x.lineWidth = 1.1;
    for (let k = 0; k < 7; k++) {
      const tx = px - rx * .8 + k * rx * .27; x.beginPath(); x.moveTo(tx, py);
      for (let q = 1; q <= 9; q++) x.lineTo(tx + Math.sin(t * 1.6 + j.ph + k + q * .55) * 7 * q / 9, py + q * s * .42);
      x.stroke();
    }
    x.fillStyle = hexA(j.c, .32); x.beginPath(); x.ellipse(px, py, rx, ry, 0, Math.PI, 0); x.quadraticCurveTo(px, py + ry * .35, px - rx, py); x.fill();
    x.strokeStyle = hexA(j.c, .75); x.stroke();
    x.fillStyle = hexA('#FFFFFF', .25); x.beginPath(); x.ellipse(px - rx * .3, py - ry * .5, rx * .25, ry * .15, -.4, 0, 6.2832); x.fill();
    x.globalCompositeOperation = 'source-over';
  }
}

// ---------- 10: Riesenkalmar-Tentakel ----------
function squid(t) {
  const sec = 3, base = (ST[sec] || 0) + (SH[sec] || H) + 30;
  if (!vis(base - 520, base + 20)) return;
  for (let k = 0; k < 8; k++) {
    let px = W * (.6 + k * .045), py = base - sy, a = -Math.PI / 2 + (k - 3.5) * .13;
    const N = 28, L = 17 + (k % 3) * 2;
    for (let j = 0; j < N; j++) {
      a += Math.sin(t * 1.1 + k * 1.7 - j * .32) * .085;
      const nx = px + Math.cos(a) * L, ny = py + Math.sin(a) * L, w = 15 * (1 - j / N) + 1.2;
      x.strokeStyle = 'rgba(110,25,70,.75)'; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
      if (j % 3 === 1 && j < N - 4) { x.fillStyle = 'rgba(224,92,255,.35)'; x.beginPath(); x.arc((px + nx) / 2 - Math.sin(a) * w * .3, (py + ny) / 2 + Math.cos(a) * w * .3, w * .16, 0, 6.2832); x.fill(); }
      px = nx; py = ny;
    }
  }
}

// ---------- 11: Pottwal ----------
function whale(t) {
  const sec = 5, L = Math.min(620, W * .45), wy = (ST[sec] || 0) + (SH[sec] || H) * .72;
  if (!vis(wy - L * .3, wy + L * .3)) return;
  const wx = W + L - mod(t * 34, W + L * 2.4), y = wy - sy + Math.sin(t * .5) * 12, fl = Math.sin(t * 1.3) * L * .05;
  x.save(); x.translate(wx, y);
  x.beginPath(); x.moveTo(0, -L * .12); x.lineTo(L * .36, -L * .14); x.quadraticCurveTo(L * .68, -L * .12, L * .86, -L * .03);
  x.lineTo(L * .99, -L * .1 + fl); x.lineTo(L * .95, fl * .3); x.lineTo(L * .99, L * .1 + fl); x.lineTo(L * .86, L * .025);
  x.quadraticCurveTo(L * .6, L * .12, L * .3, L * .12); x.quadraticCurveTo(L * .06, L * .13, 0, L * .07); x.quadraticCurveTo(-L * .02, 0, 0, -L * .12);
  x.fillStyle = 'rgba(10,10,30,.88)'; x.fill(); x.strokeStyle = 'rgba(185,166,255,.4)'; x.lineWidth = 1.5; x.stroke();
  x.beginPath(); x.moveTo(L * .3, L * .1); x.quadraticCurveTo(L * .33, L * .2 + fl * .5, L * .4, L * .19); x.lineTo(L * .36, L * .11); x.fill(); x.stroke();
  x.fillStyle = 'rgba(185,166,255,.7)'; x.beginPath(); x.arc(L * .22, -L * .02, 2.2, 0, 6.2832); x.fill();
  x.restore();
}

// ---------- 12: Schwarze Raucher ----------
const VENTS = [[.7, 250], [.79, 170], [.9, 330]].map(([xf, h]) => ({ xf, h, p: [] }));
function vents(t, dt) {
  const sec = 6, base = (ST[sec] || 0) + (SH[sec] || H);
  if (!vis(base - 900, base + 20)) return;
  for (const v of VENTS) {
    const bx = v.xf * W, by = base - sy, tx = bx, ty = by - v.h;
    if (Math.random() < dt * 22) v.p.push({ x: tx, y: ty, r: 6, a: .7, vx: rnd(-8, 8) });
    x.globalCompositeOperation = 'lighter';
    let g = x.createRadialGradient(tx, ty, 0, tx, ty, 90); g.addColorStop(0, 'rgba(255,90,30,.5)'); g.addColorStop(1, 'rgba(255,60,20,0)');
    x.fillStyle = g; x.fillRect(tx - 90, ty - 90, 180, 180);
    x.globalCompositeOperation = 'source-over';
    for (const p of v.p) { p.y -= 45 * dt; p.x += (p.vx + Math.sin(t + p.y * .02) * 14) * dt; p.r += 9 * dt; p.a -= .16 * dt; }
    v.p = v.p.filter(p => p.a > 0 && p.y > ty - 320);
    for (const p of v.p) { x.fillStyle = `rgba(28,20,22,${p.a * .7 * Math.min(1, (p.y - (ty - 320)) / 160)})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.2832); x.fill(); }
    x.fillStyle = '#140A08'; x.beginPath(); x.moveTo(bx - 34, by); x.lineTo(bx - 14, ty + 10); x.lineTo(bx - 9, ty); x.lineTo(bx + 9, ty); x.lineTo(bx + 15, ty + 14); x.lineTo(bx + 38, by); x.fill();
    x.strokeStyle = 'rgba(255,78,42,.55)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx - 9, ty); x.lineTo(bx + 9, ty); x.stroke();
    // Roehrenwuermer am Fuss
    for (let k = 0; k < 9; k++) { const wx = bx - 60 + k * 14, wh = 30 + (k * 37 % 25); x.strokeStyle = 'rgba(240,235,225,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(wx, by); x.quadraticCurveTo(wx + Math.sin(t + k) * 4, by - wh / 2, wx + Math.sin(t * 1.3 + k) * 5, by - wh); x.stroke(); x.fillStyle = '#FF4E2A'; x.beginPath(); x.arc(wx + Math.sin(t * 1.3 + k) * 5, by - wh, 3.2, 0, 6.2832); x.fill(); }
  }
}

// ---------- 13: Titanic-Bug ----------
function titanic(t) {
  const sec = 7, by = (ST[sec] || 0) + (SH[sec] || H) * .9;
  if (!vis(by - 300, by + 60)) return;
  const L = Math.min(760, W * .55), y = by - sy;
  x.save(); x.translate(W * .5, y); x.rotate(-.05);
  x.fillStyle = 'rgba(30,20,16,.92)'; x.beginPath(); x.moveTo(0, -L * .17); x.quadraticCurveTo(L * .03, L * .02, L * .1, L * .08); x.lineTo(L * .75, L * .1); x.lineTo(L * .75, -L * .2); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(232,194,122,.45)'; x.lineWidth = 1.4; x.stroke();
  x.beginPath(); x.moveTo(L * .02, -L * .19); x.lineTo(L * .75, -L * .225); x.stroke();
  for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(232,194,122,.35)'; x.beginPath(); x.arc(L * (.12 + k * .045), -L * .06, 2.4, 0, 6.2832); x.fill(); }
  x.strokeStyle = 'rgba(232,194,122,.4)'; x.beginPath(); x.moveTo(L * .3, -L * .21); x.lineTo(L * .32, -L * .5); x.stroke();
  for (let k = 0; k < 22; k++) { const rx = L * (.06 + k * .032), rl = 6 + (k * 13 % 17) + Math.sin(t + k) * 1.5; x.strokeStyle = 'rgba(160,80,40,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(rx, L * .08 + (k < 2 ? -6 : 0)); x.lineTo(rx + 1, L * .08 + rl); x.stroke(); }
  x.restore();
  const gg = x.createLinearGradient(0, y + 10, 0, y + 260); gg.addColorStop(0, 'rgba(10,8,12,.8)'); gg.addColorStop(1, 'rgba(10,8,12,0)');
  x.fillStyle = gg; x.beginPath(); x.moveTo(0, y + 50); x.quadraticCurveTo(W * .6, y + 10, W, y + 40); x.lineTo(W, y + 260); x.lineTo(0, y + 260); x.fill();
}


// ---------- 19: Titan-Tauchboot (implodiert alle 10 s, taucht woanders wieder auf) ----------
const TITAN = { n: -1, deb: [], bub: [] };
const hash = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function titan(t, dt) {
  const sec = 7, top = ST[sec] || 0, sh = SH[sec] || H;
  if (!vis(top - 200, top + sh + 200)) return;
  const T = 10, n = Math.floor(t / T), ph = t - n * T;            // Phase 0..10 s
  const IMP = 8.2;                                                // Zeitpunkt der Implosion
  const xf = .58 + hash(n) * .3, yf = .16 + hash(n + 7.3) * .42, dir = hash(n + 3.1) < .5 ? 1 : -1;
  const bx = xf * W + dir * (Math.min(ph, IMP) - 4) * 9, by = top + yf * sh + Math.sin(ph * .8) * 8 - sy;
  window.__titan = { n, ph: +ph.toFixed(2), x: Math.round(bx), y: Math.round(by + sy) };
  const Lp = 128, Rp = 30;
  if (n !== TITAN.n) { TITAN.n = n; TITAN.deb = []; TITAN.bub = []; }
  if (ph < IMP) {
    const a = clamp(ph / .8) * clamp((IMP + .05 - ph) / .05);   // einblenden
    const k = ph > IMP - .12 ? 1 - (ph - (IMP - .12)) / .12 * .55 : 1;   // letzte 0,12 s: Knautschen
    x.save(); x.translate(bx, by); x.scale(dir * k, k * (ph > IMP - .12 ? .85 : 1)); x.globalAlpha = a;
    // Scheinwerfer
    x.globalCompositeOperation = 'lighter';
    const g = x.createLinearGradient(Lp * .5, 0, Lp * 2.6, 0); g.addColorStop(0, 'rgba(255,245,210,.32)'); g.addColorStop(1, 'rgba(255,245,210,0)');
    x.fillStyle = g; x.beginPath(); x.moveTo(Lp * .5, -6); x.lineTo(Lp * 2.6, -Rp * 2.4); x.lineTo(Lp * 2.6, Rp * 2.4); x.lineTo(Lp * .5, 6); x.fill();
    x.globalCompositeOperation = 'source-over';
    // Kufen
    x.fillStyle = '#1A1A1A'; x.fillRect(-Lp * .5, Rp - 2, Lp * 1.02, 6); x.fillRect(-Lp * .35, Rp * .6, 5, Rp * .5); x.fillRect(Lp * .3, Rp * .6, 5, Rp * .5);
    // weisser Rumpf (Verkleidung)
    x.fillStyle = '#EDEDE8'; x.beginPath(); x.moveTo(-Lp * .5, -Rp * .9); x.lineTo(Lp * .3, -Rp * .9); x.quadraticCurveTo(Lp * .5, -Rp * .9, Lp * .52, 0); x.quadraticCurveTo(Lp * .5, Rp * .9, Lp * .3, Rp * .9); x.lineTo(-Lp * .5, Rp * .9); x.closePath(); x.fill();
    // Kohlefaser-Mittelteil + Titanringe
    x.fillStyle = '#262626'; x.fillRect(-Lp * .28, -Rp * .62, Lp * .5, Rp * 1.24);
    x.fillStyle = '#8E8E8E'; x.fillRect(-Lp * .3, -Rp * .66, 5, Rp * 1.32); x.fillRect(Lp * .21, -Rp * .66, 5, Rp * 1.32);
    // Bullauge vorne
    x.fillStyle = '#0B1A24'; x.beginPath(); x.arc(Lp * .43, -2, Rp * .42, 0, 6.2832); x.fill();
    x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,220,150,.55)'; x.beginPath(); x.arc(Lp * .43, -2, Rp * .26, 0, 6.2832); x.fill(); x.globalCompositeOperation = 'source-over';
    // Heck: 4 Triebwerke
    x.fillStyle = '#1A1A1A'; for (const yy of [-Rp * .95, -Rp * .35, Rp * .25, Rp * .8]) x.fillRect(-Lp * .62, yy - 5, Lp * .14, 10);
    const pr = Math.sin(t * 40) * 4; x.fillStyle = '#555'; for (const yy of [-Rp * .95, -Rp * .35, Rp * .25, Rp * .8]) x.fillRect(-Lp * .64, yy - Math.abs(pr), 2, Math.abs(pr) * 2);
    // Schriftzug
    x.scale(dir, 1); x.fillStyle = '#1A1A1A'; x.font = '700 9px IB, sans-serif'; x.textAlign = 'center'; x.fillText('TITAN', dir * -Lp * .03, -Rp * .68 - 3); x.textAlign = 'left';
    x.restore();
    // Druck-Knacken kurz vorher: kleine Risse/Funken
    if (ph > IMP - .9 && ph < IMP - .12 && Math.random() < .25) { x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.beginPath(); const cx = bx + rnd(-30, 30); x.moveTo(cx, by - Rp * .6); x.lineTo(cx + rnd(-8, 8), by + rnd(-10, 10)); x.stroke(); }
  } else {
    const q = ph - IMP;                                           // Sekunden seit Implosion
    if (!TITAN.deb.length) {
      for (let k = 0; k < 26; k++) { const a = rnd(0, 6.2832), v = rnd(60, 340); TITAN.deb.push({ x: bx, y: by + sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(0, 6), vr: rnd(-9, 9), s: rnd(3, 11), c: Math.random() < .55 ? '#EDEDE8' : '#2A2A2A' }); }
      for (let k = 0; k < 40; k++) TITAN.bub.push({ x: bx + rnd(-30, 30), y: by + sy + rnd(-20, 20), r: rnd(1.5, 6), v: rnd(40, 140), ph: rnd(0, 6) });
      window.__implosions = (window.__implosions || 0) + 1;
    }
    // Blitz + Druckwelle
    x.globalCompositeOperation = 'lighter';
    if (q < .35) { const a = 1 - q / .35, g = x.createRadialGradient(bx, by, 0, bx, by, 260); g.addColorStop(0, `rgba(255,250,235,${a})`); g.addColorStop(.3, `rgba(255,200,140,${a * .5})`); g.addColorStop(1, 'rgba(255,200,140,0)'); x.fillStyle = g; x.fillRect(bx - 260, by - 260, 520, 520); }
    for (let r = 0; r < 2; r++) { const qq = q - r * .12; if (qq > 0 && qq < 1.2) { x.strokeStyle = `rgba(232,194,122,${.6 * (1 - qq / 1.2)})`; x.lineWidth = 3 - r; x.beginPath(); x.arc(bx, by, 20 + qq * 420, 0, 6.2832); x.stroke(); } }
    x.globalCompositeOperation = 'source-over';
    const fade = clamp((T - ph) / .6);
    for (const d of TITAN.deb) { const dec = Math.exp(-dt * 3.2); d.vx *= dec; d.vy = d.vy * dec + 40 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.vr * dt; x.save(); x.translate(d.x, d.y - sy); x.rotate(d.r); x.globalAlpha = fade; x.fillStyle = d.c; x.fillRect(-d.s / 2, -d.s / 4, d.s, d.s / 2); x.restore(); }
    x.strokeStyle = `rgba(230,250,255,${.5 * fade})`; x.lineWidth = 1;
    for (const b of TITAN.bub) { b.y -= b.v * dt; b.x += Math.sin(t * 3 + b.ph) * .4; x.beginPath(); x.arc(b.x, b.y - sy, b.r, 0, 6.2832); x.stroke(); }
    x.globalAlpha = 1;
  }
}

// ---------- 14: Anglerfisch (Taschenlampe macht ihn sichtbar) ----------
function angler(t) {
  const sec = 9, top = ST[sec] || 0, sh = SH[sec] || H;
  const lx = W * .76 + Math.sin(t * .7) * 24, ld = top + sh * .42 + Math.cos(t * .9) * 16;
  if (!vis(ld - 120, ld + 260)) return;
  const ly = ld - sy, fx = lx - 70, fy = ly + 120;
  const rev = clamp(1 - Math.hypot(M.x - fx, M.y - fy) / 320) * .85 + .1;
  x.globalCompositeOperation = 'lighter';
  let g = x.createRadialGradient(lx, ly, 0, lx, ly, 130); g.addColorStop(0, 'rgba(200,255,245,.5)'); g.addColorStop(.25, 'rgba(120,255,230,.15)'); g.addColorStop(1, 'rgba(120,255,230,0)');
  x.fillStyle = g; x.fillRect(lx - 130, ly - 130, 260, 260);
  x.fillStyle = 'rgba(230,255,250,.95)'; x.beginPath(); x.arc(lx, ly, 4.5 + Math.sin(t * 4) * .8, 0, 6.2832); x.fill();
  x.globalCompositeOperation = 'source-over';
  x.strokeStyle = `rgba(200,255,245,${.25 + rev * .5})`; x.lineWidth = 2; x.beginPath(); x.moveTo(fx + 10, fy - 70); x.quadraticCurveTo(lx - 10, ly - 40, lx, ly + 4); x.stroke();
  x.fillStyle = `rgba(14,10,22,${.5 + rev * .45})`; x.strokeStyle = `rgba(255,95,162,${rev * .7})`; x.lineWidth = 1.4;
  x.beginPath(); x.ellipse(fx, fy, 95, 72, 0, 0, 6.2832); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(fx - 85, fy); x.lineTo(fx - 160, fy - 45 + Math.sin(t * 3) * 6); x.lineTo(fx - 150, fy + 45 + Math.sin(t * 3) * 6); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = `rgba(240,240,255,${rev * .9})`; x.lineWidth = 1.5;
  for (let k = 0; k < 9; k++) { const tx = fx + 30 + k * 7, up = k % 2 ? 12 : 18; x.beginPath(); x.moveTo(tx, fy + 10); x.lineTo(tx + 3, fy + 10 - up); x.stroke(); x.beginPath(); x.moveTo(tx + 2, fy + 34); x.lineTo(tx + 5, fy + 34 - up * .8); x.stroke(); }
  x.fillStyle = `rgba(255,255,255,${.2 + rev * .7})`; x.beginPath(); x.arc(fx + 30, fy - 30, 5, 0, 6.2832); x.fill();
}

// ---------- 15: Everest im Wasser ----------
function everest(t) {
  const sec = 10, top = ST[sec] || 0, sh = SH[sec] || H, base = top + sh - 10;
  if (!vis(top - 200, base + 10)) return;
  const peakH = sh * .6, y0 = base - sy, pts = [[0, 0], [.12, .18], [.22, .12], [.33, .42], [.41, .36], [.5, .68], [.56, 1], [.6, .86], [.66, .9], [.74, .55], [.83, .6], [.92, .25], [1, .1]];
  const g = x.createLinearGradient(0, y0 - peakH, 0, y0); g.addColorStop(0, 'rgba(198,255,61,.12)'); g.addColorStop(1, 'rgba(198,255,61,0)');
  x.fillStyle = g; x.beginPath(); x.moveTo(0, y0); for (const [a, b] of pts) x.lineTo(a * W, y0 - b * peakH); x.lineTo(W, y0); x.fill();
  x.strokeStyle = 'rgba(198,255,61,.55)'; x.lineWidth = 1.6; x.beginPath(); for (const [a, b] of pts) x.lineTo(a * W, y0 - b * peakH); x.stroke();
  const wl = y0 - peakH * (10935 / 8849);
  x.setLineDash([6, 8]); x.strokeStyle = 'rgba(232,241,242,.35)'; x.beginPath(); x.moveTo(0, wl); x.lineTo(W, wl); x.stroke(); x.setLineDash([]);
  x.fillStyle = 'rgba(198,255,61,.7)'; x.font = '12px IB, sans-serif'; x.fillText('GIPFEL 8.849 M', W * .56 + 12, y0 - peakH - 6);
  x.fillStyle = 'rgba(232,241,242,.5)'; x.fillText('MEERESSPIEGEL ÜBER DEM CHALLENGERTIEF', W * .56 + 12, wl - 8);
  // Kletterer-Fahne
  x.strokeStyle = 'rgba(232,241,242,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(W * .56, y0 - peakH); x.lineTo(W * .56, y0 - peakH - 22); x.stroke();
  x.fillStyle = '#FF3B5C'; x.beginPath(); x.moveTo(W * .56, y0 - peakH - 22); x.lineTo(W * .56 + 12 + Math.sin(t * 4) * 2, y0 - peakH - 18); x.lineTo(W * .56, y0 - peakH - 14); x.fill();
}

// ---------- 16: Meeresboden ganz unten ----------
function seafloor(t) {
  const sec = S.length - 1, base = (ST[sec] || 0) + (SH[sec] || H);
  if (!vis(base - 260, base)) return;
  const y = base - sy;
  const g = x.createLinearGradient(0, y - 200, 0, y); g.addColorStop(0, 'rgba(40,20,30,0)'); g.addColorStop(1, 'rgba(60,30,40,.7)');
  x.fillStyle = g; x.beginPath(); x.moveTo(0, y - 120); for (let xx = 0; xx <= W; xx += 40) x.lineTo(xx, y - 110 + Math.sin(xx * .01) * 18 + Math.sin(xx * .043) * 8); x.lineTo(W, y); x.lineTo(0, y); x.fill();
  x.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 30; k++) { const a = Math.max(0, Math.sin(t * 1.5 + k * 2.1)); x.fillStyle = `rgba(255,59,92,${a * .6})`; x.fillRect(mod(k * 173, W), y - 60 - (k * 37 % 50), 2, 2); }
  x.globalCompositeOperation = 'source-over';
}

// ---------- 17: Farbige Zonen-Leuchten ----------
function zoneGlows() {
  x.globalCompositeOperation = 'lighter';
  for (let i = 1; i < S.length; i++) {
    const cy = ST[i] + SH[i] * .5; if (!vis(cy - H, cy + H)) continue;
    const cx = i % 2 ? W * .9 : W * .1, r = Math.max(W, H) * .6, y = cy - sy;
    const g = x.createRadialGradient(cx, y, 0, cx, y, r); g.addColorStop(0, hexA(AC[i], .13)); g.addColorStop(1, hexA(AC[i], 0));
    x.fillStyle = g; x.fillRect(cx - r, y - r, r * 2, r * 2);
  }
  x.globalCompositeOperation = 'source-over';
}

// ---------- 18: Sonar-Ping per Klick ----------
const PINGS = [];
addEventListener('pointerdown', e => {
  if (e.target.closest('a,button')) return;
  const i = Math.max(0, ST.findLastIndex(v => v <= scrollY + e.clientY));
  PINGS.push({ x: e.clientX, y: e.clientY + scrollY, t0: performance.now() / 1000, c: AC[i] });
  window.__sonarFish(e.clientX, e.clientY);
});
function pings(t) {
  for (let k = PINGS.length - 1; k >= 0; k--) {
    const p = PINGS[k], a = t - p.t0; if (a > 2.2) { PINGS.splice(k, 1); continue; }
    for (let r = 0; r < 3; r++) { const q = a - r * .22; if (q < 0) continue; x.strokeStyle = hexA(p.c, Math.max(0, .7 * (1 - q / 1.8))); x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y - sy, q * 260, 0, 6.2832); x.stroke(); }
  }
}

// ---------- Hauptschleife ----------
let last = performance.now(), fr = 0, tFix = 12;
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 15) return;            // Ozean max ~60 fps (spart bei 144-Hz-Monitoren mehr als die Haelfte)
  if (document.hidden) { last = now; return; }
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const t = RM ? tFix : now / 1000;
  sy = scrollY;
  x = SX; x.setTransform(Q, 0, 0, Q, 0, 0); x.clearRect(0, 0, W, H);
  zoneGlows(); rays(t);
  if (SURF() - sy + H > 0 && (fr++ % 3 === 0 || RM)) caustics(t);
  surfaceSoft(); flashlight();
  x = X0; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
  x.imageSmoothingEnabled = true; x.drawImage(sc, 0, 0, sc.width, sc.height, 0, 0, sc.width / Q, sc.height / Q);
  surface(t);
  particles(t, RM ? 0 : dt);
  squid(t); whale(t); vents(t, RM ? 0 : dt); titanic(t); titan(t, RM ? 0 : dt); angler(t); everest(t); seafloor(t);
  jellies(t);
  manta(t);
  schools(t, RM ? 0 : dt);
  bubbles(t, RM ? 0 : dt);
  pings(t);
}
requestAnimationFrame(frame);
})();
