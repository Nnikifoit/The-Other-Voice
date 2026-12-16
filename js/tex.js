"use strict";
// Все материалы игры рисуются кодом на холсте
const Tex = (() => {
  let seed = 7;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    rr = (a, b) => a + (b - a) * R();
  function cv(w, h, f) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f(c.getContext("2d"), w, h);
    return c;
  }
  function grain(g, w, h, a) {
    const d = g.getImageData(0, 0, w, h),
      p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const n = (R() - 0.5) * a;
      p[i] += n;
      p[i + 1] += n;
      p[i + 2] += n;
    }
    g.putImageData(d, 0, 0);
  }
  function blobs(g, w, h, n, col, r0, r1, a) {
    for (let i = 0; i < n; i++) {
      const x = R() * w,
        y = R() * h,
        r = rr(r0, r1);
      const al = a * R();
      for (const ox of [-w, 0, w])
        for (const oy of [-h, 0, h]) {
          if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
          const X = x + ox,
            Y = y + oy,
            q = g.createRadialGradient(X, Y, 0, X, Y, r);
          q.addColorStop(0, `rgba(${col},${al})`);
          q.addColorStop(1, `rgba(${col},0)`);
          g.fillStyle = q;
          g.fillRect(X - r, Y - r, r * 2, r * 2);
        }
    }
  }
  function drips(g, w, n, y0, len, col) {
    for (let i = 0; i < n; i++) {
      const x = R() * w,
        l = rr(0.2, 1) * len,
        ww = rr(3, 26);
      const q = g.createLinearGradient(0, y0, 0, y0 + l);
      q.addColorStop(0, `rgba(${col},${rr(0.12, 0.4)})`);
      q.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(x - ww / 2, y0);
      g.quadraticCurveTo(x - ww / 3, y0 + l * 0.6, x, y0 + l);
      g.quadraticCurveTo(x + ww / 3, y0 + l * 0.6, x + ww / 2, y0);
      g.fill();
    }
  }
  function damask(g, x, y, s, col) {
    g.fillStyle = col;
    g.strokeStyle = col;
    g.lineWidth = s * 0.022;
    for (const m of [-1, 1]) {
      g.save();
      g.translate(x, y);
      g.scale(m * s, s);
      g.beginPath();
      g.moveTo(0, -0.46);
      g.bezierCurveTo(0.16, -0.36, 0.12, -0.24, 0, -0.16);
      g.fill();
      g.beginPath();
      g.moveTo(0, -0.12);
      g.bezierCurveTo(0.3, -0.3, 0.34, 0.02, 0.1, 0.1);
      g.bezierCurveTo(0.24, 0, 0.14, -0.1, 0, -0.02);
      g.fill();
      g.beginPath();
      g.moveTo(0, 0.4);
      g.bezierCurveTo(0.1, 0.28, 0.3, 0.3, 0.27, 0.12);
      g.bezierCurveTo(0.2, 0.2, 0.08, 0.18, 0, 0.14);
      g.fill();
      g.lineWidth = 0.02;
      g.beginPath();
      g.moveTo(0.04, 0.42);
      g.bezierCurveTo(0.3, 0.5, 0.42, 0.3, 0.36, 0.14);
      g.stroke();
      g.beginPath();
      g.arc(0.36, 0.08, 0.035, 0, 7);
      g.fill();
      g.beginPath();
      g.arc(0.2, -0.34, 0.03, 0, 7);
      g.fill();
      g.restore();
    }
  }
  function woodFill(g, x, y, w, h, base, dark, vert) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = base;
    g.fillRect(x, y, w, h);
    const L = vert ? h : w,
      W = vert ? w : h;
    for (let i = 0; i < W / 2.2; i++) {
      const o = R() * W;
      g.strokeStyle = `rgba(${dark},${rr(0.05, 0.32)})`;
      g.lineWidth = rr(0.5, 2.4);
      g.beginPath();
      const a = rr(1, 5),
        f = rr(0.004, 0.014),
        ph = R() * 9;
      for (let t = 0; t <= L; t += 12) {
        const k = o + Math.sin(t * f + ph) * a;
        vert ? g.lineTo(x + k, y + t) : g.lineTo(x + t, y + k);
      }
      g.stroke();
    }
    g.restore();
  }
  // стена: 2 м на 3 м
  function wall(o) {
    return cv(768, 1152, (g, w, h) => {
      const u = h / 3,
        pan = h - 1.02 * u;
      if (o.kind == "tile") {
        g.fillStyle = o.base;
        g.fillRect(0, 0, w, h);
        blobs(g, w, h, 40, "90,80,60", 60, 240, 0.2);
        const s = w / 10;
        for (let y = h; y > 1.25 * u; y -= s)
          for (let x = 0; x < w; x += s) {
            const v = rr(-10, 10);
            g.fillStyle = `rgb(${o.tile.map((c) => (c + v) | 0)})`;
            g.fillRect(x + 2, y - s + 2, s - 4, s - 4);
            g.fillStyle = "rgba(255,255,255,.12)";
            g.fillRect(x + 3, y - s + 3, s - 6, 4);
            if (R() < 0.05) {
              g.strokeStyle = "rgba(30,25,20,.6)";
              g.lineWidth = 1.5;
              g.beginPath();
              g.moveTo(x + R() * s, y - s);
              g.lineTo(x + R() * s, y - s / 2);
              g.lineTo(x + R() * s, y);
              g.stroke();
            }
            if (R() < 0.015) {
              g.fillStyle = "#4a4236";
              g.fillRect(x + 1, y - s + 1, s - 2, s - 2);
            }
          }
        g.fillStyle = "#39463f";
        g.fillRect(0, 1.25 * u - 14, w, 20);
      } else if (o.kind == "concrete") {
        g.fillStyle = o.base;
        g.fillRect(0, 0, w, h);
        blobs(g, w, h, 160, "20,18,16", 20, 160, 0.22);
        blobs(g, w, h, 60, "150,140,120", 20, 120, 0.1);
        g.fillStyle = "rgba(60,70,60,.5)";
        g.fillRect(0, h - 1.3 * u, w, 1.3 * u);
        g.fillStyle = "rgba(20,20,18,.7)";
        g.fillRect(0, h - 1.3 * u, w, 5);
      } else {
        g.fillStyle = o.base;
        g.fillRect(0, 0, w, h);
        const s = w / 6;
        for (let r = -1; r < 9; r++)
          for (let c = -1; c < 7; c++)
            damask(g, c * s + (r % 2 ? s / 2 : 0) + s / 2, r * s * 0.98, s * 1.02, o.pat);
        g.fillStyle = "rgba(255,230,180,.03)";
        for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h);
        blobs(g, w, pan, 60, "12,10,8", 40, 220, 0.28);
        blobs(g, w, pan, 20, "150,110,60", 40, 160, 0.1);
        if (o.mold) {
          blobs(g, w, h, 240, "4,7,5", 15, 150, 0.7);
        }
        for (let i = 0; i < 3; i++) {
          const x = R() * w,
            y = rr(0.2, 1.6) * u;
          g.fillStyle = "#6d6250";
          g.beginPath();
          for (let a = 0; a < 6.3; a += 0.4)
            g.lineTo(x + Math.cos(a) * rr(8, 34), y + Math.sin(a) * rr(10, 50));
          g.fill();
          g.strokeStyle = "rgba(0,0,0,.5)";
          g.lineWidth = 2;
          g.stroke();
        }
        drips(g, w, 14, 0, u * 1.5, "20,14,8");
        // панель
        woodFill(g, 0, pan, w, h - pan, o.wood || "#38231a", "12,6,3", true);
        const n = 3,
          pw = w / n;
        for (let i = 0; i < n; i++) {
          const X = i * pw + 26,
            Y = pan + 46,
            PW = pw - 52,
            PH = h - pan - 46 - 80;
          g.fillStyle = "rgba(0,0,0,.5)";
          g.fillRect(X - 5, Y - 5, PW + 10, PH + 10);
          woodFill(g, X, Y, PW, PH, o.wood2 || "#472d20", "12,6,3", true);
          g.fillStyle = "rgba(255,220,170,.10)";
          g.fillRect(X, Y + PH - 4, PW, 4);
          g.fillStyle = "rgba(0,0,0,.45)";
          g.fillRect(X, Y, PW, 7);
          g.fillRect(X, Y, 6, PH);
        }
        woodFill(g, 0, pan - 12, w, 30, "#50342a", "10,5,2");
        g.fillStyle = "rgba(255,220,170,.16)";
        g.fillRect(0, pan - 12, w, 4);
        g.fillStyle = "rgba(0,0,0,.6)";
        g.fillRect(0, pan + 18, w, 8);
        woodFill(g, 0, h - 56, w, 56, "#2c1b14", "8,4,2");
        g.fillStyle = "rgba(255,220,170,.1)";
        g.fillRect(0, h - 56, w, 4);
        woodFill(g, 0, 0, w, 38, "#43302a", "10,5,2");
        g.fillStyle = "rgba(0,0,0,.55)";
        g.fillRect(0, 38, w, 10);
      }
      let q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, "rgba(0,0,0,.62)");
      q.addColorStop(0.16, "rgba(0,0,0,.08)");
      q.addColorStop(0.85, "rgba(0,0,0,.05)");
      q.addColorStop(1, "rgba(0,0,0,.6)");
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      grain(g, w, h, 16);
    });
  }
  const carpet = (a, b, c) =>
    cv(768, 768, (g, w, h) => {
      g.fillStyle = a;
      g.fillRect(0, 0, w, h);
      const s = w / 3;
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 3; x++) {
          const X = x * s + s / 2,
            Y = y * s + s / 2;
          g.strokeStyle = c;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(X, Y - s * 0.5);
          g.lineTo(X + s * 0.5, Y);
          g.lineTo(X, Y + s * 0.5);
          g.lineTo(X - s * 0.5, Y);
          g.closePath();
          g.stroke();
          for (let k = 0; k < 4; k++) {
            g.save();
            g.translate(X, Y);
            g.rotate((k * Math.PI) / 2);
            g.fillStyle = b;
            g.beginPath();
            g.ellipse(0, -s * 0.17, s * 0.07, s * 0.14, 0, 0, 7);
            g.fill();
            g.fillStyle = c;
            g.beginPath();
            g.ellipse(0, -s * 0.15, s * 0.025, s * 0.08, 0, 0, 7);
            g.fill();
            g.restore();
          }
          g.fillStyle = c;
          g.beginPath();
          g.arc(X, Y, s * 0.05, 0, 7);
          g.fill();
          g.fillStyle = b;
          for (const [p, q] of [
            [0, -0.5],
            [0.5, 0],
          ]) {
            g.beginPath();
            g.arc(X + p * s, Y + q * s, s * 0.06, 0, 7);
            g.fill();
          }
        }
      blobs(g, w, h, 60, "8,4,3", 30, 170, 0.45);
      blobs(g, w, h, 14, "130,110,80", 20, 90, 0.14);
      grain(g, w, h, 46);
    });
  const parquet = () =>
    cv(768, 768, (g, w, h) => {
      g.fillStyle = "#1a100a";
      g.fillRect(0, 0, w, h);
      const n = 4,
        s = w / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++)
          for (let k = 0; k < 4; k++) {
            const v = rr(-14, 14) | 0,
              base = `rgb(${84 + v},${(52 + v * 0.8) | 0},${(32 + v * 0.6) | 0})`;
            (x + y) % 2
              ? woodFill(g, x * s + 1, y * s + (k * s) / 4 + 1, s - 2, s / 4 - 2, base, "20,9,3")
              : woodFill(
                  g,
                  x * s + (k * s) / 4 + 1,
                  y * s + 1,
                  s / 4 - 2,
                  s - 2,
                  base,
                  "20,9,3",
                  true,
                );
          }
      blobs(g, w, h, 50, "5,3,2", 30, 170, 0.45);
      grain(g, w, h, 14);
    });
  const checker = (a, b) =>
    cv(768, 768, (g, w, h) => {
      const n = 4,
        s = w / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          g.fillStyle = "#15120f";
          g.fillRect(x * s, y * s, s, s);
          const c = (x + y) % 2 ? a : b,
            v = rr(-8, 8);
          g.fillStyle = `rgb(${c.map((q) => (q + v) | 0)})`;
          g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
          g.save();
          g.beginPath();
          g.rect(x * s + 2, y * s + 2, s - 4, s - 4);
          g.clip();
          for (let k = 0; k < 5; k++) {
            g.strokeStyle = (x + y) % 2 ? "rgba(60,50,40,.2)" : "rgba(220,210,190,.13)";
            g.lineWidth = rr(0.5, 3);
            g.beginPath();
            let X = x * s + R() * s,
              Y = y * s;
            g.moveTo(X, Y);
            for (let i = 0; i < 5; i++) {
              X += rr(-30, 30);
              Y += s / 5;
              g.lineTo(X, Y);
            }
            g.stroke();
          }
          g.restore();
        }
      blobs(g, w, h, 60, "14,9,5", 30, 190, 0.4);
      grain(g, w, h, 12);
    });
  const ceil = () =>
    cv(512, 512, (g, w, h) => {
      g.fillStyle = "#6e6555";
      g.fillRect(0, 0, w, h);
      blobs(g, w, h, 60, "40,28,14", 30, 140, 0.35);
      blobs(g, w, h, 20, "10,8,6", 20, 90, 0.4);
      g.strokeStyle = "rgba(20,15,10,.6)";
      for (let i = 0; i < 9; i++) {
        g.lineWidth = rr(0.6, 2);
        g.beginPath();
        let x = R() * w,
          y = R() * h;
        g.moveTo(x, y);
        for (let k = 0; k < 9; k++) {
          x += rr(-30, 30);
          y += rr(-30, 30);
          g.lineTo(x, y);
        }
        g.stroke();
      }
      grain(g, w, h, 20);
    });
  const wood = () =>
    cv(512, 512, (g, w, h) => {
      woodFill(g, 0, 0, w, h, "#b08a68", "50,26,12", true);
      blobs(g, w, h, 24, "30,16,8", 20, 120, 0.3);
      grain(g, w, h, 16);
    });
  const metal = () =>
    cv(256, 256, (g, w, h) => {
      g.fillStyle = "#a9aaa6";
      g.fillRect(0, 0, w, h);
      blobs(g, w, h, 50, "70,42,20", 8, 60, 0.4);
      blobs(g, w, h, 40, "20,20,20", 10, 60, 0.3);
      for (let i = 0; i < 90; i++) {
        g.strokeStyle = `rgba(255,255,255,${R() * 0.16})`;
        const x = R() * w,
          y = R() * h;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + rr(-30, 30), y + rr(-8, 8));
        g.stroke();
      }
      grain(g, w, h, 18);
    });
  const cloth = () =>
    cv(256, 256, (g, w, h) => {
      g.fillStyle = "#bdb6a8";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 3) {
        g.fillStyle = `rgba(0,0,0,${R() * 0.14})`;
        g.fillRect(i, 0, 1, h);
        g.fillRect(0, i, w, 1);
      }
      blobs(g, w, h, 24, "50,38,24", 15, 80, 0.35);
      grain(g, w, h, 26);
    });
  const snow = () =>
    cv(512, 512, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, "#1b2c48");
      q.addColorStop(0.6, "#4d6b91");
      q.addColorStop(1, "#8ea6bf");
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#dfe9f5";
      g.beginPath();
      g.arc(370, 120, 26, 0, 7);
      g.fill();
      blobs(g, w, 200, 6, "200,220,245", 60, 130, 0.2);
      for (let l = 0; l < 3; l++) {
        g.fillStyle = ["#37506f", "#1e3049", "#0d1726"][l];
        for (let x = -20; x < w + 30; x += rr(16, 40)) {
          const H = rr(70, 150) + l * 36,
            b = h - 60 + l * 18;
          g.beginPath();
          for (let k = 0; k < 4; k++) {
            g.moveTo(x, b - H + k * H * 0.2);
            g.lineTo(x - 13 - k * 7, b - H * 0.6 + k * H * 0.2);
            g.lineTo(x + 13 + k * 7, b - H * 0.6 + k * H * 0.2);
          }
          g.fill();
        }
      }
      g.fillStyle = "#b7c8da";
      g.fillRect(0, h - 34, w, 34);
      for (let i = 0; i < 220; i++) {
        g.fillStyle = `rgba(235,243,255,${rr(0.3, 0.9)})`;
        g.beginPath();
        g.arc(R() * w, R() * h, rr(0.7, 2.6), 0, 7);
        g.fill();
      }
    });
  const portrait = (i) =>
    cv(256, 320, (g, w, h) => {
      seed = 100 + i * 77;
      const q = g.createRadialGradient(128, 130, 20, 128, 160, 220);
      q.addColorStop(0, ["#4d3d24", "#2c3a34", "#46291f", "#33304a"][i % 4]);
      q.addColorStop(1, "#0b0806");
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#0e0b0a";
      g.beginPath();
      g.moveTo(20, 320);
      g.quadraticCurveTo(40, 215, 104, 205);
      g.lineTo(152, 205);
      g.quadraticCurveTo(216, 215, 236, 320);
      g.fill();
      g.fillStyle = "#c8bda4";
      g.beginPath();
      g.moveTo(108, 206);
      g.lineTo(128, 250);
      g.lineTo(148, 206);
      g.fill();
      g.fillStyle = "#ab8e6c";
      g.fillRect(112, 165, 32, 46);
      g.beginPath();
      g.ellipse(128, 128, 38, 51, 0, 0, 7);
      g.fill();
      const s = g.createLinearGradient(90, 0, 166, 0);
      s.addColorStop(0, "rgba(0,0,0,0)");
      s.addColorStop(1, "rgba(0,0,0,.75)");
      g.fillStyle = s;
      g.beginPath();
      g.ellipse(128, 128, 38, 51, 0, 0, 7);
      g.fill();
      g.fillStyle = "#17100c";
      g.beginPath();
      g.ellipse(128, 92, 41, i % 2 ? 26 : 34, 0, Math.PI, 0);
      g.fill();
      if (i % 2) (g.fillRect(87, 88, 9, 60), g.fillRect(160, 88, 9, 60));
      if (i % 3 == 2) {
        g.save();
        g.filter = "blur(5px)";
        g.fillStyle = "#2a1c12";
        g.fillRect(88, 100, 80, 52);
        g.restore();
      } else {
        g.fillStyle = "#150d08";
        for (const x of [113, 143]) {
          g.beginPath();
          g.ellipse(x, 122, 9, 6, 0, 0, 7);
          g.fill();
        }
        g.fillStyle = "#d9ccae";
        for (const x of [113, 143]) {
          g.beginPath();
          g.arc(x + 1, 122, 1.8, 0, 7);
          g.fill();
        }
      }
      g.strokeStyle = "#4b2c1d";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(116, 155);
      g.lineTo(140, 155);
      g.stroke();
      {
        const k = document.createElement("canvas");
        k.width = 52;
        k.height = 65;
        const q = k.getContext("2d");
        q.imageSmoothingQuality = "high";
        q.drawImage(g.canvas, 0, 0, 52, 65);
        g.imageSmoothingQuality = "high";
        g.globalAlpha = 0.8;
        g.drawImage(k, 0, 0, w, h);
        g.globalAlpha = 1;
        for (let n = 0; n < 500; n++) {
          const x = R() * w,
            y = R() * h,
            d = g.getImageData(x | 0, y | 0, 1, 1).data;
          g.strokeStyle = `rgba(${(d[0] + rr(-14, 20)) | 0},${(d[1] + rr(-14, 16)) | 0},${(d[2] + rr(-10, 10)) | 0},.5)`;
          g.lineWidth = rr(2, 6);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + rr(-12, 12), y + rr(-12, 12));
          g.stroke();
        }
      }
      blobs(g, w, h, 20, "10,6,3", 20, 90, 0.5);
      g.strokeStyle = "rgba(0,0,0,.35)";
      g.lineWidth = 0.8;
      for (let k = 0; k < 26; k++) {
        g.beginPath();
        let x = R() * w,
          y = R() * h;
        g.moveTo(x, y);
        for (let j = 0; j < 4; j++) g.lineTo((x += rr(-20, 20)), (y += rr(-20, 20)));
        g.stroke();
      }
      grain(g, w, h, 16);
    });
  const clock = (hh, mm) =>
    cv(256, 256, (g, w) => {
      g.fillStyle = "#d8ccae";
      g.beginPath();
      g.arc(128, 128, 126, 0, 7);
      g.fill();
      blobs(g, w, w, 16, "80,55,25", 20, 90, 0.35);
      g.fillStyle = "#1d140d";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "bold 30px Georgia,serif";
      for (let i = 1; i <= 12; i++) {
        const a = (i * Math.PI) / 6;
        g.fillText(i, 128 + Math.sin(a) * 94, 128 - Math.cos(a) * 94);
      }
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI) / 30;
        g.fillRect(127 + Math.sin(a) * 117, 127 - Math.cos(a) * 117, i % 5 ? 2 : 5, i % 5 ? 2 : 5);
      }
      g.strokeStyle = "#1d140d";
      g.lineCap = "round";
      const hand = (a, l, t) => {
        g.lineWidth = t;
        g.beginPath();
        g.moveTo(128, 128);
        g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l);
        g.stroke();
      };
      hand((((hh % 12) + mm / 60) * Math.PI) / 6, 54, 9);
      hand((mm * Math.PI) / 30, 86, 5);
      g.beginPath();
      g.arc(128, 128, 8, 0, 7);
      g.fill();
    });
  const label = (txt, w, h, bg, fg, font, fn) =>
    cv(w, h, (g) => {
      if (bg) {
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
      }
      g.fillStyle = fg;
      g.font = font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      txt
        .split("\n")
        .forEach((l, i, a) =>
          g.fillText(
            l,
            w / 2,
            h / 2 + (i - (a.length - 1) / 2) * parseInt(font.match(/(\d+)px/)[1]) * 1.15,
          ),
        );
      fn && fn(g);
    });
  const face = () =>
    cv(512, 512, (g, w, h) => {
      g.fillStyle = "#b9b09c";
      g.fillRect(0, 0, w, h);
      blobs(g, w, h, 60, "110,90,80", 20, 110, 0.35);
      blobs(g, w, h, 30, "70,30,30", 10, 60, 0.25);
      g.strokeStyle = "rgba(60,45,60,.35)";
      for (let i = 0; i < 40; i++) {
        g.lineWidth = rr(0.5, 2);
        g.beginPath();
        let x = R() * w,
          y = R() * h;
        g.moveTo(x, y);
        for (let k = 0; k < 7; k++) g.lineTo((x += rr(-16, 16)), (y += rr(-4, 22)));
        g.stroke();
      }
      grain(g, w, h, 16);
    });
  const scream = () =>
    cv(256, 320, (g, w, h) => {
      g.fillStyle = "#0a0606";
      g.fillRect(0, 0, w, h);
      const q = g.createRadialGradient(128, 130, 8, 128, 140, 130);
      q.addColorStop(0, "#b3a184");
      q.addColorStop(0.55, "#6d5a45");
      q.addColorStop(1, "#0a0606");
      g.fillStyle = q;
      g.beginPath();
      g.ellipse(128, 145, 64, 104, 0, 0, 7);
      g.fill();
      g.fillStyle = "#020101";
      for (const x of [100, 156]) {
        g.beginPath();
        g.ellipse(x, 112, 17, 24, 0, 0, 7);
        g.fill();
      }
      g.beginPath();
      g.ellipse(128, 200, 22, 46, 0, 0, 7);
      g.fill();
      drips(g, w, 18, 110, 150, "4,2,2");
      blobs(g, w, h, 40, "10,4,3", 10, 60, 0.5);
      grain(g, w, h, 30);
    });
  const porcelain = () =>
    cv(256, 256, (g, w, h) => {
      g.fillStyle = "#e9e0cc";
      g.fillRect(0, 0, w, h);
      blobs(g, w, h, 40, "90,70,50", 10, 60, 0.3);
      g.strokeStyle = "rgba(40,26,18,.7)";
      for (let i = 0; i < 16; i++) {
        g.lineWidth = rr(0.4, 1.5);
        g.beginPath();
        let x = R() * w,
          y = R() * h;
        g.moveTo(x, y);
        for (let k = 0; k < 6; k++) g.lineTo((x += rr(-18, 18)), (y += rr(-18, 18)));
        g.stroke();
      }
      grain(g, w, h, 10);
    });
  const smear = (t) =>
    cv(512, 256, (g, w, h) => {
      g.fillStyle = "#4d0a08";
      g.textAlign = "center";
      g.textBaseline = "middle";
      const L = t.split("\n");
      L.forEach((l, i) => {
        let x = w / 2 - l.length * 25;
        for (const c of l) {
          g.save();
          g.translate(x + 25, h / 2 + (i - (L.length - 1) / 2) * 100 + rr(-7, 7));
          g.rotate(rr(-0.13, 0.13));
          g.font = `bold ${rr(74, 92) | 0}px "Arial Narrow",Arial,sans-serif`;
          g.globalAlpha = 0.9;
          g.fillText(c, 0, 0);
          g.globalAlpha = 0.6;
          g.fillText(c, rr(-3, 3), rr(-3, 5));
          g.restore();
          if (R() < 0.6) {
            const l2 = rr(20, 80),
              X = x + 25 + rr(-14, 14),
              Y = h / 2 + (i - (L.length - 1) / 2) * 100 + 24;
            g.globalAlpha = 0.8;
            g.fillRect(X, Y, rr(2, 5), l2);
            g.globalAlpha = 1;
          }
          x += 50;
        }
      });
    });
  function T(c, srgb = true) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  return {
    cv,
    T,
    wall,
    carpet,
    parquet,
    checker,
    ceil,
    wood,
    metal,
    cloth,
    snow,
    portrait,
    clock,
    label,
    face,
    scream,
    porcelain,
    smear,
    blobs,
    grain,
  };
})();
