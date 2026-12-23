import { $, $$, icon } from './kit.js';
import { field, MAPS, PLANTS, COLS, ROWS } from './rules.js';
import { ground, basket, plant, bug, shot } from './art.js';
import { surface, loop, sparks, screen, clear, covered, saves, away, buzz } from './play.js';
import { hud } from './hud.js';
import { tone, noise, chord } from './sound.js';

const canvas = $('canvas'), s = surface(canvas), fx = sparks(300), save = saves('garden', { stars: [0, 0, 0] });
let g = field(0), mode = 'menu', view, soil, pick = null, chosen = null, over = null, words = [], hurt = 0, rings = [], fast = false;

function layout() {
  const turn = s.w > s.h, c = turn ? ROWS : COLS, r = turn ? COLS : ROWS, area = turn ? { x: 12, y: 62, w: s.w - 24 - Math.min(300, s.w * 0.3), h: s.h - 74 } : { x: 5, y: 64, w: s.w - 10, h: s.h - 64 - 212 };
  const k = Math.min(area.w / c, area.h / r);
  view = { turn, k, x: area.x + (area.w - k * c) / 2, y: area.y + (area.h - k * r) / 2, w: k * c, h: k * r };
  document.body.classList.toggle('side', turn);
  soil = ground(g.map, g.path, k, s.k, turn);
}
const place = (x, y) => (view.turn ? [view.x + (y + 0.5) * view.k, view.y + (x + 0.5) * view.k] : [view.x + (x + 0.5) * view.k, view.y + (y + 0.5) * view.k]);
const cell = (px, py) => { const a = Math.floor((px - view.x) / view.k), b = Math.floor((py - view.y) / view.k); return view.turn ? [b, a] : [a, b]; };
const angle = (a) => (view.turn ? Math.PI / 2 - a : a);
const word = (text, x, y, color) => { const [u, v] = place(x, y); words.push({ text, x: u, y: v, color, age: 0 }); };

