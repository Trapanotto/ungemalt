import fs from 'node:fs';
const T={f32:Float32Array,u32:Uint32Array,u16:Uint16Array,i16:Int16Array,u8:Uint8Array,i8:Int8Array};
export function toI16(a){const o=new Int16Array(a.length);for(let i=0;i<a.length;i++)o[i]=Math.round(Math.max(-1,Math.min(1,a[i]))*32767);return o;}
export function toU8(a){const o=new Uint8Array(a.length);for(let i=0;i<a.length;i++)o[i]=Math.round(Math.max(0,Math.min(1,a[i]))*255);return o;}
export function pad3to4(a){const n=a.length/3,o=new a.constructor(n*4);for(let i=0;i<n;i++){o[i*4]=a[i*3];o[i*4+1]=a[i*3+1];o[i*4+2]=a[i*3+2];}return o;}
// meshes: {name:{attrs:{n:{data,size,norm}},index,meta}}
export function writePack(file,meshes){
  const head={},bufs=[];let off=0;
  const add=(d)=>{const b=Buffer.from(d.buffer,d.byteOffset,d.byteLength);const o=off;bufs.push(b);off+=b.length;const p=(4-off%4)%4;if(p){bufs.push(Buffer.alloc(p));off+=p;}return o;};
  const ty=d=>Object.keys(T).find(k=>d instanceof T[k]);
  for(const [n,m] of Object.entries(meshes)){const h=head[n]={attrs:{},meta:m.meta||{}};for(const [a,v] of Object.entries(m.attrs))h.attrs[a]={t:ty(v.data),s:v.size,n:!!v.norm,c:v.data.length,o:add(v.data)};if(m.index)h.index={t:ty(m.index),c:m.index.length,o:add(m.index)};}
  let hs=Buffer.from(JSON.stringify(head));const p=(4-(hs.length+4)%4)%4;hs=Buffer.concat([hs,Buffer.alloc(p,32)]);const l=Buffer.alloc(4);l.writeUInt32LE(hs.length);
  fs.writeFileSync(file,Buffer.concat([l,hs,...bufs]));console.log(file,(fs.statSync(file).size/1e6).toFixed(1)+' MB');
}
