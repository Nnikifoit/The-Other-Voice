"use strict";
// Цели, HUD, взаимодействие с миром, укрытия, соль, концовки
// цель: текст, подсказка, точка на плане
function goal() {
  if (S.intro < 2)
    return ph.ring ? ["Ответь на звонок", "Тебе звонит Вера.", null] : ["", "", null];
  if (S.fuse < 2) {
    const l = [
      ["fB", "в номере 12, на столе", [12.5, 8.9]],
      ["fC", "на кухне, на большом столе", [9, 23.2]],
    ].filter((q) => !S.taken.includes(q[0]));
    return [
      `Включи свет: найди предохранители, ${S.fuse} из 2`,
      "Осталось: " + l.map((q) => q[1]).join("; ") + ".",
      l[0][2],
    ];
  }
  if (!S.power)
    return [
      "Включи свет в щитовой",
      "Включи кабинет, коридор, холл и ресторан: вместе выходит ровно 100.",
      [44.6, 27.5],
    ];
  if (!S.safe)
    return [
      "Найди Веру: открой сейф в кабинете",
      "Посмотри на любые остановившиеся часы: в холле, ресторане, на кухне, в 12-м. Если на них, например, 4:25, код 0425.",
      [36, 25.4],
    ];
  if (S.diff == "easy" && S.sh2) {
    if (!S.vera)
      return [
        "Найди Веру в подвале",
        "Вход в подвал: железная дверь в щитовой. Вера плачет совсем рядом с лестницей. Подойди и заговори с ней.",
        fl() == "b" ? [9.4, 39.6] : [5, 39.5],
      ];
    return [
      "Выведи Веру: беги к парадной двери",
      "Поднимись по лестнице и беги в холл. Хозяин знает, что ты нашёл её.",
      fl() == "b" ? [5.4, 39.5] : [22, 30],
    ];
  }
  if (!S.sh2)
    return [
      "Найди Веру: осмотри её номер 14",
      "Ключ у тебя. Обрывок нот лежит на столе.",
      [32.5, 7.2],
    ];
  if (!S.sh1)
    return [
      "Найди первую половину колыбельной",
      "Она в прачечной, на столике у западной стены.",
      [38.6, 18.8],
    ];
  if (!S.k13)
    return [
      "Сыграй колыбельную в ресторане",
      "Ноты подписаны на обрывках. Сначала первая половина, потом вторая.",
      [29, 6.5],
    ];
  if (!S.bkey)
    return [
      "Найди Веру: открой чемодан в номере 13",
      S.glow
        ? `Посчитай кукол в ресторане. Вера жила в 14-м. Код из трёх цифр: число кукол, 1, 4.`
        : "Погаси фонарь (F) и посмотри на западную стену.",
      [41.1, 8.6],
    ];
  if (!S.steam)
    return [
      S.vn ? `Перекрой пар: ${S.vn} из 3` : "Найди Веру: перекрой пар в подвале",
      "Вход в подвал: железная дверь в щитовой. Порядок вентилей написан на табличке у лестницы: " +
        S.vo.map((v) => VC[v]).join(", ") +
        ".",
      S.ev.down
        ? [
            [10.6, 44.5],
            [24.2, 47.4],
            [22.4, 36.2],
          ][S.vo[S.vn]]
        : [5, 39.5],
    ];
  if (!S.bag)
    return [
      "Забери страницу из камеры хранения",
      "Она на столе в глубине, за стеллажами.",
      [41.7, 45.5],
    ];
  if (!S.vera && fl() == "b")
    return [
      "Она преградила выход: шкатулка и её имя",
      "Включи шкатулку (G), подкрадись на два шага и назови её Верой. Или проскользни вдоль стены.",
      [10.6, 39.6],
    ];
  if (S.bag && !S.signed)
    return ["Вычеркни лишнюю Веру в книге", "Книга на стойке в холле.", [26, 24.9]];
  return ["Беги к парадной двери", "Ключ у тебя.", [22, 30]];
}
function hud() {
  $("gt").textContent = goal()[0];
  // на лёгком уровне подсказка всегда видна под целью
  $("gh").hidden = S.diff != "easy" || !goal()[1];
  $("gh").textContent = goal()[1];
  $("boxw").hidden = !S.box;
  $("coins").textContent = S.coins;
  $("cells").textContent = S.cells;
  $("salt").textContent = S.salt;
  $("saltw").hidden = !S.salt;
  $("wardw").hidden = !S.up.ward;
}
function save() {
  S.p = [P.x, P.z, P.yaw];
  S.open = World.doors.filter((d) => d.want).map((d) => d.id);
  try {
    localStorage[KEY] = JSON.stringify(S);
  } catch (e) {}
  saved = S;
}
/* ---------- взаимодействие ---------- */
let focus = null;
const fixed = [
  { pos: World.auto, label: () => "Автомат с покупками", act: shop },
  {
    pos: World.panel,
    label: () => (S.power ? "Щит работает" : "Открыть щит"),
    act: () => (S.power ? toast("Генератор гудит ровно") : panel()),
  },
  {
    pos: World.safe,
    label: () => (S.safe ? "Сейф пуст" : "Открыть сейф"),
    act: () => (S.safe ? toast("Внутри больше ничего нет") : safe()),
  },
  { pos: World.piano, label: () => "Сыграть на пианино", act: piano },
  { pos: World.book, label: () => "Книга гостей", act: book },
  {
    pos: World.bell,
    label: () => "Позвонить в звонок",
    act: () => {
      Snd.bell(World.bell);
      P.noise = 14;
    },
  },
  { pos: World.suit, label: () => "Чемодан Веры", act: suitcase },
  { pos: World.phone13, label: () => "Снять трубку", act: call13 },
  {
    pos: World.phone,
    label: () => "Телефон отеля",
    act: () => {
      Snd.click();
      toast("Гудков нет. Только дыхание.");
      Snd.breath(World.phone);
    },
  },
  {
    pos: World.hatch,
    label: () => (S.bkey ? "Спуститься в подвал" : "Дверь в подвал заперта"),
    act: () => (S.bkey ? tele(1) : (Snd.locked(World.hatch), toast("Нужен ключ от подвала"))),
  },
  { pos: World.upst, label: () => "Подняться наверх", act: () => tele(0) },
  ...World.valves.map((p, i) => ({
    pos: p,
    label: () => `Закрыть вентиль: ${VC[i]}`,
    act: () => turnValve(i),
  })),
  {
    pos: V.pos,
    label: () => "Заговорить с ней",
    act: talkVera,
    on: () => V.st == "weep",
    r: 2.1,
  },
  {
    pos: World.front,
    label: () => (S.bag ? "Открыть парадную дверь" : "Парадная дверь"),
    act: () => {
      if (S.diff == "easy" && S.vera) return ending(4);
      if (!S.bag) {
        Snd.locked(World.front);
        toast("Заперто. Снаружи не видно ничего, кроме снега.");
        return;
      }
      if (!S.signed) {
        toast("Сначала книга на стойке");
        return;
      }
      S.signed == "both" ? ending(3) : reveal();
    },
  },
];
function look() {
  focus = null;
  if (P.hide) {
    focus = {
      label:
        P.hide.kind == "bed"
          ? "Вылезти из-под кровати"
          : P.hide.kind == "table"
            ? "Вылезти из-под стола"
            : "Выбраться из шкафа",
      act: unhide,
    };
    return;
  }
  let b = 0;
  const fx = -Math.sin(P.yaw) * Math.cos(P.pitch),
    fy = Math.sin(P.pitch),
    fz = -Math.cos(P.yaw) * Math.cos(P.pitch);
  const t = (pos, r, label, act) => {
    const dx = pos.x - P.x,
      dy = pos.y - cam.position.y,
      dz = pos.z - P.z,
      d = Math.hypot(dx, dy, dz);
    if (d > r) return;
    const k = (dx * fx + dy * fy + dz * fz) / d;
    if (k < 0.86) return;
    const s = k * 2 - d * 0.12;
    if (s > b && losItem(pos)) {
      b = s;
      focus = { label, act };
    }
  };
  for (const i of items) if (i.g.visible) t(i.pos, 2.3, i.label, () => i.act(i));
  for (const f of fixed) if (!f.on || f.on()) t(f.pos, f.r || 2.2, f.label(), f.act);
  for (const h of World.hides)
    t(
      h.pos,
      2,
      h.kind == "bed"
        ? "Залезть под кровать"
        : h.kind == "table"
          ? "Залезть под стол"
          : "Спрятаться в шкаф",
      () => hide(h),
    );
  // на телефоне двери открываются сами, на компьютере клавишей E
  if (!touch)
    for (const d of World.doors)
      t(d.pos, 2, isLocked(d) ? "Заперто" : d.want ? "Закрыть дверь" : "Открыть дверь", () =>
        door(d),
      );
}
function losItem(p) {
  const d = Math.hypot(p.x - P.x, p.z - P.z),
    n = Math.ceil(d / 0.2);
  for (let i = 1; i < n; i++) {
    const x = lerp(P.x, p.x, i / n),
      z = lerp(P.z, p.z, i / n);
    const c = World.grid[Math.floor(z)]?.[Math.floor(x)];
    if (c !== 0) return false;
    const q =
      World.zone[Math.floor(z)][Math.floor(x)].s == "door" &&
      cellDoor(Math.floor(x), Math.floor(z));
    if (
      q &&
      q.open < 0.4 &&
      q.pos.distanceTo(p) > 0.3 &&
      Math.abs(q.ax == "ns" ? z - q.z - 0.5 : x - q.x - 0.5) < 0.15
    )
      return false;
  }
  return true;
}
function door(d) {
  if (isLocked(d)) {
    Snd.locked(d.pos);
    toast(
      T < jam && /^d12/.test(d.id)
        ? "Дверь держат с той стороны"
        : d.lock == "pow"
          ? "Электрозамок. Нужен свет."
          : d.lock == "steam"
            ? "Из щелей бьёт пар. Нужно перекрыть вентили."
            : d.lock == "k13"
              ? "Заперто. Кто-то дышит с той стороны."
              : "Заперто. Нужен ключ от номера " + d.name + ".",
    );
    return;
  }
  d.want = d.want ? 0 : 1;
  d.auto = 0;
  Snd.door(d.pos);
  P.noise = Math.max(P.noise, 3);
  if (d.want && d.id == "d13" && !S.ev.r13) {
    S.ev.r13 = 1;
    Snd.soft();
    Snd.wind();
  }
  save();
}
function hide(h) {
  if (h.id == "h14" && !S.ev.h14) {
    S.ev.h14 = 1;
    Snd.door();
    return lunge("vera");
  }
  V.hid = V.st == "rush";
  G.hidSeen = G.st == "chase" && G.lost < 1;
  P.hide = h;
  S.ev.hid = 1;
  P.vx = P.vz = 0;
  P.yaw = Math.atan2(-(h.look.x - h.eye.x), -(h.look.z - h.eye.z));
  P.hy = P.yaw;
  P.pitch = 0;
  P.flash = false;
  h.kind ? Snd.noise(0.45, 0.35, "lowpass", 900, 300) : Snd.door();
  $(h.kind ? "under" : "slats").hidden = false;
}
function unhide() {
  P.x = P.hide.out.x;
  P.z = P.hide.out.z;
  G.hidSeen = false;
  P.hide.kind ? Snd.noise(0.45, 0.35, "lowpass", 900, 300) : Snd.door();
  P.hide = null;
  $("slats").hidden = $("under").hidden = true;
}
function use() {
  if (mode != "play" || over || P.lock) return;
  if (ph.ring) return answer();
  if (focus) focus.act();
}
const toggleFlash = () => {
    P.flash = !P.flash;
    Snd.click();
  },
  reload = () => {
    if (!S.cells) return toast("Батареек нет. Загляни в автомат.");
    if (S.bat > 85) return toast("Фонарь ещё заряжен");
    S.cells--;
    S.bat = 100;
    Snd.pick();
    hud();
  };
