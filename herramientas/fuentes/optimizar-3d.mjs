// Convierte y optimiza los modelos 3D existentes a GLB con compresión Meshopt + nivel de detalle "lite".
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';
import {Document,NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {cloneDocument,dedup,weld,simplify,quantize,meshopt,prune,textureCompress,resample,center} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const SRC=process.argv[2], OUT=process.argv[3];fs.mkdirSync(OUT,{recursive:true});
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const report=[];
function fromMeshJS(id){
  const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(SRC,'real3d',id+'.js'),'utf8'),ctx);
  const groups=ctx.window.RAMCES_MESHES[id];const doc=new Document();const buf=doc.createBuffer();
  const mesh=doc.createMesh('Joya');const mats={};
  for(const g of groups){
    const b=k=>Buffer.from(g[k],'base64');const P=b('p'),N=b('n'),I=b('i');
    const pos=new Float32Array(P.buffer.slice(P.byteOffset,P.byteOffset+P.byteLength));
    const n16=new Int16Array(N.buffer.slice(N.byteOffset,N.byteOffset+N.byteLength));const nor=new Float32Array(n16.length);
    for(let i=0;i<n16.length;i+=3){let x=n16[i]/32767,y=n16[i+1]/32767,z=n16[i+2]/32767,l=Math.hypot(x,y,z)||1;nor[i]=x/l;nor[i+1]=y/l;nor[i+2]=z/l}
    const idx=new Uint32Array(new Uint16Array(I.buffer.slice(I.byteOffset,I.byteOffset+I.byteLength)));
    const key=g.metal?'metal':'gem:'+g.color.join(',');
    if(!mats[key]){const m=doc.createMaterial(g.metal?'Metal pulido':'Gema').setBaseColorFactor([...g.color,1]).setMetallicFactor(g.metal?1:0).setRoughnessFactor(g.metal?Math.max(0.12,g.rough??0.15):0.02).setDoubleSided(false);m.setExtras(g.metal?{role:'metal'}:{role:'gem',ior:g.ior});mats[key]=m}
    const prim=doc.createPrimitive().setMaterial(mats[key])
      .setAttribute('POSITION',doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf))
      .setAttribute('NORMAL',doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buf))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(idx).setBuffer(buf));
    mesh.addPrimitive(prim);
  }
  doc.createScene('Escena').addChild(doc.createNode('Joya').setMesh(mesh));return doc;
}
const tris=doc=>{let t=0;for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())t+=(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3;return t};
function tagGems(doc){for(const m of doc.getRoot().listMaterials()){if(m.getExtras()?.role)continue;const gem=m.getMetallicFactor()<0.5;m.setExtras({role:gem?'gem':'metal'});if(!gem&&m.getRoughnessFactor()>=0.9&&!m.getMetallicRoughnessTexture())m.setRoughnessFactor(0.18)}}
async function finish(doc,name,{liteRatio}){
  tagGems(doc);
  await doc.transform(dedup(),weld({tolerance:1e-5}),center({pivot:'center'}));
  if(doc.getRoot().listTextures().length) await doc.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],quality:82}));
  const before=tris(doc);
  // versión completa
  const full=cloneDocument(doc);await full.transform(prune(),quantize(),meshopt({encoder:MeshoptEncoder,level:'high'}));
  await io.write(path.join(OUT,name+'.glb'),full);
  // versión ligera (móviles / carga inicial)
  const lite=cloneDocument(doc);await lite.transform(simplify({simplifier:MeshoptSimplifier,ratio:liteRatio,error:0.0008,lockBorder:true}),prune(),quantize(),meshopt({encoder:MeshoptEncoder,level:'high'}));
  if(lite.getRoot().listTextures().length) await lite.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:78}));
  await io.write(path.join(OUT,name+'-lite.glb'),lite);
  const r={name,trisOriginal:before,trisLite:tris(lite),kbFull:(fs.statSync(path.join(OUT,name+'.glb')).size/1024)|0,kbLite:(fs.statSync(path.join(OUT,name+'-lite.glb')).size/1024)|0};
  report.push(r);console.log(r);
}
const jobs=[
 ['anillo-6',()=>fromMeshJS('01'),'real3d/01.js'],
 ['anillo-7',()=>fromMeshJS('02'),'real3d/02.js'],
 ['anillo-8',()=>fromMeshJS('03'),'real3d/03.js'],
 ['anillo-32',()=>io.read(path.join(SRC,'models/anillo-tiara.glb')),'models/anillo-tiara.glb'],
 ['anillo-36',()=>io.read(path.join(SRC,'models/anillo-36.glb')),'models/anillo-36.glb'],
 ['aros-25',()=>io.read(path.join(SRC,'models/aros-25.glb')),'models/aros-25.glb'],
 ['colgante-63',()=>io.read(path.join(SRC,'models/colgante-63.glb')),'models/colgante-63.glb'],
];
for(const [name,load,src] of jobs){const doc=await load();const t=tris(doc);await finish(doc,name,{liteRatio:Math.min(1,60000/t)});report.at(-1).source=src;report.at(-1).bytesSource=fs.statSync(path.join(SRC,src)).size}
fs.writeFileSync(path.join(OUT,'informe-3d.json'),JSON.stringify(report,null,1));
