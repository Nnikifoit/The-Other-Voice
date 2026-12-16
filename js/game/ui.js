"use strict";
// Интерфейс: подсказки, окна, записки, дневник, магазин
/* ---------- интерфейс ---------- */
const fx = { fear: 0, fade: 1, red: 0 };
let toastT = 0;
function toast(s) {
  const t = $("toast");
  t.textContent = s;
  t.classList.add("on");
  toastT = T + 3.6;
}
function show(id) {
  for (const p of document.querySelectorAll(".scr")) p.hidden = p.id != id;
  $("hud").hidden = mode != "play";
}
function open(html, cls = "") {
  over = cls || "box";
  clrK();
  $("ovb").className = "ovb " + cls;
  $("ovb").innerHTML = html + '<button class="x" data-x aria-label="Закрыть">Закрыть</button>';
  $("ov").hidden = false;
  document.exitPointerLock?.();
  $("ovb").querySelector("[data-x]").onclick = close;
  $("ovb").scrollTop = 0;
}
function close() {
  if (!over) return;
  nvStop();
  over = null;
  $("ov").hidden = true;
  Snd.ui();
  lock();
}
const lock = () => {
  if (touch || !$("c").requestPointerLock) return;
  try {
    const p = $("c").requestPointerLock();
    p && p.catch && p.catch(() => {});
  } catch (e) {}
};
const touch = matchMedia("(pointer:coarse)").matches;
function sheet(id) {
  const a = id == "sh1" ? S.seq.slice(0, 3) : S.seq.slice(3);
  return `<div class="notes">${a.map((n) => `<span><i style="bottom:${n * 9 + 10}px"></i>${NN[n]}</span>`).join("")}</div><p>${id == "sh1" ? "Верхний обрывок. Начало колыбельной." : "Нижний обрывок. Конец колыбельной."}</p>`;
}
const NV = { n2: 1, n4: 1, n5: 1, n7: 1, suit: 1 };
let nvA = null;
function nvStop() {
  if (nvA) {
    nvA.pause();
    nvA = null;
  }
}
function nvPlay(id) {
  nvStop();
  nvA = new Audio("voice/nv_" + id + ".mp3");
  nvA.volume = Math.max(0, Math.min(1, (window.VVOL ?? 1) * 0.85 * (Snd.vol ?? 1)));
  nvA.play().catch(() => {});
}
function readNote(id) {
  Snd.paper();
  open(
    `<h2>${NOTES[id][0]}</h2>${id == "sh1" || id == "sh2" ? sheet(id) : "<p>" + (id == "b1" ? `${S.vo.map((v, i) => i + 1 + ". <b>" + VC[v] + "</b>").join("<br>")}<br><br>Закрыл вентиль: сразу прячься.` : NOTES[id][1].replace(/\n/g, "<br>")) + "</p>"}${NV[id] ? '<button class="hint" id="nvb">▶ Послушать запись ещё раз</button>' : ""}`,
    "paper",
  );
  if (NV[id]) {
    nvPlay(id);
    $("nvb").onclick = () => nvPlay(id);
  } else nvStop();
}
function photo(n) {
  open(
    `<h2>Фотография ${n} из 5</h2><div class="ph" style="--b:${(5 - n) * 1.6}px;--s:${1 + n * 0.16}"><i></i><b></b></div><p>${PH[n - 1]}</p>`,
    "paper",
  );
}
function journal() {
  open(
    `<h2>Дневник</h2><p class="obj">${goal()[0]}</p><div class="list">${S.notes.map((n) => `<button data-n="${n}">${NOTES[n][0]}</button>`).join("") || "<p>Записок пока нет.</p>"}</div><p>Фотографии: ${S.photos.length} из 5${S.bkey && S.photos.length < 5 ? ". Где остальные: " + photoWhere() + ". Они отмечены на карте (M)." : ""}</p><p>${cpHtml()}</p><button class="hint" id="hint">Подсказка</button><p id="ht" hidden>${goal()[1]}</p>`,
    "paper",
  );
  $("ovb")
    .querySelectorAll("[data-n]")
    .forEach((b) => (b.onclick = () => readNote(b.dataset.n)));
  $("hint").onclick = () => {
    $("ht").hidden = false;
  };
}
function shop() {
  const own = (k) => (k == "cell" ? S.cells : k == "salt" ? S.salt : S.up[k] ? 1 : 0),
    multi = (k) => k == "cell" || k == "salt";
  open(
    `<h2>Автомат</h2><p class="obj"><i class="coin"></i> Монет: <b>${S.coins}</b></p><div class="shop">${SHOP.map(
      ([k, n, d, c]) => {
        const o = own(k),
          done = !multi(k) && o;
        return `<article>${svg(k)}<div><h3>${n}</h3><p>${d}</p></div><button data-k="${k}" ${done || S.coins < c ? "disabled" : ""}>${done ? "Куплено" : c + " монет"}</button>${multi(k) && o ? `<em>Есть: ${o}</em>` : ""}</article>`;
      },
    ).join("")}</div>`,
    "auto",
  );
  $("ovb")
    .querySelectorAll("[data-k]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.k,
            c = SHOP.find((q) => q[0] == k)[3];
          if (S.coins < c) return;
          S.coins -= c;
          if (k == "cell") S.cells++;
          else if (k == "salt") S.salt++;
          else S.up[k] = true;
          Snd.coin();
          later(0.2, () => Snd.pick());
          save();
          hud();
          const y = $("ovb").scrollTop;
          shop();
          $("ovb").scrollTop = y;
        }),
    );
}
