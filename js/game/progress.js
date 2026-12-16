"use strict";
// Контрольные точки, предупреждения, подсказки, карта
const CPS_EASY = [
  ["Начало", () => S.intro >= 2],
  ["Свет включён", () => S.power],
  ["Сейф открыт", () => S.safe],
  ["Ключ от подвала", () => S.bkey],
  ["Вера с тобой", () => S.vera],
];
const CPS_FULL = [
  ["Начало", () => S.intro >= 2],
  ["Свет включён", () => S.power],
  ["Сейф открыт", () => S.safe],
  ["Колыбельная сыграна", () => S.k13],
  ["Чемодан открыт", () => S.bkey],
  ["Пар перекрыт", () => S.steam],
  ["Страница у тебя", () => S.bag],
  ["Имя вычеркнуто", () => !!S.signed],
];
// на лёгком уровне путь короче, поэтому и точек меньше
let CPS = CPS_FULL;
const cpsFor = () => (CPS = S.diff == "easy" ? CPS_EASY : CPS_FULL);
function cpTick() {
  if (mode != "play" || over || S.intro < 2) return;
  cpsFor();
  const o = S.cpn ?? -1;
  let n = o;
  while (n + 1 < CPS.length && CPS[n + 1][1]()) n++;
  if (n == o) return;
  S.cpn = n;
  const c = JSON.parse(JSON.stringify(S));
  delete c.cp;
  c.p = [P.x, P.z, P.yaw];
  c.open = World.doors.filter((d) => d.want).map((d) => d.id);
  S.cp = c;
  if (n > 0) {
    award("cp");
    toast("Контрольная точка: " + CPS[n][0].toLowerCase() + ". Прогресс сохранён");
    Snd.soft();
  }
  save();
}
function restoreCP() {
  const c = S.cp;
  if (!c) {
    spawnLobby();
    return CPS[0][0];
  }
  const n = JSON.parse(JSON.stringify(c));
  for (const k of ["deaths", "time", "nd", "coins", "cells", "salt", "up", "diff"]) n[k] = S[k];
  n.taken = [...new Set([...n.taken, ...S.taken.filter((t) => /^c\d/.test(t))])];
  for (const k in S.ev) if (/^w_|^t_|^rd$|^vd$|^fk1$/.test(k)) n.ev[k] = S.ev[k];
  n.cp = c;
  n.cpn = S.cpn;
  n.intro = 2;
  if (n.signed) n.ev.rage = 1;
  S = n;
  applyState();
  return CPS[S.cpn]?.[0] || CPS[0][0];
}
function cpHtml() {
  const n = S.cpn ?? 0;
  return (
    "<b>Контрольные точки.</b> Если тебя поймают, ты вернёшься к последней, а всё, что было после неё, сбросится.<br>" +
    CPS.slice(1)
      .map((c, i) =>
        i + 1 <= n ? "✓ " + c[0] : i + 1 == n + 1 ? "<b>→ " + c[0] + "</b>" : "○ " + c[0],
      )
      .join(" · ") +
    `<br>Сейчас сохранено: «${CPS[n][0]}».`
  );
}
const roomOf = (x, z) => {
  const k = World.zone[Math.floor(z)]?.[Math.floor(x)]?.k;
  return k && ROOMS[k] ? ROOMS[k][5] : "?";
};
function photoWhere() {
  return items
    .filter((i) => i.kind == "photo" && i.g.visible)
    .map((i) => roomOf(i.pos.x, i.pos.z) + (i.pos.z > 33 ? " (подвал)" : ""))
    .join(", ");
}
const WARN = [
  [
    "start",
    () => S.time > 14 && !sh && mode == "play",
    "Что происходит",
    "Твоя сестра Вера пропала девять лет назад. Сегодня ночью она позвонила из этого отеля. Найди её.<br><br><b>Сейчас:</b> найди 2 предохранителя и включи свет в щитовой. Иди за <b>красной стрелкой</b> под целью (вверху слева).<br><br><b>E</b> взять и открыть · <b>J</b> подсказка, если застрял · <b>M</b> карта · <b>F</b> фонарь.<br>Шкафы и кровати служат укрытиями.",
  ],
  [
    "owner",
    () => guest.visible && G.st != "off" && fl() == "u",
    "Хозяин",
    "Высокий в шляпе <b>видит свет фонаря</b> и <b>слышит бег</b>.<br><br>Если он тебя заметил, беги и спрячься в шкаф или под кровать, <b>пока он не смотрит</b>. Соль (Q) остановит его на 7 секунд.",
  ],
  [
    "vera",
    () => vera.visible && /crawl|rush|sniff|weep/.test(V.st),
    "Вера слепая",
    "Та Вера, что ползает, <b>ничего не видит</b>: ни тебя, ни свет фонаря.<br><br>Она идёт <b>только на звук шагов</b>. Бег она слышит издалека, обычный шаг вблизи. Рядом с ней <b>крадись (C)</b> и не бегай. Шкатулка (G) её успокаивает.",
  ],
  [
    "dolls",
    () => S.k13 && (zk(P.x, P.z) == "ball" || zk(P.x, P.z) == "bbg"),
    "Куклы проснулись",
    "Куклы двигаются, <b>только когда ты на них не смотришь</b>. Держи их в луче фонаря и отходи спиной. Если фонарь погаснет, они пойдут к тебе.",
  ],
  [
    "ghost",
    () => S.ev.fk1,
    "Это был призрак",
    "Невеста, мальчик-коридорный, утопленник: это прошлые гости отеля. Им тоже когда-то позвонили. Призраки только пугают и <b>не убивают</b>.<br><br>Убить могут только трое: <b>Хозяин в шляпе</b>, <b>ползущая Вера</b> и <b>куклы</b>. Если тебя поймали по-настоящему, экран заливает красным.",
  ],
  [
    "cp",
    () => S.cpn >= 1,
    "Контрольная точка",
    "Ты дошёл до первой контрольной точки.<br><br>Если тебя поймают, ты вернёшься к последней такой точке, а всё, что было после неё, <b>сбросится</b>. Все точки отмечены на карте (M) и в дневнике (J).",
  ],
  [
    "photos",
    () => S.bkey,
    "Пять фотографий",
    "Если собрать <b>все 5 фотографий</b>, у книги гостей появится ещё один выбор и тайная концовка.<br><br>Где лежат фотографии, теперь видно на карте (M, белые квадраты) и в дневнике (J).",
  ],
];
const TIPS = [
  [
    "hide",
    () => World.hides.some((h) => Math.hypot(h.pos.x - P.x, h.pos.z - P.z) < 2),
    "Укрытие рядом: нажми E, чтобы спрятаться",
  ],
  [
    "auto",
    () => Math.hypot(World.auto.x - P.x, World.auto.z - P.z) < 3,
    "Автомат: монеты меняются на батарейки, соль и обереги",
  ],
  [
    "coin",
    () =>
      items.some(
        (i) => i.kind == "coin" && i.g.visible && Math.hypot(i.pos.x - P.x, i.pos.z - P.z) < 2.2,
      ),
    "Монеты блестят. Подбирай их: E",
  ],
];
function warnTick() {
  if (S.ev.w_start && T > (warnTick.t || 0))
    for (const t of TIPS)
      if (!S.ev["t_" + t[0]] && t[1]()) {
        S.ev["t_" + t[0]] = 1;
        warnTick.t = T + 8;
        toast(t[2]);
        break;
      }
  if (S.intro < 2 || ph.ring || sh || nof) return;
  // объяснение не сразу после испуга: ждём, пока станет тихо
  const calm =
    T - scareT > 25 && (fx.want || 0) < 0.12 && G.st != "chase" && V.st != "rush" && !guy.visible;
  for (const w of WARN)
    if ((w[0] == "start" || calm) && !S.ev["w_" + w[0]] && w[1]()) {
      S.ev["w_" + w[0]] = 1;
      save();
      Snd.paper();
      open(
        `<h2>${w[2]}</h2><p>${
          touch
            ? w[3]
                .replace(/\(M[^)]*\)/g, "(кнопка «Карта»)")
                .replace(/\(J\)/g, "(кнопка «Подсказка»)")
                .replace(
                  /\((C|G|Q)\)/g,
                  (m, k) => "(кнопка «" + { C: "Присесть", G: "Шкатулка", Q: "Соль" }[k] + "»)",
                )
                .replace(/<b>[EJMF]<\/b> [^·<]*(· )?/g, "")
            : w[3]
        }</p>`,
        "paper",
      );
      return;
    }
}
let hintG = "",
  hintT = 0,
  hintN = 0;
