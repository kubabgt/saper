// Rysunki z pikseli: cyfry, mina, flaga, buźka i licznik, wszystko w skali 1:1.
const DIGITS = [
  '...##.. ..###.. .####.. #####.. ..###.. ..###.. ..###.. ..###.. ####### #######',
  '.########. ########## ###....### .......### .....####. ...#####.. .#####.... ####...... ########## ##########',
  '#########. ########## .......### .......### ...######. ...######. .......### .......### ########## #########.',
  '...###.### ...###.### ..###..### ..###..### ########## ########## .......### .......### .......### .......###',
  '########## ########## ###....... ###....... #########. ########## .......### .......### ########## #########.',
  '.########. #########. ###....... ###....... #########. ########## ###....### ###....### ########## .########.',
  '########## ########## .......### .......### ......###. ......###. .....###.. .....###.. ....###... ....###...',
  '.########. ########## ###....### ###....### .########. .########. ###....### ###....### ########## .########.',
];
// Rysunki powstają w powiększeniu, a przeglądarka zmniejsza je do rozmiaru okna: krawędzie są miękkie, nie poszarpane.
const SHARP = 6;
const INK = ['#0000ff', '#007b00', '#ff0000', '#00007b', '#7b0000', '#007b7b', '#000000', '#7b7b7b'];

const sprite = (rows, colors) => ({ rows: rows.trim().split(/\s+/), colors });
const NUMBERS = DIGITS.map((d, i) => sprite(d, { '#': INK[i] }));
const MINE = sprite(`
......#......
......#......
..#.#####.#..
...#######...
..##oo#####..
..##oo#####..
#############
..#########..
..#########..
...#######...
..#.#####.#..
......#......
......#......`, { '#': '#000', o: '#fff' });
const FLAG = sprite(`
...rr...
.rrrr...
rrrrr...
.rrrr...
...rr...
....#...
....#...
..####..
########
########`, { r: '#ff0000', '#': '#000' });
const CROSS = sprite(`
x.........x
xx.......xx
.xx.....xx.
..xx...xx..
...xx.xx...
....xxx....
...xx.xx...
..xx...xx..
.xx.....xx.
xx.......xx
x.........x`, { x: '#e00000' });

/** Rysuje znak pośrodku pola 16 × 16. */
export function draw(ctx, what, x, y) {
  const { rows, colors } = { mine: MINE, flag: FLAG, cross: CROSS }[what] ?? NUMBERS[what - 1];
  const left = x + Math.ceil((16 - rows[0].length) / 2), top = y + Math.ceil((16 - rows.length) / 2);
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (colors[ch]) { ctx.fillStyle = colors[ch]; ctx.fillRect(left + c, top + r, 1, 1); }
  }));
}

/** Buźka na siatce 17 × 17 z klasycznego panelu: ready, press, won albo lost. */
export function face(canvas, mood) {
  const ctx = canvas.getContext('2d'), scale = 12;
  canvas.width = canvas.height = 17 * scale; ctx.scale(scale, scale);
  const line = path => ctx.stroke(new Path2D(path));
  ctx.strokeStyle = '#000'; ctx.lineWidth = 1.1; ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.arc(8.5, 8.5, 7.9, 0, 7); ctx.fillStyle = '#ff0'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#000';
  if (mood === 'won') {
    ctx.fill(new Path2D('M1.5 5H15.5V6H13.5L12.5 8H10.5L9.5 6H7.5L6.5 8H4.5L3.5 6H1.5Z'));
  } else if (mood === 'lost') {
    line('M4.5 4.5 7.5 7.5M7.5 4.5 4.5 7.5M9.5 4.5 12.5 7.5M12.5 4.5 9.5 7.5');
  } else { for (const x of [5, 10]) { ctx.beginPath(); ctx.roundRect(x, 4.8, 2, 2.6, .5); ctx.fill(); } }
  if (mood === 'press') { ctx.beginPath(); ctx.arc(8.5, 11.3, 1.7, 0, 7); ctx.stroke(); }
  else line(mood === 'lost' ? 'M4.6 13 5.8 11.8Q6.5 11.1 7.4 11.1H9.6Q10.5 11.1 11.2 11.8L12.4 13' : 'M4.4 10.2 5.7 11.7Q6.4 12.4 7.3 12.4H9.7Q10.6 12.4 11.3 11.7L12.6 10.2');
}

const LIT = { 0: '012345', 1: '12', 2: '01346', 3: '01236', 4: '1256', 5: '02356', 6: '023456', 7: '012', 8: '0123456', 9: '012356', '-': '6' };

/** Numer segmentu, do którego należy piksel cyfry 13 × 23, albo -1. */
function segment(x, y) {
  const top = y - 1, bottom = 21 - y, left = x - 1, right = 11 - x, side = Math.min(left, right);
  if (Math.abs(y - 11) <= 1 && side >= 1 + Math.abs(y - 11)) return 6;
  if (top >= 0 && top < 3 && side > top) return 0;
  if (bottom >= 0 && bottom < 3 && side > bottom) return 3;
  if (side < 0 || side > 2) return -1;
  const upper = y < 11, from = upper ? top : bottom, to = Math.abs(y - 11) - 1;
  if (from <= side || to < side) return -1;
  return left < right ? (upper ? 5 : 4) : (upper ? 1 : 2);
}

/** Trzycyfrowy licznik: zgaszone segmenty widać jako ciemną kratkę. */
export function led(value) {
  const n = Math.max(-99, Math.min(999, value)), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  const text = n < 0 ? '-' + String(-n).padStart(2, '0') : String(n).padStart(3, '0');
  canvas.width = 39 * SHARP; canvas.height = 23 * SHARP; canvas.className = 'px'; canvas.style.cssText = '--w:39;--h:23'; ctx.scale(SHARP, SHARP);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 39, 23);
  [...text].forEach((ch, k) => {
    for (let y = 0; y < 23; y++) for (let x = 0; x < 13; x++) {
      const s = segment(x, y);
      if (s < 0) continue;
      if (LIT[ch].includes(s)) ctx.fillStyle = '#ff0000'; else if ((x + y) % 2) ctx.fillStyle = '#480000'; else continue;
      ctx.fillRect(k * 13 + x, y, 1, 1);
    }
  });
  ctx.fillStyle = '#5a5a5a'; ctx.fillRect(13, 0, .5, 23); ctx.fillRect(26, 0, .5, 23);
  return canvas;
}
