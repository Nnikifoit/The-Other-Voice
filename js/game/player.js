"use strict";
// Игрок: управление, столкновения, видимость
/* ---------- игрок ---------- */
const P = {
    x: 27.6,
    z: 24.6,
    yaw: PI / 2,
    pitch: 0,
    vx: 0,
    vz: 0,
    h: 1.62,
    st: 1,
    bob: 0,
    hide: null,
    lock: false,
    noise: 0,
    flash: true,
    step: 0,
  },
  K = {};
let joy = { x: 0, y: 0, run: false },
  timers = [],
  T = 0;
const later = (t, f) => timers.push([T + t, f]);
const cellDoor = (x, z) => World.doors.find((d) => d.x == x && d.z == z);
let jam = 0;
const isLocked = (d) =>
  (T < jam && (d.id == "d12" || d.id == "d12n")) ||
  (d.lock == "pow"
    ? !S.power
    : d.lock == "k14"
      ? !S.k14
      : d.lock == "k13"
        ? !S.k13
        : d.lock == "steam"
          ? !S.steam
          : false);
function collide(p, r) {
  for (let it = 0; it < 2; it++) {
    const test = (a, b, c, d) => {
      const nx = clamp(p.x, a, c),
        nz = clamp(p.z, b, d),
        dx = p.x - nx,
        dz = p.z - nz,
        q = dx * dx + dz * dz;
      if (q >= r * r) return;
      if (q > 1e-9) {
        const l = Math.sqrt(q);
        p.x = nx + (dx / l) * r;
        p.z = nz + (dz / l) * r;
      } else {
        const m = [p.x - a, c - p.x, p.z - b, d - p.z],
          i = m.indexOf(Math.min(...m));
        if (i == 0) p.x = a - r;
        else if (i == 1) p.x = c + r;
        else if (i == 2) p.z = b - r;
        else p.z = d + r;
      }
    };
    const cx = Math.floor(p.x),
      cz = Math.floor(p.z);
    for (let z = cz - 1; z <= cz + 1; z++)
      for (let x = cx - 1; x <= cx + 1; x++) {
        if (World.grid[z]?.[x] !== 0) {
          test(x, z, x + 1, z + 1);
          continue;
        }
        const d = World.zone[z][x].s == "door" && cellDoor(x, z);
        if (d && d.open < 0.5)
          d.ax == "ns" ? test(x, z + 0.44, x + 1, z + 0.56) : test(x + 0.44, z, x + 0.56, z + 1);
      }
    for (const c of World.cols)
      if (p.x > c[0] - 1 && p.x < c[2] + 1 && p.z > c[1] - 1 && p.z < c[3] + 1) test(...c);
  }
}
function los(x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(d / 0.15);
  for (let i = 1; i < n; i++) {
    const x = lerp(x0, x1, i / n),
      z = lerp(z0, z1, i / n),
      cx = Math.floor(x),
      cz = Math.floor(z);
    if (World.grid[cz]?.[cx] !== 0) return false;
    if (World.zone[cz][cx].s == "door") {
      const q = cellDoor(cx, cz);
      if (q && q.open < 0.45 && Math.abs(q.ax == "ns" ? z - cz - 0.5 : x - cx - 0.5) < 0.12)
        return false;
    }
    for (const c of World.cols)
      if (c[4] >= 2 && x > c[0] && x < c[2] && z > c[1] && z < c[3]) return false;
  }
  return true;
}
/* ---------- Гость ---------- */
const G = {
  x: 40,
  z: 6,
  yaw: 0,
  st: "off",
  path: [],
  t: 0,
  seen: 0,
  ph: 0,
  stepT: 0,
  rep: 0,
  stun: 0,
  goal: null,
  last: null,
  lost: 0,
};
