"use strict";
// Призраки «прошлых гостей»: невеста, мальчик-коридорный, утопленник.
// Тёмные, грязные, с длинными руками и дёргаными движениями. В режиме 18+ на них кровь.
function buildGhosts() {
  const root = new THREE.Group(),
    L = (h) => new THREE.Color(h).convertSRGBToLinear(),
    // фонарь в упор очень яркий: ткань и кожа должны быть тёмными, иначе выходят белыми
    D = (h) => L(h).multiplyScalar(0.06),
    // грязь: пятна темнее и светлее прямо в цвете вершин
    grime = (geo, base, dark = 0.45, spot = 0.35) => {
      const p = geo.attributes.position,
        c = new Float32Array(p.count * 3),
        b = D(base),
        s = Math.random() * 10;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          n =
            Math.sin(x * 23 + s) * Math.sin(y * 17 - s) * Math.sin(z * 29 + y * 5) +
            Math.sin(y * 61 + x * 7) * 0.35,
          k = n > spot ? dark : 1 - Math.random() * 0.18;
        c[i * 3] = b.r * k;
        c[i * 3 + 1] = b.g * k;
        c[i * 3 + 2] = b.b * k;
      }
      geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
      return geo;
    },
    VM = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }),
    M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: D(c), ...o }),
    blk = new THREE.MeshBasicMaterial({ color: 0 }),
    gore = new THREE.MeshLambertMaterial({ color: L(0x3a0302).multiplyScalar(0.03) }),
    add = (p, g, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
      const o = new THREE.Mesh(g, m);
      o.receiveShadow = true;
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      o.rotation.set(rx, ry, rz);
      p.add(o);
      return o;
    },
    SP = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b),
    CY = (a, b, h, op, rs = 18, hs = 1) => new THREE.CylinderGeometry(a, b, h, rs, hs, !!op),
    BK = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 18, 1, true, PI * 0.3, PI * 1.4),
    // рваный подол: низ ткани неровный
    rag = (geo, h, amt) => {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++)
        if (p.getY(i) < -h / 2 + 0.01) p.setY(i, p.getY(i) + Math.random() * amt);
      geo.computeVertexNormals();
      return geo;
    },
    T = {},
    gores = [];
  // лицо рисуется на холсте и натягивается на голову: впалые глаза, вены, трещины, рот
  const face = (kind, skin) =>
    new THREE.MeshLambertMaterial({
      color: new THREE.Color(0.1, 0.1, 0.1),
      map: Tex.T(
        Tex.cv(512, 256, (g) => {
          g.fillStyle = skin;
          g.fillRect(0, 0, 512, 256);
          Tex.blobs(g, 512, 256, 70, "20,24,20", 8, 46, 0.25);
          Tex.blobs(g, 512, 256, 30, "120,110,95", 8, 30, 0.12);
          const cx = 128,
            ey = kind == "drowned" ? 112 : 108;
          // вены
          g.lineWidth = 1.2;
          for (let i = 0; i < 26; i++) {
            let x = cx + (Math.random() - 0.5) * 170,
              y = 40 + Math.random() * 190;
            g.strokeStyle = `rgba(${kind == "drowned" ? "20,40,50" : "40,30,60"},${0.25 + Math.random() * 0.35})`;
            g.beginPath();
            g.moveTo(x, y);
            for (let k = 0; k < 6; k++)
              g.lineTo((x += (Math.random() - 0.5) * 16), (y += Math.random() * 10 - 3));
            g.stroke();
          }
          // глазницы: чёрные провалы с размытыми краями
          for (const sx of [-1, 1]) {
            const x = cx + sx * (kind == "boy" ? 30 : 26),
              r = kind == "boy" ? 30 : 24,
              q = g.createRadialGradient(x, ey, 2, x, ey, r * 1.5);
            q.addColorStop(0, "rgba(0,0,0,1)");
            q.addColorStop(0.45, "rgba(0,0,0,.95)");
            q.addColorStop(1, "rgba(10,5,5,0)");
            g.fillStyle = q;
            g.beginPath();
            g.ellipse(x, ey, r * 1.5, r * (kind == "boy" ? 1.7 : 1.3), 0, 0, 7);
            g.fill();
            if (kind != "boy") {
              g.fillStyle = kind == "drowned" ? "#c9d4c8" : "#d8d2c0";
              g.beginPath();
              g.arc(x + sx * 2, ey + 1, 2.6, 0, 7);
              g.fill();
            }
          }
          // рот
          g.fillStyle = "#050202";
          g.beginPath();
          if (kind == "boy") {
            g.moveTo(cx - 74, ey + 44);
            for (let x = -74; x <= 74; x += 6)
              g.lineTo(cx + x, ey + 52 - Math.random() * 7 + Math.abs(x) * -0.12);
            for (let x = 74; x >= -74; x -= 6)
              g.lineTo(cx + x, ey + 66 + Math.random() * 8 - Math.abs(x) * 0.2);
            g.fill();
            g.fillStyle = "#8a8270";
            for (let x = -62; x <= 62; x += 7) {
              g.fillRect(cx + x, ey + 49 - Math.abs(x) * 0.12, 4, 7);
              g.fillRect(cx + x + 2, ey + 59 - Math.abs(x) * 0.2, 4, 6);
            }
          } else if (kind == "drowned") {
            g.ellipse(cx, ey + 72, 22, 40, 0, 0, 7);
            g.fill();
          } else if (kind == "operator") {
            g.fillRect(cx - 34, ey + 54, 68, 5);
            g.fillStyle = "rgba(60,10,8,.8)";
            for (let x = -30; x <= 30; x += 12) g.fillRect(cx + x, ey + 46, 3, 20);
          } else {
            g.ellipse(cx - 4, ey + 56, 12, 20, 0.1, 0, 7);
            g.fill();
          }
          // трещины
          g.strokeStyle = "rgba(10,6,4,.7)";
          g.lineWidth = 1.6;
          for (let i = 0; i < 7; i++) {
            let x = cx + (Math.random() - 0.5) * 150,
              y = 30 + Math.random() * 60;
            g.beginPath();
            g.moveTo(x, y);
            for (let k = 0; k < 5; k++)
              g.lineTo((x += (Math.random() - 0.5) * 22), (y += 8 + Math.random() * 10));
            g.stroke();
          }
          Tex.grain(g, 512, 256, 26);
        }),
      ),
    });
  // кровавые слёзы и подтёки только для 18+
  const faceG = (kind) =>
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: Tex.T(
        Tex.cv(512, 256, (g) => {
          const cx = 128,
            ey = kind == "drowned" ? 112 : 108;
          g.strokeStyle = "rgba(70,4,2,.95)";
          g.lineCap = "round";
          for (const [x0, y0, n] of [
            [cx - 26, ey + 14, 3],
            [cx + 26, ey + 14, 3],
            [cx, ey + 64, 6],
          ])
            for (let i = 0; i < n; i++) {
              g.lineWidth = 3 + Math.random() * 4;
              let x = x0 + (Math.random() - 0.5) * 30,
                y = y0;
              g.beginPath();
              g.moveTo(x, y);
              for (let k = 0; k < 6; k++)
                g.lineTo((x += (Math.random() - 0.5) * 4), (y += 8 + Math.random() * 10));
              g.stroke();
            }
        }),
      ),
      color: new THREE.Color(0.5, 0.5, 0.5),
    });
  const blood = (p, g, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    gores.push(add(p, g, gore, x, y, z, sx, sy, sz, rx, ry, rz));
  const mk = (k, o) => {
    const g = new THREE.Group();
    g.visible = false;
    root.add(g);
    const head = new THREE.Group();
    head.position.y = o.hy;
    g.add(head);
    // внутренняя голова: дёргается рывками поверх обычного поворота
    const hj = new THREE.Group();
    head.add(hj);
    const arm = (s) => {
      const a = new THREE.Group();
      a.position.set(s * o.sw, o.sh, 0);
      g.add(a);
      add(a, CY(o.ar, o.ar * 0.7, o.al), o.am, 0, -o.al / 2, 0);
      const f = new THREE.Group();
      f.position.y = -o.al;
      a.add(f);
      add(f, SP(o.ar * 1.3), o.hm, 0, 0, 0, 1, 1.3, 0.7);
      // длинные пальцы, слегка согнутые
      for (let i = 0; i < 4; i++)
        add(
          f,
          CY(0.006, 0.003, o.fl, 0, 6),
          o.hm,
          (i - 1.5) * 0.013,
          -o.fl / 2 - 0.02,
          0.01,
          1,
          1,
          1,
          0.25 + i * 0.05,
          0,
          (i - 1.5) * 0.08,
        );
      blood(f, SP(o.ar * 1.35), 0, -0.01, 0.005, 1.05, 1.1, 0.75);
      a.f = a.e = f;
      return a;
    };
    const u = { head, hj, al: arm(-1), ar: arm(1), legs: [], tilt: o.tilt || 0 };
    g.userData = u;
    T[k] = { g, u, hy: o.hy };
    return { g, head: hj, u };
  };
  // Невеста: высокая, в грязном рваном платье, лицо закрыто мокрыми волосами
  {
    const dress = VM({ side: THREE.DoubleSide }),
      s = M(0x5d5a53),
      h = M(0x030303, { side: THREE.DoubleSide }),
      { g, head, u } = mk("bride", {
        hy: 1.78,
        sw: 0.17,
        sh: 1.52,
        ar: 0.024,
        al: 0.86,
        am: s,
        hm: s,
        fl: 0.17,
        tilt: 0.45,
      });
    add(g, grime(rag(CY(0.14, 0.5, 1.4, 1, 28, 10), 1.4, 0.22), 0x4a463d, 0.4), dress, 0, 0.7, 0);
    add(g, grime(CY(0.11, 0.14, 0.4, 0, 18, 6), 0x4a463d, 0.45), dress, 0, 1.38, 0);
    add(g, SP(0.13), dress, 0, 1.52, 0, 1.15, 0.35, 0.75);
    add(g, CY(0.026, 0.032, 0.24), s, 0, 1.64, 0);
    add(head, SP(0.098, 32, 20), face("bride", "#7d786c"), 0, 0, 0, 0.92, 1.22, 1);
    blood(head, SP(0.0985, 32, 20), 0, 0, 0, 0.92, 1.22, 1);
    gores[gores.length - 1].material = faceG("bride");
    add(head, BK(0.11, 0.24, 1.05), h, 0, -0.42, -0.01);
    add(head, SP(0.108), h, 0, 0.035, -0.04, 1, 1.15, 1);
    // волосы спереди: висят до груди и закрывают лицо, видно один глаз
    for (let i = 0; i < 9; i++) {
      const x = -0.08 + i * 0.02;
      if (Math.abs(x + 0.028) < 0.012) continue;
      add(
        head,
        new THREE.BoxGeometry(0.022, 0.62 + Math.random() * 0.2, 0.008),
        h,
        x,
        -0.24,
        0.095 + Math.random() * 0.012,
        1,
        1,
        1,
        -0.08,
        0,
        x * 0.4,
      );
    }
    u.mouth = add(head, SP(0.026), blk, -0.01, -0.06, 0.087, 1, 1.5, 0.4);
  }
  // Коридорный: высокий худой мальчик в чёрно-бордовой ливрее, рот разорван до ушей
  {
    const r = VM(),
      s = M(0x5f5a52),
      bk = M(0x0b0b0b),
      br = M(0x3a2e16),
      { g, head, u } = mk("boy", {
        hy: 1.42,
        sw: 0.16,
        sh: 1.26,
        ar: 0.026,
        al: 0.74,
        am: s,
        hm: s,
        fl: 0.13,
        tilt: -0.35,
      });
    for (const x of [-0.065, 0.065]) {
      add(g, CY(0.038, 0.032, 0.74), bk, x, 0.37, 0);
      add(g, SP(0.045), bk, x, 0.03, 0.03, 1, 0.6, 1.6);
    }
    add(g, grime(rag(CY(0.12, 0.15, 0.6, 1, 20, 6), 0.6, 0.08), 0x2b0808, 0.35), r, 0, 1.02, 0);
    add(g, CY(0.12, 0.12, 0.02), r, 0, 1.32, 0);
    for (let i = 0; i < 4; i++) add(g, SP(0.011), br, 0, 0.86 + i * 0.09, 0.135);
    add(g, CY(0.032, 0.04, 0.16), s, 0, 1.36, 0);
    add(head, SP(0.13, 32, 20), face("boy", "#77716a"), 0, 0, 0, 1, 1.15, 1);
    blood(head, SP(0.1305, 32, 20), 0, 0, 0, 1, 1.15, 1);
    gores[gores.length - 1].material = faceG("boy");
    add(head, CY(0.075, 0.09, 0.1), M(0x1a0505), 0.02, 0.13, -0.01, 1, 1, 1, -0.2, 0, 0.3);
    u.mouth = add(head, SP(0.03), blk, 0, -0.07, 0.09, 2.4, 0.4, 0.4);
  }
  // Утопленник: раздутый, сгорбленный, челюсть отвисла, с волос течёт
  {
    const s = M(0x3f4c47),
      sh = VM(),
      pt = M(0x111416),
      hr = M(0x020303, { side: THREE.DoubleSide }),
      { g, head, u } = mk("drowned", {
        hy: 1.62,
        sw: 0.24,
        sh: 1.42,
        ar: 0.04,
        al: 0.88,
        am: s,
        hm: s,
        fl: 0.15,
        tilt: 0.25,
      });
    for (const x of [-0.09, 0.09]) add(g, CY(0.075, 0.06, 0.9), pt, x, 0.45, 0);
    const torso = add(g, grime(CY(0.19, 0.22, 0.66, 0, 20, 6), 0x222a26, 0.4), sh, 0, 1.2, 0.03);
    torso.rotation.x = 0.28;
    add(g, SP(0.2), s, 0, 1.42, 0.09, 1.3, 0.45, 0.9);
    add(g, CY(0.055, 0.06, 0.14), s, 0, 1.52, 0.1, 1, 1, 1, 0.5);
    head.parent.position.z = 0.12;
    add(head, SP(0.13, 32, 20), face("drowned", "#6c7d74"), 0, 0, 0, 1.08, 1.2, 1.05);
    blood(head, SP(0.1305, 32, 20), 0, 0, 0, 1.08, 1.2, 1.05);
    gores[gores.length - 1].material = faceG("drowned");
    for (let i = 0; i < 9; i++)
      add(
        head,
        new THREE.BoxGeometry(0.016, 0.4 + Math.random() * 0.15, 0.005),
        hr,
        -0.08 + i * 0.02,
        -0.06,
        0.1 + Math.sin(i) * 0.012,
        1,
        1,
        1,
        -0.15,
        0,
        (i - 4) * 0.05,
      );
    u.mouth = add(head, SP(0.04), blk, 0, -0.1, 0.1, 0.75, 1.6, 0.4);
    add(head, SP(0.06), s, 0, -0.17, 0.02, 1, 1.4, 1);
  }
  // Оператор (только 18+): телефонистка, рот зашит телефонным проводом, провод тянется до пола
  {
    const s = M(0x5a564e),
      dress = VM(),
      cord = M(0x0a0a0a),
      hair = M(0x050403, { side: THREE.DoubleSide }),
      { g, head, u } = mk("operator", {
        hy: 1.66,
        sw: 0.17,
        sh: 1.42,
        ar: 0.025,
        al: 0.8,
        am: s,
        hm: s,
        fl: 0.15,
        tilt: 0.3,
      });
    add(g, grime(rag(CY(0.13, 0.34, 1.2, 1, 24, 8), 1.2, 0.1), 0x1c2230, 0.4), dress, 0, 0.6, 0);
    add(g, grime(CY(0.12, 0.14, 0.4, 0, 18, 6), 0x1c2230, 0.45), dress, 0, 1.3, 0);
    add(g, CY(0.03, 0.035, 0.18), s, 0, 1.53, 0);
    add(head, SP(0.105, 32, 20), face("operator", "#7a756b"), 0, 0, 0, 0.95, 1.2, 1);
    blood(head, SP(0.1055, 32, 20), 0, 0, 0, 0.95, 1.2, 1);
    gores[gores.length - 1].material = faceG("operator");
    // волосы в тугой пучок и гарнитура
    add(head, SP(0.11), hair, 0, 0.035, -0.035, 1, 1.05, 1);
    add(head, SP(0.05), hair, 0, 0.06, -0.12);
    add(
      head,
      new THREE.TorusGeometry(0.115, 0.007, 6, 24, PI),
      cord,
      0,
      0.01,
      0,
      1,
      1.1,
      1,
      0,
      PI / 2,
      0,
    );
    add(head, SP(0.03), cord, 0.11, 0, 0, 0.5, 1, 1);
    // провод стежками через рот и вниз до пола
    for (let i = 0; i < 6; i++)
      add(
        head,
        new THREE.TorusGeometry(0.012, 0.0028, 5, 10),
        cord,
        -0.03 + i * 0.012,
        -0.065,
        0.098,
        1,
        1.6,
        1,
      );
    u.mouth = add(head, SP(0.02), blk, 0, -0.065, 0.09, 2, 0.4, 0.4);
    for (let i = 0; i < 26; i++) {
      const y = -0.1 - i * 0.062,
        a = i * 1.1;
      add(
        head,
        new THREE.TorusGeometry(0.022, 0.003, 5, 10),
        cord,
        Math.sin(a) * 0.01,
        y,
        0.11 + i * 0.006,
        1,
        1,
        1,
        PI / 2,
        0,
        0,
      );
    }
  }
  root.set = (k) => {
    if (!T[k]) {
      const l = gk();
      k = l[rnd(l.length)];
    }
    for (const n in T) T[n].g.visible = n == k;
    root.userData = T[k].u;
    root.hy = T[k].hy;
    root.kind = k;
    T[k].u.hj.rotation.set(0, 0, T[k].u.tilt);
    // кровь только в режиме 18+
    for (const m of gores) m.visible = S.diff == "hard";
    return k;
  };
  // дёргается рывками, как на плохой плёнке: голова щёлкает, пальцы дрожат
  let jt = 0;
  root.twitch = (dt) => {
    const u = root.userData;
    if (!u || !u.hj) return;
    jt -= dt;
    if (jt < 0) {
      jt = 0.08 + Math.random() * (Math.random() < 0.3 ? 0.9 : 0.25);
      const big = Math.random() < 0.18;
      u.hj.rotation.set(
        (Math.random() - 0.5) * (big ? 0.7 : 0.16),
        (Math.random() - 0.5) * (big ? 0.6 : 0.12),
        u.tilt + (Math.random() - 0.5) * (big ? 1.1 : 0.2),
      );
      u.al.f.rotation.x = (Math.random() - 0.5) * 0.4;
      u.ar.f.rotation.x = (Math.random() - 0.5) * 0.4;
    }
  };
  root.set("bride");
  return root;
}
