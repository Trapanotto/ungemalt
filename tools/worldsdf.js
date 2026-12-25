import {hash3i,vnoise,fbm,worley,clamp,lerp,sstep,smin,smax,capsule,capT,ellipsoid} from '../shared/noise.js';
import {PATH,VIEW,STREAM,POND_Y,ISLES,LAKE,PAGE,FALLS} from '../shared/level.js';
const R={d:0,y:0,out:0,wh:0};
// smooth multi-segment corridor query
function corridor(px,pz,res){ let wS=0,yS=0,dm=1e9,om=1e9,hS=0;
  for(const L of [PATH,VIEW]) for(let i=0;i<L.length-1;i++){ const a=L[i],b=L[i+1],dx=b[0]-a[0],dz=b[2]-a[2]; const t=clamp(((px-a[0])*dx+(pz-a[2])*dz)/(dx*dx+dz*dz));
    const ex=px-a[0]-dx*t,ez=pz-a[2]-dz*t; const D=Math.sqrt(ex*ex+ez*ez), w=lerp(a[3],b[3],t), T=lerp(a[4],b[4],t); const d=D-w; dm=smin(dm,d,5); om=smin(om,d-T,6);
    const W=1/((Math.max(d,-w*.7)+w*.7+1)**4); wS+=W; yS+=W*lerp(a[1],b[1],t); hS+=W*lerp(a[5],b[5],t); }
  res.d=dm;res.out=om;res.y=yS/wS;res.wh=hS/wS; return res; }
export function streamDist(px,pz){ let m=1e9; for(let i=0;i<STREAM.length-1;i++){ const a=STREAM[i],b=STREAM[i+1],dx=b[0]-a[0],dz=b[1]-a[1]; const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz)); const ex=px-a[0]-dx*t,ez=pz-a[1]-dz*t; m=smin(m,Math.sqrt(ex*ex+ez*ez)-lerp(a[2],b[2],t),2.5);} return m+vnoise(px*.35,3,pz*.35,5)*.6; }
export const waterY=x=>POND_Y-.95*sstep(12,34,x);
export function pathDist(px,pz){ let m=1e9; const wob=vnoise(px*.12,7,pz*.12,9)*2.2; for(let i=0;i<PATH.length-1;i++){ const a=PATH[i],b=PATH[i+1],dx=b[0]-a[0],dz=b[2]-a[2]; const t=clamp(((px-a[0])*dx+(pz-a[2])*dz)/(dx*dx+dz*dz)); const D=Math.hypot(px-a[0]-dx*t,pz-a[2]-dz*t); m=smin(m,D,3);} return Math.abs(m+wob*.6)-1.25; }
// carved rock displacement. f: 0 on walkable floor, 1 on cliffs
// each worley cell is a chiselled slab: random offset + random tilt; joints only open where neighbours differ strongly
const ih=(x,y,z,s)=>{ let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,873373821)^Math.imul(s,1597334677); h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; h=Math.imul(h,0x85ebca6b); return (h^(h>>>13))>>>0; };
export const LOD={rough:false}; // rough: skip small slabs for culling / AO rays
const C2=[0,0,0,0,0,0,0,0];
function slabs(x,y,z,s,out){ const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z); let f1=9,f2=9,h1=0,h2=0; for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){ const q=ih(ix+i,iy+j,iz+k,s),cx=ix+i,cy=iy+j,cz=iz+k,a=(q&1023)/1023,b=((q>>>10)&1023)/1023,c=((q>>>20)&1023)/1023; const dx=x-cx-a,dy=y-cy-b,dz=z-cz-c,d=dx*dx+dy*dy+dz*dz; if(d<f2){ const e=((Math.imul(q,0x9E3779B1)>>>8)&65535)/65535; const h=(e-.5)*1.0+dx*(a*2-1)*.62+dy*(b*1.6-.35)*.7+dz*(c*2-1)*.62; if(d<f1){f2=f1;h2=h1;f1=d;h1=h;} else {f2=d;h2=h;} } }
  const e=Math.sqrt(f2)-Math.sqrt(f1), t=.5+.5*sstep(0,.10,e); out[0]=h1*t+h2*(1-t); out[1]=e; return out; }
