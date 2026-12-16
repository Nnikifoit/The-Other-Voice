"use strict";
// Кадр: обновление, движение, события, камера, свет, звук
/* ---------- кадр ---------- */
let menuB = 0,
  heart = 0,
  tick = 0,
  breath = 0,
  creakT = 20,
  lightF = 1,
  blackout = 0;
function update(dt) {
  T += dt;
  for (let i = timers.length - 1; i >= 0; i--)
    if (T >= timers[i][0]) {
      const f = timers[i][1];
      timers.splice(i, 1);
      f();
    }
  if (T > toastT) $("toast").classList.remove("on");
  if (fx.fear > 0.45 || mode == "jump" || sh || run) scareT = T;
  if (mode == "play" && !over) {
    S.time += dt;
    move(dt);
    const g = [
      guestAI,
      veraAI,
      dollAI,
      shadowTick,
      coldTick,
      director,
      fakes,
      events,
      cpTick,
      warnTick,
      autoHint,
    ];
    for (const f of g) if (mode == "play" && !over) f(dt);
  } else if (mode == "jump") jump(dt);
  else if (mode == "reveal") revealTick(dt);
  phoneTick(dt);
  if (phantom.visible) phantom.twitch(dt);
  guest.visible = mode == "menu" || (mode == "jump" ? guest.visible : G.st != "off" && fl() == "u");
  const walk = touch && mode == "play" && !over && !P.hide;
  for (const d of World.doors) {
    // двери сами открываются перед тобой и сами захлопываются за спиной
    const pd = Math.hypot(d.pos.x - P.x, d.pos.z - P.z);
    if (walk && pd < 1.25 && T > (d.hold || 0)) {
      const tw = ((d.pos.x - P.x) * P.vx + (d.pos.z - P.z) * P.vz) / (pd || 1);
      if (isLocked(d)) {
        if (tw > 0.6 && T > (d.lt || 0)) {
          d.lt = T + 4;
          door(d);
        }
      } else if (!d.want && (tw > 0.4 || pd < 0.7)) {
        d.want = 1;
        Snd.creak(0.3, d.pos);
        P.noise = Math.max(P.noise, 3);
        if (d.id == "d13" && !S.ev.r13) {
          S.ev.r13 = 1;
          Snd.soft();
          Snd.wind();
        }
      }
      if (d.want) {
        d.auto = T + 1.2;
        d.self = 1;
      }
    }
    if (
      d.auto &&
      T > d.auto &&
      pd > 1.3 &&
      Math.hypot(d.pos.x - G.x, d.pos.z - G.z) > 1.4 &&
      Math.hypot(d.pos.x - V.x, d.pos.z - V.z) > 1.4
    ) {
      d.want = 0;
      d.auto = 0;
      if (d.self) {
        d.slam = 1;
        Snd.shut(d.pos);
      } else Snd.door(d.pos);
      d.self = 0;
    }
    const s = d.slam ? 9 : 2.4;
    if (d.open != d.want) {
      d.open = d.want > d.open ? Math.min(1, d.open + dt * s) : Math.max(0, d.open - dt * s);
      if (!d.open) d.slam = 0;
    }
    const e = d.open * d.open * (3 - 2 * d.open);
    d.g.rotation.y = e * 1.75 * (d.id == "dbb" ? -1 : 1);
  }
  camera(dt);
  lights(dt);
  sound(dt);
}
function move(dt) {
  if (K.tl) P.yaw += dt * 2 * opt.sens;
  if (K.tr) P.yaw -= dt * 2 * opt.sens;
  P.noise = Math.max(0, P.noise - dt * 14);
  const tc = P.hide ? 0 : 1;
  if (P.hide || P.lock) return;
  // пока звонит Вера, ноги не идут: сначала ответь
  const frozen = S.intro < 2 && ph.ring;
  if (frozen) {
    ph.wait = (ph.wait || 0) + dt;
    if (ph.wait > 10 && !ph.w1) {
      ph.w1 = 1;
      toast("Ноги не слушаются. Ответь на звонок");
      Snd.whisper(1, 0.8);
    }
    if (ph.wait > 22 && !ph.w2) {
      ph.w2 = 1;
      flashFace();
    }
  }
  let x = frozen ? 0 : (K.r ? 1 : 0) - (K.l ? 1 : 0) + joy.x,
    z = frozen ? 0 : (K.b ? 1 : 0) - (K.f ? 1 : 0) + joy.y,
    l = Math.hypot(x, z);
  if (l > 1) {
    x /= l;
    z /= l;
    l = 1;
  }
  const cr = !!K.cr;
  P.h = lerp(P.h, cr ? 0.98 : 1.62, Math.min(1, dt * 9));
  let run = ((K.run && l > 0.1) || joy.run) && !cr && l > 0.3 && P.st > 0 && !P.tired;
  if (P.st <= 0 && !P.tired) {
    P.tired = true;
    if (K.run) {
      K.run = 0;
      toast("Ты выдохся. Бег выключен: Shift, когда отдышишься");
    }
  }
  if (P.st > 0.35) P.tired = false;
  P.st = clamp(P.st + (run ? -dt / 6.5 : dt / (l ? 8 : 5)), 0, 1);
  const sp = run ? 4.35 : cr ? 1.15 : 2.25,
    sy = Math.sin(P.yaw),
    cy = Math.cos(P.yaw),
    tx = (x * cy + z * sy) * sp,
    tz = (-x * sy + z * cy) * sp;
  P.vx = lerp(P.vx, tx, Math.min(1, dt * 11));
  P.vz = lerp(P.vz, tz, Math.min(1, dt * 11));
  const ox = P.x,
    oz = P.z;
  P.x += P.vx * dt;
  P.z += P.vz * dt;
  for (const q of dolls)
    if (q.m.visible) {
      const a = P.x - q.x,
        b = P.z - q.z,
        e = Math.hypot(a, b);
      if (e < 0.5 && e > 0) {
        P.x += (a / e) * (0.5 - e);
        P.z += (b / e) * (0.5 - e);
      }
    }
  collide(P, 0.27);
  const m = Math.hypot(P.x - ox, P.z - oz);
  P.bob += m;
  P.step += m;
  P.spd = m / dt;
  const len = run ? 1.15 : cr ? 0.75 : 0.8;
  if (P.step > len) {
    P.step = 0;
    const zn = World.zone[Math.floor(P.z)]?.[Math.floor(P.x)];
    const hard = zn && /kit|lob|boi/.test(zn.s);
    Snd.step(S.up.soles || cr, run, null, hard);
    P.noise = Math.max(P.noise, (run ? 10 : cr ? 1 : 4.2) * (S.up.soles ? 0.5 : 1));
  }
  if (P.flash && S.bat > 0) {
    S.bat = Math.max(0, S.bat - (dt * 100) / (S.up.lamp ? 290 : 185));
    if (!S.bat) {
      Snd.click();
      toast(S.cells ? "Фонарь сел. Смени батарейку: R" : "Фонарь сел");
    }
  }
  look();
  const pr = $("prompt");
  if (ph.ring) {
    focus = { label: "Ответить", act: answer };
  }
  if (focus) {
    pr.hidden = false;
    $("pl").textContent = focus.label;
  } else pr.hidden = true;
}
function events(dt) {
  if (P.hide) {
    look();
    $("prompt").hidden = false;
    $("pl").textContent = focus.label;
  }
  const zn = World.zone[Math.floor(P.z)]?.[Math.floor(P.x)],
    k = zn && zn.k;
  if (S.ev.show == 1 && k == "c1") {
    S.ev.show = 2;
    G.x = Math.max(5, P.x - 12);
    G.z = 16;
    G.yaw = PI / 2;
    guest.visible = true;
    G.st = "script";
    pose(0, 0);
    G.sh = 0;
  }
  if (G.st == "script" && mode == "play") {
    pose(0, 0);
    const d = Math.hypot(G.x - P.x, G.z - P.z),
      f = (-(G.x - P.x) * Math.sin(P.yaw) - (G.z - P.z) * Math.cos(P.yaw)) / d;
    if (f > 0.8 && los(P.x, P.z, G.x, G.z)) G.sh += dt;
    if (G.sh > 1.1 || d < 7 || k != "c1") {
      if (G.sh > 0) Snd.stinger();
      blackout = 1.3;
      guest.visible = false;
      G.st = "off";
      later(S.diff == "hard" ? 6 : 16, () => {
        if (G.st == "off" && mode != "menu" && !S.ev.rage) spawn();
      });
    }
  }
  if (S.power && !S.ev.knock && k == "r14") {
    S.ev.knock = 1;
    later(3, () => {
      const p = new V3(32.6, 1, 10.5);
      for (let i = 0; i < 3; i++)
        later(i * 0.35, () => {
          Snd.tone(0.8, 0.12, "sine", 140, 70, p);
          Snd.noise(0.5, 0.08, "lowpass", 900, 200, 1, p);
        });
      later(1.4, () => toast("В шкафу кто-то постучал"));
    });
  }
  if (!S.glow && k == "r13" && World.glow.opacity > 0.6) {
    const a = Math.sin(P.yaw);
    if (a > 0.45 && Math.abs(P.z - 8.5) < 3.5) {
      S.gt = (S.gt || 0) + dt;
      if (S.gt > 3) {
        S.glow = true;
        delete S.gt;
        note("glow");
      }
    }
  }
  if (
    S.sh2 &&
    S.diff != "easy" &&
    V.st == "off" &&
    !S.vera &&
    !S.ev.rage &&
    zk(P.x, P.z) != "r14" &&
    T > (V.nx || 0)
  ) {
    V.nx = T + 5;
    veraSpawn();
    if (!S.ev.v1 && V.st != "off") {
      S.ev.v1 = 1;
      Snd.sob(V, 0.9);
      later(2, () =>
        pcall("v6", "«Она ползёт к тебе. Она будет говорить моим голосом. Не верь ей»", 6),
      );
    }
  }
  if (S.ev.march == 1 && k == "c1" && G.st != "chase") {
    S.ev.march = 2;
    march = { t: 0, n: 0 };
  }
  if (march) {
    march.t += dt;
    if (march.t > march.n * 0.55) {
      march.n++;
      if (march.n < 9) {
        Snd.noise(0.9, 0.12, "lowpass", 900, 200, 1, { x: P.x + (20 - march.n * 2.2), z: P.z });
        Snd.tone(0.6, 0.2, "sine", 90, 40, { x: P.x + (20 - march.n * 2.2), z: P.z });
      }
    }
    if (march.t > 5.6 && !march.h) {
      march.h = 1;
      nof = 1;
      Snd.breath({ x: P.x + 0.5, z: P.z });
      later(2.2, () => {
        nof = 0;
        Snd.click();
        march = null;
        const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)];
        S.diff == "easy" ? flashFace() : lunge("guest");
      });
    }
  }
  if (S.power)
    for (const p of World.pics)
      if (
        p.m.map == p.a &&
        Math.hypot(p.x - P.x, p.z - P.z) < 14 &&
        !inView(p.x, p.z, -0.1) &&
        Math.random() < dt * 0.5
      )
        p.m.map = World.badFace;
  if (S.ev.scr) for (let i = 0; i < 2; i++) World.scr[i].opacity = 1;
  World.scr[2].opacity = World.scr[3].opacity = S.ev.down ? 1 : 0;
  if (!S.ev.look && S.ev.scr && k == "ce" && inView(44.8, 9.8, 0.8)) {
    S.ev.look = 1;
    later(1.6, () =>
      shadow(P.x + Math.sin(P.yaw) * 1.5, P.z + Math.cos(P.yaw) * 1.5, { behind: 1, ttl: 5 }),
    );
  }
  if (k == "r13" && !S.ev.c13) {
    S.r13 = (S.r13 || 0) - dt;
    if (S.r13 < 0) {
      S.r13 = 3.4;
      Snd.ring(World.phone13, 0.6);
    }
  }
  if (touch && S.intro < 2) touchHud(99, 99);
  if (S.intro < 2) return;
  const rt = `${S.bat | 0}`;
  if (rt != $("bat").dataset.v) {
    $("bat").dataset.v = rt;
    $("bat").style.width = S.bat + "%";
    $("bat").className = S.bat < 20 ? "r" : "";
  }
  $("stm").style.width = P.st * 100 + "%";
  keyHints();
  $("stmw").style.opacity = P.st < 0.99 ? 1 : 0;
  const g = goal()[0];
  if ($("gt").textContent != g) hud();
  way(dt);
  const gd =
    G.st == "off" || G.st == "script" || fl() == "b" ? 99 : Math.hypot(G.x - P.x, G.z - P.z);
  const vd = V.st == "off" || V.st == "ally" ? 99 : Math.hypot(V.x - P.x, V.z - P.z);
  fx.want = clamp(
    Math.max(
      G.st == "stun" ? 0.15 : clamp(1 - gd / 9, 0, 1) * 0.55 + (G.st == "chase" ? 0.25 : 0),
      clamp(1 - vd / 8, 0, 1) * 0.5 + (V.st == "rush" ? 0.25 : 0),
      (zk(P.x, P.z) == "ball" && S.k13) || (zk(P.x, P.z) == "bbg" && S.bag)
        ? clamp(1 - dollNear / 7, 0, 1) * 0.6
        : 0,
    ),
    0,
    0.85,
  );
  Snd.strings(fx.want * 0.9);
  Snd.chase(G.st == "chase" || V.st == "rush" ? 0.6 : 0);
  heart -= dt;
  const md = Math.min(gd, vd);
  if (md < 12 && heart < 0) {
    heart = lerp(0.45, 1.25, clamp(md / 12, 0, 1));
    Snd.heart(lerp(0.7, 0.14, md / 12));
  }
  breath -= dt;
  if (gd < 7 && breath < 0) {
    breath = 3.2;
    Snd.breath(G);
  }
}
let kh = "";
function keyHints() {
  const vd = V.st == "off" || V.st == "ally" ? 99 : Math.hypot(V.x - P.x, V.z - P.z),
    gd = G.st == "off" || fl() == "b" ? 99 : Math.hypot(G.x - P.x, G.z - P.z),
    h = [];
  if (S.intro == 2) {
    if (G.st == "chase" || V.st == "rush") h.push(["Shift", "беги"]);
    if (S.salt && (gd < 5 || vd < 5)) h.push(["Q", "соль"]);
    if (S.box && vd < 12 && T > boxCd) h.push(["G", "шкатулка"]);
    if (vd < 14 && V.st != "rush") h.push(["C", "крадись"]);
    if (!P.flash && !nof && !P.hide) h.push(["F", "фонарь"]);
    if (S.bat < 15 && S.cells) h.push(["R", "батарейка"]);
  }
  const t = h
    .slice(0, 2)
    .map(([k, n]) => `<span><kbd>${k}</kbd>${n}</span>`)
    .join("");
  if (t != kh) {
    kh = t;
    $("kh").innerHTML = t;
  }
  $("kh").hidden = mode != "play" || !!over;
  const gt = K.run ? "Бег включён · Shift" : K.cr ? "Крадёшься · C" : "";
  if ($("gait").textContent != gt) {
    $("gait").textContent = gt;
    $("gait").hidden = !gt;
  }
  if (touch) touchHud(gd, vd);
  $("cellw").hidden = S.bat > 40;
}
// кнопки на телефоне: походка с кольцом сил, кнопки по ситуации, подпись действия
let tcK = "";
function touchHud(gd, vd) {
  const bs = $("bS"),
    g = K.run ? "Бег" : K.cr ? "Присел" : "Шаг";
  bs.style.setProperty("--st", (P.st * 100).toFixed(0) + "%");
  bs.classList.toggle("run", !!K.run);
  bs.classList.toggle("cr", !!K.cr);
  bs.classList.toggle("low", P.st < 0.3);
  const st = [
    g,
    !!(S.salt && (gd < 5 || vd < 5)),
    !!(S.box && vd < 12 && T > boxCd),
    !!(S.bat < 15 && S.cells),
    focus ? focus.label : ph.ring ? "Ответить" : "",
    !!P.flash,
  ];
  const key = JSON.stringify(st);
  if (key == tcK) return;
  tcK = key;
  $("bSl").textContent = g;
  $("bQ").hidden = !st[1];
  $("bG").hidden = !st[2];
  $("bR").hidden = !st[3];
  $("bEl").textContent = st[4] || "Взять";
  $("bE").classList.toggle("dim", !st[4]);
  $("bF").classList.toggle("on", st[5]);
}
let wayT = 0,
  wayA = 0,
  wayD = 0;
