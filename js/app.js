import { Game, LEVELS } from './board.js';
import { face, led } from './pixels.js';
import { Fx } from './fx.js';
import { grassColor } from './garden.js';
import { Sound } from './sound.js';
import { View } from './view.js';
import { clock, explain, rate, tally } from './text.js';

const $ = id => document.getElementById(id);
const canvas = $('c'), view = new View(canvas);
const KEY = 'saper';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* tryb prywatny */ } };
saved.best ??= {}; saved.stats ??= {}; saved.sound ??= true;
if (saved.look !== 'klasyczny') saved.look = 'ogrod';
const fx = new Fx($('fx')), sound = new Sound(saved.sound);
const garden = () => saved.look === 'ogrod';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let game, ranked, elapsed, since, flagging = false, hint = null;

const time = () => elapsed + (since === null ? 0 : performance.now() - since);
const run = on => { elapsed = time(); since = on ? performance.now() : null; };

const say = text => { $('msg').textContent = text; };

function start(level, shared) {
  game = new Game(level, shared);
  fx.clear(); sound.hush(); closeCard();
  ranked = !shared; elapsed = 0; since = null; hint = null;
  saved.level = level; save();
  if (!shared && location.hash) history.replaceState(null, '', location.pathname + location.search);
  view.setGame(game);
  say(shared ? 'To plansza z linku. Pierwszy ruch jest już zrobiony.' : 'Odkryj dowolne pole. Pierwszy ruch jest zawsze bezpieczny.');
  if (shared) { view.reveal(game.reveal(shared.start), shared.start); view.show([shared.start]); }
  status();
}