function rock(x,y,z,s){ const wx=x+vnoise(x*.09,y*.09,z*.09,40+s)*3.5,wy=y+vnoise(x*.09,y*.09,z*.09,41+s)*3,wz=z+vnoise(x*.09,y*.09,z*.09,42+s)*3.5;
  slabs(wx*.135,wy*.10,wz*.135,s+1,C2); let r=C2[0]*2.3-.5*(1-sstep(0,.07,C2[1]))*sstep(.42,.6,vnoise(x*.08,y*.08,z*.08,s+77)*.5+.5);
  if(LOD.rough) return r-.15;
  slabs(wx*.36+4,wy*.24,wz*.36,s+11,C2); r+=C2[0]*.85-.16*(1-sstep(0,.07,C2[1]));
  slabs(wx*.95+9,wy*.6,wz*.95,s+21,C2); r+=C2[0]*.22; return r-.15; }
function under(s){ s=clamp(s); return 1-Math.pow(1-s,.72)*1; } // shrink fraction with depth
function isle(x,y,z,I){ const [cx,cy,cz]=I.c; const dx=x-cx,dz=z-cz,dy=y-cy; const rr=Math.hypot(dx,dz);
  const bound=Math.max(rr-I.r*1.35-3,dy-6,-dy-I.d*1.15-3); if(bound>5) return bound;
  const a=Math.atan2(dz,dx),R0=I.r*(1+.16*vnoise(Math.cos(a)*1.4+I.s,Math.sin(a)*1.4,I.s*3.1,I.s)+.07*vnoise(Math.cos(a)*4,Math.sin(a)*4,I.s,I.s+2));
  const top=cy+I.a*vnoise(x*.16,I.s,z*.16,I.s)+.18*vnoise(x*.6,I.s,z*.6,I.s+1)+I.a*.8*sstep(R0*.55,R0,rr)*vnoise(Math.cos(a)*2,5,Math.sin(a)*2,I.s+8);
  const s=(top-y)/I.d; let side=(rr-R0*(1-.93*under(s))-(s>1?(s-1)*-I.d:0))*.78; if(s>1) side=Math.max(side,(s-1)*I.d);
  let d=smax(y-top,side,1.1); if(Math.abs(d)<3.5){ const f=sstep(-.4,1.6,top-y); d-=rock(x,y,z,I.s)*f*Math.min(1,I.r/11); } return d*.85; }
function mainland(x,y,z){ if(z<-112||z>45||x<-52||x>60) return Math.max(z+110,0)>0&&z>-112?5:Math.max(-112-z,z-45,-52-x,x-60,0)+5;
  const c=corridor(x,z,R),floorBase=c.y; const n1=vnoise(x*.09,1,z*.09,60),n2=vnoise(x*.3,2,z*.3,61);
  let fl=floorBase+n1*.5+n2*.22+.07*vnoise(x*1.1,3,z*1.1,62); const pd=pathDist(x,z); fl=lerp(fl-.1,fl,sstep(-.3,.9,pd));
  const sd=streamDist(x,z); if(x<46&&z>-22&&z<14){ const wy=waterY(x); const bed=wy-.25-1.35*sstep(.5,-4,sd)-.35*sstep(0,-1.2,sd); fl=Math.max(fl,wy+.22+.25*sstep(1.2,4,sd)); fl=lerp(bed,fl,sstep(-.9,1.5,sd)); }
  // wall slope: talus at foot, near-vertical above, rounded top
  const wob=vnoise(x*.11,y*.09,z*.11,70)*2.6+vnoise(x*.28,y*.22,z*.28,71)*1.0; const dc=c.d+wob;
  const topH=fl+c.wh*(1+.35*vnoise(x*.07,4,z*.07,72))+1.5*vnoise(x*.22,4,z*.22,73);
  const talus=fl+Math.pow(Math.max(dc+1.8,0),1.55)*.62;                // gentle foot
  const lean=(topH-y>0?(.10*(y-fl)):0); const wallIn=-(dc-1.2+Math.sin((y-fl)*.55+n1*5)*.35-lean*.55)*.85;     // <0 inside rock
  let d=smax(y-topH,wallIn,3.2); d=smin(d,(y-Math.min(talus,fl+3.2))*.8,1.0);
  // underside
  const dep=30,s=(fl-y)/dep; const side=(c.out+wob*.8+(s>0?under(s)*21:0)-(y>fl?-(y-fl)*.12:0))*.7; d=smax(d,side,2.2); if(s>1) d=Math.max(d,(s-1)*dep);
  // waterfall notch
  const F=FALLS[0].top; d=smax(d,-capsule(x,y,z,F[0]-14,F[1]+2.1,F[2]-4,F[0]+3,F[1]+1.7,F[2]+1,2.6,2.3),1.2);
  // arches bridging the gorge
  if(z<-34&&z>-60&&y>4){ const a1=Math.min(capsule(x,y,z,-1,13,-47,8,16.5,-49.5,3.4,2.1),capsule(x,y,z,8,16.5,-49.5,16,16,-50,2.1,2.2),capsule(x,y,z,16,16,-50,25,11,-52,2.2,3.8)); d=smin(d,a1,2.2); }
  if(Math.abs(d)<4){ const f=sstep(.25,2.6,Math.max(dc+1.2,(fl-y)*1.2)); const onTop=sstep(-1.2,.6,y-topH); d-=rock(x,y,z,80)*f*(1-.65*onTop); }
  return d*.82; }
