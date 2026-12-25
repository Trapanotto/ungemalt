// usage: node tools/bake-terrain.js [part ...] [--h=0.45]   (no part = all)
import {PARTS} from './worldsdf.js'; import {stitch,relaxPos} from './nets.js'; import {runAll,closePool} from './par.js'; import {writePack,toI16,toU8,pad3to4} from './pack.js';
const t0=Date.now(),T=()=>((Date.now()-t0)/1000).toFixed(1)+'s'; const args=process.argv.slice(2); const h=+(args.find(a=>a.startsWith('--h='))?.slice(4)||.45); let names=args.filter(a=>!a.startsWith('--')); if(!names.length) names=Object.keys(PARTS);
const mod='./jobs-terrain.js'; const big=n=>({mainland:40,lake:40,page:12}[n]||3); const jobs=[]; for(const n of names) for(let s=0;s<big(n);s++) jobs.push({mod,fn:'slabJob',name:n,h,slab:s,slabs:big(n)});
const slabs=await runAll(jobs); console.log('meshed',T()); const by={},fin=[];
for(const n of names){ const m=by[n]=stitch(slabs.filter(s=>s.name===n)); m.position=relaxPos(m.position,m.index); m.normal=new Float32Array(m.count*3); m.ao=new Float32Array(m.count); m.pw=new Float32Array(m.count*2); for(let i=0;i<m.count;i+=4000) fin.push({mod,fn:'finishJob',name:n,h,from:i,P:m.position.slice(i*3,Math.min(m.count,i+4000)*3)}); }
for(const r of await runAll(fin)){ const m=by[r.name]; m.position.set(r.P,r.from*3); m.normal.set(r.N,r.from*3); m.ao.set(r.ao,r.from); m.pw.set(r.pw,r.from*2); } closePool();
for(const n of names){ const m=by[n]; const c=new Float32Array(m.count*4); for(let i=0;i<m.count;i++){c[i*4]=m.ao[i];c[i*4+1]=m.pw[i*2];c[i*4+2]=m.pw[i*2+1];c[i*4+3]=1;} console.log(n,m.count,'verts');
  writePack(`public/assets/t_${n}.bin`,{[n]:{attrs:{position:{data:m.position,size:3},normal:{data:pad3to4(toI16(m.normal)),size:4,norm:true},paint:{data:toU8(c),size:4,norm:true}},index:m.index}}); }
console.log('done',T());
