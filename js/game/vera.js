"use strict";
// Вера: появление, поведение, музыкальная шкатулка
/* ---------- Вера ---------- */
const V = {
  x: 8,
  z: 8,
  yaw: 0,
  st: "off",
  path: [],
  t: 0,
  ph: 0,
  s: 0,
  stun: 0,
  pos: new V3(),
  f: "",
};
let boxT = -9,
  boxCd = -99;
const WPU = [
    [3, 8],
    [8, 2],
    [20, 2],
    [34, 2],
    [8, 15],
    [18, 16],
    [30, 15],
    [8, 27],
  ],
  WPB = [
    [12, 39.5],
    [22, 40],
    [33, 40],
    [15, 44.5],
    [24, 44.5],
    [30.5, 45],
    [18, 36.3],
  ];
function veraLimbs(p, a) {
  vera.userData.limbs.forEach((l, i) => {
    const q = p + (i % 2 ? PI : 0) + (i > 1 ? PI * 0.5 : 0);
    l.rotation.x = Math.sin(q) * 0.5 * a;
    l.rotation.z = -l.s * (1.02 + Math.max(0, Math.cos(q)) * 0.3 * a);
    l.k.rotation.z = l.s * (1.12 + Math.max(0, Math.cos(q)) * 0.35 * a);
  });
}
function veraSpawn() {
  const b = fl() == "b";
  V.f = fl();
  if (S.vera) {
    V.st = "off";
    vera.visible = false;
    return;
  }
  if (b && (S.bag || S.diff == "easy")) {
    V.st = "weep";
    V.x = 9.4;
    V.z = 39.6;
    V.yaw = -PI / 2;
    V.path = [];
    vera.visible = true;
    return;
  }
  if (!b && (!S.sh2 || S.ev.rage || S.diff == "easy")) {
    V.st = "off";
    vera.visible = false;
    return;
  }
  let q = null,
    bd = 0;
  for (const w of b ? WPB : WPU) {
    const d = Math.hypot(w[0] - P.x, w[1] - P.z);
    if (d > bd && path(w[0], w[1], P.x, P.z)) {
      bd = d;
      q = w;
    }
  }
  if (!q) return;
  V.x = Math.floor(q[0]) + 0.5;
  V.z = Math.floor(q[1]) + 0.5;
  V.st = "crawl";
  V.deaf = T + 4;
  V.path = [];
  vera.visible = true;
}
const vgo = (x, z) => {
  const p = path(V.x, V.z, x, z);
  V.path = p || [];
  return !!p;
};
function veraAI(dt) {
  if (V.st == "off" || V.st == "script") {
    return;
  }
  if (V.f != fl()) {
    veraSpawn();
    return;
  }
  const d = Math.hypot(P.x - V.x, P.z - V.z),
    D = DIFF[S.diff];
  let sp = 0;
  if (V.st == "ally") {
    veraPose(dt, 0);
    return;
  }
  if (V.st == "weep") {
    V.t -= dt;
    if (V.t < 0) {
      V.t = 3.4;
      Snd.sob(V, 0.75);
    }
    V.pos.set(V.x, 0.75, V.z);
    vera.userData.head.rotation.x = 0.5 + Math.sin(T * 7) * 0.05;
    if ((d < 0.8 && !P.lock) || (P.noise > 6 && d < 6)) return caught("vera");
    veraPose(dt, 0);
    return;
  }
  if (V.st == "stun") {
    V.stun -= dt;
    if (V.stun < 0) V.st = "crawl";
    veraPose(dt, 0);
    return;
  }
  if (boxT > T && d < 12) {
    V.calm = 1;
    V.t -= dt;
    if (V.t < 0) {
      V.t = 4;
      Snd.hum(V, 0.5);
    }
    V.path = [];
    veraPose(dt, 0);
    return;
  }
  if (
    !P.hide &&
    P.noise > 0 &&
    T > (V.deaf || 0) &&
    d < P.noise * 1.25 * D.hear &&
    V.st != "rush"
  ) {
    V.st = "rush";
    V.path = [];
    vgo(P.x, P.z);
    if (T - (V.sh || -99) > 7) {
      V.sh = T;
      Snd.shriek(V, 0.8);
      Snd.hit();
    }
    V.hx = [P.x, P.z];
  } else if (V.st == "rush" && !P.hide && P.noise > 3 && d < P.noise * 1.5 && T > (V.re || 0)) {
    V.re = T + 0.4;
    vgo(P.x, P.z);
  }
  if (V.st == "rush") {
    sp = D.chase * 1.12;
    if (!V.path.length) {
      V.st = "sniff";
      V.t = 5;
    }
  } else if (V.st == "sniff") {
    V.t -= dt;
    V.yaw += Math.sin(T * 2.2) * dt * 1.6;
    if (V.t < 0) V.st = "crawl";
  } else {
    sp = 1.05;
    if (!V.path.length) {
      V.t -= dt;
      if (V.t < 0) {
        V.t = 1 + Math.random() * 3;
        const w = V.f == "b" ? WPB : WPU;
        vgo(...w[rnd(w.length)]);
      }
    }
    V.cry = (V.cry || 4) - dt;
    if (V.cry < 0) {
      V.cry = 8 + Math.random() * 7;
      const q = Math.random();
      q < 0.6 && Snd.has("v14")
        ? Snd.line(["v14", "v15", "v16", "v17"][rnd(4)], V, 1)
        : q < 0.8
          ? Snd.sob(V, 0.6)
          : Snd.scrape(V, 0.35);
    }
  }
  let mv = 0;
  if (V.path.length) {
    const [tx, tz] = V.path[0],
      dx = tx - V.x,
      dz = tz - V.z,
      l = Math.hypot(dx, dz),
      dr = cellDoor(Math.floor(tx), Math.floor(tz));
    if (dr && !dr.want && l < 1.3 && !isLocked(dr)) {
      dr.want = 1;
      dr.auto = T + 4;
      Snd.door(dr.pos);
    }
    if (dr && dr.open < 0.5 && l < 0.9) sp *= 0.15;
    if (l < 0.14) V.path.shift();
    else {
      const q = Math.min(l, sp * dt);
      V.x += (dx / l) * q;
      V.z += (dz / l) * q;
      mv = sp;
      let a = Math.atan2(dx, dz) - V.yaw;
      V.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 7);
    }
  }
  if (!P.hide && d < 0.95 && los(V.x, V.z, P.x, P.z)) return caught("vera");
  veraPose(dt, mv);
}
function veraPose(dt, v) {
  V.ph += v * dt * 4.2;
  V.s += v * dt;
  if (V.s > 0.42) {
    V.s = 0;
    Snd.crawl(V);
  }
  veraLimbs(V.ph, Math.min(1.2, v));
  const u = vera.userData;
  if (V.st != "weep")
    u.head.rotation.set(
      -0.1 + Math.sin(T * 1.1) * 0.15,
      Math.sin(T * 0.8) * 0.4,
      V.st == "sniff" ? Math.sin(T * 23) * 0.16 : Math.sin(T * 0.5) * 0.4,
    );
  u.mouth.scale.y = V.st == "rush" ? 2.6 : 1.2;
  u.body.position.y = 0.52 + Math.sin(V.ph * 2) * 0.02;
  vera.position.set(V.x, 0, V.z);
  vera.rotation.set(0, V.yaw, 0);
}
function musicBox() {
  if (!S.box) return toast("У тебя нет ничего, что могло бы играть");
  if (T < boxCd) return toast("Шкатулка ещё заводится");
  boxT = T + 9;
  boxCd = T + 20;
  Snd.box();
  P.noise = Math.max(P.noise, fl() == "u" ? 8 : 0);
  toast("Играет колыбельная");
}