function way(dt) {
  wayT -= dt;
  if (wayT < 0) {
    wayT = 0.4;
    const t = goalPt();
    let p = t && path(P.x, P.z, t[0], t[1], 1);
    if (!p) {
      $("way").hidden = true;
      return;
    }
    $("way").hidden = false;
    wayD = p.length;
    const n = p.length ? p[Math.min(p.length - 1, 2)] : t;
    wayA = Math.atan2(n[0] - P.x, -(n[1] - P.z));
  }
  $("warr").style.transform = `rotate(${wayA + P.yaw}rad)`;
  $("wm").textContent = wayD < 2 ? "здесь" : wayD + " м";
}
const sway = { x: 0, y: 0 };
function camera(dt) {
  fx.fear =
    mode == "reveal"
      ? fx.fear
      : lerp(fx.fear, mode == "jump" ? 1 : mode == "play" ? fx.want || 0 : 0, Math.min(1, dt * 4));
  if (
    fx.to !== undefined &&
    mode != "jump" &&
    mode != "end" &&
    mode != "dead" &&
    mode != "reveal"
  ) {
    fx.fade = Math.max(fx.to, fx.fade - dt * 0.8);
  }
  if (mode == "reveal") return;
  if (mode == "menu" || (mode == "dead" && !1)) {
    const t = T * 0.12;
    menuT += dt;
    {
      const n = Math.floor(menuT / 4.5),
        q = [26, 28.6, 31, 33, 34.6, 35.9, 36.9][n % 7];
      if (guest.position.x != q) {
        guest.position.x = q;
        menuB = 0.22;
        if (Snd.ok)
          q > 35 ? Snd.breath({ x: q, z: 16 }) : Snd.noise(0.3, 0.08, "lowpass", 600, 120);
      }
      guest.userData.head.rotation.set(0.1, 0, q > 33 ? 0.45 : 0.1);
    }
    cam.position.set(38.2 + Math.sin(t) * 0.5, 1.5, 16 + Math.cos(t * 1.3) * 0.18);
    cam.rotation.set(
      Math.sin(t * 1.7) * 0.012,
      PI / 2 + Math.sin(t) * 0.05 + (cam.aspect > 1.2 ? -0.17 : 0),
      0,
      "YXZ",
    );
    return;
  }
  if (mode == "jump") return;
  if (P.hide) {
    cam.position.copy(P.hide.eye);
  } else {
    const b = opt.bob ? 1 : 0,
      a = Math.min(1, (P.spd || 0) / 2.5) * (mode == "play" && !over ? 1 : 0);
    P.ba = lerp(P.ba || 0, a, Math.min(1, dt * 8));
    const ph = (P.bob * PI) / 0.8;
    cam.position.set(
      P.x + Math.cos(P.yaw) * Math.sin(ph) * 0.022 * P.ba * b,
      P.h + Math.abs(Math.cos(ph)) * -0.045 * P.ba * b + Math.sin(T * 1.3) * 0.006,
      P.z - Math.sin(P.yaw) * Math.sin(ph) * 0.022 * P.ba * b,
    );
  }
  const j = fx.fear * 0.006;
  cam.rotation.set(
    P.pitch + (Math.random() - 0.5) * j,
    P.yaw + (Math.random() - 0.5) * j,
    Math.sin((P.bob * PI) / 0.8) * 0.004 * (P.ba || 0),
    "YXZ",
  );
}
const tv = new V3(),
  td = new V3();
