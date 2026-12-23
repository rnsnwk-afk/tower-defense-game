// Правила «Грядки»: карта, жуки, овощи и волны. Экрана здесь нет.
export const COLS = 9, ROWS = 13;

export const MAPS = [
  { name: 'Лужайка', note: 'Спокойный изгиб для начала', waves: 15, hard: 1, purse: 180, way: [[1, -1], [1, 3], [7, 3], [7, 7], [1, 7], [1, 11], [5, 11], [5, 13]], ponds: [[4, 5], [3, 9]] },
  { name: 'Ручей', note: 'Две петли и мало места', waves: 20, hard: 1.1, purse: 200, way: [[4, -1], [4, 2], [1, 2], [1, 6], [4, 6], [4, 4], [7, 4], [7, 9], [2, 9], [2, 11], [6, 11], [6, 13]], ponds: [[2, 4], [5, 7], [4, 0], [8, 1]].slice(0, 2) },
  { name: 'Лабиринт', note: 'Дорога короткая, жуков много', waves: 25, hard: 1.15, purse: 240, way: [[7, -1], [7, 1], [1, 1], [1, 4], [6, 4], [6, 7], [3, 7], [3, 10], [7, 10], [7, 13]], ponds: [[3, 2], [4, 8], [1, 8]] },
];

export const PLANTS = {
  pea: { name: 'Горох', note: 'стреляет быстро', cost: 50, up: [60, 140], range: [2.5, 2.7, 3], rate: [1.5, 1.8, 2.6], hit: [11, 22, 38] },
  mint: { name: 'Мята', note: 'замедляет всех рядом', cost: 70, up: [70, 130], range: [1.8, 2, 2.4], rate: [0.8, 0.9, 1], hit: [4, 9, 20], slow: [0.6, 0.5, 0.38] },
  melon: { name: 'Арбуз', note: 'бьёт сразу многих', cost: 110, up: [120, 230], range: [3.1, 3.4, 3.8], rate: [0.5, 0.55, 0.65], hit: [36, 76, 150], splash: [0.95, 1.1, 1.35] },
  pepper: { name: 'Перец', note: 'жжёт сквозь панцирь', cost: 130, up: [140, 260], range: [1.7, 1.85, 2.05], rate: [8, 8, 8], hit: [6.5, 14, 30], pierce: true },
  sun: { name: 'Подсолнух', note: 'приносит монеты', cost: 80, up: [90, 150], range: [0, 0, 0], rate: [0.16, 0.18, 0.2], hit: [7, 14, 25] },
};
export const BUGS = {
  worm: { hp: 34, speed: 1, pay: 5, r: 0.3 }, ant: { hp: 24, speed: 1.9, pay: 5, r: 0.24 }, beetle: { hp: 80, speed: 0.8, pay: 10, armor: 7, r: 0.34 },
  snail: { hp: 230, speed: 0.5, pay: 18, r: 0.38 }, bee: { hp: 52, speed: 1.35, pay: 9, r: 0.28, free: true }, king: { hp: 1500, speed: 0.42, pay: 130, armor: 10, r: 0.52, king: true, bite: 5 },
};

