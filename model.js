// Logical teaching terminals are independent of the unverified GLB pins.
// Paths use a 100 × 56 viewBox and the default left-to-right orientation.
const diode = "M5 28H39V14L62 28L39 42V28M62 14V42M62 28H95";
const resistor = "M5 28H27V19H73V37H27V28M73 28H95";
export const definitions = {
  battery: {
    name: "電池", icon: "±", pins: "+−", note: "直流 9 V", simulated: true,
    symbol: "M5 28H44M44 8V48M56 18V38M56 28H95",
    lesson: "長い線が＋、短い線が−。閉じた回路では電池の＋から負荷を通り−へ電流が流れます。",
  },
  switch: {
    name: "スイッチ", icon: "⏻", pins: "12", note: "接点の開閉", simulated: true,
    symbol: "M5 28H30M30 28L68 10M70 28H95M30 25a3 3 0 1 0 .01 0M70 25a3 3 0 1 0 .01 0",
    lesson: "記号は開いた状態。ONで端子1と2がつながり、OFFで電流が止まります。",
  },
  led: {
    name: "LED", icon: "☀", pins: "AK", note: "模型の順電圧 2 V · 警告境界 20 mA", simulated: true,
    symbol: diode + "M57 12L70 2M64 2H70V8M72 18L85 8M79 8H85V14",
    lesson: "陽極Aから陰極Kへ。外向きの矢印は光です。180°回転すると逆向きになります。",
  },
  resistor: {
    name: "抵抗", icon: "Ω", pins: "12", note: "無極性 · 電流を制限", simulated: true,
    symbol: resistor,
    lesson: "長方形は抵抗。470 Ωから1 kΩへ変えたときの電流を比べよう。",
  },
  capacitor: {
    name: "コンデンサ", icon: "⊣⊢", pins: "12", note: "電荷を蓄える",
    symbol: "M5 28H44M44 11V45M56 11V45M56 28H95",
    lesson: "同じ長さの平行な線は二つの電極。無極性の例です。",
  },
  diode: {
    name: "ダイオード", icon: "▷|", pins: "AK", note: "一方向に流す",
    symbol: diode,
    lesson: "縦棒側が陰極K。LEDの記号との違いを見つけよう。",
  },
  potentiometer: {
    name: "可変抵抗", icon: "↗", pins: "12", note: "抵抗値を調整",
    symbol: resistor + "M50 54V38M44 44L50 38L56 44",
    lesson: "矢印は摺動端子。記号の両端だけに仮の番号を付け、摺動端子は盤上に設けていません。",
  },
  jack: {
    name: "ジャック", icon: "◉", pins: "12", note: "信号を受け渡す",
    symbol: "M5 28H35L45 18M95 28H65L55 38M50 7V49",
    lesson: "接点の模式図です。実際の極数や信号の割り当ては表していません。",
  },
};
export const types = Object.keys(definitions);
export const resistanceOptions = [100, 330, 470, 1000];

