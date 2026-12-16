"use strict";
// Весь звук синтезируется на лету
const Snd = (() => {
  let ac,
    out,
    wet,
    dist,
    riseG,
    drone,
    vol = 0.8,
    noiseB,
    ear = { x: 0, z: 0, yaw: 0 },
    chaseG,
    chaseOn = 0;
  function init() {
    if (ac) {
      ac.resume?.();
      return;
    }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      return;
    }
    out = ac.createGain();
    out.gain.value = vol;
    const cp = ac.createDynamicsCompressor();
    out.connect(cp).connect(ac.destination);
    const n = ac.sampleRate * 2;
    noiseB = ac.createBuffer(1, n, ac.sampleRate);
    const d = noiseB.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const ir = ac.createBuffer(2, ac.sampleRate * 2.6, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const b = ir.getChannelData(c);
      for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / b.length) ** 3.2;
    }
    const cv = ac.createConvolver();
    cv.buffer = ir;
    wet = ac.createGain();
    wet.gain.value = 0.5;
    wet.connect(cv).connect(out);
    dist = ac.createWaveShaper();
    {
      const c = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) {
        const x = i / 512 - 1;
        c[i] = Math.tanh(x * 5);
      }
      dist.curve = c;
      const dg = ac.createGain();
      dg.gain.value = 0.5;
      dist.connect(dg);
      dg.connect(out);
      dg.connect(wet);
    }
    riseG = ac.createGain();
    riseG.gain.value = 0;
    riseG.connect(out);
    riseG.connect(wet);
    for (const f of [311, 329.6, 349.2, 370, 392, 415.3, 440.5]) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        l = ac.createOscillator(),
        lg = ac.createGain();
      o.type = "sawtooth";
      o.frequency.value = f;
      l.frequency.value = 4.5 + Math.random() * 2.5;
      lg.gain.value = f * 0.012;
      l.connect(lg).connect(o.frequency);
      g.gain.value = 0.022;
      o.connect(g).connect(riseG);
      o.start();
      l.start();
    }
    drone = ac.createGain();
    drone.gain.value = 0.0;
    drone.connect(out);
    for (const [f, v, t] of [
      [41.2, 0.3, "sine"],
      [43.6, 0.22, "sine"],
      [61.7, 0.1, "triangle"],
      [87.3, 0.03, "sawtooth"],
    ]) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        l = ac.createOscillator(),
        lg = ac.createGain();
      o.type = t;
      o.frequency.value = f;
      g.gain.value = v;
      l.frequency.value = 0.04 + Math.random() * 0.09;
      lg.gain.value = v * 0.5;
      l.connect(lg).connect(g.gain);
      o.connect(g).connect(drone);
      o.start();
      l.start();
    }
    const w = ac.createBufferSource(),
      wf = ac.createBiquadFilter(),
      wg = ac.createGain(),
      wl = ac.createOscillator(),
      wlg = ac.createGain();
    w.buffer = noiseB;
    w.loop = true;
    wf.type = "bandpass";
    wf.frequency.value = 320;
    wf.Q.value = 2.2;
    wg.gain.value = 0.09;
    wl.frequency.value = 0.07;
    wlg.gain.value = 170;
    wl.connect(wlg).connect(wf.frequency);
    w.connect(wf).connect(wg).connect(drone);
    w.start();
    wl.start();
    chaseG = ac.createGain();
    chaseG.gain.value = 0;
    chaseG.connect(out);
    for (const f of [58.3, 61.7, 116.5, 123.5]) {
      const o = ac.createOscillator(),
        fl = ac.createBiquadFilter(),
        g = ac.createGain();
      o.type = "sawtooth";
      o.frequency.value = f;
      fl.type = "lowpass";
      fl.frequency.value = 420;
      g.gain.value = 0.07;
      const t = ac.createOscillator(),
        tg = ac.createGain();
      t.type = "square";
      t.frequency.value = 2.3;
      tg.gain.value = 0.05;
      t.connect(tg).connect(g.gain);
      t.start();
      o.connect(fl).connect(g).connect(chaseG);
      o.start();
    }
  }
  function place(v, pos, range = 14) {
    const g = ac.createGain();
    let k = v,
      p = 0;
    if (pos) {
      const dx = pos.x - ear.x,
        dz = pos.z - ear.z,
        d = Math.hypot(dx, dz);
      k = v * Math.max(0, 1 - d / range) ** 1.5;
      p = d > 0.3 ? ((dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / d) * 0.8 : 0;
    }
    g.gain.value = k;
    const s = ac.createStereoPanner ? ac.createStereoPanner() : null;
    if (s) {
      s.pan.value = Math.max(-1, Math.min(1, p));
      g.connect(s);
      s.connect(out);
      s.connect(wet);
    } else {
      g.connect(out);
      g.connect(wet);
    }
    return g;
  }
  function noise(v, len, type, f0, f1, q = 1, pos, delay = 0, att = 0.004, range) {
    if (!ac) return;
    const t = ac.currentTime + delay,
      s = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = noiseB;
    s.loop = true;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + att);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f)
      .connect(g)
      .connect(place(v, pos, range));
    s.start(t, Math.random());
    s.stop(t + len + 0.05);
  }
  function tone(v, len, type, f0, f1, pos, delay = 0, att = 0.004, range) {
    if (!ac) return;
    const t = ac.currentTime + delay,
      o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + att);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(place(v, pos, range));
    o.start(t);
    o.stop(t + len + 0.05);
  }
  const later2 = (f, t) => setTimeout(f, t);
  const NOTE = [261.6, 293.7, 329.6, 349.2, 392, 440, 493.9];
  const A = {
    init,
    tone,
    noise,
    get ok() {
      return !!ac;
    },
    set vol(v) {
      vol = v;
      if (out) out.gain.value = v;
    },
    ear(x, z, y) {
      ear.x = x;
      ear.z = z;
      ear.yaw = y;
    },
    drone(v) {
      if (drone) drone.gain.setTargetAtTime(v, ac.currentTime, 1.2);
    },
    chase(v) {
      if (chaseG && v != chaseOn) {
        chaseOn = v;
        chaseG.gain.setTargetAtTime(v, ac.currentTime, v ? 0.25 : 1.3);
      }
    },
    pause(p) {
      if (ac) p ? ac.suspend() : ac.resume();
    },
    step(soft, run, pos, hard) {
      const v = (run ? 0.34 : 0.17) * (soft ? 0.4 : 1);
      noise(v, 0.11, "lowpass", hard ? 1500 : 600, 140, 1, pos);
      tone(v * 1.1, 0.09, "sine", hard ? 120 : 85, 48, pos);
      if (!soft && Math.random() < 0.14) A.creak(0.05, pos);
    },
    heavy(pos) {
      tone(0.85, 0.24, "sine", 74, 32, pos, 0, 0.004, 17);
      noise(0.4, 0.2, "lowpass", 420, 80, 1, pos, 0, 0.004, 17);
      if (Math.random() < 0.3) A.creak(0.16, pos);
    },
    creak(v = 0.15, pos) {
      const n = (5 + Math.random() * 5) | 0,
        f = 240 + Math.random() * 260;
      for (let i = 0; i < n; i++)
        tone(
          v * (0.4 + Math.random() * 0.6),
          0.07,
          "sawtooth",
          f * (1 + i * 0.05),
          f * (1.1 + i * 0.05),
          pos,
          i * 0.055,
        );
    },
    door(pos) {
      A.creak(0.11, pos);
      noise(0.2, 0.08, "lowpass", 900, 200, 1, pos);
      tone(0.2, 0.07, "square", 160, 90, pos);
    },
    slam(pos) {
      tone(1, 0.4, "sine", 92, 28, pos, 0, 0.002, 40);
      noise(0.9, 0.35, "lowpass", 1600, 90, 1, pos, 0, 0.002, 40);
    },
    // дверь захлопнулась сама: долгий скрип и глухой удар
    shut(pos) {
      A.creak(0.3, pos);
      tone(0.55, 0.4, "sine", 88, 30, pos, 0.32, 0.002, 40);
      noise(0.5, 0.35, "lowpass", 1400, 90, 1, pos, 0.32, 0.002, 40);
    },
    locked(pos) {
      for (let i = 0; i < 3; i++) noise(0.3, 0.05, "bandpass", 1300, 700, 4, pos, i * 0.1);
    },
    click() {
      noise(0.22, 0.03, "highpass", 2400, 1600);
    },
    ui() {
      tone(0.06, 0.05, "sine", 520, 380);
    },
    coin() {
      tone(0.17, 0.35, "sine", 1980, 1960);
      tone(0.15, 0.5, "sine", 2640, 2620, null, 0.07);
    },
    paper() {
      noise(0.2, 0.2, "highpass", 2600, 4200, 0.6, null, 0, 0.05);
      noise(0.14, 0.16, "highpass", 3600, 2200, 0.6, null, 0.16, 0.03);
    },
    pick() {
      noise(0.16, 0.07, "bandpass", 700, 300, 2);
      tone(0.12, 0.14, "triangle", 330, 440);
    },
    good() {
      [392, 523, 659].forEach((f, i) => tone(0.12, 0.7, "triangle", f, f, null, i * 0.11));
    },
    bad() {
      tone(0.25, 0.45, "sawtooth", 110, 62);
      noise(0.2, 0.2, "lowpass", 500, 100);
    },
    spark(pos) {
      for (let i = 0; i < 6; i++)
        noise(0.34, 0.05, "highpass", 3000, 5200, 0.7, pos, i * 0.06 + Math.random() * 0.04);
    },
    power() {
      tone(0.6, 1.6, "sawtooth", 28, 56, null, 0, 0.5);
      tone(0.3, 2.6, "triangle", 50, 100, null, 0.2, 0.8);
      noise(0.4, 0.1, "lowpass", 2400, 200);
    },
    off() {
      tone(0.6, 1.3, "sawtooth", 70, 18);
      noise(0.4, 0.2, "lowpass", 1800, 100);
    },
    tick(pos) {
      noise(0.1, 0.025, "bandpass", 2300, 1900, 7, pos, 0, 0.001, 7);
    },
    bell(pos) {
      for (const [f, v] of [
        [2093, 0.22],
        [4186, 0.1],
        [5610, 0.06],
        [6270, 0.03],
      ])
        tone(v, 2.2, "sine", f, f * 0.998, pos, 0, 0.001, 40);
    },
    key(i, v = 0.34, pos) {
      const f = NOTE[i];
      tone(v, 1.5, "triangle", f, f, pos, 0, 0.003, 30);
      tone(v * 0.35, 0.8, "sine", f * 2.003, f * 2, pos, 0, 0.002, 30);
      tone(v * 0.14, 0.4, "sine", f * 3.01, f * 3, pos, 0, 0.002, 30);
    },
    heart(v) {
      tone(v, 0.16, "sine", 62, 36);
      tone(v * 0.7, 0.18, "sine", 55, 32, null, 0.2);
    },
    breath(pos) {
      noise(0.5, 1.1, "bandpass", 300, 620, 3, pos, 0, 0.5, 10);
      noise(0.42, 1.3, "bandpass", 560, 230, 3, pos, 1.15, 0.25, 10);
    },
    moan(pos) {
      tone(0.3, 1.9, "sawtooth", 78, 52, pos, 0, 0.4, 20);
      tone(0.2, 1.9, "sawtooth", 82, 50, pos, 0, 0.5, 20);
    },
    stinger() {
      for (const f of [466, 494, 523, 698, 740])
        tone(0.15, 1.5, "sawtooth", f, f * 1.05, null, 0, 0.008);
      tone(0.8, 1, "sine", 66, 28);
      noise(0.35, 0.7, "highpass", 1200, 4200);
    },
    soft() {
      for (const f of [233, 247]) tone(0.08, 2.8, "sawtooth", f, f * 1.02, null, 0, 1.1);
    },
    scream(k) {
      if (k == "vera") A.shriek();
      else A.roar();
      A.hit();
      for (const f of [620, 655, 911, 1240])
        tone(0.28, 1.35, "sawtooth", f, f * 0.42, null, 0, 0.006);
      noise(0.9, 1.25, "bandpass", 1700, 480, 0.8);
      tone(1, 1.1, "square", 50, 24);
    },
    salt(pos) {
      noise(0.4, 0.5, "highpass", 3600, 6800, 0.8, pos);
      tone(0.35, 1.1, "sawtooth", 300, 74, pos, 0.05);
    },
    // реплики: файлы по голосам режутся по меткам window.VOICE={v:{src,cuts},h:…}
    vb: {},
    async loadVoice() {
      if (!ac || !window.VOICE) return;
      for (const k in window.VOICE)
        if (!A.vb[k])
          try {
            A.vb[k] = await ac.decodeAudioData(
              await (await fetch(window.VOICE[k].src)).arrayBuffer(),
            );
          } catch (e) {}
    },
    cut(id) {
      const k = id[0];
      return window.VOICE && A.vb[k] && window.VOICE[k].cuts[+id.slice(1)];
    },
    has(id) {
      return !!(ac && A.cut(id));
    },
    line(id, pos, quiet) {
      if (!ac) return 0;
      const c = A.cut(id);
      if (!c) {
        if (!quiet && id[0] == "v") {
          A.whisper(1, 0.6);
          setTimeout(() => A.whisper(-1, 0.5), 700);
        }
        return 0;
      }
      if (A.cur && !quiet)
        try {
          A.cur.stop();
        } catch (e) {}
      const phone = id[0] == "v" && !pos,
        mk = (rate, v) => {
          const s = ac.createBufferSource(),
            g = ac.createGain();
          s.buffer = A.vb[id[0]];
          s.playbackRate.value = rate;
          g.gain.value = v * (c[2] || 1) * (window.VVOL ?? 1);
          if (phone) {
            const h = ac.createBiquadFilter(),
              l = ac.createBiquadFilter();
            h.type = "highpass";
            h.frequency.value = 380;
            l.type = "lowpass";
            l.frequency.value = 3400;
            s.connect(h).connect(l).connect(g);
          } else s.connect(g);
          g.connect(pos ? place(1, pos, 18) : out);
          if (!phone && !pos) g.connect(wet);
          s.start(0, c[0], c[1] - c[0]);
          return s;
        };
      const s = mk(1, pos ? 1.7 : 1.3);
      if (id == "v12") {
        mk(0.74, 1.1);
        mk(0.52, 1);
      }
      if (!quiet) A.cur = s;
      return c[1] - c[0];
    },
    hero(t) {
      const i = window.HERO && window.HERO[t];
      return i === undefined ? 0 : A.line("h" + i);
    },
    strings(v) {
      if (riseG) riseG.gain.setTargetAtTime(v, ac.currentTime, 0.9);
    },
    // голос: пила через форманты
    voice(o) {
      if (!ac) return;
      const {
          v = 0.5,
          len = 1,
          f0 = 300,
          f1 = 300,
          vib = 6,
          vd = 0.02,
          form = [800, 1200, 2600],
          pos,
          delay = 0,
          rough = 0,
          att = 0.06,
          range = 18,
          type = "sawtooth",
          to = null,
        } = o,
        t = ac.currentTime + delay,
        s = ac.createOscillator(),
        g = ac.createGain(),
        l = ac.createOscillator(),
        lg = ac.createGain();
      s.type = type;
      s.frequency.setValueAtTime(f0, t);
      s.frequency.exponentialRampToValueAtTime(f1, t + len);
      l.frequency.value = vib;
      lg.gain.value = f0 * vd;
      l.connect(lg).connect(s.frequency);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + att);
      g.gain.setValueAtTime(1, t + len * 0.6);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      const pl = place(v, pos, range),
        mix = ac.createGain();
      mix.gain.value = 1;
      form.forEach((f, i) => {
        const b = ac.createBiquadFilter();
        b.type = "bandpass";
        b.frequency.setValueAtTime(f, t);
        if (to) b.frequency.linearRampToValueAtTime(to[i], t + len);
        b.Q.value = 7;
        const bg = ac.createGain();
        bg.gain.value = [1, 0.7, 0.35][i] * 2.2;
        s.connect(b).connect(bg).connect(mix);
      });
      if (rough) {
        const a = ac.createOscillator(),
          ag = ac.createGain();
        a.type = "square";
        a.frequency.value = rough;
        ag.gain.value = 0.5;
        a.connect(ag).connect(mix.gain);
        a.start(t);
        a.stop(t + len + 0.1);
      }
      mix.connect(g);
      g.connect(pl);
      s.start(t);
      l.start(t);
      s.stop(t + len + 0.1);
      l.stop(t + len + 0.1);
    },
    sob(pos, v = 0.5) {
      let d = 0;
      const n = (3 + Math.random() * 3) | 0;
      for (let i = 0; i < n; i++) {
        const f = 430 + Math.random() * 90;
        A.voice({
          v: v * (1 - i * 0.1),
          len: 0.3 + Math.random() * 0.22,
          f0: f,
          f1: f * 0.72,
          vib: 8,
          vd: 0.03,
          form: [620, 1150, 2700],
          pos,
          delay: d,
        });
        d += 0.42 + Math.random() * 0.12;
      }
      noise(v * 0.5, 0.8, "bandpass", 1500, 2600, 2, pos, d, 0.5, 14);
    },
    hum(pos, v = 0.4, seq = [4, 2, 3, 1, 2, 0]) {
      seq.forEach((n, i) =>
        A.voice({
          v,
          len: 0.95,
          f0: NOTE[n] * 1,
          f1: NOTE[n] * 0.985,
          vib: 5,
          vd: 0.012,
          form: [380, 900, 2300],
          pos,
          delay: i * 0.85,
          att: 0.2,
          range: 16,
          type: "triangle",
        }),
      );
    },
    whisper(side = 1, v = 0.5) {
      if (!ac) return;
      const pos = {
        x: ear.x + Math.cos(ear.yaw) * 0.6 * side,
        z: ear.z - Math.sin(ear.yaw) * 0.6 * side,
      };
      let d = 0;
      for (let i = 0; i < 6 + Math.random() * 5; i++) {
        const L = 0.07 + Math.random() * 0.16,
          f = 900 + Math.random() * 2600;
        noise(v, L, "bandpass", f, f * (0.7 + Math.random() * 0.7), 3.5, pos, d, 0.02, 6);
        if (Math.random() < 0.4)
          noise(v * 0.5, 0.06, "highpass", 5200, 6400, 1, pos, d + L * 0.6, 0.01, 6);
        d += L + 0.02 + (Math.random() < 0.2 ? 0.14 : 0);
      }
    },
    shriek(pos, v = 1) {
      for (const k of [1, 1.06, 1.52])
        A.voice({
          v: v * 0.8,
          len: 1.15,
          f0: 720 * k,
          f1: 1180 * k,
          vib: 17,
          vd: 0.07,
          form: [1100, 1900, 3300],
          to: [1500, 2500, 3600],
          pos,
          rough: 38,
          att: 0.02,
          range: 40,
        });
      noise(v * 0.9, 1.1, "bandpass", 2600, 1400, 1, pos, 0, 0.01, 40);
      tone(v, 0.7, "sine", 80, 26, pos, 0, 0.003, 40);
    },
    roar(pos, v = 1) {
      for (const k of [1, 1.04, 1.5, 2.02])
        A.voice({
          v: v * 0.9,
          len: 1.5,
          f0: 95 * k,
          f1: 54 * k,
          vib: 23,
          vd: 0.12,
          form: [420, 800, 1900],
          to: [260, 600, 1500],
          pos,
          rough: 27,
          att: 0.02,
          range: 40,
        });
      noise(v * 0.8, 1.3, "lowpass", 1500, 200, 1, pos, 0, 0.02, 40);
      tone(v, 1.3, "square", 44, 24, pos, 0, 0.004, 40);
    },
    growl(pos, v = 0.5) {
      A.voice({
        v,
        len: 1.3,
        f0: 70,
        f1: 58,
        vib: 19,
        vd: 0.16,
        form: [300, 700, 1700],
        pos,
        rough: 21,
        att: 0.25,
        range: 13,
      });
    },
    laugh(pos, v = 0.4) {
      for (let i = 0; i < 7; i++)
        A.voice({
          v: v * (1 - i * 0.08),
          len: 0.15,
          f0: 520 - i * 22,
          f1: 430 - i * 20,
          vib: 9,
          vd: 0.03,
          form: [750, 1300, 2900],
          pos,
          delay: i * 0.19 + Math.random() * 0.03,
          att: 0.02,
        });
    },
    scrape(pos, v = 0.5, len = 1.1) {
      noise(v, len, "bandpass", 2100, 3300, 9, pos, 0, 0.2, 18);
      noise(v * 0.7, len, "bandpass", 900, 1350, 12, pos, 0.05, 0.3, 18);
      for (let i = 0; i < 6; i++)
        tone(v * 0.12, 0.08, "sawtooth", 700 + Math.random() * 900, 600, pos, Math.random() * len);
    },
    mob() {
      for (let k = 0; k < 2; k++)
        for (const [i, f] of [
          [0, 622],
          [1, 740],
          [2, 622],
          [3, 554],
        ]) {
          tone(0.16, 0.12, "square", f, f, null, k * 0.62 + i * 0.13);
          tone(0.12, 0.12, "triangle", f * 2, f * 2, null, k * 0.62 + i * 0.13);
        }
      for (const d of [0, 0.6]) noise(0.5, 0.42, "lowpass", 140, 130, 2, null, d, 0.02);
    },
    ring(pos, v = 0.6) {
      for (const d of [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42, 0.49, 0.56, 0.63, 0.7, 0.77]) {
        tone(v * 0.3, 0.12, "triangle", 1180, 1170, pos, d, 0.002, 30);
        tone(v * 0.25, 0.12, "triangle", 1480, 1470, pos, d + 0.035, 0.002, 30);
        tone(v * 0.1, 0.1, "sine", 3600, 3580, pos, d, 0.002, 30);
      }
    },
    statik(pos, v = 0.5, len = 2.5) {
      noise(v, len, "bandpass", 1400, 2600, 0.6, pos, 0, 0.02, 16);
      for (let i = 0; i < 9; i++)
        tone(
          v * 0.2,
          0.1 + Math.random() * 0.2,
          "sine",
          400 + Math.random() * 1600,
          300 + Math.random() * 1600,
          pos,
          Math.random() * len,
          0.02,
          16,
        );
    },
    clang(pos, v = 0.8) {
      for (let i = 0; i < 7; i++) {
        const d = i * 0.09 + Math.random() * 0.06,
          f = 400 + Math.random() * 1500;
        for (const k of [1, 2.76, 5.4])
          tone((v * 0.3) / k, 0.5, "triangle", f * k, f * k * 0.99, pos, d, 0.002, 30);
        noise(v * 0.4, 0.05, "highpass", 2500, 3500, 1, pos, d, 0.002, 30);
      }
    },
    hit() {
      tone(1, 1.5, "sine", 58, 22);
      tone(0.6, 0.9, "square", 41, 20);
      noise(0.8, 0.5, "lowpass", 2200, 80);
      for (const f of [233, 247, 262, 277, 311])
        tone(0.12, 1.9, "sawtooth", f, f * 0.97, null, 0, 0.006);
    },
    riser(len = 2) {
      noise(0.4, len, "bandpass", 200, 4200, 2, null, 0, len * 0.95);
      for (const f of [110, 117, 165]) tone(0.13, len, "sawtooth", f, f * 3.2, null, 0, len * 0.95);
    },
    glass(pos) {
      noise(0.8, 0.5, "highpass", 4200, 7000, 0.8, pos, 0, 0.002, 30);
      for (let i = 0; i < 12; i++)
        tone(
          0.1,
          0.25,
          "sine",
          2400 + Math.random() * 4200,
          2300 + Math.random() * 4000,
          pos,
          Math.random() * 0.5,
          0.002,
          30,
        );
    },
    steam(pos, v = 0.7, len = 2) {
      noise(v, len, "highpass", 2600, 1500, 0.7, pos, 0, 0.05, 22);
      noise(v * 0.6, len, "bandpass", 700, 400, 1, pos, 0, 0.1, 22);
    },
    valve(pos) {
      for (let i = 0; i < 9; i++)
        tone(
          0.16,
          0.2,
          "sawtooth",
          640 + Math.sin(i * 2) * 120,
          760 + Math.sin(i * 3) * 140,
          pos,
          i * 0.15,
          0.04,
          18,
        );
    },
    box(v = 0.3) {
      [4, 2, 3, 1, 2, 0, 1, 2].forEach((n, i) => {
        const f = NOTE[n] * 4;
        tone(v, 1.3, "sine", f, f, null, i * 0.42, 0.002);
        tone(v * 0.3, 0.6, "sine", f * 2.76, f * 2.76, null, i * 0.42, 0.002);
        noise(0.05, 0.02, "highpass", 4000, 5000, 1, null, i * 0.42);
      });
    },
    crawl(pos) {
      noise(0.5, 0.06, "bandpass", 900, 400, 2, pos, 0, 0.004, 13);
      noise(0.3, 0.16, "lowpass", 700, 200, 1, pos, 0.06, 0.03, 13);
      if (Math.random() < 0.35)
        for (let i = 0; i < 3; i++)
          tone(0.13, 0.03, "square", 1500 - i * 200, 900, pos, i * 0.045, 0.002, 10);
    },
    wood(pos) {
      for (let i = 0; i < 3; i++)
        noise(0.5, 0.04, "bandpass", 1300 + Math.random() * 700, 900, 6, pos, i * 0.07, 0.002, 14);
      A.creak(0.2, pos);
    },
    wind() {
      noise(0.6, 4.5, "bandpass", 260, 720, 1.2, null, 0, 1.8);
    },
  };
  return A;
})();
