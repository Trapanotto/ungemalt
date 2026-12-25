import * as THREE from 'three'; import {COMMON} from './glsl.js'; import {G} from './globals.js'; import {fsq} from './textures.js';
// Cloudscape raymarched once into an equirect panorama, then shown with a slow painterly drift.
const FS=/*glsl*/`${COMMON} uniform vec2 uSize; layout(location=0) out vec4 o;
float bil(vec3 p){ float a=.5,r=0.; for(int i=0;i<4;i++){ vec3 q=p; float v=abs(vn(q)*2.-1.); r+=a*(1.-v); p=p*2.17+vec3(5.2,1.3,8.1); a*=.48;} return r; }
float cum(vec3 p){ // towering cumulus field, km units
  float cell=fbm(vec3(p.xz*.16+2.3,1.)); float cov=smoothstep(.50,.70,cell+.05*smoothstep(9.,18.,length(p.xz)))*smoothstep(3.5,8.,length(p.xz)); if(cov<=0.) return 0.; float top=.55+2.9*cov*(.6+.8*vn2(p.xz*.33+9.)); float h=(p.y-.55)/top; if(h<0.||h>1.05) return 0.; 
  float shape=cov*(1.-h*h)*smoothstep(0.,.08,h); float b=bil(p*.95+vec3(0.,-.2,0.)); float d=shape-(1.-b)*1.05+.04; d-=.14*vn(p*7.)*step(d,.4); return sat(d*3.2); }
float sea(vec3 p){ float t=fbm(vec3(p.xz*.21,4.)); float top=-.75+.62*bil(vec3(p.xz*.5,3.))*smoothstep(.38,.66,t)-.75*(1.-smoothstep(.36,.60,t)); float d=(top-p.y)*2.2; d-=(1.-bil(p*1.6))*.55; return p.y<-1.5?0.:sat(d*2.6); }
float dens(vec3 p){ return p.y>.5?cum(p):sea(p); }
void main(){ vec2 uv=gl_FragCoord.xy/uSize; float ph=(uv.x-.5)*2.*PI; float th=(uv.y-.5)*PI; vec3 rd=vec3(cos(th)*sin(ph),sin(th),-cos(th)*cos(ph)); float mu=dot(rd,uSunDir);
  vec3 zen=vec3(.018,.105,.46),mid=vec3(.055,.27,.76),hor=vec3(.34,.62,.90); float y=max(rd.y,0.); vec3 sky=mix(hor,mid,smoothstep(0.,.26,y)); sky=mix(sky,zen,smoothstep(.18,.85,y)); 
  sky+=vec3(1.3,.95,.55)*(pow(sat(mu),6.)*.13+pow(sat(mu),48.)*.32+pow(sat(mu),900.)*3.); sky+=vec3(1.)*smoothstep(.99955,.9997,mu)*14.;
  if(rd.y>0.){ vec2 q=rd.xz/(rd.y+.16); q=mat2(.83,.55,-.55,.83)*q; float c=fbm2(q*vec2(.9,3.2)+fbm2(q*1.6)*1.7); c=smoothstep(.50,.82,c)*smoothstep(.04,.3,rd.y)*.42; sky=mix(sky,vec3(1.,1.02,1.06),c); }
  else { vec3 land=mix(vec3(.10,.27,.36),vec3(.22,.36,.22),fbm2(rd.xz/max(-rd.y,.02)*1.4)); land=mix(land,vec3(.05,.20,.42),smoothstep(.52,.56,fbm2(rd.xz/max(-rd.y,.02)*.7+3.))); sky=mix(hor*.95,land*1.4,smoothstep(0.,.5,-rd.y)); }
  // march
  float t0,t1; bool up=rd.y>=0.; if(up){ t0=.55/max(rd.y,.012); t1=min(4.2/max(rd.y,.012),34.);} else { t0=.1/max(-rd.y,.004); t1=min(1.5/max(-rd.y,.004),30.);} 
  vec3 acc=vec3(0.); float T=1.; const int ST=150; float jit=h21(gl_FragCoord.xy)*.6; float tm=0.,tw=0.; float ds;
  for(int i=0;i<ST;i++){ float f=(float(i)+jit)/float(ST); float t=mix(t0,t1,f*f*.6+f*.4); ds=(t1-t0)/float(ST)*(1.2*f+.4); vec3 p=rd*t; float d=dens(p); if(d>.002){
      float l=0.; for(int k=1;k<=6;k++){ float s=.07*float(k*k)*.6; l+=dens(p+uSunDir*s)*.07*float(2*k-1)*.6; } float e=exp(-l*7.); float pw=1.-exp(-d*3.5); float hh=up?sat((p.y-.5)/3.):sat((p.y+1.3)/1.);
      vec3 lit=vec3(1.75,1.52,1.22)*(e*(.55+.45*pw)+.16*exp(-l*1.6))*(.8+.7*pow(sat(mu),5.)); vec3 am=mix(vec3(.13,.20,.44),vec3(.30,.45,.78),hh); vec3 c=lit+am*.9; float a=1.-exp(-d*ds*11.); c=mix(c,hor*.98+vec3(.30,.20,.08)*pow(sat(mu),5.),1.-exp(-pow(t*.040,1.7))); acc+=T*a*c; tm+=T*a*t; tw+=T*a; T*=1.-a; if(T<.01) break; } }
  o=vec4(acc+sky*T,1.-T); }`;
