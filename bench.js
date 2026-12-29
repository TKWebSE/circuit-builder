import { installSources } from "./sources.js";
installSources("board");
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { definitions, resistanceOptions, lessonStep, pinIndex, types, part, sample, solve, validate } from "./model.js";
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
let data = sample(),
  selected = data.parts[1],
  pending = null,
  placing = null,
  moving = false,
  internal = false;
const draftKey = "circuit-builder-session-v2";
let baseline = JSON.stringify(data);
try {
  const draft = sessionStorage.getItem(draftKey);
  if (draft) {
    data = validate(JSON.parse(draft));
    selected = null;
    sessionStorage.removeItem(draftKey);
  }
} catch { /* Private file viewers can deny storage. */ }
let training = null, exercise = null;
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
  const el = button($("nav"), definitions[kind].name, () => {
    reset();
    placing = kind;
    draw();
  });
  el.innerHTML = "<b>" + definitions[kind].icon + "</b>" + definitions[kind].name;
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
  const { ledId, fault, message, nets, current, directions } = solve(data);
  $("output").textContent = (fault ? "⚠ " : "") + message;
  $("output").classList.toggle("fault", Boolean(fault));
  $("#undo").disabled = !past.length;
  $("#redo").disabled = !future.length;
  $("#net").classList.toggle("active", internal);
  Array.from($("nav").children).forEach((el, i) =>
    el.classList.toggle("active", types[i] === placing),
  );
  $("#tip").textContent = exercise ? "黄色が目印 ・ 仮想端子のみ" : training ? "観察中 · ドラッグで回転" :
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
    const tile = box(
      3.91,
      0.2,
      3.51,
      p && fault === p.id ? 0xff756f : p && selected === p ? 0x81edda : 0xe0e9f1,
      pos.clone().setY(-0.1),
      action,
    );
    tile.userData.slot = slot;
    if (exercise && goal()?.slot === slot) tile.material.color.setHex(0xffd160);
    if (p && models[p.kind]) {
      const model = models[p.kind].clone();
      model.position.add(pos);
      model.position.z -= 0.48;
      model.rotation.y = (p.turn * Math.PI) / 2;
      model.userData.action = action;
      layer.add(model);
      if (p.id === ledId) {
        const badge = document.createElement("canvas");
        badge.width = 256;
        badge.height = 72;
        const ctx = badge.getContext("2d");
        ctx.fillStyle = fault ? "#922734" : "#0d3448";
        ctx.fillRect(0, 0, 256, 72);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 47px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(current.toFixed(1) + " mA", 128, 53);
        const map = new T.CanvasTexture(badge);
        const material = new T.SpriteMaterial({map});
        const tag = new T.Sprite(material);
        tag.position.copy(pos).add(new T.Vector3(0, 3.35, -0.85));
        tag.scale.set(2.85, .8, 1);
        tag.userData.action = action;
        layer.add(tag);
        disposables.push(map, material);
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
      const color = exercise && goal()?.pair ? (goal().pair.includes(n) ? 0xffd160 : 0x597188) : palette[nets[n]];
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
        const hole = mesh(
          new T.CylinderGeometry(0.245, 0.245, 0.09, 24),
          pending !== null && nets[pending] === nets[n] ? 0xffac23 : color,
          v.clone().add(new T.Vector3(0, 0, offset)),
          () => connect(n),
        );
        Object.assign(hole.userData,{socket:true, pin:n});
      }
      if (p)
        label(
          definitions[p.kind].pins[
            pinIndex(p, side)
          ],
          v.clone().add(new T.Vector3(side ? 0.53 : -0.53, 0.18, 0.22)),
          action,
        );
    }
  }
  data.wires.forEach((wire, i) => {
    const [a, b] = wire.map(socket);
    const mid = a.clone().lerp(b, 0.5);
    mid.y = 1.2 + a.distanceTo(b) * 0.32;
    const path = new T.QuadraticBezierCurve3(a, mid, b);
    const jumper = mesh(
      new T.TubeGeometry(path, 36, selectedWire === i ? 0.16 : 0.11, 10),
      palette[nets[wire[0]]],
      new T.Vector3(),
      () => {
        reset();
        selectedWire = i;
        draw();
      },
    );
    jumper.userData.wire = true;
    if (directions?.[i]) {
      const arrow = mesh(new T.ConeGeometry(.22, .52, 12), 0xffc54e,
        path.getPoint(.5), jumper.userData.action);
      arrow.userData.wire = true;
      arrow.material.emissive.setHex(0x925200);
      arrow.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),
        path.getTangent(.5).multiplyScalar(directions[i]));
    }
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
    const labels=item ? definitions[item.kind].pins : "12";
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
        dest.add(new Option((i+1)+" "+(item?definitions[item.kind].name:"空き"),i));
      }
      dest.value=String(pending>>1);
      const targets=document.createElement("span");
      dest.onchange=()=>{targets.replaceChildren();sockets(Number(dest.value),targets)};
      panel.append(dest,targets);dest.onchange();
    }
    if (placing) panel.append(definitions[placing].note);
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
  const kind = p.kind;
  const info = definitions[kind];
  const summary = document.createElement("span");
  summary.textContent = "枠" + (p.slot + 1) + " · " + info.name + " · " + info.note +
    (info.simulated ? "" : " · 観察用") + " · 左右N" + (nets[2*p.slot]+1) + "/N" + (nets[2*p.slot+1]+1);
  panel.append(summary);
  sockets(p.slot);
  const edit = (fn) =>
    change(() => {
      fn();
      selected = p;
    });
  if (kind === "switch")
    button(
      panel,
      p.on ? "● ON" : "○ OFF",
      () => edit(() => (p.on = !p.on)),
      p.on,
    );
  if (kind === "resistor") {
    const select = document.createElement("select");
    for (const r of resistanceOptions)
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
  if (training && !exercise) return;
  if (
    !start ||
    e.button ||
    Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6
  )
    return;
  if (exercise) return attemptAt(e);
  const hits = intersections(e);
  // Skip only jumper geometry when a socket is directly underneath.
  // A closer solid model always terminates the search.
  let wire;
  for (const hit of hits) {
    let obj=hit.object;
    while(obj && !obj.userData.action) obj=obj.parent;
    if(!obj)continue;
    if(obj.userData.wire){wire??=obj;continue}
    if(wire && !obj.userData.socket && !obj.isSprite)return wire.userData.action();
    return obj.userData.action();
  }
  if(wire)return wire.userData.action();
  reset();
  draw();
});
window.addEventListener("keydown", (e) => {
  if (training || document.querySelector("dialog[open]")) return;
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
  if (!localStorage.getItem("guided") && selected) {
    $("#quests").showModal();
    localStorage.setItem("guided", "1");
  }
} catch {}

const book = $("#book");
if (window.mobileAssets) {
  $("#portable").remove();
  $("#offlineNote").textContent = "端末版 · 保存にはJSON書き出しをおすすめします。";
}

// Capture each model once using the existing WebGL context.
function thumbnail(kind) {
  const frame = document.createElement("canvas");
  frame.width = frame.height = 180;
  frame.setAttribute("aria-label", definitions[kind].name + "の外観");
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
    const figure = add(card, "figure", "");
    if (models[kind]) figure.append(thumbnail(kind));
    else add(figure, "small", "画像なし");
    const info = definitions[kind];
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 100 56");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", info.name + (kind === "jack" ? "の模式図" : "の回路記号"));
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", info.symbol);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2.6");
    svg.append(path);
    figure.append(svg);
    add(figure, "figcaption", "左 " + info.pins[0] + "　右 " + info.pins[1]);
    const body = add(card, "div", "");
    add(body, "h4", definitions[kind].name + (info.simulated ? " · 直列計算" : " · 観察用"));
    add(body, "b", definitions[kind].note);
    add(body, "p", definitions[kind].lesson);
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

