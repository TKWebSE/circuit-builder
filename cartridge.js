import { installSources } from "./sources.js";
installSources("cartridge");
import { viewer, $ } from "./viewer.js";
const { box, disc, draw } = viewer();
const cover = "ケース表 ｜ 収納時も内部が見えるよう半透明で表示。";
const front = box(8, 0.5, 5.6, 0xc6dbff, 0, 0, 0, cover);
Object.assign(front.material, {
  transparent: true,
  opacity: 0.27,
  depthWrite: false,
});
const rear = box(
  8,
  0.55,
  5.6,
  0x657491,
  0,
  0,
  0,
  "ケース裏 ｜ 基板を支えます。",
);
box(
  7.65,
  0.13,
  5.4,
  0x126457,
  0,
  0,
  0,
  "PCB ｜ 端子とチップの間を信号が通ります。",
);
const rom = box(
  2.6,
  0.38,
  1.8,
  0x19273d,
  -1.8,
  0.28,
  -0.5,
  "ROM ｜ 架空の読み出し専用データを格納。",
);
const bank = box(
  1.1,
  0.38,
  1.1,
  0x283047,
  0.45,
  0.28,
  0.5,
  "バンク制御 ｜ 同じアドレスで参照するデータのまとまりを選択。",
);
const ram = box(
  1.85,
  0.35,
  1.3,
  0x24354c,
  2.35,
  0.27,
  -0.93,
  "RAM ｜ プレイ中の値を書き替える領域。",
);
const battery = disc(
  0.7,
  0.28,
  0xc1cad3,
  2.6,
  0.23,
  0.82,
  "バックアップ電池 ｜ 補助電源でRAMを保持する例。模型は再読込で消えます。",
);
for (let i = 0; i < 24; i++)
  box(
    0.19,
    0.045,
    0.66,
    0xffc658,
    (i - 11.5) * 0.28,
    0.09,
    2.3,
    "エッジ端子 ｜ 本体とアドレスやデータをやり取りします。端子数は模式的です。",
  );
const readLine = box(
  0.11,
  0.05,
  2.55,
  0xffbe55,
  -1.8,
  0.11,
  0.84,
  "読み出し ｜ アドレスを指定してデータを受け取ります。",
);
const saveLine = box(
  0.11,
  0.05,
  3,
  0x66ffe0,
  1.69,
  0.11,
  0.56,
  "書き込み ｜ 本体から RAM に値を送ります。",
);
const bytes = [
  [17, 42, 90, 63],
  [75, 28, 96, 34],
];
let saved = null;
function update(action) {
  const type = Number($("type").value),
    hasSave = type === 2;
  bank.visible = type > 0;
  ram.visible = battery.visible = saveLine.visible = hasSave;
  $("bank").disabled = !type;
  $("savePanel").hidden = !hasSave;
  const page = type ? Number($("bank").value) : 0;
  $("bank").value = String(page);
  const addr = Number($("addr").value);
  const saving = action === "save" || action === "load";
  rom.material.emissive.setHex(saving ? 0 : 0x855113);
  bank.material.emissive.setHex(type && !saving ? 0x855113 : 0);
  ram.material.emissive.setHex(saving ? 0x00817a : 0);
  readLine.visible = !saving;
  if (action === "save") saved = $("value").value;
  $("route").textContent = saving
    ? action === "save"
      ? "本体 → RAM に " + saved + " を記録"
      : saved === null
        ? "RAM は空です"
        : "RAM → 本体へ " + saved + " を復元"
    : "本体 → 番地 " +
      addr +
      " → " +
      (type ? "バンク " + page + " → " : "") +
      "ROM → 本体へ " +
      bytes[page][addr];
  draw();
}
$("spread").oninput = () => {
  const distance = 0.5 + Number($("spread").value) * 0.026;
  front.position.y = distance + 0.25;
  rear.position.y = -distance;
  draw();
};
$("spread").oninput();
$("type").onchange = () => update();
$("bank").onchange = $("addr").onchange = () => update();
$("save").onclick = () => update("save");
$("load").onclick = () => update("load");
$("detail").textContent = "端子やチップを選んで役割を調べよう。";
update();
