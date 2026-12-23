// Рисунки огорода. Клетка — единица длины, все фигуры рисуются кодом.
import { sprite } from './play.js';
import { random } from './rng.js';
import { COLS, ROWS } from './rules.js';

const INK = '#1d3b2a', TAU = Math.PI * 2;
const o = (c, x, y, a, b = a, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); };
const fill = (c, color) => { c.fillStyle = color; c.fill(); };
const both = (c, color, w = 0.05) => { c.lineWidth = w; c.strokeStyle = INK; c.stroke(); fill(c, color); };
const leaf = (c, x, y, a, l, w, color) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -w, l, 0); c.quadraticCurveTo(l * 0.5, w, 0, 0); both(c, color, 0.045); c.restore(); };
function eyes(c, x, y, gap, r, look = 0, lid = 0) { for (const s of [-1, 1]) { o(c, x + s * gap, y, r, r * 1.15); fill(c, '#fff'); o(c, x + s * gap + Math.cos(look) * r * 0.35, y + Math.sin(look) * r * 0.35, r * 0.55); fill(c, INK); if (lid) { c.beginPath(); c.arc(x + s * gap, y, r * 1.1, Math.PI, 0); fill(c, lid); } } }

/** Земля одной картинкой. turn — поле лежит боком. */
export function ground(map, path, size, k, turn) {
  const w = (turn ? ROWS : COLS) * size, h = (turn ? COLS : ROWS) * size, put = (x, y) => (turn ? [y, x] : [x, y]);
  return sprite(w, h, (c) => {
    c.scale(size, size);
    const r = random(map.name);
    c.beginPath(); c.roundRect(0, 0, w / size, h / size, 0.42); c.clip();
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) { const [u, v] = put(x, y); c.fillStyle = (x + y) & 1 ? '#8fd957' : '#82cf4b'; c.fillRect(u, v, 1.02, 1.02); }
    const line = (lw, color) => { c.beginPath(); map.way.forEach(([x, y], i) => { const [u, v] = put(x + 0.5, y + 0.5); if (i) c.lineTo(u, v); else c.moveTo(u, v); }); c.lineJoin = 'round'; c.lineCap = 'butt'; c.lineWidth = lw; c.strokeStyle = color; c.stroke(); };
    c.save(); c.translate(0, 0.07); line(0.98, '#4f9a2c'); c.restore();
    line(0.94, '#c98d4b'); line(0.82, '#f1c27a'); line(0.5, '#f7d092');
    for (let i = 0; i < 90; i++) { const [x, y] = path.at(r() * path.long), [u, v] = put(x + 0.5 + r.range(-0.32, 0.32), y + 0.5 + r.range(-0.32, 0.32)); o(c, u, v, r.range(0.02, 0.05), 0.025); fill(c, r.chance(0.5) ? '#d9a35c' : '#fff0c9'); }
    for (const [x, y] of map.ponds) { const [u, v] = put(x + 0.5, y + 0.5); o(c, u, v + 0.05, 0.46, 0.42); fill(c, '#4f9a2c'); o(c, u, v, 0.44, 0.39); fill(c, '#2f9fe0'); o(c, u, v + 0.05, 0.37, 0.3); fill(c, '#55c0f5'); o(c, u - 0.12, v - 0.06, 0.13, 0.09); fill(c, '#3fb36a'); o(c, u + 0.15, v + 0.12, 0.1, 0.07); fill(c, '#3fb36a'); o(c, u - 0.1, v - 0.09, 0.05); fill(c, '#ff8fc0'); }
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) { if (path.cells.has(`${x},${y}`) || map.ponds.some((p) => p[0] === x && p[1] === y)) continue; const [u, v] = put(x, y), q = r(); const a = u + r.range(0.2, 0.8), b = v + r.range(0.2, 0.8); if (q < 0.16) { const col = r.pick(['#fff', '#ff8fc0', '#ffd23f', '#c9a4ff']); for (let i = 0; i < 5; i++) { o(c, a + Math.cos(i * 1.257) * 0.055, b + Math.sin(i * 1.257) * 0.055, 0.042); fill(c, col); } o(c, a, b, 0.034); fill(c, col === '#ffd23f' ? '#fff' : '#ffb800'); } else if (q < 0.6) { c.strokeStyle = '#5fb234'; c.lineWidth = 0.035; c.lineCap = 'round'; c.beginPath(); for (const d of [-0.06, 0, 0.06]) { c.moveTo(a + d, b); c.lineTo(a + d * 1.8, b - 0.13 + Math.abs(d)); } c.stroke(); } }
  }, k);
}
/** Корзина с урожаем в конце дороги. */
export function basket(c, now, hurt) {
  c.save(); if (hurt > 0) c.translate(Math.sin(now * 60) * 0.06 * hurt, 0);
  o(c, 0, 0.36, 0.55, 0.13); fill(c, '#0003');
  for (const [x, y, r, col] of [[-0.24, -0.12, 0.2, '#ff5a4d'], [0.22, -0.14, 0.2, '#ff9d2e'], [0, -0.24, 0.21, '#ff5a4d'], [0.02, -0.08, 0.17, '#ffd23f']]) { o(c, x, y, r); both(c, col); }
  leaf(c, 0, -0.42, -0.7, 0.24, 0.09, '#3fb36a'); leaf(c, 0, -0.42, -2.4, 0.24, 0.09, '#3fb36a');
  c.beginPath(); c.moveTo(-0.48, -0.06); c.lineTo(0.48, -0.06); c.lineTo(0.36, 0.38); c.lineTo(-0.36, 0.38); c.closePath(); c.lineJoin = 'round'; both(c, '#c57a35', 0.07);
  c.strokeStyle = '#8f5220'; c.lineWidth = 0.045; c.beginPath(); for (const y of [0.09, 0.23]) { c.moveTo(-0.42 + y * 0.2, y); c.lineTo(0.42 - y * 0.2, y); } c.stroke();
  c.beginPath(); c.roundRect(-0.52, -0.12, 1.04, 0.13, 0.06); both(c, '#e39a4d'); c.restore();
}

