// Deterministic noise + SDF helpers shared by baker and runtime.
export function hash1(n){ n = Math.imul(n ^ (n>>>16), 0x45d9f3b); n = Math.imul(n ^ (n>>>16), 0x45d9f3b); return ((n ^ (n>>>16))>>>0)/4294967296; }
export function hash3i(x,y,z,s=0){ let h = Math.imul(x,374761393) ^ Math.imul(y,668265263) ^ Math.imul(z,2147483647-1274126177) ^ Math.imul(s,1597334677); h = Math.imul(h^(h>>>13),1274126177); h^=h>>>16; h=Math.imul(h,0x85ebca6b); return ((h^(h>>>13))>>>0)/4294967296; }
export function rng(seed){ let a=seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const fl=Math.floor;
export function vnoise(x,y,z,s=0){ // value noise, quintic, [-1,1]
  const ix=fl(x),iy=fl(y),iz=fl(z); let fx=x-ix,fy=y-iy,fz=z-iz;
  fx=fx*fx*fx*(fx*(fx*6-15)+10); fy=fy*fy*fy*(fy*(fy*6-15)+10); fz=fz*fz*fz*(fz*(fz*6-15)+10);
  const a=hash3i(ix,iy,iz,s),b=hash3i(ix+1,iy,iz,s),c=hash3i(ix,iy+1,iz,s),d=hash3i(ix+1,iy+1,iz,s),
        e=hash3i(ix,iy,iz+1,s),f=hash3i(ix+1,iy,iz+1,s),g=hash3i(ix,iy+1,iz+1,s),h=hash3i(ix+1,iy+1,iz+1,s);
  const x0=a+(b-a)*fx,x1=c+(d-c)*fx,x2=e+(f-e)*fx,x3=g+(h-g)*fx;
  const y0=x0+(x1-x0)*fy,y1=x2+(x3-x2)*fy; return (y0+(y1-y0)*fz)*2-1;
}
export function fbm(x,y,z,o=4,s=0){ let a=.5,r=0; for(let i=0;i<o;i++){ r+=a*vnoise(x,y,z,s+i*17); x=x*2.03+1.7; y=y*2.01+9.2; z=z*2.05+4.1; a*=.5;} return r; }
// 3D worley: returns [F1,F2,cellid]
const W=[0,0,0];
export function worley(x,y,z,s=0){
  const ix=fl(x),iy=fl(y),iz=fl(z); let f1=9,f2=9,id=0;
  for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const cx=ix+i,cy=iy+j,cz=iz+k; const dx=cx+hash3i(cx,cy,cz,s)-x,dy=cy+hash3i(cx,cy,cz,s+1)-y,dz=cz+hash3i(cx,cy,cz,s+2)-z;
    const d=dx*dx+dy*dy+dz*dz; if(d<f1){f2=f1;f1=d;id=hash3i(cx,cy,cz,s+3);} else if(d<f2) f2=d; }
  W[0]=Math.sqrt(f1);W[1]=Math.sqrt(f2);W[2]=id; return W;
}
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
export const smax=(a,b,k)=>-smin(-a,-b,k);
export const len=Math.hypot;
// tapered capsule distance; returns distance, writes t into capT.v
export const capT={v:0};
export function capsule(px,py,pz,ax,ay,az,bx,by,bz,ra,rb){
  const bax=bx-ax,bay=by-ay,baz=bz-az,pax=px-ax,pay=py-ay,paz=pz-az;
  const h=clamp((pax*bax+pay*bay+paz*baz)/(bax*bax+bay*bay+baz*baz+1e-9)); capT.v=h;
  const dx=pax-bax*h,dy=pay-bay*h,dz=paz-baz*h; return Math.sqrt(dx*dx+dy*dy+dz*dz)-(ra+(rb-ra)*h);
}
export function ellipsoid(px,py,pz,cx,cy,cz,rx,ry,rz){ const x=(px-cx),y=(py-cy),z=(pz-cz);
  const k0=Math.sqrt((x/rx)**2+(y/ry)**2+(z/rz)**2), k1=Math.sqrt((x/(rx*rx))**2+(y/(ry*ry))**2+(z/(rz*rz))**2);
  return k1<1e-6?-Math.min(rx,ry,rz):k0*(k0-1)/k1; }
export function box(px,py,pz,hx,hy,hz,r=0){ const x=Math.abs(px)-hx+r,y=Math.abs(py)-hy+r,z=Math.abs(pz)-hz+r;
  return Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(Math.max(x,y,z),0)-r; }
