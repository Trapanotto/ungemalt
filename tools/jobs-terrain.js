import {PARTS,paint,LOD} from './worldsdf.js'; import {netsSlab,projectRange,normalsRange,bakeAO} from './nets.js';
export function slabJob({name,h,slab,slabs}){ const p=PARTS[name]; const m=netsSlab(p.f,p.min,p.max,p.h||h,{lip:1.35,slab,slabs}); return {msg:{name,...m}}; }
export function finishJob({name,h,P,N:_,from}){ const p=PARTS[name],n=P.length/3; projectRange(p.f,P,p.h||h,2,0,n); const N=normalsRange(p.f,P,p.h||h,0,n);
  LOD.rough=true; const ao=bakeAO(p.f,P,N,0,n,{rays:16,dist:9,start:.45,steps:6}); LOD.rough=false; const pw=new Float32Array(n*2); for(let i=0;i<n;i++){const r=paint(name,P[i*3],P[i*3+1],P[i*3+2],N[i*3+1]);pw[i*2]=r[0];pw[i*2+1]=r[1];} return {msg:{name,from,P,N,ao,pw}}; }
