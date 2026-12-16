"use strict";
// Куклы
/* ---------- куклы ---------- */
const HOME = [
    [20.4, 7.7],
    [22.6, 12],
    [26.2, 5.5],
    [28.6, 12.3],
    [23.4, 8.8],
    [26.8, 8.6],
  ],
  HB = [
    [39, 37.5],
    [44.5, 42.2],
    [41.7, 42.1],
    [39.1, 45.4],
  ];
function putDoll(q, x, z, yaw, k) {
  q.x = x;
  q.z = z;
  q.yaw = yaw;
  q.path = null;
  q.m.visible = true;
  q.m.position.set(x, 0, z);
  q.m.rotation.set(0, yaw, 0);
  if (k !== undefined) q.m.pose(k);
}
function homeDoll(q) {
  putDoll(q, q.home[0], q.home[1], q.home[2] ?? Math.random() * 6, rnd(99));
}
function setDolls() {
  dolls.forEach((q, i) => {
    q.home = i < S.nd ? HOME[i] : i >= 6 ? HB[i - 6] : null;
    if (i < 6 && i >= S.nd - Math.min(S.deaths, 2)) q.m.dress(0x0b1018);
    q.b = i >= 6;
    if (q.home) homeDoll(q);
    else q.m.visible = false;
  });
}
const inView = (x, z, c = 0.5) => {
  const dx = x - P.x,
    dz = z - P.z,
    d = Math.hypot(dx, dz) || 1;
  return (-dx * Math.sin(P.yaw) - dz * Math.cos(P.yaw)) / d > c && los(P.x, P.z, x, z);
};
let wasBall = false;
function dollAI(dt) {
  const k = zk(P.x, P.z),
    act = k == "ball" && S.k13 ? "u" : k == "bbg" && S.bag ? "b" : "";
  if (k != "ball" && wasBall && !S.k13)
    for (const q of dolls)
      if (!q.b && q.home)
        putDoll(
          q,
          q.x,
          q.z,
          Math.atan2(24.8 - q.x, 15 - q.z) + (Math.random() - 0.5) * 0.6,
          rnd(99),
        );
  wasBall = k == "ball";
  if (!act) return;
  let near = 99;
  for (const q of dolls) {
    if (!q.home || q.b != (act == "b") || q.st > T) continue;
    const d = Math.hypot(P.x - q.x, P.z - q.z);
    near = Math.min(near, d);
    const lit = (P.flash && S.bat > 0 && !nof && flk > 0.5) || (act == "b" && d < 4);
    if ((lit && d < 15 && inView(q.x, q.z, cam.aspect < 1 ? 0.8 : 0.62)) || P.hide) {
      q.mv = 0;
      continue;
    }
    if (!q.mv) {
      q.mv = 1;
      q.m.reach();
      q.path = null;
    }
    q.rp = (q.rp || 0) - dt;
    if (!q.path || q.rp < 0) {
      q.rp = 0.5;
      q.path = path(q.x, q.z, P.x, P.z) || [];
    }
    const t = d < 1.6 || !q.path.length ? [P.x, P.z] : q.path[0],
      dx = t[0] - q.x,
      dz = t[1] - q.z,
      l = Math.hypot(dx, dz) || 1,
      s = Math.min(l, DIFF[S.diff].doll * dt);
    if (l < 0.15 && q.path.length) q.path.shift();
    let nx = q.x + (dx / l) * s,
      nz = q.z + (dz / l) * s;
    for (const o of dolls)
      if (o != q && o.m.visible) {
        const a = nx - o.x,
          b = nz - o.z,
          e = Math.hypot(a, b);
        if (e < 0.55 && e > 0) {
          nx += (a / e) * 0.03;
          nz += (b / e) * 0.03;
        }
      }
    if (zk(nx, nz) == (act == "b" ? "bbg" : "ball")) {
      q.x = nx;
      q.z = nz;
    }
    q.yaw = Math.atan2(P.x - q.x, P.z - q.z);
    q.m.position.set(q.x, 0, q.z);
    q.m.rotation.y = q.yaw;
    q.sn = (q.sn || 0) + s;
    if (q.sn > 0.6) {
      q.sn = 0;
      Snd.wood(q);
    }
    if (d < 0.85) return caught("doll", q);
  }
  dollNear = near;
}
let dollNear = 99;
