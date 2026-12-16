"use strict";
// Предметы, которые можно взять
/* ---------- предметы ---------- */
const items = [];
const glintT = Tex.T(
  Tex.cv(64, 64, (g) => {
    const q = g.createRadialGradient(32, 32, 0, 32, 32, 30);
    q.addColorStop(0, "rgba(255,236,190,.9)");
    q.addColorStop(0.2, "rgba(255,214,140,.35)");
    q.addColorStop(1, "rgba(255,200,120,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "rgba(255,245,220,.9)";
    g.beginPath();
    g.moveTo(32, 4);
    g.lineTo(34, 32);
    g.lineTo(32, 60);
    g.lineTo(30, 32);
    g.fill();
    g.beginPath();
    g.moveTo(4, 32);
    g.lineTo(32, 30);
    g.lineTo(60, 32);
    g.lineTo(32, 34);
    g.fill();
  }),
);
const paperM = new THREE.MeshStandardMaterial({
  map: Tex.T(
    Tex.cv(128, 160, (g) => {
      g.fillStyle = "#d9cda8";
      g.fillRect(0, 0, 128, 160);
      Tex.blobs(g, 128, 160, 12, "90,60,25", 10, 60, 0.4);
      g.strokeStyle = "rgba(30,22,40,.65)";
      g.lineWidth = 1.6;
      for (let y = 18; y < 146; y += 10) {
        g.beginPath();
        g.moveTo(12, y);
        for (let x = 12; x < (y % 30 ? 114 : 80); x += 5) g.lineTo(x, y + Math.random() * 3);
        g.stroke();
      }
    }),
  ),
  roughness: 0.9,
  side: THREE.DoubleSide,
});
const photoM = new THREE.MeshStandardMaterial({
  map: Tex.T(
    Tex.cv(128, 96, (g) => {
      g.fillStyle = "#e0d8c2";
      g.fillRect(0, 0, 128, 96);
      g.fillStyle = "#4a4238";
      g.fillRect(7, 7, 114, 82);
      g.fillStyle = "#15110e";
      g.fillRect(38, 32, 20, 57);
      g.beginPath();
      g.arc(48, 26, 9, 0, 7);
      g.fill();
      g.fillStyle = "#8d8270";
      g.fillRect(76, 50, 40, 39);
      Tex.grain(g, 128, 96, 30);
    }),
  ),
  roughness: 0.35,
});
function item(id, x, y, z, label, act, kind) {
  let m;
  if (kind == "coin")
    m = World.mini("c", ({ cyl }) => {
      cyl("brass", 0.032, 0.032, 0.007, 0, 0.004, 0, { s: 18 });
      cyl("brass", 0.032, 0.032, 0.007, 0.028, 0.011, 0.012, { s: 18 });
      cyl("brass", 0.032, 0.032, 0.007, -0.02, 0.011, 0.024, { s: 18 });
    });
  else if (kind == "cell")
    m = World.mini("b", ({ cyl }) => {
      cyl("paint", 0.017, 0.017, 0.07, 0, 0.017, 0, { rz: PI / 2, t: 0x1d2a22 });
      cyl("brass", 0.008, 0.008, 0.012, 0.04, 0.017, 0, { rz: PI / 2 });
    });
  else if (kind == "fuse")
    m = World.mini("f", ({ cyl }) => {
      cyl("paint", 0.025, 0.025, 0.12, 0, 0.03, 0, { rz: PI / 2, t: 0xd8d0b8 });
      for (const s of [-0.07, 0.07]) cyl("brass", 0.029, 0.029, 0.035, s, 0.03, 0, { rz: PI / 2 });
    });
  else {
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(kind == "photo" ? 0.17 : 0.19, kind == "photo" ? 0.125 : 0.25),
      kind == "photo" ? photoM : paperM,
    );
    m.rotation.set(-PI / 2, 0, Math.random() * 0.8 - 0.4);
  }
  const g = new THREE.Group();
  g.position.set(x, y + 0.006, z);
  g.add(m);
  const gl = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glintT,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  gl.scale.set(0.2, 0.2, 1);
  gl.position.y = 0.07;
  g.add(gl);
  scene.add(g);
  items.push({ id, g, gl, pos: new V3(x, y + 0.04, z), label, act, kind });
}
const take = (it) => {
  S.taken.push(it.id);
  it.g.visible = false;
  save();
};
const note = (id) => {
  if (!S.notes.includes(id)) S.notes.push(id);
  save();
  readNote(id);
};
[
  ["fB", 12.5, 0.79, 8.9],
  ["fC", 9, 0.91, 23.2],
].forEach(([id, x, y, z]) =>
  item(
    id,
    x,
    y,
    z,
    "Взять предохранитель",
    (it) => {
      S.fuse++;
      Snd.pick();
      take(it);
      toast(`Предохранитель: ${S.fuse} из 2`);
      id == "fB" ? scareRoom() : scareKitchen();
    },
    "fuse",
  ),
);
for (const [id, x, y, z] of [
  ["b1", 6.2, 0.83, 37.4],
  ["n1", 38.45, 1.41, 25.6],
  ["n2", 33.6, 0.79, 22.75],
  ["n5", 36.68, 0.625, 9.3],
  ["n6", 7.9, 0.91, 23.35],
  ["n7", 17.7, 0.625, 6.15],
])
  item(
    id,
    x,
    y,
    z,
    "Прочитать записку",
    (it) => {
      take(it);
      note(it.id);
    },
    "paper",
  );
