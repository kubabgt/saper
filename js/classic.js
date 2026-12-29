// Styl klasyczny: pole ma 16 × 16 pikseli. Rysujemy w całkowitym powiększeniu i wygładzamy do rozmiaru okna.
import { draw } from './pixels.js';

export const NATIVE = 16;
const FACE = '#bdbdbd', LIGHT = '#ffffff', SHADE = '#7b7b7b';

function raised(ctx, x, y, color) {
  const box = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  box(color, 0, 0, 16, 16);
  box(LIGHT, 0, 0, 15, 1); box(LIGHT, 0, 1, 14, 1); box(LIGHT, 0, 0, 1, 15); box(LIGHT, 1, 0, 1, 14);
  box(SHADE, 1, 15, 15, 1); box(SHADE, 2, 14, 14, 1); box(SHADE, 15, 1, 1, 15); box(SHADE, 14, 2, 1, 14);
}

export function paintClassic(view) {
  const { game, hint, cols, rows } = view, lost = game.state === 'lost';
  const safe = new Set(hint?.safe), bad = new Set(hint && [...hint.mines, ...hint.wrong]), why = new Set(hint?.why);
  const up = Math.max(1, Math.ceil(view.canvas.width / cols / NATIVE)), sheet = view.sheet ??= document.createElement('canvas'), ctx = sheet.getContext('2d');
  sheet.width = cols * NATIVE * up; sheet.height = rows * NATIVE * up; ctx.scale(up, up);
  for (let i = 0; i < game.size; i++) {
    const [c, r] = view.pos(i), x = c * NATIVE, y = r * NATIVE, open = view.shownAt[i] < Infinity;
    const bomb = lost && game.mine[i] && !game.flag[i], wrong = lost && game.flag[i] && !game.mine[i];
    if (open || bomb || wrong || i === view.pressed) {
      ctx.fillStyle = SHADE; ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = bomb && game.hit.includes(i) ? '#ff0000' : why.has(i) ? '#ffff00' : FACE; ctx.fillRect(x + 1, y + 1, 15, 15);
      if (bomb || wrong) draw(ctx, 'mine', x, y);
      else if (open && game.num[i]) draw(ctx, game.num[i], x, y);
      if (wrong) draw(ctx, 'cross', x, y);
    } else {
      raised(ctx, x, y, safe.has(i) ? '#00d000' : bad.has(i) ? '#ff5050' : FACE);
      if (game.flag[i]) draw(ctx, 'flag', x, y);
    }
  }
  if (view.cursor >= 0) {
    const [c, r] = view.pos(view.cursor);
    for (let k = 0; k < 40; k++) {
      const side = k / 10 | 0, n = k % 10, [a, b] = [[n, 0], [10, n], [10 - n, 10], [0, 10 - n]][side];
      ctx.fillStyle = k % 2 ? '#fff' : '#000'; ctx.fillRect(c * 16 + 2 + a, r * 16 + 2 + b, 1, 1);
    }
  }
  view.ctx.imageSmoothingQuality = 'high';
  view.ctx.drawImage(sheet, 0, 0, cols * view.cell, rows * view.cell);
  return false;
}
