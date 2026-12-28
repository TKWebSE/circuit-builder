export const types = [
  "battery",
  "switch",
  "led",
  "resistor",
  "capacitor",
  "diode",
  "potentiometer",
  "jack",
];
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
        [100, 330, 470, 1000].includes(p.ohms),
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
  const connected = sources.filter(p => wired.has(2*p.slot) || wired.has(2*p.slot+1));
  const seed = connected.length ? connected : sources.slice(0,1);
  const reachable = new Set(seed.flatMap(pins));
  let previous;
  do {
    previous = reachable.size;
    for (const p of all) {
      const pair = pins(p);
      if (pair.some(n => reachable.has(n))) pair.forEach(n => reachable.add(n));
    }
  } while (previous !== reachable.size);
  parts = all.filter(p => pins(p).some(n => reachable.has(n)));
  const led = parts.find(p=>p.kind==="led");
  const result = (message, lit = false, fault = null) => ({
    message: message + (seed.length && all.length > parts.length ? " · 独立部品を除外" : ""),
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
  if (parts.some((p) => types.indexOf(p.kind) > 3))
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
  if (edges.filter((p) => p.kind === "led").length !== 1)
    return result("LED を1個置いてください");
  // Accept only one series path consuming every load.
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
  if (reversed) return result("逆極性 • LED の A と K を確認",false,led.id);
  if (!resistance) return result("抵抗なし • 過電流",false,led.id);
  const current = 7000 / resistance;
  return result(
    (current > 20 ? "定格超過 • 点灯" : "LED 点灯") +
      " · " +
      current.toFixed(1) +
      " mA · A → K",
    true, current > 20 ? led.id : null,
  );
}
