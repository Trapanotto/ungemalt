// Gnarled trees: branch skeleton -> smooth SDF -> surface nets, leaf anchors exported separately.
import {rng,vnoise,fbm,capsule,capT,smin,clamp,lerp} from '../shared/noise.js'; import {surfaceNets,bakeAO} from './nets.js';
export const TREES={ // big hero trees, medium, small, dead
  big0:{seed:4,h:7.5,r:1.05,spread:1.25,levels:4,lean:.35,vox:.115,roots:8,leaf:1.5}, big1:{seed:17,h:6,r:.85,spread:1.5,levels:4,lean:-.5,vox:.11,roots:7,leaf:1.4},
  mid0:{seed:23,h:4.2,r:.42,spread:1.0,levels:3,lean:.4,vox:.075,roots:6,leaf:1.1}, mid1:{seed:31,h:3.4,r:.36,spread:1.2,levels:3,lean:-.55,vox:.07,roots:5,leaf:1.0},
  dead:{seed:41,h:5,r:.5,spread:1.2,levels:3,lean:.6,vox:.08,roots:6,leaf:0} };
export function treeJob({name}){ const T=TREES[name],R=rng(T.seed),seg=[],tips=[];
  const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
  function grow(p,d,len,r,lv){ const n=Math.max(3,Math.round(len/(.55+r*.6))); let q=p,rr=r; const st=len/n; const kinks=[]; for(let i=0;i<n;i++){ const up=lv===0?.25:.10+.05*lv; d=norm([d[0]+(R()-.5)*(.55+.2*lv),d[1]+(R()-.5)*.45+up*.6-(lv>1?.06:0),d[2]+(R()-.5)*(.55+.2*lv)]); const e=[q[0]+d[0]*st,q[1]+d[1]*st,q[2]+d[2]*st]; const r2=r*lerp(1,lv===0?.62:.42,(i+1)/n); seg.push([...q,...e,rr,r2,lv]); q=e; rr=r2; kinks.push([q,rr,d]);
      if(lv>0&&lv<T.levels&&i>=1&&R()<.55&&lv>=1){ const a=R()*6.283; const s=norm([d[0]*.5+Math.cos(a),d[1]*.5+.25+R()*.4,d[2]*.5+Math.sin(a)]); grow(q,s,len*(.42+.2*R()),rr*.62,lv+1); }
      if(lv>=2) tips.push([...q,lv]); }
    if(lv<T.levels){ const k=lv===0?4:2; const a0=R()*6.283; for(let i=0;i<k;i++){ const a=a0+i/k*6.283+(R()-.5)*.7; const sp=T.spread*(lv===0?1:.75); const s=norm([d[0]+Math.cos(a)*sp,d[1]*.8+.25,d[2]+Math.sin(a)*sp]); grow(q,s,len*(lv===0?.78:.66)*(.8+.4*R()),rr*(k===4?.68:.76),lv+1); } } else tips.push([...q,9]); }
  grow([0,-.4,0],norm([T.lean,1,T.lean*.4]),T.h,T.r,0);
  for(let i=0;i<T.roots;i++){ const a=i/T.roots*6.283+(R()-.5)*.5; let p=[Math.cos(a)*T.r*.35,T.r*(.9+R()*.5),Math.sin(a)*T.r*.35],d=[Math.cos(a),-.42,Math.sin(a)],r=T.r*(.42+.15*R()); const n=7; for(let k=0;k<n;k++){ d=norm([d[0]+(R()-.5)*.8,k<2?-.45:(p[1]>.12?-.35:-.10),d[2]+(R()-.5)*.8]); const L=T.r*.62; const e=[p[0]+d[0]*L,Math.max(p[1]+d[1]*L,-.25-.06*k),p[2]+d[2]*L]; const r2=r*.80; seg.push([...p,...e,r,r2,0]); p=e;r=r2; } }
  let mn=[9e9,9e9,9e9],mx=[-9e9,-9e9,-9e9]; for(const s of seg) for(const o of [0,3]) for(let a=0;a<3;a++){ mn[a]=Math.min(mn[a],s[o+a]-1.2); mx[a]=Math.max(mx[a],s[o+a]+1.2); } mn[1]=Math.max(mn[1],-.9);
  // uniform grid over segments
  const cs=1.0,gx=Math.ceil((mx[0]-mn[0])/cs),gy=Math.ceil((mx[1]-mn[1])/cs),gz=Math.ceil((mx[2]-mn[2])/cs),grid=Array.from({length:gx*gy*gz},()=>[]); const pad=.75;
  seg.forEach((s,i)=>{ const R_=Math.max(s[6],s[7])+pad; const lo=[0,1,2].map(a=>Math.floor((Math.min(s[a],s[a+3])-R_-mn[a])/cs)),hi=[0,1,2].map(a=>Math.floor((Math.max(s[a],s[a+3])+R_-mn[a])/cs)); for(let z=Math.max(0,lo[2]);z<=Math.min(gz-1,hi[2]);z++)for(let y=Math.max(0,lo[1]);y<=Math.min(gy-1,hi[1]);y++)for(let x=Math.max(0,lo[0]);x<=Math.min(gx-1,hi[0]);x++) grid[x+gx*(y+gy*z)].push(i); });
  const sdf=(x,y,z)=>{ const i=Math.floor((x-mn[0])/cs),j=Math.floor((y-mn[1])/cs),k=Math.floor((z-mn[2])/cs); if(i<0||j<0||k<0||i>=gx||j>=gy||k>=gz) return .7; const L=grid[i+gx*(j+gy*k)]; if(!L.length) return .7; let d=.7,rn=.1; for(const q of L){ const s=seg[q]; const c=capsule(x,y,z,s[0],s[1],s[2],s[3],s[4],s[5],s[6],s[7]); if(c<d) rn=lerp(s[6],s[7],capT.v); d=smin(d,c,clamp(Math.min(s[6],s[7])*1.1,.04,.55)); }
    if(d<.35){ const a=Math.atan2(z,x); const w=vnoise(x*2.2,y*.45,z*2.2,7),w2=vnoise(x*5.5+w*2,y*.9,z*5.5+w*2,8); d+=(-.5+Math.abs(w)*1.1)*Math.min(rn*.26,.17)+Math.abs(w2)*Math.min(rn*.12,.05)-.0; d-=Math.max(0,vnoise(x*.9,y*.9,z*.9,9)-.45)*rn*.6; } return d*.8; };
  const m=surfaceNets(sdf,mn,mx,T.vox,{lip:2.2,project:2,relax:1}); const ao=bakeAO(sdf,m.position,m.normal,0,m.count,{rays:12,dist:2.5,start:.12,steps:6});
  const uv=new Float32Array(m.count*2); return {msg:{name,position:m.position,normal:m.normal,index:m.index,count:m.count,ao,tips:Float32Array.from(tips.flat())}}; }
