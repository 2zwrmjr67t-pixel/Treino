// node pack.mjs corpo.json saida.glb
import fs from 'fs';import {Document,NodeIO} from '@gltf-transform/core';import {EXTMeshoptCompression,KHRMeshQuantization} from '@gltf-transform/extensions';import {reorder} from '@gltf-transform/functions';import {MeshoptEncoder} from 'meshoptimizer';
await MeshoptEncoder.ready;
const [,,inp,out]=process.argv,J=JSON.parse(fs.readFileSync(inp));const d=new Document(),b=d.createBuffer();
d.getRoot().getAsset().copyright='Malha base MakeHuman (CC0 1.0)';d.getRoot().getAsset().generator='src/v2/bake';
d.createExtension(KHRMeshQuantization).setRequired(true);
const ac=(t,a)=>d.createAccessor().setType(t).setArray(a).setBuffer(b);
const sc=d.createScene();const N={};const sk=d.createSkin();const H=Object.fromEntries(J.bones.map(x=>[x.n,x.h]));const ib=[];
for(const x of J.bones){const n=N[x.n]=d.createNode(x.n);const p=x.p?H[x.p]:[0,0,0];n.setTranslation(x.h.map((v,i)=>v-p[i]));(x.p?N[x.p]:sc).addChild(n);sk.addJoint(n);ib.push(1,0,0,0,0,1,0,0,0,0,1,0,-x.h[0],-x.h[1],-x.h[2],1);n.setExtras({t:x.t})}
sk.setInverseBindMatrices(ac('MAT4',new Float32Array(ib))).setSkeleton(N.Root);
for(const p of J.parts){const nv=p.p.length/3;const nn=new Int8Array(nv*4);for(let i=0;i<nv;i++)for(let k=0;k<3;k++)nn[i*4+k]=Math.round(p.n[i*3+k]*127);
 // posição em grade de 0,1 mm e bits baixos zerados: comprime melhor e continua float (posição de repouso é usada no shader)
 const pos=Float32Array.from(p.p,v=>Math.round(v*8192)/8192);
 const n3=new Int8Array(nv*3);for(let i=0;i<nv;i++)for(let k=0;k<3;k++)n3[i*3+k]=nn[i*4+k];
 const pr=d.createPrimitive().setAttribute('POSITION',ac('VEC3',pos)).setAttribute('NORMAL',ac('VEC3',n3).setNormalized(true)).setAttribute('JOINTS_0',ac('VEC4',new Uint8Array(p.j))).setAttribute('WEIGHTS_0',ac('VEC4',new Uint8Array(p.w)).setNormalized(true))
  .setIndices(ac('SCALAR',nv>65535?new Uint32Array(p.i):new Uint16Array(p.i))).setMaterial(d.createMaterial(p.name));
 if(p.name==='body'||p.name==='shoes')pr.setAttribute('_MUS',ac('VEC4',new Uint8Array(p.m)).setNormalized(true));
 pr.setAttribute('_AO',ac('SCALAR',new Uint8Array(p.a)).setNormalized(true));
 sc.addChild(d.createNode(p.name).setMesh(d.createMesh(p.name).addPrimitive(pr)).setSkin(sk))}
await d.transform(reorder({encoder:MeshoptEncoder}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMeshQuantization]).registerDependencies({'meshopt.encoder':MeshoptEncoder});
await io.write(out,d);console.log(out,(fs.statSync(out).size/1024).toFixed(0)+' KB');