const over = () => game.state === 'won' || game.state === 'lost';
function status() {
  document.body.classList.toggle('night', game.state === 'won' && garden());
  document.body.classList.toggle('smoke', game.state === 'lost' && garden());
  $('level').value = game.level;
  $('hint').disabled = game.state !== 'play';
  $('after').hidden = !over();
  meter('left', game.mines - game.flags, 'Pozostałe miny');
  mood();
  tick();
}
const ICONS = {
  left: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 29V4" stroke="#7a5238" stroke-width="3.5" stroke-linecap="round"/><path fill="#f0522f" d="M9.5 4.5q8-3 18 1l-4 6 4 6q-9-3-18 0z"/></svg>',
  time: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="17" r="12" fill="#fff" stroke="#7a5238" stroke-width="3"/><path d="M16 10v7l4.5 3" fill="none" stroke="#f0522f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
function tick() {
  meter('time', Math.floor(time() / 1000), 'Czas w sekundach');
  // Słońce wędruje po niebie i zachodzi po dziesięciu minutach.
  const day = Math.min(1, time() / 600000);
  $('sun').style.left = 26 + day * 66 + '%'; $('sun').style.top = 62 - Math.sin(.35 + day * 2.8) * 48 + '%';
}
function meter(id, value, name) {
  const el = $(id);
  if (el.dataset.value === String(value)) return;
  el.dataset.value = value; if (garden()) el.innerHTML = `${ICONS[id]}<b>${id === 'time' ? String(Math.min(999, value)).padStart(3, '0') : value}</b>`; else el.replaceChildren(led(value)); el.setAttribute('aria-label', `${name}: ${value}`);
}
function mood() {
  const now = over() ? game.state : view.pressed >= 0 ? 'press' : 'ready';
  if ($('new').dataset.mood !== now) face($('face'), $('new').dataset.mood = now);
}
function hold(i) {
  const live = game.state === 'ready' || game.state === 'play';
  view.pressed = live && i >= 0 && !game.open[i] && !game.flag[i] && !flagging ? i : -1;
  view.draw(); mood();
}

function setHint(h) { hint = view.hint = h; view.draw(); }

function reveal(i) {
  if (i < 0) return;
  const before = game.state;
  const cells = game.reveal(i);
  if (game.state === before && !cells.length) return;
  setHint(null);
  if (since === null) run(true);
  if (cells.length) { sound.dig(cells.length); turf(cells, i); }
  view.reveal(cells, i);
  if (game.state === 'lost') {
    run(false); view.blast(game.hit[0]); blast(); navigator.vibrate?.(200);
    finish(false); say('Mina.'); showCard(garden() ? 2600 : 1000);
  } else if (game.state === 'won') {
    run(false);
    finish(true);
    view.win(i); sound.win();
    if (garden()) fx.fireworks(() => sound.launch(), side => sound.burst(side));
    say(`Wygrana w ${clock(time())}.${result.record ? ' To Twój nowy rekord.' : ''}`); showCard(garden() ? 1500 : 600);
  } else say('');
  status();
}

/** Darń wylatuje w tym samym rytmie, w jakim odsłania się ziemia. */
function turf(cells, from) {
  if (!garden() || calm.matches) return;
  const every = Math.ceil(cells.length / 60);
  cells.forEach((n, k) => {
    const at = k % every ? null : view.center(n);
    if (at) fx.after(view.far(n, from) * 22, () => fx.turf(...at, view.cell, grassColor(...view.pos(n))));
  });
}

function blast() {
  sound.boom(true); sound.lose();
  if (!garden() || calm.matches) return;
  document.querySelector('.win').animate([0, -9, 8, -6, 5, -2, 0].map((x, k) => ({ transform: `translate(${x}px,${k % 2 ? 4 : -3}px)` })), 420);
  for (const n of game.mine.keys()) {
    if (!game.mine[n] || game.flag[n]) continue;
    const first = n === game.hit[0];
    fx.after(view.delay(n), () => {
      const at = view.center(n);
      if (at) fx.explode(...at, view.cell, first ? '#ff8a1f' : '#ffb02e', first);
      if (!first) sound.boom(false);
    });
  }
}

function flag(i) {
  if (i < 0 || !game.toggleFlag(i)) return;
  view.flagAt[i] = calm.matches ? 0 : performance.now(); sound.flag(game.flag[i]);
  setHint(null); say(''); view.draw(); status();
}

function showHint() {
  if (game.state !== 'play') return;
  if (!hint) {
    ranked = false;
    setHint(game.hint()); sound.hint(); say(explain(hint, game.num, safeColor()));
    if (hint) view.show([...hint.safe.slice(0, 1), ...hint.mines.slice(0, 1), ...hint.wrong.slice(0, 1), ...hint.why.slice(0, 1)]);
    return;
  }
  const { safe, mines, wrong } = hint;
  for (const i of [...mines, ...wrong]) flag(i);
  for (const i of safe) if (!game.open[i]) reveal(i);
}

function undo() {
  if (game.state !== 'lost') return;
  fx.clear(); sound.hush(); closeCard();
  game.undo(); ranked = false; view.blastAt = null; run(true); view.draw();
  say('Ruch cofnięty. Podpowiedź pokaże, co wiadomo na pewno.'); status();
}

async function share() {
  const url = `${location.origin}${location.pathname}#${game.level}-${game.start}-${game.seed.toString(36)}`;
  try { await navigator.clipboard.writeText(url); say('Link do tej planszy skopiowany.'); }
  catch { location.hash = url.split('#')[1]; say('Link do tej planszy jest w pasku adresu.'); }
}

function fromLink() {
  const [, level, at, seed] = /^#(\w+)-(\d+)-([0-9a-z]{1,7})$/.exec(location.hash) ?? [];
  if (!Object.hasOwn(LEVELS, level ?? '')) return null;
  const { w, h } = LEVELS[level], start = Number(at), n = parseInt(seed, 36);
  return start < w * h && n < 2 ** 32 ? { level, start, seed: n } : null;
}

const safeColor = () => garden() ? 'niebieskie' : 'zielone';
function setLook(look) {
  saved.look = view.look = look; document.body.dataset.look = look; sound.retro = !garden(); save();
  if (!game) return;
  fx.clear(); closeCard();
  for (const id of ['left', 'time']) delete $(id).dataset.value;
  status(); view.fit();
  if (hint) say(explain(hint, game.num, safeColor()));
}
function setSound() { sound.set(saved.sound = !saved.sound); save(); $('sound').setAttribute('aria-pressed', saved.sound); sound.flag(true); }
$('sound').setAttribute('aria-pressed', saved.sound);
$('sound').onclick = setSound;

// Ekran końcowy
let cardTimer, result;
function finish(win) {
  const t = time(), old = saved.best[game.level], record = win && ranked && (!old || t < old);
  result = { t, old, record, ranked };
  if (!ranked) return;
  if (record) saved.best[game.level] = t;
  saved.stats[game.level] = tally(saved.stats[game.level], win); save();
}
function closeCard() { clearTimeout(cardTimer); $('card').hidden = true; }
function showCard(wait = 0) {
  clearTimeout(cardTimer);
  cardTimer = setTimeout(openCard, calm.matches ? 0 : wait);
}
function openCard() {
  const won = game.state === 'won', level = LEVELS[game.level], best = saved.best[game.level], s = saved.stats[game.level];
  const seconds = Math.floor(result.t / 1000), done = game.open.reduce((a, b) => a + b, 0) / (game.size - game.mines);
  $('verdict').textContent = !won ? 'Mina!' : result.record ? 'Nowy rekord!' : 'Wygrana!';
  $('got').textContent = clock(result.t);
  $('note').textContent = !won ? `Odkryte ${Math.floor(done * 100)}% planszy. Po cofnięciu ruchu gra nie liczy się do rekordu.`
    : result.ranked ? rate(result.t, level) : 'Ta gra nie liczy się do rekordu, bo była z podpowiedzią, cofnięciem ruchu albo z linku.';
  const row = (name, value, extra = '', met = false) => {
    const box = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'), small = document.createElement('small');
    dt.textContent = name; dd.textContent = value; small.textContent = extra; dd.prepend(small); box.classList.toggle('met', met); box.append(dt, dd);
    return box;
  };
  $('stats').replaceChildren(
    row('Twój rekord', best ? clock(best) : 'brak', result.record && result.old ? `wcześniej ${clock(result.old)}` : ''),
    row('Spoko czas', `do ${clock(level.ok * 1000)}`, '', won && result.ranked && seconds <= level.ok),
    row('Świetny czas', `do ${clock(level.great * 1000)}`, '', won && result.ranked && seconds <= level.great),
    row(`Wygrane, ${level.name.toLowerCase()}`, s ? `${s.won} z ${s.played}` : 'brak', s ? `${Math.round(s.won / s.played * 100)}%` : ''),
    row('Seria wygranych', s?.streak ?? 0, s?.top ? `najlepsza ${s.top}` : ''));
  $('back').hidden = won; $('card').hidden = false; $('card').focus({ preventScroll: true, focusVisible: false });
}
function peek() { closeCard(); $('result').focus({ focusVisible: false }); }
$('close').onclick = $('peek').onclick = peek; $('result').onclick = () => showCard();
$('again').onclick = $('next').onclick = () => start(game.level); $('back').onclick = undo;
addEventListener('pointerdown', e => { if (!$('card').hidden && !e.target.closest('#card, #tip, header')) closeCard(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('card').hidden && !$('rules').open && menu.hidden) peek(); });

// Menu „Gra”
const ITEMS = [
  ['Nowa gra', () => start(game.level), null, '', null, 'N'], null,
  ...Object.entries(LEVELS).map(([id, l]) => [l.name, () => start(id), () => game.level === id, 'retro', null, `${l.w} × ${l.h}`]), [null, 'retro'],
  ['Stawiaj flagi kliknięciem', () => { flagging = !flagging; }, () => flagging],
  ['Kopiuj link do planszy', share, null, '', () => game.start === null], null,
  ['Dźwięk', setSound, () => saved.sound],
  ['Styl klasyczny', () => setLook('klasyczny'), null, 'garden'], ['Styl Ogród', () => setLook('ogrod'), null, 'retro'],
  ['Zasady', () => $('rules').showModal(), null, 'garden'],
];
const menu = $('menu');
function toggleMenu(show) {
  menu.hidden = !show; $('menuBtn').setAttribute('aria-expanded', show);
  if (!show) return;
  menu.replaceChildren(...ITEMS.map(item => {
    if (!item || !item[0]) { const hr = document.createElement('hr'); hr.className = item?.[1] ?? ''; return hr; }
    const [text, run, checked, only = '', off, detail] = item, b = document.createElement('button');
    b.className = only; b.setAttribute('role', checked ? 'menuitemcheckbox' : 'menuitem'); b.disabled = !!off?.();
    if (checked) b.setAttribute('aria-checked', checked());
    b.onclick = () => { toggleMenu(false); run(); };
    b.textContent = text;
    if (detail) { const small = document.createElement('small'); small.textContent = detail; b.append(small); }
    return b;
  }));
}
$('menuBtn').onclick = () => { toggleMenu(menu.hidden); menu.querySelector('button')?.focus({ focusVisible: false }); };
addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#menu, #menuBtn')) toggleMenu(false); });
menu.addEventListener('keydown', e => {
  const list = [...menu.querySelectorAll('button:enabled')].filter(b => b.offsetParent), at = list.indexOf(document.activeElement);
  if (e.key === 'Escape') { toggleMenu(false); $('menuBtn').focus(); }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); list.at((at + (e.key === 'ArrowDown' ? 1 : -1)) % list.length).focus(); }
});
for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, () => sound.unlock(), true);