/** Состав волны n (с единицы): кто и через сколько секунд выходит. */
export function wave(n) {
  const list = [], put = (kind, count, gap, wait = 0) => { for (let i = 0; i < count; i++) list.push({ kind, at: wait + i * gap }); };
  if (n % 10 === 0) { put('king', n / 10, 5, 2); put('ant', 6 + n / 2, 0.5); put('beetle', n / 5, 1.3, 4); } else if (n % 5 === 0) { put('snail', 2 + n / 5, 1.6); put('worm', 6 + n / 2, 0.6, 1); } else if (n % 5 === 4) { put('bee', 4 + n * 0.6, 0.6); if (n > 8) put('snail', n / 5, 2, 2); } else if (n % 5 === 3) { put('beetle', 2 + n * 0.45, 1); put('worm', 3 + n * 0.4, 0.7, 1); } else if (n % 5 === 2) { put('ant', 5 + n * 0.8, 0.45); if (n > 6) put('beetle', n * 0.25, 1.1, 2); } else put('worm', 6 + n * 0.8, 0.75);
  return list.sort((a, b) => a.at - b.at);
}
/** Дорога по клеткам и по точкам. */
export function road(map) {
  const cells = new Set(), legs = [];
  let long = 0;
  for (let i = 1; i < map.way.length; i++) {
    const [x, y] = map.way[i - 1], [u, v] = map.way[i], d = Math.hypot(u - x, v - y);
    for (let k = 0; k <= d; k++) cells.add(`${x + ((u - x) / d) * k},${y + ((v - y) / d) * k}`);
    legs.push({ x, y, u, v, d, from: long });
    long += d;
  }
  const at = (s) => { const l = legs.find((q) => s <= q.from + q.d) || legs.at(-1), k = Math.min(1, Math.max(0, (s - l.from) / l.d)); return [l.x + (l.u - l.x) * k, l.y + (l.v - l.y) * k, Math.sign(l.u - l.x), Math.sign(l.v - l.y)]; };
  return { cells, long, at };
}