/** Овощ в центре клетки. a — куда смотрит, kick — от 1 до 0 после выстрела. */
export function plant(c, kind, level, a, kick, now, seed = 0) {
  const sway = Math.sin(now * 2.2 + seed) * 0.04, s = 0.86 + level * 0.09;
  o(c, 0, 0.32, 0.36 * s, 0.1); fill(c, '#0000002e');
  c.save(); c.translate(0, 0.3); c.scale(s, s); c.translate(0, -0.3);
  if (level) { o(c, 0, 0.3, 0.42, 0.13); c.lineWidth = 0.05; c.strokeStyle = level > 1 ? '#ffd23f' : '#fff'; c.stroke(); }
  const flip = Math.cos(a) < 0 ? -1 : 1;
  if (kind === 'pea') {
    for (const [q, l] of [[2.75, 0.36], [0.4, 0.36], [2.2, 0.26]]) leaf(c, 0, 0.3, -Math.PI + q + Math.PI, l, 0.13, '#2f9e4f');
    c.strokeStyle = INK; c.lineWidth = 0.15; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0.3); c.quadraticCurveTo(sway * 3, 0.1, sway, -0.06); c.stroke(); c.strokeStyle = '#3fb35a'; c.lineWidth = 0.09; c.stroke();
    c.translate(sway - Math.cos(a) * kick * 0.12, -0.12 - Math.sin(a) * kick * 0.1);
    c.save(); c.rotate(a); if (flip < 0) c.scale(1, -1);
    for (const d of level > 1 ? [-0.12, 0.12] : [0]) { c.beginPath(); c.roundRect(0.1, d - 0.1, 0.3, 0.2, 0.06); both(c, '#4fc466'); o(c, 0.4, d, 0.05, 0.13); both(c, '#2a7f41'); }
    o(c, 0, 0, 0.27); both(c, '#66d873'); o(c, -0.06, -0.12, 0.1, 0.06, -0.4); fill(c, '#a9f0a0');
    c.restore(); eyes(c, Math.cos(a) * 0.08, -0.05, 0.095, 0.07, a);
    if (level) leaf(c, -Math.cos(a) * 0.18, -0.16, flip < 0 ? -0.5 : -2.6, 0.24, 0.08, '#2f9e4f');
  } else if (kind === 'mint') {
    const n = 6 + level * 2, g = 1 + kick * 0.16;
    for (let i = 0; i < n; i++) leaf(c, 0, 0.05, (i / n) * TAU + sway, 0.4 * g, 0.15, i % 2 ? '#2fc7a4' : '#54e0bd');
    for (let i = 0; i < 5; i++) leaf(c, 0, 0, (i / 5) * TAU + 0.4 - sway, 0.25 * g, 0.11, '#9df5dc');
    o(c, 0, 0, 0.16); both(c, '#eafffa'); eyes(c, 0, -0.01, 0.065, 0.05, a);
  } else if (kind === 'melon') {
    leaf(c, 0, 0.28, -0.35, 0.46, 0.16, '#2f9e4f'); leaf(c, 0, 0.28, -2.8, 0.46, 0.16, '#2f9e4f');
    const q = kick * 0.24; c.translate(0, -q * 0.6); c.rotate(sway + flip * q);
    o(c, 0, 0, 0.36, 0.33 + q * 0.2); both(c, '#3bb35c'); c.save(); o(c, 0, 0, 0.36, 0.33 + q * 0.2); c.clip(); c.strokeStyle = '#1f7a45'; c.lineWidth = 0.075; for (const x of [-0.27, -0.1, 0.1, 0.27]) { c.beginPath(); c.moveTo(x * 0.4, -0.36); c.quadraticCurveTo(x * 1.9, 0, x * 0.4, 0.4); c.stroke(); } c.restore();
    c.beginPath(); c.arc(0, 0.09, 0.13, 0.1, Math.PI - 0.1); c.closePath(); both(c, '#ff5a6e', 0.04); eyes(c, 0, -0.06, 0.12, 0.08, a, level > 1 ? '#1f7a45' : 0);
    c.strokeStyle = '#2f9e4f'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(0, -0.33); c.quadraticCurveTo(0.02, -0.46, 0.13, -0.44); c.stroke();
  } else if (kind === 'pepper') {
    c.rotate(sway); c.translate(Math.cos(a) * kick * 0.03, 0);
    c.beginPath(); c.moveTo(-0.25, -0.18); c.bezierCurveTo(-0.33, 0.12, -0.2, 0.36, 0.05, 0.4); c.bezierCurveTo(0.2, 0.42, 0.24, 0.32, 0.16, 0.3); c.bezierCurveTo(0.26, 0.18, 0.32, -0.02, 0.25, -0.18); c.quadraticCurveTo(0, -0.34, -0.25, -0.18); both(c, ['#ff4d3d', '#ff3a2e', '#e3172f'][level]);
    c.beginPath(); c.moveTo(-0.15, -0.12); c.quadraticCurveTo(-0.2, 0.08, -0.11, 0.2); c.strokeStyle = '#ffb0a0'; c.lineWidth = 0.06; c.stroke();
    leaf(c, 0, -0.26, -0.5, 0.26, 0.1, '#3fb35a'); leaf(c, 0, -0.26, -2.64, 0.26, 0.1, '#3fb35a'); c.strokeStyle = '#2f9e4f'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(0, -0.26); c.lineTo(0.04, -0.43); c.stroke();
    eyes(c, 0.02, -0.04, 0.1, 0.075, a); c.strokeStyle = INK; c.lineWidth = 0.04; c.beginPath(); c.moveTo(-0.17, -0.16); c.lineTo(-0.03, -0.1); c.moveTo(0.21, -0.16); c.lineTo(0.07, -0.1); c.stroke(); o(c, 0.02, 0.12, 0.06, 0.045); fill(c, INK);
  } else {
    c.strokeStyle = INK; c.lineWidth = 0.13; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0.32); c.lineTo(sway, 0); c.stroke(); c.strokeStyle = '#3fb35a'; c.lineWidth = 0.075; c.stroke(); leaf(c, 0, 0.26, -0.4, 0.34, 0.11, '#2f9e4f'); leaf(c, 0, 0.26, -2.74, 0.34, 0.11, '#2f9e4f');
    c.translate(sway, -0.1); const n = 10 + level * 2, g = 1 + kick * 0.15; for (let i = 0; i < n; i++) leaf(c, 0, 0, (i / n) * TAU + now * 0.25, 0.37 * g, 0.1, i % 2 ? '#ffd23f' : '#ffb01f');
    o(c, 0, 0, 0.19); both(c, '#a5622a'); eyes(c, 0, -0.03, 0.07, 0.05, 1.4); c.strokeStyle = INK; c.lineWidth = 0.03; c.beginPath(); c.arc(0, 0.03, 0.07, 0.3, 2.84); c.stroke();
  }
  c.restore();
}