// Mysz i dotyk
let press = null, swallow = false;
canvas.addEventListener('pointerdown', e => {
  view.cursor = -1; view.draw(); swallow = false;
  clearTimeout(press?.timer); press = null;
  const i = view.pick(e);
  if (e.button === 0) hold(i);
  if (e.pointerType === 'mouse') return;
  press = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { swallow = true; hold(-1); navigator.vibrate?.(25); flag(i); }, 380) };
});
canvas.addEventListener('pointermove', e => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) clearTimeout(press.timer); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { clearTimeout(press?.timer); if (view.pressed >= 0) hold(-1); });
canvas.addEventListener('pointerleave', () => { view.hover = -1; view.draw(); if (view.pressed >= 0) hold(-1); });
canvas.addEventListener('pointermove', e => {
  const i = e.pointerType === 'mouse' ? view.pick(e) : -1;
  if (i !== view.hover) { view.hover = i; view.draw(); }
});
canvas.addEventListener('click', e => {
  if (swallow) { swallow = false; return; }
  const i = view.pick(e);
  if (i >= 0 && flagging && !game.open[i] && game.state === 'play') flag(i); else reveal(i);
});
canvas.addEventListener('contextmenu', e => { e.preventDefault(); if (!press) flag(view.pick(e)); });

