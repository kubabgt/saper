// Wszystkie dźwięki powstają w Web Audio, bez plików. Styl klasyczny brzmi jak stary komputer.
export class Sound {
  constructor(on) { this.on = on; this.retro = false; this.ctx = null; this.last = {}; }

  /** Przeglądarka pozwala na dźwięk dopiero po geście gracza. */
  unlock() {
    if (!this.on) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      const limit = this.ctx.createDynamicsCompressor(), n = this.ctx.sampleRate;
      this.main = this.ctx.createGain(); this.main.gain.value = 1.1;
      this.main.connect(limit).connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, n, n);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
      this.hush();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  set(on) { this.on = on; if (on) this.unlock(); else this.hush(); }

  /** Ucina wszystko, co jeszcze gra. */
  hush() {
    if (!this.ctx) return;
    this.out?.disconnect();
    this.out = this.ctx.createGain(); this.out.connect(this.main);
  }

  ready(name, gap) {
    if (!this.on || !this.ctx) return false;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -1) < gap) return false;
    this.last[name] = now;
    return true;
  }

  fade(at, length, volume, pan = 0) {
    const g = this.ctx.createGain(), p = this.ctx.createStereoPanner();
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(volume, at + .005); g.gain.exponentialRampToValueAtTime(.0001, at + length);
    p.pan.value = pan; g.connect(p).connect(this.out);
    return g;
  }
  tone(from, to, length, volume, { wait = 0, type = this.retro ? 'square' : 'triangle', pan = 0 } = {}) {
    const at = this.ctx.currentTime + wait, o = this.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + length);
    o.connect(this.fade(at, length, type === 'square' ? volume * .6 : volume, pan)); o.start(at); o.stop(at + length);
  }
  hiss(from, to, length, volume, { wait = 0, type = 'lowpass', pan = 0 } = {}) {
    const at = this.ctx.currentTime + wait, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter();
    s.buffer = this.noise; s.loop = true; f.type = type;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + length);
    s.connect(f).connect(this.fade(at, length, volume, pan)); s.start(at, Math.random() * .5); s.stop(at + length);
  }

  dig(count) {
    if (!this.ready('dig', .04)) return;
    this.hiss(1800, 300, .09, .5); this.tone(260, 130, .09, .4);
    const scale = [392, 440, 523, 587, 659, 784, 880, 1047];
    const steps = count < 2 ? 0 : Math.min(8, 2 + Math.floor(count / 5));
    for (let k = 0; k < steps; k++) this.tone(scale[k], scale[k] * 1.02, .14, .22, { wait: .05 + k * .05 });
  }
  flag(up) {
    if (!this.ready('flag', .04)) return;
    this.tone(up ? 520 : 780, up ? 780 : 420, .1, .4);
    if (up) this.tone(1040, 1050, .09, .22, { wait: .06 });
  }
  hint() { if (this.ready('hint', .1)) [880, 1175].forEach((f, k) => this.tone(f, f, .3, .22, { wait: k * .09, type: this.retro ? 'square' : 'sine' })); }
  boom(big) {
    if (!this.ready(big ? 'boom' : 'pop', big ? 0 : .06)) return;
    if (big) { this.hiss(2600, 60, .9, 1.2); this.tone(150, 32, .7, 1.1, { type: 'sine' }); }
    else { this.hiss(1500, 120, .28, .4); this.tone(between(130, 210), 50, .2, .35, { type: 'sine' }); }
  }
  lose() { if (this.ready('lose', 0)) [330, 262, 196].forEach((f, k) => this.tone(f, f * .96, .28, .4, { wait: .15 + k * .2 })); }
  win() {
    if (!this.ready('win', 0)) return;
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, k) => this.tone(f, f, k === 6 ? .7 : .17, .42, { wait: k * .11 }));
    [523, 659, 784].forEach(f => this.tone(f, f, .9, .18, { wait: .66 }));
  }
  launch() { if (this.ready('launch', .1)) this.tone(350, 1300, .6, .16, { type: 'sine' }); }
  burst(side) {
    if (!this.ready('burst', .05)) return;
    const pan = side * 1.4 - .7;
    this.hiss(3200, 150, .45, .5, { pan }); this.tone(140, 45, .25, .4, { type: 'sine', pan });
    for (let k = 0; k < 5; k++) this.hiss(5000, 4000, .03, .16, { wait: .25 + Math.random() * .5, type: 'highpass', pan });
  }
}
const between = (a, b) => a + Math.random() * (b - a);
