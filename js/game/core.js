"use strict";
// Общее: помощники, достижения, настройки, сохранение
const $ = (i) => document.getElementById(i),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  rnd = (n) => (Math.random() * n) | 0;
const KEY = "vera_save",
  OPT = "vera_opt",
  ACK = "vera_ach";
let ach = {};
try {
  ach = JSON.parse(localStorage[ACK] || "{}");
} catch (e) {}
const ACH = {
  cp: ["Первая точка", "Дойти до первой контрольной точки"],
  ghosts: ["Пуганый", "Пережить 10 призраков"],
  salt: ["Соль в лицо", "Попасть солью в Хозяина"],
  e1: ["Исходящий вызов", "Открыть первую концовку"],
  e2: ["Третий голос", "Открыть вторую концовку"],
  e3: ["Никого", "Открыть тайную концовку"],
  e4: ["Сестра", "Вывести Веру на лёгком уровне"],
  e5: ["Абонент", "Узнать правду на уровне 18+"],
  photos: ["Фотоальбом", "Собрать все 5 фотографий"],
  nodeath: ["Неуловимый", "Пройти, ни разу не попавшись"],
  nohide: ["Без укрытий", "Пройти, ни разу не спрятавшись"],
  hard: ["Кошмар", "Пройти на уровне 18+"],
  fast: ["Бегом отсюда", "Пройти быстрее 20 минут"],
};
const award = (k) => {
  if (ach[k]) return;
  ach[k] = Date.now();
  try {
    localStorage[ACK] = JSON.stringify(ach);
  } catch (e) {}
  setTimeout(() => {
    const t = document.getElementById("toast");
    t.textContent = "🏆 Достижение: " + ACH[k][0];
    t.classList.add("on");
    toastT = T + 4.5;
  }, 400);
};
const opt = Object.assign(
  { vv: 1, vol: 0.8, sens: 1, bright: 1, q: "high", bob: true, flash: true },
  (() => {
    try {
      return JSON.parse(localStorage[OPT] || "{}");
    } catch (e) {
      return {};
    }
  })(),
);
const saveOpt = () => {
  try {
    localStorage[OPT] = JSON.stringify(opt);
  } catch (e) {}
};
let saved = null;
try {
  saved = JSON.parse(localStorage[KEY] || "null");
} catch (e) {}
const newClk = () => [1 + rnd(11), 5 * (1 + rnd(11))];
const newSeq = () => {
  const a = [rnd(7)];
  while (a.length < 6) {
    const n = rnd(7);
    if (n != a[a.length - 1]) a.push(n);
  }
  return a;
};
const mix = (a) => {
  for (let i = a.length; i > 1; ) {
    const j = rnd(i--);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const fresh = (diff = "norm") => ({
  v: 2,
  diff,
  clk: newClk(),
  seq: newSeq(),
  nd: 3 + rnd(2),
  vo: mix([0, 1, 2]),
  coins: 4,
  bat: 100,
  cells: diff == "easy" ? 2 : 1,
  salt: 1,
  up: {},
  fuse: 0,
  power: false,
  safe: false,
  sh1: false,
  sh2: false,
  k14: false,
  k13: false,
  box: false,
  glow: false,
  bkey: false,
  vn: 0,
  steam: false,
  bag: false,
  vera: false,
  signed: "",
  intro: 0,
  photos: [],
  taken: [],
  notes: [],
  ev: {},
  open: [],
  deaths: 0,
  time: 0,
  p: [22, 28.6, 0],
});
// вибрация телефона при испугах и звонках (Android)
const buzz = (p) => {
  try {
    navigator.vibrate?.(p);
  } catch (e) {}
};
let scareT = -99; // когда был последний испуг
let S = saved || fresh(),
  mode = "menu",
  over = null;