export function lakeEdge(x,z){ const [cx,,cz]=LAKE.c; const dx=x-cx,dz=z-cz,a=Math.atan2(dz,dx); return Math.hypot(dx,dz)-LAKE.lakeR*(1+.17*vnoise(Math.cos(a)*1.5,2,Math.sin(a)*1.5,90)+.06*vnoise(Math.cos(a)*5,2,Math.sin(a)*5,91)); }
function lakeIsle(x,y,z){ const [cx,cy,cz]=LAKE.c; const dx=x-cx,dz=z-cz,rr=Math.hypot(dx,dz); const bound=Math.max(rr-60,y-cy-24,cy-y-LAKE.d-6); if(bound>5) return bound;
  const a=Math.atan2(dz,dx),R0=LAKE.r*(1+.10*vnoise(Math.cos(a)*1.6,1,Math.sin(a)*1.6,92)+.05*vnoise(Math.cos(a)*5,1,Math.sin(a)*5,93));
  let top=cy+.7*vnoise(x*.09,1,z*.09,94)+.25*vnoise(x*.33,1,z*.33,95)+.06*vnoise(x*1.1,3,z*1.1,96);
  const le=lakeEdge(x,z); const bed=LAKE.waterY-.35-2.3*sstep(0,-7,le); top=lerp(bed,top,sstep(-1.4,2.6,le));
  const isl=Math.hypot(x-2,z+218)-4.6+vnoise(x*.4,1,z*.4,97)*1; top=Math.max(top,lerp(LAKE.waterY+.75,bed,sstep(-.6,2.4,isl)));
  // outflow channel to +x
  const ch=Math.abs(z+208+Math.sin(x*.2)*1.2-(x-16)*.13)-2.3; if(x>8) top=lerp(LAKE.waterY-.6,top,Math.max(sstep(-.8,1.6,ch),1-sstep(8,15,x)));
  // back & left cliff ring, open towards the approach (+z) and the exit (-z, slightly right)
  let ex=Math.atan2(dz,dx); const open=(c,w)=>{let q=Math.abs(ex-c);q=Math.min(q,Math.PI*2-q);return sstep(w,w+.38,q);};
  const wallMask=open(Math.PI/2,.55)*open(-Math.PI/2+.12,.17)*open(.15,.62); const wob=vnoise(x*.12,y*.1,z*.12,98)*2.4;
  const hgt=(9+7*sstep(-.2,.9,-dx/43)+4*vnoise(x*.08,2,z*.08,99))*wallMask; const inR=31.5+3*vnoise(Math.cos(a)*2.2,3,Math.sin(a)*2.2,100);
  const topH=top+hgt; const wallIn=-(rr-inR+wob-(y-top)*.09)*.85; let d=y-top; if(hgt>.05) d=smin(d,smax(y-topH,wallIn,3),1.2);
  const s=(top-y)/LAKE.d; let side=(rr-R0*(1-.92*under(s))+(y>top?(y-top)*.12:0))*.75; d=smax(d,side,1.8); if(s>1) d=Math.max(d,(s-1)*LAKE.d);
  const F=FALLS[2].top; d=smax(d,-capsule(x,y,z,F[0]-7,F[1]+2.4,F[2]-13,F[0]+2.4,F[1]+1.9,F[2]+4,3.4,3.1),1.2);
  if(Math.abs(d)<4){ const f=sstep(.3,2.4,Math.max((rr-inR+wob+1)*(hgt>1?1:0),(top-y)*1.2*(le>0?1:0))); d-=rock(x,y,z,110)*f; }
  return d*.82; }
