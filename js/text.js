export const clock = ms => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Ocenia czas wygranej względem progów poziomu. */
export function rate(ms, { ok, great }) {
  const s = Math.floor(ms / 1000), gap = goal => s - goal < 60 ? `${s - goal} s` : `${clock((s - goal) * 1000)} min`;
  if (s <= great) return 'Świetny czas!';
  if (s <= ok) return `Spoko czas! Do świetnego zabrakło ${gap(great)}.`;
  return `Do spoko czasu zabrakło ${gap(ok)}.`;
}

/** Dopisuje skończoną grę do statystyk poziomu. */
export function tally({ played = 0, won = 0, streak = 0, top = 0 } = {}, win) {
  streak = win ? streak + 1 : 0;
  return { played: played + 1, won: won + (win ? 1 : 0), streak, top: Math.max(top, streak) };
}

/** Zamienia krok solvera na wyjaśnienie dla gracza. `color` to nazwa koloru bezpiecznych pól. */
export function explain(hint, num, color = 'zielone') {
  if (!hint) return 'Tu nie mam podpowiedzi.';
  const { rule, safe, mines, wrong, why } = hint;
  if (rule === 'flag') return wrong.length === 1 ? 'Ta flaga stoi na polu bez miny.' : 'Te flagi stoją na polach bez min.';
  const s = safe.length === 1 ? `${color} pole jest bezpieczne` : `${color} pola są bezpieczne`;
  const m = mines.length === 1 ? 'na czerwonym polu jest mina' : 'na czerwonych polach są miny';
  const both = [safe.length && s, mines.length && m].filter(Boolean).join(', a ');
  if (rule === 'single') return safe.length
    ? `Cyfra ${num[why[0]]} ma już komplet flag, więc ${s}.`
    : `Cyfra ${num[why[0]]} potrzebuje min na wszystkich zakrytych polach obok, więc ${m}.`;
  if (rule === 'pair') return `Porównaj cyfry ${num[why[0]]} i ${num[why[1]]}. Część zakrytych pól mają wspólną, a z różnicy wynika, że ${both}.`;
  if (rule === 'layouts') return `Pasuje tu kilka układów min, ale w każdym z nich ${both}.`;
  return `Policz miny, które zostały. Z ich liczby wynika, że ${both}.`;
}