export async function makeSky(renderer,w=4096,onStep){ const h=w/2; const rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,minFilter:THREE.LinearFilter,generateMipmaps:false});
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...G,uSize:{value:new THREE.Vector2(w,h)}},vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:FS,depthTest:false,depthWrite:false});
  const nx=8,ny=4; rt.scissorTest=true; const tiles=[]; for(let j=0;j<ny;j++)for(let i=0;i<nx;i++) tiles.push([i,j]); let k=0;
  for(const [i,j] of tiles){ rt.scissor.set(i*w/nx,j*h/ny,w/nx,h/ny); fsq(renderer,m,rt); renderer.getContext().flush(); if(++k%4===0){ onStep?.(k/tiles.length); await new Promise(r=>setTimeout(r)); } }
  rt.scissorTest=false; 
  // painterly pass: smear along stroke directions, then mip
  const out=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy:4});
  const pm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...G,t:{value:rt.texture},uSize:{value:new THREE.Vector2(w,h)}},vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,depthTest:false,fragmentShader:`${COMMON} uniform sampler2D t,tRock; uniform vec2 uSize; out vec4 o; void main(){ vec2 uv=gl_FragCoord.xy/uSize; vec2 k=uv*vec2(14.,7.); vec4 s=texture(tRock,k),s2=texture(tRock,k*2.3+.37); vec2 off=(s.ba-.5)*.012+(vec2(s.r,s.g)-.5)*.006+(s2.ba-.5)*.005; float a=texture(t,uv).a; off*=mix(.35,1.,a); vec3 c=texture(t,uv+off*vec2(.5,1.)).rgb*.7+texture(t,uv+off*vec2(-.2,.45)).rgb*.3; c*=1.+(s.r-.5)*.085+(s2.r-.5)*.04; o=vec4(c,1.); }`});
  fsq(renderer,pm,out); renderer.setRenderTarget(null); rt.dispose(); return out.texture; }
export function skyMesh(){ const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:G,side:THREE.BackSide,depthWrite:false,depthTest:true,vertexShader:`out vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=vec4(p.xy,p.w*.999999,p.w); }`,
  fragmentShader:`${COMMON} uniform sampler2D tSky; in vec3 d; layout(location=0) out vec4 o; vec3 S(vec3 r,float a){ float c=cos(a),s=sin(a); r.xz=mat2(c,s,-s,c)*r.xz; float u=atan(r.x,-r.z)/(2.*PI)+.5, v=asin(clamp(r.y,-1.,1.))/PI+.5; vec2 dx=vec2(length(dFdx(r)),0.)/(2.*PI),dy=vec2(0.,length(dFdy(r)))/PI; return textureGrad(tSky,vec2(u,v),dx,dy).rgb; }
  void main(){ vec3 r=normalize(d); vec3 c=S(r,uTime*.0006); c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(.62,.50,.78)*.75,uGloom*.78); o=vec4(c,1.); }`});
  const g=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m); g.frustumCulled=false; g.renderOrder=1000; return g; }
