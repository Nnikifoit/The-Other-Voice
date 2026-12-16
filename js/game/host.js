"use strict";
// Хозяин: сложность, поиск пути, поведение, поимка, скримеры
// яркость картинки: темнее во всех уровнях, в 18+ темнее всего
const DARK = { easy: 1.4, norm: 1.25, hard: 1.08 };
const DIFF = {
  easy: {
    chase: 2.75,
    walk: 1.15,
    see: 7.5,
    hear: 0.75,
    sc: 1.4,
    doll: 2,
    lt: 80,
    lp: 0.45,
    story: [],
  },
  norm: {
    chase: 3.4,
    walk: 1.5,
    see: 10.5,
    hear: 1,
    sc: 1,
    doll: 2.8,
    lt: 45,
    lp: 0.65,
    story: [1, 3, 4],
  },
  hard: {
    chase: 4.05,
    walk: 1.9,
    see: 14,
    hear: 1.3,
    sc: 0.55,
    doll: 3.5,
    lt: 22,
    lp: 0.85,
    story: [0, 1, 2, 3, 4, 5],
  },
};
const STORY = [
  [() => S.power, "Помнишь, как мы прятались под кроватью от грозы? Ты держал меня за руку."],
  [() => S.safe, "Ты обещал приехать за мной. Девять лет назад. Ты не приехал."],
  [() => S.sh2, "Я видела тебя в окне. Ты ходил по моему номеру."],
  [() => S.k13, "Это моя колыбельная. Её пела мама.\nНашей маме ты её не пел."],
  [() => S.bkey, "Не спускайся в подвал.\nТам я. Там ты."],
  [() => S.bag, "Он уже знает твоё имя.\nОн пишет его прямо сейчас."],
];
// 18+: голосовые от тех, кому ты звонил. Правда открывается по кусочку
const VMAIL = [
  [
    () => S.power,
    "Неизвестный номер",
    "Алло?.. Вы мне звонили в 03:13. Голосом моей дочки. Я приехала, как вы просили. Тут темно. Перезвоните.",
  ],
  [
    () => S.safe,
    "Марина, 2017",
    "Ты сказал, что ты мой брат. У меня нет брата. Почему я тебе поверила? Почему я пошла на голос?",
  ],
  [
    () => S.sh2,
    "Номер скрыт",
    "Это Лёша, курьер. Ты заказал пиццу в отель, который закрыт девять лет. Я узнал твой голос. Это был ты.",
  ],
  [
    () => S.k13,
    "Мама",
    "Сынок, ты опять звонил ночью и молчал. Я слышала, как ты дышишь. И ещё кого-то рядом. Кто там с тобой?",
  ],
  [
    () => S.bkey,
    "Оператор",
    "Абонент, которому вы звоните, находится в книге. Абонент, которому вы звоните, это вы. Не кладите трубку.",
  ],
  [
    () => S.bag,
    "Вера",
    "Я не звонила тебе ни разу. Звонил ты. Сто сорок семь раз. Всем, кто теперь стоит в ресторане.",
  ],
];
const fl = () => (P.z > 33 ? "b" : "u"),
  zk = (x, z) => World.zone[Math.floor(z)]?.[Math.floor(x)]?.k || "";