const leave = $("#leave");
let destination;
for (const link of document.querySelectorAll('a[href="controller.html"], a[href="catalog.html"], a[href="assets/parts/manifest.json"], a[href="#controller"], a[href="#catalog"], a[href="#credits"]')) {
  link.addEventListener("click", event => {
    const raw = JSON.stringify(data);
    if (raw === baseline) {
      try { sessionStorage.removeItem(draftKey); } catch {}
      return;
    }
    event.preventDefault();
    destination = link.href;
    try {
      sessionStorage.setItem(draftKey, raw);
      $("#draftInfo").textContent = "同じタブの作業台に戻ると一時保存した回路を復元します。";
    } catch {
      $("#draftInfo").textContent = "一時保存できません。移動すると作業中の回路が消えます。";
    }
    leave.showModal();
  });
}
$("#exportFirst").onclick = () => $("#download").click();
leave.addEventListener("close", () => {
  if (!destination) return;
  try { sessionStorage.removeItem(draftKey); } catch {}
});
$("#stay").onclick = () => leave.close();
$("#proceed").onclick = () => {
  const url = destination;
  destination = null;
  leave.close();
  location.assign(url);
};

const quests = $("#quests");
$("#openQuests").onclick = () => quests.showModal();
$("#benchEntry").onclick = () => quests.close();
$("#bookEntry").onclick = () => {
  quests.close();
  $("#library").click();
};
const previewKey = "led-preview-v1";
let previewIndex = 0;
try {
  const saved = Number(localStorage.getItem(previewKey));
  if (Number.isInteger(saved) && saved >= 0 && saved <= 6) previewIndex = saved;
} catch {}
function previewLabel() {
  $("#startLesson").textContent = previewIndex === 6 ? "見本を再生（観察済み）" :
    previewIndex ? "見本の続き ・ " + (previewIndex + 1) + "/7" : "見本を見る ・ 7ステップ";
}
previewLabel();
const steps = [
  "電池・スイッチ・抵抗・LEDの位置を確認。まだ配線はありません。",
  "電池の＋からスイッチの左へ。回路は開いたままです。",
  "スイッチの右と470 Ωの抵抗を接続。",
  "抵抗の反対側からLEDのAへ。Kに戻り道が必要です。",
  "Kから電池の−へ。金色の矢印は電流の向き。7 V ÷ 470 Ω ≈ 14.9 mA。",
  "スイッチを開くと電流が止まり、LEDが消えます。",
  "再び閉じ、330 Ωに変更。21.2 mA は模型の警告境界20 mAを超えます。",
];
function showStep(index) {
  training.index = index;
  previewIndex = index;
  previewLabel();
  try { localStorage.setItem(previewKey, String(index)); } catch {}
  data = lessonStep(index);
  $("#instruction").textContent = (index + 1) + "/" + steps.length + "　" + steps[index];
  $("#backStep").disabled = index === 0;
  $("#nextStep").disabled = index === steps.length - 1;
  draw();
}
$("#startLesson").onclick = () => {
  $("#quests").close();
  training = { data, selected };
  reset();
  document.body.classList.add("training");
  $("#lesson").hidden = false;
  home();
  showStep(previewIndex === 6 ? 0 : previewIndex);
};
$("#backStep").onclick = () => showStep(training.index - 1);
$("#nextStep").onclick = () => showStep(training.index + 1);
$("#endLesson").onclick = () => {
  ({ data, selected } = training);
  training = null;
  document.body.classList.remove("training");
  $("#lesson").hidden = true;
  draw();
};

