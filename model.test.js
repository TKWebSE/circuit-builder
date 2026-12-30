import test from "node:test";
import assert from "node:assert/strict";
import { solve, sample, part, validate, types, pinIndex, connectedNets } from "./model.js";

test("independent islands cannot light spare LEDs or block the loop",()=>{
 for(const kind of types){
   const d=sample();
   d.parts.unshift(part(kind,0));
   const state=solve(d);
   assert.equal(state.ledId,d.parts[4].id);
   assert.match(state.message,/14.9/);
 }
 const d=sample();
 d.parts.push(part('led',0),part('resistor',1));
 d.wires.push([0,2],[1,3]);
 assert.equal(solve(d).ledId,d.parts[3].id);
 d.wires.push([0,8]);
 assert.equal(solve(d).lit,false);
});
test("open, reverse, short, observation and overload",()=>{
 const d=sample(),[,sw,r,led]=d.parts;
 sw.on=false;assert.match(solve(d).message,/開回路/);
 sw.on=true;led.turn=2;assert.equal(pinIndex(led,0),1);assert.equal(solve(d).fault,led.id);
 led.turn=0;r.ohms=330;
 assert.equal(solve(d).lit,true);assert.equal(solve(d).fault,led.id);assert.match(solve(d).message,/21.2/);
 d.wires.push([8,9]);assert.equal(solve(d).fault,d.parts[0].id);
 d.wires.pop();d.parts.push(part("jack",0));d.wires.push([0,8],[1,9]);assert.match(solve(d).message,/観察/);
});
test("v2 JSON, v1 migration and invalid sockets",()=>{
 const d=sample();assert.deepEqual(validate(JSON.parse(JSON.stringify(d))),d);
 d.version=1;d.parts[3].turn=1;assert.equal(validate(d).parts[3].turn,0);
 d.wires.push([0,24]);assert.throws(()=>validate(d));
 assert.deepEqual(connectedNets(5,[[0,3]]),[3,1,2,3,4]);
});

import { definitions, lessonStep } from "./model.js";
test("diagram terminals and guided current", () => {
  for (const info of Object.values(definitions)) {
    assert.equal(info.pins.length, 2);
    assert.ok(info.symbol.startsWith("M"));
  }
  for (let i=0; i<4; i++) assert.match(solve(lessonStep(i)).message,/開回路/);
  const d = lessonStep(4);
  assert.deepEqual(solve(d).directions, [1,1,1,1]);
  d.wires[2].reverse();
  assert.deepEqual(solve(d).directions, [1,1,-1,1]);
  d.wires.push([8,10]);
  assert.deepEqual(solve(d).directions, [0,1,-1,1,0]);
  assert.equal(solve(lessonStep(5)).lit, false);
  assert.ok(solve(lessonStep(6)).current > 20);
});
test("floating loads draw no current", () => {
  const d = sample();
  d.parts.unshift(part("resistor", 0),part("led", 1));
  d.wires.push([8,0],[1,3]);
  assert.equal(solve(d).current,7000/470);
  assert.equal(solve(d).ledId,d.parts.at(-1).id);
  assert.deepEqual(solve(d).directions,[1,1,1,1,0,0]);
});

test("one loose observation pin does not suppress the powered loop", () => {
  for (const kind of types.filter(k => !definitions[k].simulated)) {
    for (const side of [0, 1]) {
      const d = sample();
      const expected = solve(d);
      d.parts.push(part(kind, 0));
      d.wires.push([side, 8]);
      const state = solve(validate(JSON.parse(JSON.stringify(d))));
      assert.equal(state.ledId, expected.ledId, kind);
      assert.equal(state.current, expected.current, kind);
      assert.equal(state.directions.at(-1), 0, kind);
      d.parts[1].on = false;
      assert.match(solve(d).message, /開回路/);
      d.parts[1].on = true;
      d.wires.push([1 - side, 9]);
      assert.match(solve(d).message, /観察専用/);
      assert.equal(solve(d).lit, false);
      d.wires.push([8, 9]);
      assert.match(solve(d).message, /短絡/);
    }
  }
});

test("dangling jumpers on observation terminals are not loads", () => {
  for (const kind of types.filter(k => !definitions[k].simulated)) {
    for (const side of [0, 1]) {
      const d = sample();
      d.parts.push(part(kind, 0));
      d.wires.push([side, 8], [1-side, 2], [2, 3]);
      assert.equal(solve(d).current, 7000/470);
      assert.deepEqual(solve(d).directions.slice(-3), [0,0,0]);
      d.wires.push([3, 9]);
      assert.match(solve(d).message, /観察専用/);
      d.wires.push([8,9]);
      assert.match(solve(d).message, /短絡/);
    }
  }
});

test("distinguish reverse limit, model warning and total resistor power",()=>{
  const d=sample();
  for(const [ohms,power] of [[100,"0.49"],[330,"0.15"],[470,"0.10"],[1000,"0.05"]]){
    d.parts[2].ohms=ohms;
    const {message}=solve(d);
    assert.ok(message.includes(power+" W"));
    assert.equal(message.includes("警告境界"),ohms<350);
    assert.equal(message.includes("0.25 W超過"),ohms===100);
  }
  d.parts[3].turn=2;
  assert.match(solve(d).message,/逆極性.*9 V.*絶対最大5 V/);
});

test("compare unrounded watts per active resistor, including future values", () => {
  // Synthetic values exercise solve directly without expanding the import allowlist.
  function exceeds(first, second) {
    const d = sample();
    d.parts[2].ohms = first;
    if (second !== undefined) {
      d.parts.push({...part("resistor", 0), ohms: second});
      d.wires.splice(2, 1, [13, 0], [1, 14]);
    }
    const state = solve(d);
    assert.ok(state.lit);
    return state.message.includes("0.25 W超過");
  }
  assert.equal(exceeds(150), true);
  assert.equal(exceeds(195), true);
  assert.equal(exceeds(196), false); // 49 / 196 = 0.25 exactly
  assert.equal(exceeds(197), false);
  assert.equal(exceeds(100, 100), false);
  assert.equal(exceeds(75, 75), false); // total > 0.25, neither alone exceeds it
  assert.equal(exceeds(14, 84), true);
  assert.equal(exceeds(49, 49), false); // 0.25 each
});
