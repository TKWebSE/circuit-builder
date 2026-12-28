import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { pinIndex, types, part, sample, solve, validate } from "./model.js";
const $ = (s) => document.querySelector(s);
const main = $("main"),
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
const canvas = renderer.domElement;
main.append(canvas);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 150);
const controls = new OrbitControls(camera, canvas);
controls.maxPolarAngle = 1.25;
controls.minZoom = 0.5;
controls.maxZoom = 6;
function render() {
  renderer.render(scene, camera);
}
controls.addEventListener("change", render);
function home() {
  controls.target.set(0, 0, 0);
  camera.position.set(0, 29, 15);
  camera.zoom = 1;
  controls.update();
  render();
}
new ResizeObserver(() => {
  const w = main.clientWidth,
    h = main.clientHeight,
    unit = Math.min(w / 17, Math.max(1, h - 85) / 11);
  renderer.setSize(w, h, false);
  Object.assign(camera, {
    left: -w / unit / 2,
    right: w / unit / 2,
    top: h / unit / 2,
    bottom: -h / unit / 2,
  });
  camera.updateProjectionMatrix();
  render();
}).observe(main);
home();
$("#home").onclick = home;
for (const [id, factor] of [
  ["zoom", 1.4],
  ["out", 1 / 1.4],
])
  $("#" + id).onclick = () => {
    camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 0.5, 6);
    camera.updateProjectionMatrix();
    render();
  };
scene.add(new T.HemisphereLight(0xffffff, 0xbbd4ff, 2));
const sun = new T.DirectionalLight(0xfff5dc, 2.5);
sun.position.set(5, 10, 5);
scene.add(sun);
const loader = new GLTFLoader(),
  models = {};
const { parts: catalog } = await (
  await fetch(window.mobileAssets?.["assets/parts/manifest.json"] ?? "./assets/parts/manifest.json")
).json();
await Promise.all(
  catalog.map(async ({ id, glb }) => {
    const model = (await loader.loadAsync(window.mobileAssets?.["assets/parts/" + glb] ?? "./assets/parts/" + glb)).scene;
    const bounds = new T.Box3().setFromObject(model),
      size = bounds.getSize(new T.Vector3());
    const scale = 2.15 / Math.max(...size.toArray());
    const wrapper = new T.Group();
    wrapper.add(model);
    model.position.sub(bounds.getCenter(new T.Vector3()));
    wrapper.scale.setScalar(scale);
    wrapper.position.y = (size.y * scale) / 2 + 0.08;
    models[id] = wrapper;
  }),
).catch(() => ($("#tip").textContent = "GLB 読込失敗"));
const names = [
  "電池",
  "スイッチ",
  "LED",
  "抵抗",
  "コンデンサ",
  "ダイオード",
  "可変抵抗",
  "ジャック",
];
const symbols = ["±", "⏻", "☀", "Ω", "⊣⊢", "▷|", "↗", "◉"];
const notes = [
  "9 V • 電圧を供給",
  "接続を開閉",
  "A → K • 2 V / 20 mA",
  "電流を制限",
  "電荷を蓄える",
  "一方向に流す",
  "抵抗値を調節",
  "外部との接続",
];
let data = sample(),
  selected = data.parts[1],
  pending = null,
  placing = null,
  moving = false,
  internal = false;
const past = [],
  future = [];
let selectedWire = null;
function reset() {
  selectedWire = null;
  selected = null;
  pending = null;
  placing = null;
  moving = false;
}
function change(fn) {
  past.push(structuredClone(data));
  if (past.length > 80) past.shift();
  future.length = 0;
  reset();
  fn();
  draw();
}
function history(from, to) {
  if (!from.length) return;
  to.push(data);
  data = from.pop();
  reset();
  draw();
}
$("#undo").onclick = () => history(past, future);
$("#redo").onclick = () => history(future, past);
$("#demo").onclick = () =>
  change(() => {
    data = sample();
    selected = data.parts[1];
  });
$("#clear").onclick = () =>
  change(() => {
    data = { version: 2, parts: [], wires: [] };
  });
$("#net").onclick = () => {
  internal = !internal;
  draw();
};
function button(parent, label, fn, active = false) {
  const el = document.createElement("button");
  el.textContent = label;
  el.onclick = fn;
  el.classList.toggle("active", active);
  parent.append(el);
  return el;
}
types.forEach((kind, i) => {
  const el = button($("nav"), names[i], () => {
    reset();
    placing = kind;
    draw();
  });
  el.innerHTML = "<b>" + symbols[i] + "</b>" + names[i];
});
const layer = new T.Group();
scene.add(layer);
const center = (i) =>
  new T.Vector3(((i % 4) - 1.5) * 4, 0, (Math.floor(i / 4) - 1) * 3.6);