export function field(index) {
  const map = MAPS[index], path = road(map), blocked = new Set([...path.cells, ...map.ponds.map((p) => p.join())]);
  const g = { map, index, path, coins: map.purse, lives: 20, wave: 0, plants: [], bugs: [], shots: [], queue: [], time: 0, clock: 0, over: null, events: [], killed: 0, endless: false };
  const say = (type, d) => g.events.push({ type, ...d });
  let id = 0;
  g.can = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !blocked.has(`${x},${y}`) && !g.plants.some((p) => p.x === x && p.y === y);
  g.plant = (kind, x, y) => { const k = PLANTS[kind]; if (g.coins < k.cost || !g.can(x, y)) return null; g.coins -= k.cost; const p = { id: ++id, kind, x, y, level: 0, wait: 0.2, paid: k.cost, aim: 0, shot: -9, born: g.time }; g.plants.push(p); say('plant', { p }); return p; };
  g.price = (p) => PLANTS[p.kind].up[p.level];
  g.grow = (p) => { const c = g.price(p); if (!c || g.coins < c) return false; g.coins -= c; p.paid += c; p.level++; p.born = g.time; say('grow', { p }); return true; };
  g.back = (p) => Math.floor(p.paid * 0.7);
  g.sell = (p) => { g.coins += g.back(p); g.plants = g.plants.filter((q) => q !== p); say('sell', { p }); };
  g.start = () => { if (g.queue.length || g.over) return; g.wave++; g.queue = wave(g.wave); g.clock = 0; say('wave', { n: g.wave }); };
  g.busy = () => g.queue.length > 0 || g.bugs.length > 0;
  g.power = (n = g.wave) => map.hard * 1.16 ** (n - 1); // во сколько раз жуки крепче, чем в первой волне

  function hurt(b, n, pierce) {
    if (b.hp <= 0) return;
    b.hp -= pierce ? n : Math.max(n * 0.25, n - (b.k.armor || 0));
    b.hit = g.time;
    if (b.hp <= 0) { const pay = Math.round(b.k.pay * (1 + g.wave * 0.012)); g.coins += pay; g.killed++; say('kill', { x: b.x, y: b.y, pay, kind: b.kind }); }
  }
  /** Цель: кто дальше всех прошёл по дороге. */
  const goal = (p, r) => { let top = null; for (const b of g.bugs) if (b.hp > 0 && Math.hypot(b.x - p.x, b.y - p.y) <= r && (!top || b.s > top.s)) top = b; return top; };

  g.step = (dt) => {
    if (g.over) return;
    g.time += dt; g.clock += dt;
    while (g.queue.length && g.queue[0].at <= g.clock) { const { kind } = g.queue.shift(), k = BUGS[kind], hp = k.hp * g.power(); g.bugs.push({ id: ++id, kind, k, hp, max: hp, s: 0, x: 0, y: -1, chill: 0, slow: 1, hit: -9, beat: (id * 0.7) % 6 }); }
    for (const b of g.bugs) {
      b.chill -= dt;
      const v = b.k.speed * (b.chill > 0 && !b.k.free ? b.slow : 1);
      b.s += v * dt; b.beat += v * dt * 7;
      [b.x, b.y, b.dx, b.dy] = path.at(b.s);
      if (b.s >= path.long && b.hp > 0) { b.hp = 0; g.lives = Math.max(0, g.lives - (b.k.bite || 1)); say('leak', { x: b.x, y: b.y }); if (!g.lives) { g.over = 'lost'; say('lost'); } }
    }
    for (const p of g.plants) {
      const k = PLANTS[p.kind], l = p.level;
      p.wait -= dt;
      if (p.kind === 'sun') { if (!g.busy()) p.wait = Math.max(p.wait, 0.6); else if (p.wait <= 0) { p.wait = 1 / k.rate[l]; p.shot = g.time; g.coins += k.hit[l]; say('coin', { x: p.x, y: p.y, n: k.hit[l] }); } continue; }
      const b = goal(p, k.range[l] + 0.2);
      p.busy = !!b;
      if (!b) { p.wait = Math.max(p.wait, 0); continue; }
      const a = Math.atan2(b.y - p.y, b.x - p.x); p.aim += Math.atan2(Math.sin(a - p.aim), Math.cos(a - p.aim)) * Math.min(1, dt * 14);
      if (p.wait > 0) continue;
      p.wait += 1 / k.rate[l]; p.shot = g.time;
      if (p.kind === 'mint') { for (const q of g.bugs) if (q.hp > 0 && Math.hypot(q.x - p.x, q.y - p.y) <= k.range[l] + 0.2) { hurt(q, k.hit[l]); if (q.chill <= 0 || k.slow[l] < q.slow) q.slow = k.slow[l]; q.chill = 1.5; } say('chill', { x: p.x, y: p.y, r: k.range[l] }); } else if (p.kind === 'pepper') { for (const q of g.bugs) { const d = Math.hypot(q.x - p.x, q.y - p.y), t = Math.atan2(q.y - p.y, q.x - p.x) - p.aim; if (q.hp > 0 && d <= k.range[l] + 0.2 && Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) < 0.5) hurt(q, k.hit[l], true); } say('fire', { p }); } else {
        const twin = p.kind === 'pea' && l === 2 ? [-0.13, 0.13] : [0];
        for (const o of twin) g.shots.push({ kind: p.kind, x: p.x - Math.sin(p.aim) * o, y: p.y + Math.cos(p.aim) * o, z0: Math.hypot(b.x - p.x, b.y - p.y), sx: p.x, sy: p.y, b, tx: b.x, ty: b.y, hit: k.hit[l], splash: k.splash?.[l], v: p.kind === 'pea' ? 9 : 5.2, turn: 0, level: l });
        say(p.kind === 'pea' ? 'shoot' : 'throw', { p });
      }
    }
    for (const q of g.shots) {
      if (q.b.hp > 0) { q.tx = q.b.x; q.ty = q.b.y; }
      const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy), go = q.v * dt;
      q.turn += dt * 8;
      if (d > go) { q.x += (dx / d) * go; q.y += (dy / d) * go; continue; }
      q.done = true;
      if (q.splash) { for (const b of g.bugs) { const r = Math.hypot(b.x - q.tx, b.y - q.ty); if (r <= q.splash) hurt(b, q.hit * (r < 0.4 ? 1 : 0.65)); } say('boom', { x: q.tx, y: q.ty, r: q.splash }); } else { hurt(q.b, q.hit); say('pop', { x: q.tx, y: q.ty }); }
    }
    g.shots = g.shots.filter((q) => !q.done);
    const was = g.busy();
    g.bugs = g.bugs.filter((b) => b.hp > 0);
    if (was && !g.busy() && !g.over) { const gift = 14 + g.wave * 3; g.coins += gift; say('clear', { gift }); if (g.wave >= map.waves && !g.endless) { g.over = 'won'; say('won'); } }
  };
  g.stars = () => (g.lives >= 18 ? 3 : g.lives >= 10 ? 2 : 1);
  return g;
}
