"use strict";
// Телефон в руке: экран, СМС, селфи, звонки
/* ---------- телефон в руке ---------- */
const ph = { g: new THREE.Group(), k: 0, on: 0, ring: 0, cv: document.createElement("canvas") };
ph.cv.width = 256;
ph.cv.height = 512;
ph.tx = new THREE.CanvasTexture(ph.cv);
ph.tx.encoding = THREE.sRGBEncoding;
ph.m = new THREE.MeshBasicMaterial({ map: ph.tx, fog: false });
{
  const mc = (a, b, c) =>
      new THREE.MeshMatcapMaterial({
        fog: false,
        matcap: Tex.T(
          Tex.cv(128, 128, (g) => {
            const q = g.createRadialGradient(74, 48, 4, 64, 66, 66);
            q.addColorStop(0, a);
            q.addColorStop(0.55, b);
            q.addColorStop(1, c);
            g.fillStyle = q;
            g.fillRect(0, 0, 128, 128);
          }),
        ),
      }),
    sk = mc("#a8806a", "#5d3f33", "#140b09"),
    nl = mc("#c9a698", "#8a6458", "#2a1a16"),
    cl = mc("#2b303a", "#14171d", "#040506"),
    bk = mc("#3a3d44", "#0c0d10", "#020203");
  const a = (g, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, p = ph.g) => {
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      o.scale.set(sx, sy, sz);
      p.add(o);
      return o;
    },
    bone = (m, x0, y0, z0, x1, y1, z1, r0, r1) => {
      const A = new V3(x0, y0, z0),
        B = new V3(x1, y1, z1),
        d = B.clone().sub(A),
        o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 14), m);
      o.position.copy(A).add(B).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
      ph.g.add(o);
      for (const [q, r] of [
        [A, r0],
        [B, r1],
      ]) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m);
        s.position.copy(q);
        ph.g.add(s);
      }
    };
  a(new THREE.BoxGeometry(0.078, 0.158, 0.009), bk, 0, 0, 0);
  ph.s = a(new THREE.PlaneGeometry(0.07, 0.146), ph.m, 0, 0, 0.0052);
  a(new THREE.SphereGeometry(0.04, 22, 16), sk, 0.008, -0.062, -0.026, 0, 0, 0.1, 1.05, 1.35, 0.55);
  for (let i = 0; i < 4; i++) {
    const y = -0.052 + i * 0.0225,
      r = [0.0086, 0.0096, 0.01, 0.0094][i],
      e = [-0.029, -0.024, -0.0225, -0.026][i];
    bone(sk, 0.004, y - 0.012, -0.03, -0.037, y - 0.003, -0.022, r * 1.1, r);
    bone(sk, -0.037, y - 0.003, -0.022, -0.0455, y, -0.002, r, r * 0.96);
    bone(sk, -0.0455, y, -0.002, e - 0.006, y + 0.001, 0.0115, r * 0.96, r * 0.8);
    a(
      new THREE.SphereGeometry(r * 0.62, 12, 8),
      nl,
      e - 0.004,
      y + 0.0015,
      0.0178,
      0,
      0,
      0,
      1.25,
      0.85,
      0.5,
    );
  }
  bone(sk, 0.03, -0.085, -0.02, 0.05, -0.05, -0.004, 0.019, 0.0145);
  bone(sk, 0.05, -0.05, -0.004, 0.04, -0.012, 0.0105, 0.0145, 0.0115);
  a(
    new THREE.SphereGeometry(0.0085, 12, 8),
    nl,
    0.039,
    -0.009,
    0.0195,
    0.2,
    0,
    0.25,
    0.9,
    1.25,
    0.45,
  );
  bone(sk, 0.012, -0.1, -0.026, 0.034, -0.17, -0.028, 0.029, 0.026);
  bone(cl, 0.03, -0.155, -0.028, 0.085, -0.36, -0.04, 0.037, 0.05);
  ph.l = new THREE.PointLight(0x9fc4ff, 0, 1.6, 2);
  ph.l.position.set(0, 0, 0.12);
  ph.g.add(ph.l);
  ph.g.visible = false;
  cam.add(ph.g);
}
const rtP = new THREE.WebGLRenderTarget(256, 384, {});
const cam2 = new THREE.PerspectiveCamera(62, 256 / 384, 0.1, 40);
function phDraw(kind, a = "", b = "") {
  ph.s.material = ph.m;
  const g = ph.cv.getContext("2d"),
    c = (t, y, f, col = "#fff") => {
      g.font = f;
      g.fillStyle = col;
      g.textAlign = "center";
      g.fillText(t, 128, y);
    };
  const q = g.createLinearGradient(0, 0, 0, 512);
  q.addColorStop(0, "#101a26");
  q.addColorStop(1, "#040608");
  g.fillStyle = q;
  g.fillRect(0, 0, 256, 512);
  c("03:13", 30, "600 20px system-ui");
  if (kind == "vm") {
    c("Голосовое", 120, "600 30px system-ui");
    c(a, 160, "20px system-ui", "#9fb0c4");
    c("03:13", 196, "18px system-ui", "#6f8094");
    g.strokeStyle = "#c9524a";
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 20; x < 236; x += 4) g.lineTo(x, 300 + Math.sin(x * 0.5) * Math.random() * 30);
    g.stroke();
  } else if (kind == "call") {
    // 18+: на долю секунды вместо «Вера» на экране «Хозяин»
    c(S.diff == "hard" && Math.random() < 0.2 ? "Хозяин" : "Вера", 150, "600 46px system-ui");
    c("пропала 9 лет назад", 186, "18px system-ui", "#9fb0c4");
    c(b || "входящий звонок", 224, "20px system-ui", "#c9d6e6");
    for (const [x, col] of [
      [66, "#d23b30"],
      [190, "#35b35a"],
    ]) {
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, 420, 36, 0, 7);
      g.fill();
      g.strokeStyle = "#fff";
      g.lineWidth = 7;
      g.lineCap = "round";
      g.beginPath();
      g.arc(x, 428, 15, PI * 1.15, PI * 1.85);
      g.stroke();
    }
  } else if (kind == "talk") {
    c(S.diff == "hard" && Math.random() < 0.06 ? "Хозяин" : "Вера", 150, "600 46px system-ui");
    c("00:" + String(a).padStart(2, "0"), 190, "24px system-ui", "#9fb0c4");
    g.strokeStyle = "#8fb8e6";
    g.lineWidth = 3;
    g.beginPath();
    for (let x = 20; x < 236; x += 4)
      g.lineTo(x, 300 + Math.sin(x * 0.3 + T * 20) * Math.random() * 28);
    g.stroke();
  } else {
    c("Вера", 74, "600 26px system-ui");
    const L = [];
    for (const para of a.split("\n")) {
      let ln = "";
      for (const w of para.split(" ")) {
        if ((ln + " " + w).trim().length > 17 && ln) {
          L.push(ln);
          ln = w;
        } else ln = (ln + " " + w).trim();
      }
      L.push(ln);
    }
    g.fillStyle = "#26374c";
    g.beginPath();
    g.roundRect
      ? g.roundRect(18, 110, 220, 34 + L.length * 30, 18)
      : g.rect(18, 110, 220, 34 + L.length * 30);
    g.fill();
    L.forEach((l, i) => c(l, 143 + i * 30, "22px system-ui"));
  }
  ph.tx.needsUpdate = true;
}
// 18+: голосовое сообщение от того, кому ты звонил
let vmA = null;
function voicemail(i) {
  if (mode != "play") return;
  const [, who, txt] = VMAIL[i];
  ph.on = 1;
  ph.ear = 1;
  ph.sec = 0;
  ph.t = T + 9;
  phDraw("vm", who);
  Snd.statik(null, 0.35, 8);
  buzz([200, 100, 200]);
  toast("Голосовое. " + who + ": «" + txt + "»");
  toastT = T + 9;
  try {
    vmA?.pause();
    vmA = new Audio("voice/vm" + i + ".mp3");
    vmA.volume = Math.max(0, Math.min(1, (window.VVOL ?? 1) * 0.9 * (Snd.vol ?? 1)));
    vmA.play().catch(() => {});
  } catch (e) {}
  later(9, () => {
    if (ph.ear && over != "say") phoneOff();
  });
}
function phoneOff() {
  ph.on = 0;
  ph.ring = 0;
  ph.ear = 0;
}
function sms(txt, photoAfter) {
  if (mode != "play") return;
  ph.on = 1;
  ph.ear = 0;
  ph.t = T + (photoAfter ? 3 : 6);
  toast("Вера: «" + txt.replace(/\n/g, " ") + "»");
  toastT = T + 6;
  phDraw("sms", txt);
  Snd.noise(0.5, 0.3, "lowpass", 160, 150, 1);
  Snd.tone(0.2, 0.1, "sine", 880, 880);
  Snd.tone(0.2, 0.14, "sine", 1175, 1175, null, 0.12);
  if (photoAfter) later(2.6, selfie);
}
// снимок твоей спины прямо сейчас
function selfie() {
  if (mode != "play") return phoneOff();
  const bx = Math.sin(P.yaw),
    bz = Math.cos(P.yaw);
  let d = 0.6;
  for (; d < 3.4; d += 0.2)
    if (World.grid[Math.floor(P.z + bz * (d + 0.35))]?.[Math.floor(P.x + bx * (d + 0.35))] !== 0)
      break;
  cam2.position.set(P.x + bx * d, 2.05, P.z + bz * d);
  cam2.lookAt(P.x, 1.35, P.z);
  const m = selfM;
  m.position.set(P.x, 0, P.z);
  m.rotation.y = P.yaw + PI;
  m.visible = true;
  ph.g.visible = false;
  const pv = phantom.visible;
  phantom.set("bride");
  phantom.visible = true;
  phantom.position.set(
    P.x + bx * Math.min(0.9, d - 0.5) + bz * 0.45,
    0,
    P.z + bz * Math.min(0.9, d - 0.5) - bx * 0.45,
  );
  phantom.rotation.set(0, Math.atan2(P.x - phantom.position.x, P.z - phantom.position.z), 0);
  const k = fill.intensity;
  fill.position.copy(cam2.position);
  fill.intensity = 9;
  R.setRenderTarget(rtP);
  R.render(scene, cam2);
  R.setRenderTarget(null);
  fill.intensity = k;
  m.visible = false;
  phantom.visible = pv;
  ph.g.visible = true;
  ph.s.material = ph.pm;
  ph.on = 1;
  ph.t = T + 4.2;
  Snd.soft();
  Snd.whisper(1, 0.5);
  later(3.4, () => {
    phoneOff();
    shadow(P.x + Math.sin(P.yaw) * 1.5, P.z + Math.cos(P.yaw) * 1.5, { behind: 1 });
  });
}
ph.pm = new THREE.MeshBasicMaterial({
  map: rtP.texture,
  color: new THREE.Color(5, 5, 5),
  fog: false,
});
const selfM = (() => {
  const g = new THREE.Group(),
    a = (q, c, x, y, z) => {
      const o = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
      o.position.set(x, y, z);
      g.add(o);
      return o;
    };
  a(new THREE.CylinderGeometry(0.2, 0.17, 0.62, 16), 0x0b1018, 0, 1.16, 0).scale.z = 0.65;
  a(new THREE.SphereGeometry(0.2, 16, 10), 0x0b1018, 0, 1.42, 0).scale.set(1.1, 0.45, 0.65);
  a(new THREE.SphereGeometry(0.11, 18, 14), 0x120a06, 0, 1.66, 0).scale.y = 1.25;
  for (const s of [-1, 1]) {
    a(new THREE.CylinderGeometry(0.08, 0.06, 0.88, 12), 0x07080a, s * 0.09, 0.44, 0);
    a(new THREE.CylinderGeometry(0.05, 0.045, 0.6, 10), 0x0b1018, s * 0.24, 1.14, 0);
  }
  g.visible = false;
  scene.add(g);
  return g;
})();
function phoneTick(dt) {
  if (ph.on && ph.t && T > ph.t && !ph.ring && (!ph.ear || over != "say")) phoneOff();
  ph.k = lerp(ph.k, ph.on ? 1 : 0, Math.min(1, dt * 6));
  ph.g.visible =
    ph.k > 0.02 &&
    mode != "jump" &&
    mode != "menu" &&
    mode != "dead" &&
    mode != "end" &&
    mode != "reveal";
  const e = (ph.e = lerp(ph.e || 0, ph.ear ? 1 : 0, Math.min(1, dt * 4))),
    p = cam.aspect < 1 ? 0.6 : 1;
  ph.g.position.set(
    lerp(0.075 * p, 0.15 * p, e),
    lerp(-0.4, -0.035, ph.k) + (ph.ring ? Math.sin(T * 70) * 0.0012 : 0) - e * 0.03,
    -0.3,
  );
  ph.g.rotation.set(-0.12, -0.22 - e * 0.35, 0.05 + e * 0.12);
  ph.l.intensity = ph.k * 0.14;
  if (ph.ring) {
    ph.rt = (ph.rt || 0) - dt;
    if (ph.rt < 0) {
      ph.rt = 2.6;
      Snd.mob();
      if (!ph.ear) phDraw("call");
    }
  }
  if (ph.ear && (ph.dt = (ph.dt || 0) + dt) > 0.12) {
    ph.dt = 0;
    ph.sec = (ph.sec || 0) + 0.12;
    phDraw("talk", Math.floor(ph.sec));
  }
}
function pcall(i, txt, t = 4.4) {
  if (mode != "play") return;
  ph.on = 1;
  ph.ring = 0;
  ph.ear = 1;
  ph.sec = 0;
  ph.t = T + t + 0.6;
  Snd.line(i);
  toast(txt);
  toastT = T + t;
  later(t, () => {
    if (ph.ear && over != "say") phoneOff();
  });
}
/* ---------- обманки ---------- */
let fk = {};
function fakes(dt) {
  if (S.intro < 2) return;
  const k = zk(P.x, P.z);
  // Лёха стоит спиной в конце коридора
  if (!S.ev.guy && S.fuse == 1 && !nof && T > jam && k == "c1" && !guy.visible && !sh) {
    const x = P.x > 16 ? 5.2 : P.x > 9 ? 3.2 : 24;
    guy.position.set(x, 0, 15.7);
    guy.rotation.y = x < P.x ? -PI / 2 : PI / 2;
    guy.visible = true;
    fk.g = 0;
  }
  if (guy.visible && !S.ev.guy) {
    const d = Math.hypot(guy.position.x - P.x, guy.position.z - P.z),
      u = guy.userData;
    u.head.rotation.set(0.25, 0, Math.sin(T * 9) * 0.03);
    u.al.rotation.x = u.ar.rotation.x = -0.35;
    u.al.e.rotation.x = u.ar.e.rotation.x = -1.5;
    fk.b = (fk.b || 0) - dt;
    if (fk.b < 0) {
      fk.b = 2.4;
      Snd.breath({ x: guy.position.x, z: guy.position.z });
    }
    if (d < 12 && !fk.r && inView(guy.position.x, guy.position.z, 0.6)) {
      fk.r = 1;
      Snd.riser(4.5);
      Snd.growl({ x: guy.position.x, z: guy.position.z }, 0.5);
    }
    if (d < 2.7 || (d < 7 && P.noise > 6 && fk.r)) {
      S.ev.guy = 1;
      guy.rotation.y = Math.atan2(P.x - guy.position.x, P.z - guy.position.z);
      u.al.rotation.set(-2.5, 0, -0.3);
      u.ar.rotation.set(-2.5, 0, 0.3);
      u.al.e.rotation.x = u.ar.e.rotation.x = -0.7;
      P.yaw = Math.atan2(-(guy.position.x - P.x), -(guy.position.z - P.z));
      fx.fear = 0.8;
      if (!Snd.has("l0"))
        for (const f of [330, 352])
          Snd.voice({
            v: 0.9,
            len: 0.9,
            f0: f,
            f1: f * 1.25,
            vib: 11,
            vd: 0.05,
            form: [760, 1250, 2600],
            att: 0.02,
          });
      Snd.tone(0.5, 0.4, "sine", 90, 40);
      later(0.75, meetGuy);
    }
  }
  if (
    guy.visible &&
    S.ev.guy == 2 &&
    !inView(guy.position.x, guy.position.z, 0.2) &&
    Math.hypot(guy.position.x - P.x, guy.position.z - P.z) > 5
  )
    guy.visible = false;
  // вешалка в кабинете: просто вешалка
  World.racks.forEach(([x, z], i) => {
    const d = Math.hypot(x - P.x, z - P.z);
    if (!S.ev["rk" + i] && d < 5.5 && inView(x, z, 0.75)) {
      S.ev["rk" + i] = 1;
      Snd.hit();
      Snd.riser(1.6);
      fx.fear = 0.5;
    } else if (S.ev["rk" + i] == 1 && d < 1.9) {
      S.ev["rk" + i] = 2;
      toast("Вешалка. Просто вешалка.");
    }
  });
  // вешалка, которая уходит
  if (S.sh2 && !S.ev.wr && k == "c1" && !sh) {
    const x = P.x > 24 ? 12.5 : 36.5;
    S.ev.wr = 1;
    rackM.position.set(x, 0, 15.5);
    rackM.rotation.y = 1;
    rackM.visible = true;
  }
  if (rackM.visible) {
    const x = rackM.position.x,
      d = Math.hypot(x - P.x, 15.5 - P.z),
      v = inView(x, 15.5, 0.5);
    if (v && d < 9) fk.w = 1;
    if (d < 2.2 && !fk.t) {
      fk.t = 1;
      toast("Ещё одна вешалка");
    }
    if ((fk.w && !v && d < 14) || (k != "c1" && fk.w)) {
      rackM.visible = false;
      later(0.7, () => {
        for (let i = 0; i < 5; i++)
          later(i * 0.42, () => Snd.heavy({ x: x + ((P.x - x) * 0.3 * i) / 4, z: 15.5 }));
      });
      later(3.4, () => toast("Вешалки больше нет"));
    }
  }
  if (
    S.k13 &&
    !S.ev.guyd &&
    k == "ball" &&
    dolls[2].home &&
    inView(dolls[2].x, dolls[2].z, 0.8) &&
    Math.hypot(dolls[2].x - P.x, dolls[2].z - P.z) < 7
  ) {
    S.ev.guyd = 1;
    toast("На третьей кукле толстовка Лёхи");
    Snd.soft();
  }
}
function meetGuy() {
  if (mode != "play") return;
  Snd.line("l0", guy.position);
  const n = "Лёха, курьер";
  say(
    n,
    "А-А-А! Фу, живой! Я Лёха, пиццу привёз. Тут какой-то длинный в шляпе моё имя спрашивал.",
    [["Ты ему сказал?", b]],
  );
  function b() {
    Snd.line("l1", guy.position);
    say(n, "Ну да, а что? На, держи батарейку и соль.", [
      [
        "Спасибо",
        () => {
          endSay();
          S.cells++;
          S.salt++;
          S.ev.guy = 2;
          const u = guy.userData;
          u.al.rotation.set(-0.2, 0, -0.05);
          u.ar.rotation.set(-0.2, 0, 0.05);
          hud();
          save();
          toast("Получено: батарейка и соль");
        },
      ],
    ]);
  }
}
