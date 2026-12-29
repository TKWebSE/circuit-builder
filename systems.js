import { installSources } from "./sources.js";
installSources("systems");
import { viewer, $ } from "./viewer.js";
import { Vector3 } from "three";

const lessons = {
  sp: [
    "GBA SP",
    "一画面と充電制御",
    "上に画面、下に操作部。充電時と使用時で電力の行き先を比べよう。",
  ],
  ds: [
    "Nintendo DS",
    "二画面とタッチ入力",
    "下画面の位置を読み取り、処理した結果を上画面に表示する例です。",
  ],
  "3ds": [
    "Nintendo 3DS",
    "二画面と左右の視点差",
    "タッチ入力に加え、立体視の原理を上画面の二つの目印で比べます。",
  ],
  switch: [
    "Nintendo Switch",
    "一画面と着脱式の操作部",
    "分解スライダーで左右の入力部を離し、中央の表示部との関係を観察しよう。",
  ],
};
const param = new URLSearchParams(window.mobileAssets ? location.hash.split("?")[1] : location.search).get("model");
const model = Object.hasOwn(lessons, param) ? param : "sp";
const sp = model === "sp",
  detached = model === "switch",
  stereo = model === "3ds";
const [name, feature, intro] = lessons[model];
$("name").textContent = name;
$("feature").textContent = feature;
$("intro").textContent = intro;
document
  .querySelector('nav a[href="?model=' + model + '"]')
  .setAttribute("aria-current", "page");
$("fold").hidden = detached;
$("touch").hidden = sp || detached;
const { box, disc, draw } = viewer(detached ? 14 : 11);
const parts = [];
function part(obj, info, layer = 0, side = 0) {
  obj.userData.info = info;
  parts.push({ obj, info, layer, side, origin: obj.position.clone() });
  return obj;
}
const width = sp ? 4.9 : detached ? 6.9 : 8.2;
const center = detached ? 0 : 1.85;
const shell = sp ? 0x7284e5 : stereo ? 0x2196a5 : 0xa5b7c9;
part(
  box(width, 0.35, 3.6, shell, 0, -0.36, center),
  "背面 ｜ 基板を支える外装",
  -1,
);
part(
  box(width - 0.25, 0.14, 3.36, 0x146b58, 0, -0.09, center),
  "基板 ｜ 電力と信号を各部へ伝えます。",
);
const cpu = part(
  box(1.05, 0.24, 0.9, 0x1d253d, 0, 0.11, center - 0.55),
  "処理部 ｜ 入力から画面や音の状態を決めます。",
);
const battery = part(
  box(1.65, 0.25, 0.74, 0x337dcc, -0.42, 0.11, center + 0.76),
  "蓄電部 ｜ エネルギーを蓄え、電力を供給します。",
);
const speaker = part(
  disc(0.38, 0.19, 0x273143, width / 2 - 0.63, 0.12, center + 1.03),
  "スピーカー ｜ 音声信号を振動に変えます。",
);
const front = part(
  box(width, 0.2, 3.58, shell, 0, 0.33, center),
  "操作面 ｜ 表側の部品を保持します。",
  1,
);
Object.assign(front.material, {
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
});
const edge = detached ? 4.02 : width / 2 - 0.85;
const keyInfo = "入力部 ｜ ボタンの接点から押下を読み取ります。";
for (const side of [-1, 1]) {
  if (detached) {
    part(
      box(
        1.14,
        0.66,
        3.6,
        side < 0 ? 0x42a6b6 : 0xe47651,
        side * edge,
        0.04,
        0,
      ),
      "着脱式入力部 ｜ 本体から離しても操作情報を送る構成。",
      1,
      side,
    );
    part(
      disc(0.35, 0.28, 0x19263c, side * edge, 0.54, side * 0.73),
      "スティック ｜ 傾いた方向と量を入力します。",
      1,
      side,
    );
  }
}
const keyZ = detached ? 0.59 : center;
const key = part(
  box(1, 0.21, 0.32, 0x23344c, -edge, 0.54, keyZ),
  keyInfo,
  1,
  -1,
);
part(box(0.32, 0.21, 1, 0x23344c, -edge, 0.54, keyZ), keyInfo, 1, -1);
const action = part(
  disc(
    0.22,
    0.22,
    0xff794f,
    edge + 0.19,
    0.54,
    detached ? -0.82 : center - 0.18,
  ),
  keyInfo,
  1,
  1,
);
part(
  disc(
    0.22,
    0.22,
    0xffca65,
    edge - 0.21,
    0.54,
    detached ? -0.38 : center + 0.16,
  ),
  keyInfo,
  1,
  1,
);
let hinge, screen, touch, charge, inlet;
if (!detached) {
  hinge = part(
    disc(0.22, width - 0.4, 0x556780, 0, 0.74, 0),
    "ヒンジ ｜ 上下をつなぐ回転軸。画面への信号は接続部を通ります。",
  );
  hinge.rotation.z = Math.PI / 2;
  part(
    box(width, 0.36, 3.56, shell, 0, 0, -1.87),
    "上面 ｜ 表示部を保持してヒンジを軸に回転します。",
    2,
  );
}
const screenWidth = detached ? 6.14 : stereo ? 5.5 : 3.96;
const screenZ = detached ? 0 : -1.87;
const screenY = detached ? 0.5 : 0.24;
const layer = detached ? 1 : 2;
screen = part(
  box(screenWidth, 0.1, 2.74, 0x55bdb4, 0, screenY, screenZ),
  "表示部 ｜ 処理結果を画素の明暗や色で表します。",
  layer,
);
const point = part(
  disc(0.135, 0.055, 0x102342, 0, screenY + 0.09, screenZ),
  "表示例 ｜ 入力に応じて位置が変わります。",
  layer,
);
const other = part(
  disc(0.135, 0.055, 0xffcd67, 0, screenY + 0.09, screenZ),
  "右目用の視点を表す目印。",
  layer,
);
if (sp) {
  inlet = part(
    box(0.5, 0.22, 0.52, 0xacc2ce, -1.89, 0.1, 0.57),
    "給電入力 ｜ 外から電力を受け取るブロック。",
  );
  charge = part(
    box(0.73, 0.24, 0.53, 0xc57446, -1.19, 0.1, 1.21),
    "充電制御 ｜ 蓄電部に送る電力を管理します。",
  );
} else if (!detached) {
  touch = part(
    box(4, 0.11, 2.59, 0x96bcd6, 0, 0.52, center),
    "下画面 ｜ 表示に重ねた入力面で位置を読み取ります。",
    1,
  );
}
const cursor =
  touch &&
  part(
    disc(0.13, 0.06, 0x152945, 0, 0.62, center),
    "入力位置 ｜ 横と縦の座標を処理部に渡します。",
    1,
  );
