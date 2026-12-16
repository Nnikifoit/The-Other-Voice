"use strict";
const PI = Math.PI,
  V3 = THREE.Vector3;
// Карта отеля: 1 клетка = 1 метр
const GW = 47,
  GH = 49;
const ROOMS = {
  c1: [2, 15, 44, 16, "cor", "Коридор"],
  c2: [2, 1, 44, 2, "cor", "Северный коридор"],
  cw: [2, 3, 3, 14, "cor", "Западный проход"],
  ce: [43, 3, 44, 14, "cor", "Восточный проход"],
  r11: [5, 4, 10, 13, "room", "Номер 11"],
  r12: [12, 4, 17, 13, "room", "Номер 12"],
  ball: [19, 4, 30, 13, "ball", "Ресторан"],
  r14: [32, 4, 36, 13, "room", "Номер 14"],
  r13: [38, 4, 41, 13, "r13", "Номер 13"],
  kit: [4, 18, 12, 28, "kit", "Кухня"],
  lob: [14, 18, 29, 30, "lob", "Холл"],
  off: [31, 18, 36, 26, "off", "Кабинет"],
  lau: [38, 18, 44, 23, "kit", "Прачечная"],
  boi: [38, 25, 44, 29, "boi", "Щитовая"],
  bst: [4, 37, 7, 41, "boi", "Лестница"],
  bc1: [8, 39, 36, 40, "boi", "Подвал"],
  bwi: [10, 42, 18, 47, "boi", "Погреб"],
  bol: [20, 42, 28, 47, "boi", "Старая котельная"],
  bl2: [30, 41, 31, 47, "boi", "Проход"],
  bnt: [14, 35, 22, 37, "boi", "Сушилка"],
  bbg: [38, 36, 45, 46, "boi", "Камера хранения"],
};
const DOORS = [
  ["d11", 8, 14, "ns", "11"],
  ["d12", 14, 14, "ns", "12"],
  ["d12n", 15, 3, "ns", "12"],
  ["dba", 24, 14, "ns", ""],
  ["dbb", 25, 14, "ns", ""],
  ["dbn", 22, 3, "ns", ""],
  ["d14", 34, 14, "ns", "14", "k14"],
  ["d14n", 34, 3, "ns", "14", "k14"],
  ["d13", 40, 14, "ns", "13", "k13"],
  ["dki", 8, 17, "ns", "Кухня"],
  ["dkl", 13, 24, "ew", ""],
  ["dof", 33, 17, "ns", "Кабинет", "pow"],
  ["dol", 37, 21, "ew", "", "pow"],
  ["dla", 41, 17, "ns", "Прачечная"],
  ["dbo", 41, 24, "ns", "Щитовая"],
  ["dwi", 13, 41, "ns", "Погреб"],
  ["dol2", 24, 41, "ns", "Котельная"],
  ["dnt", 18, 38, "ns", "Сушилка"],
  ["dwb", 19, 45, "ew", ""],
  ["dob", 29, 45, "ew", ""],
  ["dbg", 37, 39, "ew", "Багаж", "steam"],
];
const ARCH = [
  [21, 17],
  [22, 17],
];
const World = {};
function buildWorld(scene, G) {
  const grid = [],
    zone = [];
  for (let z = 0; z < GH; z++) {
    grid.push(new Uint8Array(GW).fill(1));
    zone.push(new Array(GW).fill(null));
  }
  for (const k in ROOMS) {
    const [a, b, c, d, s] = ROOMS[k];
    for (let z = b; z <= d; z++)
      for (let x = a; x <= c; x++) {
        grid[z][x] = 0;
        zone[z][x] = { k, s };
      }
  }
  for (const [, x, z] of DOORS) {
    grid[z][x] = 0;
    zone[z][x] = { k: "door", s: "door" };
  }
  for (const [x, z] of ARCH) {
    grid[z][x] = 0;
    zone[z][x] = { k: "door", s: "door" };
  }
  // материалы
  const M = {},
    mk = (c, o = {}) => {
      const { bump = 0.02, ...r } = o;
      return new THREE.MeshStandardMaterial({
        map: Tex.T(c),
        bumpMap: Tex.T(c, false),
        bumpScale: bump,
        roughness: 0.8,
        metalness: 0,
        vertexColors: true,
        ...r,
      });
    };
  const W = Tex.wall;
  M.w_cor = mk(W({ base: "#4a1f1d", pat: "rgba(116,52,40,.75)" }));
  M.w_room = mk(W({ base: "#2b3a33", pat: "rgba(78,98,76,.7)" }));
  M.w_ball = mk(W({ base: "#2a2f42", pat: "rgba(96,92,92,.6)" }));
  M.w_lob = mk(W({ base: "#4b3a21", pat: "rgba(124,94,48,.7)" }));
  M.w_off = mk(W({ base: "#27301f", pat: "rgba(78,84,48,.6)" }));
  M.w_r13 = mk(W({ base: "#1f2724", pat: "rgba(52,62,54,.6)", mold: 1 }));
  M.w_kit = mk(W({ kind: "tile", base: "#6d7a6b", tile: [186, 180, 160] }), { roughness: 0.5 });
  M.w_boi = mk(W({ kind: "concrete", base: "#5d5a52" }));
  const FL = {
    cor: mk(Tex.carpet("#41161a", "#7a4a22", "#a07a3e"), { bump: 0.01, roughness: 1 }),
    wood: mk(Tex.parquet(), { roughness: 0.5 }),
    chk: mk(Tex.checker([176, 166, 146], [42, 36, 34]), { roughness: 0.35, bump: 0.006 }),
    con: mk(W({ kind: "concrete", base: "#4c4943" })),
  };
  M.f_cor = FL.cor;
  M.f_room = M.f_r13 = M.f_off = M.f_ball = FL.wood;
  M.f_lob = M.f_kit = FL.chk;
  M.f_boi = FL.con;
  M.f_door = FL.wood;
  M.ceil = mk(Tex.ceil());
  M.wood = mk(Tex.wood(), { roughness: 0.55, bump: 0.008 });
  M.metal = mk(Tex.metal(), { roughness: 0.42, metalness: 0.75, bump: 0.004 });
  M.cloth = mk(Tex.cloth(), { roughness: 1, bump: 0.01 });
  M.paint = mk(Tex.metal(), { roughness: 0.5, metalness: 0.1, bump: 0.003 });
  M.brass = mk(Tex.metal(), { roughness: 0.3, metalness: 0.9, color: 0xd8a64a, bump: 0.002 });
  M.bulb = new THREE.MeshStandardMaterial({
    color: 0x2a2218,
    emissive: 0xffb061,
    emissiveIntensity: 0,
    roughness: 0.4,
  });
  M.red = new THREE.MeshStandardMaterial({
    color: 0x200302,
    emissive: 0xff2a14,
    emissiveIntensity: 2.2,
    roughness: 0.5,
  });
  World.M = M;
  // сборщик геометрии
  const B = {};
  const bat = (m) => B[m] || (B[m] = { p: [], n: [], u: [], c: [], i: [] });
  function quad(m, v, uv, n, col) {
    const b = bat(m),
      o = b.p.length / 3;
    v.forEach((q, k) => {
      b.p.push(...q);
      b.n.push(...n);
      b.u.push(...uv[k]);
      const c = col ? col[k] : 1;
      b.c.push(c, c, c);
    });
    b.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const col = new THREE.Color(),
    mv = new V3(),
    nm = new THREE.Matrix3();
  function push(m, geo, mat, tint = 0xffffff) {
    const b = bat(m),
      o = b.p.length / 3,
      P = geo.attributes.position,
      N = geo.attributes.normal,
      U = geo.attributes.uv;
    col.set(tint).convertSRGBToLinear();
    nm.getNormalMatrix(mat);
    for (let i = 0; i < P.count; i++) {
      mv.fromBufferAttribute(P, i).applyMatrix4(mat);
      b.p.push(mv.x, mv.y, mv.z);
      mv.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      b.n.push(mv.x, mv.y, mv.z);
      b.u.push(U.getX(i), U.getY(i));
      b.c.push(col.r, col.g, col.b);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) b.i.push(o + geo.index.getX(i));
    else for (let i = 0; i < P.count; i++) b.i.push(o + i);
  }
  const flushTo = (parent, B2) => {
    for (const m in B2) {
      const b = B2[m],
        g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3));
      g.setIndex(b.i);
      const o = new THREE.Mesh(g, M[m]);
      o.castShadow = m != "bulb" && m != "red" && m != "ceil" && !/^f_/.test(m);
      o.receiveShadow = m != "bulb";
      parent.add(o);
    }
  };
  // стены, пол, потолок
  const solid = (x, z) => x < 0 || z < 0 || x >= GW || z >= GH || grid[z][x] == 1,
    H = 3,
    DH = 2.2;
  const ao = (x, z) => {
    let s = 0;
    for (const [a, b] of [
      [-1, -1],
      [0, -1],
      [-1, 0],
      [0, 0],
    ])
      if (solid(x + a, z + b)) s++;
    return [1, 0.62, 0.5, 0.42, 0.4][s];
  };
  for (let z = 0; z < GH; z++)
    for (let x = 0; x < GW; x++) {
      if (grid[z][x]) continue;
      const zn = zone[z][x],
        dr = zn.s == "door";
      let wm = "w_" + zn.s;
      if (dr) {
        const n = [zone[z - 1]?.[x], zone[z + 1]?.[x], zone[z][x - 1], zone[z][x + 1]].find(
          (q) => q && q.s != "door",
        );
        wm = "w_" + n.s;
      }
      const fu = (a, b) => [a / 2, -b / 2];
      quad(
        "f_" + zn.s,
        [
          [x, 0, z + 1],
          [x + 1, 0, z + 1],
          [x + 1, 0, z],
          [x, 0, z],
        ],
        [fu(x, z + 1), fu(x + 1, z + 1), fu(x + 1, z), fu(x, z)],
        [0, 1, 0],
        [ao(x, z + 1), ao(x + 1, z + 1), ao(x + 1, z), ao(x, z)],
      );
      if (dr)
        quad(
          "wood",
          [
            [x, DH, z],
            [x + 1, DH, z],
            [x + 1, DH, z + 1],
            [x, DH, z + 1],
          ],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
          [0, -1, 0],
          [0.25, 0.25, 0.25, 0.25],
        );
      else
        quad(
          "ceil",
          [
            [x, H, z],
            [x + 1, H, z],
            [x + 1, H, z + 1],
            [x, H, z + 1],
          ],
          [fu(x, z), fu(x + 1, z), fu(x + 1, z + 1), fu(x, z + 1)],
          [0, -1, 0],
          [ao(x, z), ao(x + 1, z), ao(x + 1, z + 1), ao(x, z + 1)],
        );
      for (const [dx, dz, a, b, n, al] of [
        [0, -1, [x, z], [x + 1, z], [0, 0, 1], 0],
        [0, 1, [x + 1, z + 1], [x, z + 1], [0, 0, -1], 0],
        [1, 0, [x + 1, z], [x + 1, z + 1], [-1, 0, 0], 1],
        [-1, 0, [x, z + 1], [x, z], [1, 0, 0], 1],
      ]) {
        const nx = x + dx,
          nz = z + dz,
          s = solid(nx, nz),
          nd = !s && !dr && zone[nz][nx].s == "door";
        if (!s && !nd) continue;
        const y0 = nd ? DH : 0,
          y1 = dr ? DH : H;
        const ca = Math.max(0.5, ao(a[0], a[1]) + 0.3),
          cb = Math.max(0.5, ao(b[0], b[1]) + 0.3),
          ua = ((al ? a[1] : a[0]) / 2) * ((n[0] + n[2] > 0 && al) || n[2] < 0 ? -1 : 1),
          ub = ((al ? b[1] : b[0]) / 2) * ((n[0] + n[2] > 0 && al) || n[2] < 0 ? -1 : 1);
        quad(
          wm,
          [
            [a[0], y0, a[1]],
            [b[0], y0, b[1]],
            [b[0], y1, b[1]],
            [a[0], y1, a[1]],
          ],
          [
            [ua, y0 / 3],
            [ub, y0 / 3],
            [ub, y1 / 3],
            [ua, y1 / 3],
          ],
          n,
          [ca, cb, cb, ca],
        );
      }
    }
  // примитивы в локальной системе
  let cur = new THREE.Matrix4();
  const tmp = new THREE.Matrix4(),
    eu = new THREE.Euler(),
    qt = new THREE.Quaternion(),
    one = new V3(1, 1, 1),
    ps = new V3();
  const mtx = (x, y, z, o = {}) =>
    tmp
      .compose(ps.set(x, y, z), qt.setFromEuler(eu.set(o.rx || 0, o.ry || 0, o.rz || 0)), one)
      .premultiply(cur);
  function box(m, w, h, d, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d),
      U = g.attributes.uv,
      F = [
        [d, h],
        [d, h],
        [w, d],
        [w, d],
        [w, h],
        [w, h],
      ],
      off = Math.abs(x * 3.7 + z * 1.9 + y) % 1;
    for (let i = 0; i < 24; i++) {
      const f = F[i >> 2],
        rot = m == "wood" && f[0] > f[1] * 1.4;
      const a = U.getX(i) * f[0],
        b = U.getY(i) * f[1];
      rot ? U.setXY(i, b + off, a) : U.setXY(i, a + off, b);
    }
    push(m, g, mtx(x, y, z, o), o.t);
  }
  function cyl(m, r1, r2, h, x, y, z, o = {}) {
    push(m, new THREE.CylinderGeometry(r1, r2, h, o.s || 14, 1, !!o.open), mtx(x, y, z, o), o.t);
  }
  function sph(m, r, x, y, z, o = {}) {
    push(
      m,
      new THREE.SphereGeometry(r, 14, 10),
      mtx(x, y, z, o).scale(new V3(o.sx || 1, o.sy || 1, o.sz || 1)),
      o.t,
    );
  }
  function lathe(m, pts, x, y, z, o = {}) {
    push(
      m,
      new THREE.LatheGeometry(
        pts.map((p) => new THREE.Vector2(p[0], p[1])),
        o.s || 14,
      ),
      mtx(x, y, z, o),
      o.t,
    );
  }
  function tor(m, r, t, x, y, z, o = {}) {
    push(m, new THREE.TorusGeometry(r, t, 8, 20), mtx(x, y, z, o), o.t);
  }
  const cols = [],
    lamps = [];
  World.cols = cols;
  World.lamps = lamps;
  const ws = new V3();
  const wp = (x, y, z) => ws.set(x, y, z).applyMatrix4(cur).clone();
  function at(x, z, ry, fn, y = 0) {
    const s = cur;
    cur = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).premultiply(s);
    fn();
    cur = s;
  }
  function block(w, d, x = 0, z = 0, h = 1) {
    const a = wp(x - w / 2, 0, z - d / 2),
      b = wp(x + w / 2, 0, z + d / 2);
    cols.push([Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z), h]);
  }
  const N = 0,
    S = PI,
    WW = PI / 2,
    E = -PI / 2; // стена, у которой стоит предмет
  const lamp = (x, y, z, c, i, d, kind) => {
    const p = wp(x, y, z);
    lamps.push({ x: p.x, y: p.y, z: p.z, c: new THREE.Color(c), i, d, kind, f: 1 });
  };
  const deco = new THREE.Group();
  scene.add(deco);
  const plane = (w, h, mat, x, y, z, ry = 0, rx = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.applyMatrix4(mtx(x, y, z, { ry, rx }));
    m.receiveShadow = true;
    deco.add(m);
    return m;
  };
  const D = 0x6b432c,
    DK = 0x3b2217,
    BL = 0x1c1512;
  // мебель
  const bed = (t = 0x8a8676) => {
    box("wood", 1.5, 1.15, 0.08, 0, 0.58, -1, { t: D });
    box("wood", 1.5, 0.6, 0.07, 0, 0.3, 1, { t: D });
    box("wood", 1.44, 0.16, 2, 0, 0.26, 0, { t: DK });
    box("cloth", 1.38, 0.22, 1.9, 0, 0.44, 0, { t: 0xb9b2a0 });
    box("cloth", 1.46, 0.1, 1.35, 0, 0.56, 0.28, { t });
    box("cloth", 0.1, 0.34, 1.3, 0.72, 0.42, 0.28, { t });
    box("cloth", 0.1, 0.28, 1.3, -0.72, 0.45, 0.28, { t });
    sph("cloth", 0.3, -0.32, 0.62, -0.68, { sy: 0.36, sx: 1.1, t: 0xcac3b0 });
    sph("cloth", 0.3, 0.34, 0.6, -0.7, { sy: 0.34, sx: 1.1, ry: 0.4, t: 0xc0b8a4 });
    for (const x of [-0.7, 0.7]) {
      cyl("wood", 0.045, 0.05, 1.3, x, 0.65, -1, { t: DK });
      sph("wood", 0.07, x, 1.33, -1, { t: DK });
    }
    block(1.55, 2.1);
    World.hides.push({
      id: "bed" + World.hides.length,
      kind: "bed",
      pos: wp(0, 0.5, 0.2),
      cand: [1, -1].map((k) => ({
        eye: wp(k * 0.4, 0.11, 0.2),
        out: wp(k * 1.22, 0, 0.2),
        look: wp(k * 3, 0.13, 0.2),
      })),
    });
  };
  const night = () => {
    box("wood", 0.5, 0.04, 0.42, 0, 0.6, 0, { t: D });
    box("wood", 0.45, 0.5, 0.38, 0, 0.34, 0, { t: D });
    box("wood", 0.4, 0.17, 0.02, 0, 0.47, 0.2, { t: 0x7d5136 });
    box("wood", 0.4, 0.17, 0.02, 0, 0.26, 0.2, { t: 0x7d5136 });
    sph("brass", 0.018, 0, 0.47, 0.22);
    sph("brass", 0.018, 0, 0.26, 0.22);
    block(0.5, 0.42);
  };
  const tableLamp = (y) => {
    cyl("brass", 0.07, 0.09, 0.03, 0, y + 0.015, 0);
    cyl("brass", 0.015, 0.015, 0.26, 0, y + 0.15, 0);
    cyl("cloth", 0.08, 0.15, 0.18, 0, y + 0.34, 0, { open: true, t: 0xa08a5c });
    sph("bulb", 0.05, 0, y + 0.3, 0);
    lamp(0, y + 0.42, 0.05, 0xffa95c, 7, 7, "el");
  };
  const desk = () => {
    box("wood", 1.5, 0.05, 0.7, 0, 0.76, 0, { t: D });
    for (const x of [-0.53, 0.53]) {
      box("wood", 0.38, 0.66, 0.62, x, 0.4, 0, { t: D });
      for (const y of [0.2, 0.42, 0.63]) {
        box("wood", 0.33, 0.18, 0.02, x, y, 0.315, { t: 0x7d5136 });
        sph("brass", 0.016, x, y, 0.335);
      }
    }
    block(1.5, 0.7);
  };
  const chair = (fall) => {
    const f = () => {
      box("wood", 0.42, 0.04, 0.42, 0, 0.46, 0, { t: D });
      box("cloth", 0.38, 0.04, 0.38, 0, 0.49, 0, { t: 0x5c2320 });
      for (const x of [-0.18, 0.18]) {
        cyl("wood", 0.018, 0.014, 0.46, x, 0.23, 0.18, { t: DK, s: 8 });
        cyl("wood", 0.02, 0.015, 1, x, 0.5, -0.19, { t: DK, s: 8 });
      }
      box("wood", 0.36, 0.1, 0.025, 0, 0.95, -0.19, { t: D });
      box("wood", 0.36, 0.06, 0.02, 0, 0.72, -0.19, { t: D });
    };
    if (fall) {
      const s = cur;
      cur = cur.clone().multiply(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, 0.22, 0));
      f();
      cur = s;
    } else f();
    block(0.42, 0.42);
  };
  const rtable = () => {
    cyl("wood", 0.6, 0.6, 0.04, 0, 0.75, 0, { s: 26, t: D });
    cyl("cloth", 0.63, 0.7, 0.3, 0, 0.63, 0, { s: 26, open: true, t: 0x9a917e });
    cyl("cloth", 0.63, 0.63, 0.01, 0, 0.778, 0, { s: 26, t: 0x9a917e });
    cyl("wood", 0.05, 0.07, 0.7, 0, 0.36, 0, { t: DK });
    cyl("wood", 0.28, 0.32, 0.05, 0, 0.04, 0, { t: DK });
    cyl("paint", 0.12, 0.08, 0.02, 0.25, 0.79, 0.1, { t: 0xd6d0c0 });
    cyl("brass", 0.04, 0.05, 0.03, 0, 0.8, 0);
    cyl("cloth", 0.018, 0.02, 0.12, 0, 0.87, 0, { t: 0xe6dcc0 });
    block(1.2, 1.2);
  };
  const wardrobe = (id) => {
    box("wood", 1.2, 2.15, 0.04, 0, 1.1, -0.28, { t: BL });
    for (const x of [-0.58, 0.58]) box("wood", 0.05, 2.15, 0.6, x, 1.1, 0, { t: D });
    box("wood", 1.3, 0.09, 0.68, 0, 2.2, 0, { t: D });
    box("wood", 1.2, 0.1, 0.6, 0, 0.05, 0, { t: DK });
    for (const x of [-0.283, 0.283]) {
      box("wood", 0.54, 1.98, 0.035, x, 1.12, 0.29, { t: D });
      box("wood", 0.4, 0.72, 0.02, x, 0.62, 0.31, { t: 0x7d5136 });
      for (let i = 0; i < 9; i++)
        box("wood", 0.4, 0.045, 0.03, x, 1.25 + i * 0.085, 0.31, { t: 0x7d5136, rx: 0.5 });
      sph("brass", 0.025, x > 0 ? 0.06 : -0.06, 1.08, 0.33);
    }
    block(1.2, 0.66, 0, 0, 2);
    const p = wp(0, 1.5, 0.1),
      o = wp(0, 0, 0.85),
      l = wp(0, 1.45, 3);
    World.hides.push({ id, pos: wp(0, 1.1, 0.35), eye: p, out: o, look: l });
  };
  World.hides = [];
  World.pics = [];
  World.badFace = Tex.T(Tex.scream());
  const sconce = () => {
    box("brass", 0.09, 0.2, 0.02, 0, 1.95, 0.01);
    cyl("brass", 0.012, 0.012, 0.14, 0, 1.92, 0.08, { rx: PI / 2 });
    cyl("bulb", 0.085, 0.05, 0.16, 0, 2.02, 0.15, { open: true });
    sph("bulb", 0.045, 0, 2.02, 0.15);
    lamp(0, 1.98, 0.42, 0xffa257, 9, 8, "el");
  };
  const pic = (i, w = 0.62, h = 0.78, y = 1.72) => {
    const t = Tex.T(Tex.portrait(i));
    const pm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }),
      pw = wp(0, y, 0);
    World.pics.push({ m: pm, a: t, x: pw.x, z: pw.z });
    plane(w, h, pm, 0, y, 0.032);
    for (const s of [-1, 1]) {
      box("brass", w + 0.12, 0.06, 0.05, 0, y + s * (h / 2 + 0.02), 0.025, { t: 0x9a7a46 });
      box("brass", 0.06, h + 0.04, 0.05, s * (w / 2 + 0.03), y, 0.025, { t: 0x9a7a46 });
    }
  };
  const snowM = new THREE.MeshBasicMaterial({ map: Tex.T(Tex.snow()), color: 0x8fa4c4 });
  const win = () => {
    plane(1.1, 1.7, snowM, 0, 1.65, 0.02);
    for (const x of [-0.58, 0, 0.58])
      box("wood", x ? 0.09 : 0.04, 1.86, 0.1, x, 1.65, 0.04, { t: 0x8a7d68 });
    for (const y of [0.76, 1.95, 2.54])
      box("wood", 1.2, y == 1.95 ? 0.04 : 0.09, 0.1, 0, y, 0.04, { t: 0x8a7d68 });
    box("wood", 1.4, 0.05, 0.24, 0, 0.74, 0.1, { t: 0x8a7d68 });
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        cyl("cloth", 0.05, 0.065, 2.1, s * (0.66 + i * 0.075), 1.65, 0.12 + (i % 2) * 0.04, {
          t: 0x4b1d1c,
          s: 8,
        });
    cyl("brass", 0.018, 0.018, 2.2, 0, 2.72, 0.13, { rz: PI / 2 });
    lamp(0, 1.8, 0.75, 0x7fa6e8, 6, 7, "moon");
  };
  const shared = new THREE.MeshStandardMaterial({
      map: Tex.T(Tex.clock(...G.clk)),
      roughness: 0.4,
    }),
    clkMat = (h, m) =>
      h == 9 && m == 40
        ? new THREE.MeshStandardMaterial({ map: Tex.T(Tex.clock(h, m)), roughness: 0.4 })
        : shared;
  World.setClock = (h, m) => {
    shared.map.dispose();
    shared.map = Tex.T(Tex.clock(h, m));
    shared.needsUpdate = true;
  };
  const wclock = (h, m) => {
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), clkMat(h, m));
    c.applyMatrix4(mtx(0, 2.1, 0.05));
    deco.add(c);
    tor("wood", 0.21, 0.035, 0, 2.1, 0.04, { t: D });
  };
  const gclock = (h, m) => {
    box("wood", 0.5, 0.5, 0.34, 0, 0.25, 0, { t: DK });
    box("wood", 0.38, 1.05, 0.26, 0, 1, 0, { t: D });
    box("wood", 0.26, 0.8, 0.02, 0, 1, 0.135, { t: BL });
    cyl("brass", 0.01, 0.01, 0.55, 0.03, 1.05, 0.15, { rz: 0.05 });
    cyl("brass", 0.075, 0.075, 0.015, 0.045, 0.78, 0.155, { rx: PI / 2 });
    box("wood", 0.52, 0.56, 0.34, 0, 1.8, 0, { t: DK });
    box("wood", 0.6, 0.06, 0.4, 0, 2.1, 0, { t: D });
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.19, 28), clkMat(h, m));
    c.applyMatrix4(mtx(0, 1.8, 0.18));
    deco.add(c);
    tor("brass", 0.195, 0.015, 0, 1.8, 0.18);
    block(0.55, 0.4, 0, 0, 2);
  };
  const shelf = (n = 4) => {
    for (const x of [-0.72, 0.72]) box("wood", 0.04, 2.1, 0.32, x, 1.05, 0, { t: D });
    box("wood", 1.48, 2.1, 0.02, 0, 1.05, -0.15, { t: BL });
    for (let i = 0; i <= n; i++) {
      const y = 0.08 + (i * 2) / n;
      box("wood", 1.44, 0.035, 0.3, 0, y, 0, { t: D });
      if (i < n) {
        let x = -0.68;
        while (x < 0.6) {
          const w = 0.03 + Math.random() * 0.045,
            h = 0.24 + Math.random() * 0.16;
          if (Math.random() < 0.86)
            box("cloth", w, h, 0.2, x + w / 2, y + 0.02 + h / 2, 0, {
              t: [0x5c2a22, 0x2f3b30, 0x3a3550, 0x6b5430, 0x27221e][(Math.random() * 5) | 0],
              rz: Math.random() < 0.1 ? 0.12 : 0,
            });
          x += w + 0.004;
        }
      }
    }
    block(1.48, 0.34, 0, 0, 2);
  };
  const clk = G.clk;
  // Холл
  const put = at;
  put(26, 24.5, E, () => {
    box("wood", 5, 1, 0.5, 0, 0.5, 0.0, { t: D });
    box("wood", 5.2, 0.06, 0.7, 0, 1.05, 0.05, { t: 0x7d5136 });
    for (let i = -2; i <= 2; i++) {
      box("wood", 0.8, 0.7, 0.03, i * 0.96, 0.52, 0.26, { t: 0x7d5136 });
      box("brass", 0.8, 0.015, 0.012, i * 0.96, 0.9, 0.28);
    }
    box("brass", 5, 0.03, 0.02, 0, 0.06, 0.27);
    block(5, 0.62);
    lathe(
      "brass",
      [
        [0, 0.09],
        [0.03, 0.085],
        [0.07, 0.04],
        [0.08, 0],
      ],
      -0.5,
      1.09,
      0.1,
    );
    cyl("brass", 0.012, 0.012, 0.03, -0.5, 1.19, 0.1);
    box("leather" in M ? "leather" : "cloth", 0.42, 0.05, 0.3, 0.35, 1.105, 0, { t: 0x3a1512 });
    box("cloth", 0.38, 0.02, 0.27, 0.35, 1.14, 0, { t: 0xd8cba8 });
    cyl("brass", 0.06, 0.07, 0.02, 1.5, 1.09, 0);
    cyl("cloth", 0.02, 0.022, 0.16, 1.5, 1.18, 0, { t: 0xe8dcbc });
    sph("bulb", 0.014, 1.5, 1.29, 0);
    lamp(1.5, 1.45, 0.1, 0xff8f3d, 5, 7, "candle");
  });
  World.bell = new V3(25.9, 1.2, 24);
  World.book = new V3(26, 1.2, 24.85);
  put(29.97, 24.5, E, () => {
    box("wood", 3.2, 1.5, 0.06, 0, 1.75, 0.03, { t: DK });
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 8; c++) {
        box("wood", 0.34, 0.4, 0.08, -1.4 + c * 0.4, 1.25 + r * 0.47, 0.07, { t: D });
        box("wood", 0.28, 0.34, 0.02, -1.4 + c * 0.4, 1.25 + r * 0.47, 0.105, { t: BL });
        if ((r * 8 + c) % 3) {
          cyl("brass", 0.006, 0.006, 0.09, -1.4 + c * 0.4, 1.22 + r * 0.47, 0.13);
          tor("brass", 0.018, 0.005, -1.4 + c * 0.4, 1.29 + r * 0.47, 0.13);
        }
      }
  });
  put(29.6, 28.5, E, () => {
    desk();
    tableLamp(0.79);
  });
  put(14.36, 20.5, WW, () => {
    box("paint", 1, 1.95, 0.62, 0, 0.98, 0, { t: 0x6e1a1a });
    box("paint", 1.04, 0.1, 0.66, 0, 0.05, 0, { t: 0x1a1615 });
    box("metal", 0.06, 0.3, 0.02, 0.38, 1.1, 0.32);
    box("paint", 0.6, 0.14, 0.03, -0.1, 0.3, 0.31, { t: 0x0e0c0b });
    block(1.04, 0.66, 0, 0, 2);
    const t = Tex.T(
      Tex.cv(256, 384, (g) => {
        const q = g.createLinearGradient(0, 0, 0, 384);
        q.addColorStop(0, "#ffdf9e");
        q.addColorStop(1, "#d98b3d");
        g.fillStyle = q;
        g.fillRect(0, 0, 256, 384);
        g.fillStyle = "#5c1512";
        g.textAlign = "center";
        g.font = "bold 50px Georgia,serif";
        g.fillText("АВТОМАТ", 128, 62);
        g.font = "24px Georgia,serif";
        g.fillText("работает всегда", 128, 94);
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 3; c++) {
            g.fillStyle = "#3a1a10";
            g.fillRect(22 + c * 74, 122 + r * 84, 64, 70);
            g.fillStyle = ["#e9c46a", "#c8d5c0", "#d46a4c", "#8fb0c9"][(r * 3 + c) % 4];
            g.beginPath();
            g.arc(54 + c * 74, 154 + r * 84, 17, 0, 7);
            g.fill();
            g.fillStyle = "#ffe9b8";
            g.fillRect(34 + c * 74, 180 + r * 84, 40, 6);
          }
      }),
    );
    const m = new THREE.MeshBasicMaterial({ map: t, color: 0xbbaa99 });
    plane(0.66, 1, m, -0.1, 1.3, 0.316);
    World.autoM = m;
    lamp(-0.1, 1.35, 0.8, 0xffa552, 8, 7, "auto");
  });
  World.auto = new V3(14.75, 1.2, 20.5);
  for (const [x, z, r] of [
    [17, 24.6, 0],
    [17, 28.4, S],
  ])
    put(x, z, r, () => {
      box("cloth", 1.9, 0.36, 0.8, 0, 0.28, 0, { t: 0x5a211d });
      box("cloth", 1.9, 0.62, 0.2, 0, 0.68, -0.34, { t: 0x5a211d });
      for (const s of [-0.92, 0.92]) box("cloth", 0.2, 0.5, 0.84, s, 0.42, 0, { t: 0x4c1a17 });
      for (const s of [-0.45, 0.45]) box("cloth", 0.84, 0.12, 0.6, s, 0.5, 0.06, { t: 0x6b2a24 });
      block(2, 0.86);
    });
  put(17, 26.5, 0, () => {
    box("wood", 1.1, 0.04, 0.6, 0, 0.42, 0, { t: D });
    for (const a of [-0.48, 0.48])
      for (const b of [-0.24, 0.24]) cyl("wood", 0.025, 0.02, 0.4, a, 0.2, b, { t: DK, s: 8 });
    box("cloth", 0.3, 0.012, 0.4, 0.1, 0.447, 0, { t: 0xc9bfa4, ry: 0.4 });
    block(1.1, 0.6);
  });
  put(14.25, 29, WW, () => gclock(...clk));
  for (const [x, z] of [
    [19, 20.5],
    [24.4, 20.5],
    [19, 29],
    [24.4, 29],
  ])
    put(x, z, 0, () => {
      box("wood", 0.5, 0.3, 0.5, 0, 0.15, 0, { t: DK });
      cyl("wood", 0.17, 0.19, 2.4, 0, 1.5, 0, { s: 18, t: 0x6b4a33 });
      cyl("brass", 0.21, 0.21, 0.05, 0, 0.34, 0);
      cyl("brass", 0.2, 0.2, 0.06, 0, 2.65, 0);
      box("wood", 0.52, 0.3, 0.52, 0, 2.85, 0, { t: DK });
      block(0.5, 0.5, 0, 0, 3);
    });
  put(22, 30.98, S, () => {
    box("wood", 2.5, 2.6, 0.1, 0, 1.3, 0.02, { t: BL });
    for (const s of [-0.53, 0.53]) {
      box("wood", 1, 2.3, 0.08, s, 1.18, 0.08, { t: D });
      box("wood", 0.74, 0.8, 0.03, s, 0.6, 0.13, { t: 0x7d5136 });
    }
    for (const s of [-1.12, 1.12]) box("wood", 0.16, 2.6, 0.16, s, 1.3, 0.08, { t: DK });
    box("wood", 2.5, 0.18, 0.16, 0, 2.52, 0.08, { t: DK });
    for (const s of [-0.53, 0.53]) plane(0.66, 0.95, snowM, s, 1.68, 0.125);
    for (const s of [-0.09, 0.09]) cyl("brass", 0.02, 0.02, 0.4, s, 1.1, 0.17);
    lamp(0, 1.8, 0.8, 0x7fa6e8, 7, 8, "moon");
  });
  World.front = new V3(22, 1.5, 30.9);
  for (const x of [16.5, 27.5]) put(x, 30.99, S, win);
  const chand = (y, r) => {
    cyl("brass", 0.012, 0.012, H - y, 0, (H + y) / 2, 0);
    sph("brass", 0.1, 0, y, 0);
    tor("brass", r, 0.018, 0, y - 0.06, 0, { rx: PI / 2 });
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      cyl("brass", 0.01, 0.01, r, (Math.cos(a) * r) / 2, y - 0.04, (Math.sin(a) * r) / 2, {
        rz: PI / 2,
        ry: -a,
        s: 6,
      });
      cyl("brass", 0.04, 0.02, 0.04, Math.cos(a) * r, y, Math.sin(a) * r);
      sph("bulb", 0.038, Math.cos(a) * r, y + 0.07, Math.sin(a) * r, { sy: 1.5 });
    }
  };
  put(21.5, 24.8, 0, () => {
    chand(2.5, 0.75);
    lamp(0, 1.95, 0, 0xffa75e, 26, 12, "el");
  });
  put(21.5, 25, 0, () => {
    const r = Tex.cv(512, 768, (g, w, h) => {
      g.fillStyle = "#4a1518";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#9a7838";
      g.lineWidth = 12;
      g.strokeRect(26, 26, w - 52, h - 52);
      g.lineWidth = 4;
      g.strokeRect(50, 50, w - 100, h - 100);
      g.drawImage(Tex.carpet("#4a1518", "#7a4a22", "#9a7838"), 70, 70, w - 140, h - 140);
      Tex.blobs(g, w, h, 40, "6,3,2", 30, 130, 0.5);
      Tex.grain(g, w, h, 40);
    });
    plane(
      3.6,
      5.4,
      new THREE.MeshStandardMaterial({ map: Tex.T(r), roughness: 1 }),
      0,
      0.012,
      0,
      0,
      -PI / 2,
    );
  });
  const phone = () => {
    box("paint", 0.24, 0.07, 0.2, 0, 0.035, 0, { t: 0x0f0d0d });
    box("paint", 0.16, 0.06, 0.12, 0, 0.09, -0.02, { t: 0x141111 });
    cyl("brass", 0.055, 0.055, 0.012, 0, 0.1, 0.055, { rx: PI / 2 - 0.6, s: 18 });
    cyl("paint", 0.018, 0.018, 0.2, 0, 0.16, -0.03, { rz: PI / 2, t: 0x0f0d0d });
    for (const a of [-0.11, 0.11])
      cyl("paint", 0.035, 0.03, 0.04, a, 0.145, -0.03, { t: 0x0f0d0d });
  };
  put(25.98, 26.6, WW, phone, 1.09);
  World.phone = new V3(25.98, 1.2, 26.6);
  put(41.65, 6.6, E, () => {
    night();
  });
  put(41.65, 6.6, E, phone, 0.62);
  World.phone13 = new V3(41.65, 0.75, 6.6);
  const rack = () => {
    for (let i = 0; i < 4; i++)
      cyl(
        "wood",
        0.02,
        0.028,
        0.34,
        Math.cos((i * PI) / 2) * 0.14,
        0.07,
        Math.sin((i * PI) / 2) * 0.14,
        { rz: Math.cos((i * PI) / 2) * 1.1, rx: -Math.sin((i * PI) / 2) * 1.1, t: DK, s: 8 },
      );
    cyl("wood", 0.022, 0.026, 2.1, 0, 1.05, 0, { t: DK });
    lathe(
      "cloth",
      [
        [0.3, 0.35],
        [0.27, 0.9],
        [0.2, 1.3],
        [0.23, 1.65],
        [0.19, 1.85],
        [0.08, 1.95],
      ],
      0,
      0,
      0,
      { t: 0x141316, s: 22 },
    );
    for (const s of [-1, 1])
      cyl("cloth", 0.055, 0.045, 0.8, s * 0.25, 1.42, 0, { t: 0x141316, rz: s * 0.07 });
    sph("cloth", 0.1, 0, 2.1, 0, { t: 0x0c0b0c, sy: 1.1 });
    cyl("cloth", 0.2, 0.205, 0.014, 0, 2.2, 0, { t: 0x17151a, s: 24 });
    cyl("cloth", 0.11, 0.13, 0.16, 0, 2.28, 0, { t: 0x17151a, s: 20 });
    block(0.45, 0.45);
  };
  World.racks = [
    [36.35, 19.2],
    [4.6, 28.2],
  ];
  for (const [x, z] of World.racks) put(x, z, 2.4, rack);
  const iron = () => {
    box("paint", 1.1, 2.2, 0.08, 0, 1.1, 0.03, { t: 0x3a3f3a });
    for (const y of [0.4, 1.1, 1.8]) box("metal", 1.04, 0.07, 0.03, 0, y, 0.085);
    cyl("metal", 0.14, 0.14, 0.03, 0.3, 1.15, 0.12, { rx: PI / 2, s: 18 });
    tor("metal", 0.14, 0.015, 0.3, 1.15, 0.14);
    box("paint", 1.3, 0.12, 0.14, 0, 2.26, 0.05, { t: 0x1d1f1d });
    for (const x of [-0.6, 0.6]) box("paint", 0.1, 2.3, 0.14, x, 1.12, 0.05, { t: 0x1d1f1d });
  };
  put(38.01, 28.4, WW, iron);
  World.hatch = new V3(38.05, 1.5, 28.4);
  put(4.01, 39.5, WW, iron);
  World.upst = new V3(4.05, 1.5, 39.5);
  const em = (x, z, ry) =>
    put(x, z, ry, () => {
      box("metal", 0.12, 0.2, 0.08, 0, 2.3, 0.04);
      sph("red", 0.07, 0, 2.28, 0.1);
      lamp(0, 2.2, 0.35, 0xff2a14, 5.5, 8, "em");
    });
  for (const [x, z, y] of [
    [5.5, 37.01, 0],
    [12, 39.01, 0],
    [21, 40.99, PI],
    [29, 39.01, 0],
    [35.5, 40.99, PI],
    [14, 47.99, PI],
    [25.5, 42.01, 0],
    [16, 35.01, 0],
    [31.99, 44.5, -PI / 2],
    [41.5, 36.01, 0],
    [41.5, 46.99, PI],
  ])
    em(x, z, y);
  for (let i = 0; i < 3; i++)
    put(22, 39.2 + i * 0.16, 0, () =>
      cyl(
        "metal",
        0.05 + (i % 2) * 0.03,
        0.05 + (i % 2) * 0.03,
        28.9,
        0,
        2.82 - (i % 2) * 0.12,
        0,
        { rz: PI / 2, s: 10 },
      ),
    );
  const valve = (c) => {
    cyl("metal", 0.05, 0.05, 1.9, 0, 1.9, 0.1);
    cyl("metal", 0.05, 0.05, 1, 0, 0.5, 0.1);
    cyl("metal", 0.09, 0.09, 0.16, 0, 1.15, 0.1);
    cyl("metal", 0.02, 0.02, 0.16, 0, 1.15, 0.22, { rx: PI / 2 });
    tor("paint", 0.17, 0.022, 0, 1.15, 0.3, { t: c });
    for (let i = 0; i < 3; i++)
      box("paint", 0.33, 0.025, 0.02, 0, 1.15, 0.3, { rz: (i * PI) / 3, t: c });
  };
  World.valves = [];
  for (const [x, z, ry, c] of [
    [10.01, 44.5, WW, 0x2f6fd0],
    [24.2, 47.99, PI, 0xc8261a],
    [22.99, 36.2, E, 0x3f9a3a],
  ])
    put(x, z, ry, () => {
      valve(c);
      World.valves.push(wp(0, 1.15, 0.35));
    });
  for (const x of [12.2, 14.4, 16.6])
    put(x, 47.7, PI, () => {
      box("wood", 1.9, 2, 0.04, 0, 1, -0.18, { t: BL });
      for (let a = 0; a < 5; a++)
        for (let b = 0; b < 5; b++) {
          box("wood", 0.36, 0.02, 0.36, -0.75 + a * 0.375, 0.2 + b * 0.4, 0, { t: DK });
          if ((a * 3 + b * 5) % 4)
            cyl("paint", 0.04, 0.04, 0.3, -0.75 + a * 0.375, 0.26 + b * 0.4, 0.04, {
              rx: PI / 2,
              t: 0x122016,
              s: 10,
            });
        }
      block(1.9, 0.42, 0, 0, 2);
    });
  for (const [x, z] of [
    [16.6, 43],
    [17.5, 43.2],
    [11, 42.8],
  ])
    put(x, z, 0, () => {
      lathe(
        "wood",
        [
          [0.28, 0],
          [0.36, 0.45],
          [0.28, 0.9],
          [0, 0.9],
        ],
        0,
        0,
        0,
        { t: 0x6b4a33, s: 18 },
      );
      for (const y of [0.15, 0.72]) tor("metal", 0.335, 0.012, 0, y, 0, { rx: PI / 2 });
      block(0.7, 0.7);
    });
  put(22.6, 46.4, PI, () => {
    cyl("paint", 0.85, 0.85, 2.3, 0, 1.15, 0, { s: 24, t: 0x2c2622 });
    cyl("metal", 0.2, 0.2, 0.9, 0, 2.6, 0);
    box("paint", 0.7, 0.55, 0.1, 0, 0.7, 0.82, { t: 0x15110f });
    box("red", 0.5, 0.04, 0.02, 0, 0.55, 0.88);
    for (const y of [0.5, 1.2, 1.9]) tor("metal", 0.86, 0.025, 0, y, 0, { rx: PI / 2 });
    block(1.6, 1.6, 0, 0, 2);
    lamp(0, 0.7, 1.3, 0xff5a1c, 4, 5, "em");
  });
  for (const [x, z] of [
    [15.6, 36],
    [17, 36.4],
    [19.6, 35.9],
    [21, 36.6],
  ])
    put(x, z, 0, () => {
      cyl("metal", 0.01, 0.01, 1.1, 0, 2.5, 0, { rz: PI / 2, s: 5 });
      box("cloth", 0.5, 1.25, 0.12, 0, 1.75, 0, { t: 0x1b1a1f });
      box("cloth", 0.34, 0.75, 0.13, 0, 1.5, 0.005, { t: 0xa59f8f });
      for (const a of [-0.3, 0.3])
        cyl("cloth", 0.06, 0.05, 0.75, a, 1.95, 0, { t: 0x1b1a1f, rz: a * 0.5 });
    });
  const bags = (n) => {
    for (const x of [-1.1, 1.1])
      for (const z of [-0.28, 0.28]) box("metal", 0.05, 2.3, 0.05, x, 1.15, z);
    for (let i = 0; i < 4; i++) {
      box("wood", 2.2, 0.04, 0.6, 0, 0.18 + i * 0.62, 0, { t: DK });
      let x = -1;
      while (x < 0.75) {
        const w = 0.4 + ((((x * 97 + i * 31 + n * 17) % 10) + 10) % 10) * 0.035,
          h = 0.3 + ((((i * 7 + n * 3 + x * 50) % 10) + 10) % 10) * 0.018;
        box("cloth", w, h, 0.42, x + w / 2, 0.2 + i * 0.62 + h / 2, 0, {
          t: [0x4a2c1b, 0x33241a, 0x5a3a22, 0x3a1a16, 0x2a3230][
            ((((x * 10 + i + n) % 5) + 5) % 5) | 0
          ],
        });
        box("brass", 0.07, 0.025, 0.01, x + w / 2, 0.2 + i * 0.62 + h * 0.8, 0.215);
        x += w + 0.06;
      }
    }
    block(2.2, 0.62, 0, 0, 2);
  };
  let bn = 0;
  for (const z of [38.4, 40.9, 43.4]) for (const x of [40.2, 43.3]) put(x, z, 0, () => bags(bn++));
  put(41.7, 46.4, PI, () => {
    desk();
    cyl("brass", 0.06, 0.07, 0.02, 0.5, 0.8, 0);
    cyl("cloth", 0.02, 0.022, 0.16, 0.5, 0.88, 0, { t: 0xe8dcbc });
    sph("bulb", 0.014, 0.5, 1, 0);
    lamp(0.5, 1.15, 0.1, 0xff8f3d, 4, 5, "candle");
  });
  World.bag = new V3(41.7, 0.85, 46.35);
  put(17.9, 46.6, E, () => wardrobe("hb1"));
  put(27, 42.36, 0, () => wardrobe("hb2"));
  put(14.36, 36.4, WW, () => wardrobe("hb3"));
  put(44.6, 37, E, () => wardrobe("hb4"));
  put(31.64, 46.5, E, () => wardrobe("hb5"));
  put(6.2, 37.4, 0, () => {
    box("wood", 1, 0.05, 0.5, 0, 0.8, 0, { t: D });
    for (const a of [-0.45, 0.45]) cyl("wood", 0.03, 0.03, 0.8, a, 0.4, 0, { t: DK, s: 8 });
    block(1, 0.5);
  });
  const scr = (txt, x, y, z, ry, w, h) => {
    const m = new THREE.MeshPhongMaterial({
      map: Tex.T(Tex.smear(txt)),
      transparent: true,
      specular: 0,
      opacity: 0,
      depthWrite: false,
    });
    put(x, z, ry, () => plane(w, h, m, 0, y, 0.03));
    World.scr.push(m);
  };
  World.scr = [];
  scr("ОГЛЯНИСЬ", 44.96, 1.5, 9.8, E, 1.5, 0.75);
  scr("ОН ПОМНИТ\nТВОЁ ИМЯ", 26, 1.5, 1.03, 0, 2.4, 1.2);
  scr("Я НЕ\nЗВОНИЛА", 24, 1.6, 39.03, 0, 2.4, 1.2);
  scr("НЕ ВЕРЬ\nГОЛОСУ", 34, 1.6, 40.97, PI, 2.4, 1.2);
  // Номер 11
  put(6.15, 7, WW, () => bed(0x6b2c27));
  put(5.3, 5.5, WW, () => {
    night();
    tableLamp(0.62);
  });
  put(10.66, 11, E, () => wardrobe("h11"));
  put(8.8, 4.4, N, desk);
  put(8.8, 5.1, S, () => chair());
  put(5.02, 10.5, WW, () => pic(0));
  // Номер 12
  put(16.85, 7.5, E, () => bed(0x39463d));
  put(17.7, 6, E, () => {
    night();
    tableLamp(0.62);
  });
  put(12.34, 11, WW, () => wardrobe("h12"));
  put(13.2, 4.02, N, () => wclock(...clk));
  put(13, 7, WW, () => chair(1));
  put(12.4, 8.6, WW, desk);
  put(17.98, 11, E, () => pic(2));
  // Ресторан
  for (const [x, z] of [
    [21.3, 6.6],
    [21.3, 10.8],
    [25.4, 7],
    [27.4, 11],
  ])
    put(x, z, 0, () => {
      rtable();
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + x;
        if (i == 1 && z > 10) put(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0, () => chair(1));
        else
          put(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0, () => {
            const s = cur;
            cur = cur.clone().multiply(new THREE.Matrix4().makeRotationY(-a - PI / 2));
            const k = cols.length;
            chair();
            cols.length = k;
            cur = s;
            block(0.4, 0.4);
          });
      }
    });
  put(29, 5.6, 0, () => {
    box("wood", 1.5, 0.62, 0.5, 0, 0.95, -0.2, { t: BL });
    box("wood", 1.56, 0.06, 0.58, 0, 1.29, -0.18, { t: 0x2a1b14 });
    box("wood", 1.5, 0.14, 0.36, 0, 0.68, 0.2, { t: BL });
    box("cloth", 1.36, 0.03, 0.17, 0, 0.765, 0.26, { t: 0xe9e2cd });
    for (let i = 0; i < 24; i++)
      if (![2, 6].includes(i % 7))
        box("paint", 0.026, 0.02, 0.1, -0.63 + i * 0.0555, 0.785, 0.22, { t: 0x0c0a09 });
    for (const s of [-0.7, 0.7]) box("wood", 0.08, 0.62, 0.1, s, 0.31, 0.3, { t: BL });
    box("wood", 1.5, 0.62, 0.3, 0, 0.32, -0.28, { t: BL });
    box("cloth", 0.4, 0.28, 0.01, 0, 1.12, 0.06, { t: 0xd8cba8, rx: -0.2 });
    block(1.56, 0.95);
    put(0, 0.95, 0, () => {
      box("cloth", 0.75, 0.08, 0.35, 0, 0.5, 0, { t: 0x5c2320 });
      for (const a of [-0.32, 0.32])
        for (const b of [-0.13, 0.13]) cyl("wood", 0.025, 0.02, 0.46, a, 0.23, b, { t: DK, s: 8 });
      block(0.75, 0.35);
    });
  });
  World.piano = new V3(29, 0.9, 6);
  put(19.25, 9, WW, () => gclock(...clk));
  put(30.66, 12.2, E, () => wardrobe("hba"));
  put(25, 9, 0, () => {
    chand(2.45, 0.9);
    lamp(0, 1.95, 0, 0xffa75e, 26, 12, "el");
  });
  for (const [x, i] of [
    [26.6, 5],
    [29.8, 3],
  ])
    put(x, 4.02, N, () => pic(i, 0.8, 1));
  put(19.02, 6, WW, () => pic(7, 0.8, 1));
  // Номер 14
  put(35.85, 7.5, E, () => bed(0x55506a));
  put(36.7, 9.1, E, () => {
    night();
    tableLamp(0.62);
  });
  put(32.34, 10.5, WW, () => wardrobe("h14"));
  put(32.4, 7, WW, desk);
  put(33.05, 7, E, () => chair());
  put(36.98, 11.5, E, () => pic(4));
  // Номер 13
  put(40, 5.1, 0, () => bed(0x26201d));
  put(38.35, 11.8, WW, () => {
    for (let i = 0; i < 4; i++)
      box("cloth", 0.7 - i * 0.08, 0.22, 0.42 - i * 0.03, (i % 2) * 0.06, 0.12 + i * 0.225, 0, {
        t: [0x4a2c1b, 0x33241a, 0x5a3a22, 0x3a1a16][i],
        ry: i * 0.09,
      });
    block(0.75, 0.5);
  });
  put(41.62, 10.5, E, () => chair());
  put(41.2, 8.6, E, () => {
    box("cloth", 0.7, 0.24, 0.46, 0, 0.5, 0, { t: 0x5a3a22 });
    box("wood", 0.8, 0.36, 0.5, 0, 0.18, 0, { t: DK });
    box("brass", 0.1, 0.03, 0.01, 0, 0.55, 0.235);
    block(0.8, 0.5);
  });
  World.suit = new V3(41.1, 0.7, 8.6);
  // Кухня
  for (let i = 0; i < 4; i++)
    put(4.4, 20 + i * 1.5, WW, () => {
      box("paint", 1.48, 0.84, 0.62, 0, 0.44, 0, { t: i == 2 ? 0x35322e : 0x7a8070 });
      box("metal", 1.5, 0.05, 0.7, 0, 0.89, 0);
      if (i == 2) {
        for (const x of [-0.35, 0.35])
          for (const z of [-0.14, 0.16])
            cyl("paint", 0.13, 0.13, 0.02, x, 0.925, z, { t: 0x0e0d0c });
        box("paint", 1, 0.4, 0.02, 0, 0.45, 0.32, { t: 0x14110f });
        cyl("metal", 0.17, 0.15, 0.22, -0.35, 1.04, -0.1, { s: 18 });
      } else {
        for (const x of [-0.37, 0.37]) {
          box("paint", 0.68, 0.66, 0.02, x, 0.44, 0.315, { t: 0x8b9180 });
          box("metal", 0.16, 0.02, 0.02, x, 0.7, 0.335);
        }
        if (i % 2) cyl("paint", 0.12, 0.07, 0.06, 0.2, 0.94, 0, { t: 0xcfc8b6 });
      }
      block(1.5, 0.7);
    });
  put(8.4, 23, 0, () => {
    box("metal", 2.6, 0.05, 1.1, 0, 0.88, 0);
    for (const a of [-1.2, 1.2])
      for (const b of [-0.46, 0.46]) cyl("metal", 0.03, 0.03, 0.86, a, 0.43, b, { s: 8 });
    box("metal", 2.4, 0.03, 0.95, 0, 0.25, 0);
    World.hides.push({
      id: "tkit",
      kind: "table",
      pos: wp(0, 0.6, 0),
      cand: [1, -1].map((k) => ({
        eye: wp(0, 0.52, k * 0.28),
        out: wp(0, 0, k * 1.02),
        look: wp(0, 0.5, k * 3),
      })),
    });
    box("wood", 0.5, 0.03, 0.34, -0.6, 0.92, 0.1, { t: 0x9a7048 });
    box("metal", 0.3, 0.004, 0.05, -0.55, 0.94, 0.1, { ry: 0.5 });
    block(2.6, 1.1);
    cyl("metal", 0.015, 0.015, 2.4, 0, 2.1, 0, { rz: PI / 2 });
    for (let i = 0; i < 6; i++) {
      cyl("metal", 0.005, 0.005, 0.2, -1 + i * 0.4, 2, 0, { s: 5 });
      cyl("metal", 0.1 + (i % 3) * 0.03, 0.09, 0.09, -1 + i * 0.4, 1.86, 0, { s: 18 });
      box("metal", 0.02, 0.2, 0.01, -1 + i * 0.4, 1.95, 0.02);
    }
  });
  put(12.4, 20.2, E, () => {
    box("paint", 0.85, 1.85, 0.7, 0, 0.95, 0, { t: 0xaaa896 });
    box("paint", 0.8, 1.2, 0.03, 0, 1.22, 0.36, { t: 0xb9b7a4 });
    box("metal", 0.03, 0.35, 0.04, -0.32, 1.2, 0.4);
    block(0.85, 0.75, 0, 0, 2);
  });
  put(12.66, 27, E, () => wardrobe("hki"));
  put(4.02, 26.8, WW, win);
  put(10, 28.98, S, () => wclock(...clk));
  put(7, 28.98, S, win);
  put(8.4, 23, 0, () => {
    cyl("brass", 0.01, 0.01, 0.5, 0, 2.75, 0);
    cyl("paint", 0.06, 0.24, 0.16, 0, 2.45, 0, { t: 0x3a4a42 });
    sph("bulb", 0.06, 0, 2.36, 0);
    lamp(0, 2.25, 0.2, 0xffc07a, 7, 7, "el");
  });
  // Кабинет
  put(34, 22.6, 0, desk);
  put(34, 21.9, 0, () => chair());
  put(34.5, 22.6, 0, () => tableLamp(0.79));
  put(31.2, 20.2, WW, () => shelf());
  put(31.2, 21.8, WW, () => shelf());
  put(31.34, 24.6, WW, () => wardrobe("hof"));
  put(36.98, 23.2, E, () => wclock(9, 40));
  put(35.6, 26.98, S, win);
  put(36.6, 25.4, E, () => {
    box("paint", 0.8, 1.1, 0.7, 0, 0.56, 0, { t: 0x2a3330 });
    box("paint", 0.68, 0.94, 0.05, 0, 0.57, 0.36, { t: 0x35413d });
    cyl("brass", 0.09, 0.09, 0.05, 0.05, 0.65, 0.41, { rx: PI / 2, s: 20 });
    cyl("metal", 0.02, 0.02, 0.2, -0.2, 0.65, 0.42, { rz: PI / 2 });
    block(0.8, 0.75);
  });
  World.safe = new V3(36.1, 0.75, 25.4);
  put(33, 26.98, S, () => pic(6, 0.8, 1));
  // Прачечная
  for (let i = 0; i < 3; i++)
    put(44.6, 18.8 + i * 1.05, E, () => {
      box("paint", 0.95, 1.05, 0.7, 0, 0.53, 0, { t: 0x9aa097 });
      tor("metal", 0.25, 0.035, 0, 0.55, 0.36);
      cyl("paint", 0.23, 0.23, 0.02, 0, 0.55, 0.35, { rx: PI / 2, t: 0x07090a });
      for (const x of [-0.3, -0.18]) cyl("metal", 0.03, 0.03, 0.03, x, 0.95, 0.36, { rx: PI / 2 });
      block(0.95, 0.75);
    });
  for (const [x, z] of [
    [39.6, 20],
    [42, 21.8],
  ])
    put(x, z, 0, () => {
      cyl("metal", 0.01, 0.01, 2.2, 0, 2.3, 0, { rz: PI / 2, s: 5 });
      const g = new THREE.PlaneGeometry(1.5, 1.7, 14, 10),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.05 * (1 - p.getY(i)));
      g.computeVertexNormals();
      push("cloth", g, mtx(0, 1.42, 0), 0xb9b3a2);
      const b = g.clone();
      b.rotateY(PI);
      push("cloth", b, mtx(0, 1.42, -0.01), 0xa9a392);
    });
  put(38.5, 19, WW, () => {
    box("wood", 0.9, 0.05, 0.6, 0, 0.8, 0, { t: D });
    for (const a of [-0.4, 0.4])
      for (const b of [-0.25, 0.25]) cyl("wood", 0.03, 0.03, 0.78, a, 0.39, b, { t: DK, s: 8 });
    box("cloth", 0.4, 0.14, 0.3, -0.15, 0.9, 0, { t: 0xbdb6a4 });
    block(0.9, 0.6);
  });
  put(44, 23.66, S, () => wardrobe("hla"));
  put(42, 21, 0, () => {
    cyl("paint", 0.06, 0.24, 0.16, 0, 2.75, 0, { t: 0x3a4a42 });
    sph("bulb", 0.06, 0, 2.66, 0);
    lamp(0, 2.5, 0, 0xffc07a, 6, 6.5, "el");
  });
  // Щитовая
  put(40.5, 28.9, S, () => {
    cyl("paint", 0.5, 0.5, 1.8, 0, 0.75, 0, { rz: PI / 2, s: 22, t: 0x4a5a4c });
    for (const x of [-0.8, -0.3, 0.3, 0.8]) tor("metal", 0.5, 0.03, x, 0.75, 0, { ry: PI / 2 });
    box("metal", 2, 0.2, 0.7, 0, 0.1, 0);
    cyl("metal", 0.06, 0.06, 1.8, 0.6, 1.9, 0);
    box("paint", 0.5, 0.4, 0.05, 0, 1, 0.5, { t: 0x222820 });
    block(2.1, 1.05);
  });
  for (let i = 0; i < 4; i++)
    put(41.5, 25.3 + i * 0.18, 0, () =>
      cyl("metal", 0.05 + (i % 2) * 0.02, 0.05 + (i % 2) * 0.02, 6.9, 0, 2.8 - (i % 2) * 0.12, 0, {
        rz: PI / 2,
        s: 10,
      }),
    );
  put(44.97, 27.5, E, () => {
    box("paint", 1.3, 1.1, 0.14, 0, 1.5, 0.07, { t: 0x3b4440 });
    box("paint", 1.18, 0.98, 0.02, 0, 1.5, 0.15, { t: 0x525d56 });
    for (let i = 0; i < 6; i++)
      box("paint", 0.1, 0.2, 0.06, -0.45 + i * 0.18, 1.45, 0.18, { t: 0x161412 });
    for (let i = 0; i < 3; i++)
      cyl("paint", 0.035, 0.035, 0.14, -0.2 + i * 0.2, 1.8, 0.18, { t: 0x8a7a52 });
    for (const x of [-0.4, 0, 0.4]) cyl("metal", 0.03, 0.03, 0.95, x, 2.5, 0.07, { s: 8 });
  });
  World.panel = new V3(44.7, 1.5, 27.5);
  put(42.8, 27.6, 0, () => {
    cyl("paint", 0.06, 0.24, 0.16, 0, 2.5, 0, { t: 0x3a4a42 });
    sph("bulb", 0.06, 0, 2.41, 0);
    lamp(0, 2.3, 0, 0xffc07a, 5, 6, "el");
  });
  put(38.4, 25.6, WW, () => {
    for (let i = 0; i < 3; i++)
      box("wood", 0.5, 0.4, 0.5, (i % 2) * 0.1 - 0.05, 0.2 + i * 0.4, 0, {
        t: 0x8a6a48,
        ry: i * 0.2,
      });
    block(0.6, 0.55);
  });
  // коридоры
  for (const x of [5.5, 11.5, 18, 28, 37]) put(x, 15.01, N, sconce);
  for (const x of [6, 16, 26.5, 36]) put(x, 16.99, S, sconce);
  for (const x of [9, 18.5, 27, 39]) put(x, 2.99, S, sconce);
  put(2.01, 6.5, WW, sconce);
  put(2.01, 11.5, WW, sconce);
  put(44.99, 6, E, sconce);
  put(44.99, 11, E, sconce);
  for (const x of [5, 12.5, 20, 30.5, 41]) put(x, 1.01, N, win);
  put(2.01, 9, WW, win);
  put(44.99, 8.5, E, win);
  for (const [x, i] of [
    [6.8, 1],
    [12.8, 3],
    [20, 4],
    [29.5, 5],
    [31.3, 6],
    [38, 0],
  ])
    put(x, 15.01, N, () => pic(i));
  for (const [x, i] of [
    [11, 2],
    [18.5, 7],
    [30, 1],
    [37.5, 8],
  ])
    put(x, 16.99, S, () => pic(i));
  for (const [x, z] of [
    [2.35, 15.4],
    [44.6, 16.6],
    [16.8, 2.65],
    [44.6, 1.4],
  ])
    put(x, z, 0, () => {
      lathe(
        "paint",
        [
          [0.1, 0],
          [0.17, 0.1],
          [0.2, 0.3],
          [0.13, 0.46],
          [0.16, 0.5],
        ],
        0,
        0,
        0,
        { t: 0x4a5c58 },
      );
      for (let i = 0; i < 7; i++)
        cyl("wood", 0.004, 0.012, 0.8, Math.cos(i) * 0.09, 0.85, Math.sin(i) * 0.09, {
          rx: Math.sin(i) * 0.25,
          rz: -Math.cos(i) * 0.25,
          t: DK,
          s: 5,
        });
      block(0.36, 0.36);
    });
  put(27.6, 2.6, S, () => {
    box("wood", 1.1, 0.05, 0.36, 0, 0.8, 0, { t: D });
    for (const a of [-0.5, 0.5]) cyl("wood", 0.03, 0.02, 0.8, a, 0.4, 0, { t: DK, s: 8 });
    block(1.1, 0.4);
  });
  // двери
  const doors = [];
  World.doors = doors;
  for (const [id, x, z, ax, name, lock] of DOORS) {
    const g = new THREE.Group(),
      B0 = {};
    const keep = {};
    for (const k in B) {
      keep[k] = B[k];
      delete B[k];
    }
    const s = cur;
    cur = new THREE.Matrix4();
    box("wood", 0.94, 2.12, 0.05, 0.47, 1.08, 0, { t: 0x5d3a27 });
    for (const f of [-1, 1]) {
      box("wood", 0.66, 0.8, 0.015, 0.47, 0.55, f * 0.03, { t: 0x744a32 });
      box("wood", 0.66, 0.8, 0.015, 0.47, 1.55, f * 0.03, { t: 0x744a32 });
      sph("brass", 0.032, 0.86, 1.04, f * 0.07);
      box("brass", 0.05, 0.18, 0.01, 0.86, 1.02, f * 0.032);
      if (/^\d+$/.test(name))
        box("brass", 0.17, 0.1, 0.008, 0.47, 1.78, f * 0.042, { t: 0xbb9955 });
    }
    for (const k in B) {
      B0[k] = B[k];
      delete B[k];
    }
    cur = s;
    Object.assign(B, keep);
    flushTo(g, B0);
    if (/^\d+$/.test(name))
      for (const f of [-1, 1]) {
        const p = new THREE.Mesh(
          new THREE.PlaneGeometry(0.15, 0.085),
          new THREE.MeshStandardMaterial({
            map: Tex.T(Tex.label(name, 128, 72, "#b3924f", "#24160c", "bold 54px Georgia", 0)),
            roughness: 0.4,
            metalness: 0.3,
          }),
        );
        p.position.set(0.47, 1.78, f * 0.048);
        if (f < 0) p.rotation.y = PI;
        g.add(p);
      }
    const h = new THREE.Group();
    h.add(g);
    const mir = id == "dbb";
    if (ax == "ns") h.position.set(x + (mir ? 0.97 : 0.03), 0, z + 0.5);
    else {
      h.position.set(x + 0.5, 0, z + 0.03);
      h.rotation.y = -PI / 2;
    }
    if (mir) h.rotation.y = PI;
    scene.add(h);
    put(x + 0.5, z + 0.5, ax == "ns" ? 0 : PI / 2, () => {
      for (const f of [-0.5, 0.5]) {
        const y = f > 0 ? 1 : -1;
        if (id != "dbb") box("wood", 0.09, 2.26, 0.05, -0.5, 1.13, f * 1.02, { t: DK });
        if (id != "dba") box("wood", 0.09, 2.26, 0.05, 0.5, 1.13, f * 1.02, { t: DK });
        box("wood", 1.09, 0.1, 0.05, 0, 2.25, f * 1.02, { t: DK });
      }
      if (name && !/^\d+$/.test(name))
        for (const f of [-1, 1]) {
          const m = plane(
            0.62,
            0.16,
            new THREE.MeshStandardMaterial({
              map: Tex.T(Tex.label(name, 310, 80, "#b3924f", "#24160c", "bold 46px Georgia", 0)),
              roughness: 0.4,
            }),
            0,
            2.48,
            f * 0.53,
            f < 0 ? PI : 0,
          );
        }
    });
    doors.push({
      id,
      x,
      z,
      ax,
      name,
      lock,
      h,
      g,
      open: 0,
      want: 0,
      dir: 1,
      base: 0,
      pos: new V3(x + 0.5, 1.1, z + 0.5),
    });
  }
  for (const f of [17, 18])
    put(22, f, 0, () => {
      for (const s of [-1, 1]) box("wood", 0.1, 2.26, 0.06, s, 1.13, 0, { t: DK });
      box("wood", 2.1, 0.1, 0.06, 0, 2.25, 0, { t: DK });
    });
  flushTo(scene, B);
  // светящиеся надписи в 13-м
  const gl = new THREE.MeshBasicMaterial({
    map: Tex.T(
      Tex.cv(1024, 512, (g) => {
        g.fillStyle = "#000";
        g.fillRect(0, 0, 1024, 512);
        g.fillStyle = "#8dffc0";
        g.textAlign = "center";
        g.shadowColor = "#4dffa0";
        g.shadowBlur = 22;
        const L = [
          "сколько кукол ждёт в ресторане",
          "в каком номере я жила",
          "это откроет чемодан",
        ];
        ["italic 62px Georgia", "italic 62px Georgia", "italic 54px Georgia"].forEach((f, i) => {
          g.font = f;
          g.save();
          g.translate(512, 120 + i * 130);
          g.rotate([-0.03, 0.02, -0.04][i]);
          g.fillText(L[i], 0, 0);
          g.restore();
        });
        g.fillRect(250, 405, 480, 4);
      }),
    ),
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  put(38.03, 8.5, WW, () => plane(3.6, 1.8, gl, 0, 1.75, 0));
  World.glow = gl;
  // маска проходимости для ИИ
  const nav = grid.map((r) => Uint8Array.from(r, (v) => (v ? 0 : 1)));
  for (let z = 0; z < GH; z++)
    for (let x = 0; x < GW; x++)
      if (nav[z][x])
        for (const c of cols) {
          const ox = Math.min(c[2], x + 0.74) - Math.max(c[0], x + 0.26),
            oz = Math.min(c[3], z + 0.74) - Math.max(c[1], z + 0.26);
          if (ox > 0 && oz > 0) {
            nav[z][x] = 0;
            break;
          }
        }
  World.grid = grid;
  World.zone = zone;
  World.nav = nav;
  World.mini = (m, f) => {
    const keep = {};
    for (const k in B) {
      keep[k] = B[k];
      delete B[k];
    }
    cur = new THREE.Matrix4();
    const g = new THREE.Group();
    for (const k in B) delete B[k];
    f({ box, cyl, sph, lathe, tor });
    flushTo(g, B);
    for (const k in B) delete B[k];
    return g;
  };
}
// Гость
function buildGuest() {
  const g = new THREE.Group(),
    lin = (h) => new THREE.Color(h).convertSRGBToLinear(),
    c = (h, r = 1) => new THREE.MeshStandardMaterial({ color: lin(h), roughness: r });
  const coat = new THREE.MeshPhongMaterial({
      color: lin(0x3a373d),
      specular: 0,
      shininess: 1,
      map: Tex.T(Tex.cloth()),
      side: THREE.DoubleSide,
    }),
    skin = new THREE.MeshStandardMaterial({
      map: Tex.T(Tex.face()),
      roughness: 0.55,
      color: lin(0xb4ab98),
    }),
    faceM = new THREE.MeshStandardMaterial({
      map: Tex.T(Tex.face()),
      roughness: 0.5,
      color: lin(0xa39b88),
      vertexColors: true,
    }),
    black = new THREE.MeshBasicMaterial({ color: 0 }),
    shirt = c(0x5d584b);
  const add = (geo, m, x, y, z, p = g) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const L = new THREE.LatheGeometry(
      [
        [0.36, 0.22],
        [0.33, 0.5],
        [0.27, 0.95],
        [0.2, 1.28],
        [0.24, 1.6],
        [0.27, 1.8],
        [0.2, 1.9],
        [0.075, 1.96],
      ].map((p) => new THREE.Vector2(...p)),
      30,
    ),
    p = L.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(z, x),
      k = 1 + Math.sin(a * 9) * 0.07 * Math.max(0, 1.3 - y) + Math.sin(a * 4 + y * 5) * 0.03;
    p.setXYZ(i, x * k * 1.06, y < 0.3 ? y + Math.sin(a * 7) * 0.07 : y, z * k * 0.72);
  }
  L.computeVertexNormals();
  add(L, coat, 0, 0, 0);
  const col = add(new THREE.CylinderGeometry(0.13, 0.2, 0.2, 16, 1, true), coat, 0, 1.98, -0.01);
  col.rotation.x = 0.1;
  const tie = add(new THREE.BoxGeometry(0.01, 0.01, 0.01), black, 0, 1.8, 0);
  tie.rotation.x = -0.1;
  add(new THREE.BoxGeometry(0.01, 0.01, 0.01), black, 0, 1.8, 0).rotation.x = -0.1;
  const head = new THREE.Group();
  head.position.set(0, 2.04, 0.02);
  g.add(head);
  add(new THREE.CylinderGeometry(0.05, 0.065, 0.2, 12), skin, 0, -0.02, 0, head);
  const H = new THREE.SphereGeometry(0.13, 56, 44),
    q = H.attributes.position;
  for (let i = 0; i < q.count; i++) {
    let x = q.getX(i),
      y = q.getY(i) * 1.56,
      z = q.getZ(i);
    const f = Math.max(0, z / 0.13);
    if (y < -0.03) {
      const t = Math.min(1, (-y - 0.03) / 0.15);
      x *= 1 - 0.34 * t;
      z *= 1 - 0.1 * t;
    }
    for (const s of [-1, 1]) {
      const d = ((x - s * 0.046) / 0.034) ** 2 + ((y - 0.03) / 0.038) ** 2;
      if (d < 1.6) z -= f * 0.05 * Math.exp(-d * 1.5);
    }
    {
      const d = (x / 0.03) ** 2 + ((y + 0.1) / 0.055) ** 2;
      z -= f * 0.055 * Math.exp(-d * 1.3);
    }
    z += f * 0.014 * Math.exp(-((x / 0.016) ** 2 + ((y + 0.015) / 0.04) ** 2));
    q.setXYZ(i, x, y, z);
  }
  H.computeVertexNormals();
  {
    const C = [],
      E = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i),
        y = q.getY(i),
        z = q.getZ(i);
      let k = 1;
      if (z > 0) {
        k -=
          0.97 *
          Math.min(
            1,
            1.35 * (E(x, y, -0.046, 0.028, 0.044, 0.062) + E(x, y, 0.046, 0.028, 0.044, 0.062)),
          );
        k -= 0.8 * E(x, y, 0, -0.1, 0.03, 0.06);
        k -= 0.55 * (E(x, y, -0.085, -0.06, 0.03, 0.07) + E(x, y, 0.085, -0.06, 0.03, 0.07));
        k -= 0.3 * E(x, y, 0, -0.04, 0.03, 0.012);
      }
      k *= 0.72 + 0.28 * Math.min(1, (y + 0.2) / 0.2);
      k = Math.max(0.015, k);
      C.push(k, k * 0.95, k * 0.9);
    }
    H.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  }
  add(H, faceM, 0, 0.2, 0, head);
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = add(new THREE.SphereGeometry(0.029, 18, 14), black, s * 0.047, 0.224, 0.084, head);
    e.scale.set(0.98, 1.5, 0.42);
    e.rotation.z = s * 0.22;
    const d = add(
      new THREE.SphereGeometry(0.0032, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff1c8 }),
      s * 0.046,
      0.23,
      0.096,
      head,
    );
    d.visible = false;
    eyes.push(d);
  }
  const mouth = add(new THREE.SphereGeometry(0.03, 14, 12), black, 0, 0.098, 0.074, head);
  mouth.scale.set(0.62, 1.5, 0.3);
  const hat = new THREE.MeshPhongMaterial({ color: lin(0x2a282c), specular: 0, shininess: 1 });
  add(new THREE.CylinderGeometry(0.215, 0.22, 0.014, 30), hat, 0, 0.318, -0.01, head).rotation.x =
    0.05;
  add(new THREE.CylinderGeometry(0.118, 0.142, 0.17, 24), hat, 0, 0.39, -0.015, head);
  add(
    new THREE.CylinderGeometry(0.144, 0.146, 0.035, 24),
    new THREE.MeshPhongMaterial({ color: lin(0x3a1010), specular: 0 }),
    0,
    0.327,
    -0.012,
    head,
  );
  const arm = (s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.25, 1.8, 0);
    g.add(a);
    add(new THREE.CylinderGeometry(0.062, 0.05, 0.52, 12), coat, 0, -0.25, 0, a);
    const f = new THREE.Group();
    f.position.y = -0.5;
    a.add(f);
    add(new THREE.CylinderGeometry(0.05, 0.058, 0.5, 12), coat, 0, -0.24, 0, f);
    const h = new THREE.Group();
    h.position.y = -0.5;
    f.add(h);
    add(new THREE.SphereGeometry(0.045, 12, 10), skin, 0, -0.04, 0, h).scale.set(0.8, 1.3, 0.5);
    for (let i = 0; i < 4; i++) {
      const k = add(
        new THREE.CylinderGeometry(0.009, 0.004, 0.2, 7),
        skin,
        (i - 1.5) * 0.019,
        -0.18,
        0.01,
        h,
      );
      k.rotation.x = -0.18;
      k.rotation.z = (i - 1.5) * 0.09;
    }
    a.f = f;
    a.h = h;
    return a;
  };
  const al = arm(-1),
    ar = arm(1);
  const legs = [-1, 1].map((s) => {
    const l = new THREE.Group();
    l.position.set(s * 0.1, 0.85, 0);
    g.add(l);
    add(new THREE.CylinderGeometry(0.075, 0.06, 0.82, 12), coat, 0, -0.41, 0, l);
    const b = add(new THREE.SphereGeometry(0.08, 12, 8), c(0x0a0909, 0.3), 0, -0.81, 0.06, l);
    b.scale.set(0.8, 0.5, 1.7);
    return l;
  });
  g.rotation.order = "YXZ";
  g.userData = { head, al, ar, legs, eyes, mouth };
  return g;
}

