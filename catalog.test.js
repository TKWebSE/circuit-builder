import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const read=name=>readFileSync("assets/sin1/"+name);
const {parts}=JSON.parse(read("catalog.json"));
test("catalog provenance and GLB bounds",()=>{
 assert.equal(new Set(parts.map(p=>p.id)).size,216);
 assert.equal(parts.filter(p=>p.preview).length,3);
 assert.equal(parts.filter(p=>!p.codes.length).length,4);
 for(const p of parts){
  assert.ok(["A","B","C"].includes(p.grade)&&p.dimensions.length&&p.stl.length&&p.step.length);
  if(!p.preview)continue;
  const {file,source,converted,triangles,xyz_mm}=p.preview;
  assert.ok(p.stl.includes(source));
  const bytes=read(file);
  assert.equal(bytes.length,converted.bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),converted.sha256);
  const header=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  const pos=header.accessors[0];
  assert.equal(pos.count,3*triangles);
  xyz_mm.forEach((size,i)=>assert.ok(size>0&&Math.abs(size-(pos.max[i]-pos.min[i])*1000)<.0001));
 }
});
