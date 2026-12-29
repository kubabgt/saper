// Wygląd „Ogród”: łąka, wykopane grządki, bomby z lontem, a po wygranej warzywa i kwiaty.
const INK = ['', '#2277c9', '#2e8a4e', '#dc4a2f', '#7a47b8', '#b8601a', '#118a92', '#4a4038', '#85776a'];
const GRASS = ['#97d272', '#8ac966'], SOIL = ['#f4e0bb', '#ecd5ab'], EDGE = '#4f9a48', BLADE = '#6fb552', BROWN = '#7a5238';
const PETALS = ['#ff7aa8', '#ffffff', '#b98cff', '#ffcf3f'];
const pop = t => t >= 1 ? 1 : t <= 0 ? 0 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const noise = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
const FUSE = 300;         // tyle milisekund przed wybuchem widać syczącą bombę

export const grassColor = (c, r) => GRASS[(c + r) % 2];

function dot(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function oval(ctx, x, y, a, b, turn, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, a, b, turn, 0, 7); ctx.fill(); }
function line(ctx, color, width, ...p) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(p[0], p[1]);
  if (p.length === 6) ctx.quadraticCurveTo(...p.slice(2)); else for (let k = 2; k < p.length; k += 2) ctx.lineTo(p[k], p[k + 1]);
  ctx.stroke();
}

/** Źdźbła i drobne kwiatki, zawsze te same dla danego pola. */
function meadow(ctx, i, x, y, s) {
  const a = noise(i), b = noise(i + 500);
  if (a < .34) {
    const px = x + s * (.25 + b * .5), py = y + s * (.45 + a);
    for (const d of [-1, 0, 1]) line(ctx, BLADE, s * .05, px + d * s * .05, py, px + d * s * .1, py - s * (d ? .11 : .17));
  } else if (a > .93) {
    const px = x + s * (.3 + b * .4), py = y + s * .55;
    for (let k = 0; k < 5; k++) dot(ctx, px + Math.cos(k * 1.257) * s * .07, py + Math.sin(k * 1.257) * s * .07, s * .05, '#fff');
    dot(ctx, px, py, s * .045, '#ffd34d');
  }
}

function flag(ctx, s) {
  oval(ctx, 0, s * .32, s * .2, s * .07, 0, '#4a8a3f');
  line(ctx, BROWN, s * .085, -s * .12, s * .31, -s * .12, -s * .32);
  ctx.fillStyle = '#f0522f'; ctx.beginPath();
  ctx.moveTo(-s * .09, -s * .34); ctx.quadraticCurveTo(s * .1, -s * .42, s * .33, -s * .3); ctx.lineTo(s * .22, -s * .16);
  ctx.lineTo(s * .33, -s * .01); ctx.quadraticCurveTo(s * .1, -s * .1, -s * .09, 0); ctx.fill();
}

function bomb(ctx, s, lit) {
  line(ctx, '#c9a66b', s * .05, s * .13, -s * .17, s * .2, -s * .34, s * .3, -s * .27);
  dot(ctx, 0, s * .06, s * .27, '#2c2f3d'); dot(ctx, -s * .09, -s * .04, s * .07, '#8b90a8');
  ctx.save(); ctx.translate(s * .14, -s * .15); ctx.rotate(.75); ctx.fillStyle = '#454a5e'; ctx.fillRect(-s * .08, -s * .06, s * .16, s * .1); ctx.restore();
  if (lit) { dot(ctx, s * .3, -s * .27, s * (.09 + Math.random() * .06), '#ff8a1f'); dot(ctx, s * .3, -s * .27, s * .055, '#fff2a8'); }
}

function crater(ctx, i, s, first) {
  for (const [r, color] of [[.5, first ? '#ff9a3d' : '#b98d62'], [.42, '#5b4334'], [.33, '#46332a']]) {
    ctx.fillStyle = color; ctx.beginPath();
    for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, d = s * r * (.86 + noise(i * 13 + k) * .14); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
    ctx.fill();
  }
}

