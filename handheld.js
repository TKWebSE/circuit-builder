import { installSources } from "./sources.js";
installSources("handheld");
import { viewer, $ } from "./viewer.js";
import { Vector3 } from "three";
const { box, disc, draw } = viewer(14);
const roles = {
  筐体: "前後から基板を支え、操作部を保護します。",
  基板: "各部品を電気的につなぎ、信号や電力を運びます。",
  処理部: "入力と読み出したデータを使って画面や音の状態を決めます。",
  表示部: "処理結果を画素の明暗に変えます。",
  十字キー: "押した方向を接点の状態として伝えます。",
  ボタン: "押下や解放を処理部へ伝えます。",
  スピーカー: "電気信号を振動に変えて音を出します。",
  電源: "処理部や表示部などに動作に必要な電力を供給します。",
  カセット端子: "カセットへ読出位置を伝え、データを受け取る窓口です。",
};
const layers = [];
function place(obj, layer, name) {
  obj.userData.info = name + " ｜ " + roles[name];
  layers.push({ obj, layer, origin: obj.position.clone(), name });
  return obj;
}
for (const layer of [-1, 1]) {
  const shell = place(
    box(4.3, 0.42, 7.3, 0x9daec7, 0, layer < 0 ? -0.36 : 0.64, 0),
    layer,
    "筐体",
  );
  if (layer === 1)
    Object.assign(shell.material, {
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
    });
}
place(box(4, 0.14, 6.9, 0x147262, 0, 0, 0), 0, "基板");
const cpu = place(box(1.22, 0.28, 1.18, 0x142238, 0, 0.24, 0), 0, "処理部");
for (let i = -2; i <= 2; i++)
  for (const side of [-1, 1])
    place(
      box(0.24, 0.09, 0.1, 0xc3ccce, 0.69 * side, 0.14, i * 0.21),
      0,
      "処理部",
    );
const power = place(
  box(1.45, 0.28, 0.71, 0x4289dc, -0.88, 0.23, 2.65),
  0,
  "電源",
);
const port = place(
  box(3, 0.27, 0.65, 0x28324f, 0, 0.23, -2.86),
  0,
  "カセット端子",
);
for (let i = -6; i <= 6; i++)
  place(
    box(0.11, 0.05, 0.46, 0xffbb4d, i * 0.2, 0.38, -2.86),
    0,
    "カセット端子",
  );
place(box(3.6, 0.26, 2.88, 0x29334b, 0, 0.91, -1.6), 1, "表示部");
const lcd = place(box(2.94, 0.08, 2.13, 0xaac878, 0, 1.08, -1.6), 1, "表示部");
const pixel = place(
  box(0.29, 0.06, 0.29, 0x18392a, 0, 1.16, -1.6),
  1,
  "表示部",
);
const pad = place(box(1.45, 0.33, 0.47, 0x283249, -1, 1, 1.07), 1, "十字キー");
place(box(0.47, 0.33, 1.45, 0x283249, -1, 1, 1.07), 1, "十字キー");
const key = place(disc(0.34, 0.33, 0xe55276, 1.47, 1, 0.7), 1, "ボタン");
place(disc(0.34, 0.33, 0xe55276, 0.65, 1, 1.14), 1, "ボタン");
const speaker = place(
  disc(0.57, 0.19, 0x172735, 1, 0.99, 2.54),
  1,
  "スピーカー",
);
for (let i = -2; i <= 2; i++)
  place(
    box(0.07, 0.06, 0.72, 0x8192a9, 1 + i * 0.16, 1.1, 2.54),
    1,
    "スピーカー",
  );

const routes = {
  left: [
    [pad, cpu, lcd],
    "左入力 → 処理 → 表示",
    "十字キーの方向を読み、画面の点を左へ動かします。",
  ],
  right: [
    [pad, cpu, lcd],
    "右入力 → 処理 → 表示",
    "十字キーの方向を読み、画面の点を右へ動かします。",
  ],
  sound: [
    [key, cpu, speaker],
    "ボタン → 処理 → スピーカー",
    "ボタンに対応する音を決め、音声信号を送ります。",
  ],
  read: [
    [port, cpu, lcd],
    "端子 → 処理 → 表示",
    "架空の位置データを受け取り、画面の点を中央に戻します。",
  ],
  power: [
    [power, cpu, lcd],
    "電源 → 処理部・表示部",
    "青色は各部への電力供給を示します。",
  ],
};
const lines = [0, 1].map(() => box(0.065, 0.065, 1, 0xffbc4c, 0, 0, 0));
const zAxis = new Vector3(0, 0, 1);
let mode = "power",
  on = true,
  column = 0;
function update() {
  const spread = Number($("spread").value) / 100;
  const [nodes, route, description] = routes[mode];
  const color = mode === "power" ? 0x5dbaff : 0xffb733;
  for (const { obj, layer, origin } of layers) {
    obj.position.copy(origin);
    obj.position.x += layer * 3.8 * spread;
    obj.position.y += layer * 1.18 * spread;
    obj.material.emissive.setHex(on && nodes.includes(obj) ? color : 0);
    obj.material.emissiveIntensity = 0.48;
  }
  pixel.visible = on;
  pixel.position.x += column * 0.38;
  lcd.material.color.setHex(on ? 0xaac878 : 0x38485a);
  lines.forEach((line, i) => {
    line.visible = on;
    const a = nodes[mode === "power" ? 0 : i].position,
      b = nodes[i + 1].position;
    const direction = new Vector3().subVectors(b, a);
    line.scale.z = direction.length();
    line.position.lerpVectors(a, b, 0.5);
    line.position.y += 0.2;
    line.quaternion.setFromUnitVectors(zAxis, direction.normalize());
    line.material.emissive.setHex(color);
    line.material.color.setHex(color);
  });
  $("route").textContent = on ? route : "電源 OFF · 表示停止";
  $("explain").textContent = on
    ? description
    : "電力が供給されない間は入力を処理できません。";
  $("power").textContent = on ? "電源 ON" : "電源 OFF";
  for (const id of Object.keys(routes))
    if (id !== "power") $(id).disabled = !on;
  draw();
}
for (const id of Object.keys(routes))
  $(id).onclick = () => {
    mode = id;
    if (id === "power") on = !on;
    if (id === "read" || !on) column = 0;
    if (id === "left" || id === "right")
      column = Math.max(-3, Math.min(3, column + (id === "left" ? -1 : 1)));
    update();
  };
for (const name of Object.keys(roles)) $("parts").add(new Option(name, name));
$("parts").onchange = () => {
  $("role").textContent = roles[$("parts").value];
};
$("parts").onchange();
$("detail").textContent = "左から背面・基板・前面。気になる部品をタップ。";
$("spread").oninput = update;
update();