function salt() {
  if (!S.salt) return toast("Соли нет. Загляни в автомат.");
  const d = Math.hypot(G.x - P.x, G.z - P.z),
    f = (-(G.x - P.x) * Math.sin(P.yaw) - (G.z - P.z) * Math.cos(P.yaw)) / (d || 1);
  S.salt--;
  hud();
  if (G.st != "off" && d < 4.5 && f > 0.5 && los(P.x, P.z, G.x, G.z)) {
    G.st = "stun";
    G.stun = 7;
    G.path = [];
    Snd.salt(G);
    award("salt");
    toast("Соль попала. Беги!");
    return;
  }
  const vd = Math.hypot(V.x - P.x, V.z - P.z);
  if (/crawl|rush|sniff/.test(V.st) && vd < 4 && inView(V.x, V.z, 0.4)) {
    V.st = "stun";
    V.stun = 7;
    V.path = [];
    Snd.shriek(V);
    toast("Она отползла. Уходи!");
    return;
  }
  let hit = 0;
  for (const q of dolls)
    if (q.home && q.m.visible && Math.hypot(q.x - P.x, q.z - P.z) < 3.5 && inView(q.x, q.z, 0.3)) {
      q.st = T + 7;
      hit = 1;
    }
  Snd.salt(null);
  toast(hit ? "Куклы застыли" : "Мимо");
}
/* ---------- финал ---------- */
function say(n, t, o) {
  over = "say";
  $("tut").classList.remove("on");
  clrK();
  $("hud").hidden = true;
  document.exitPointerLock?.();
  $("say").hidden = false;
  $("sayn").textContent = n;
  $("sayt").textContent = t;
  $("sayo").innerHTML = "";
  for (const [l, f] of o) {
    const b = document.createElement("button");
    b.textContent = l;
    b.onclick = () => {
      if ($("sayo").dataset.w) return;
      Snd.ui();
      const d = Snd.hero(l);
      if (d) {
        $("sayo").dataset.w = 1;
        $("sayo").style.opacity = 0.35;
        setTimeout(
          () => {
            delete $("sayo").dataset.w;
            $("sayo").style.opacity = 1;
            f();
          },
          d * 1000 + 150,
        );
      } else f();
    };
    $("sayo").append(b);
  }
  $("sayo").firstChild.focus({ preventScroll: true });
}
const ENDS = {
  1: [
    "Исходящий вызов",
    "На экране не входящий. Исходящий.\n\nТы приехал девять лет назад. И всё это время звонишь.",
  ],
  2: ["Третий голос", "Раньше в отеле было два голоса.\n\nТеперь есть и твой."],
  5: [
    "Абонент",
    "Ты вычеркнул Веру. В книге осталось одно имя, и оно написано твоим почерком.\n\nТелефон в руке тёплый. На экране: «Исходящие: 147».\n\nТы набираешь сто сорок восьмой номер. На том конце сонно берут трубку.\n\nИ ты слышишь, как твой рот говорит её голосом: «Алло? Это я, Вера. Забери меня отсюда».",
  ],
  4: [
    "Сестра",
    "Вы выходите в метель вдвоём. Вера не отпускает твою руку до самой машины.\n\nВ кармане звонит телефон. Ты смотришь на экран: «Вера».\n\nОна сидит рядом с тобой. Её руки пусты.",
  ],
  3: [
    "Никого",
    "Ты выходишь на снег один. Каким и приехал.\n\nДома, в 03:13, звонит телефон. Ты не берёшь.\n\nЗвонок доносится из квартиры за стеной. Там берут.",
  ],
};
function ending(i) {
  mode = "end";
  const had = { ...ach };
  award("e" + i);
  if (!S.deaths) award("nodeath");
  if (!S.ev.hid) award("nohide");
  if (S.photos.length == 5) award("photos");
  if (S.diff == "hard") award("hard");
  if (S.time < 1200) award("fast");
  const nw = Object.keys(ach).filter((k) => !had[k]);
  fx.fade = 1;
  Snd.chase(0);
  Snd.strings(0);
  Snd.drone(0.3);
  i == 3 ? Snd.box(0.2) : Snd.wind();
  $("eh").textContent = ENDS[i][0];
  $("et").innerHTML = ENDS[i][1].replace(/\n/g, "<br>");
  const m = Math.floor(S.time / 60);
  $("es").innerHTML =
    `<li>Время <b>${m}:${String(Math.floor(S.time % 60)).padStart(2, "0")}</b></li><li>Тебя поймали <b>${S.deaths}</b></li><li>Фотографии <b>${S.photos.length} из 5</b></li><li>Концовка <b>${ENDS[i][0]}</b></li><li>Достижения <b>${Object.keys(ach).length} из ${Object.keys(ACH).length}</b></li>` +
    (nw.length ? `<li>Новые <b>${nw.map((k) => ACH[k][0]).join(", ")}</b></li>` : "");
  show("end");
  document.exitPointerLock?.();
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
  saved = null;
  blackout = 0;
  phoneOff();
  if (i == 1)
    setTimeout(() => {
      if (mode == "end") Snd.mob();
    }, 7000);
}
// последний кадр
let rv = null;
function reveal() {
  mode = "reveal";
  rv = { t: 0 };
  over = null;
  timers = [];
  $("tut").classList.remove("on");
  $("miss").classList.remove("on");
  $("toast").classList.remove("on");
  G.st = "off";
  V.st = "off";
  guest.visible = vera.visible = phantom.visible = false;
  $("hud").hidden = true;
  $("kh").hidden = true;
  $("prompt").hidden = true;
  document.exitPointerLock?.();
  fx.fade = 1;
  Snd.chase(0);
  Snd.strings(0);
  Snd.drone(0.25);
  phoneOff();
  const c = [25.2, 10.6];
  dolls.forEach((q, i) => {
    if (i > 6) {
      q.m.visible = false;
      return;
    }
    if (!i) {
      putDoll(q, c[0], c[1], 0, 3);
      q.m.dress(0x0b1018);
      const u = q.m.userData;
      u.head.rotation.set(0.08, 0, 0.12);
      u.al.rotation.set(0, 0, -0.06);
      u.al.e.rotation.x = 0;
      u.ar.rotation.set(-0.5, 0, 0.42);
      u.ar.e.rotation.set(-2.5, 0, -0.5);
      u.legs[0].rotation.x = u.legs[1].rotation.x = 0;
      return;
    }
    const a = PI + (i - 3.5) * 0.42,
      x = c[0] + Math.sin(a) * 2.7,
      z = c[1] + Math.cos(a) * 2.4;
    putDoll(q, x, z, Math.atan2(c[0] - x, c[1] - z), i);
    const u = q.m.userData;
    u.head.rotation.set(0.1, 0, 0.25);
    u.al.rotation.set(0, 0, -0.06);
    u.al.e.rotation.x = 0;
    u.ar.rotation.set(-0.5, 0, 0.42);
    u.ar.e.rotation.set(-2.5, 0, -0.5);
    u.legs[0].rotation.x = u.legs[1].rotation.x = 0;
  });
  dollPhones(true);
}
const dph = [];
function dollPhones(v) {
  if (!dph.length)
    for (const q of dolls) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.15, 0.012),
        new THREE.MeshBasicMaterial({ color: 0x9fc4ff }),
      );
      m.position.set(0, -0.36, 0.03);
      m.rotation.y = PI / 2;
      q.m.userData.ar.e.add(m);
      dph.push(m);
    }
  for (const m of dph) m.visible = v;
}
function revealTick(dt) {
  rv.t += dt;
  const t = rv.t,
    k = clamp((t - 1) / 8, 0, 1),
    e = k * k * (3 - 2 * k),
    a = PI * (1 - e) + 0.12,
    R0 = lerp(1.5, 0.82, e),
    cx = 25.2,
    cz = 10.6;
  cam.position.set(cx + Math.sin(a) * R0, lerp(1.75, 1.66, e), cz + Math.cos(a) * R0);
  const ty = lerp(1.45, 1.66, e),
    dx = cx - cam.position.x,
    dz = cz - cam.position.z;
  P.yaw = Math.atan2(-dx, -dz);
  P.pitch = Math.atan2(ty - cam.position.y, Math.hypot(dx, dz));
  P.x = cam.position.x;
  P.z = cam.position.z;
  cam.rotation.set(P.pitch, P.yaw, 0, "YXZ");
  P.flash = true;
  S.bat = 100;
  nof = 0;
  fx.fade = t < 1 ? 1 : Math.max(0, fx.fade - dt * 0.9);
  fx.fear = 0.15 + e * 0.2;
  const n = (i, at, f) => {
    if (t > at && !rv[i]) {
      rv[i] = 1;
      f();
    }
  };
  n("a", 1.6, () => Snd.mob());
  n("b", 4.2, () => Snd.mob());
  n("c", 6.8, () => {
    Snd.click();
    Snd.line("v13");
  });
  n("d", 12.4, () => {
    const u = dolls[0].m.userData;
    u.head.rotation.set(-0.12, 0, 0.5);
    for (let i = 1; i < 7; i++) dolls[i].m.userData.head.rotation.set(-0.1, 0, 0.5);
    Snd.hit();
    Snd.shriek(null, 0.7);
    fx.fear = 1;
  });
  if (t > 12.4) {
    fx.fear = 1;
    dolls[0].m.position.z = cz + Math.sin(t * 60) * 0.006;
  }
  n("e", 13.3, () => {
    dollPhones(false);
    ending(S.diff == "hard" ? 5 : S.signed == "a" ? 1 : 2);
  });
}
