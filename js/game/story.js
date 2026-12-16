"use strict";
// Сюжетные события: ответ на звонок, разговор с Верой, телевизор, вентиль, чемодан
function answer() {
  ph.ring = 0;
  ph.ear = 1;
  ph.sec = 0;
  Snd.click();
  Snd.statik(null, 0.1, 9);
  const c = (t, o) => say("Вера, твоя сестра", t, o);
  Snd.line("v0");
  c("Алло?.. Это я, Вера. Забери меня отсюда.", [["Вера?! Тебя девять лет ищут", b]]);
  function b() {
    Snd.line("v1");
    c("Включи свет. Найди меня. Только быстрее.", [["Где ты?", d]]);
  }
  function d() {
    Snd.line("v2");
    c("Не оборачивайся. Он у тебя за спиной.", [["Обернуться", e]]);
  }
  function e() {
    $("say").hidden = true;
    over = null;
    phoneOff();
    $("hud").hidden = false;
    S.intro = 2;
    save();
    hud();
    lock();
    Snd.glass(World.bell);
    blackout = 2;
    if (doll0) {
      doll0.home && homeDoll(doll0);
      doll0 = null;
    }
    later(0.5, () => {
      P.flash = true;
      Snd.click();
      Snd.breath({ x: P.x + Math.sin(P.yaw) * 0.6, z: P.z + Math.cos(P.yaw) * 0.6 });
      Snd.riser(2.4);
      shadow(P.x + Math.sin(P.yaw) * 1.6, P.z + Math.cos(P.yaw) * 1.6, { behind: 1, ttl: 3.2 });
    });
    later(5.2, () => {
      $("miss").classList.add("on");
      later(7, () => $("miss").classList.remove("on"));
    });
  }
}
function afterBag() {
  later(1, () => {
    Snd.off();
    blackout = 3;
    Snd.hit();
    toast("Куклы повернули головы");
    for (const q of dolls) if (q.b) q.m.reach();
    veraSpawn();
  });
}
function talkVera() {
  if (S.diff == "easy") {
    Snd.hum(V, 0.6);
    say("Вера", "Ты… правда пришёл? Я думала, это опять он звонит моим голосом.", [
      [
        "«Вера. Это я. Пойдём домой»",
        () => {
          endSay();
          S.vera = true;
          V.st = "off";
          vera.visible = false;
          blackout = 1.5;
          Snd.good();
          toast("Вера держит тебя за руку. Веди её к парадной двери");
          save();
          hud();
        },
      ],
    ]);
    return;
  }
  Snd.line("v9", V);
  say("Вторая Вера", "Вспомни. Я ни разу тебе не звонила.", [
    [
      "«Вера. Это я»",
      () => {
        endSay();
        if (boxT > T) {
          S.vera = true;
          V.st = "off";
          save();
          Snd.good();
          say("Вторая Вера", "Вычеркни ту, что звонит. Наверху, в книге.", [
            [
              "Хорошо",
              () => {
                endSay();
                vera.visible = false;
                blackout = 1.5;
                toast("Вера уползла в темноту");
                hud();
              },
            ],
          ]);
        } else {
          toast("Она не слышит тебя за собственным плачем");
          caught("vera");
        }
      },
    ],
    [
      "«Ты не Вера»",
      () => {
        endSay();
        caught("vera");
      },
    ],
    ["Отойти", endSay],
  ]);
}
const endSay = () => {
  $("say").hidden = true;
  over = null;
  $("hud").hidden = false;
  lock();
};
function tele(down) {
  fx.fade = 1;
  fx.to = 0;
  Snd.creak(0.6);
  Snd.slam();
  P.vx = P.vz = 0;
  if (down) {
    P.x = 5.4;
    P.z = 39.5;
    P.yaw = -PI / 2;
    if (!S.ev.down) {
      S.ev.down = 1;
      later(2, () => Snd.sob({ x: 14, z: 40 }, 0.8));
      later(5, () => toast("Внизу кто-то плачет"));
    }
  } else {
    P.x = 39.1;
    P.z = 28.4;
    P.yaw = -PI / 2;
    if (S.bag || (S.diff == "easy" && S.vera)) {
      S.ev.rage = 1;
      G.x = 43.5;
      G.z = 3.5;
      guest.visible = true;
      G.st = "chase";
      G.path = [];
      G.rep = 0;
      later(1.5, () => {
        Snd.roar(G);
        Snd.hit();
        toast(
          S.bag
            ? "Он знает, что страница у тебя. Беги к стойке!"
            : "Он знает, что Вера с тобой. Беги!",
        );
      });
    }
  }
  V.f = "";
  if (V.st != "off" || S.sh2) veraSpawn();
  save();
}
function turnValve(i) {
  const done = S.vo.slice(0, S.vn);
  if (S.steam) return toast("Вентиль закрыт");
  if (done.includes(i)) return toast("Этот уже закрыт");
  if (S.vo[S.vn] == i) {
    S.vn++;
    Snd.valve(World.valves[i]);
    P.noise = 14;
    if (S.vn == 3) {
      S.steam = true;
      later(1.2, () => {
        Snd.steam(World.doors.find((d) => d.id == "dbg").pos, 0.6, 1.5);
        toast("Пар перекрыт. Камера хранения открыта.");
      });
    } else toast(`Вентиль закрыт: ${S.vn} из 3. Она услышала.`);
  } else {
    S.vn = 0;
    Snd.steam(null, 0.9, 1.6);
    P.noise = 24;
    toast("Не тот порядок. Трубы взвыли, всё сброшено.");
  }
  save();
}
function suitcase() {
  if (S.bkey) return readNote("suit");
  let c = [0, 0, 0];
  open(
    `<h2>Чемодан Веры</h2><div class="dial">${c.map((n, i) => `<div><button data-u="${i}" aria-label="Больше">▲</button><b id="d${i}">0</b><button data-d="${i}" aria-label="Меньше">▼</button></div>`).join("")}</div><button class="main" id="go">Открыть</button><p id="pm">${S.glow ? "Сначала число кукол в ресторане, потом номер, где жила Вера." : "Замок на три цифры. Подсказка где-то в этой комнате. Её не видно при свете."}</p>`,
    "wood",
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
    if (c.join("") == S.nd + "14") {
      S.bkey = true;
      Snd.good();
      save();
      hud();
      note("suit");
    } else {
      Snd.bad();
      $("pm").textContent = "Не открылось. Пересчитай кукол: после каждой твоей смерти их больше.";
    }
  };
}
function call13() {
  if (S.ev.c13) return toast("В трубке только дыхание");
  S.ev.c13 = 1;
  Snd.statik(World.phone13, 0.4, 5);
  Snd.line("v7", World.phone13);
  say("Вторая Вера", "Братик… Это я. Настоящая. Та, что в телефоне, не Вера.", [
    [
      "Что?..",
      () => {
        ph.on = 1;
        ph.ear = 1;
        ph.t = 0;
        Snd.line("v8");
        say("Вера в мобильном", "Врёт! Она врёт! Я твоя сестра!", [
          [
            "Девять лет прошло. Почему голос тот же?",
            () => {
              endSay();
              phoneOff();
              lunge("guest");
            },
          ],
        ]);
      },
    ],
  ]);
}
