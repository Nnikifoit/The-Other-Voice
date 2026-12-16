"use strict";
// Призраки «прошлых гостей»: невеста, мальчик-коридорный, утопленник
function buildGhosts() {
  const root = new THREE.Group(),
    L = (h) => new THREE.Color(h).convertSRGBToLinear(),
    M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: L(c), roughness: 0.85, ...o }),
    sk = (c) => M(c, { emissive: L(c), emissiveIntensity: 0.12 }),
    blk = new THREE.MeshBasicMaterial({ color: 0 }),
    add = (p, g, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      o.rotation.set(rx, ry, rz);
      p.add(o);
      return o;
    },
    SP = (r) => new THREE.SphereGeometry(r, 20, 14),
    CY = (a, b, h, op) => new THREE.CylinderGeometry(a, b, h, 18, 1, !!op),
    BK = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 18, 1, true, PI * 0.3, PI * 1.4),
    T = {};
  const mk = (k, o) => {
    const g = new THREE.Group();
    g.visible = false;
    root.add(g);
    const head = new THREE.Group();
    head.position.y = o.hy;
    g.add(head);
    const arm = (s) => {
      const a = new THREE.Group();
      a.position.set(s * o.sw, o.sh, 0);
      g.add(a);
      add(a, CY(o.ar, o.ar * 0.8, o.al), o.am, 0, -o.al / 2, 0);
      const f = new THREE.Group();
      f.position.y = -o.al;
      a.add(f);
      add(f, SP(o.ar * 1.25), o.hm, 0, 0, 0);
      for (let i = 0; i < 4; i++)
        add(f, CY(0.007, 0.004, o.fl), o.hm, (i - 1.5) * 0.014, -o.fl / 2, 0);
      a.f = a.e = f;
      return a;
    };
    const u = { head, al: arm(-1), ar: arm(1), legs: [] };
    g.userData = u;
    T[k] = { g, u, hy: o.hy };
    return { g, head, u };
  };
  // Невеста: белое платье, фата, волосы на лице
  {
    const w = M(0xd9d4c8, { side: THREE.DoubleSide }),
      s = sk(0xe0dbd2),
      h = M(0x060606, { side: THREE.DoubleSide }),
      { g, head, u } = mk("bride", {
        hy: 1.6,
        sw: 0.19,
        sh: 1.42,
        ar: 0.032,
        al: 0.62,
        am: s,
        hm: s,
        fl: 0.11,
      });
    add(g, CY(0.15, 0.46, 1.25, 1), w, 0, 0.63, 0);
    add(g, CY(0.12, 0.15, 0.36), w, 0, 1.26, 0);
    add(g, SP(0.15), w, 0, 1.4, 0, 1.1, 0.4, 0.8);
    add(g, CY(0.035, 0.04, 0.12), s, 0, 1.48, 0);
    add(head, SP(0.105), s, 0, 0, 0, 0.95, 1.2, 1);
    add(head, BK(0.112, 0.2, 0.8), h, 0, -0.3, -0.01);
    add(head, SP(0.11), h, 0, 0.035, -0.045, 1, 1.15, 1);
    for (const x of [-0.075, -0.055, 0.06, 0.08])
      add(
        head,
        new THREE.BoxGeometry(0.03, 0.5, 0.01),
        h,
        x,
        -0.16,
        0.08,
        1,
        1,
        1,
        -0.1,
        0,
        x * 0.6,
      );
    add(
      head,
      new THREE.BoxGeometry(0.03, 0.42, 0.01),
      h,
      0.022,
      -0.1,
      0.104,
      1,
      1,
      1,
      -0.12,
      0,
      0.05,
    );
    add(head, SP(0.024), blk, -0.035, 0.022, 0.092, 1, 1.2, 0.5);
    u.mouth = add(head, SP(0.028), blk, -0.01, -0.06, 0.093, 1, 1.4, 0.4);
    add(
      head,
      BK(0.17, 0.4, 1.1),
      M(0xf2efe6, { transparent: true, opacity: 0.28, depthWrite: false }),
      0,
      -0.42,
      -0.03,
    );
  }
  // Коридорный: мальчик в красной ливрее
  {
    const r = M(0x6a1010),
      s = sk(0xb7b0a4),
      bk = M(0x111111),
      br = M(0xb08a3a, { metalness: 0.6, roughness: 0.4 }),
      { g, head, u } = mk("boy", {
        hy: 1.13,
        sw: 0.17,
        sh: 0.98,
        ar: 0.034,
        al: 0.42,
        am: r,
        hm: s,
        fl: 0.07,
      });
    for (const x of [-0.07, 0.07]) {
      add(g, CY(0.05, 0.045, 0.55), bk, x, 0.28, 0);
      add(g, SP(0.055), bk, x, 0.03, 0.03, 1, 0.6, 1.5);
    }
    add(g, CY(0.14, 0.16, 0.48), r, 0, 0.79, 0);
    for (let i = 0; i < 4; i++) add(g, SP(0.013), br, 0, 0.65 + i * 0.08, 0.15);
    add(g, CY(0.045, 0.05, 0.1), s, 0, 1.04, 0);
    add(head, SP(0.12), s, 0, 0, 0, 1, 1.12, 1);
    add(head, CY(0.085, 0.095, 0.1), r, 0, 0.12, 0, 1, 1, 1, -0.15);
    add(head, CY(0.096, 0.096, 0.02), br, 0, 0.1, 0, 1, 1, 1, -0.15);
    const sock = M(0x3a1f1c);
    for (const x of [-0.042, 0.042]) {
      add(head, SP(0.026), sock, x, 0.025, 0.1, 1, 0.8, 0.5);
      add(
        head,
        SP(0.009),
        M(0xd8c060, { emissive: L(0xd8c060), emissiveIntensity: 0.6 }),
        x,
        0.024,
        0.112,
      );
    }
    u.mouth = add(head, SP(0.03), blk, 0, -0.06, 0.108, 2.2, 0.35, 0.4);
    for (let i = 0; i < 5; i++)
      add(
        head,
        new THREE.BoxGeometry(0.004, 0.03, 0.004),
        M(0x1a1010),
        -0.04 + i * 0.02,
        -0.06,
        0.118,
      );
  }
  // Утопленник: синюшный, в мокрой рубашке
  {
    const s = sk(0x5f7778),
      sh = M(0x3b4a4a),
      pt = M(0x1d2224),
      e = M(0xc8d0c8, { emissive: L(0xc8d0c8), emissiveIntensity: 0.25 }),
      hr = new THREE.MeshBasicMaterial({ color: 0x050606, side: THREE.DoubleSide }),
      { g, head, u } = mk("drowned", {
        hy: 1.7,
        sw: 0.23,
        sh: 1.5,
        ar: 0.04,
        al: 0.72,
        am: s,
        hm: s,
        fl: 0.13,
      });
    for (const x of [-0.09, 0.09]) add(g, CY(0.07, 0.06, 0.9), pt, x, 0.45, 0);
    add(g, CY(0.17, 0.2, 0.68), sh, 0, 1.24, 0);
    add(g, CY(0.05, 0.055, 0.14), s, 0, 1.58, 0);
    add(head, SP(0.12), s, 0, 0, 0, 1, 1.25, 1.05);
    for (let i = 0; i < 7; i++)
      add(
        head,
        new THREE.BoxGeometry(0.018, 0.32, 0.006),
        hr,
        -0.075 + i * 0.025,
        -0.02,
        0.1 + Math.sin(i) * 0.01,
        1,
        1,
        1,
        -0.15,
        0,
        (i - 3) * 0.06,
      );
    for (const x of [-0.042, 0.042]) {
      add(head, SP(0.022), blk, x, 0.035, 0.1, 1.2, 0.7, 0.5);
      add(head, SP(0.006), e, x, 0.033, 0.11);
    }
    u.mouth = add(head, SP(0.045), blk, 0, -0.085, 0.1, 0.8, 1.9, 0.4);
    add(head, SP(0.06), s, 0, -0.13, 0.03, 1, 1.4, 1);
  }
  root.set = (k) => {
    if (!T[k]) k = GK[rnd(GK.length)];
    for (const n in T) T[n].g.visible = n == k;
    root.userData = T[k].u;
    root.hy = T[k].hy;
    root.kind = k;
    return k;
  };
  root.set("bride");
  return root;
}