/** Po wygranej z każdej flagi wyrasta coś innego. */
function plant(ctx, i, s) {
  const kind = Math.floor(noise(i + 77) * 4), green = '#2f7d3b';
  if (kind === 0) {                                   // marchewka
    for (const d of [-1, 0, 1]) line(ctx, green, s * .07, 0, -s * .08, d * s * .16, -s * .34);
    ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.moveTo(-s * .17, -s * .08); ctx.quadraticCurveTo(0, -s * .2, s * .17, -s * .08); ctx.quadraticCurveTo(s * .1, s * .22, 0, s * .38); ctx.quadraticCurveTo(-s * .1, s * .22, -s * .17, -s * .08); ctx.fill();
    line(ctx, '#e06c12', s * .035, -s * .07, s * .04, s * .02, s * .04); line(ctx, '#e06c12', s * .035, 0, s * .16, s * .06, s * .16);
  } else if (kind === 1) {                            // słonecznik
    line(ctx, green, s * .07, 0, s * .38, 0, 0); oval(ctx, s * .1, s * .26, s * .11, s * .05, -.5, green);
    for (let k = 0; k < 10; k++) { const a = k * .628; oval(ctx, Math.cos(a) * s * .19, -s * .08 + Math.sin(a) * s * .19, s * .1, s * .055, a, '#ffc928'); }
    dot(ctx, 0, -s * .08, s * .13, '#70421f');
  } else if (kind === 2) {                            // tulipan
    line(ctx, green, s * .07, 0, s * .38, 0, 0); oval(ctx, -s * .1, s * .24, s * .13, s * .05, .9, green);
    ctx.fillStyle = '#f0476f'; ctx.beginPath(); ctx.moveTo(-s * .18, -s * .32); ctx.lineTo(-s * .08, -s * .2); ctx.lineTo(0, -s * .36); ctx.lineTo(s * .08, -s * .2); ctx.lineTo(s * .18, -s * .32);
    ctx.quadraticCurveTo(s * .24, s * .06, 0, s * .07); ctx.quadraticCurveTo(-s * .24, s * .06, -s * .18, -s * .32); ctx.fill();
  } else {                                            // stokrotka
    const color = PETALS[i % PETALS.length];
    for (let k = 0; k < 8; k++) { const a = k * .785; oval(ctx, Math.cos(a) * s * .19, Math.sin(a) * s * .19, s * .13, s * .07, a, color); }
    dot(ctx, 0, 0, s * .11, color === '#ffcf3f' ? '#fff' : '#ffb81f');
  }
}

