import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, LEVELS, generate, neighbours, countMines, random, solve } from '../js/board.js';
import { deduce } from '../js/solver.js';
import { explain, rate, tally } from '../js/text.js';

for (const [id, L] of Object.entries(LEVELS)) test(`${id}: 100 plansz da się przejść bez zgadywania`, () => {
  for (let seed = 0; seed < 100; seed++) {
    const start = seed * 7919 % (L.w * L.h), g = generate(L, start, seed);
    assert.equal(g.mine.reduce((a, b) => a + b, 0), L.mines);
    assert.equal(g.num[start], 0, 'pierwszy ruch otwiera puste pole');
    const r = solve({ ...L, mine: g.mine, start });
    assert.ok(r.solved);
    r.open.forEach((o, i) => assert.ok(!(o && g.mine[i]), 'solver nie wchodzi na minę'));
  }
});

test('solver znajduje dokładnie to, co wynika z przeglądu wszystkich układów', () => {
  const w = 4, h = 4, size = w * h, around = neighbours(w, h), rnd = random(5);
  let stuck = 0, hard = 0;
  for (let t = 0; t < 300; t++) {
    const mine = Uint8Array.from({ length: size }, () => rnd() < .25 ? 1 : 0), num = countMines(mine, around);
    const open = Uint8Array.from(mine, m => !m && rnd() < .45 ? 1 : 0), known = new Uint8Array(size);
    const mines = mine.reduce((a, b) => a + b, 0), view = { size, mines, around, num, open, known };
    // wzorzec: każdy z 65536 układów
    let can0 = 0, can1 = 0;
    for (let m = 0; m < 1 << size; m++) {
      let bits = 0, ok = true;
      for (let i = 0; i < size; i++) bits += m >> i & 1;
      if (bits !== mines) continue;
      for (let i = 0; i < size && ok; i++) if (open[i]) ok = !(m >> i & 1) && around[i].reduce((s, n) => s + (m >> n & 1), 0) === num[i];
      if (ok) { can1 |= m; can0 |= ~m; }
    }
    const safe = new Set(), found = new Set();
    for (;;) {
      const steps = deduce(view, s => s.safe.some(i => !safe.has(i)) || s.mines.some(i => !found.has(i)));
      if (!steps.length) break;
      for (const s of steps) {
        if (s.rule === 'count' || s.rule === 'layouts') hard++;
        s.safe.forEach(i => safe.add(i)); s.mines.forEach(i => { found.add(i); known[i] = 1; });
      }
    }
    for (let i = 0; i < size; i++) if (!open[i]) {
      assert.equal(safe.has(i), !(can1 >> i & 1)); assert.equal(found.has(i), !(can0 >> i & 1));
      if (!safe.has(i) && !found.has(i)) stuck++;
    }
  }
  assert.ok(stuck && hard, 'próba obejmuje trudne przypadki');
});

test('same podpowiedzi prowadzą do wygranej', () => {
  for (const id in LEVELS) for (let seed = 1; seed <= 20; seed++) {
    const g = new Game(id, { seed }); g.reveal(seed);
    for (let k = 0; g.state === 'play'; k++) {
      const hint = g.hint(); assert.ok(hint && k < 1000);
      assert.doesNotMatch(explain(hint, g.num), /undefined/);
      hint.mines.forEach(i => { assert.ok(g.mine[i]); if (!g.flag[i]) g.toggleFlag(i); });
      hint.safe.forEach(i => { if (!g.open[i]) g.reveal(i); });
    }
    assert.equal(g.state, 'won');
  }
});

test('to samo ziarno daje tę samą planszę', () => {
  assert.deepEqual(generate(LEVELS.trudny, 100, 42).mine, generate(LEVELS.trudny, 100, 42).mine);
});

test('mina, cofnięcie, błędna flaga i odkrywanie wokół cyfry', () => {
  const g = new Game('latwy', { seed: 3 }); g.reveal(40);
  const bomb = g.mine.indexOf(1);
  g.toggleFlag(bomb); assert.deepEqual(g.reveal(bomb), []); assert.equal(g.state, 'play', 'flaga chroni pole');
  g.toggleFlag(bomb); g.reveal(bomb); assert.equal(g.state, 'lost'); assert.deepEqual(g.hit, [bomb]);
  g.undo(); assert.equal(g.state, 'play'); assert.equal(g.open[bomb], 0);

  const empty = [...g.mine.keys()].find(i => !g.mine[i] && !g.open[i]);
  g.toggleFlag(empty); assert.deepEqual(g.hint().wrong, [empty]); g.toggleFlag(empty);

  const n = [...g.mine.keys()].find(i => g.open[i] && g.num[i] && g.around[i].some(k => !g.open[k] && !g.mine[k]));
  assert.deepEqual(g.reveal(n), [], 'bez flag nic się nie dzieje');
  g.around[n].forEach(k => { if (g.mine[k]) g.toggleFlag(k); });
  assert.ok(g.reveal(n).length > 0); assert.notEqual(g.state, 'lost');
});

test('wyjaśnienie nazywa kolor, którym plansza zaznacza bezpieczne pole', () => {
  const step = { rule: 'single', safe: [1], mines: [], wrong: [], why: [0] };
  assert.match(explain(step, [2, 0]), /zielone pole/); assert.match(explain(step, [2, 0], 'niebieskie'), /niebieskie pole/);
});

test('ocena czasu i statystyki na ekranie końcowym', () => {
  const { ok, great } = LEVELS.latwy;
  assert.equal(rate(great * 1000 + 999, LEVELS.latwy), 'Świetny czas!');
  assert.equal(rate((great + 5) * 1000, LEVELS.latwy), 'Spoko czas! Do świetnego zabrakło 5 s.');
  assert.equal(rate((ok + 80) * 1000, LEVELS.latwy), 'Do spoko czasu zabrakło 1:20 min.');
  let s;
  for (const win of [true, true, false, true]) s = tally(s, win);
  assert.deepEqual(s, { played: 4, won: 3, streak: 1, top: 2 });
});