const DO = {
  shoot: () => tone(620, 300, 0.05, { type: 'triangle', loud: 0.07 }),
  throw: () => tone(180, 320, 0.13, { type: 'triangle', loud: 0.12 }),
  pop(e) { const [x, y] = place(e.x, e.y); fx.burst(x, y, 4, ['#8ff07a', '#d9ffb8'], { speed: 90, size: 3, life: 0.3 }); },
  boom(e) { const [x, y] = place(e.x, e.y); fx.burst(x, y, 16, ['#ff5a6e', '#ff8a94', '#3bb35c', '#1d3b2a'], { speed: 230, size: 5, g: 300, life: 0.55 }); rings.push({ x, y, r: e.r * view.k, age: 0, color: '#ff5a6e' }); noise(0.18, 900, 140, { loud: 0.3 }); },
  chill(e) { const [x, y] = place(e.x, e.y); rings.push({ x, y, r: e.r * view.k, age: 0, color: '#54e0bd' }); tone(1200, 1700, 0.12, { loud: 0.05 }); },
  fire(e) { if (Math.random() < 0.3) noise(0.12, 1400, 400, { loud: 0.09 }); const [x, y] = place(e.p.x, e.p.y), a = angle(e.p.aim); for (let i = 0; i < 2; i++) { const q = a + (Math.random() - 0.5) * 0.7, v = view.k * (4.2 + e.p.level); fx.add({ x: x + Math.cos(a) * view.k * 0.3, y: y + Math.sin(a) * view.k * 0.3, vx: Math.cos(q) * v, vy: Math.sin(q) * v, drag: 1.5, size: view.k * 0.17, life: 0.4, shape: 'smoke', color: ['#ffd23f', '#ff8a2e', '#ff4d3d'][(Math.random() * 3) | 0] }); } },
  kill(e) { const [x, y] = place(e.x, e.y); fx.burst(x, y, e.kind === 'king' ? 60 : 9, ['#fff', '#ffd23f', '#ff8fc0'], { speed: e.kind === 'king' ? 320 : 150, size: 5, life: 0.5 }); word(`+${e.pay}`, e.x, e.y - 0.2, '#ffd23f'); tone(520, 780, 0.08, { type: 'triangle', loud: 0.16 }); if (e.kind === 'king') { chord([523, 659, 784, 1047], 0.08, 0.3, { type: 'triangle' }); buzz(60); } },
  coin(e) { word(`+${e.n}`, e.x, e.y - 0.4, '#ffd23f'); tone(988, 1319, 0.07, { loud: 0.12 }); },
  plant(e) { const [x, y] = place(e.p.x, e.p.y); fx.burst(x, y + view.k * 0.25, 12, ['#8a5a2e', '#c98d4b', '#5fb234'], { speed: 150, size: 4, g: 400 }); noise(0.09, 700, 250, { loud: 0.4 }); tone(300, 520, 0.12, { type: 'triangle', loud: 0.2 }); buzz(12); },
  grow(e) { const [x, y] = place(e.p.x, e.p.y); fx.burst(x, y, 20, ['#ffd23f', '#fff', '#7ff06a'], { speed: 190, size: 4 }); chord([523, 659, 784], 0.06, 0.2, { type: 'triangle', loud: 0.25 }); buzz(18); },
  sell(e) { const [x, y] = place(e.p.x, e.p.y); fx.burst(x, y, 12, ['#ffd23f'], { speed: 150 }); tone(660, 330, 0.14, { type: 'triangle', loud: 0.2 }); },
  leak(e) { hurt = 1; const [x, y] = place(e.x, e.y); fx.burst(x, y, 12, ['#ff5a4d', '#ffd23f'], { speed: 180 }); tone(200, 90, 0.25, { type: 'square', loud: 0.16 }); buzz(45); },
  wave(e) { banner(`Волна ${e.n}`, e.n % 10 === 0 ? 'Идёт жук-король' : ''); chord([392, 523], 0.1, 0.2, { type: 'triangle' }); },
  clear(e) { word(`+${e.gift}`, 4, 6, '#fff'); chord([523, 659, 784], 0.07, 0.2, { type: 'triangle', loud: 0.22 }); },
  won: () => setTimeout(finish, 900), lost: () => setTimeout(finish, 900),
};
let say = null;
const banner = (title, sub) => { say = { title, sub, age: 0 }; };

