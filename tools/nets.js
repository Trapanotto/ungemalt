// Sparse surface nets with projection onto the true isosurface.
export function surfaceNets(sdf,min,max,h,o={}){ const {project=3,relax=1}=o; const m=stitch([netsSlab(sdf,min,max,h,o)]); let P=m.position;
  if(!relax) projectRange(sdf,P,h,project,0,m.count);
  for(let r=0;r<relax;r++){ P=relaxPos(P,m.index); projectRange(sdf,P,h,project,0,m.count); }
  m.position=P; m.normal=normalsRange(sdf,P,h,0,m.count); return m; }
export function netsSlab(sdf, min, max, h, {lip=1.6, block=12, skipBlock=null, slab=0, slabs=1}={}){
  const N=block, nx=Math.ceil((max[0]-min[0])/h/N), ny=Math.ceil((max[1]-min[1])/h/N), nz=Math.ceil((max[2]-min[2])/h/N);
  const SX=nx*N+2, SY=ny*N+2; const key=(i,j,k)=>i+SX*(j+SY*k);
  const keys=[]; const pos=[]; const edges=[];
  const S=N+1, buf=new Float64Array(S*S*S); const half=N*h/2, diag=half*Math.sqrt(3);
  let evals=0;
  for(let bz=slab;bz<nz;bz+=slabs)for(let by=0;by<ny;by++)for(let bx=0;bx<nx;bx++){
    const ox=min[0]+bx*N*h, oy=min[1]+by*N*h, oz=min[2]+bz*N*h;
    if(skipBlock&&skipBlock(ox,oy,oz,N*h)) continue;
    const d=sdf(ox+half,oy+half,oz+half); if(Math.abs(d)>diag*lip) continue;
    let q=0; for(let k=0;k<S;k++)for(let j=0;j<S;j++)for(let i=0;i<S;i++) buf[q++]=sdf(ox+i*h,oy+j*h,oz+k*h); evals+=q;
    for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const o=i+S*(j+S*k); let c=0,sx=0,sy=0,sz=0,m=0;
      const v=[buf[o],buf[o+1],buf[o+S],buf[o+S+1],buf[o+S*S],buf[o+S*S+1],buf[o+S*S+S],buf[o+S*S+S+1]];
      for(let t=0;t<8;t++) if(v[t]<0) m|=1<<t; if(m===0||m===255) continue;
      for(const [a,b,ax] of E){ const va=v[a],vb=v[b]; if((va<0)===(vb<0)) continue; const t=va/(va-vb); let x=a&1,y=(a>>1)&1,z=a>>2; if(ax===0)x+=t; else if(ax===1)y+=t; else z+=t; sx+=x;sy+=y;sz+=z;c++; }
      const gi=bx*N+i,gj=by*N+j,gk=bz*N+k; keys.push(key(gi,gj,gk));
      pos.push(ox+(i+sx/c)*h,oy+(j+sy/c)*h,oz+(k+sz/c)*h);
      const s0=v[0]<0; if(s0!==(v[1]<0)) edges.push(gi,gj,gk,0,s0?1:0); if(s0!==(v[2]<0)) edges.push(gi,gj,gk,1,s0?1:0); if(s0!==(v[4]<0)) edges.push(gi,gj,gk,2,s0?1:0);
    }
  }
  return {keys:Float64Array.from(keys),pos:Float32Array.from(pos),edges:Int32Array.from(edges),SX,SY,evals};
}
export function stitch(parts){ const {SX,SY}=parts[0]; const key=(i,j,k)=>i+SX*(j+SY*k); let n=0; for(const p of parts) n+=p.keys.length; const pos=new Float32Array(n*3); const vmap=new Map(); let o=0;
  for(const p of parts){ pos.set(p.pos,o*3); for(let i=0;i<p.keys.length;i++) vmap.set(p.keys[i],o+i); o+=p.keys.length; }
  const idx=[]; for(const {edges} of parts)

  for(let e=0;e<edges.length;e+=5){ const i=edges[e],j=edges[e+1],k=edges[e+2],ax=edges[e+3],s=edges[e+4];
    let a,b,c,d; a=vmap.get(key(i,j,k));
    if(ax===0){b=vmap.get(key(i,j-1,k));c=vmap.get(key(i,j-1,k-1));d=vmap.get(key(i,j,k-1));}
    else if(ax===1){b=vmap.get(key(i,j,k-1));c=vmap.get(key(i-1,j,k-1));d=vmap.get(key(i-1,j,k));}
    else {b=vmap.get(key(i-1,j,k));c=vmap.get(key(i-1,j-1,k));d=vmap.get(key(i,j-1,k));}
    if(a===undefined||b===undefined||c===undefined||d===undefined) continue;
    const D=(p,q)=>(pos[p*3]-pos[q*3])**2+(pos[p*3+1]-pos[q*3+1])**2+(pos[p*3+2]-pos[q*3+2])**2;
    if(D(a,c)<=D(b,d)){ if(s) idx.push(a,b,c,a,c,d); else idx.push(a,c,b,a,d,c);} else { if(s) idx.push(a,b,d,b,c,d); else idx.push(a,d,b,b,d,c);} }
  return {position:pos,index:Uint32Array.from(idx),count:n}; }