/** Жук. Смотрит вправо, если dx не меньше нуля. */
export function bug(c, b, now) {
  const { kind, beat } = b, hit = now - b.hit < 0.07, tint = (x) => (hit ? '#fff' : x), step = Math.sin(beat), cold = b.chill > 0;
  o(c, 0, 0.26, b.k.r * 1.05, 0.09); fill(c, '#0000002e');
  c.save(); if (b.dx < 0) c.scale(-1, 1);
  const legs = (xs, y, l) => { c.strokeStyle = INK; c.lineWidth = 0.05; c.lineCap = 'round'; c.beginPath(); xs.forEach((x, i) => { const q = Math.sin(beat * 1.6 + i * 2.1) * 0.07; c.moveTo(x, y); c.lineTo(x + q, y + l); }); c.stroke(); };
  const horns = (x, y) => { c.strokeStyle = INK; c.lineWidth = 0.04; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 0.04, y - 0.16, x + 0.14, y - 0.17 + step * 0.02); c.moveTo(x - 0.06, y); c.quadraticCurveTo(x - 0.06, y - 0.16, x + 0.02, y - 0.2 - step * 0.02); c.stroke(); };
  if (kind === 'worm') { for (let i = 3; i >= 0; i--) { o(c, 0.2 - i * 0.16, 0.1 - Math.max(0, Math.sin(beat + i * 1.2)) * 0.1, 0.15 - i * 0.012); both(c, tint(i % 2 ? '#ff9ac4' : '#ff6fa8'), 0.045); } const y = 0.1 - Math.max(0, step) * 0.1; horns(0.22, y - 0.12); eyes(c, 0.25, y - 0.03, 0.05, 0.045); } else if (kind === 'ant') { legs([-0.1, 0, 0.1], 0.1, 0.17); o(c, -0.17, 0.05, 0.13, 0.11); both(c, tint('#b5442c'), 0.045); o(c, 0, 0.08, 0.08); both(c, tint('#d95b3a'), 0.045); o(c, 0.16, 0.03, 0.12); both(c, tint('#d95b3a'), 0.045); horns(0.18, -0.07); eyes(c, 0.19, 0.01, 0.045, 0.04); } else if (kind === 'beetle') { legs([-0.17, 0, 0.16], 0.12, 0.17); o(c, 0.24, 0.07, 0.13); both(c, tint('#2f4a7a')); eyes(c, 0.28, 0.03, 0.045, 0.042); c.beginPath(); c.arc(-0.02, 0.15, 0.31, Math.PI, 0); c.closePath(); both(c, tint('#3f7be0')); c.beginPath(); c.arc(-0.06, 0.08, 0.17, Math.PI * 1.1, Math.PI * 1.5); c.strokeStyle = '#b5d3ff'; c.lineWidth = 0.05; c.stroke(); o(c, 0.06, 0, 0.05); fill(c, '#23499c'); o(c, -0.15, 0.06, 0.045); fill(c, '#23499c'); } else if (kind === 'snail') { const q = Math.abs(step) * 0.03; c.beginPath(); c.moveTo(-0.38 - q, 0.27); c.quadraticCurveTo(0, 0.1, 0.2, 0.12); c.quadraticCurveTo(0.24, -0.12, 0.34, -0.1); c.quadraticCurveTo(0.46, -0.06, 0.4 + q, 0.27); c.closePath(); both(c, tint('#ffe08a')); o(c, -0.05, 0, 0.27); both(c, tint('#a45cd6')); c.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.5, r = 0.02 + i * 0.0082; c.lineTo(-0.05 + Math.cos(a) * r, Math.sin(a) * r); } c.strokeStyle = '#e5b8ff'; c.lineWidth = 0.05; c.stroke(); horns(0.35, -0.08); eyes(c, 0.35, 0, 0.05, 0.04); } else if (kind === 'bee') { c.translate(0, -0.14 + Math.sin(beat * 0.8) * 0.06); for (const [x, r] of [[-0.08, -0.5], [0.05, 0.4]]) { o(c, x, -0.18, 0.09, 0.17 + Math.sin(now * 60) * 0.03, r); c.lineWidth = 0.035; c.strokeStyle = INK; c.stroke(); fill(c, '#e4f8ffd0'); } o(c, 0, 0, 0.26, 0.19); both(c, tint('#ffd23f')); c.save(); o(c, 0, 0, 0.26, 0.19); c.clip(); c.fillStyle = INK; c.fillRect(-0.13, -0.2, 0.08, 0.4); c.fillRect(0.02, -0.2, 0.08, 0.4); c.restore(); eyes(c, 0.19, -0.03, 0.045, 0.045); } else {
    legs([-0.3, -0.12, 0.1, 0.28], 0.2, 0.17); o(c, 0.38, 0.05, 0.2); both(c, tint('#5c2370'), 0.06); eyes(c, 0.43, 0, 0.075, 0.065, 0, '#5c2370'); c.beginPath(); c.arc(-0.04, 0.22, 0.48, Math.PI, 0); c.closePath(); both(c, tint('#d62f6a'), 0.06); c.strokeStyle = INK; c.lineWidth = 0.045; c.beginPath(); c.moveTo(-0.04, 0.22); c.quadraticCurveTo(0.03, 0, -0.04, -0.25); c.stroke(); for (const [x, y, r] of [[-0.28, 0.05, 0.075], [-0.14, -0.1, 0.06], [0.16, -0.06, 0.07], [0.27, 0.1, 0.06]]) { o(c, x, y, r); fill(c, '#ffd23f'); }
    c.beginPath(); for (const [x, y] of [[0.24, -0.13], [0.22, -0.36], [0.32, -0.25], [0.39, -0.41], [0.46, -0.25], [0.56, -0.35], [0.53, -0.12]]) c.lineTo(x, y); c.closePath(); c.lineJoin = 'round'; both(c, '#ffd23f'); }
  c.restore();
  if (cold) { c.globalAlpha = 0.45; o(c, 0, 0.05, b.k.r * 1.15); fill(c, '#8ff3e4'); c.globalAlpha = 1; }
  if (b.hp < b.max) { const w = 0.3 + b.k.r * 0.8, y = -b.k.r - (kind === 'king' ? 0.2 : 0.22); c.beginPath(); c.roundRect(-w / 2 - 0.03, y - 0.03, w + 0.06, 0.13, 0.06); fill(c, INK); c.beginPath(); c.roundRect(-w / 2, y, Math.max(0.05, w * (b.hp / b.max)), 0.07, 0.035); fill(c, b.hp / b.max > 0.5 ? '#7ff06a' : b.hp / b.max > 0.25 ? '#ffd23f' : '#ff5a4d'); }
}
export function shot(c, q) {
  if (q.kind === 'pea') { o(c, 0, 0, 0.09 + q.level * 0.015); both(c, '#8ff07a', 0.04); return; }
  c.rotate(q.turn); o(c, 0, 0, 0.17 + q.level * 0.02); both(c, '#3bb35c'); c.strokeStyle = '#1f7a45'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(-0.06, -0.15); c.lineTo(-0.06, 0.15); c.moveTo(0.07, -0.15); c.lineTo(0.07, 0.15); c.stroke();
}