// Вера: ползёт, слепая
function buildVera() {
  const lin = (h) => new THREE.Color(h).convertSRGBToLinear(),
    g = new THREE.Group(),
    ph = (h, o = {}) => new THREE.MeshPhongMaterial({ color: lin(h), specular: 0, ...o }),
    skin = new THREE.MeshStandardMaterial({
      map: Tex.T(Tex.face()),
      roughness: 0.45,
      color: lin(0x9a958a),
    }),
    dress = ph(0x1d1c20, { side: THREE.DoubleSide }),
    apron = ph(0x9c9482, { side: THREE.DoubleSide, map: Tex.T(Tex.cloth()) }),
    hair = ph(0x0a0809, { side: THREE.DoubleSide }),
    black = new THREE.MeshBasicMaterial({ color: 0 });
  const add = (geo, m, x, y, z, p = g) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    p.add(o);
    return o;
  };
  const body = new THREE.Group();
  body.position.y = 0.52;
  g.add(body);
  const t = add(new THREE.CylinderGeometry(0.13, 0.17, 0.62, 16), dress, 0, 0, 0, body);
  t.rotation.x = PI / 2 + 0.12;
  const hip = add(new THREE.SphereGeometry(0.2, 16, 12), dress, 0, 0.0, -0.34, body);
  hip.scale.set(1, 0.8, 1.1);
  const sk = add(
    new THREE.CylinderGeometry(0.2, 0.36, 0.6, 18, 1, true),
    dress,
    0,
    -0.1,
    -0.62,
    body,
  );
  sk.rotation.x = 1.15;
  const ap = add(new THREE.BoxGeometry(0.2, 0.02, 0.5), apron, 0, -0.15, 0.02, body);
  for (let i = 0; i < 6; i++) {
    const v = add(
      new THREE.SphereGeometry(0.024, 8, 6),
      dress,
      0,
      0.135 + Math.sin(i * 0.5) * 0.01,
      0.22 - i * 0.1,
      body,
    );
    v.scale.y = 1.6;
  }
  const limbs = [];
  const limb = (x, z, l1, l2, s, back) => {
    const a = new THREE.Group();
    a.position.set(x, 0.02, z);
    body.add(a);
    const m = back ? dress : skin;
    add(new THREE.CylinderGeometry(0.038, 0.03, l1, 10), m, 0, l1 / 2, 0, a);
    const k = new THREE.Group();
    k.position.y = l1;
    a.add(k);
    add(new THREE.SphereGeometry(0.036, 10, 8), m, 0, 0, 0, k);
    add(new THREE.CylinderGeometry(0.028, 0.02, l2, 10), skin, 0, -l2 / 2, 0, k);
    const h = new THREE.Group();
    h.position.y = -l2;
    k.add(h);
    for (let i = 0; i < 4; i++) {
      const f = add(
        new THREE.CylinderGeometry(0.008, 0.003, 0.17, 6),
        skin,
        (i - 1.5) * 0.022,
        0.0,
        0.07,
        h,
      );
      f.rotation.x = PI / 2 - 0.15;
      f.rotation.z = -(i - 1.5) * 0.16;
    }
    a.rotation.z = -s * 1.02;
    k.rotation.z = s * 1.12;
    a.k = k;
    a.s = s;
    limbs.push(a);
  };
  limb(0.12, 0.24, 0.42, 0.78, 1);
  limb(-0.12, 0.24, 0.42, 0.78, -1);
  limb(0.14, -0.34, 0.4, 0.76, 1, 1);
  limb(-0.14, -0.34, 0.4, 0.76, -1, 1);
  const head = new THREE.Group();
  head.position.set(0, 0.06, 0.36);
  body.add(head);
  const neck = add(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 10), skin, 0, 0, -0.04, head);
  neck.rotation.x = 1.1;
  const H = new THREE.SphereGeometry(0.115, 44, 36),
    q = H.attributes.position,
    C = [],
    E = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
  for (let i = 0; i < q.count; i++) {
    let x = q.getX(i),
      y = q.getY(i) * 1.5,
      z = q.getZ(i);
    if (y < -0.03) x *= 1 - 0.3 * Math.min(1, (-y - 0.03) / 0.13);
    const f = Math.max(0, z / 0.115);
    for (const s of [-1, 1]) z -= f * 0.02 * E(x, y, s * 0.042, 0.035, 0.03, 0.028);
    z -= f * 0.06 * E(x, y, 0, -0.085, 0.036, 0.062);
    z += f * 0.014 * E(x, y, 0, -0.01, 0.014, 0.035);
    q.setXYZ(i, x, y, z);
    let k = 1;
    if (f > 0) {
      k -=
        0.86 *
        Math.min(
          1,
          1.2 * (E(x, y, -0.044, 0.034, 0.034, 0.03) + E(x, y, 0.044, 0.034, 0.034, 0.03)),
        );
      k -= 0.4 * (E(x, y, -0.047, -0.03, 0.012, 0.06) + E(x, y, 0.047, -0.03, 0.012, 0.06));
      k -= 0.3 * E(x, y, 0, 0.105, 0.06, 0.02);
      k -= 0.97 * E(x, y, 0, -0.085, 0.04, 0.07);
      k -= 0.35 * (E(x, y, -0.075, -0.04, 0.02, 0.06) + E(x, y, 0.075, -0.04, 0.02, 0.06));
    }
    const hr =
      Math.min(1, Math.max(0, (y - 0.088 + z * 0.25 + Math.sin(x * 190) * 0.006) / 0.012)) ||
      (z < 0.02 ? 1 : 0);
    k = Math.max(0.012, k * (1 - hr));
    C.push(k, k * 0.94, k * 0.92);
  }
  H.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  H.computeVertexNormals();
  const fm = skin.clone();
  fm.vertexColors = true;
  fm.color = lin(0xb0aa9c);
  add(H, fm, 0, 0.12, 0.07, head);
  const mouth = add(new THREE.SphereGeometry(0.03, 16, 12), black, 0, 0.035, 0.125, head);
  mouth.scale.set(0.95, 1.7, 0.35);
  for (let i = 0; i < 26; i++) {
    const a = PI * 0.12 + (i / 25) * PI * 1.76 + PI / 2,
      l = 0.34 + Math.sin(i * 7.3) * 0.12,
      r = 0.118,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const st = add(
      new THREE.CylinderGeometry(0.017, 0.004, l, 5),
      hair,
      x * 1.02,
      0.19 - l / 2,
      0.05 + z * 0.95,
      head,
    );
    st.rotation.z = Math.sin(i * 3.1) * 0.1;
    st.rotation.x = Math.cos(i * 2.7) * 0.08;
  }
  for (const x of [-0.072, 0.07]) {
    const st = add(new THREE.CylinderGeometry(0.014, 0.003, 0.36, 5), hair, x, 0.1, 0.188, head);
    st.rotation.z = x * 1.6;
  }
  g.rotation.order = "YXZ";
  g.userData = { body, limbs, head, mouth };
  return g;
}
// Куклы из ресторана
function buildDoll(i) {
  const lin = (h) => new THREE.Color(h).convertSRGBToLinear(),
    g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({
      color: lin(0x6e6556),
      roughness: 0.55,
      map: World.dollT || (World.dollT = Tex.T(Tex.porcelain())),
    }),
    d = new THREE.MeshPhongMaterial({
      color: lin([0x2a0c10, 0x10161e, 0x7a3210, 0x170f1d, 0x121214, 0x261a0e][i % 6]),
      specular: 0,
      side: THREE.DoubleSide,
    }),
    j = new THREE.MeshStandardMaterial({ color: lin(0x2a2018), roughness: 0.6 });
  const add = (geo, mt, x, y, z, p = g) => {
    const o = new THREE.Mesh(geo, mt);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const L = (p, s = 18) =>
    new THREE.LatheGeometry(
      p.map((q) => new THREE.Vector2(...q)),
      s,
    );
  const f = i % 2;
  const tr = add(
    L([
      [0.1, 0],
      [0.17, 0.08],
      [0.12, 0.3],
      [0.17, 0.48],
      [0.14, 0.56],
      [0.05, 0.6],
    ]),
    f ? d : m,
    0,
    0.92,
    0,
  );
  tr.scale.z = 0.7;
  if (f)
    add(
      L(
        [
          [0.14, 0.5],
          [0.2, 0.35],
          [0.38, -0.35],
          [0.4, -0.45],
        ],
        22,
      ),
      d,
      0,
      0.72,
      0,
    ).scale.z = 0.85;
  else {
    const c = add(
      L([
        [0.19, 0],
        [0.17, 0.25],
        [0.2, 0.5],
        [0.16, 0.58],
        [0.055, 0.63],
      ]),
      d,
      0,
      0.92,
      0,
    );
    c.scale.z = 0.78;
  }
  const head = new THREE.Group();
  head.position.y = 1.54;
  g.add(head);
  add(new THREE.CylinderGeometry(0.04, 0.05, 0.1, 12), j, 0, -0.02, 0, head);
  const h = new THREE.SphereGeometry(0.105, 72, 60),
    q = h.attributes.position;
  for (let k = 0; k < q.count; k++) {
    let x = q.getX(k),
      y = q.getY(k) * 1.34,
      z = q.getZ(k);
    if (y < -0.03) x *= 1 + (y + 0.03) * 2.2;
    if (z > 0)
      for (const s of [-1, 1])
        z -= 0.022 * Math.exp(-(((x - s * 0.04) / 0.028) ** 2 + ((y - 0.02) / 0.024) ** 2));
    q.setXYZ(k, x, y, z);
  }
  h.computeVertexNormals();
  {
    const C = [],
      E = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
    for (let k = 0; k < q.count; k++) {
      const x = q.getX(k),
        y = q.getY(k),
        z = q.getZ(k);
      let c = 1;
      if (z > 0) {
        c -= Math.min(
          1,
          1.5 * (E(x, y, -0.04, 0.02, 0.021, 0.023) + E(x, y, 0.04, 0.02, 0.021, 0.023)),
        );
        const sy = -0.072 + x * x * 13,
          dy = (y - sy) / 0.0085;
        if (Math.abs(x) < 0.06) c -= 0.97 * Math.exp(-dy * dy);
        c -= 0.35 * (E(x, y, -0.04, -0.04, 0.007, 0.05) + E(x, y, 0.04, -0.04, 0.007, 0.05));
      }
      if (f && (y > 0.07 + Math.sin(x * 70) * 0.006 || z < 0.01)) c = 0.02;
      c = Math.max(0.01, c);
      C.push(c, c * 0.96, c * 0.94);
    }
    h.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  }
  const hm = m.clone();
  hm.vertexColors = true;
  add(h, hm, 0, 0.14, 0, head);
  const arm = (s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.2, 1.44, 0);
    g.add(a);
    add(new THREE.SphereGeometry(0.045, 10, 8), j, 0, 0, 0, a);
    add(new THREE.CylinderGeometry(0.036, 0.03, 0.28, 10), m, 0, -0.16, 0, a);
    const e = new THREE.Group();
    e.position.y = -0.31;
    a.add(e);
    add(new THREE.SphereGeometry(0.033, 10, 8), j, 0, 0, 0, e);
    add(new THREE.CylinderGeometry(0.03, 0.022, 0.27, 10), m, 0, -0.15, 0, e);
    const hd = add(new THREE.SphereGeometry(0.034, 10, 8), m, 0, -0.33, 0, e);
    hd.scale.set(0.7, 1.7, 0.45);
    a.e = e;
    return a;
  };
  const al = arm(-1),
    ar = arm(1);
  const legs = [-1, 1].map((s) => {
    const l = new THREE.Group();
    l.position.set(s * 0.085, 0.94, 0);
    g.add(l);
    add(new THREE.CylinderGeometry(0.06, 0.045, 0.44, 12), m, 0, -0.23, 0, l);
    add(new THREE.SphereGeometry(0.043, 10, 8), j, 0, -0.46, 0, l);
    add(new THREE.CylinderGeometry(0.043, 0.03, 0.42, 12), m, 0, -0.69, 0, l);
    add(new THREE.SphereGeometry(0.045, 10, 8), j, 0, -0.9, 0.03, l).scale.set(0.8, 0.5, 1.7);
    return l;
  });
  g.dress = (h) => d.color.copy(lin(h));
  g.rotation.order = "YXZ";
  g.userData = { head, al, ar, legs };
  g.pose = (k) => {
    const r = (a, b) =>
      a + (b - a) * (Math.sin(k * 91.7 + i * 17.3 + (r.c = (r.c || 0) + 1) * 37.1) * 0.5 + 0.5);
    head.rotation.set(r(-0.3, 0.3), r(-0.6, 0.6), r(-0.5, 0.5));
    al.rotation.set(r(-2.4, 0.2), 0, r(-0.5, -0.05));
    ar.rotation.set(r(-2.4, 0.2), 0, r(0.05, 0.5));
    al.e.rotation.x = r(-1.5, 0);
    ar.e.rotation.x = r(-1.5, 0);
    const l = r(-0.35, 0.35);
    legs[0].rotation.x = l;
    legs[1].rotation.x = -l;
  };
  g.reach = () => {
    head.rotation.set(-0.1, 0, 0.35);
    al.rotation.set(-1.5, 0, -0.1);
    ar.rotation.set(-1.6, 0, 0.1);
    al.e.rotation.x = ar.e.rotation.x = -0.2;
  };
  return g;
}