function near(x, z) {
  x = Math.floor(x);
  z = Math.floor(z);
  if (World.nav[z]?.[x]) return [x, z];
  for (let r = 1; r < 5; r++) {
    let b = null,
      bd = 99;
    for (let a = -r; a <= r; a++)
      for (let c = -r; c <= r; c++)
        if (World.nav[z + c]?.[x + a]) {
          const q = a * a + c * c;
          if (q < bd) {
            bd = q;
            b = [x + a, z + c];
          }
        }
    if (b) return b;
  }
  return [x, z];
}
function path(x0, z0, x1, z1, free) {
  const [a, b] = near(x0, z0),
    [c, d] = near(x1, z1),
    s = b * GW + a,
    e = d * GW + c,
    pr = new Int32Array(GW * GH).fill(-1),
    q = [s];
  pr[s] = s;
  const ok = (x, z) => {
    if (!World.nav[z]?.[x]) return false;
    if (World.zone[z][x].s == "door") {
      const k = cellDoor(x, z);
      if (k && !free && isLocked(k)) return false;
    }
    return true;
  };
  for (let i = 0; i < q.length; i++) {
    const n = q[i];
    if (n == e) break;
    const x = n % GW,
      z = (n / GW) | 0;
    for (const [p, o] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      const X = x + p,
        Z = z + o,
        m = Z * GW + X;
      if (pr[m] >= 0 || !ok(X, Z)) continue;
      if (p && o && (!ok(X, z) || !ok(x, Z))) continue;
      pr[m] = n;
      q.push(m);
    }
  }
  if (pr[e] < 0) return null;
  const r = [];
  for (let n = e; n != s; n = pr[n]) r.push([(n % GW) + 0.5, ((n / GW) | 0) + 0.5]);
  return r.reverse();
}
const WP = [
  [6, 15],
  [21, 15],
  [34, 16],
  [43, 15],
  [43, 6],
  [34, 2],
  [20, 2],
  [8, 2],
  [3, 8],
  [23, 9],
  [29, 9],
  [7, 10],
  [15, 10],
  [16, 22],
  [24, 28],
  [34, 20],
  [41, 20],
  [7, 27],
  [40, 27],
];
function go(x, z) {
  const p = path(G.x, G.z, x, z);
  if (p) {
    G.path = p;
    return true;
  }
  G.path = [];
  return false;
}
function wander() {
  G.st = "wander";
  const c = WP.filter(([x, z]) => {
    const d = Math.hypot(x - G.x, z - G.z),
      q = Math.hypot(x - P.x, z - P.z);
    return d > 6 && (S.diff != "easy" || q > 5);
  });
  for (let i = 0; i < 8; i++) {
    const w = c[rnd(c.length)];
    if (go(...w)) break;
  }
  G.t = 0;
}
function spawn(far = 1) {
  let b = WP[3],
    bd = 0;
  for (const w of WP) {
    const d = Math.hypot(w[0] - P.x, w[1] - P.z);
    if (d > bd && path(w[0], w[1], P.x, P.z)) {
      bd = d;
      b = w;
    }
  }
  G.x = b[0] + 0.5;
  G.z = b[1] + 0.5;
  guest.visible = true;
  wander();
}
function canSee() {
  if (P.hide) return false;
  const dx = P.x - G.x,
    dz = P.z - G.z,
    d = Math.hypot(dx, dz),
    D = DIFF[S.diff];
  let r = D.see * (P.flash && S.bat > 0 ? 1 : 0.62) * (P.h < 1.2 ? 0.6 : 1);
  if (d > r) return false;
  const f = (dx * Math.sin(G.yaw) + dz * Math.cos(G.yaw)) / (d || 1);
  if (f < 0.1 && d > 1.6) return false;
  return los(G.x, G.z, P.x, P.z);
}
function guestAI(dt) {
  const D = DIFF[S.diff];
  if (G.st == "off" || fl() == "b") return;
  G.tk = (G.tk || 6) - dt;
  if (G.tk < 0) {
    G.tk = 13 + Math.random() * 12;
    if (G.st != "stun" && G.st != "script")
      Snd.line(G.st == "chase" ? "b3" : ["b1", "b2", "b4"][rnd(3)], G, 1);
  }
  if (S.ev.rage && !P.hide && G.st != "stun" && G.st != "script") {
    G.st = "chase";
    G.last = [P.x, P.z];
    G.lost = 0;
  }
  if (S.never && G.st == "chase" && Math.hypot(P.x - G.x, P.z - G.z) < 2.5) {
    S.ev.save = 1;
    G.st = "stun";
    G.stun = 10;
    G.path = [];
    V.st = "ally";
    V.x = G.x + 0.5;
    V.z = G.z + 0.3;
    V.yaw = Math.atan2(G.x - V.x, G.z - V.z);
    vera.visible = true;
    Snd.shriek(G);
    toast("Вера вцепилась в него. Беги!");
  }
  if (G.st == "stun") {
    G.stun -= dt;
    if (G.stun <= 0) {
      G.st = "search";
      G.t = 0;
      go(P.x, P.z);
    }
    pose(dt, 0);
    return;
  }
  const d = Math.hypot(P.x - G.x, P.z - G.z),
    see = canSee();
  if (see) {
    G.seen = Math.min(1.2, G.seen + dt * (d < 4 ? 3 : 1.5));
    if (G.seen > 0.45) {
      if (G.st != "chase") {
        Snd.growl(G, 0.8);
        if (T - (G.sting || -99) > 14) {
          Snd.stinger();
          G.sting = T;
        }
      }
      G.st = "chase";
      G.last = [P.x, P.z];
      G.lost = 0;
    }
  } else G.seen = Math.max(0, G.seen - dt * 0.6);
  if (G.st != "chase" && !P.hide && P.noise > 0 && d < P.noise * D.hear) {
    G.st = "hunt";
    G.last = [P.x, P.z];
    go(P.x, P.z);
  }
  let sp = D.walk;
  if (G.st == "chase") {
    sp = D.chase * (S.ev.rage ? Math.max(0.65, 0.95 - 0.1 * (S.ev.rd || 0)) : 1);
    G.rep -= dt;
    if (!see) {
      G.lost += dt;
      if (P.hide && G.hidSeen) {
        G.last = [P.hide.out.x, P.hide.out.z];
      } else if (G.lost < 0.8) G.last = [P.x, P.z];
    }
    if (G.rep <= 0) {
      G.rep = 0.3;
      go(...G.last);
    }
    if (G.hidSeen && P.hide && Math.hypot(P.hide.out.x - G.x, P.hide.out.z - G.z) < 1)
      return caught("guest", G);
    if (G.lost > 2.2 && (!G.path.length || G.lost > 7) && !G.hidSeen) {
      G.st = "search";
      G.t = 0;
    }
  } else if (G.st == "hunt") {
    sp = D.walk * 1.35;
    if (!G.path.length) {
      G.st = "search";
      G.t = 0;
    }
  } else if (G.st == "search") {
    G.t += dt;
    sp = D.walk;
    if (!G.path.length) {
      G.yaw += Math.sin(T * 1.3) * dt * 1.4;
      if (G.t > 2.5 && Math.random() < dt * 0.6) go(G.x + rnd(9) - 4, G.z + rnd(9) - 4);
    }
    if (G.t > 9) wander();
  } else if (!G.path.length) {
    G.t += dt;
    if (G.t > 1.5 + rnd(3)) wander();
    G.yaw += Math.sin(T) * dt * 0.6;
  }
  let mv = 0;
  if (G.st == "chase" && see && d < 2.4) {
    G.path = [[P.x, P.z]];
  }
  if (G.path.length) {
    const [tx, tz] = G.path[0],
      dx = tx - G.x,
      dz = tz - G.z,
      l = Math.hypot(dx, dz);
    const dr =
      cellDoor(Math.floor(tx), Math.floor(tz)) || cellDoor(Math.floor(G.x), Math.floor(G.z));
    if (dr && !dr.want && l < 1.3 && !isLocked(dr)) {
      dr.want = 1;
      dr.auto = T + 3.5;
      Snd.door(dr.pos);
    }
    if (dr && dr.open < 0.6 && !isLocked(dr) && l < 0.9) sp *= 0.2;
    const s = Math.min(l, sp * dt);
    if (l < 0.12) G.path.shift();
    else {
      G.x += (dx / l) * s;
      G.z += (dz / l) * s;
      mv = sp;
      const ty = Math.atan2(dx, dz);
      let a = ty - G.yaw;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      G.yaw += a * Math.min(1, dt * 6);
    }
  }
  if (!P.hide && d < 0.85 && mode == "play" && G.st != "stun" && los(G.x, G.z, P.x, P.z))
    return caught("guest", G);
  pose(dt, mv);
}
function pose(dt, v) {
  const u = guest.userData;
  G.ph += v * dt * 2.5;
  G.stepT += v * dt;
  if (G.stepT > 0.85) {
    G.stepT = 0;
    Snd.heavy(G);
  }
  const a = Math.sin(G.ph) * Math.min(0.6, v * 0.22);
  u.legs[0].rotation.x = a;
  u.legs[1].rotation.x = -a;
  const ch = G.st == "chase" ? 1 : 0;
  G.arm = lerp(G.arm || 0, ch, Math.min(1, dt * 4));
  u.al.rotation.x = -a * 0.6 - G.arm * 1.25;
  u.ar.rotation.x = a * 0.6 - G.arm * 1.35;
  u.al.f.rotation.x = -0.15 - G.arm * 0.3;
  u.ar.f.rotation.x = -0.15 - G.arm * 0.2;
  u.al.rotation.z = -0.05;
  u.ar.rotation.z = 0.05;
  u.head.rotation.z =
    G.st == "stun"
      ? Math.sin(T * 40) * 0.2
      : Math.sin(T * 0.7) * 0.12 + (Math.sin(T * 2.3) > 0.97 ? 0.3 : 0);
  u.head.rotation.x = 0.12 - G.arm * 0.1;
  u.mouth.scale.y = 1.4 + G.arm * 1.4;
  guest.position.set(G.x, Math.abs(Math.sin(G.ph)) * 0.02 * v, G.z);
  guest.rotation.y = G.yaw;
  guest.rotation.x = G.arm * 0.07;
}
const GK = ["bride", "boy", "drowned"];
// на 18+ к призракам добавляется Оператор
const gk = () => (S.diff == "hard" ? [...GK, "operator", "operator"] : GK);
let JM = null;
const clrK = () => {
  for (const k in K) if (k != "run" && k != "cr") K[k] = 0;
};
function caught(kind = "guest", ent) {
  if (mode != "play") return;
  mode = "jump";
  P.hide = null;
  $("slats").hidden = $("under").hidden = true;
  over = null;
  G.jt = 0;
  G.fake = false;
  JM = { k: kind, m: kind == "vera" ? vera : kind == "doll" ? ent.m : guest };
  buzz([120, 40, 400]);
  phoneOff();
  Snd.scream(kind);
  Snd.chase(0);
  document.exitPointerLock?.();
}
function lunge(kind) {
  if (mode != "play" || over || P.hide) return;
  S.ev.lastL = S.time;
  mode = "jump";
  G.jt = 0;
  G.fake = true;
  const k = phantom.set(gk().includes(kind) ? kind : null);
  JM = { k: "ghost", m: phantom, vis: false };
  ghostScream(k);
  buzz([60, 30, 220]);
}
function ghostScream(k) {
  Snd.hit();
  Snd.noise(1, 0.35, "highpass", 1800, 6000, 0.6, null, 0, 0.002);
  if (k == "bride") {
    Snd.shriek(null, 1.2);
    for (const f of [1240, 1310, 1860, 2480])
      Snd.tone(0.3, 1.2, "sawtooth", f * 0.7, f * 1.25, null, 0, 0.004);
    Snd.noise(0.8, 1.1, "bandpass", 3200, 1900, 1.2);
  } else if (k == "operator") {
    // гудки и короткие звонки, переходящие в крик сквозь зашитый рот
    for (let i = 0; i < 6; i++) Snd.tone(0.35, 0.08, "square", 425, 425, null, i * 0.11, 0.002);
    Snd.shriek(null, 0.9);
    Snd.noise(0.9, 1.2, "bandpass", 900, 300, 3, null, 0.1);
  } else if (k == "boy") {
    Snd.laugh(null, 1);
    Snd.glass(null);
    for (let i = 0; i < 8; i++)
      Snd.tone(0.28, 0.09, "square", 900 + i * 160, 1500 + i * 200, null, i * 0.07, 0.002);
    Snd.tone(0.5, 1, "sawtooth", 180, 90);
  } else {
    Snd.roar(null, 1.1);
    Snd.noise(0.9, 1.3, "lowpass", 500, 90, 4, null, 0, 0.02);
    for (const f of [48, 51]) Snd.tone(0.8, 1.3, "square", f, f * 0.5);
  }
  setTimeout(() => Snd.stinger(), 60);
}
function jump(dt) {
  G.jt += dt;
  const t = G.jt,
    f = [-Math.sin(P.yaw), -Math.cos(P.yaw)],
    k = Math.min(1, t * (G.fake ? 7 : 5)),
    v = JM.k == "vera",
    dl = JM.k == "doll",
    m = JM.m,
    d = lerp(v ? 2.1 : 1.6, v ? 1.02 : dl ? 0.5 : 0.64, k),
    hy = v ? 0.71 : dl ? 1.68 : JM.k == "ghost" ? m.hy : 2.25;
  cam.position.set(P.x, P.h, P.z);
  m.visible = true;
  m.position.set(P.x + f[0] * d, cam.position.y - hy + Math.sin(t * 50) * 0.012, P.z + f[1] * d);
  m.rotation.set(v || dl ? 0 : 0.1, Math.atan2(-f[0], -f[1]), 0);
  const u = m.userData;
  if (v) {
    u.mouth.scale.y = 1.7 + k * 1.5;
    u.head.rotation.set(-0.05, 0, Math.sin(t * 41) * 0.2);
    veraLimbs(T * 22, 1);
  } else if (dl) {
    m.reach();
    u.head.rotation.z = 0.35 + Math.sin(t * 60) * 0.1;
  } else {
    u.mouth.scale.y = 1.5 + k * 2.6;
    u.head.rotation.z = Math.sin(t * 37) * 0.13;
    u.head.rotation.x = 0.1;
    u.al.rotation.x = u.ar.rotation.x = -1.5;
  }
  cam.rotation.set(
    Math.sin(t * 43) * 0.02,
    P.yaw + Math.sin(t * 39) * 0.02,
    Math.sin(t * 31) * 0.05,
    "YXZ",
  );
  jl.color.set(0xffe0c0);
  jl.distance = 3;
  jl.position.set(P.x + f[0] * 0.06, cam.position.y - 0.22, P.z + f[1] * 0.06);
  // призраки тёмные, поэтому свет на лицо при скримере сильнее
  const jb = v ? 1.9 : dl ? 0.95 : JM.k == "ghost" ? 16 : 0.5;
  jl.intensity = jb * (1 + (opt.flash ? Math.sin(t * 70) * 0.3 : 0));
  spot.intensity = 0;
  fx.fear = 1;
  if (G.fake) {
    if (t > 0.8) {
      jl.intensity = 0;
      m.visible = JM.vis || false;
      mode = "play";
      fx.fade = 1;
      fx.to = 0;
      G.fake = false;
      blackout = 0.8;
      S.ev.fk1 = 1;
      S.ev.gc = (S.ev.gc || 0) + 1;
      if (S.ev.gc >= 10) award("ghosts");
    }
    return;
  }
  fx.red = Math.min(0.8, t * 1.6);
  if (t > 1.25) fx.fade = Math.min(1, (t - 1.25) * 3);
  if (t > 1.7) {
    jl.intensity = 0;
    if (dl) m.visible = true;
    for (const q of dolls) if (q.home) homeDoll(q);
    if (S.up.ward) {
      S.up.ward = false;
      toast("Оберег рассыпался. Тебя отпустили.");
      if (JM.k == "guest") {
        G.st = "stun";
        G.stun = 8;
        G.x = P.x + f[0] * 1.6;
        G.z = P.z + f[1] * 1.6;
        collide(G, 0.3);
      } else if (v) veraSpawn();
      mode = "play";
      fx.fade = 0;
      hud();
      save();
    } else {
      S.deaths++;
      if (v) S.ev.vd = (S.ev.vd || 0) + 1;
      if (S.ev.rage) S.ev.rd = (S.ev.rd || 0) + 1;
      let more = 0;
      if (!S.bkey && S.nd < 6) {
        S.nd++;
        more = 1;
      }
      mode = "dead";
      fx.fade = 1;
      toastT = 0;
      $("toast").classList.remove("on");
      const cpN = restoreCP();
      mode = "dead";
      if (more) S.ev.more = 1;
      P.hide = null;
      S.bat = Math.max(S.bat, 60);
      guest.visible = vera.visible = false;
      V.st = "off";
      show("dead");
      $("deadh").textContent = v
        ? "Она тебя не узнала"
        : dl
          ? "Ты отвёл взгляд"
          : "Он вписал тебя в книгу";
      $("deadt").textContent =
        (v
          ? "Вера слепая. Она не видит ни тебя, ни фонарь, но слышит шаги и бег. Рядом с ней крадись (C) или включи шкатулку (G)."
          : dl
            ? "Куклы стоят, пока ты на них смотришь и пока их видно."
            : "Хозяин видит свет и слышит бег. Шкаф или кровать спасают, если он не видел, как ты спрятался.") +
        (S.ev.more ? " В ресторане стало на одну куклу больше. На ней твоя куртка." : "");
      delete S.ev.more;
      $("deadc").innerHTML =
        `Ты вернулся к контрольной точке «${cpN}». Всё, что ты сделал после неё, сброшено.<br><br><b>Подсказка:</b> ${goal()[1]}`;
      save();
    }
  }
}
function spawnLobby() {
  P.x = 22;
  P.z = 26;
  P.yaw = 0;
  P.pitch = 0;
  P.hide = null;
  P.lock = false;
  S.bat = Math.max(S.bat, 60);
}