const routes = {
  方向入力: [
    [key, cpu, screen],
    "方向キー → 処理 → 表示",
    "押すたびに表示点が右へ移動します。",
  ],
  音声: [
    [action, cpu, speaker],
    "ボタン → 処理 → スピーカー",
    "押下に応じた音声信号がスピーカーへ届きます。",
  ],
  電力: [
    [battery, cpu, screen],
    "蓄電部 → 処理部・表示部",
    "蓄えたエネルギーで各部に電力を供給します。",
  ],
};
if (sp)
  routes["充電"] = [
    [inlet, charge, battery],
    "給電入力 → 充電制御 → 蓄電部",
    "電力を制御し、エネルギーを蓄える流れです。",
  ];
if (touch)
  routes["タッチ"] = [
    [cursor, cpu, screen],
    "下画面 → 座標処理 → 上画面",
    "左上を原点に、横と縦をそれぞれ 0〜100 で表します。",
  ];
if (stereo)
  routes["視点差"] = [
    [cpu, screen, other],
    "処理 → 左右の視点別の絵",
    "紺と黄は左右の目に対応する同じ点。二つの見え方のずれが奥行きの手がかりです。実際の立体表示は行いません。",
  ];
if (detached)
  routes["分離入力"] = [
    [key, cpu, screen],
    "離した操作部 → 本体 → 画面",
    "離れた入力部から無線で操作情報が届く例です。光る線は情報の流れを示します。",
  ];
let mode = sp ? "充電" : detached ? "分離入力" : "タッチ",
  x = 0.5,
  y = 0.5;
