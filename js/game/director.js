"use strict";
// Режиссёр страха: тени, бег, испуги в комнатах, холод
/* ---------- режиссёр страха ---------- */
let nof = 0,
  sh = null,
  march = null,
  dirT = 8;
function shadow(x, z, o = {}) {
  phantom.set(o.kind);
  phantom.position.set(x, 0, z);
  phantom.rotation.set(0, Math.atan2(P.x - x, P.z - z), 0);
  const u = phantom.userData;
  u.al.rotation.x = u.ar.rotation.x = 0;
  u.head.rotation.set(0.1, 0, 0.22);
  u.mouth.scale.y = 1.5;
  phantom.visible = true;
  sh = { t: 0, s: 0, ttl: 6, hold: 0.5, ...o };
}
let run = null;
function runTick(dt) {
  if (!run) return;
  run.t += dt;
  const k = run.t / (run.k == "boy" ? 0.9 : 1.6),
    o = lerp(-2.6, 2.6, k);
  phantom.position.set(run.cx + run.px * o, 0, run.cz + run.pz * o);
  phantom.rotation.set(0, Math.atan2(run.px, run.pz), 0);
  phantom.userData.head.rotation.set(0, -0.9, 0.2);
  if (k >= 1) {
    phantom.visible = false;
    run = null;
  }
}
function shadowTick(dt) {
  runTick(dt);
  if (!sh) return;
  sh.t += dt;
  const x = phantom.position.x,
    z = phantom.position.z;
  if (sh.behind || sh.face) phantom.rotation.y = Math.atan2(P.x - x, P.z - z);
  if (inView(x, z, 0.7)) {
    if (!sh.s && !sh.behind) {
      Snd.hit();
      Snd.stinger();
      Snd.noise(0.8, 0.3, "highpass", 2500, 6000, 0.6, null, 0, 0.002);
      fx.fear = 0.9;
    }
    sh.s += dt;
  }
  if (sh.behind && (sh.s > 0.06 || sh.t > sh.ttl)) {
    const a = Math.atan2(-(x - P.x), -(z - P.z));
    P.yaw = a;
    phantom.visible = false;
    sh = null;
    lunge("guest");
    return;
  }
  if (sh.s > sh.hold || sh.t > sh.ttl || (Math.hypot(x - P.x, z - P.z) < 2.2 && !sh.behind)) {
    phantom.visible = false;
    if (sh.s > 0) blackout = 0.9;
    const e = sh.end;
    sh = null;
    e && e();
  }
}
function flashFace() {
  if (!opt.flash) return Snd.whisper(1, 0.8);
  const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)];
  phantom.set();
  phantom.position.set(P.x + f[0] * 1.05, P.h - phantom.hy, P.z + f[1] * 1.05);
  phantom.rotation.set(0.1, Math.atan2(-f[0], -f[1]), 0);
  phantom.userData.mouth.scale.y = 4;
  phantom.visible = true;
  fx.fear = 1;
  jl.position.set(P.x + f[0] * 0.4, P.h, P.z + f[1] * 0.4);
  jl.intensity = 16;
  buzz(80);
  Snd.hit();
  Snd.stinger();
  Snd.noise(1, 0.25, "highpass", 2000, 6000, 0.6, null, 0, 0.002);
  later(0.15, () => {
    phantom.visible = false;
    jl.intensity = 0;
  });
}
function director(dt) {
  if (
    S.intro < 2 ||
    over ||
    P.hide ||
    sh ||
    run ||
    guy.visible ||
    nof ||
    G.st == "chase" ||
    V.st == "rush" ||
    ph.on
  )
    return;
  dirT -= dt;
  if (dirT > 0) return;
  const D = DIFF[S.diff];
  dirT = (9 + Math.random() * 12) * D.sc;
  const bx = Math.sin(P.yaw),
    bz = Math.cos(P.yaw),
    ls = S.time - (S.ev.lastL || 0),
    b = fl() == "b";
  const a = [
    () => {
      Snd.whisper(-1, 0.7);
      later(0.9, () => Snd.whisper(1, 0.7));
    },
    () => {
      for (let i = 0; i < 7; i++)
        later(i * 0.21, () =>
          Snd.heavy({ x: P.x + bx * (9 - i * 1.15), z: P.z + bz * (9 - i * 1.15) }),
        );
      later(1.5, () => Snd.breath({ x: P.x + bx * 0.7, z: P.z + bz * 0.7 }));
    },
    () => Snd.laugh({ x: P.x + bx * 5 + bz * 3, z: P.z + bz * 5 - bx * 3 }, 0.6),
    () => {
      Snd.slam({ x: P.x + (Math.random() - 0.5) * 16, z: P.z + (Math.random() - 0.5) * 16 });
      later(0.6, () => Snd.scrape({ x: P.x - bx * 6, z: P.z - bz * 6 }, 0.5));
    },
    () => {
      let d = 0;
      for (; d < 13; d += 0.5)
        if (!los(P.x, P.z, P.x - bx * (d + 0.5), P.z - bz * (d + 0.5))) break;
      if (d > 6.5) shadow(P.x - bx * (d - 0.6), P.z - bz * (d - 0.6), { ttl: 1.6, hold: 0.8 });
      else Snd.growl({ x: P.x + bx * 2, z: P.z + bz * 2 }, 0.6);
    },
    () => {
      const q = World.doors.filter(
        (d) => !isLocked(d) && Math.hypot(d.pos.x - P.x, d.pos.z - P.z) < 7,
      )[0];
      if (q) {
        if (q.want) {
          q.want = 0;
          q.slam = 1;
          q.hold = T + 2.5;
          Snd.slam(q.pos);
        } else {
          for (let i = 0; i < 4; i++) later(i * 0.17, () => Snd.locked(q.pos));
          later(1.1, () => {
            if (!q.want) {
              q.want = 1;
              Snd.creak(0.4, q.pos);
            }
          });
        }
      } else Snd.whisper(1, 0.8);
    },
    () => {
      Snd.glass({ x: P.x - bx * 3, z: P.z - bz * 3 });
      blackout = 1.8;
      later(0.5, () => Snd.growl({ x: P.x + bx, z: P.z + bz }, 0.7));
    },
    () => {
      let d = 0;
      for (; d < 11; d += 0.5)
        if (!los(P.x, P.z, P.x - bx * (d + 0.5), P.z - bz * (d + 0.5))) break;
      if (d < 4.5 || sh) return Snd.laugh({ x: P.x - bx * 4, z: P.z - bz * 4 }, 0.6);
      run = {
        t: 0,
        cx: P.x - bx * d * 0.75,
        cz: P.z - bz * d * 0.75,
        px: bz,
        pz: -bx,
        k: ["boy", "bride", "drowned"][rnd(3)],
      };
      phantom.set(run.k);
      phantom.visible = true;
      Snd.laugh({ x: run.cx, z: run.cz }, 0.9);
      Snd.scrape({ x: run.cx, z: run.cz }, 0.7);
      later(0.25, () => {
        Snd.hit();
        fx.fear = 0.8;
      });
    },
    () => {
      for (const p of [World.phone, World.phone13]) Snd.ring(p, 0.5);
      later(2.5, () => toast("Во всём отеле звонят телефоны"));
      // 18+: на звонок приходит Оператор
      if (S.diff == "hard")
        later(3.5, () => {
          let d = 0;
          for (; d < 10; d += 0.5)
            if (!los(P.x, P.z, P.x + bx * (d + 0.5), P.z + bz * (d + 0.5))) break;
          if (d > 3 && !sh && !run)
            shadow(P.x + bx * (d - 0.4), P.z + bz * (d - 0.4), {
              kind: "operator",
              behind: 1,
              ttl: 6,
            });
        });
    },
  ];
  for (const i of D.story)
    if (!S.ev["st" + i] && STORY[i][0]()) {
      S.ev["st" + i] = 1;
      sms(STORY[i][1], S.diff == "hard" && i % 2 == 0);
      if (S.diff == "hard")
        later(5.5, () =>
          Snd.line(["v14", "v15", "v16", "v17"][rnd(4)], { x: P.x - bx * 3, z: P.z - bz * 3 }, 1),
        );
      return;
    }
  if (S.diff == "hard")
    for (let i = 0; i < VMAIL.length; i++)
      if (!S.ev["vm" + i] && VMAIL[i][0]()) {
        S.ev["vm" + i] = 1;
        voicemail(i);
        return;
      }
  if (ls > D.lt && Math.random() < D.lp) {
    Snd.riser(1.4);
    later(1.4, () => {
      if (mode == "play" && !over && !P.hide) {
        S.ev.lastL = S.time;
        Math.random() < (S.diff == "easy" ? 0.6 : 0.35) ? flashFace() : lunge();
      }
    });
    return;
  }
  if (!S.ev.s2 && S.power && !b) {
    S.ev.s2 = 1;
    sms("Я тебя вижу.", 1);
    return;
  }
  if (!S.ev.s3 && b && S.vn > 0) {
    S.ev.s3 = 1;
    sms("Нас двое");
    return;
  }
  let i = rnd(a.length);
  if (i == dirT.l) i = (i + 1) % a.length;
  a[i]();
}
// номер 12: дверь захлопывается, гаснет фонарь, на потолке кто-то есть
function scareRoom() {
  later(0.7, () => {
    for (const d of World.doors)
      if (/^d12/.test(d.id)) {
        d.want = 0;
        d.slam = 1;
      }
    jam = T + 11;
    Snd.slam(World.doors[1].pos);
    toast("Дверь захлопнулась");
    later(1.6, () => {
      nof = 1;
      Snd.off();
      blackout = 6;
    });
    later(2.6, () => Snd.sob({ x: 15, z: 12 }, 0.8));
    later(5, () => Snd.scrape({ x: 15, z: 11 }, 0.6, 1.6));
    later(3.4, () => Snd.line("h8", null, 1));
    later(6.8, () => {
      nof = 0;
      Snd.click();
      phantom.set("bride");
      const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)];
      let d = 1;
      for (; d < 3.2; d += 0.2)
        if (
          World.grid[Math.floor(P.z + f[1] * (d + 0.5))]?.[Math.floor(P.x + f[0] * (d + 0.5))] !== 0
        )
          break;
      phantom.position.set(P.x + f[0] * d, 3, P.z + f[1] * d);
      phantom.rotation.set(0, Math.atan2(-f[0], -f[1]), PI);
      phantom.userData.head.rotation.set(0.5, 0, 0.4);
      phantom.visible = true;
      Snd.hit();
      toast("");
      later(1.3, () => {
        phantom.visible = false;
        lunge("bride");
        later(0.9, () => {
          jam = 0;
          Snd.creak(0.5, World.doors[1].pos);
          World.doors[1].want = 1;
          later(1, () => pcall("v3", "«Это не я. Слышишь? Это не я»"));
        });
      });
    });
  });
}
// кухня: радио, кастрюли, куклы вокруг стола
function scareKitchen() {
  later(0.8, () => Snd.statik({ x: 4.5, z: 22 }, 0.8, 3));
  later(2.6, () => {
    Snd.clang({ x: 8.4, z: 23 });
    nof = 1;
    Snd.riser(1.8);
    later(1.9, () => {
      const pts = [
        [6.3, 21.6],
        [10.9, 21.5],
        [10.6, 24.9],
        [6.4, 24.8],
      ]
        .filter((p) => Math.hypot(p[0] - P.x, p[1] - P.z) > 1.1)
        .slice(0, 3);
      pts.forEach((p, i) => {
        const q = dolls[6 + i];
        putDoll(q, p[0], p[1], Math.atan2(P.x - p[0], P.z - p[1]), i * 7 + 3);
        q.m.reach();
      });
      nof = 0;
      Snd.hit();
      Snd.laugh({ x: 8, z: 20 }, 0.7);
      later(1.9, () => {
        nof = 1;
        Snd.off();
        later(0.8, () => {
          for (const q of dolls) if (q.b) homeDoll(q);
          nof = 0;
          Snd.click();
          pcall("v4", "«Куклы двигаются. Не отводи от них глаз»");
        });
      });
    });
  });
}
// начало
function cold() {
  S.intro = 0;
  P.flash = false;
  later(0.5, () => {
    Snd.slam(World.front);
    toast("Дверь захлопнулась за спиной");
  });
  later(1.6, () => {
    for (let i = 0; i < 3; i++) later(i * 0.28, () => Snd.locked(World.front));
  });
  later(3.6, () => {
    blackout = 0.35;
    Snd.noise(0.5, 0.1, "lowpass", 700, 120);
    later(0.35, () => {
      phantom.set("boy");
      phantom.position.set(22, 0, 22.4);
      phantom.rotation.set(0, 0, 0);
      const u = phantom.userData;
      u.head.rotation.set(0.1, 0, 0.35);
      u.al.rotation.x = u.ar.rotation.x = 0;
      u.mouth.scale.y = 2;
      phantom.visible = true;
      Snd.hit();
      fx.fear = 0.7;
      later(0.75, () => {
        blackout = 0.4;
        later(0.2, () => {
          phantom.visible = false;
          Snd.breath({ x: 22, z: 27 });
        });
      });
    });
  });
  const q = dolls[9];
  putDoll(q, 21.6, 15.6, 0, 5);
  later(0.8, () => {
    $("tut").classList.add("on");
    later(10, () => $("tut").classList.remove("on"));
  });
  later(7.5, () => {
    ph.on = 1;
    ph.ring = 1;
    ph.wait = ph.w1 = ph.w2 = 0;
    buzz([400, 200, 400, 200, 400]);
    ph.t = 0;
    ph.rt = 0;
    phDraw("call");
  });
  doll0 = q;
}
let doll0 = null,
  d0t = 0;
function coldTick(dt) {
  if (S.intro != 0 || !doll0) return;
  const q = doll0;
  if (inView(q.x, q.z, 0.45)) d0t = 0;
  else if ((d0t += dt) > 0.35) {
    d0t = 0;
    const d = Math.hypot(P.x - q.x, P.z - q.z);
    if (d > 3.6) {
      const p = path(q.x, q.z, P.x, P.z);
      if (p && p.length > 2) {
        const n = p[Math.min(p.length - 3, 3)];
        putDoll(q, n[0], n[1], Math.atan2(P.x - n[0], P.z - n[1]), rnd(99));
        Snd.wood(q);
      }
    }
  }
}