function intersections(e) {
  const rect = canvas.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: ((e.clientX - rect.left) * 2) / rect.width - 1,
      y: 1 - ((e.clientY - rect.top) * 2) / rect.height,
    },
    camera,
  );
  return ray.intersectObjects(layer.children);
}

// Progress is a prefix of accepted actions. Never store or mutate a free build here.
const tasks = [
  {step:1, kind:"led", slot:7, why:"光る部品です。白いブレッドボードは穴を線でつなぎます。PCBは導体のパターンを使います。"},
  {step:2, kind:"battery", slot:4, why:"電圧を与える電源です。この模型では9 Vとします。"},
  {step:3, kind:"switch", slot:5, why:"道を開いたり閉じたりします。最初はOFFです。"},
  {step:4, kind:"resistor", slot:6, why:"電流を抑えるために470 Ωの抵抗を使います。"},
  {step:5, pair:[8,10], why:"電池の＋からスイッチまで線を引きます。"},
  {step:5, pair:[11,12], why:"スイッチの反対側と抵抗をつなぎます。"},
  {step:6, pair:[13,14], why:"抵抗からLEDの陽極Aへ。まだ電流は流れません。"},
  {step:6, pair:[15,9], why:"陰極Kから電池の−へ戻る道を作ります。"},
  {step:7, why:"スイッチを閉じると、電流が一周できるでしょうか？"}
];
const progressKey = "led-practice-v1";
let completed = 0;
try {
  const count = Number(localStorage.getItem(progressKey));
  if (Number.isInteger(count) && count >= 0 && count <= tasks.length) completed = count;
} catch {}
function practiceLabel(){
  $("#practice").textContent = completed === tasks.length ? "達成済み ・ もう一度" :
    completed ? "続きから ・ " + tasks[completed].step + "/7" : "空から作る ・ 7ステップ";
}
practiceLabel();
const goal = () => tasks[completed];
const hint = message => $("#feedback").textContent = message;
function pinName(n){
  const p = data.parts.find(p=>p.slot === Math.floor(n/2));
  return definitions[p.kind].name + " " + definitions[p.kind].pins[n%2];
}
function refreshTask(count){
  completed = count;
  reset();
  data = {version:2,parts:[],wires:[]};
  for(const t of tasks.slice(0,count)){
    if(t.kind) data.parts.push({...part(t.kind,t.slot),on:t.kind !== "switch"});
    else if(t.pair) data.wires.push([...t.pair]);
    else data.parts.find(p=>p.kind==="switch").on = true;
  }
  practiceLabel();
  const t = goal();
  const actions = $("#actions");
  actions.replaceChildren();
  $("#previous").disabled = !count;
  $("#phase").textContent = t ? "LED  /  " + t.step + " of 7" : "LED  /  7 of 7";
  hint("");
  if(t?.kind){
    const name = definitions[t.kind].name;
    $("#goal").textContent = name + "を選ぼう";
    const pick = button(actions,name,()=>{
      placing = t.kind;
      pick.classList.add("active");
      hint("黄色の枠をタップ、または配置ボタンへ。");
    });
    pick.id = "pick";
    enableDrop(pick,t.kind);
    button(actions,"枠" + (t.slot+1) + "に置く",()=>placeAt(t.slot)).id="place";
    hint("部品を黄色の枠へドラッグ、または順に選択。");
  } else if(t?.pair){
    $("#goal").textContent = "黄色い穴をつなごう";
    for(const n of t.pair) button(actions,pinName(n),()=>joinAt(n));
    hint("穴または端子ボタンを2つ選択。");
  } else if(t){
    $("#goal").textContent = "点灯を確かめよう";
    button(actions,"スイッチをON",()=>refreshTask(count+1));
  } else {
    $("#goal").textContent = solve(data).lit ? "点灯成功！" : "接続を確認してください";
    button(actions,"OFFに戻す",()=>refreshTask(count-1));
  }
  $("#why").textContent = t?.why ?? "模型では (9 − 2) V ÷ 470 Ω ≈ 14.9 mA。金色の矢印を追ってみよう。実物の端子・安全性は未確認です。";
  try { localStorage.setItem(progressKey,String(count)); }
  catch { hint($("#feedback").textContent + " 進捗はこの画面内のみ。"); }
  draw();
  actions.firstElementChild.focus({preventScroll:true});
}
function placeAt(slot){
  if(placing !== goal().kind) return hint("先に部品ボタンを選んでください。");
  if(slot !== goal().slot) return hint("そこは別の枠です。黄色い枠へもう一度。");
  refreshTask(completed+1);
}
function joinAt(pin){
  if(!goal().pair.includes(pin)) return hint("今回の接続先は黄色い穴です。");
  if(pending === null || pending === pin){
    pending = pending === pin ? null : pin;
    [...$("#actions").children].forEach((b,i)=>b.classList.toggle("active",goal().pair[i]===pending));
    hint(pending === null ? "選択を解除しました。" : pinName(pin)+" を選択。もう一方へ。");
    draw();
    return;
  }
  refreshTask(completed+1);
}
function attemptAt(e){
  const target = intersections(e).find(hit=>!hit.object.isSprite && !hit.object.userData.wire)?.object.userData;
  if(goal()?.kind) placeAt(target?.slot ?? Math.floor(target?.pin/2));
  else if(goal()?.pair) joinAt(target?.pin);
}
function enableDrop(pick,kind){
  let ghost;
  function clear(){
    ghost?.remove();
    ghost = null;
  }
  pick.onpointerdown = e=>{
    if(!e.isPrimary || e.button) return;
    pick.setPointerCapture(e.pointerId);
    placing = kind;
  };
  pick.onpointermove = e=>{
    if(!pick.hasPointerCapture(e.pointerId)) return;
    if(!ghost){
      ghost = document.createElement("span");
      ghost.className = "ghost";
      ghost.textContent = pick.textContent;
      document.body.append(ghost);
    }
    ghost.style.left = e.clientX+"px";
    ghost.style.top = e.clientY+"px";
  };
  pick.onpointerup = e=>{
    if(!pick.hasPointerCapture(e.pointerId)) return;
    clear();
    if(document.elementFromPoint(e.clientX,e.clientY)===canvas) attemptAt(e);
  };
  pick.onlostpointercapture = pick.onpointercancel = clear;
}
$("#practice").onclick = ()=>{
  quests.close();
  exercise = training = {data,selected,internal,placing,pending,selectedWire,moving};
  internal = false;
  document.body.classList.add("training","practice");
  $("#task").hidden = false;
  home();
  refreshTask(completed === tasks.length ? 0 : completed);
};
$("#previous").onclick = ()=>refreshTask(completed-1);
$("#retry").onclick = ()=>refreshTask(0);
$("#finish").onclick = ()=>{
  ({data,selected,internal,placing,pending,selectedWire,moving} = exercise);
  exercise = training = null;
  document.body.classList.remove("training","practice");
  $("#task").hidden = true;
  draw();
  $("#openQuests").focus();
};
