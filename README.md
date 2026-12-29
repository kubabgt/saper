# 💣 Saper

Saper, w którym nigdy nie trzeba zgadywać. Każdą planszę da się przejść samą logiką, a jak utkniesz, podpowiedź pokaże ruch i wytłumaczy, skąd to wiadomo. Do tego kret w kasku, wybuchy i fajerwerki.

### 👉 [Zagraj](https://kubabgt.github.io/saper/)

![Styl Ogród: kret w kasku, łąka i wykopane grządki z cyframi](img/zrzut.jpg)

## ✨ Co tu jest

- trzy poziomy: łatwy, średni i trudny
- podpowiedzi z wyjaśnieniem, a nie tylko „kliknij tu”
- słońce wędruje po niebie razem z czasem, a po wygranej zapada noc i z flag wyrastają kwiaty i marchewki
- na koniec ekran z czasem, rekordem i serią wygranych, który można zamknąć i obejrzeć planszę
- link do dokładnie tej samej planszy, żeby pościgać się ze znajomymi

W menu jest też styl klasyczny, dla tych, co pamiętają stare komputery w szkole:

![Styl klasyczny z podpowiedzią: porównanie dwóch cyfr wskazuje bezpieczne pole](img/klasyczny.jpg)

## 🎮 Sterowanie

| | Mysz | Dotyk | Klawiatura |
| --- | --- | --- | --- |
| odkryj pole | kliknięcie | dotknięcie | strzałki i spacja |
| postaw flagę | prawy przycisk | przytrzymanie | F |
| odkryj sąsiadów cyfry z kompletem flag | kliknij cyfrę | dotknij cyfry | spacja na cyfrze |

`H` daje podpowiedź (drugi raz robi ruch za Ciebie), a `N` zaczyna nową grę.

## 🤓 Jak to działa (w skrócie)

Solver widzi tylko to, co gracz, i próbuje po kolei: jedna cyfra, dwie cyfry naraz, wszystkie możliwe układy min, a na końcu liczenie, ile min zostało. Podpowiedź to pierwsza rzecz, która zadziała.

Plansza losuje się po pierwszym kliknięciu i od razu dostaje ją solver. Jak utknie, kilka min zmienia miejsce i próbujemy znowu, aż da się przejść całość.

Testy porównują solver ze sprawdzeniem wszystkich 65 536 układów na małych planszach. Dźwięki powstają na żywo w Web Audio, nie ma żadnych plików.

## 📁 Co jest w folderach

| Gdzie | Co tam jest |
| --- | --- |
| `js/solver.js` | szuka pewnych ruchów |
| `js/board.js` | losowanie plansz i zasady gry |
| `js/garden.js, js/classic.js` | rysowanie obu stylów |
| `js/pixels.js` | cyfry, licznik i buźka do stylu klasycznego |
| `js/view.js` | plansza na ekranie, przewijanie i animacje |
| `js/fx.js, js/sound.js` | wybuchy, fajerwerki i dźwięki |
| `js/text.js` | teksty podpowiedzi i ocena czasu |
| `js/app.js` | skleja wszystko razem |
| `test/` | testy solvera, plansz i podpowiedzi |
| `css/` | wygląd strony |
| `img/` | zrzuty do tego README |
| `index.html` | strona, od niej wszystko startuje |

## 🚀 Jak odpalić u siebie

Nic nie trzeba instalować ani budować, wystarczy zwykły serwer plików:

```
python -m http.server
```

i wchodzisz na http://localhost:8000. Testy (potrzebny Node): `npm test`.