function pageIsle(x,y,z){ const [cx,cy,cz]=PAGE.c,dx=x-cx,dz=z-cz,rr=Math.hypot(dx,dz); const b=Math.max(rr-PAGE.r*1.3-3,y-cy-5,cy-y-PAGE.d-4); if(b>5) return b; const a=Math.atan2(dz,dx);
  const R0=PAGE.r*(1+.06*vnoise(Math.cos(a)*1.6,1,Math.sin(a)*1.6,120)+.03*vnoise(Math.cos(a)*6,1,Math.sin(a)*6,121)); const top=cy+(.35*vnoise(x*.12,1,z*.12,122)+.1*vnoise(x*.5,1,z*.5,123))*sstep(-20,14,dz);
  const s=(top-y)/PAGE.d; let side=(rr-R0*(1-.93*under(s)))*.78; let d=smax(y-top,side,.7); if(s>1) d=Math.max(d,(s-1)*PAGE.d); if(Math.abs(d)<3.5) d-=rock(x,y,z,124)*sstep(0,1.8,top-y); return d*.85; }
export const PARTS={ mainland:{f:mainland,min:[-50,-36,-110],max:[60,36,44]}, lake:{f:lakeIsle,min:[-54,-32,-270],max:[54,46,-162]}, page:{f:pageIsle,min:[-36,-4,-338],max:[36,34,-268]} };
for(const I of ISLES) PARTS[I.n]={f:(x,y,z)=>isle(x,y,z,I),min:[I.c[0]-I.r*1.4,I.c[1]-I.d*1.2-2,I.c[2]-I.r*1.4],max:[I.c[0]+I.r*1.4,I.c[1]+5,I.c[2]+I.r*1.4]};
// background islands (own local space)
export const BACK=[{c:[0,0,0],r:15,d:30,s:51,a:2.2},{c:[0,0,0],r:21,d:26,s:57,a:3},{c:[0,0,0],r:11,d:34,s:63,a:1.6}];
BACK.forEach((I,i)=>PARTS['back'+i]={f:(x,y,z)=>isle(x,y,z,I),h:.8,min:[-I.r*1.4,-I.d*1.2-2,-I.r*1.4],max:[I.r*1.4,8,I.r*1.4]});
// vertex paint: path, wetness, cliff-ness
export function paint(name,x,y,z,ny){ let path=0,wet=0; if(name==='mainland'){ const c=corridor(x,z,R); path=sstep(.5,-.7,pathDist(x,z))*(Math.abs(y-c.y)<1.4?1:0)*(z>9?0:1); const sd=streamDist(x,z); if(z>-22&&x<46&&z<14) wet=sstep(1.6,-.2,sd)*(y<1.2?1:0); path*=1-wet; const F=FALLS[0]; wet=Math.max(wet,sstep(4.5,2,capsule(x,y,z,F.top[0]+1,F.top[1],F.top[2],F.end[0],F.end[1],F.end[2],1,2))); }
  if(name==='lake'){ wet=sstep(1.8,-.1,lakeEdge(x,z))*(y<20.2?1:0); const [,,cz]=LAKE.c; const r=lakeEdge(x,z); path=sstep(1.1,-.3,Math.abs(r-4.2+vnoise(x*.15,1,z*.15,3)*1.6)-1)*(1-wet)*(y<22?1:0); const F=FALLS[2]; wet=Math.max(wet,sstep(5,2,capsule(x,y,z,...F.top,...F.end,1.5,2.5))); }
  return [path,wet]; }