let flk = 1,
  lampScan = 0,
  cand = [];
function lights(dt) {
  const me = cam.position,
    menuM = mode == "menu" || mode == "dead";
  // фонарь с инерцией
  menuB = Math.max(0, menuB - dt);
  const on = P.flash && S.bat > 0 && !nof && !menuM && mode != "jump" && mode != "end" ? 1 : 0;
  sway.x = lerp(sway.x, P.yaw, Math.min(1, dt * 13));
  sway.y = lerp(sway.y, P.pitch, Math.min(1, dt * 13));
  let fl = 1;
  const fl0 = P.z > 33 ? "b" : "u";
  const gd = G.st == "off" || fl0 == "b" ? 99 : Math.hypot(G.x - P.x, G.z - P.z),
    vdl = V.st == "off" || V.st == "ally" ? 99 : Math.hypot(V.x - P.x, V.z - P.z);
  if (opt.flash && (S.bat < 12 || (Math.min(gd, vdl) < 6 && mode == "play")))
    fl = Math.random() < 0.12 ? 0.25 + Math.random() * 0.5 : 1;
  flk = lerp(flk, fl, 0.5);
  tv.set(0.16, -0.2, 0.04).applyQuaternion(cam.quaternion).add(me);
  spot.position.copy(tv);
  td.set(
    -Math.sin(sway.x) * Math.cos(sway.y),
    Math.sin(sway.y),
    -Math.cos(sway.x) * Math.cos(sway.y),
  );
  spot.target.position.copy(tv).addScaledVector(td, 6);
  {
    let d = 0.4;
    for (; d < 5; d += 0.3) {
      const x = me.x + td.x * d,
        z = me.z + td.z * d;
      if (
        World.grid[Math.floor(z)]?.[Math.floor(x)] !== 0 ||
        me.y + td.y * d < 0.05 ||
        World.cols.some((c) => c[4] >= 2 && x > c[0] && x < c[2] && z > c[1] && z < c[3])
      )
        break;
    }
    P.near = lerp(
      P.near || 1,
      clamp(
        Math.min(
          d,
          rv && mode == "reveal" ? 0.2 : 9,
          guy.visible ? Math.hypot(guy.position.x - P.x, guy.position.z - P.z) * 0.8 : 9,
          guest.visible ? Math.hypot(G.x - P.x, G.z - P.z) : 9,
          phantom.visible
            ? Math.hypot(phantom.position.x - P.x, phantom.position.z - P.z) * 0.7
            : 9,
        ) / 4.5,
        mode == "reveal" ? 0.045 : 0.16,
        1,
      ),
      Math.min(1, dt * 6),
    );
  }
  spot.intensity = on * (S.up.lamp ? 260 : 150) * flk * P.near;
  spot.castShadow = true;
  fill.position.copy(me).addScaledVector(td, 0.7);
  fill.intensity = on * (mode == "reveal" ? 0.1 : 1.1) * flk + (menuM ? 0 : 0.06);
  blackout = Math.max(0, blackout - dt);
  const intro = S.intro < 2 && !menuM,
    pw = menuM
      ? menuB > 0
        ? 0
        : 1
      : blackout > 0
        ? 0
        : intro
          ? 1
          : S.power
            ? S.ev.rage
              ? 0.0
              : 1
            : 0;
  lightF = lerp(lightF, 1, dt * 2);
  World.M.bulb.emissiveIntensity = pw * lightF * (1.9 + Math.sin(T * 19) * 0.05);
  World.autoM.color.setScalar(0.62 + (Math.random() < 0.02 ? -0.3 : 0));
  lampScan -= dt;
  if (lampScan <= 0) {
    lampScan = 0.2;
    const dark = /kit|lau/;
    cand = World.lamps
      .map((l) => {
        if (l.zn === undefined) l.zn = World.zone[Math.floor(l.z)]?.[Math.floor(l.x)]?.k || "";
        if (
          l.kind == "el" &&
          (!pw ||
            (!menuM &&
              (dark.test(l.zn) ||
                (S.k13 && l.zn == "ball") ||
                (intro && !/lob|c1/.test(l.zn)) ||
                (march && l.zn == "c1" && Math.abs(l.x - P.x) > 19 - march.t * 3.8))))
        )
          return null;
        if (l.z > 33 != me.z > 33) return null;
        const d = Math.hypot(l.x - me.x, l.z - me.z);
        if (d > 19) return null;
        const v = d < 2 || los(me.x, me.z, l.x, l.z);
        const fr =
          (-(l.x - me.x) * Math.sin(cam.rotation.y) - (l.z - me.z) * Math.cos(cam.rotation.y)) /
          (d || 1);
        return { l, s: d + (v ? 0 : 7) + (fr < -0.2 && d > 5 ? 6 : 0) };
      })
      .filter(Boolean)
      .sort((a, b) => a.s - b.s)
      .slice(0, NL)
      .map((c) => c.l);
  }
  for (const p of pool) {
    if (p.src && !cand.includes(p.src)) {
      p.k -= dt * 5;
      if (p.k <= 0) {
        p.src = null;
        p.k = 0;
      }
    }
  }
  for (const l of cand)
    if (!pool.some((p) => p.src == l)) {
      const p = pool.find((q) => !q.src);
      if (p) {
        p.src = l;
        p.l.position.set(l.x, l.y, l.z);
        p.l.color.copy(l.c);
        p.l.distance = l.d;
      }
    }
  for (const p of pool) {
    if (!p.src) {
      p.l.intensity = 0;
      continue;
    }
    if (cand.includes(p.src)) p.k = Math.min(1, p.k + dt * 5);
    let f = 1;
    const s = p.src;
    if (s.kind == "candle") f = 0.85 + Math.sin(T * 11) * 0.08 + Math.sin(T * 23) * 0.07;
    else if (s.kind == "el") {
      const g = menuM ? 99 : Math.hypot(G.x - s.x, G.z - s.z);
      f = lightF * pw;
      if (g < 7 && G.st != "off" && Math.random() < 0.25 && opt.flash) f *= Math.random() * 0.7;
      else if (Math.random() < 0.004) f *= 0.4;
    }
    p.l.intensity = s.i * p.k * f * (menuM ? 1.15 : 1);
  }
  const go = on || mode == "menu" ? 0 : S.k13 ? 1 : 0;
  World.glow.opacity = lerp(World.glow.opacity, go, Math.min(1, dt * 2.2));
  dust.position.set(me.x, 1.5, me.z);
  dust.rotation.y = T * 0.01;
  dust.material.opacity = lerp(dust.material.opacity, on ? 0.28 : menuM ? 0.3 : 0.04, dt * 3);
  for (const i of items)
    if (i.g.visible && i.pos.z > 33 == me.z > 33) {
      const d = Math.hypot(i.pos.x - me.x, i.pos.z - me.z);
      i.gl.material.opacity =
        d < 6 ? (0.22 + 0.2 * Math.sin(T * 2.4 + i.pos.x * 3)) * clamp((6 - d) / 2, 0, 1) : 0;
      i.gl.visible = d < 6;
    }
  const u = mC.uniforms;
  u.time.value = T % 100;
  u.ex.value = (DARK[S.diff] || 1.25) * opt.bright;
  u.fear.value = fx.fear;
  u.fade.value = fx.fade;
  u.red.value = mode == "jump" || mode == "dead" ? fx.red || 0 : 0;
}
function sound(dt) {
  Snd.ear(cam.position.x, cam.position.z, P.yaw);
  tick -= dt;
  if (tick < 0 && (mode == "play" || mode == "menu")) {
    tick = 1;
    for (const p of [[36.9, 23.2]]) Snd.tick({ x: p[0], z: p[1] });
  }
  creakT -= dt;
  if (creakT < 0 && mode == "play" && !over) {
    creakT = 14 + Math.random() * 26;
    const p = { x: P.x + (Math.random() - 0.5) * 12, z: P.z + (Math.random() - 0.5) * 12 };
    Math.random() < 0.6 ? Snd.creak(0.2, p) : Snd.heavy(p);
  }
}
let last = 0,
  slow = 0,
  frames = 0;
function frame(n) {
  requestAnimationFrame(frame);
  const raw = (n - last) / 1000;
  last = n;
  const dt = Math.min(0.05, raw || 0);
  frames++;
  if (mode != "pause" && mode != "end") update(dt);
  render();
  if (frames > 60 && raw < 0.5 && document.visibilityState == "visible") {
    slow = raw > 0.034 ? slow + raw : Math.max(0, slow - raw * 2);
    if (slow > 5 && opt.q != "low") {
      opt.q = opt.q == "high" ? "mid" : "low";
      slow = 0;
      size();
      syncOpt();
    }
  }
}