const run = loop({
  step: 1 / 60,
  update(dt) {
    if (mode !== 'play') { if (mode === 'menu') demo(dt); return; }
    for (let i = 0; i < (fast ? 2 : 1); i++) { g.step(dt); for (const e of g.events) DO[e.type]?.(e); g.events.length = 0; }
  },
  draw(dt, now) {
    if (s.begin() || !view) { layout(); s.begin(); }
    const c = s.ctx, { k } = view;
    c.fillStyle = '#5fc0f0'; c.fillRect(0, 0, s.w, s.h); clouds(c, now);
    c.fillStyle = '#3f7f24'; c.beginPath(); c.roundRect(view.x, view.y + 8, view.w, view.h, k * 0.42); c.fill();
    c.drawImage(soil, view.x, view.y, view.w, view.h);
    const spot = pick && mode === 'play', near = over && spot && g.can(...over);
    if (spot) { c.fillStyle = '#ffffff30'; for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (g.can(x, y)) { const [u, v] = place(x, y); c.beginPath(); c.roundRect(u - k * 0.42, v - k * 0.42, k * 0.84, k * 0.84, k * 0.2); c.fill(); } }
    const ring = (x, y, r) => { const [u, v] = place(x, y); c.beginPath(); c.arc(u, v, (r + 0.2) * k, 0, 7); c.fillStyle = '#ffffff38'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([7, 6]); c.lineDashOffset = -now * 20; c.stroke(); c.setLineDash([]); };
    if (near) ring(...over, PLANTS[pick].range[0]);
    if (chosen && PLANTS[chosen.kind].range[chosen.level]) ring(chosen.x, chosen.y, PLANTS[chosen.kind].range[chosen.level]);
    const at = (x, y, f) => { const [u, v] = place(x, y); c.save(); c.translate(u, v); c.scale(k, k); f(); c.restore(); };
    const [ex, ey] = g.map.way.at(-1), [bx, by] = [ex, Math.min(ROWS - 1, ey)];
    const T = mode === 'menu' ? now : g.time, all = [...g.plants.map((p) => ({ y: place(p.x, p.y)[1], f: () => at(p.x, p.y, () => { const age = Math.min(1, (T - p.born) * 3.5), q = age < 1 ? 1 + 2.7 * (age - 1) ** 3 + 1.7 * (age - 1) ** 2 : 1; c.scale(1, 1); c.translate(0, 0.3 * (1 - q)); c.scale(q, q); plant(c, p.kind, p.level, angle(p.aim), Math.max(0, 1 - (T - p.shot) * (p.kind === 'pea' ? 9 : 4)), now, p.id); }) })), ...g.bugs.map((b) => ({ y: place(b.x, b.y)[1], f: () => at(b.x, b.y, () => { c.scale(1.12, 1.12); bug(c, view.turn ? { ...b, dx: b.dy } : b, g.time); }) })), { y: place(bx, by)[1], f: () => at(bx, by, () => basket(c, now, hurt)) }].sort((a, b) => a.y - b.y);
    c.save(); c.beginPath(); c.rect(view.x - k * 0.6, view.y - k * 0.6, view.w + k * 1.2, view.h + k * 1.2); c.clip(); all.forEach((q) => q.f()); c.restore();
    for (const q of g.shots) { const full = q.z0 || 1, d = Math.hypot(q.tx - q.x, q.ty - q.y), t = 1 - Math.min(1, d / full), z = q.kind === 'melon' ? Math.sin(t * Math.PI) * (0.7 + full * 0.25) : 0.12; if (z > 0.2) at(q.x, q.y, () => { c.fillStyle = '#0003'; c.beginPath(); c.ellipse(0, 0.2, 0.14, 0.06, 0, 0, 7); c.fill(); }); at(q.x, q.y, () => { c.translate(0, -z); shot(c, q); }); }
    if (near) at(...over, () => { c.globalAlpha = 0.75; plant(c, pick, 0, 0, 0, now); c.globalAlpha = 1; });
    for (const r of rings) { r.age += dt * 2.4; c.globalAlpha = Math.max(0, 1 - r.age) * 0.7; c.lineWidth = 4 * (1 - r.age) + 1; c.strokeStyle = r.color; c.beginPath(); c.arc(r.x, r.y, r.r * Math.min(1, 0.3 + r.age), 0, 7); c.stroke(); } rings = rings.filter((r) => r.age < 1); c.globalAlpha = 1;
    if (run.on) fx.step(dt); fx.draw(c); hurt = Math.max(0, hurt - dt * 2.5);
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const w of words) { w.age += dt; c.globalAlpha = Math.max(0, 1 - w.age); c.font = `800 ${Math.max(14, k * 0.36)}px Unbounded, sans-serif`; c.lineWidth = 5; c.strokeStyle = '#1d3b2a'; c.strokeText(w.text, w.x, w.y - w.age * 34); c.fillStyle = w.color; c.fillText(w.text, w.x, w.y - w.age * 34); } words = words.filter((w) => w.age < 1); c.globalAlpha = 1;
    if (say) { say.age += dt; const a = say.age, q = a < 0.3 ? 1 + 1.7 * (a / 0.3 - 1) ** 3 + 0.7 * (a / 0.3 - 1) ** 2 : 1, size = Math.min(46, view.w * 0.12) * q; c.globalAlpha = Math.min(1, Math.max(0, (1.6 - a) * 4)); c.font = `800 ${size}px Unbounded, sans-serif`; c.lineWidth = size * 0.24; c.strokeStyle = '#1d3b2a'; const x = view.x + view.w / 2, y = view.y + view.h * 0.42; c.strokeText(say.title, x, y); c.fillStyle = '#fff'; c.fillText(say.title, x, y); if (say.sub) { c.font = `700 ${size * 0.45}px Onest, sans-serif`; c.lineWidth = 6; c.strokeText(say.sub, x, y + size * 0.8); c.fillStyle = '#ffd23f'; c.fillText(say.sub, x, y + size * 0.8); } c.globalAlpha = 1; if (a > 1.6) say = null; }
    if (mode === 'play') panel();
  },
}).run();
function clouds(c, now) { c.fillStyle = '#ffffff70'; for (let i = 0; i < 7; i++) { const w = 60 + (i * 37) % 60, x = ((i * 211 + now * (6 + i)) % (s.w + 260)) - 130, y = (i * 137) % s.h; c.beginPath(); c.ellipse(x, y, w, w * 0.3, 0, 0, 7); c.ellipse(x - w * 0.3, y - w * 0.18, w * 0.38, w * 0.32, 0, 0, 7); c.ellipse(x + w * 0.25, y - w * 0.22, w * 0.46, w * 0.38, 0, 0, 7); c.fill(); } }
/** На заставке грядка защищается сама. */
function demo(dt) {
  if (!g.plants.length) { g.coins = 9999; [['pea', 2, 2, 1], ['mint', 4, 4, 1], ['melon', 6, 5, 2], ['pepper', 2, 6, 1], ['sun', 7, 1, 1], ['pea', 5, 8, 2], ['melon', 2, 9, 0], ['sun', 8, 10, 2]].forEach(([k, x, y, l]) => { const p = g.plant(k, x, y); if (p) p.level = l; }); g.wave = 5; }
  if (!g.busy()) g.start(); g.lives = 20; g.over = null; g.step(dt); for (const e of g.events) if (['boom', 'chill', 'fire', 'pop'].includes(e.type)) DO[e.type](e); g.events.length = 0; if (g.wave > 9) g.wave = 4;
}