item(
  "bag",
  41.7,
  0.79,
  46.3,
  "Вырвать страницу",
  (it) => {
    S.bag = true;
    take(it);
    note("b2");
    afterBag();
  },
  "paper",
);
item(
  "sh1",
  38.6,
  0.83,
  18.75,
  "Взять обрывок нот",
  (it) => {
    S.sh1 = true;
    take(it);
    note("sh1");
  },
  "paper",
);
item(
  "sh2",
  32.45,
  0.79,
  7.2,
  "Взять обрывок нот",
  (it) => {
    S.sh2 = true;
    take(it);
    if (S.diff == "easy") {
      S.bkey = true;
      hud();
      note("easyKey");
      return;
    }
    note("sh2");
  },
  "paper",
);
[
  ["p1", 8.8, 0.79, 4.55],
  ["p2", 21.3, 0.79, 10.7],
  ["p3", 27.35, 0.83, 2.6],
  ["p4", 34.15, 0.79, 22.4],
  ["p5", 17.5, 0.91, 43.2],
].forEach(([id, x, y, z]) =>
  item(
    id,
    x,
    y,
    z,
    "Взять фотографию",
    (it) => {
      S.photos.push(id);
      take(it);
      Snd.paper();
      photo(S.photos.length);
    },
    "photo",
  ),
);
[
  [17.2, 0.45, 26.4],
  [29.5, 0.79, 28.3],
  [4.5, 0.92, 21.6],
  [9.2, 0.91, 22.75],
  [9.25, 0.79, 4.4],
  [17.7, 0.625, 5.85],
  [25.3, 0.79, 7.25],
  [27.3, 0.79, 11.2],
  [29.5, 1.325, 5.4],
  [3, 0.01, 16.3],
  [31, 0.01, 15.5],
  [44.3, 0.01, 15.5],
  [8, 0.01, 1.8],
  [27.9, 0.83, 2.6],
  [36, 0.01, 2.4],
  [2.6, 0.01, 12],
  [44, 0.01, 9.2],
  [44.4, 1.06, 19.8],
  [39.3, 0.01, 28.4],
  [36, 0.01, 19.3],
  [36.7, 0.625, 8.95],
  [39, 0.01, 6.8],
  [5.3, 0.625, 5.5],
  [12, 0.01, 46],
  [28.3, 0.01, 46.5],
  [21.8, 0.01, 35.6],
  [31, 0.01, 42],
  [44.8, 0.01, 45.5],
  [35.4, 0.01, 40.4],
  [8.5, 0.01, 40.5],
].forEach(([x, y, z], i) =>
  item(
    "c" + i,
    x,
    y,
    z,
    "Взять монеты",
    (it) => {
      S.coins += 2;
      Snd.coin();
      take(it);
      hud();
    },
    "coin",
  ),
);

// батарейки лежат по отелю: фонарь садится быстро, их надо собирать
[
  [29.75, 0.79, 28.3],
  [9.45, 0.79, 4.4],
  [27.55, 0.79, 11.2],
  [44.55, 0.01, 15.5],
  [44.25, 0.01, 9.2],
  [36.25, 0.01, 19.3],
  [28.55, 0.01, 46.5],
].forEach(([x, y, z], i) =>
  item(
    "b" + i,
    x,
    y,
    z,
    "Взять батарейку",
    (it) => {
      S.cells++;
      Snd.pick();
      take(it);
      hud();
      toast("Батарейка. Теперь их " + S.cells);
    },
    "cell",
  ),
);