export function paintGarden(view, now) {
  const { ctx, cell: s, game, hint, cols, rows } = view, lost = game.state === 'lost', won = game.state === 'won', R = s * .3;
  const safe = new Set(hint?.safe), bad = new Set(hint && [...hint.mines, ...hint.wrong]), why = new Set(hint?.why);
  const open = (c, r) => { const i = view.at(c, r); return i >= 0 && view.shownAt[i] <= now; };
  let busy = false;

  for (let i = 0; i < game.size; i++) {
    const [c, r] = view.pos(i), x = c * s, y = r * s, at = view.shownAt[i];
    if (at > now && at < Infinity) busy = true;
    ctx.fillStyle = GRASS[(c + r) % 2]; ctx.fillRect(x, y, s + .5, s + .5);
    if (at > now) meadow(ctx, i, x, y, s);
  }

  // Wszystkie odkryte pola tworzą jedną grządkę z zaokrąglonym brzegiem.
  const bed = new Path2D(), nooks = new Path2D(), rim = new Path2D(), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * s, y = r * s;
    if (open(c, r)) bed.roundRect(x, y, s, s, corners.map(([a, b]) => open(c + a, r) || open(c, r + b) || open(c + a, r + b) ? 0 : R));
    else for (const [a, b] of corners) {
      if (!open(c + a, r) || !open(c, r + b)) continue;
      const px = a < 0 ? x : x + s, py = b < 0 ? y : y + s;
      nooks.moveTo(px, py); nooks.lineTo(px - a * R, py); nooks.quadraticCurveTo(px, py, px, py - b * R); nooks.closePath();
      rim.moveTo(px - a * R, py); rim.quadraticCurveTo(px, py, px, py - b * R);
    }
  }
  ctx.strokeStyle = EDGE; ctx.lineWidth = Math.max(3, s * .13); ctx.stroke(bed); ctx.stroke(rim);
  ctx.fillStyle = SOIL[0]; ctx.fill(bed); ctx.fill(nooks);

  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = `800 ${Math.round(s * .74)}px "Baloo 2", system-ui, sans-serif`;
  for (let i = 0; i < game.size; i++) {
    const [c, r] = view.pos(i), x = c * s, y = r * s, mx = x + s / 2, my = y + s / 2;
    if (view.shownAt[i] <= now) {
      if ((c + r) % 2 || why.has(i)) {
        ctx.fillStyle = why.has(i) ? '#ffe15c' : SOIL[1]; ctx.beginPath();
        ctx.roundRect(x, y, s, s, corners.map(([a, b]) => open(c + a, r) || open(c, r + b) || open(c + a, r + b) ? 0 : R)); ctx.fill();
      }
      if (r && !open(c, r - 1)) { ctx.fillStyle = '#7a523826'; ctx.fillRect(x + (open(c - 1, r) ? 0 : R * .5), y, s - (open(c - 1, r) ? 0 : R * .5) - (open(c + 1, r) ? 0 : R * .5), s * .11); }
      if (game.num[i]) { ctx.fillStyle = INK[game.num[i]]; ctx.fillText(game.num[i], mx, my + s * .24); }
      continue;
    }
    const mark = safe.has(i) ? '#3fb2ff' : bad.has(i) ? '#ff6f5e' : !lost && !won && i === view.pressed ? '#ffffff80' : !lost && !won && i === view.hover ? '#ffffff47' : null;
    if (mark) { ctx.fillStyle = mark; ctx.beginPath(); ctx.roundRect(x + s * .05, y + s * .05, s * .9, s * .9, s * .22); ctx.fill(); }

    const since = lost && view.blastAt ? now - view.blastAt.t - view.delay(i) : -1;
    ctx.save(); ctx.translate(mx, my);
    if (lost && game.mine[i] && !game.flag[i]) {
      if (since < 0) busy = true;
      if (since >= 0) { crater(ctx, i, s, game.hit.includes(i)); ctx.scale(.8, .8); bomb(ctx, s, false); }
      else if (since > -FUSE) { const k = pop(1 + since / FUSE) * (1 + Math.sin(now / 25) * .05); ctx.scale(k, k); bomb(ctx, s, true); }
    } else if (game.flag[i]) {
      const grow = won && view.wonAt !== null ? (now - view.wonAt - view.far(i, view.wonFrom) * 40) / 380 : -1;
      const drop = Math.min(1, (now - view.flagAt[i]) / 200);
      if (drop < 1 || won && grow < 1) busy = true;
      if (grow > 0) { const k = pop(grow); ctx.translate(0, s * .3 * (1 - k)); ctx.scale(k, k); plant(ctx, i, s); }
      else { ctx.translate(0, (drop - 1) * s * .5); ctx.scale(.5 + drop * .5, .5 + drop * .5); flag(ctx, s); }
      if (lost && !game.mine[i]) {
        if (since < 0) busy = true;
        else for (const [w, color] of [[.17, '#fff'], [.09, '#3a2a20']]) { line(ctx, color, s * w, -s * .27, -s * .27, s * .27, s * .27); line(ctx, color, s * w, s * .27, -s * .27, -s * .27, s * .27); }
      }
    }
    ctx.restore();
  }
  if (view.cursor >= 0) {
    const [c, r] = view.pos(view.cursor);
    ctx.beginPath(); ctx.roundRect(c * s + 3, r * s + 3, s - 6, s - 6, s * .2);
    ctx.lineWidth = 6; ctx.strokeStyle = '#28502a'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
  }
  return busy;
}
