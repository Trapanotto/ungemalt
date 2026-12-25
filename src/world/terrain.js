import * as THREE from 'three'; import {makeMat} from '../engine/material.js'; import {loadPack} from '../engine/load.js'; import {PARTS_RT} from './parts.js';
export const TRI=/*glsl*/`
vec4 tri(sampler2D t,vec3 p,vec3 w){ return texture(t,p.zy)*w.x+texture(t,p.xz)*w.y+texture(t,p.xy)*w.z; }
// triplanar with normal reconstruction (whiteout). returns value,hue; bends N
vec2 triN(sampler2D t,vec3 p,vec3 w,float k,inout vec3 N){ vec4 a=texture(t,p.zy),b=texture(t,p.xz),c=texture(t,p.xy); vec2 na=(a.ba-.5)*k,nb=(b.ba-.5)*k,nc=(c.ba-.5)*k; na=a.zw*k-.5*k; nb=b.zw*k-.5*k; nc=c.zw*k-.5*k; N=normalize(N+vec3(0.,na.y,na.x)*w.x+vec3(nb.x,0.,nb.y)*w.y+vec3(nc.x,nc.y,0.)*w.z); return a.xy*w.x+b.xy*w.y+c.xy*w.z; }
vec3 triW(vec3 n,float s){ vec3 w=pow(abs(n),vec3(s)); return w/(w.x+w.y+w.z); }
`;
// chiselled slabs: tall leaning voronoi cells give every stone plane its own tilt and value, with dark seams between
const SLAB=/*glsl*/`vec3 hs3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec4 slab(vec3 p,out float seam){ vec3 i=floor(p),f=p-i; float a=9.,b=9.; vec3 id=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z); vec3 h=hs3(i+g+97.); vec3 d=g+h*.86-f; float q=dot(d,d); if(q<a){ b=a;a=q;id=h; } else if(q<b) b=q; } seam=sqrt(b)-sqrt(a); return vec4(id-.5,hs3(id*51.+3.).x); }`;
export function terrainMaterial(){ return makeMat({name:'terrain',uniforms:{tDraw:{value:null}},attrs:'in vec4 paint;',vary:'varying vec4 vPt;',vmain:'vPt=paint;',frag:/*glsl*/`${TRI} ${SLAB}
  void surface(inout Surf s){ vec3 P=vP; vec3 Ng=s.N; vec3 w=triW(Ng,5.); float D=distance(P,uCam); float far=smoothstep(35.,130.,D);
    float ao=vPt.x, path=vPt.y, wet=vPt.z; vec3 N=Ng;
    float mac=fbm(P*.11), mac2=vn(P*.045+7.);
    // --- rock: broad slabs of warm umber / olive / slate
    vec3 Nr=N; vec2 r1=triN(tRock,P*.115,w,1.25*(1.-far*.6),Nr); vec2 r2=triN(tRock,P*.41+.3,w,.75*(1.-far),Nr); float rv=r1.x*.62+r2.x*.38;
    vec3 rk=mix(vec3(.105,.085,.075),vec3(.40,.315,.235),smoothstep(.18,.86,rv)); rk=mix(rk,rk*vec3(.62,.82,1.12),smoothstep(.40,.66,mac2)*.75); rk=mix(rk,vec3(.27,.25,.10)*(.5+rv),smoothstep(.40,.72,mac+r1.y*.22-.1)*.65); rk=mix(rk,rk*vec3(1.35,.86,.66),smoothstep(.62,.9,r1.y)*.5);
    float strata=vn(vec3(P.x*.12,P.y*1.15+mac*3.,P.z*.12)); rk*=.80+.36*strata;
    if(Ng.y<.86&&D<170.){ float se,s2; vec3 wp=P+(vec3(r1.x,r2.x,r1.y)-.5)*.9; vec3 sp=vec3(wp.x*.46+wp.y*.16,wp.y*.235,wp.z*.46-wp.y*.12); vec4 q=slab(sp,se); float kF=smoothstep(34.,70.,D); vec4 q2=slab(D<34.?sp*2.35+5.:sp*vec3(.36,.24,.36)+5.,s2); float kf=1.-smoothstep(90.,170.,D); float k2=1.-smoothstep(20.,34.,D); float steep=smoothstep(.86,.55,Ng.y); vec3 tl=q.xyz*.95*(1.-.75*kF)+q2.xyz*(.50*k2+1.05*kF); tl-=Ng*dot(tl,Ng); Nr=normalize(Nr+tl*steep*kf); float px=fwidth(se)+.001; float cr=smoothstep(.10+px,.015,se)*(1.-.7*kF)+smoothstep(.09,.01,s2)*kF*.8; float c2=smoothstep(.09+px*2.,.01,s2)*k2; rk*=mix(1.,(.74+.52*q.w)*mix(1.,.86+.28*q2.w,k2)*mix(1.,.62+.76*q2.w,kF),steep*kf); rk=mix(rk,rk*vec3(1.22,1.02,.80),step(.62,q.w)*.6*steep); rk*=1.-steep*kf*(.62*cr+.30*c2); rk+=rk*.45*steep*kf*(1.-.7*kF)*smoothstep(.10,.16,se)*smoothstep(.30,.16,se)*smoothstep(-.1,.5,Ng.y+q.y); }
    // --- moss: thick dabs, yellow-green where the sun lives, teal in hollows
    vec3 Nm=N; vec2 m1=triN(tMoss,P*.20,w,1.6*(1.-far*.7),Nm); vec2 m2=triN(tMoss,P*.73+.5,w,1.1*(1.-far),Nm); float mv=m1.x*.55+m2.x*.45;
    vec3 ms=mix(vec3(.030,.085,.018),vec3(.25,.36,.045),smoothstep(.12,.88,mv)); ms=mix(ms,vec3(.52,.44,.05)*(.45+mv),smoothstep(.47,.70,mac+(m1.y-.5)*.25)*.50); ms=mix(ms,vec3(.02,.17,.10)*(.6+mv),smoothstep(.52,.72,vn(P*.16+31.))*.55);
    float top=Ng.y+(mv-.5)*.55+(mac-.47)*.85+(r1.x-.5)*.35; float mk=smoothstep(.42,.66,top); mk*=1.-wet*.55; mk=max(mk,smoothstep(.62,.72,mac+mv*.14)*.6*smoothstep(-.1,.4,Ng.y));
    // --- path: pressed earth with fallen petals
    vec3 Np=N; vec2 p1=triN(tMoss,P*.31+.2,w,.45*(1.-far),Np); vec2 p2=triN(tRock,P*.33,w,.55*(1.-far),Np); vec3 pt=mix(vec3(.13,.075,.045),vec3(.46,.31,.185),smoothstep(.2,.85,p2.x*.6+p1.x*.4)); pt=mix(pt,vec3(.62,.22,.17),smoothstep(.80,.86,p1.y)*smoothstep(.45,.62,p1.x)*.7); pt=mix(pt,vec3(.70,.50,.16),smoothstep(.93,.97,p1.y)*.7);
    float pk=smoothstep(.34,.62,path+(p1.x-.5)*.55+(mac-.47)*.4)*smoothstep(.6,.85,Ng.y);
    vec3 c=mix(rk,ms,mk); N=normalize(mix(Nr,Nm,mk)); c=mix(c,pt,pk); N=normalize(mix(N,Np,pk));
    float edge=mk*(1.-mk)*4.; c*=1.-.28*edge*(1.-pk);
    float pud=wet*(1.-mk*.4); c=mix(c,c*vec3(.42,.47,.50),pud*.85); s.rough=mix(.86,.30,pud); s.spec=mix(.028,.05,pud);
    if(P.z<-286.&&P.y>21.&&P.y<34.){ vec2 q=P.xz-vec2(0.,-303.); float rr=length(q)+(fbm2(P.xz*.35)-.5)*5.+(vn2(P.xz*2.)-.5)*.5; float zz=P.z+298.+(fbm2(P.xz*.5+3.)-.5)*5.; float pg=smoothstep(.05,-.05,max(rr-24.5,zz))*smoothstep(.55,.72,Ng.y); float rim=smoothstep(.55,.0,abs(max(rr-24.5,zz))); vec2 uv=q/46.+.5; vec4 dr=texture(tDraw,vec2(uv.x,1.-uv.y)); vec3 pc=mix(vec3(.44,.36,.25),vec3(.66,.59,.46),texture(tPaper,P.xz*.06).r*.75+.25*mac); pc*=.82+.30*texture(tPaper,P.xz*.6).r; pc=mix(pc,vec3(.30,.44,.66),smoothstep(.10,.05,abs(fract(q.y*.62)-.5))*.30); pc=mix(pc,(dr.rgb/max(dr.a,.02))*(dr.rgb/max(dr.a,.02))*.95,dr.a*.88*smoothstep(.25,.5,texture(tPaper,P.xz*.35).r+.2)); pc*=1.-.35*rim; c=mix(c,pc,pg); N=normalize(mix(N,Ng,pg*.75)); s.wrap=.2; }
    s.alb=c*mix(1.,.72+.56*rv,.25); s.N=N; float cav=mix(1.,.72+.5*mix(rv,mv,mk),.7); s.ao=ao*sqrt(ao)*cav; s.wrap=mix(.12,.32,mk); s.trans=0.; }`}); }
export async function loadTerrain(scene,onp){ const mat=terrainMaterial(); const meshes={}; let k=0; await Promise.all(PARTS_RT.map(async n=>{ const g=(await loadPack(`assets/t_${n}.bin`))[n]; g.computeBoundingSphere(); const m=new THREE.Mesh(g,mat); m.name='t_'+n; m.matrixAutoUpdate=false; meshes[n]=m; if(!n.startsWith('back')) scene.add(m); onp?.(++k/PARTS_RT.length); })); return {mat,meshes}; }
