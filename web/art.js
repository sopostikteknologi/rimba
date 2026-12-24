// Semua gambar di game ini digambar dengan kode. 100 px = 1 satuan dunia.
const TAU = Math.PI * 2;
const PAL = {
  pagi: { sky: ['#fff3c4', '#c4ecc9'], sun: '#fffbe6', far: ['#b4e0b6', '#86cda0', '#57b085'], ground: ['#a7dd7c', '#4aa75a'], path: ['#f2d093', '#d9a35c', '#e6b875'], edge: '#b77f45',
    trunk: ['#8d5a3b', '#69402c', '#b98052'], leaf: ['#1c6b48', '#2f9a57', '#7fd062'], fog: '#c8ecc4', flower: '#ff6f61', ray: 'rgba(255,248,200,.20)', dust: '#fffbe0' },
  senja: { sky: ['#ff8f6b', '#ffdf9e'], sun: '#fff0b8', far: ['#f7ae86', '#dc8479', '#a85f74'], ground: ['#9cb562', '#3d7d55'], path: ['#ffd09a', '#3aa0ae', '#57b3b6'], edge: '#2b7486',
    trunk: ['#7a4640', '#57303a', '#b06a4d'], leaf: ['#1d5a52', '#33875a', '#a9c65a'], fog: '#fbbf8e', flower: '#ff5d8f', ray: 'rgba(255,214,140,.18)', dust: '#ffe9b0' },
  malam: { sky: ['#0d1648', '#3d56a6'], sun: '#fdf6d0', far: ['#31498f', '#253a7c', '#192a62'], ground: ['#2f6f7a', '#15384f'], path: ['#8f8ccc', '#5b5a9e', '#6d6bb0'], edge: '#3c3c78',
    trunk: ['#3c3a68', '#28274d', '#5f5d98'], leaf: ['#0f3a52', '#1b5e6b', '#3fa08c'], fog: '#33509c', flower: '#ff8fd0', ray: 'rgba(170,200,255,.10)', dust: '#fff7a8' }
};
function rng(s) { return function () { s = (s * 16807 + 11) % 2147483647; return (s & 0xfffffff) / 0xfffffff; }; }
function mk(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function el(g, x, y, rx, ry, a) { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a || 0, 0, TAU); }
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function leaf(g, x, y, L, W, a, c1, c2) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = c1; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .45, -W, L, 0); g.quadraticCurveTo(L * .45, W, 0, 0); g.fill();
  const up = Math.cos(a) >= 0 ? -1 : 1;
  g.fillStyle = c2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .45, up * W, L, 0); g.quadraticCurveTo(L * .5, up * W * .08, 0, 0); g.fill();
  g.restore();
}
function clump(g, x, y, r, p, R) {
  const n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU; pts.push([x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .42, r * (.42 + R() * .16)]); }
  pts.forEach(q => dot(g, q[0] + r * .05, q[1] + r * .1, q[2], p.leaf[0]));
  pts.forEach(q => dot(g, q[0] - r * .04, q[1] - r * .06, q[2] * .86, p.leaf[1]));
  dot(g, x, y - r * .05, r * .6, p.leaf[1]);
  pts.forEach((q, i) => { if (q[1] < y + r * .1) dot(g, q[0] - r * .12, q[1] - r * .18, q[2] * .5, p.leaf[2]); });
}
function treeSprite(p, seed, slim) {
  return mk(860, 1150, (g, w, h) => {
    const R = rng(seed), cx = w / 2, b = h - 8, tw = slim ? 26 : 50, fl = slim ? 60 : 150, lean = (R() - .5) * 60;
    const L = t => cx - (tw + fl * Math.pow(1 - t, 7)) + lean * t, Rr = t => cx + (tw + fl * .9 * Math.pow(1 - t, 7)) + lean * t;
    const shape = (l, r) => { g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(l(i / 20), b - i / 20 * (h - 160)); for (let i = 20; i >= 0; i--) g.lineTo(r(i / 20), b - i / 20 * (h - 160)); g.closePath(); g.fill(); };
    g.fillStyle = p.trunk[0]; shape(L, Rr);
    g.fillStyle = p.trunk[1]; shape(t => cx + tw * .25 + lean * t + fl * .15 * Math.pow(1 - t, 7), Rr);
    g.fillStyle = p.trunk[2]; shape(L, t => L(t) + 9 + 16 * Math.pow(1 - t, 5));
    g.strokeStyle = p.trunk[1]; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const y = b - 170 - i * 95, x = cx - tw * .4 + R() * tw * .5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 20, x, y - 44); g.stroke(); }
    if (!slim) { g.fillStyle = p.leaf[2]; for (let i = 0; i < 9; i++) { el(g, L(i * .012) + 14 + R() * 60, b - 14 - i * 11, 24, 9, -.4); g.fill(); } }
    clump(g, cx + lean - 130, 270, 150, p, R); clump(g, cx + lean + 130, 250, 150, p, R); clump(g, cx + lean, 170, 185, p, R);
    g.strokeStyle = p.leaf[0]; g.lineWidth = 6;
    for (let i = 0; i < 4; i++) { const x = cx - 190 + i * 125 + R() * 30, l = 120 + R() * 190; g.beginPath(); g.moveTo(x, 300); g.quadraticCurveTo(x + 14, 300 + l / 2, x, 300 + l); g.stroke(); for (let k = 1; k < 6; k++) leaf(g, x + 4, 300 + l * k / 6, 24, 9, k % 2 ? .5 : 2.6, p.leaf[1], p.leaf[2]); }
  });
}
function palmSprite(p, seed) {
  return mk(560, 640, (g, w, h) => {
    const R = rng(seed), x = w / 2, y = 230;
    g.strokeStyle = p.trunk[0]; g.lineWidth = 34; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x + 16, h); g.quadraticCurveTo(x - 24, h - 200, x, y); g.stroke();
    g.strokeStyle = p.trunk[2]; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 4, h); g.quadraticCurveTo(x - 36, h - 200, x - 10, y); g.stroke();
    g.strokeStyle = p.trunk[1]; g.lineWidth = 4; for (let i = 0; i < 10; i++) { const yy = y + 40 + i * 38; g.beginPath(); g.moveTo(x - 24, yy); g.lineTo(x + 18, yy + 8); g.stroke(); }
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI + .1 + i / 10 * (Math.PI - .2) + (R() - .5) * .1, d = Math.cos(a), len = 220;
      const qx = x + d * len * .7, qy = y + Math.sin(a) * 170, ex = x + d * len * 1.12, ey = y + Math.sin(a) * 90 + 110;
      for (let t = .12; t < 1; t += .055) { const u = 1 - t, X = u * u * x + 2 * u * t * qx + t * t * ex, Y = u * u * y + 2 * u * t * qy + t * t * ey, l = 74 * Math.sin(Math.PI * Math.min(1, t * .8 + .15)); leaf(g, X, Y, l, 8, Math.PI / 2 + (d > 0 ? -.25 : .25) - .5, p.leaf[0], p.leaf[1]); leaf(g, X, Y, l, 8, Math.PI / 2 + (d > 0 ? -.25 : .25) + .5, p.leaf[1], p.leaf[2]); }
      g.strokeStyle = p.leaf[2]; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(qx, qy, ex, ey); g.stroke();
    }
  });
}
function bananaSprite(p) {
  return mk(420, 420, (g, w, h) => {
    const x = w / 2; g.fillStyle = p.leaf[2]; g.beginPath(); g.moveTo(x - 24, h); g.lineTo(x - 13, 170); g.lineTo(x + 13, 170); g.lineTo(x + 24, h); g.fill();
    g.fillStyle = p.leaf[1]; g.beginPath(); g.moveTo(x + 2, h); g.lineTo(x + 2, 170); g.lineTo(x + 13, 170); g.lineTo(x + 24, h); g.fill();
    [[-2.75, 190], [-.4, 190], [-2.3, 200], [-.85, 200], [-1.57, 185]].forEach((q, i) => leaf(g, x, 200, q[1], 62, q[0], p.leaf[i % 2], p.leaf[i > 3 ? 2 : 1]));
  });
}
function taroSprite(p) {
  return mk(300, 230, (g, w, h) => {
    [[60, 90, -.5, 64], [235, 80, .5, 62], [110, 140, -.25, 56], [195, 145, .3, 54], [150, 60, 0, 72]].forEach((q, i) => {
      g.strokeStyle = p.leaf[2]; g.lineWidth = 7; g.beginPath(); g.moveTo(150, h); g.quadraticCurveTo(150, q[1] + 60, q[0], q[1]); g.stroke();
      g.save(); g.translate(q[0], q[1]); g.rotate(q[2]); const s = q[3];
      const heart = () => { g.beginPath(); g.moveTo(0, -s * .45); g.bezierCurveTo(s * .3, -s * .95, s * 1.05, -s * .5, s * .75, .1 * s); g.quadraticCurveTo(s * .5, s * .65, 0, s); g.quadraticCurveTo(-s * .5, s * .65, -s * .75, .1 * s); g.bezierCurveTo(-s * 1.05, -s * .5, -s * .3, -s * .95, 0, -s * .45); };
      g.fillStyle = p.leaf[i % 2 ? 0 : 1]; heart(); g.fill(); g.save(); heart(); g.clip(); g.fillStyle = p.leaf[i % 2 ? 1 : 2]; g.fillRect(-s * 1.2, -s, s * 1.2, s * 2.2); g.restore();
      g.strokeStyle = p.leaf[0]; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -s * .4); g.lineTo(0, s * .9); g.moveTo(0, -.1 * s); g.lineTo(s * .55, -.2 * s); g.moveTo(0, -.1 * s); g.lineTo(-s * .55, -.2 * s); g.stroke(); g.restore();
    });
  });
}
function fernSprite(p) { return mk(240, 130, (g, w, h) => { for (let i = 0; i < 11; i++) { const a = -Math.PI + .22 + i / 10 * (Math.PI - .44); leaf(g, 120, h - 2, 105 - Math.abs(i - 5) * 4, 13, a, p.leaf[i % 2], p.leaf[i % 2 + 1]); } }); }
function flowerSprite(p) {
  return mk(190, 130, (g) => {
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57, x = 95 + Math.cos(a) * 52, y = 76 + Math.sin(a) * 28; g.fillStyle = '#c23b3f'; el(g, x + 2, y + 5, 40, 24, a * .2); g.fill(); g.fillStyle = '#e85a4f'; el(g, x, y, 38, 22, a * .2); g.fill(); g.fillStyle = '#ffd9b8'; [[-14, -4], [8, 5], [14, -7], [-3, 8]].forEach(q => { el(g, x + q[0], y + q[1], 5, 3); g.fill(); }); }
    g.fillStyle = '#ffb08a'; el(g, 95, 72, 33, 19); g.fill(); g.fillStyle = '#7d1f2f'; el(g, 95, 74, 24, 13); g.fill(); g.fillStyle = '#ffcf6b'; el(g, 95, 80, 9, 5); g.fill();
  });
}
function mushSprite(p, glow) {
  return mk(170, 150, (g, w, h) => {
    if (glow) { const r = g.createRadialGradient(85, 70, 6, 85, 70, 84); r.addColorStop(0, 'rgba(120,255,220,.55)'); r.addColorStop(1, 'rgba(120,255,220,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    [[50, 96, 26], [122, 104, 22], [86, 62, 38]].forEach(q => {
      const s = q[2]; g.fillStyle = glow ? '#bdf5e4' : '#fff1d6'; g.fillRect(q[0] - s * .24, q[1], s * .48, h - q[1] - 3); g.fillStyle = glow ? '#3fcab0' : '#e2553f'; g.beginPath(); g.arc(q[0], q[1] + 4, s, Math.PI, 0); g.quadraticCurveTo(q[0], q[1] + s * .55, q[0] - s, q[1] + 4); g.fill();
      g.fillStyle = glow ? '#a8fff0' : '#ff8566'; el(g, q[0] - s * .35, q[1] - s * .4, s * .4, s * .22, -.6); g.fill(); dot(g, q[0] + s * .35, q[1] - s * .35, s * .14, '#fff'); dot(g, q[0] - s * .1, q[1] - s * .1, s * .11, '#fff');
    });
  });
}
function rockSprite(p) {
  return mk(200, 130, (g, w, h) => {
    const s = () => { g.beginPath(); g.moveTo(8, h - 6); g.quadraticCurveTo(10, 50, 60, 26); g.quadraticCurveTo(110, 0, 150, 36); g.quadraticCurveTo(196, 66, 192, h - 6); g.quadraticCurveTo(100, h + 6, 8, h - 6); };
    const n = p === PAL.malam; g.fillStyle = n ? '#5a659c' : '#8f9a9b'; s(); g.fill(); g.save(); s(); g.clip(); g.fillStyle = n ? '#414b80' : '#6b777c'; g.beginPath(); g.moveTo(120, 0); g.quadraticCurveTo(100, 60, 130, h); g.lineTo(w, h); g.lineTo(w, 0); g.fill();
    g.fillStyle = n ? '#8592c9' : '#bcc6c2'; el(g, 55, 48, 34, 12, -.6); g.fill(); g.fillStyle = p.leaf[1]; el(g, 104, 14, 58, 17, .05); g.fill(); g.fillStyle = p.leaf[2]; el(g, 92, 11, 40, 9, .02); g.fill(); g.restore();
  });
}
function logSprite(p, water) {
  return mk(640, 130, (g, w, h) => {
    const y = 66; g.fillStyle = '#6a3f2a'; g.beginPath(); g.moveTo(30, y - 38); g.lineTo(604, y - 34); g.lineTo(604, y + 40); g.lineTo(30, y + 42); g.fill();
    g.fillStyle = '#9a6240'; g.fillRect(30, y - 38, 575, 44); g.fillStyle = '#c58a59'; g.fillRect(30, y - 38, 575, 13);
    g.strokeStyle = '#6a3f2a'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(80 + i * 58, y - 10 + (i % 3) * 14); g.lineTo(112 + i * 58, y - 9 + (i % 3) * 14); g.stroke(); }
    [30, 605].forEach((x, i) => { g.fillStyle = i ? '#6a3f2a' : '#f0c58c'; el(g, x, y + 2, 20, 40); g.fill(); if (!i) { g.strokeStyle = '#b97e4c'; g.lineWidth = 4; el(g, x, y + 2, 12, 26); g.stroke(); el(g, x, y + 2, 5, 11); g.stroke(); } });
    g.fillStyle = p.leaf[1]; el(g, 200, y - 36, 74, 13); g.fill(); g.fillStyle = p.leaf[2]; el(g, 188, y - 40, 50, 7); g.fill(); g.fillStyle = p.leaf[1]; el(g, 460, y - 34, 50, 10); g.fill(); leaf(g, 330, y - 34, 52, 16, -1.2, p.leaf[1], p.leaf[2]); leaf(g, 330, y - 34, 46, 14, -.4, p.leaf[0], p.leaf[2]);
    if (water) { g.fillStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 8; i++) { el(g, 60 + i * 76, y + 48, 44, 9); g.fill(); } }
  });
}
function mudSprite(p) { return mk(260, 90, (g) => { g.fillStyle = '#6e4630'; el(g, 130, 48, 124, 36); g.fill(); g.fillStyle = '#8e5d3e'; el(g, 126, 44, 108, 28); g.fill(); g.fillStyle = '#b98257'; el(g, 90, 36, 40, 7, -.08); g.fill(); [[170, 50, 11], [140, 58, 7], [196, 42, 6]].forEach(q => { dot(g, q[0], q[1], q[2], '#b98257'); dot(g, q[0] + 1, q[1] + 2, q[2] * .75, '#8e5d3e'); }); }); }
function crocSprite() {
  return mk(330, 130, (g) => {
    g.fillStyle = '#4d8a4f'; el(g, 210, 78, 112, 32); g.fill(); g.fillStyle = '#76b25d'; el(g, 200, 66, 96, 18); g.fill(); g.fillStyle = '#3c7043'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(140 + i * 28, 56); g.lineTo(154 + i * 28, 34); g.lineTo(168 + i * 28, 56); g.fill(); }
    g.fillStyle = '#5a9a57'; g.beginPath(); g.roundRect ? g.roundRect(8, 62, 132, 40, 20) : g.rect(8, 62, 132, 40); g.fill(); dot(g, 112, 58, 20, '#76b25d'); dot(g, 138, 54, 17, '#76b25d');
    g.strokeStyle = '#214a2c'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(110, 56, 10, .3, 2.8); g.stroke(); g.beginPath(); g.arc(138, 52, 8, .3, 2.8); g.stroke(); g.beginPath(); g.moveTo(20, 86); g.quadraticCurveTo(70, 98, 124, 84); g.stroke(); dot(g, 22, 70, 4, '#214a2c');
    g.fillStyle = 'rgba(255,255,255,.6)'; [[70, 108, 66], [190, 112, 80], [290, 106, 36]].forEach(q => { el(g, q[0], q[1], q[2], 8); g.fill(); });
  });
}
function branchSprite(p) {
  return mk(760, 320, (g, w) => {
    g.lineCap = 'round'; g.strokeStyle = p.trunk[1]; g.lineWidth = 46; g.beginPath(); g.moveTo(-20, 60); g.quadraticCurveTo(380, 150, w + 20, 50); g.stroke(); g.strokeStyle = p.trunk[0]; g.lineWidth = 34; g.beginPath(); g.moveTo(-20, 54); g.quadraticCurveTo(380, 142, w + 20, 44); g.stroke(); g.strokeStyle = p.trunk[2]; g.lineWidth = 9; g.beginPath(); g.moveTo(-20, 42); g.quadraticCurveTo(380, 130, w + 20, 32); g.stroke();
    for (let i = 0; i < 13; i++) { const x = 40 + i * 57, y = 60 + Math.sin(i / 12 * Math.PI) * 46, l = 80 + (i * 37 % 60); g.strokeStyle = p.leaf[1]; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + l / 2, x, y + l); g.stroke(); for (let k = 1; k < 5; k++) leaf(g, x + 3, y + l * k / 5, 34, 13, k % 2 ? .6 : 2.5, p.leaf[1], p.leaf[2]); leaf(g, x, y + l - 4, 40, 13, 1.57, p.leaf[0], p.leaf[2]); dot(g, x + 10, y + 8, 9, p.flower); dot(g, x + 10, y + 8, 3, '#fff3b0'); }
  });
}
function bushSprite(p) {
  return mk(660, 190, (g, w, h) => {
    const R = rng(77); for (let i = 0; i < 46; i++) leaf(g, 40 + R() * 580, h - 10 - R() * 60, 70 + R() * 40, 20, -1.57 + (R() - .5) * 2, p.leaf[0], p.leaf[0]);
    for (let i = 0; i < 9; i++) dot(g, 50 + i * 70, 116 + (i % 2) * 14, 56, p.leaf[0]); for (let i = 0; i < 9; i++) dot(g, 44 + i * 70, 106 + (i % 2) * 14, 48, p.leaf[1]);
    for (let i = 0; i < 40; i++) leaf(g, 30 + R() * 590, 60 + R() * 110, 44 + R() * 22, 15, -1.57 + (R() - .5) * 2.4, p.leaf[1], p.leaf[2]);
    g.strokeStyle = p.trunk[2]; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 150); g.bezierCurveTo(180, 40, 300, 190, 460, 90); g.quadraticCurveTo(560, 50, 650, 130); g.stroke(); for (let i = 0; i < 9; i++) { const x = 60 + i * 66, y = 84 + (i * 47 % 60); dot(g, x, y, 13, p.flower); dot(g, x - 3, y - 3, 5, '#fff3b0'); }
  });
}
function lotusSprite() { return mk(200, 90, (g) => { g.fillStyle = '#2c7a55'; el(g, 100, 58, 92, 27); g.fill(); g.fillStyle = '#4ba566'; el(g, 96, 53, 84, 22); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(108, 54); g.lineTo(200, 42); g.lineTo(200, 62); g.fill(); g.globalCompositeOperation = 'source-over'; [-2.6, -2.1, -1.57, -1.05, -.55].forEach((a, i) => leaf(g, 70, 52, 38, 14, a, i % 2 ? '#ff7fa6' : '#ff9dbd', '#ffd3e0')); }); }
function reedSprite(p) { return mk(180, 260, (g, w, h) => { for (let i = 0; i < 9; i++) leaf(g, 50 + i * 10, h, 170 + (i * 53 % 60), 9, -1.57 + (i - 4) * .09, p.leaf[i % 2], p.leaf[i % 2 + 1]); [60, 96, 126].forEach((x, i) => { g.strokeStyle = p.leaf[1]; g.lineWidth = 5; g.beginPath(); g.moveTo(x, h); g.lineTo(x + (i - 1) * 14, 60 + i * 14); g.stroke(); g.fillStyle = '#7b4a32'; el(g, x + (i - 1) * 14, 52 + i * 14, 9, 30, (i - 1) * .07); g.fill(); }); }); }