const lines = [0, 1].map(() => box(0.06, 0.06, 1, 0xffffff, 0, 0, 0));
const axis = new Vector3(1, 0, 0);
const forward = new Vector3(0, 0, 1);
function update() {
  const spread = Number($("spread").value) / 100;
  const angle = Number($("angle").value);
  $("degrees").textContent = angle + "°";
  const [nodes, path, why] = routes[mode];
  const color = ["電力", "充電"].includes(mode) ? 0x419aff : 0xffa532;
  // Rotate in hinge-local coordinates; exploded spacing is independent of the opening angle.
  const pivot = 1.06 + spread * 1.7;
  for (const { obj, origin, layer, side } of parts) {
    obj.position.copy(origin);
    if (obj === point || obj === cursor) {
      obj.position.x = (x - 0.5) * 3.45;
      obj.position.z += (y - 0.5) * 2.1;
    }
    if (layer === 2) {
      obj.rotation.x = ((180 - angle) * Math.PI) / 180;
      obj.position.applyAxisAngle(axis, obj.rotation.x);
      obj.position.y += pivot;
    } else if (obj === hinge) obj.position.y = pivot;
    else obj.position.y += layer * spread * 1.57;
    if (!detached) obj.position.y -= 0.8 + spread * 0.5;
    if (detached) obj.position.x += side * spread * 1.68;
    obj.material.emissive.setHex(nodes.includes(obj) ? color : 0);
    obj.material.emissiveIntensity = 0.48;
  }
  other.visible = mode === "視点差";
  if (other.visible) {
    other.position.copy(point.position);
    other.position.x += 0.46;
    point.position.x -= 0.46;
  }
  lines.forEach((line, i) => {
    const a = nodes[mode === "電力" ? 0 : i].position,
      b = nodes[i + 1].position;
    const d = new Vector3().subVectors(b, a);
    line.scale.z = d.length();
    line.position.lerpVectors(a, b, 0.5);
    line.position.y += 0.14;
    line.quaternion.setFromUnitVectors(forward, d.normalize());
    line.material.color.setHex(color);
    line.material.emissive.setHex(color);
  });
  $("path").textContent = path;
  $("why").textContent = why;
  for (const button of $("actions").children)
    button.setAttribute("aria-pressed", String(button.textContent === mode));
  const marker = $("surface").firstElementChild;
  marker.style.left = x * 100 + "%";
  marker.style.top = y * 100 + "%";
  $("xy").textContent =
    "X " + Math.round(x * 100) + "　Y " + Math.round(y * 100);
  draw();
}
for (const label of Object.keys(routes)) {
  const button = document.createElement("button");
  button.textContent = label;
  button.onclick = () => {
    mode = label;
    if (mode === "方向入力") x = x >= 0.99 ? 0 : Math.min(1, x + 0.2);
    if (mode === "分離入力") $("spread").value = 100;
    if (mode === "視点差") x = y = 0.5;
    update();
  };
  $("actions").append(button);
}
const surface = $("surface");
const clamp = (n) => Math.max(0, Math.min(1, n));
function move(a, b) {
  x = clamp(a);
  y = clamp(b);
  mode = "タッチ";
  update();
}
function locate(e) {
  const r = surface.getBoundingClientRect();
  move((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
}
surface.onpointerdown = (e) => {
  surface.setPointerCapture(e.pointerId);
  locate(e);
};
surface.onpointermove = (e) => {
  if (surface.hasPointerCapture(e.pointerId)) locate(e);
};
surface.onkeydown = (e) => {
  const delta = {
    ArrowLeft: [-0.05, 0],
    ArrowRight: [0.05, 0],
    ArrowUp: [0, -0.05],
    ArrowDown: [0, 0.05],
  }[e.key];
  if (delta) {
    e.preventDefault();
    move(x + delta[0], y + delta[1]);
  }
};
$("angle").oninput = $("spread").oninput = update;
$("detail").textContent = detached
  ? "左右の操作部と中央の画面を比べよう。"
  : "ヒンジを軸に上面を動かしてみよう。";
update();
if (window.mobileAssets) {
  for (const link of document.querySelectorAll("nav a[href^='?']")) {
    link.href = "#systems" + link.getAttribute("href");
  }
}
