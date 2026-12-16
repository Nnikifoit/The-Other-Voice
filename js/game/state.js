"use strict";
// Запуск: состояние, начало игры, меню, пауза, ввод
/* ---------- запуск ---------- */
function applyState() {
  cpsFor();
  World.setClock(...S.clk);
  for (const i of items) i.g.visible = !S.taken.includes(i.id);
  for (const d of World.doors) {
    d.want = S.open.includes(d.id) ? 1 : 0;
    d.open = d.want;
    d.slam = 0;
    d.auto = 0;
  }
  P.x = S.p[0];
  P.z = S.p[1];
  P.yaw = S.p[2];
  P.pitch = 0;
  P.hide = null;
  P.lock = false;
  P.h = 1.62;
  P.st = 1;
  P.flash = true;
  G.st = "off";
  G.path = [];
  G.seen = 0;
  G.sting = -99;
  V.st = "off";
  V.f = "";
  vera.visible = phantom.visible = false;
  sh = null;
  run = null;
  march = null;
  nof = 0;
  jam = 0;
  boxT = boxCd = -99;
  blackout = 0;
  phoneOff();
  ph.k = 0;
  dirT = 8;
  doll0 = null;
  dollPhones(false);
  guy.visible = rackM.visible = false;
  fk = {};
  if (S.ev.guy == 1) S.ev.guy = 0;
  setDolls();
  for (const p of World.pics) p.m.map = p.a;
  for (const m of World.scr) m.opacity = 0;
  G.arm = 0;
  guest.visible = false;
  guest.rotation.set(0, 0, 0);
  timers = [];
  $("tut").classList.remove("on");
  $("miss").classList.remove("on");
  jl.intensity = 0;
  jl.distance = 3;
  jl.color.set(0xffe0c0);
  sw = [0, 0, 0, 0, 0, 0];
  if (S.intro < 2) {
    S.intro = 0;
    P.x = 22;
    P.z = 28.6;
    P.yaw = 0;
  }
  if (S.power) {
    S.ev.show = 2;
    later(10, () => {
      if (G.st == "off") spawn();
    });
  }
  $("slats").hidden = $("under").hidden = true;
  $("say").hidden = true;
  fx.red = 0;
  hud();
}
function begin(isNew, diff) {
  Snd.init();
  if (isNew) {
    S = fresh(diff);
  }
  applyState();
  mode = "play";
  over = null;
  $("ov").hidden = true;
  show(null);
  $("hud").hidden = false;
  $("tc").hidden = !touch;
  fx.fade = 1;
  fx.to = 0;
  Snd.drone(0.5);
  save();
  lock();
  if (S.intro < 2) cold();
}
let menuT = 0;
function menu() {
  mode = "menu";
  over = null;
  $("ov").hidden = true;
  $("tc").hidden = true;
  $("slats").hidden = $("under").hidden = true;
  $("say").hidden = true;
  Snd.chase(0);
  guest.visible = true;
  menuT = 0;
  guest.position.set(26, 0, 16);
  guest.rotation.set(0, PI / 2, 0);
  vera.visible = phantom.visible = false;
  phoneOff();
  for (const q of dolls) q.m.visible = false;
  const u = guest.userData;
  u.al.rotation.x = u.ar.rotation.x = 0;
  u.legs.forEach((l) => (l.rotation.x = 0));
  jl.intensity = 0;
  $("cont").hidden = !saved;
  if (saved) $("conts").textContent = goalOf(saved);
  show("menu");
  document.exitPointerLock?.();
  fx.fade = 1;
  fx.to = 0;
}
const goalOf = (s) => {
  const k = S;
  S = s;
  const g = goal()[0];
  S = k;
  return g;
};
function pause() {
  if (mode != "play" || over) return;
  mode = "pause";
  save();
  show("pause");
  $("pg").innerHTML = goal()[0] + "<br><br><b>Подсказка:</b> " + goal()[1];
  document.exitPointerLock?.();
  clrK();
}
function resume() {
  mode = "play";
  show(null);
  $("hud").hidden = false;
  lock();
}
/* ---------- ввод ---------- */
const turn = (dx, dy) => {
  if (mode != "play" || over || P.lock) return;
  const s = 0.0022 * opt.sens;
  P.yaw -= dx * s;
  P.pitch = clamp(P.pitch - dy * s, -1.35, 1.35);
  if (P.hide) {
    const a = Math.atan2(Math.sin(P.yaw - P.hy), Math.cos(P.yaw - P.hy));
    P.yaw = P.hy + clamp(a, -0.55, 0.55);
    P.pitch = clamp(P.pitch, -0.35, 0.35);
  }
};
let drag = null,
  wasLocked = false;
