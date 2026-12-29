import { installSources } from "./sources.js";
installSources("catalog");
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {viewer,$} from "./viewer.js";

const root="assets/sin1/";
const catalog=await (await fetch(window.mobileAssets?.[root+"catalog.json"] ?? root+"catalog.json")).json();
const {scene,draw}=viewer();
const loader=new GLTFLoader();
const cache=new Map();
let shown,selected,page=0;
$("source").href=catalog.url;
for(const category of [...new Set(catalog.parts.map(p=>p.category))].sort()){
 $("category").add(new Option(category,category));
}
function element(tag,parent,text){
 const e=document.createElement(tag);
 e.textContent=text;
 parent.append(e);
 return e;
}
async function show(p){
 selected=p;
 if(shown)scene.remove(shown);
 draw();
 const preview=p?.preview;
 $("view").hidden=$("home").hidden=!preview;
 $("data").replaceChildren();
 $("detail").textContent="";
 $("title").textContent=p?.title??"一致する部品がありません";
 $("status").textContent="";
 if(!p)return;
 $("detail").textContent=p.category+" · "+p.mpn+" · "+p.id+" ｜ 秋月 "+(p.codes.join(" / ")||"コード記載なし");
 element("p",$("data"),"等級 "+p.grade+" ｜ "+catalog.grades[p.grade]+"。"+p.grade_reason);
 const dims=element("details",$("data"),"");
 element("summary",dims,"モデル寸法（mm）");
 for(const [variant,name,value] of p.dimensions)element("div",dims,variant+" · "+name+" "+(value??"未記載"));
 const provenance=element("details",$("data"),"");
 element("summary",provenance,"出典・変換記録");
 element("p",provenance,catalog.version+" · "+catalog.commit);
 for(const file of [...p.step,...p.stl]){
 const link=element("a",provenance,file);
 link.href=catalog.url.replace("/tree/","/blob/")+file;
 element("br",provenance,"");
 }
 if(!preview){$("status").textContent="台帳のみ · 3D未収録";return}
 for(const [file,meta] of [[preview.source,preview.original],[preview.file,preview.converted]]){
 element("p",provenance,file+" · "+meta.bytes+" B · SHA-256 "+meta.sha256);
 }
 $("status").textContent="読込中";
 try{
 if(!cache.has(p.id))cache.set(p.id,loader.loadAsync(window.mobileAssets?.[root+preview.file] ?? root+preview.file).then(({scene:model})=>{
 const bounds=new T.Box3().setFromObject(model);
 model.position.sub(bounds.getCenter(new T.Vector3()));
 const frame=new T.Group();
 frame.add(model);
 frame.scale.setScalar(7/Math.max(...bounds.getSize(new T.Vector3()).toArray()));
 model.traverse(o=>{if(o.isMesh){o.geometry.computeVertexNormals();o.material.metalness=0.08;o.material.roughness=0.68;o.material.color.setHex(0x64d6c6)}});
 return frame;
 }));
 const model=await cache.get(p.id);
 if(selected!==p)return;
 shown=model;
 scene.add(model);
 $("home").click();
 $("status").textContent="外形 X × Y × Z（Y上） "+preview.xyz_mm.join(" × ")+" mm";
 }catch{
 cache.delete(p.id);
 if(selected===p)$("status").textContent="3D読込失敗";
 }
}
const normalize=text=>text.normalize("NFKC").toLowerCase().trim();
function search(){
 const q=normalize($("query").value);
 const category=$("category").value;
 const hits=catalog.parts.filter(p=>(!category||category===p.category)&&(!$("only").checked||p.preview)&&normalize([p.id,p.mpn,p.title,p.category,...p.codes].join(" ")).includes(q));
 hits.sort((a,b)=>Number(!!b.preview)-Number(!!a.preview));
 $("count").textContent=hits.length+" / "+catalog.parts.length;
 $("prev").disabled=page===0;
 $("next").disabled=(page+1)*8>=hits.length;
 $("page").textContent=hits.length?(page+1)+" / "+Math.ceil(hits.length/8):"—";
 $("list").replaceChildren();
 const rows=hits.slice(page*8,page*8+8);
 for(const p of rows){
 const b=element("button",$("list"),(p.preview?"3D · ":"")+p.title+" ｜ "+p.mpn);
 b.onclick=()=>{show(p);$("title").scrollIntoView({block:"nearest"})};
 }
 show(rows[0]);
}
for(const id of ["query","category","only"])$(id).oninput=()=>{page=0;search()};
$("prev").onclick=()=>{page--;search()};
$("next").onclick=()=>{page++;search()};
search();