// Лёха: обычный парень
function buildGuy() {
  const lin = (h) => new THREE.Color(h).convertSRGBToLinear(),
    g = new THREE.Group(),
    ph = (h, o = {}) => new THREE.MeshPhongMaterial({ color: lin(h), specular: 0, ...o }),
    hood = ph(0x6e2f14, { map: Tex.T(Tex.cloth()) }),
    jean = ph(0x10161f),
    skin = ph(0x7a5846),
    cap = ph(0x1a1a1c),
    shoe = ph(0x4a4844);
  const add = (geo, m, x, y, z, p = g) => {
      const o = new THREE.Mesh(geo, m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      p.add(o);
      return o;
    },
    L = (p) =>
      new THREE.LatheGeometry(
        p.map((q) => new THREE.Vector2(...q)),
        24,
      );
  add(
    L([
      [0.17, 0],
      [0.2, 0.06],
      [0.19, 0.3],
      [0.215, 0.48],
      [0.17, 0.58],
      [0.07, 0.64],
    ]),
    hood,
    0,
    0.9,
    0,
  ).scale.z = 0.66;
  const h2 = add(new THREE.TorusGeometry(0.095, 0.045, 10, 20), hood, 0, 1.53, -0.02);
  h2.rotation.x = PI / 2 - 0.35;
  add(new THREE.BoxGeometry(0.2, 0.09, 0.02), hood, 0, 1.06, 0.135);
  for (const s of [-1, 1]) {
    const l = new THREE.Group();
    l.position.set(s * 0.09, 0.92, 0);
    g.add(l);
    add(new THREE.CylinderGeometry(0.085, 0.062, 0.86, 14), jean, 0, -0.43, 0, l);
    const b = add(new THREE.SphereGeometry(0.075, 14, 10), shoe, 0, -0.87, 0.05, l);
    b.scale.set(0.85, 0.55, 1.7);
  }
  const arm = (s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.215, 1.43, 0);
    g.add(a);
    add(new THREE.SphereGeometry(0.066, 12, 10), hood, 0, 0, 0, a);
    add(new THREE.CylinderGeometry(0.06, 0.05, 0.3, 12), hood, 0, -0.15, 0, a);
    const e = new THREE.Group();
    e.position.y = -0.3;
    a.add(e);
    add(new THREE.SphereGeometry(0.05, 12, 10), hood, 0, 0, 0, e);
    add(new THREE.CylinderGeometry(0.05, 0.042, 0.27, 12), hood, 0, -0.14, 0, e);
    add(new THREE.SphereGeometry(0.044, 12, 10), skin, 0, -0.31, 0, e).scale.set(0.8, 1.3, 0.6);
    a.e = e;
    return a;
  };
  const al = arm(-1),
    ar = arm(1);
  const head = new THREE.Group();
  head.position.y = 1.56;
  g.add(head);
  add(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 12), skin, 0, 0.0, 0, head);
  const ft = Tex.T(
    Tex.cv(512, 512, (c) => {
      c.fillStyle = "#d9ab8c";
      c.fillRect(0, 0, 512, 512);
      const X = (x) => 128 + x * 470,
        Y = (y) => 256 - y * 1290;
      c.fillStyle = "rgba(190,90,70,.25)";
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(X(s * 0.055), Y(-0.035), 16, 26, 0, 0, 7);
        c.fill();
      }
      for (const s of [-1, 1]) {
        c.fillStyle = "#f4efe6";
        c.beginPath();
        c.ellipse(X(s * 0.038), Y(0.02), 11, 19, 0, 0, 7);
        c.fill();
        c.fillStyle = "#3a2a1a";
        c.beginPath();
        c.ellipse(X(s * 0.038), Y(0.02), 4.6, 9, 0, 0, 7);
        c.fill();
        c.strokeStyle = "#2a1a10";
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(X(s * 0.038) - 14, Y(0.05) + (s > 0 ? -6 : 4));
        c.lineTo(X(s * 0.038) + 14, Y(0.05) + (s > 0 ? 4 : -6));
        c.stroke();
      }
      c.fillStyle = "#4a1712";
      c.beginPath();
      c.ellipse(X(0), Y(-0.072), 11, 17, 0, 0, 7);
      c.fill();
      c.fillStyle = "rgba(60,40,30,.25)";
      c.fillRect(X(-0.05), Y(-0.1), X(0.05) - X(-0.05), 50);
    }),
  );
  const H = new THREE.SphereGeometry(0.11, 32, 26),
    q = H.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i),
      y = q.getY(i) * 1.25,
      z = q.getZ(i);
    q.setXYZ(
      i,
      x * (y < -0.03 ? 1 + (y + 0.03) * 1.6 : 1),
      y,
      z + (z > 0 ? 0.012 * Math.exp(-((x / 0.014) ** 2 + ((y + 0.015) / 0.03) ** 2)) : 0),
    );
  }
  H.computeVertexNormals();
  const hm = add(
    H,
    new THREE.MeshPhongMaterial({ map: ft, specular: 0, color: lin(0x8a7a70) }),
    0,
    0.16,
    0,
    head,
  );
  hm.rotation.y = -PI / 2 + PI / 2;
  add(
    new THREE.SphereGeometry(0.117, 24, 14, 0, PI * 2, 0, PI * 0.5),
    cap,
    0,
    0.218,
    -0.012,
    head,
  ).scale.y = 0.85;
  const v = add(
    new THREE.CylinderGeometry(0.085, 0.09, 0.012, 20, 1, false, -PI / 2, PI),
    cap,
    0,
    0.232,
    0.075,
    head,
  );
  v.scale.z = 1.1;
  const bag = add(
    new THREE.BoxGeometry(0.4, 0.42, 0.3),
    ph(0x141214, { map: Tex.T(Tex.cloth()) }),
    0,
    1.2,
    -0.3,
  );
  add(
    new THREE.PlaneGeometry(0.3, 0.12),
    new THREE.MeshPhongMaterial({
      map: Tex.T(Tex.label("ПИЦЦА", 256, 100, "#1a1718", "#4a3a1a", "bold 70px Arial", 0)),
      specular: 0,
    }),
    0,
    1.22,
    -0.452,
  ).rotation.y = PI;
  g.rotation.order = "YXZ";
  g.userData = { head, al, ar };
  return g;
}