function itemSprite(kind) {
  return mk(150, 150, (g) => {
    const r = g.createRadialGradient(75, 75, 14, 75, 75, 74); r.addColorStop(0, kind === 'kunang' ? 'rgba(255,245,130,.95)' : 'rgba(255,255,230,.75)'); r.addColorStop(.5, kind === 'kunang' ? 'rgba(255,235,90,.35)' : 'rgba(255,255,220,.28)'); r.addColorStop(1, 'rgba(255,255,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 150, 150);
    g.lineCap = 'round';
    if (kind === 'rambutan') { g.strokeStyle = '#a3c94a'; g.lineWidth = 4; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.beginPath(); g.moveTo(75 + Math.cos(a) * 28, 78 + Math.sin(a) * 28); g.quadraticCurveTo(75 + Math.cos(a + .1) * 40, 78 + Math.sin(a + .1) * 40, 75 + Math.cos(a + .3) * 46, 78 + Math.sin(a + .3) * 46); g.stroke(); } dot(g, 75, 78, 34, '#c92b34'); dot(g, 71, 74, 29, '#ee4a45'); g.strokeStyle = '#ffa38c'; g.lineWidth = 3; for (let i = 0; i < 10; i++) { const x = 54 + (i * 17 % 40), y = 58 + (i * 23 % 38); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y - 7); g.stroke(); } leaf(g, 75, 46, 34, 12, -.7, '#2f9a57', '#7fd062'); }
    if (kind === 'manggis') { dot(g, 75, 80, 38, '#4f1d4d'); dot(g, 71, 77, 33, '#7a2e70'); g.fillStyle = '#a9559a'; el(g, 60, 68, 11, 7, -.6); g.fill(); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .78; g.fillStyle = '#3f9a4d'; el(g, 75 + Math.cos(a) * 14, 50 + Math.sin(a) * 6, 15, 9, a * .3); g.fill(); } g.fillStyle = '#7fd062'; el(g, 75, 48, 11, 6); g.fill(); g.fillStyle = '#5b7a34'; g.fillRect(72, 30, 7, 17); }
    if (kind === 'pisang') { [[-.35, '#e9a81f'], [0, '#ffc933'], [.35, '#ffdb57']].forEach(q => { g.save(); g.translate(75, 34); g.rotate(q[0]); g.fillStyle = q[1]; g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-34, 46, 2, 86); g.quadraticCurveTo(10, 88, 10, 80); g.quadraticCurveTo(-8, 44, 9, 0); g.fill(); g.fillStyle = '#6e5124'; g.beginPath(); g.arc(6, 84, 5, 0, TAU); g.fill(); g.restore(); }); g.fillStyle = '#7d8c2f'; g.fillRect(66, 24, 18, 16); }
    if (kind === 'belimbing') { g.fillStyle = '#e8b322'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - 1.57, q = i % 2 ? 24 : 46; g.lineTo(75 + Math.cos(a) * q, 78 + Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#e8b322'; g.stroke(); g.fill(); g.fillStyle = '#ffe066'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - 1.57, q = i % 2 ? 18 : 37; g.lineTo(73 + Math.cos(a) * q, 76 + Math.sin(a) * q); } g.closePath(); g.fill(); g.fillStyle = '#b9871c'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; el(g, 73 + Math.cos(a) * 15, 76 + Math.sin(a) * 15, 5, 3, a); g.fill(); } }
    if (kind === 'teratai') { g.fillStyle = '#2f9a57'; el(g, 75, 104, 44, 13); g.fill(); [-2.9, -.25, -2.4, -.75, -1.95, -1.2, -1.57].forEach((a, i) => leaf(g, 75, 104, 56, 19, a, i % 2 ? '#ff6f9f' : '#ff8fb6', '#ffd3e2')); dot(g, 75, 92, 8, '#ffd24d'); }
    if (kind === 'kunang') { g.save(); g.translate(75, 75); g.fillStyle = 'rgba(210,235,255,.85)'; el(g, -15, -20, 20, 9, .9); g.fill(); el(g, 15, -20, 20, 9, -.9); g.fill(); g.fillStyle = '#3a3357'; el(g, 0, -12, 13, 15); g.fill(); g.fillStyle = '#fff27a'; el(g, 0, 14, 17, 21); g.fill(); g.fillStyle = '#fffde0'; el(g, -4, 10, 8, 11); g.fill(); dot(g, -5, -17, 4, '#fff'); dot(g, 5, -17, 4, '#fff'); dot(g, -5, -17, 2, '#1c1836'); dot(g, 5, -17, 2, '#1c1836'); g.restore(); }
    if (kind === 'emas') { g.fillStyle = '#c9860e'; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; g.beginPath(); g.moveTo(75 + Math.cos(a - .14) * 34, 80 + Math.sin(a - .14) * 38); g.lineTo(75 + Math.cos(a) * 52, 80 + Math.sin(a) * 56); g.lineTo(75 + Math.cos(a + .14) * 34, 80 + Math.sin(a + .14) * 38); g.fill(); } g.fillStyle = '#f0ac1e'; el(g, 75, 80, 39, 43); g.fill(); g.fillStyle = '#ffd34d'; for (let i = 0; i < 16; i++) { const x = 48 + (i % 4) * 17 + (i >> 2) % 2 * 8, y = 52 + (i >> 2) * 17; g.beginPath(); g.moveTo(x - 8, y + 8); g.lineTo(x, y - 8); g.lineTo(x + 8, y + 8); g.fill(); } g.fillStyle = '#7a5a24'; g.fillRect(70, 14, 10, 22); }
  });
}
function fogged(c, col, a) { return mk(c.width, c.height, (g) => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); }); }
function sprite(c, col) { return { w: c.width / 100, h: c.height / 100, v: [c, fogged(c, col, .28), fogged(c, col, .55), fogged(c, col, .8)] }; }