$("c").addEventListener("pointerdown", (e) => {
  if (mode != "play") return;
  if (e.pointerType == "touch" || touch) return;
  if (document.pointerLockElement) {
    use();
    return;
  }
  drag = [e.clientX, e.clientY];
  lock();
});
addEventListener("pointerup", () => (drag = null));
addEventListener("mousemove", (e) => {
  if (document.pointerLockElement == $("c"))
    turn(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200));
  else if (drag) {
    turn((e.clientX - drag[0]) * 2, (e.clientY - drag[1]) * 2);
    drag = [e.clientX, e.clientY];
  }
});
document.addEventListener("pointerlockchange", () => {
  const l = !!document.pointerLockElement;
  if (wasLocked && !l && mode == "play" && !over) pause();
  wasLocked = l;
});
const MAPK = {
  KeyW: "f",
  ArrowUp: "f",
  KeyS: "b",
  ArrowDown: "b",
  KeyA: "l",
  KeyD: "r",
  ArrowLeft: "tl",
  ArrowRight: "tr",
  ShiftLeft: "run",
  ShiftRight: "run",
  KeyC: "cr",
  ControlLeft: "cr",
};
addEventListener("keydown", (e) => {
  if (e.code == "Escape") {
    if (over == "say") return;
    if (over) close();
    else if (mode == "play") pause();
    else if (mode == "pause") resume();
    return;
  }
  if (mode != "play") return;
  if (over) {
    if (
      (e.code == "KeyE" || e.code == "KeyJ" || e.code == "KeyM") &&
      /paper/.test(over) &&
      !e.repeat
    )
      close();
    return;
  }
  if (MAPK[e.code]) {
    const k = MAPK[e.code];
    e.preventDefault();
    if (k == "run" || k == "cr") {
      if (!e.repeat) {
        K[k] = K[k] ? 0 : 1;
        if (K[k]) K[k == "run" ? "cr" : "run"] = 0;
        Snd.click();
      }
    } else K[k] = 1;
  }
  if (e.repeat) return;
  (
    ({
      KeyE: use,
      KeyF: toggleFlash,
      KeyR: reload,
      KeyQ: salt,
      KeyJ: journal,
      KeyM: map,
      KeyP: pause,
      KeyG: musicBox,
    })[e.code] || (() => {})
  )();
});
addEventListener("keyup", (e) => {
  const k = MAPK[e.code];
  if (k && k != "run" && k != "cr") K[k] = 0;
});
addEventListener("blur", () => {
  clrK();
  if (mode == "play" && !over) pause();
});
{
  // Джойстик: стоит внизу слева, но встаёт туда, где ты коснулся левой половины экрана
  const jz = $("jz"),
    z = $("joy"),
    kn = $("knob"),
    R = 56;
  let id = null,
    c;
  const home = () => {
    z.classList.remove("on");
    z.style.left = z.style.top = "";
  };
  jz.addEventListener("pointerdown", (e) => {
    if (id !== null) return;
    e.preventDefault();
    id = e.pointerId;
    jz.setPointerCapture(id);
    c = [e.clientX, e.clientY];
    z.style.left = c[0] - 68 + "px";
    z.style.top = c[1] - 68 + "px";
    z.classList.add("on");
    mvj(e);
  });
  const mvj = (e) => {
    if (e.pointerId != id) return;
    let x = (e.clientX - c[0]) / R,
      y = (e.clientY - c[1]) / R;
    const l = Math.hypot(x, y);
    if (l > 1) {
      // палец ушёл дальше края: джойстик тянется за ним
      c[0] += (x / l) * (l - 1) * R;
      c[1] += (y / l) * (l - 1) * R;
      z.style.left = c[0] - 68 + "px";
      z.style.top = c[1] - 68 + "px";
      x /= l;
      y /= l;
    }
    joy.x = x;
    joy.y = y;
    kn.style.transform = `translate(${x * 42}px,${y * 42}px)`;
  };
  jz.addEventListener("pointermove", mvj);
  const up = (e) => {
    if (e.pointerId != id) return;
    id = null;
    joy.x = joy.y = 0;
    kn.style.transform = "";
    home();
  };
  jz.addEventListener("pointerup", up);
  jz.addEventListener("pointercancel", up);
  // Правая половина экрана: смотреть
  const c2 = $("c");
  let t = null,
    lx,
    ly;
  c2.addEventListener("pointerdown", (e) => {
    if (e.pointerType != "mouse" && t === null) {
      t = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
    }
  });
  c2.addEventListener("pointermove", (e) => {
    if (e.pointerId !== t) return;
    turn((e.clientX - lx) * 2.4, (e.clientY - ly) * 2.4);
    lx = e.clientX;
    ly = e.clientY;
  });
  for (const n of ["pointerup", "pointercancel"])
    c2.addEventListener(n, (e) => {
      if (e.pointerId === t) t = null;
    });
  // Кнопки срабатывают сразу при касании: так они работают, даже когда другой палец на джойстике
  const tap = (k, f) =>
    $(k).addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      f();
    });
  const b = {
    bE: use,
    bF: toggleFlash,
    bQ: salt,
    bR: reload,
    bP: pause,
    bG: musicBox,
  };
  for (const k in b) tap(k, b[k]);
  // Одна кнопка на походку: 1 касание присесть, 2 касания бег, ещё касание обычный шаг
  let gT = -9,
    gPrev = 0;
  const gait = () => (K.run ? 2 : K.cr ? 1 : 0),
    setGait = (g) => {
      K.run = g == 2 ? 1 : 0;
      K.cr = g == 1 ? 1 : 0;
    };
  tap("bS", () => {
    const now = performance.now() / 1000;
    if (now - gT < 0.35) {
      gT = -9;
      setGait(gPrev == 2 ? 0 : 2);
    } else {
      gT = now;
      gPrev = gait();
      setGait(gPrev ? 0 : 1);
    }
    Snd.click();
  });
  $("gt").addEventListener("pointerdown", () => touch && mode == "play" && !over && journal());
}
$("pmap").onclick = () => {
  resume();
  map();
};
$("pjr").onclick = () => {
  resume();
  journal();
};
// Подписи для телефона: вместо клавиш касания
if (touch) {
  $("tut").innerHTML =
    "<span><b>Левая половина</b> ходить</span><span><b>Правая</b> смотреть</span><span><b>Взять</b> действие</span>";
  document.querySelector("#help .keys2").innerHTML =
    "<div><b>Левая половина экрана</b>ходить: джойстик встаёт под палец</div><div><b>Правая половина</b>смотреть</div><div><b>Взять</b>действие, ответить, спрятаться</div><div><b>Шаг</b>1 касание присесть, 2 касания бег, ещё раз обычный шаг. Жёлтое кольцо: сколько осталось сил</div><div><b>Фонарь</b>включить и выключить</div><div><b>☰</b>пауза, карта, подсказка</div><div><b>Цель вверху</b>коснись, и откроется подсказка</div>";
}