// Klawiatura
const describe = i => {
  const [c, r] = view.pos(i);
  const what = game.open[i] ? (game.num[i] || 'puste') : game.flag[i] ? 'flaga' : 'zakryte';
  $('live').textContent = `Wiersz ${r + 1}, kolumna ${c + 1}: ${what}`;
};
const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
canvas.addEventListener('keydown', e => {
  const move = MOVES[e.key];
  if (!move && e.key !== ' ' && e.key !== 'Enter' && e.key.toLowerCase() !== 'f') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  if (view.cursor < 0) view.cursor = view.at(view.cols >> 1, view.rows >> 1);
  else if (move) {
    const [c, r] = view.pos(view.cursor), to = view.at(c + move[0], r + move[1]);
    if (to >= 0) view.cursor = to;
  } else if (e.key.toLowerCase() === 'f') flag(view.cursor);
  else reveal(view.cursor);
  describe(view.cursor); view.show([view.cursor]); view.draw();
});
canvas.addEventListener('blur', () => { view.cursor = -1; view.draw(); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || $('rules').open) return;
  if (e.key.toLowerCase() === 'h') showHint();
  if (e.key.toLowerCase() === 'n') start(game.level);
});

$('level').append(...Object.entries(LEVELS).map(([id, l]) => new Option(l.name, id)));
$('level').onchange = e => { start(e.target.value); e.target.blur(); };
$('new').onclick = () => start(game.level);
$('hint').onclick = showHint;
$('help').onclick = () => $('rules').showModal();

setInterval(() => { if (since !== null) tick(); }, 250);
document.addEventListener('visibilitychange', () => { if (game.state === 'play' && elapsed + (since ?? 0) > 0) run(!document.hidden); });
addEventListener('resize', () => view.fit());
document.fonts?.load('800 20px "Baloo 2"').then(() => view.draw(), () => {});

function open() {
  const link = fromLink();
  if (link) start(link.level, link); else start(Object.hasOwn(LEVELS, saved.level ?? '') ? saved.level : 'latwy');
}
addEventListener('hashchange', () => { if (fromLink()) open(); });
setLook(saved.look);
open();