// ---- Latar jauh dan bingkai daun ----
function backdrop(p, W, H, hor) {
  return mk(W + 400, H, (g, w) => {
    const s = g.createLinearGradient(0, 0, 0, hor + 60); s.addColorStop(0, p.sky[0]); s.addColorStop(1, p.sky[1]); g.fillStyle = s; g.fillRect(0, 0, w, H);
    const n = p === PAL.malam, sx = w * (n ? .64 : .57), sy = hor * (n ? .42 : .55), R = rng(7);
    if (n) for (let i = 0; i < 90; i++) dot(g, R() * w, R() * hor * .9, .8 + R() * 1.8, 'rgba(255,255,235,' + (.4 + R() * .6) + ')');
    const r = g.createRadialGradient(sx, sy, 10, sx, sy, hor * 1.1); r.addColorStop(0, n ? 'rgba(255,248,210,.55)' : 'rgba(255,252,225,.95)'); r.addColorStop(.35, n ? 'rgba(200,215,255,.18)' : 'rgba(255,246,200,.4)'); r.addColorStop(1, 'rgba(255,246,200,0)'); g.fillStyle = r; g.fillRect(0, 0, w, H);
    dot(g, sx, sy, hor * .19, p.sun); if (n) { g.fillStyle = 'rgba(214,205,160,.55)'; [[-.06, -.04, .04], [.07, .05, .03], [.02, -.1, .022]].forEach(q => { el(g, sx + q[0] * hor, sy + q[1] * hor, q[2] * hor, q[2] * hor * .8); g.fill(); }); }
    p.far.forEach((c, k) => {
      g.fillStyle = c; const base = hor + 8, top = hor * (.45 + k * .13);
      for (let x = -40; x < w + 60; x += 66 - k * 8) { const y = top + Math.sin(x * .011 + k * 2) * hor * .1 + R() * hor * .12, rr = 48 + R() * 34; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.fillRect(x - 40, y, 90, base - y); }
      if (k === 2) return; g.fillStyle = p.far[k + 1]; g.globalAlpha = .5; for (let i = 0; i < 16; i++) { const x = R() * w; g.fillRect(x, hor * .5, 5 + k * 4, hor * .55); } g.globalAlpha = 1;
    });
  });
}
function frameLeaves(p, W, H) {
  return mk(W, H, (g) => {
    const d = [p.leaf[0], p.leaf[0], p.leaf[1]], R = rng(31), S = Math.min(W, H * 1.6) / 1200;
    const fan = (x, y, a0, a1, n, L) => { for (let i = 0; i < n; i++) leaf(g, x, y, L * (.75 + R() * .4) * S, 44 * S, a0 + (a1 - a0) * i / (n - 1), d[i % 3], i % 3 ? p.leaf[1] : p.leaf[0]); };
    fan(-10, -20, .05, 1.5, 8, 330); fan(W + 10, -20, 1.64, 3.1, 8, 330); fan(W * .24, -46, .5, 2.6, 6, 170); fan(W * .76, -46, .5, 2.6, 6, 170);
    fan(-30, H + 24, -1.4, -.1, 6, 260); fan(W + 30, H + 24, -3.04, -1.74, 6, 260);
  });
}