export function relaxPos(P,idx){ const n=P.length/3,A=new Float32Array(n*3),C=new Uint16Array(n),Q=new Float32Array(n*3); for(let t=0;t<idx.length;t+=3) for(let u=0;u<3;u++){ const a=idx[t+u],b=idx[t+(u+1)%3]; A[a*3]+=P[b*3];A[a*3+1]+=P[b*3+1];A[a*3+2]+=P[b*3+2];C[a]++; }
  for(let i=0;i<n;i++) for(let u=0;u<3;u++) Q[i*3+u]=C[i]?P[i*3+u]*.5+.5*A[i*3+u]/C[i]:P[i*3+u]; return Q; }
const mkGrad=(sdf,eps)=>(x,y,z,g)=>{ g[0]=sdf(x+eps,y,z)-sdf(x-eps,y,z); g[1]=sdf(x,y+eps,z)-sdf(x,y-eps,z); g[2]=sdf(x,y,z+eps)-sdf(x,y,z-eps); };
export function projectRange(sdf,P,h,iters,from,to){ const eps=h*.35,grad=mkGrad(sdf,eps),g=[0,0,0]; for(let q=0;q<iters;q++) for(let i=from;i<to;i++){ const x=P[i*3],y=P[i*3+1],z=P[i*3+2]; const d=sdf(x,y,z); if(Math.abs(d)<h*.004) continue; grad(x,y,z,g); const l2=(g[0]**2+g[1]**2+g[2]**2)/(4*eps*eps); if(l2<1e-4) continue; let s=-d/l2/(2*eps); const m=Math.abs(d)/Math.sqrt(l2); if(m>h*.5) s*=h*.5/m; P[i*3]+=g[0]*s;P[i*3+1]+=g[1]*s;P[i*3+2]+=g[2]*s; } }
export function normalsRange(sdf,P,h,from,to){ const eps=h*.35,grad=mkGrad(sdf,eps),g=[0,0,0],N=new Float32Array((to-from)*3); for(let i=from;i<to;i++){ grad(P[i*3],P[i*3+1],P[i*3+2],g); const l=Math.hypot(g[0],g[1],g[2])||1,k=(i-from)*3; N[k]=g[0]/l;N[k+1]=g[1]/l;N[k+2]=g[2]/l; } return N; }
const E=[[0,1,0],[2,3,0],[4,5,0],[6,7,0],[0,2,1],[1,3,1],[4,6,1],[5,7,1],[0,4,2],[1,5,2],[2,6,2],[3,7,2]];
export function smoothNormals(P,idx){ const N=new Float32Array(P.length); for(let t=0;t<idx.length;t+=3){ const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3; const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2]; const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx; for(const i of [a,b,c]){N[i]+=x;N[i+1]+=y;N[i+2]+=z;} } for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l;} return N; }
// sphere-traced ambient occlusion
export function bakeAO(sdf,P,N,from,to,{rays=20,dist=8,start=.12,steps=10}={}){
  const dirs=[]; for(let i=0;i<rays;i++){ const y=1-(i+.5)/rays, r=Math.sqrt(1-y*y), a=i*2.399963; dirs.push([Math.cos(a)*r,y,Math.sin(a)*r]); }
  const out=new Float32Array(to-from);
  for(let i=from;i<to;i++){ const nx=N[i*3],ny=N[i*3+1],nz=N[i*3+2]; const s=nz>=0?1:-1,a=-1/(s+nz),b=nx*ny*a; const tx=1+s*nx*nx*a,ty=s*b,tz=-s*nx,bx=b,by=s+ny*ny*a,bz=-ny;
    let sum=0,w=0; for(const d of dirs){ const dx=tx*d[0]+bx*d[2]+nx*d[1],dy=ty*d[0]+by*d[2]+ny*d[1],dz=tz*d[0]+bz*d[2]+nz*d[1]; let t=start,v=1; const ox=P[i*3]+nx*start*.5,oy=P[i*3+1]+ny*start*.5,oz=P[i*3+2]+nz*start*.5;
      for(let k=0;k<steps&&t<dist;k++){ const q=sdf(ox+dx*t,oy+dy*t,oz+dz*t); if(q<.01*start){ v=Math.min(1,(t/dist)**.8)*.7; break;} t+=Math.max(q,start*.6); }
      const c=d[1]*(.6+.4*Math.max(0,dy+.3)); sum+=v*c; w+=c; } out[i-from]=sum/w; }
  return out;
}