// ---- нижняя панель ----
const shop = $('.shop'), card = $('.card');
const pic = (el, kind, level) => { const c = el.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.translate(el.width / 2, el.height * 0.56); c.scale(el.width * 0.84, el.width * 0.84); plant(c, kind, level, -0.3, 0, 0); };
for (const [kind, p] of Object.entries(PLANTS)) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.k = kind; b.setAttribute('aria-label', `${p.name}, ${p.note}, ${p.cost} монет`);
  b.innerHTML = `<canvas width="120" height="120"></canvas><b>${p.name}</b><span>${p.cost}</span>`;
  shop.append(b); pic($('canvas', b), kind, 0);
  // карточку можно коснуться или сразу тащить на грядку
  b.addEventListener('pointerdown', (e) => { if (mode !== 'play' || g.coins < p.cost) return; b.setPointerCapture(e.pointerId); b.drag = [e.clientX, e.clientY]; });
  b.addEventListener('pointermove', (e) => { if (!b.drag || Math.hypot(e.clientX - b.drag[0], e.clientY - b.drag[1]) < 12) return; b.far = true; choose(kind, true); const lift = e.pointerType === 'touch' ? view.k * 1.1 : 0; over = cell(e.clientX, e.clientY - lift); });
  b.addEventListener('pointerup', () => { if (b.far) { if (over && g.can(...over)) put(over); choose(null); } b.drag = null; setTimeout(() => { b.far = false; }, 0); });
  b.addEventListener('pointercancel', () => { b.drag = null; b.far = false; choose(null); });
  b.addEventListener('click', () => { if (b.far) return; if (g.coins < p.cost) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); tone(180, 140, 0.12, { type: 'square', loud: 0.1 }); return; } choose(pick === kind ? null : kind); });
}
function choose(kind, quiet) { if (pick === kind) return; pick = kind; if (kind) chosen = null; over = null; $$('button', shop).forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === kind)); if (!quiet && kind) tone(520, 640, 0.05, { type: 'triangle', loud: 0.18 }); show(); }
function put([x, y]) { const p = g.plant(pick, x, y); if (p) { for (const e of g.events) DO[e.type]?.(e); g.events.length = 0; if (g.coins < PLANTS[pick].cost) choose(null); } return p; }
function show() {
  const p = chosen; card.hidden = !p; shop.hidden = !!p;
  if (!p) return;
  const k = PLANTS[p.kind], c = g.price(p), n = p.level, d = (list, u = '') => (c ? `${list[n]}${u} → ${list[n + 1]}${u}` : `${list[n]}${u}`);
  pic($('canvas', card), p.kind, n); $('b', card).textContent = `${k.name}, уровень ${n + 1}`;
  $('p', card).textContent = p.kind === 'sun' ? `Монет за раз: ${d(k.hit)}` : p.kind === 'pepper' ? `Урон в секунду: ${d(k.hit.map((h) => Math.round(h * 8)))}` : `Урон: ${d(k.hit)}${p.kind === 'mint' ? '' : `, дальность ${d(k.range).replaceAll('.', ',')}`}`;
  $('.up', card).innerHTML = c ? `Вырастить<span>${c}</span>` : 'Вырос до конца'; $('.up', card).disabled = !c || g.coins < c;
  $('.sell', card).innerHTML = `Убрать<span>+${g.back(p)}</span>`;
}
$('.up', card).onclick = () => { if (chosen && g.grow(chosen)) { for (const e of g.events) DO[e.type]?.(e); g.events.length = 0; show(); } };
$('.sell', card).onclick = () => { if (!chosen) return; g.sell(chosen); for (const e of g.events) DO[e.type]?.(e); g.events.length = 0; chosen = null; show(); };
$('.x', card).innerHTML = icon('close'); $('.x', card).onclick = () => { chosen = null; show(); };
const next = $('#next'), quick = $('#fast');
next.onclick = () => { g.start(); for (const e of g.events) DO[e.type]?.(e); g.events.length = 0; next.blur(); };
quick.onclick = () => { fast = !fast; quick.setAttribute('aria-pressed', fast); quick.blur(); };
const last = {};
function panel() {
  const set = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } };
  set('c', Math.floor(g.coins), (v) => { $('.coins').textContent = v; $$('button', shop).forEach((b) => b.classList.toggle('poor', v < PLANTS[b.dataset.k].cost)); if (chosen) show(); });
  set('l', g.lives, (v) => { $('.lives').textContent = v; });
  set('w', `${g.wave}/${g.map.waves}`, () => { $('.waves').textContent = g.endless ? `Волна ${g.wave}` : `Волна ${g.wave} из ${g.map.waves}`; });
  set('b', g.queue.length > 0 || !!g.over, (v) => { next.disabled = v; next.textContent = v ? 'Жуки идут' : g.wave ? 'Следующая волна' : 'Пустить жуков'; });
  if (last.b === false) set('t', g.wave, () => { next.textContent = g.wave ? 'Следующая волна' : 'Пустить жуков'; });
}
// ---- поле ----
canvas.addEventListener('pointermove', (e) => { if (mode === 'play' && pick) over = cell(e.clientX, e.clientY); });
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || !run.on) return;
  const [x, y] = cell(e.clientX, e.clientY), p = g.plants.find((q) => q.x === x && q.y === y);
  if (p) { choose(null); chosen = chosen === p ? null : p; tone(440, 560, 0.05, { type: 'triangle', loud: 0.18 }); return show(); }
  if (pick) { if (g.can(x, y)) { over = [x, y]; put([x, y]); } else choose(null); return; }
  if (chosen) { chosen = null; show(); }
});

