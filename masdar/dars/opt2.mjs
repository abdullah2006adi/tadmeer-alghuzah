import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,textureCompress,prune,dedup,meshopt} from '@gltf-transform/functions';
import {MeshoptSimplifier as S,MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';import sharp from 'sharp';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;await S.ready;S.useExperimentalFeatures=true;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const [,,i,o,tris,tex,wheels]=process.argv;const d=await io.read(i);await d.transform(weld());
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){
 const pos=p.getAttribute('POSITION').getArray(),n=p.getAttribute('NORMAL').getArray(),uv=p.getAttribute('TEXCOORD_0').getArray(),N=pos.length/3;let ix=new Uint32Array(p.getIndices().getArray());
 if(wheels){const k=[];for(let t=0;t<ix.length;t+=3){let x=0,y=0;for(let j=0;j<3;j++){x+=pos[ix[t+j]*3]/3;y+=pos[ix[t+j]*3+1]/3;}if(y<+wheels&&Math.abs(x)<.125)continue;k.push(ix[t],ix[t+1],ix[t+2]);}console.log('cut',(ix.length-k.length)/3);ix=new Uint32Array(k);}
 const at=new Float32Array(N*5);for(let v=0;v<N;v++){at.set(n.subarray(v*3,v*3+3),v*5);at.set(uv.subarray(v*2,v*2+2),v*5+3);}
 let r;try{r=S.simplifyWithAttributes(ix,pos,3,at,5,[.3,.3,.3,1,1],null,tris*3,.05,['Permissive','Prune']);}catch(e){console.log(e.message);r=S.simplifyWithAttributes(ix,pos,3,at,5,[.3,.3,.3,1,1],null,tris*3,.05,['Prune']);}
 console.log(i,ix.length/3,'->',r[0].length/3,'err',r[1]);p.getIndices().setArray(new Uint32Array(r[0]));}
await d.transform(dedup(),prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[+tex,+tex],quality:84}),meshopt({encoder:MeshoptEncoder,level:'medium'}));await io.write(o,d);