function autoHint(dt) {
  if (S.intro < 2) return;
  const g = goal()[0];
  if (g != hintG) {
    hintG = g;
    hintT = 0;
    hintN = 0;
    return;
  }
  hintT += dt;
  if (hintT > (hintN ? 150 : 90)) {
    hintT = 0;
    hintN++;
    toast("Подсказка: " + goal()[1]);
    toastT = T + 9;
  }
}
function drawMap() {
  const c = $("mapc"),
    g = c.getContext("2d"),
    s = c.width / GW,
    b = fl() == "b",
    o = b ? 33 : 0,
    okr = (k) => (b ? ROOMS[k][1] > 33 : ROOMS[k][1] < 33);
  c.height = (b ? 16 : 33) * s;
  g.fillStyle = "#cfc19a";
  g.fillRect(0, 0, c.width, c.height);
  g.save();
  g.translate(0, -o * s);
  for (const k in ROOMS) {
    if (!okr(k)) continue;
    const [a, z, e, d] = ROOMS[k];
    g.fillStyle = /^c|bc1|bl2/.test(k) ? "#b8a578" : "#e2d6b2";
    g.fillRect(a * s, z * s, (e - a + 1) * s, (d - z + 1) * s);
    g.strokeStyle = "#3b2617";
    g.lineWidth = 2;
    g.strokeRect(a * s, z * s, (e - a + 1) * s, (d - z + 1) * s);
  }
  for (const d of World.doors) {
    if (d.z > 33 != b) continue;
    g.fillStyle = isLocked(d) ? "#a3211b" : "#6d4a2c";
    d.ax == "ns"
      ? g.fillRect(d.x * s, (d.z - 0.05) * s, s, s * 1.1)
      : g.fillRect((d.x - 0.05) * s, d.z * s, s * 1.1, s);
  }
  if (!b) {
    g.fillStyle = "#6d4a2c";
    g.fillRect(21 * s, 17 * s, 2 * s, s);
  }
  g.fillStyle = "#2a1a10";
  g.font = `600 ${s * 0.86}px "PT Sans Narrow",sans-serif`;
  g.textAlign = "center";
  for (const k in ROOMS) {
    if (!okr(k) || /^c[2we]|bl2/.test(k)) continue;
    const [a, z, e, d, , n] = ROOMS[k];
    g.fillText(n, ((a + e + 1) / 2) * s, ((z + d + 1) / 2) * s + (/c1/.test(k) ? s * 0.35 : 0));
  }
  const t = goalPt();
  if (t) {
    const r = path(P.x, P.z, t[0], t[1], 1);
    if (r && r.length) {
      g.strokeStyle = "#a3211b";
      g.lineWidth = 4;
      g.setLineDash([s * 0.6, s * 0.4]);
      g.beginPath();
      g.moveTo(P.x * s, P.z * s);
      for (const q of r) g.lineTo(q[0] * s, q[1] * s);
      g.stroke();
      g.setLineDash([]);
    }
    g.strokeStyle = "#a3211b";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(t[0] * s, t[1] * s, s * 1.3, 0, 7);
    g.stroke();
    const nc = CPS[(S.cpn ?? 0) + 1];
    if (nc) {
      const tx = "Дальше точка: " + nc[0];
      g.font = `700 ${s * 0.8}px "PT Sans Narrow",sans-serif`;
      const w = g.measureText(tx).width + s * 0.8,
        x = Math.min(Math.max(t[0] * s - w / 2, 4), GW * s - w - 4),
        y = t[1] * s - s * 2.9;
      g.fillStyle = "#a3211b";
      g.fillRect(x, y, w, s * 1.2);
      g.fillStyle = "#fff";
      g.textAlign = "left";
      g.fillText(tx, x + s * 0.4, y + s * 0.9);
      g.textAlign = "center";
    }
  }
  if (S.bkey)
    for (const i of items)
      if (i.kind == "photo" && i.g.visible && i.pos.z > 33 == b) {
        g.fillStyle = "#fff";
        g.strokeStyle = "#2a1a10";
        g.lineWidth = 2;
        g.fillRect(i.pos.x * s - s * 0.55, i.pos.z * s - s * 0.42, s * 1.1, s * 0.84);
        g.strokeRect(i.pos.x * s - s * 0.55, i.pos.z * s - s * 0.42, s * 1.1, s * 0.84);
      }
  g.translate(P.x * s, P.z * s);
  g.rotate(-P.yaw);
  g.fillStyle = "#a3211b";
  g.beginPath();
  g.moveTo(0, -s * 1.1);
  g.lineTo(s * 0.7, s * 0.8);
  g.lineTo(0, s * 0.4);
  g.lineTo(-s * 0.7, s * 0.8);
  g.fill();
  g.restore();
}
function map() {
  open(
    `<h2>Карта отеля</h2><p class="obj"><b>Цель:</b> ${goal()[0]}. Иди по красному пунктиру.</p><canvas id="mapc" width="940" height="660"></canvas><p>Красная стрелка: ты. Красный круг: цель. Красные двери заперты.${S.bkey ? " Белые квадраты: фотографии." : ""}</p><p>${cpHtml()}</p>`,
    "paper wide",
  );
  drawMap();
}
function goalPt() {
  const t = goal()[2];
  if (!t) return null;
  const b = fl() == "b";
  if (t[1] > 33 == b) return t;
  return b ? [4.6, 39.5] : [38.6, 28.4];
}