export function lessonStep(index) {
  const data = sample();
  data.wires.length = Math.min(index, 4);
  data.parts[1].on = index !== 5;
  if (index === 6) data.parts[2].ohms = 330;
  return data;
}
export function part(kind, slot) {
  return {
    kind,
    slot,
    turn: 0,
    on: true,
    ohms: 470,
    id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
  };
}
// Two vertical sockets share a strip. Each placed module plugs into two strips.
// Pin identities follow the module, while jumpers stay on the board.
export function sample() {
  return {
    version: 2,
    parts: [
      part("battery", 4),
      part("switch", 5),
      part("resistor", 6),
      part("led", 7),
    ],
    wires: [
      [8, 10],
      [11, 12],
      [13, 14],
      [15, 9],
    ],
  };
}
export function validate(data) {
  const integer = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
  const { parts, wires } = data;
  if (
    ![1, 2].includes(data.version) ||
    !Array.isArray(parts) ||
    !Array.isArray(wires) ||
    parts.length > 12 ||
    wires.length > 100 ||
    new Set(parts.map((p) => p.slot)).size !== parts.length ||
    new Set(parts.map((p) => p.id)).size !== parts.length ||
    !parts.every(
      (p) =>
        types.includes(p.kind) &&
        typeof p.id === "string" &&
        p.id.length > 0 &&
        integer(p.slot, 12) &&
        integer(p.turn, 4) &&
        (data.version === 1 || p.turn % 2 === 0) &&
        typeof p.on === "boolean" &&
        resistanceOptions.includes(p.ohms),
    ) ||
    !wires.every(
      (w) =>
        Array.isArray(w) &&
        w.length === 2 &&
        w.every((n) => integer(n, 24)) &&
        w[0] !== w[1],
    )
  )
    throw Error("JSON の形式を確認してください");
  // v1 turns were cosmetic. Preserve the original electrical polarity.
  if (data.version === 1) {
    data.parts.forEach((p) => (p.turn = 0));
    data.version = 2;
  }
  return data;
}
export function pinIndex(p, side) {
  return p.turn === 2 ? 1 - side : side;
}
export function connectedNets(count, wires) {
  const nets = Array.from({ length: count }, (_, i) => i);
  function join(a, b) {
    const from = nets[a];
    nets.forEach((v, i) => {
      if (v === from) nets[i] = nets[b];
    });
  }
  wires.forEach(([a, b]) => join(a, b));
  return nets;
}
export function solve({ parts, wires }) {
  const closed = parts
    .filter((p) => p.kind === "switch" && p.on)
    .map((p) => [p.slot * 2, p.slot * 2 + 1]);
  const nets = connectedNets(24, [...wires, ...closed]);
  const pins = (p) =>
    [0, 1].map((side) => nets[p.slot * 2 + pinIndex(p, side)]);

  // A separate island does not load the powered circuit. Keep any branches
  // touching that circuit so unsupported topologies still produce a warning.
  const all = parts;
  const sources = parts.filter(p => p.kind === "battery");
  const wired = new Set(wires.flat());
  // A jumper ending in an empty strip is still an open end. Count actual
  // virtual terminals on each collapsed net, not jumper endpoints. Keep
  // two occupied ends (including a shunt) for conservative diagnostics.
  const occupancy = Array(nets.length).fill(0);
  for (const p of all) pins(p).forEach(n => occupancy[n]++);
  const candidates = all.filter(p => definitions[p.kind].simulated ||
    pins(p).every(n => occupancy[n] > 1));
  const connected = sources.filter(p => wired.has(2*p.slot) || wired.has(2*p.slot+1));
  const seed = connected.length ? connected : sources.slice(0,1);
  const reachable = new Set(seed.flatMap(pins));
  let previous;
  do {
    previous = reachable.size;
    for (const p of candidates) {
      const pair = pins(p);
      if (pair.some(n => reachable.has(n))) pair.forEach(n => reachable.add(n));
    }
  } while (previous !== reachable.size);
  parts = candidates.filter(p => pins(p).some(n => reachable.has(n)));
  // Peel floating load ends. Keep the untrimmed graph for open-circuit
  // diagnostics when there is no path between the two supply terminals.
  if (seed.length === 1) {
    const supply = pins(seed[0]);
    let core = parts;
    while (true) {
      const degree = Array(24).fill(0);
      for (const p of core) {
        if (p.kind !== "switch") pins(p).forEach(n => degree[n]++);
      }
      const trimmed = core.filter(p =>
        !["led","resistor"].includes(p.kind) ||
        pins(p).every(n => supply.includes(n) || degree[n] > 1));
      if (trimmed.length === core.length) break;
      core = trimmed;
    }
    const live = new Set([supply[0]]);
    for (let i = 0; i < core.length; i++) {
      for (const p of core) {
        if (!["led","resistor"].includes(p.kind)) continue;
        const pair = pins(p);
        if (pair.some(n => live.has(n))) pair.forEach(n => live.add(n));
      }
    }
    if (live.has(supply[1])) parts = core;
  }
  const led = parts.find(p=>p.kind==="led");
  const result = (message, lit = false, fault = null) => ({
    message: message + (seed.length && all.length > parts.length ? " · 未通電の部品を除外" : ""),
    lit, ledId: lit ? led.id : null, fault, nets
  });
  const batteries = parts.filter((p) => p.kind === "battery");
  if (
    batteries.some((p) => {
      const [a, b] = pins(p);
      return a === b;
    })
  )
    return result("短絡 • 電源の両端が直結",false,batteries.find(p=>pins(p)[0]===pins(p)[1]).id);
  if (parts.some((p) => !definitions[p.kind].simulated))
    return result("観察専用の部品あり • 計算対象外");
  if (batteries.length !== 1) return result("電池を1個置いてください");
  const [start, end] = pins(batteries[0]);
  const edges = parts.filter((p) => ["led", "resistor"].includes(p.kind));
  if (
    edges.some((p) => {
      const [a, b] = pins(p);
      return a === b;
    })
  )
    return result("部品の両端が短絡",false,edges.find(p=>pins(p)[0]===pins(p)[1]).id);
  if (!led && all.some(p => p.kind === "led")) return result("開回路 • LEDまで配線してください");
  if (edges.filter((p) => p.kind === "led").length !== 1)
    return result("LED を1個置いてください");
  // Accept only one series path consuming every load.
  const resistors = edges.filter(p => p.kind === "resistor");
  let node = start,
    resistance = 0,
    reversed = false;
  while (node !== end) {
    const next = edges.filter((p) => pins(p).includes(node));
    if (!next.length) return result("開回路 • スイッチと配線を確認");
    if (next.length > 1) return result("分岐回路は未対応");
    const p = next[0],
      [a, b] = pins(p);
    edges.splice(edges.indexOf(p), 1);
    if (p.kind === "led") reversed = node !== a;
    else resistance += p.ohms;
    node = node === a ? b : a;
  }
  if (edges.length) return result("未接続の負荷または並列回路");
  if (reversed) return result("逆極性 • 逆電圧の恐れ（模型9 V、比較例の絶対最大5 V）消灯は安全を意味しません",false,led.id);
  if (!resistance) return result("抵抗なし • 過電流",false,led.id);
  const voltage = 7;
  const current = voltage * 1000 / resistance;
  const totalWatts = voltage ** 2 / resistance;
  // P_i = I² R_i. Compare before rounding and only on the active series path.
  const exceedsExample = resistors.some(p =>
    voltage ** 2 * p.ohms / resistance ** 2 > 0.25
  );
  const status = result(
    (current > 20 ? "模型の警告境界20 mAを超過 • 点灯" : "LED 点灯") +
      " · " +
      current.toFixed(1) +
      " mA · A → K · 抵抗合計 " + totalWatts.toFixed(2) + " W" +
      (exceedsExample ? "（1本あたりの仮定0.25 W超過）" : ""),
    true, current > 20 ? led.id : null,
  );
  return { ...status, current, directions: wireFlow(parts, wires, batteries[0]) };
}

// Show arrows only on jumpers whose removal breaks the supply path.
// Current division in redundant wiring cannot be inferred from ideal nets.
function wireFlow(parts, wires, source) {
  const plus = source.slot * 2 + pinIndex(source, 0);
  const minus = source.slot * 2 + pinIndex(source, 1);
  const links = parts.filter(p => p !== source && (p.kind !== "switch" || p.on))
    .map(p => [2*p.slot, 2*p.slot+1]);
  return wires.map(([a,b], skip) => {
    const edges = connectedNets(24, [...links, ...wires.filter((_,i) => i !== skip)]);
    if (edges[plus] === edges[minus]) return 0;
    return edges[a] === edges[plus] ? 1 : -1;
  });
}
