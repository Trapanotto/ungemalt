import * as THREE from 'three';
const T={f32:Float32Array,u32:Uint32Array,u16:Uint16Array,i16:Int16Array,u8:Uint8Array,i8:Int8Array};
// bytes received so far, for the loading bar
export const net={got:0,on:null}; const count=()=>new TransformStream({transform(c,k){ net.got+=c.byteLength; net.on?.(net.got); k.enqueue(c); }});
export async function loadPack(url){ const gz=import.meta.env.PROD; const r=await fetch(gz?url+'z':url); if(!r.ok) throw new Error('Datei fehlt: '+url); const b=await (gz?new Response(r.body.pipeThrough(count()).pipeThrough(new DecompressionStream('gzip'))):r).arrayBuffer(); const hl=new DataView(b).getUint32(0,true); const head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl))); const base=4+hl; const out={};
  for(const [n,m] of Object.entries(head)){ const g=new THREE.BufferGeometry(); for(const [a,v] of Object.entries(m.attrs)) g.setAttribute(a,new THREE.BufferAttribute(new T[v.t](b,base+v.o,v.c),v.s,v.n)); if(m.index) g.setIndex(new THREE.BufferAttribute(new T[m.index.t](b,base+m.index.o,m.index.c),1)); g.userData=m.meta; g.computeBoundingSphere(); g.computeBoundingBox(); out[n]=g; } return out; }
