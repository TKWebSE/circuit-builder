import { installSources } from "./sources.js";
installSources("controller");
import { viewer, $ } from "./viewer.js";
import { connectedNets } from "./model.js";
const { box, disc, draw } = viewer();
const shell = "筐体 ｜ 基板と入力部品を支える外装。半透明で内部を表示。";
const board = "基板 ｜ 金色の接点から中央のマイコンまで信号を運びます。";
const chip =
  "マイコン ｜ 行を順に選んで列を読み、スティックの電圧も数値に変換します。";
const contact =
  "導電接点 ｜ 押すと左右の金属パッドがつながります。開 ○  ○ → 閉 ○─○";
const stick =
  "可変抵抗 ｜ スティックの傾きで分圧比が変わります。X と Y の2軸を測定。";
$("detail").textContent = board;
const base = box(10, 0.65, 4.5, 0x506580, 0, 0, 0, shell);
const cover = box(10, 0.46, 4.5, 0xa5ccff, 0, 0, 0, shell);
Object.assign(cover.material, {
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
});
box(9.4, 0.16, 4, 0x117460, 0, 0, 0, board);
box(1.32, 0.34, 1.32, 0x18202f, 0, 0.25, 0, chip);
for (let i = -2; i <= 2; i++)
  for (const s of [-1, 1])
    box(0.21, 0.12, 0.09, 0xd3d9df, s * 0.74, 0.18, i * 0.23, chip);
for (const x of [-4.35, 4.35])
  for (const z of [-1.64, 1.64]) disc(0.12, 0.06, 0xe5b253, x, 0.1, z, board);
const knob = disc(0.58, 0.34, 0x4de3c5, 1.65, 0, 1.03, stick);
disc(0.74, 0.3, 0x15283f, 1.65, 0.23, 1.03, stick);
const analogTrace = box(1, 0.05, 0.07, 0x70eed5, 1.05, 0.13, 0.55, stick);
const names = ["↑", "←", "→", "↓", "A", "B"];
let active = -1,
  x = 0,
  y = 0;
const keys = [
  [-3, -0.94],
  [-3.94, 0],
  [-2.06, 0],
  [-3, 0.94],
  [3.7, -0.65],
  [2.65, -0.65],
].map(([px, pz], i) => {
  const cap =
    i < 4
      ? box(0.78, 0.49, 0.78, 0x263550, px, 0, pz, contact)
      : disc(0.44, 0.48, i === 4 ? 0xff775c : 0xffc454, px, 0, pz, contact);
  const bridge = disc(0.33, 0.1, 0x252635, px, 0, pz, contact);
  for (const side of [-1, 1])
    box(0.23, 0.06, 0.42, 0xf7bb54, px + side * 0.16, 0.12, pz, contact);
  const trace = box(
    Math.hypot(px, pz),
    0.04,
    0.064,
    0x539e88,
    px / 2,
    0.11,
    pz / 2,
    board,
  );
  trace.rotation.y = -Math.atan2(pz, px);
  const button = document.createElement("button"),
    cell = document.createElement("span");
  button.textContent = names[i];
  button.onclick = () => {
    active = active === i ? -1 : i;
    update();
  };
  $("keys").append(button);
  $("matrix").append(cell);
  return { cap, bridge, trace, button, cell };
});
function update() {
  const spread = Number($("spread").value) / 100;
  base.position.y = -0.48 - spread * 2.6;
  cover.position.y = 0.73 + spread * 2.25;
  // Rows 0–1 and columns 2–4. Only the scanned row drives low.
  const nets = connectedNets(
    5,
    active < 0 ? [] : [[Math.floor(active / 3), 2 + (active % 3)]],
  );
  let signal = "接点が開いています · 全列 3.3 V";
  keys.forEach(({ cap, bridge, trace, button, cell }, i) => {
    const row = Math.floor(i / 3),
      col = i % 3,
      low = nets[row] === nets[2 + col];
    cap.position.y = 1.11 + spread * 2.4 - (low ? 0.26 : 0);
    bridge.position.y = low ? 0.2 : 0.37 + spread;
    trace.material.color.setHex(low ? 0xffbb38 : 0x539e88);
    cap.material.emissive.setHex(low ? 0xba6500 : 0);
    button.setAttribute("aria-pressed", String(low));
    cell.classList.toggle("active", low);
    const address = "R" + (row + 1) + " C" + (col + 1);
    cell.textContent = address + " " + names[i];
    if (low) signal = address + " → 0 V → " + names[i] + " 検出";
  });
  $("signal").textContent = signal;
  knob.position.set(1.65 + x * 0.4, 1.15 + spread * 2.4, 1.03 - y * 0.4);
  analogTrace.material.emissive.setHex(x || y ? 0x30fbbb : 0);
  $("stick").firstElementChild.style.transform =
    "translate(" +
    x * ($("stick").clientWidth / 2 - 17) +
    "px," +
    -y * ($("stick").clientHeight / 2 - 17) +
    "px)";
  $("analog").textContent = [x, y]
    .map(
      (n, i) =>
        "XY"[i] +
        " " +
        ((1 + n) * 1.65).toFixed(2) +
        " V → " +
        Math.round((1 + n) * 127.5),
    )
    .join("　");
  draw();
}
const pad = $("stick");
function drag(e) {
  const r = pad.getBoundingClientRect(),
    a = (e.clientX - r.left - r.width / 2) / (r.width / 2 - 17),
    b = (r.top + r.height / 2 - e.clientY) / (r.height / 2 - 17);
  const scale = Math.max(1, Math.hypot(a, b));
  x = a / scale;
  y = b / scale;
  update();
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  drag(e);
};
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) drag(e);
};
pad.onlostpointercapture = () => {
  x = y = 0;
  update();
};
pad.onkeydown = (e) => {
  const axes = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
    Enter: [0, 0],
  };
  if (axes[e.key]) {
    e.preventDefault();
    [x, y] = axes[e.key];
    update();
  }
};
$("spread").oninput = update;
$("reset").onclick = () => {
  active = -1;
  x = y = 0;
  update();
};
update();
