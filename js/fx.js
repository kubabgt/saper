// Cząsteczki na przezroczystym płótnie nad całą stroną: darń, wybuchy i fajerwerki.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = ['#ff4d4d', '#ffc21a', '#38a3ff', '#b05cff', '#ff66c4', '#16c79a', '#ff8126'];
const between = (a, b) => a + Math.random() * (b - a);
const any = list => list[Math.random() * list.length | 0];
const MAX = 2500;

export class Fx {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.clear(); }

  clear() { this.bits = []; this.queue = []; this.clock = 0; this.wipe(); }
  wipe() { this.canvas.width = this.canvas.width; }

  /** Wykona `run` za `ms`, o ile w międzyczasie nikt nie wywoła clear(). */
  after(ms, run) { this.queue.push({ at: this.clock + ms / 1000, run }); this.start(); }
  add(bit) { if (!calm.matches && this.bits.length < MAX) this.bits.push({ age: 0, vx: 0, vy: 0, g: 0, drag: 0, turn: 0, spin: 0, ...bit }); this.start(); }

  start() {
    if (this.frame) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = innerWidth * dpr; this.canvas.height = innerHeight * dpr; this.dpr = dpr;
    let last = performance.now();
    const step = now => {
      const real = Math.max(0, now - last) / 1000, dt = Math.min(.05, real); last = now;
      this.clock += Math.min(1, real);
      const due = this.queue.filter(q => q.at <= this.clock);
      this.queue = this.queue.filter(q => q.at > this.clock);
      for (const q of due) q.run();
      this.move(dt); this.paint();
      this.frame = this.bits.length || this.queue.length ? requestAnimationFrame(step) : 0;
    };
    this.frame = requestAnimationFrame(step);
  }

  move(dt) {
    const done = [];
    for (const b of this.bits) {
      b.age += dt; b.px = b.x; b.py = b.y;
      const k = Math.exp(-b.drag * dt);
      b.vx *= k; b.vy = b.vy * k + b.g * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt;
      if (b.age >= b.life) done.push(b);
    }
    this.bits = this.bits.filter(b => b.age < b.life);
    for (const b of done) b.end?.(b);
  }

  paint() {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of this.bits) {
      const left = 1 - b.age / b.life;
      ctx.fillStyle = ctx.strokeStyle = b.color;
      if (b.kind === 'ring') {
        ctx.globalAlpha = left; ctx.lineWidth = b.size * .18 * left + 1;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.size * (1 - left ** 3), 0, 7); ctx.stroke();
      } else if (b.kind === 'puff') {
        ctx.globalAlpha = left * .5; ctx.beginPath(); ctx.arc(b.x, b.y, b.size * (1 - left * .6), 0, 7); ctx.fill();
      } else if (b.kind === 'spark') {
        ctx.globalAlpha = Math.min(1, left * 2); ctx.lineWidth = b.size; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(b.x - b.vx * .035, b.y - b.vy * .035); ctx.lineTo(b.x, b.y); ctx.stroke();
      } else {
        const d = b.size * (b.kind === 'turf' ? left : Math.min(1, left * 2));
        ctx.globalAlpha = 1; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.turn); ctx.fillRect(-d / 2, -d / 2, d, d); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Kępka darni wylatuje spod kliknięcia. */
  turf(x, y, size, color) {
    this.add({ kind: 'turf', x, y, size: size * .8, color, life: between(.35, .6), vx: between(-90, 90), vy: between(-230, -110), g: 1000, spin: between(-5, 5) });
  }

  explode(x, y, size, color, big) {
    this.add({ kind: 'ring', x, y, size: size * (big ? 3.2 : 1.5), color: big ? '#ffffff' : color, life: big ? .55 : .4 });
    for (let k = big ? 9 : 3; k--;) this.add({ kind: 'puff', x: x + between(-.3, .3) * size, y, size: size * between(.5, big ? 1.5 : .8), color: any(['#8d8178', '#a99d92', '#6f645c']), life: between(.6, big ? 1.5 : 1), vx: between(-60, 60), vy: between(-130, -40), drag: 1.5 });
    for (let k = big ? 46 : 12; k--;) {
      const a = between(0, 6.283), v = between(.2, 1) * (big ? 620 : 300);
      this.add({ kind: 'chip', x, y, size: size * between(.1, big ? .34 : .22), color: Math.random() < .6 ? color : any(['#fff1b0', '#ffd23f', '#5b4334', '#8ac966']), life: between(.5, big ? 1.3 : .9),
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 800, drag: 1.4, spin: between(-12, 12) });
    }
  }

  rocket(onBurst) {
    const x = innerWidth * between(.12, .88), top = innerHeight * between(.12, .45), life = between(.7, .95), color = any(COLORS);
    this.add({ kind: 'spark', x, y: innerHeight + 10, size: 4, color, life, vx: between(-40, 40), vy: (top - innerHeight) / life, end: b => {
      onBurst(b.x / innerWidth);
      const second = any(COLORS), power = between(260, 430);
      this.add({ kind: 'ring', x: b.x, y: b.y, size: 70, color: '#fff', life: .3 });
      for (let k = 0; k < 84; k++) {
        const a = k / 84 * 6.283 * 3, v = power * (k % 3 === 0 ? 1 : between(.35, .95));
        this.add({ kind: 'spark', x: b.x, y: b.y, size: between(2, 4), color: k % 3 ? color : second, life: between(.9, 1.6), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 170, drag: 1.7 });
      }
    } });
  }

  fireworks(onLaunch, onBurst) {
    if (calm.matches) return;
    for (let k = 0; k < 16; k++) this.after(k * 330 + between(0, 200), () => { onLaunch(); this.rocket(onBurst); });
  }
}
