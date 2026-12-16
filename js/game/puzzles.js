"use strict";
// Головоломки: щиток, сейф, пианино, книга, правда
let sw = [0, 0, 0, 0, 0, 0];
function panel() {
  if (S.fuse < 2) {
    Snd.locked(World.panel);
    toast(`Не хватает предохранителей: ${S.fuse} из 2`);
    return;
  }
  const sum = () => LOAD.reduce((a, l, i) => a + sw[i] * l[1], 0);
  open(
    `<h2>Электрощит</h2><div class="load"><b id="sum"></b><div><i id="bar"></i><u></u></div><span>нужно 100</span></div><div class="sw">${LOAD.map((l, i) => `<button data-i="${i}" aria-pressed="${!!sw[i]}"><i></i><b>${l[0]}</b><span>${l[1]}</span></button>`).join("")}</div><button class="main" id="go">Запустить генератор</button><p id="pm">${S.notes.includes("n1") ? "Кабинет и коридор включить. Кухню не трогать." : "Где-то рядом должна быть инструкция."}</p>`,
    "metal",
  );
  const up = () => {
    $("sum").textContent = sum();
    $("bar").style.width = Math.min(100, sum() / 1.6) + "%";
    $("bar").className = sum() > 100 ? "r" : "";
  };
  up();
  $("ovb")
    .querySelectorAll("[data-i]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.i;
          sw[i] ^= 1;
          b.setAttribute("aria-pressed", !!sw[i]);
          Snd.click();
          up();
        }),
    );
  $("go").onclick = () => {
    if (sum() == 100 && sw[1] && sw[3] && !sw[2]) {
      S.power = true;
      Snd.power();
      close();
      toast("Свет включён. Замок кабинета открыт.");
      later(3, () => Snd.roar({ x: 30, z: 8 }, 0.5));
      later(5.5, () => pcall("v5", "«Теперь я тебя вижу»"));
      S.ev.show = 1;
      save();
    } else {
      Snd.off();
      Snd.spark(World.panel);
      $("pm").textContent =
        sum() < 100
          ? "Мало нагрузки: генератор чихнул и заглох."
          : sum() > 100
            ? "Перегрузка. Выбило."
            : sw[2]
              ? "Искры! На кухне вода на полу, её включать нельзя."
              : "Кабинет и коридор должны быть включены.";
      if (S.power) P.noise = 20;
    }
  };
}
function safe() {
  let c = [0, 0, 0, 0];
  open(
    `<h2>Сейф</h2><div class="dial">${c.map((n, i) => `<div><button data-u="${i}" aria-label="Больше">▲</button><b id="d${i}">0</b><button data-d="${i}" aria-label="Меньше">▼</button></div>${i == 1 ? "<s>:</s>" : ""}`).join("")}</div><button class="main" id="go">Повернуть ручку</button><p id="pm">${S.notes.includes("n2") ? "Код: время, на котором встали часы в отеле. Сначала часы, потом минуты." : "Четыре цифры. На столе лежит записка."}</p>`,
    "metal",
  );
  const b = $("ovb"),
    set = (i, k) => {
      c[i] = (c[i] + k + 10) % 10;
      $("d" + i).textContent = c[i];
      Snd.click();
    };
  b.querySelectorAll("[data-u]").forEach((q) => (q.onclick = () => set(+q.dataset.u, 1)));
  b.querySelectorAll("[data-d]").forEach((q) => (q.onclick = () => set(+q.dataset.d, -1)));
  $("go").onclick = () => {
    if (c.join("") == String(S.clk[0]).padStart(2, "0") + String(S.clk[1]).padStart(2, "0")) {
      S.safe = S.k14 = true;
      Snd.good();
      S.coins += 4;
      save();
      hud();
      toast("Получен ключ от номера 14");
      note("n4");
      S.ev.scr = 1;
      S.ev.march = 1;
    } else {
      Snd.bad();
      $("pm").textContent =
        "Не открылось. Посмотри на часы в холле, в ресторане, на кухне или в номере 12.";
    }
  };
}
let play = [];
function piano() {
  play = [];
  const has = S.sh1 && S.sh2;
  open(
    `<h2>Пианино</h2>${S.sh1 || S.sh2 ? `<div class="two">${S.sh1 ? sheet("sh1") : ""}${S.sh2 ? sheet("sh2") : ""}</div>` : ""}<div class="keys">${NN.map((n, i) => `<button data-i="${i}">${n}</button>`).join("")}</div><p id="pm">${S.k13 ? "Мелодия уже сыграна." : has ? "Сыграй шесть нот подряд." : "Колыбельная порвана на две части. Не хватает: " + (!S.sh1 && !S.sh2 ? "обеих половин" : !S.sh1 ? "первой половины" : "второй половины") + "."}</p>`,
    "wood",
  );
  const hit = (i) => {
    Snd.key(i);
    if (S.k13 || !has) return;
    play.push(i);
    if (S.seq[play.length - 1] != i) {
      play = i == S.seq[0] ? [i] : [];
      $("pm").textContent = play.length
        ? "Не та нота. Считаю заново: 1 из 6."
        : "Не та нота. Начни сначала.";
    } else $("pm").textContent = `Верно: ${play.length} из 6`;
    if (play.length == 6) {
      S.k13 = S.box = true;
      save();
      later(0.9, () => {
        close();
        Snd.good();
        toast("Ключ от 13-го и музыкальная шкатулка (G)");
        later(1.6, () => {
          Snd.off();
          Snd.hit();
          for (const q of dolls)
            if (!q.b && q.home) {
              q.m.reach();
              q.st = T + 2.2;
            }
        });
        later(3, () => toast("Куклы встали. Не отводи от них свет."));
      });
    }
  };
  $("ovb")
    .querySelectorAll("[data-i]")
    .forEach((b) => (b.onclick = () => hit(+b.dataset.i)));
}
function book() {
  if (!S.bag) {
    open("<h2>Книга гостей</h2><p>Одна страница вырвана.</p>", "paper");
    return;
  }
  if (S.signed) {
    toast("К двери!");
    return;
  }
  ph.on = 1;
  ph.ear = 1;
  ph.t = 0;
  Snd.line("v10");
  later(0.1, () => 0);
  setTimeout(() => {
    if (over && $("ka")) Snd.line("v11", { x: 24.6, z: 24 });
  }, 2600);
  open(
    `<h2>Кого вычеркнуть?</h2><p>«Вычеркни её!» <br>«Нет! Вычеркни её, а не меня!»</p><div class="list"><button id="ka">Веру, которая звонит</button><button id="kb">Веру, которая ползёт</button>${S.photos.length == 5 ? '<button id="kc">Обеих. У меня нет сестры</button>' : ""}</div>`,
    "paper",
  );
  const f = (k) => () => {
    S.signed = k;
    Snd.paper();
    save();
    close();
    phoneOff();
    truth();
  };
  $("ka").onclick = f("a");
  $("kb").onclick = f("b");
  if ($("kc")) $("kc").onclick = f("both");
}
// обе говорят одним голосом
function truth() {
  blackout = 1e9;
  nof = 1;
  G.st = "off";
  guest.visible = false;
  Snd.off();
  Snd.strings(0.5);
  const both = S.signed == "both";
  later(1.4, () => {
    Snd.line("v12");
    say("Обе сразу", "Какая разница, братик? Никакой Веры нет.", [
      [
        both ? "Я знаю" : "Кто ты?",
        () => {
          Snd.line("b0");
          say("Он", "У тебя никогда не было сестры.", [
            [
              "Бежать",
              () => {
                endSay();
                nof = 0;
                blackout = 0;
                P.flash = true;
                lunge("guest");
                later(1.2, () => {
                  S.ev.rage = 1;
                  G.x = 8;
                  G.z = 15.5;
                  G.path = [];
                  G.rep = 0;
                  G.st = "chase";
                  toast("К двери!");
                });
                save();
              },
            ],
          ]);
        },
      ],
    ]);
  });
}
