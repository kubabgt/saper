// Płótno planszy: rozmiar, położenie pól i czas animacji. Rysują garden.js i classic.js.
import { NATIVE, paintClassic } from './classic.js';
import { paintGarden } from './garden.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class View {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.hint = null; this.cursor = this.pressed = this.hover = -1; this.frame = 0; this.look = 'ogrod';
  }

  setGame(game) {
    this.game = game; this.hint = null; this.cursor = this.pressed = -1;
    this.shownAt = new Float64Array(game.size).fill(Infinity);
    this.flagAt = new Float64Array(game.size);
    this.blastAt = this.wonAt = null;
    this.fit();
  }

  get classic() { return this.look === 'klasyczny'; }

  /** Dopasowuje pola do ekranu. Na wysokim ekranie szeroka plansza staje pionowo. */
  fit() {
    const { w, h } = this.game, box = this.canvas.parentElement, win = box.closest('.win'), tip = document.getElementById('tip');
    const dpr = this.dpr = devicePixelRatio || 1, touch = matchMedia('(pointer: coarse)').matches, room = document.documentElement.clientWidth, gap = room > 760 ? 24 : 0;
    this.turned = w > h && innerHeight > room;
    this.cols = this.turned ? h : w; this.rows = this.turned ? w : h;
    const place = cell => {
      const k = cell / NATIVE, line = n => Math.max(n, Math.round(n * k)), root = document.body.style;
      root.setProperty('--k', k);
      for (const n of [1, 2, 3, 6]) root.setProperty(`--b${n}`, line(n) + 'px');
      const W = this.cols * cell, H = this.rows * cell, border = this.classic ? 2 * line(3) : 0;
      const across = this.classic ? border + 2 * line(3) + 2 * line(6) : 0;
      const down = win.offsetHeight - box.offsetHeight + border + tip.offsetHeight;
      const bw = room - gap - across, bh = innerHeight - gap / 2 - down;
      win.style.width = this.classic ? '' : Math.min(W, bw) + 'px';
      box.style.width = Math.min(W, bw) + border + 'px'; box.style.height = Math.max(100, Math.min(H, bh)) + border + 'px';
      this.canvas.style.width = W + 'px'; this.canvas.style.height = H + 'px';
      this.cell = cell;
      return W <= bw && H <= bh;
    };
    const least = touch ? 32 : this.classic ? 16 : 20;
    let n = this.classic ? 30 : 56;
    while (!place(n) && n > least) n--;
    const scale = Math.round(this.cell * dpr) / this.cell;
    this.canvas.width = Math.round(this.cols * this.cell * scale); this.canvas.height = Math.round(this.rows * this.cell * scale);
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.draw();
  }

  at(c, r) {
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return -1;
    return this.turned ? c * this.game.w + r : r * this.game.w + c;
  }
  pos(i) {
    const x = i % this.game.w, y = i / this.game.w | 0;
    return this.turned ? [y, x] : [x, y];
  }
  pick(e) {
    const b = this.canvas.getBoundingClientRect();
    return this.at(Math.floor((e.clientX - b.left) / this.cell), Math.floor((e.clientY - b.top) / this.cell));
  }
  /** Przewija planszę, jeśli któreś z pól jest poza ekranem. */
  show(cells) {
    const box = this.canvas.parentElement, b = box.getBoundingClientRect(), o = this.canvas.getBoundingClientRect(), s = this.cell;
    if (!cells.length) return;
    const p = cells.map(i => this.pos(i)), xs = p.map(a => a[0]), ys = p.map(a => a[1]);
    const x0 = o.left + Math.min(...xs) * s, x1 = o.left + (Math.max(...xs) + 1) * s;
    const y0 = o.top + Math.min(...ys) * s, y1 = o.top + (Math.max(...ys) + 1) * s;
    if (x0 >= b.left && x1 <= b.right && y0 >= b.top && y1 <= b.bottom) return;
    box.scrollBy({ left: (x0 + x1 - b.left - b.right) / 2, top: (y0 + y1 - b.top - b.bottom) / 2 });
  }
  far(i, j) { const [a, b] = this.pos(i), [c, d] = this.pos(j); return Math.hypot(a - c, b - d); }

  reveal(cells, from) {
    const now = performance.now();
    for (const i of cells) this.shownAt[i] = calm.matches || this.classic ? 0 : now + this.far(i, from) * 22;
    this.draw();
  }
  blast(from) { this.blastAt = { from, t: calm.matches ? -1e6 : performance.now() }; this.draw(); }

  win(from) { this.wonFrom = from; this.wonAt = calm.matches ? -1e6 : performance.now(); this.draw(); }

  /** Po ilu milisekundach od wejścia na minę pokazuje się pole `i`. */
  delay(i) { return this.classic || i === this.blastAt.from ? 0 : 250 + this.far(i, this.blastAt.from) * 75; }

  /** Środek pola na stronie albo null, jeśli jest przewinięte poza okno. */
  center(i) {
    const o = this.canvas.getBoundingClientRect(), b = this.canvas.parentElement.getBoundingClientRect(), [c, r] = this.pos(i);
    const x = o.left + (c + .5) * this.cell, y = o.top + (r + .5) * this.cell;
    return x > b.left && x < b.right && y > b.top && y < b.bottom ? [x, y] : null;
  }

  draw() { if (!this.frame) this.frame = requestAnimationFrame(t => { this.frame = 0; if (this.paint(performance.now())) this.draw(); }); }

  paint(now) { return (this.classic ? paintClassic : paintGarden)(this, now); }
}
