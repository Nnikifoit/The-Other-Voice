"use strict";
// Кнопки меню, настройки, старт игры
/* ---------- меню ---------- */
$("new").onclick = () => {
  Snd.init();
  Snd.ui();
  show("diff");
};
$("cont").onclick = () => {
  if (!saved) return;
  S = saved;
  begin(false);
};
document
  .querySelectorAll("[data-diff]")
  .forEach((b) => (b.onclick = () => begin(true, b.dataset.diff)));
$("achb").onclick = () => {
  Snd.init();
  Snd.ui();
  $("achl").innerHTML = Object.keys(ACH)
    .map(
      (k) =>
        `<div><span>${ach[k] ? "🏆" : "○"}</span><span>${ACH[k][0]}</span><small style="color:var(--dim)">${ACH[k][1]}</small></div>`,
    )
    .join("");
  back = "menu";
  show("achs");
};
let back = "menu";
document.querySelectorAll("[data-go]").forEach(
  (b) =>
    (b.onclick = () => {
      Snd.init();
      Snd.ui();
      const t = b.dataset.go;
      if (t == "back") show(back);
      else {
        back = !$("gate").hidden ? "gate" : mode == "pause" ? "pause" : "menu";
        show(t);
      }
    }),
);
$("res").onclick = resume;
$("tomenu").onclick = () => {
  save();
  menu();
};
$("wake").onclick = () => {
  mode = "play";
  fx.red = 0;
  lampScan = 0;
  V.f = "";
  if (fl() == "b" || S.sh2) later(1.5, veraSpawn);
  if (S.ev.rage) {
    G.x = 43.5;
    G.z = 3.5;
    G.path = [];
    later(3, () => {
      G.st = "chase";
      G.rep = 0;
    });
  }
  show(null);
  $("hud").hidden = false;
  fx.fade = 1;
  fx.to = 0;
  hud();
  lock();
  later(14, () => {
    if (G.st == "off" && S.power && !S.ev.rage) spawn();
  });
  G.st = "off";
};
$("endm").onclick = () => {
  S = fresh();
  menu();
};
$("endc").onclick = () => {
  Snd.ui();
  show("credits");
  const r = $("roll");
  r.style.animation = "none";
  void r.offsetWidth;
  r.style.animation = "";
};
$("credb").onclick = () => {
  Snd.ui();
  S = fresh();
  menu();
};
function syncOpt() {
  window.VVOL = opt.vv;
  $("ovv").value = opt.vv;
  $("oq").value = opt.q;
  $("ov1").value = opt.vol;
  $("os").value = opt.sens;
  $("ob").value = opt.bright;
  $("obob").checked = opt.bob;
  $("ofl").checked = opt.flash;
  saveOpt();
}
$("oq").onchange = (e) => {
  opt.q = e.target.value;
  size();
  syncOpt();
};
$("ovv").oninput = (e) => {
  opt.vv = +e.target.value;
  window.VVOL = opt.vv;
  saveOpt();
};
$("ov1").oninput = (e) => {
  opt.vol = +e.target.value;
  Snd.vol = opt.vol;
  saveOpt();
};
$("os").oninput = (e) => {
  opt.sens = +e.target.value;
  saveOpt();
};
$("ob").oninput = (e) => {
  opt.bright = +e.target.value;
  saveOpt();
};
$("ofl").onchange = (e) => {
  opt.flash = e.target.checked;
  saveOpt();
};
$("obob").onchange = (e) => {
  opt.bob = e.target.checked;
  saveOpt();
};
addEventListener("resize", size);
addEventListener("visibilitychange", () => {
  if (document.hidden && mode == "play" && !over) pause();
});
Snd.vol = opt.vol;
size();
syncOpt();
applyState();
menu();
show("gate");
guy.visible = rackM.visible = false;
// проверка звука: без звука игра не страшная
$("sndy").onclick = () => {
  opt.snd = 1;
  saveOpt();
  Snd.ui();
  show("menu");
};
$("sndn").onclick = () => {
  $("sndt").hidden = false;
  $("sndn").textContent = "Проверить ещё раз";
  if (opt.vol < 0.3) {
    opt.vol = 0.8;
    Snd.vol = opt.vol;
    syncOpt();
  }
  Snd.ring(null, 0.5);
  later(2.2, () => Snd.whisper(1, 0.9));
};
$("enter").onclick = () => {
  // на iPhone звук игры не глушится переключателем «Без звука»
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch (e) {}
  // игра на весь экран: без адресной строки и вкладок (в установленной версии уже так)
  if (!matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches)
    document.documentElement
      .requestFullscreen?.()
      .then(() => screen.orientation?.lock?.("landscape"))
      .catch(() => {});
  Snd.init();
  Snd.loadVoice();
  Snd.drone(0.5);
  menu();
  $("menu").hidden = true;
  $("splash").hidden = false;
  setTimeout(() => Snd.ring(null, 0.35), 1200);
  setTimeout(() => Snd.hit(), 3550);
  setTimeout(() => {
    $("splash").hidden = true;
    if (mode == "menu") show(opt.snd ? "menu" : "snd");
  }, 4600);
  later(2.5, () => Snd.hum({ x: 30, z: 16 }, 0.5));
};
// Служебный вход для автотестов: включается только при адресе с ?test
if (new URLSearchParams(location.search).has("test")) {
  window.__t = {
    get dbg() {
      return {
        dirT,
        sh: !!sh,
        run: !!run,
        nof,
        guy: guy.visible,
        ph: ph.on,
        G: G.st,
        V: V.st,
        hide: !!P.hide,
        over,
      };
    },
    phantom,
    hide,
    unhide,
    map,
    journal,
    jump,
    get JM() {
      return JM;
    },
    reveal,
    guy,
    rackM,
    fakes,
    V,
    vera,
    dolls,
    ph,
    lunge,
    veraSpawn,
    musicBox,
    answer,
    tele,
    selfie,
    get nof() {
      return nof;
    },
    set boxT(v) {
      boxT = v;
    },
    P,
    G,
    World,
    items,
    fixed,
    update,
    render,
    path,
    near,
    los,
    goal,
    begin,
    size,
    opt,
    get S() {
      return S;
    },
    get mode() {
      return mode;
    },
    get over() {
      return over;
    },
    get focus() {
      return focus;
    },
    K,
    use,
    look,
    caught,
    close,
    cam,
    guest,
    menu,
    spawn,
    fx,
  };
}
R.compile(scene, cam);
$("load").hidden = true;
requestAnimationFrame(frame);
// Установка как приложение (PWA): работает и без интернета
if (
  "serviceWorker" in navigator &&
  (location.protocol == "https:" || location.hostname == "localhost")
)
  navigator.serviceWorker.register("sw.js").catch(() => {});
