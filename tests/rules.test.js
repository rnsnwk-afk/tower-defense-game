import test from 'node:test';
import assert from 'node:assert/strict';
import { field, MAPS, PLANTS, wave, COLS, ROWS } from '../rules.js';

/** Простой садовод: сажает у самых длинных участков дороги и растит. smart=false почти не тратит монеты. */
export function garden(index, smart = true, waves = 99) {
  const g = field(index), spots = [];
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (g.can(x, y)) { let n = 0; for (let s = 0; s < g.path.long; s += 0.25) { const [u, v] = g.path.at(s); if (Math.hypot(u - x, v - y) < 1.9) n++; } spots.push([n, x, y]); }
  spots.sort((a, b) => b[0] - a[0]);
  const plan = ['pea', 'pea', 'sun', 'mint', 'pepper', 'melon', 'sun', 'pea', 'melon', 'pepper', 'mint', 'melon', 'pepper', 'melon', 'pepper', 'melon', 'pepper'];
  let k = 0; // ленивый сажает три ростка и больше ничего не делает
  const buy = () => { if (!smart && k > 2) return; for (let i = 0; i < 40; i++) { const up = g.plants.filter((p) => g.price(p) && p.kind !== 'mint').sort((a, b) => a.level - b.level)[0]; if (k < plan.length && (k < 6 || !up || k < 6 + g.wave / 2)) { const [, x, y] = plan[k] === 'sun' ? spots.at(-1 - k) : spots.find(([, a, b]) => g.can(a, b)); if (!g.plant(plan[k], x, y)) return; k++; } else if (!up || !g.grow(up)) return; if (!smart && k > 2) return; } };
  while (!g.over && g.wave < waves) { buy(); g.start(); while (g.busy() && !g.over) { g.step(1 / 60); g.events.length = 0; if (smart && Math.random() < 0.02) buy(); } g.step(1 / 60); }
  return g;
}
test('дорога идёт через поле, пруды не на дороге', () => { MAPS.forEach((m, i) => { const g = field(i); assert.ok(g.path.long > 20); for (const p of m.ponds) assert.ok(!g.path.cells.has(p.join()), `${m.name} ${p}`); const [x, y] = g.path.at(g.path.long); assert.deepEqual([x, y], m.way.at(-1)); }); });
test('на дороге и на занятой клетке посадить нельзя, монеты списываются', () => { const g = field(0); assert.equal(g.plant('pea', 1, 1), null); assert.ok(g.plant('pea', 2, 2)); assert.equal(g.coins, 130); assert.equal(g.plant('pea', 2, 2), null); const p = g.plants[0]; assert.ok(g.grow(p)); assert.equal(g.coins, 70); g.sell(p); assert.equal(g.coins, 70 + 77); assert.equal(g.plants.length, 0); });
test('жук без защиты доходит до грядки', () => { const g = field(0); g.start(); for (let i = 0; i < 60 * 80; i++) g.step(1 / 60); assert.equal(g.lives, 20 - wave(1).length); });
test('мята замедляет, панцирь защищает от гороха, но не от перца', () => {
  const run = (kind) => { const g = field(0); g.coins = 999; g.plant(kind, 2, 2); const b = { kind: 'beetle', k: { speed: 0, armor: 7, r: 0.3, pay: 1 }, hp: 1e6, max: 1e6, s: 3, x: 1, y: 2, beat: 0, chill: 0, slow: 1 }; g.bugs = [b]; for (let i = 0; i < 600; i++) g.step(1 / 60); return [1e6 - b.hp, b.slow]; };
  assert.ok(run('pea')[0] < 90); assert.ok(run('pepper')[0] > 350); assert.equal(run('mint')[1], 0.6);
});
test('все карты можно пройти', () => { MAPS.forEach((m, i) => { const g = garden(i); assert.equal(g.over, 'won', `${m.name}: волна ${g.wave}, жизней ${g.lives}`); }); });
test('лениво не выиграть', () => MAPS.forEach((m, i) => assert.equal(garden(i, false).over, 'lost', m.name)));
test('у каждого овоща три уровня и рост стоит дороже', () => { for (const p of Object.values(PLANTS)) { assert.equal(p.up.length, 2); assert.ok(p.up[1] > p.up[0]); assert.equal(p.hit.length, 3); } });