const socket = (n) =>
  center(n >> 1).add(new T.Vector3(n % 2 ? 1 : -1, 0.1, 1.27));
// Spread neighboring net IDs around the hue circle. Numbers disambiguate close hues.
const palette = Array.from({ length: 24 }, (_, i) =>
  new T.Color().setHSL((i * 137.508) / 360, 0.82, 0.32, T.SRGBColorSpace),
);

let disposables = [];
function mesh(geometry, color, pos, action) {
  const material = new T.MeshStandardMaterial({ color });
  const obj = new T.Mesh(geometry, material);
  obj.position.copy(pos);
  obj.userData.action = action;
  layer.add(obj);
  disposables.push(geometry, material);
  return obj;
}
function box(x, y, z, color, pos, action) {
  return mesh(new T.BoxGeometry(x, y, z), color, pos, action);
}
function label(str, pos, action) {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d");
  ctx.font = str.length > 1 ? "bold 60px sans-serif" : "bold 72px sans-serif";
  ctx.fillStyle = "#11243e";
  ctx.textAlign = "center";
  ctx.fillText(str, 48, 73);
  const map = new T.CanvasTexture(c);
  const material = new T.SpriteMaterial({ map });
  const obj = new T.Sprite(material);
  obj.scale.setScalar(0.64);
  obj.position.copy(pos);
  obj.userData.action=action;
  layer.add(obj);
  disposables.push(map, material);
}
function draw() {
  layer.clear();
  disposables.forEach((d) => d.dispose());
  disposables = [];
  const { ledId, fault, message, nets } = solve(data);
  $("output").textContent = (fault ? "⚠ " : "") + message;
  $("output").classList.toggle("fault", Boolean(fault));
  $("#undo").disabled = !past.length;
  $("#redo").disabled = !future.length;
  $("#net").classList.toggle("active", internal);
  Array.from($("nav").children).forEach((el, i) =>
    el.classList.toggle("active", types[i] === placing),
  );
  $("#tip").textContent =
    pending !== null
      ? "接続先の穴を選択"
      : moving || placing
        ? "空き枠を選択"
        : "部品を選択  /  穴から穴へ配線";
  box(16.2, 0.44, 11, 0x8197ad, new T.Vector3(0, -0.32, 0));
  for (let slot = 0; slot < 12; slot++) {
    const p = data.parts.find((p) => p.slot === slot);
    const pos = center(slot);
    const action = () => choose(slot, p);
    box(
      3.91,
      0.2,
      3.51,
      p && fault === p.id ? 0xff756f : p && selected === p ? 0x81edda : 0xe0e9f1,
      pos.clone().setY(-0.1),
      action,
    );
    if (p && models[p.kind]) {
      const model = models[p.kind].clone();
      model.position.add(pos);
      model.position.z -= 0.48;
      model.rotation.y = (p.turn * Math.PI) / 2;
      model.userData.action = action;
      layer.add(model);
      if (p.id === ledId) {
        const glow = mesh(
          new T.SphereGeometry(0.57, 24, 16),
          0x44ff55,
          model.position.clone().add(new T.Vector3(0, 0.58, 0)),
          action,
        );
        glow.material.emissive.setHex(0x44ff55);
        const light = new T.PointLight(0x22ff66, 6, 3);
        light.position.copy(glow.position);
        layer.add(light);
      }
    }
    for (let side = 0; side < 2; side++) {
      const n = 2 * slot + side,
        v = socket(n);
      const color = palette[nets[n]];
      if (internal)
        label(
          String(nets[n] + 1),
          v.clone().add(new T.Vector3(side ? -0.55 : 0.55, 0.18, -0.26)),
        );
      if (internal)
        box(
          0.56,
          0.04,
          0.99,
          color,
          v.clone().add(new T.Vector3(0, -0.07, -0.31)),
          () => connect(n),
        );
      for (const offset of [0, -0.62]) {
        mesh(
          new T.CylinderGeometry(0.245, 0.245, 0.09, 24),
          pending !== null && nets[pending] === nets[n] ? 0xffac23 : color,
          v.clone().add(new T.Vector3(0, 0, offset)),
          () => connect(n),
        ).userData.socket = true;
      }
      if (p)
        label(
          (p.kind === "battery" ? "+−" : p.kind === "led" ? "AK" : "12")[
            pinIndex(p, side)
          ],
          v.clone().add(new T.Vector3(side ? 0.53 : -0.53, 0.18, -0.26)),
          () => connect(n),
        );
    }
  }
  data.wires.forEach((wire, i) => {
    const [a, b] = wire.map(socket);
    const mid = a.clone().lerp(b, 0.5);
    mid.y = 1.2 + a.distanceTo(b) * 0.32;
    const path = new T.QuadraticBezierCurve3(a, mid, b);
    mesh(
      new T.TubeGeometry(path, 36, selectedWire === i ? 0.16 : 0.11, 10),
      palette[nets[wire[0]]],
      new T.Vector3(),
      () => {
        reset();
        selectedWire = i;
        draw();
      },
    ).userData.wire=true;
  });
  inspector(nets);
  render();
}
function choose(slot, p) {
  if (!p && placing) {
    const item = part(placing, slot);
    change(() => {
      data.parts.push(item);
      selected = item;
    });
  } else if (!p && moving) {
    const item = selected;
    change(() => {
      item.slot = slot;
      selected = item;
    });
  } else {
    reset();
    selected = p;
    draw();
  }
}
function connect(n) {
  if (pending === null) {
    reset();
    pending = n;
    draw();
    return;
  }
  const a = pending;
  if (
    a !== n &&
    data.wires.length < 100 &&
    !data.wires.some((w) => w.includes(a) && w.includes(n))
  )
    change(() => data.wires.push([a, n]));
  else {
    reset();
    draw();
  }
}
function inspector(nets) {
  const panel = $("section"),
    p = selected;
  panel.replaceChildren();
  function sockets(slot, parent=panel){
    const item=data.parts.find(p=>p.slot===slot);
    const labels=item?.kind==="led"?"AK":item?.kind==="battery"?"+−":"12";
    for(let side=0;side<2;side++){
      const n=slot*2+side;
      button(parent,(side?"右 ":"左 ")+labels[item?pinIndex(item,side):side],()=>connect(n));
    }
  }
  if (selectedWire !== null) {
    const index = selectedWire;
    const wire = data.wires[index];
    panel.append(
      "ネット " +
        (nets[wire[0]] + 1) +
        " · " +
        wire.map((n) => 1 + (n >> 1) + (n % 2 ? "右" : "左")).join(" ↔ "),
    );
    button(panel, "配線を削除", () =>
      change(() => data.wires.splice(index, 1)),
    );
    button(panel, "取消", () => {
      reset();
      draw();
    });
    return;
  }
  if (placing || moving || pending !== null) {
    if (pending!==null) {
      const dest=document.createElement("select");
      dest.setAttribute("aria-label","接続先の枠");
      for(let i=0;i<12;i++){
        const item=data.parts.find(p=>p.slot===i);
        dest.add(new Option((i+1)+" "+(item?names[types.indexOf(item.kind)]:"空き"),i));
      }
      dest.value=String(pending>>1);
      const targets=document.createElement("span");
      dest.onchange=()=>{targets.replaceChildren();sockets(Number(dest.value),targets)};
      panel.append(dest,targets);dest.onchange();
    }
    if (placing) panel.append(notes[types.indexOf(placing)]);
    button(panel, "取消", () => {
      reset();
      draw();
    });
    return;
  }
  if (!p) {
    panel.append("ドラッグで回転 · ピンチで拡大");
    return;
  }
  const i = types.indexOf(p.kind);
  panel.append(names[i] + " · " + notes[i]);
  sockets(p.slot);
  const edit = (fn) =>
    change(() => {
      fn();
      selected = p;
    });
  if (i === 1)
    button(
      panel,
      p.on ? "● ON" : "○ OFF",
      () => edit(() => (p.on = !p.on)),
      p.on,
    );
  if (i === 3) {
    const select = document.createElement("select");
    for (const r of [100, 330, 470, 1000])
      select.add(new Option(r + " Ω", r, false, p.ohms === r));
    select.onchange = () => edit(() => (p.ohms = Number(select.value)));
    panel.append(select);
  }
  button(panel, "移動", () => {
    moving = true;
    draw();
  });
  button(panel, "↻ 180°", () => edit(() => (p.turn = (p.turn + 2) % 4)));
  button(panel, "削除", () =>
    change(() => data.parts.splice(data.parts.indexOf(p), 1)),
  );
}
let start;
canvas.addEventListener("pointerdown", (e) => (start = e.isPrimary ? e : null));
canvas.addEventListener("pointerup", (e) => {
  if (
    !start ||
    e.button ||
    Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6
  )
    return;
  const rect = canvas.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: ((e.clientX - rect.left) * 2) / rect.width - 1,
      y: 1 - ((e.clientY - rect.top) * 2) / rect.height,
    },
    camera,
  );
  const hits = ray.intersectObjects(layer.children);
  // Only skip an arch while wiring. Stop at the first opaque part or board.
  let wire;
  for (const hit of hits) {
    let obj=hit.object;
    while(obj && !obj.userData.action) obj=obj.parent;
    if(!obj)continue;
    if(obj.userData.wire && pending!==null){wire??=obj;continue}
    if(wire && !obj.userData.socket)return wire.userData.action();
    return obj.userData.action();
  }
  if(wire)return wire.userData.action();
  reset();
  draw();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    reset();
    draw();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    $(e.shiftKey ? "#redo" : "#undo").click();
  }
});
const storage = $("#storage"),
  input = $("input");
