import { deduce } from './solver.js';

// ok i great to czasy w sekundach, od których wynik jest spoko albo świetny.
export const LEVELS = {
  latwy: { name: 'Łatwy', w: 9, h: 9, mines: 10, ok: 60, great: 30 },
  sredni: { name: 'Średni', w: 16, h: 16, mines: 40, ok: 180, great: 90 },
  trudny: { name: 'Trudny', w: 30, h: 16, mines: 99, ok: 480, great: 240 },
};

export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6d2b79f5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
}

export function neighbours(w, h) {
  return Array.from({ length: w * h }, (_, i) => {
    const x = i % w, y = i / w | 0, out = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const a = x + dx, b = y + dy;
      if ((dx || dy) && a >= 0 && b >= 0 && a < w && b < h) out.push(b * w + a);
    }
    return out;
  });
}

export const countMines = (mine, around) => around.map(list => list.reduce((s, n) => s + mine[n], 0));

/** Odkrywa pole i, jeśli to zero, całą przyległą pustą okolicę. Zwraca odkryte pola. */
export function flood(start, { open, num, around, skip }) {
  const out = [], stack = [start];
  while (stack.length) {
    const i = stack.pop();
    if (open[i] || skip?.[i]) continue;
    open[i] = 1; out.push(i);
    if (num[i] === 0) stack.push(...around[i]);
  }
  return out;
}

/** Rozwiązuje planszę samą logiką. Zwraca stan, w którym utknął albo skończył. */
export function solve({ w, h, mines, mine, start, around = neighbours(w, h) }) {
  const size = w * h, num = countMines(mine, around);
  const view = { size, mines, around, num, open: new Uint8Array(size), known: new Uint8Array(size), rules: {} };
  let left = size - mines - flood(start, view).length;
  while (left) {
    const steps = deduce(view);
    if (!steps.length) break;
    for (const s of steps) {
      view.rules[s.rule] = (view.rules[s.rule] ?? 0) + 1;
      for (const i of s.mines) view.known[i] = 1;
      for (const i of s.safe) left -= flood(i, view).length;
    }
  }
  return { ...view, solved: left === 0 };
}

/**
 * Losuje planszę, którą da się przejść bez zgadywania, zaczynając od pola `start`.
 * Gdy logika utknie, przenosimy część min z miejsca zatoru i próbujemy dalej.
 */
export function generate({ w, h, mines }, start, seed) {
  const rnd = random(seed), size = w * h, around = neighbours(w, h);
  const clear = new Set([start, ...around[start]]);
  const pool = Array.from({ length: size }, (_, i) => i).filter(i => !clear.has(i));
  const pick = list => list.splice(rnd() * list.length | 0, 1)[0];
  for (let attempt = 1; ; attempt++) {
    const mine = new Uint8Array(size), free = [...pool];
    for (let k = 0; k < mines; k++) mine[pick(free)] = 1;
    for (let fix = 0; fix < 40; fix++) {
      const r = solve({ w, h, mines, mine, start, around });
      if (r.solved) return { mine, num: r.num, around, rules: r.rules, attempt, fix };
      const stuck = pool.filter(i => !r.open[i] && !r.known[i]);
      const edge = stuck.filter(i => mine[i] && around[i].some(n => r.open[n]));
      const from = edge.length ? edge : stuck.filter(i => mine[i]);
      if (!from.length) break;
      const to = pool.filter(i => !mine[i]);
      for (let k = Math.min(2, from.length); k--;) { mine[pick(from)] = 0; mine[pick(to)] = 1; }
    }
  }
}

export class Game {
  constructor(level, { start = null, seed = Math.random() * 2 ** 32 >>> 0 } = {}) {
    const { w, h, mines } = LEVELS[level];
    Object.assign(this, { level, w, h, mines, seed, start, size: w * h });
    this.around = neighbours(w, h);
    this.open = new Uint8Array(this.size);
    this.flag = new Uint8Array(this.size);
    this.mine = null; this.num = null;
    this.state = 'ready';          // ready, play, won, lost
    this.hit = [];
  }

  get flags() { return this.flag.reduce((a, b) => a + b, 0); }

  /** Odkrywa pole, a na odkrytej cyfrze z kompletem flag: jego sąsiadów. Zwraca nowo odkryte pola. */
  reveal(i) {
    if (this.state === 'won' || this.state === 'lost' || this.flag[i]) return [];
    if (this.state === 'ready') {
      const g = generate(this, i, this.seed);
      this.start = i; this.mine = g.mine; this.num = g.num; this.state = 'play';
    }
    let targets = [i];
    if (this.open[i]) {
      const near = this.around[i];
      if (!this.num[i] || near.reduce((s, n) => s + this.flag[n], 0) !== this.num[i]) return [];
      targets = near.filter(n => !this.open[n] && !this.flag[n]);
    }
    this.hit = targets.filter(n => this.mine[n]);
    if (this.hit.length) { this.state = 'lost'; return []; }
    const out = targets.flatMap(n => flood(n, { open: this.open, num: this.num, around: this.around, skip: this.flag }));
    if (this.open.reduce((a, b) => a + b, 0) === this.size - this.mines) {
      this.state = 'won';
      this.flag.set(this.mine);
    }
    return out;
  }

  toggleFlag(i) {
    if (this.open[i] || this.state === 'won' || this.state === 'lost') return false;
    this.flag[i] ^= 1;
    return true;
  }

  /** Wraca do stanu sprzed wejścia na minę. */
  undo() {
    if (this.state !== 'lost') return;
    this.state = 'play'; this.hit = [];
  }

  /** Następny ruch wraz z uzasadnieniem albo błędna flaga, jeśli jakaś stoi. */
  hint() {
    if (this.state !== 'play') return null;
    const wrong = [...this.flag.keys()].filter(i => this.flag[i] && !this.mine[i]);
    if (wrong.length) return { rule: 'flag', safe: [], mines: [], wrong, why: [] };
    const view = { size: this.size, mines: this.mines, around: this.around, open: this.open, num: this.num, known: this.flag };
    const steps = deduce(view);
    const step = steps.find(s => s.safe.length) ?? steps[0];
    return step && { ...step, wrong: [] };
  }
}
