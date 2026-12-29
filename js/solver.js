// Wnioskowanie wyłącznie z tego, co widzi gracz: odkrytych cyfr i pól uznanych za miny.
// view = { size, mines, around, open, num, known }; open[i] i known[i] to 0 albo 1.

const GLOBAL_LIMIT = 24;   // od tylu zakrytych pól w dół liczymy też pozostałe miny
const NODE_LIMIT = 20000;

function constraints(view) {
  const list = [];
  for (let i = 0; i < view.size; i++) {
    if (!view.open[i]) continue;
    let need = view.num[i];
    const cells = [];
    for (const n of view.around[i]) {
      if (view.known[n]) need--;
      else if (!view.open[n]) cells.push(n);
    }
    if (cells.length) list.push({ at: i, need, cells });
  }
  return list;
}

function single(list) {
  const steps = [];
  for (const c of list) {
    if (c.need === 0) steps.push({ rule: 'single', safe: c.cells, mines: [], why: [c.at] });
    else if (c.need === c.cells.length) steps.push({ rule: 'single', safe: [], mines: c.cells, why: [c.at] });
  }
  return steps;
}

// Jeśli A potrzebuje o tyle min więcej niż B, ile ma pól poza B,
// to wszystkie te pola są minami, a pola należące tylko do B są puste.
function pairs(list) {
  const steps = [], byCell = new Map();
  for (const c of list) for (const x of c.cells) byCell.has(x) ? byCell.get(x).push(c) : byCell.set(x, [c]);
  for (const a of list) {
    const near = new Set(a.cells.flatMap(x => byCell.get(x)));
    near.delete(a);
    for (const b of near) {
      const onlyA = a.cells.filter(x => !b.cells.includes(x));
      if (a.need - b.need !== onlyA.length) continue;
      const onlyB = b.cells.filter(x => !a.cells.includes(x));
      if (onlyA.length || onlyB.length) steps.push({ rule: 'pair', safe: onlyB, mines: onlyA, why: [a.at, b.at] });
    }
  }
  return steps;
}

function components(list) {
  const parent = new Map();
  const find = x => { while (parent.get(x) !== x) x = parent.get(x); return x; };
  for (const c of list) for (const x of c.cells) {
    if (!parent.has(x)) parent.set(x, x);
    parent.set(find(x), find(c.cells[0]));
  }
  const groups = new Map();
  for (const c of list) {
    const r = find(c.cells[0]);
    groups.has(r) ? groups.get(r).push(c) : groups.set(r, [c]);
  }
  return [...groups.values()];
}

// Szuka układu min zgodnego z cyframi, w którym pole `cell` ma wartość `value`.
// Zwraca układ (Map), null przy sprzeczności albo undefined po przekroczeniu limitu.
function findLayout(list, cell, value) {
  const byCell = new Map(), left = list.map(c => ({ need: c.need, free: c.cells.length }));
  list.forEach((c, k) => { for (const x of c.cells) byCell.has(x) ? byCell.get(x).push(k) : byCell.set(x, [k]); });
  const val = new Map(), trail = [];
  let nodes = 0;
  const undo = mark => {
    while (trail.length > mark) {
      const x = trail.pop();
      for (const k of byCell.get(x)) { left[k].free++; left[k].need += val.get(x); }
      val.delete(x);
    }
  };
  const assign = (x0, v0) => {
    const queue = [[x0, v0]];
    while (queue.length) {
      const [x, v] = queue.pop();
      if (val.has(x)) { if (val.get(x) !== v) return false; continue; }
      val.set(x, v); trail.push(x);
      for (const k of byCell.get(x)) { left[k].free--; left[k].need -= v; }
      for (const k of byCell.get(x)) {
        const { need, free } = left[k];
        if (need < 0 || need > free) return false;
        if (free && (need === 0 || need === free))
          for (const y of list[k].cells) if (!val.has(y)) queue.push([y, need ? 1 : 0]);
      }
    }
    return true;
  };
  const search = () => {
    if (++nodes > NODE_LIMIT) return undefined;
    let best = -1;
    for (let k = 0; k < left.length; k++) if (left[k].free && (best < 0 || left[k].free < left[best].free)) best = k;
    if (best < 0) return true;
    const x = list[best].cells.find(y => !val.has(y));
    for (const v of [1, 0]) {
      const mark = trail.length;
      if (assign(x, v)) { const r = search(); if (r !== false) return r; }
      undo(mark);
    }
    return false;
  };
  if (!assign(cell, value)) return null;
  const r = search();
  return r === true ? val : r === false ? null : undefined;
}

function forced(list, rule, why) {
  const cells = [...new Set(list.flatMap(c => c.cells))];
  const seen = new Map(cells.map(x => [x, 0]));       // bit 1: bywa pusty, bit 2: bywa miną
  const note = layout => { for (const [x, v] of layout) seen.set(x, seen.get(x) | (v ? 2 : 1)); };
  const safe = [], mines = [];
  for (const x of cells) for (const v of [0, 1]) {
    if (seen.get(x) & (v ? 2 : 1)) continue;
    const layout = findLayout(list, x, v);
    if (layout) note(layout);
    else if (layout === null) (v ? safe : mines).push(x);
  }
  return safe.length || mines.length ? [{ rule, safe, mines, why }] : [];
}

/** Kroki najprostszej metody, która cokolwiek daje. Pusta lista oznacza, że trzeba by zgadywać. */
export function deduce(view, accept = () => true) {
  const list = constraints(view);
  let steps = single(list).filter(accept);
  if (steps.length) return steps;
  steps = pairs(list).filter(accept);
  if (steps.length) return steps;
  steps = components(list).flatMap(g => forced(g, 'layouts', g.map(c => c.at))).filter(accept);
  if (steps.length) return steps;

  const cells = [];
  let need = view.mines;
  for (let i = 0; i < view.size; i++) {
    if (view.known[i]) need--;
    else if (!view.open[i]) cells.push(i);
  }
  if (!cells.length) return [];
  if (need === 0) return [{ rule: 'count', safe: cells, mines: [], why: [] }].filter(accept);
  if (need === cells.length) return [{ rule: 'count', safe: [], mines: cells, why: [] }].filter(accept);
  if (cells.length > GLOBAL_LIMIT) return [];
  return forced([...list, { need, cells }], 'count', list.map(c => c.at)).filter(accept);
}