$("#files").onclick = () => storage.showModal();
$("#help").onclick = () => $("#guide").showModal();
const key = "circuit-builder-v1";
function restore(raw) {
  const next = validate(JSON.parse(raw));
  change(() => (data = next));
}
$("#save").onclick = () => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    storage.close();
  } catch {
    alert("保存できません");
  }
};
$("#load").onclick = () => {
  try {
    restore(localStorage.getItem(key));
    storage.close();
  } catch {
    alert("保存データがありません");
  }
};
$("#download").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  a.download = "circuit.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("#upload").onclick = () => input.click();
input.onchange = async () => {
  try {
    restore(await input.files[0].text());
    storage.close();
  } catch {
    alert("読み込めない回路です");
  } finally {
    input.value = "";
  }
};
draw();
try {
  if (!localStorage.getItem("guided")) {
    $("#guide").showModal();
    localStorage.setItem("guided", "1");
  }
} catch {}

const book = $("#book");
if (window.mobileAssets) {
  $("#portable").remove();
  $("#offlineNote").textContent = "端末版 · 保存にはJSON書き出しをおすすめします。";
}

const lessons = [
  "仮想端子は＋と−。スイッチを切って回路が開くと電流はどうなる？",
  "ONで端子1と2がつながります。OFFでLEDが消えることを確認しよう。",
  "陽極Aから陰極Kへ電流が流れます。180°回転して逆極性を試そう。",
  "向きはありません。470 Ωから1 kΩに変えると電流はどうなる？",
  "電荷を一時的に蓄えます。小さな直方体の両端に注目。",
  "一方向に流れやすい部品です。帯の位置を探してみよう。",
  "調整ねじで抵抗値を変える部品です。端子の本数を観察しよう。",
  "プラグとの接点で信号を受け渡します。差込口と基板側の脚を比べよう。",
];