addEventListener('keydown', (e) => { if (mode !== 'play' || e.repeat) return; const i = /^Digit([1-5])$/.exec(e.code)?.[1]; if (i) { const k = Object.keys(PLANTS)[i - 1]; if (g.coins >= PLANTS[k].cost) choose(pick === k ? null : k); } else if (e.code === 'Space' && !next.disabled && !covered()) next.click(); else if (e.code === 'KeyF') quick.click(); else if (e.code === 'Escape') { if (pick || chosen) { choose(null); chosen = null; show(); } else covered() ? resume() : pause(); } });

// ---- экраны ----
function begin(i) { g = field(i); soil = null; layout(); mode = 'play'; fx.list.length = 0; words = []; rings = []; for (const k in last) delete last[k]; choose(null); chosen = null; show(); clear(); run.on = true; document.body.dataset.live = 1; banner(g.map.name, 'Посадите овощи у дороги'); chord([392, 523, 659], 0.08, 0.25, { type: 'triangle' }); }
function pause() { if (mode !== 'play' || covered()) return; run.on = false; screen('pause', { title: 'Пауза', actions: [{ label: 'Продолжить', main: true, icon: 'play', run: resume }, { label: 'Начать заново', run: () => begin(g.index) }, { label: 'К выбору грядки', run: menu }] }); }
function resume() { clear(); run.on = true; }
const stars = (n) => `<span class="st">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">${icon('star', 30)}</i>`).join('')}</span>`;
function finish() {
  if (mode !== 'play') return;
  const won = g.over === 'won', n = won ? g.stars() : 0;
  if (won) { const list = [...save.data.stars]; list[g.index] = Math.max(list[g.index], n); save.put({ stars: list }); chord([523, 659, 784, 1047, 1319], 0.1, 0.5, { type: 'triangle', loud: 0.3 }); } else chord([392, 330, 262], 0.14, 0.4, { type: 'triangle' });
  screen('end', { title: won ? 'Урожай спасён!' : 'Жуки победили', body: won ? stars(n) : '', text: won ? (n < 3 ? 'Три звезды дают, если пропустить не больше двух жуков.' : `Побеждено жуков: ${g.killed}.`) : `Вы продержались до волны ${g.wave}. Попробуйте мяту на повороте и арбуз рядом с ней.`, actions: [
    ...(won && g.index < 2 ? [{ label: 'Следующая грядка', main: true, run: () => begin(g.index + 1) }] : [{ label: 'Ещё раз', main: true, run: () => begin(g.index) }]),
    ...(won ? [{ label: 'Играть дальше без конца', run: () => { g.over = null; g.endless = true; delete last.w; delete last.b; clear(); } }] : []), { label: 'К выбору грядки', run: menu }] });
}
function menu() {
  mode = 'menu'; g = field(0); soil = null; pick = chosen = null; run.on = true; if (view) layout(); delete document.body.dataset.live;
  const open = (i) => !i || save.data.stars[i - 1] > 0;
  const el = screen('menu', { title: 'Грядка', body: `<div class="maps">${MAPS.map((m, i) => `<button type="button" data-m="${i}" ${open(i) ? '' : 'disabled'}><b>${m.name}</b><small>${open(i) ? `${m.note}. Волн: ${m.waves}` : 'Сначала пройдите предыдущую'}</small>${open(i) ? stars(save.data.stars[i]) : icon('lock', 26)}</button>`).join('')}</div>` });
  el.onclick = (e) => { const b = e.target.closest('[data-m]'); if (b && !b.disabled) { el.onclick = null; begin(+b.dataset.m); } };
}
hud(pause); away(pause);
document.fonts.ready.then(() => { soil = null; layout(); });
menu();