// ---- Tokoh. Titik nol di telapak kaki, tinggi sekitar 150 px. ----
const INK = '#2d2a3c', INK2 = '#45415c', PUTIH = '#f7f3ea', PUTIH2 = '#d9d4d4';
function eye(g, x, y, r, blink, lx, ly, iris) {
  if (blink) { g.strokeStyle = '#1c1a28'; g.lineWidth = r * .32; g.lineCap = 'round'; g.beginPath(); g.arc(x, y - r * .2, r * .75, .35, 2.8); g.stroke(); return; }
  dot(g, x, y, r, '#fff'); if (iris) dot(g, x + lx * r * .15, y + ly * r * .15, r * .84, iris); dot(g, x + lx * r * .25, y + ly * r * .25, r * (iris ? .5 : .62), '#1c1a28'); dot(g, x + lx * r * .2 - r * .2, y + ly * r * .2 - r * .25, r * .22, '#fff');
}
function limb(g, x1, y1, x2, y2, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2 + (y2 - y1) * .12, (y1 + y2) / 2, x2, y2); g.stroke(); }
// Lengan dan kaki yang meniru sendi pemain. a/l: [siku x,y, tangan x,y] kiri lalu kanan, dalam satuan panjang badan.
function realArms(g, o, x, y, w, c, hand) { if (!o.a) return false; [0, 1].forEach(i => { const k = i ? 1 : -1, S = 50, q = o.a, X = k * x, ex = X + q[i * 4] * S, ey = y + q[i * 4 + 1] * S, wx = X + q[i * 4 + 2] * S, wy = y + q[i * 4 + 3] * S; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(X, y); g.lineTo(ex, ey); g.lineTo(wx, wy); g.stroke(); dot(g, wx, wy, w * .62, hand || c); }); return true; }
function realLegs(g, o, x, y, w, c, foot) { if (!o.l) return false; [0, 1].forEach(i => { const k = i ? 1 : -1, S = 23, q = o.l, X = k * x, a = Math.min(y + q[i * 4 + 3] * S, -10); const ax = X + q[i * 4 + 2] * S; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(X, y); g.lineTo(X + q[i * 4] * S, Math.min(-14, y + q[i * 4 + 1] * S)); g.lineTo(ax, a); g.stroke(); g.fillStyle = foot; el(g, ax + k * 2, a + 4, w * .68, w * .38); g.fill(); }); return true; }
function basket(g, y, s, fill) {
  const f = Math.min(9, fill); const cols = ['#ee4a45', '#ffc933', '#7a2e70', '#7fd062', '#ff8fb6'];
  for (let i = 0; i < f; i++) dot(g, -20 * s + (i % 5) * 10 * s, y - (4 + (i > 4 ? 9 : 0) + (i % 2) * 3) * s, 8 * s, cols[i % 5]);
  g.fillStyle = '#b36d2c'; g.beginPath(); g.moveTo(-31 * s, y); g.lineTo(31 * s, y); g.lineTo(24 * s, y + 46 * s); g.quadraticCurveTo(0, y + 54 * s, -24 * s, y + 46 * s); g.fill();
  g.fillStyle = '#dd9a48'; g.beginPath(); g.moveTo(-31 * s, y); g.lineTo(12 * s, y); g.lineTo(9 * s, y + 50 * s); g.quadraticCurveTo(-10 * s, y + 52 * s, -24 * s, y + 46 * s); g.fill();
  g.strokeStyle = '#94551f'; g.lineWidth = 2.4 * s; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-29 * s + i * 1.6 * s, y + (9 + i * 11) * s); g.lineTo(29 * s - i * 1.6 * s, y + (9 + i * 11) * s); g.stroke(); } for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 12 * s, y); g.lineTo(i * 9.5 * s, y + 49 * s); g.stroke(); }
  g.fillStyle = '#f3bd6c'; g.beginPath(); g.rect(-34 * s, y - 5 * s, 68 * s, 9 * s); g.fill();
}
// o: {t fase lari, up tangan naik 0..1, duck 0..1, fill isi keranjang, lean}
function timoBack(g, o) {
  const s = Math.sin(o.t), d = o.duck || 0, up = o.up || 0; g.save(); g.scale(1 + d * .14, 1 - d * .42); g.rotate((o.lean || 0) * .16);
  const b = o.l ? 0 : Math.abs(Math.cos(o.t)) * 5;
  if (!realLegs(g, o, 18, -46, 25, INK, INK2)) [-1, 1].forEach(k => { const f = Math.max(0, k * s); limb(g, k * 18, -46 - b, k * 21, -10 - f * 22, 25, INK); g.fillStyle = INK2; el(g, k * 21, -6 - f * 22, 16, 9 + f * 3); g.fill(); });
  g.translate(0, -b);
  if (!o.a) [-1, 1].forEach(k => limb(g, k * 36, -94, k * (54 + up * 8), -66 - up * 84 + k * s * 12 * (1 - up), 19, INK));
  g.fillStyle = INK; el(g, 0, -80, 44, 48); g.fill(); g.save(); el(g, 0, -80, 44, 48); g.clip(); g.fillStyle = PUTIH2; g.fillRect(-60, -84, 120, 80); g.fillStyle = PUTIH; el(g, -10, -56, 46, 34); g.fill(); g.restore();
  g.fillStyle = INK; el(g, s * 3, -44, 6, 11); g.fill();
  [-1, 1].forEach(k => { g.fillStyle = PUTIH; el(g, k * 31, -158 + s * 2, 14, 18, k * .4); g.fill(); g.fillStyle = INK; el(g, k * 29, -153 + s * 2, 12, 16, k * .4); g.fill(); });
  g.fillStyle = INK; el(g, 0, -134, 39, 32); g.fill(); g.fillStyle = INK2; el(g, -12, -146, 19, 11, -.4); g.fill();
  g.fillStyle = '#e2413a'; g.beginPath(); g.ellipse(0, -108, 33, 10, 0, 0, TAU); g.fill(); leaf(g, 22, -106, 30, 9, .7 + s * .2, '#b82e30', '#e2413a');
  basket(g, -100, 1, o.fill || 0); realArms(g, o, 36, -94, 19, INK, INK2); g.restore();
}
function lalaBack(g, o) {
  const s = Math.sin(o.t), d = o.duck || 0, up = o.up || 0, A = '#a9683a', B = '#cf8d4c', C = '#eab56e'; g.save(); g.scale(1 + d * .14, 1 - d * .42); g.rotate((o.lean || 0) * .16);
  const b = o.l ? 0 : Math.abs(Math.cos(o.t)) * 5;
  if (!realLegs(g, o, 16, -44, 21, A, '#f0c896')) [-1, 1].forEach(k => { const f = Math.max(0, k * s); limb(g, k * 16, -44 - b, k * 19, -10 - f * 22, 21, A); g.fillStyle = '#f0c896'; el(g, k * 19, -6 - f * 22, 14, 8); g.fill(); });
  g.translate(0, -b); if (!o.a) [-1, 1].forEach(k => limb(g, k * 32, -92, k * (50 + up * 8), -64 - up * 84 + k * s * 12 * (1 - up), 16, '#f0c896'));
  g.save(); g.translate(0, -44); g.rotate(s * .16); for (let i = 7; i >= 0; i--) { const y = i * 9, w = 25 - i * 2.6; g.fillStyle = i % 2 ? B : A; g.beginPath(); g.moveTo(-w, y - 8); g.lineTo(w, y - 8); g.quadraticCurveTo(w * .7, y + 14, 0, y + 16); g.quadraticCurveTo(-w * .7, y + 14, -w, y - 8); g.fill(); } g.restore();
  g.fillStyle = A; el(g, 0, -80, 41, 46); g.fill(); g.save(); el(g, 0, -80, 41, 46); g.clip(); for (let r = 6; r >= 0; r--) for (let i = -3; i <= 3; i++) { const x = i * 21 + (r % 2) * 10, y = -118 + r * 14; g.fillStyle = x < 4 ? B : A; g.strokeStyle = '#85492a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 12, y - 10); g.lineTo(x + 12, y - 10); g.quadraticCurveTo(x + 10, y + 8, x, y + 12); g.quadraticCurveTo(x - 10, y + 8, x - 12, y - 10); g.fill(); g.stroke(); } g.restore();
  [-1, 1].forEach(k => { g.fillStyle = '#f0c896'; el(g, k * 30, -132, 9, 12, k * .4); g.fill(); }); g.fillStyle = A; el(g, 0, -136, 33, 29); g.fill(); g.save(); el(g, 0, -136, 33, 29); g.clip(); for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const x = i * 18 + (r % 2) * 9, y = -158 + r * 13; g.fillStyle = x < 2 ? C : B; g.strokeStyle = '#85492a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 10, 0, Math.PI); g.lineTo(x, y - 6); g.closePath(); g.fill(); g.stroke(); } g.restore();
  g.fillStyle = '#1f9fa3'; el(g, 0, -110, 30, 9); g.fill(); leaf(g, -20, -108, 30, 9, 2.4 - s * .2, '#14787f', '#1f9fa3');
  basket(g, -100, .92, o.fill || 0); realArms(g, o, 32, -92, 16, '#f0c896', '#e5b985'); g.restore();
}
// Tampak depan. o: {t waktu, e tenaga joget, up, blink, look}
function sway(g, o) { if (o.a) { g.rotate((o.tilt || 0) * .5); return; } const e = o.e || 0, b = Math.abs(Math.sin(o.t * 6)) * e; g.translate(0, -b * 20); g.rotate(Math.sin(o.t * 6) * .13 * e); g.scale(1 + b * .03, 1 - b * .03 + Math.sin(o.t * 2.4) * .012); }
function arms(g, o, x, y, w, c, hand) { const e = o.e || 0; [-1, 1].forEach(k => { const u = Math.max(o.up || 0, e * (.5 + .5 * Math.sin(o.t * 6 + k * 1.5))), wx = (o.up || 0) > .5 ? Math.sin(o.t * 10) * 9 : 0; const hx = k * (x + 20 + u * 6) + wx, hy = y + 34 - u * 88; limb(g, k * x, y, hx, hy, w, c); if (hand) dot(g, hx, hy, w * .55, hand); }); }
function smile(g, x, y, r, open) { g.lineCap = 'round'; if (open) { g.fillStyle = '#8c2b36'; g.beginPath(); g.arc(x, y, r, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#ff8c8c'; el(g, x, y + r * .7, r * .55, r * .3); g.fill(); } else { g.strokeStyle = '#1c1a28'; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y - 3, r, .4, 2.74); g.stroke(); } }
function timoFront(g, o) {
  g.save(); sway(g, o); if (!realLegs(g, o, 19, -44, 26, INK, INK2)) [-1, 1].forEach(k => { limb(g, k * 19, -44, k * 21, -11, 26, INK); g.fillStyle = INK2; el(g, k * 22, -6, 18, 10); g.fill(); });
  g.fillStyle = PUTIH2; el(g, 0, -62, 49, 44); g.fill(); g.fillStyle = PUTIH; el(g, -7, -64, 43, 41); g.fill(); g.fillStyle = INK; g.beginPath(); g.ellipse(0, -92, 43, 26, 0, 0, TAU); g.fill();
  if (!o.a) arms(g, o, 36, -92, 20, INK, INK2);
  [-1, 1].forEach(k => { g.fillStyle = PUTIH; el(g, k * 43, -174, 17, 22, k * .45); g.fill(); g.fillStyle = INK; el(g, k * 41, -169, 14, 19, k * .45); g.fill(); g.fillStyle = '#c98a94'; el(g, k * 42, -168, 7, 11, k * .45); g.fill(); });
  g.fillStyle = '#b82e30'; el(g, 0, -103, 36, 12); g.fill(); g.fillStyle = '#e2413a'; el(g, -3, -105, 34, 10); g.fill(); leaf(g, 6, -100, 32, 10, 1.1, '#b82e30', '#e2413a');
  g.fillStyle = INK; el(g, 0, -146, 53, 43); g.fill(); g.fillStyle = INK2; el(g, -17, -166, 25, 13, -.4); g.fill();
  eye(g, -23, -150, 13, o.blink, o.look || 0, 0); eye(g, 23, -150, 13, o.blink, o.look || 0, 0); g.fillStyle = '#e88a94'; g.globalAlpha = .6; el(g, -37, -131, 9, 6); g.fill(); el(g, 37, -131, 9, 6); g.fill(); g.globalAlpha = 1;
  smile(g, 0, -119, 12, (o.e || 0) > .25 || o.up); g.fillStyle = INK; g.beginPath(); g.moveTo(-18, -150); g.quadraticCurveTo(-20, -122, -11, -116); g.quadraticCurveTo(0, -108, 12, -117); g.quadraticCurveTo(20, -124, 18, -150); g.fill(); g.fillStyle = INK2; el(g, 0, -121, 13, 8); g.fill(); dot(g, -5, -120, 2.6, '#1c1a28'); dot(g, 5, -120, 2.6, '#1c1a28'); g.fillStyle = '#6a6586'; el(g, -7, -139, 5, 9, .1); g.fill(); realArms(g, o, 36, -92, 20, INK, INK2); g.restore();
}
function lalaFront(g, o) {
  const A = '#a9683a', B = '#cf8d4c', C = '#eab56e', K = '#f6d7ab'; g.save(); sway(g, o);
  g.save(); g.translate(30, -30); g.rotate(-.9 + Math.sin(o.t * 3) * .1); for (let i = 6; i >= 0; i--) { g.fillStyle = i % 2 ? B : A; el(g, 0, i * 10 + 6, 19 - i * 2.2, 13); g.fill(); } g.restore();
  if (!realLegs(g, o, 16, -42, 22, K, '#e5b985')) [-1, 1].forEach(k => { limb(g, k * 16, -42, k * 19, -11, 22, K); g.fillStyle = '#e5b985'; el(g, k * 20, -6, 16, 9); g.fill(); });
  g.fillStyle = A; el(g, 0, -68, 45, 46); g.fill(); g.fillStyle = K; el(g, 0, -62, 30, 38); g.fill(); g.strokeStyle = '#e0b27c'; g.lineWidth = 3; [-76, -62, -48].forEach(y => { g.beginPath(); g.moveTo(-16, y); g.quadraticCurveTo(0, y + 6, 16, y); g.stroke(); });
  if (!o.a) arms(g, o, 32, -88, 17, K, '#e5b985'); g.fillStyle = '#14787f'; el(g, 0, -103, 32, 11); g.fill(); g.fillStyle = '#1f9fa3'; el(g, -3, -105, 30, 9); g.fill(); leaf(g, -6, -100, 30, 9, 1.9, '#14787f', '#1f9fa3');
  [-1, 1].forEach(k => { g.fillStyle = '#e5b985'; el(g, k * 43, -138, 11, 15, k * .3); g.fill(); }); g.fillStyle = K; el(g, 0, -138, 43, 36); g.fill();
  g.save(); g.beginPath(); g.ellipse(0, -138, 45, 39, 0, Math.PI + .28, -.28); g.quadraticCurveTo(0, -176, -43, -149); g.clip(); for (let r = 0; r < 4; r++) for (let i = -3; i <= 3; i++) { const x = i * 18 + (r % 2) * 9, y = -182 + r * 11; g.fillStyle = x < 2 ? C : B; g.strokeStyle = '#85492a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 11, 0, Math.PI); g.lineTo(x, y - 9); g.closePath(); g.fill(); g.stroke(); } g.restore();
  eye(g, -20, -138, 11, o.blink, o.look || 0, 0); eye(g, 20, -138, 11, o.blink, o.look || 0, 0); g.fillStyle = '#f09a8a'; g.globalAlpha = .7; el(g, -31, -123, 8, 5); g.fill(); el(g, 31, -123, 8, 5); g.fill(); g.globalAlpha = 1;
  g.fillStyle = '#eec08c'; el(g, 0, -122, 12, 12); g.fill(); g.fillStyle = '#4a2c28'; el(g, 0, -124, 7, 5); g.fill(); smile(g, 0, -112, 8, (o.e || 0) > .25 || o.up); realArms(g, o, 32, -88, 17, K, '#e5b985'); g.restore();
}
function otiFront(g, o) { // bayi orangutan
  const A = '#e2702a', B = '#b54e1c', K = '#f3c39a'; g.save(); sway(g, o); [-1, 1].forEach(k => { limb(g, k * 16, -34, k * 24, -10, 20, A); g.fillStyle = '#8a5b48'; el(g, k * 27, -6, 15, 8); g.fill(); });
  g.fillStyle = B; el(g, 3, -58, 38, 40); g.fill(); g.fillStyle = A; el(g, -3, -60, 35, 38); g.fill(); arms(g, o, 30, -78, 17, A, '#8a5b48');
  g.strokeStyle = A; g.lineWidth = 8; g.lineCap = 'round'; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 6, -146); g.quadraticCurveTo(i * 9, -172, i * 13, -178 + Math.abs(i) * 5); g.stroke(); }
  [-1, 1].forEach(k => dot(g, k * 42, -118, 11, '#d99a72')); g.fillStyle = A; el(g, 0, -120, 42, 38); g.fill(); g.fillStyle = K; el(g, -14, -124, 19, 19); g.fill(); el(g, 14, -124, 19, 19); g.fill(); el(g, 0, -103, 25, 18); g.fill();
  eye(g, -14, -123, 10, o.blink, o.look || 0, 0); eye(g, 14, -123, 10, o.blink, o.look || 0, 0); dot(g, -4, -108, 2.4, '#7a4632'); dot(g, 4, -108, 2.4, '#7a4632'); if (o.sad) { g.strokeStyle = '#1c1a28'; g.lineWidth = 3.5; g.beginPath(); g.arc(0, -91, 7, 3.6, 5.8); g.stroke(); } else smile(g, 0, -101, 9, 1); g.restore();
}
function gempiFront(g, o) { // anak gajah
  const A = '#8fa3b8', B = '#6b8099', C = '#b6c6d4'; g.save(); sway(g, o); [-1, 1].forEach(k => { limb(g, k * 26, -46, k * 28, -16, 36, k > 0 ? B : A); g.fillStyle = '#f6ead8'; [-9, 0, 9].forEach(x => { el(g, k * 28 + x, -4, 5, 4); g.fill(); }); });
  g.fillStyle = B; el(g, 3, -76, 58, 50); g.fill(); g.fillStyle = A; el(g, -4, -78, 54, 48); g.fill();
  const f = Math.sin(o.t * 4) * .12 * (1 + (o.e || 0)); [-1, 1].forEach(k => { g.save(); g.translate(k * 38, -146); g.rotate(k * f); g.fillStyle = B; el(g, k * 28, 4, 36, 41, k * .2); g.fill(); g.fillStyle = '#e3a9ad'; el(g, k * 27, 5, 25, 30, k * .2); g.fill(); g.restore(); });
  g.fillStyle = A; el(g, 0, -142, 49, 43); g.fill(); g.fillStyle = C; el(g, -13, -166, 24, 12, -.3); g.fill(); g.strokeStyle = B; g.lineWidth = 5; g.lineCap = 'round'; [-6, 0, 6].forEach(x => { g.beginPath(); g.moveTo(x, -182); g.lineTo(x * 1.8, -196); g.stroke(); });
  eye(g, -23, -146, 11, o.blink, o.look || 0, 0); eye(g, 23, -146, 11, o.blink, o.look || 0, 0); g.fillStyle = '#ef9aa0'; g.globalAlpha = .7; el(g, -34, -128, 9, 6); g.fill(); el(g, 34, -128, 9, 6); g.fill(); g.globalAlpha = 1;
  if (!o.sad) smile(g, 13, -115, 9, 1); const u = o.sad ? 0 : Math.max(o.up || 0, (o.e || 0)) * 1; g.strokeStyle = B; g.lineWidth = 25; g.beginPath(); g.moveTo(0, -128); g.quadraticCurveTo(-2, -88, 20 + u * 26, -88 - u * 62); g.stroke(); g.strokeStyle = A; g.lineWidth = 20; g.beginPath(); g.moveTo(-2, -130); g.quadraticCurveTo(-4, -91, 18 + u * 26, -90 - u * 62); g.stroke(); g.restore();
}
function tataFront(g, o) { // tarsius
  const A = '#b98d62', B = '#8f6643', K = '#ead0a6'; g.save(); sway(g, o); g.strokeStyle = B; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, -20); g.bezierCurveTo(74, -6, 70, -70, 88, -84); g.stroke(); dot(g, 88, -86, 9, B);
  [-1, 1].forEach(k => { limb(g, k * 14, -30, k * 22, -8, 15, B); g.fillStyle = K; el(g, k * 26, -5, 14, 6); g.fill(); }); g.fillStyle = A; el(g, 0, -44, 27, 32); g.fill(); g.fillStyle = K; el(g, 0, -40, 16, 24); g.fill(); arms(g, o, 22, -58, 11, B, K);
  [-1, 1].forEach(k => { g.fillStyle = B; el(g, k * 36, -134, 15, 26, k * .5); g.fill(); g.fillStyle = '#eab7a0'; el(g, k * 35, -132, 9, 19, k * .5); g.fill(); }); g.fillStyle = A; el(g, 0, -104, 43, 35); g.fill(); g.fillStyle = K; el(g, 0, -86, 17, 13); g.fill();
  eye(g, -20, -106, 21, o.blink || o.sad, o.look || 0, 0, '#f2a51f'); eye(g, 20, -106, 21, o.blink || o.sad, o.look || 0, 0, '#f2a51f'); g.fillStyle = '#5a3a2c'; el(g, 0, -92, 5, 4); g.fill(); if (!o.sad) smile(g, 0, -84, 7, 1); g.restore();
}
function rangko(g, o) { // burung rangkong pemandu
  const f = Math.sin(o.t * 9); g.save(); g.translate(0, Math.sin(o.t * 2.4) * 6); g.fillStyle = PUTIH; g.beginPath(); g.moveTo(-32, 8); g.lineTo(-86, 26); g.lineTo(-82, 44); g.lineTo(-22, 26); g.fill(); g.fillStyle = INK; g.fillRect(-72, 20, 14, 20);
  g.fillStyle = '#1f1d2b'; g.save(); g.translate(-4, -4); g.rotate(-.5 - f * .5); el(g, -14, -34, 18, 46, -.3); g.fill(); g.restore(); g.fillStyle = INK; el(g, 0, 8, 42, 29, -.15); g.fill(); g.fillStyle = PUTIH; el(g, 0, 24, 26, 12, -.1); g.fill();
  g.fillStyle = INK2; g.save(); g.translate(-2, 0); g.rotate(f * .55); el(g, -16, -30, 19, 46, -.35); g.fill(); g.restore(); g.fillStyle = PUTIH; el(g, 32, -14, 17, 19, .5); g.fill(); dot(g, 38, -32, 23, INK);
  g.fillStyle = '#f0a020'; g.beginPath(); g.moveTo(52, -44); g.quadraticCurveTo(104, -46, 114, -8); g.quadraticCurveTo(84, -26, 54, -20); g.fill(); g.fillStyle = '#ffd24d'; g.beginPath(); g.moveTo(52, -44); g.quadraticCurveTo(100, -44, 113, -10); g.quadraticCurveTo(84, -34, 52, -34); g.fill(); g.fillStyle = '#e2413a'; g.beginPath(); g.moveTo(40, -52); g.quadraticCurveTo(66, -76, 92, -58); g.quadraticCurveTo(82, -44, 54, -44); g.fill(); g.fillStyle = '#ff8a5c'; el(g, 62, -58, 14, 5, -.1); g.fill();
  eye(g, 42, -35, 9, o.blink, .6, 0); g.restore();
}
function raft(g) { g.fillStyle = 'rgba(255,255,255,.55)'; el(g, 0, 16, 112, 17); g.fill(); for (let i = -3; i <= 3; i++) { g.fillStyle = '#8c5a34'; g.beginPath(); g.ellipse(i * 27, 8, 15, 19, 0, 0, TAU); g.fill(); g.fillStyle = '#c98c55'; g.fillRect(i * 27 - 14, -26, 28, 32); g.fillStyle = '#e6b57c'; g.fillRect(i * 27 - 14, -26, 9, 32); g.fillStyle = '#f0cb95'; el(g, i * 27, 7, 13, 13); g.fill(); g.strokeStyle = '#b47a48'; g.lineWidth = 3; el(g, i * 27, 7, 6, 6); g.stroke(); } g.fillStyle = '#7f9a44'; g.fillRect(-98, -18, 196, 7); }
const FRONT = { timo: timoFront, lala: lalaFront, oti: otiFront, gempi: gempiFront, tata: tataFront };