// Capture each model once using the existing WebGL context.
function thumbnail(kind) {
  const frame = document.createElement("canvas");
  frame.width = frame.height = 180;
  frame.setAttribute("aria-label", names[types.indexOf(kind)] + "の外観");
  const preview = new T.Scene();
  const copy = models[kind].clone();
  copy.position.y = 0;
  preview.add(copy, sun.clone(), new T.HemisphereLight(0xffffff, 0xbbd4ff, 2));
  const lens = new T.OrthographicCamera(-1.55, 1.55, 1.55, -1.55, 0.1, 30);
  lens.position.set(3, 3, 6);
  lens.lookAt(0, 0, 0);
  const size = Math.min(canvas.width, canvas.height);
  renderer.setViewport(0, 0, size / renderer.getPixelRatio(), size / renderer.getPixelRatio());
  renderer.render(preview, lens);
  frame.getContext("2d").drawImage(canvas, 0, canvas.height - size, size, size, 0, 0, 180, 180);
  return frame;
}
function buildBook() {
  function add(parent, tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  types.forEach((kind, i) => {
    const item = catalog.find(p => p.id === kind);
    const card = add(book, "article", "");
    if (models[kind]) card.append(thumbnail(kind));
    else add(card, "small", "画像なし");
    const body = add(card, "div", "");
    add(body, "h4", names[i] + (i < 4 ? " · 直列計算" : " · 観察用"));
    add(body, "b", notes[i]);
    add(body, "p", lessons[i]);
    const source = add(body, "details", "");
    add(source, "summary", "モデルと出典");
    add(source, "small", item.label_ja + " · STEP → GLB");
    const link = add(source, "a", item.source_provider + " / " + item.license);
    link.href = item.source_url;
    link.target = "_blank";
    link.rel = "noopener";
    button(body, "作業台で選ぶ", () => {
      book.close();
      $("nav").children[i].click();
    });
  });
  renderer.setViewport(0, 0, canvas.width / renderer.getPixelRatio(), canvas.height / renderer.getPixelRatio());
  render();
}
$("#library").onclick = () => {
  if (!book.querySelector("article")) buildBook();
  book.showModal();
};
