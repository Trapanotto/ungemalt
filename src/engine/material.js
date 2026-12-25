import * as THREE from 'three'; import {G} from './globals.js'; import {COMMON,VWIND,LIGHT} from './glsl.js';
// Material factory: every surface gets a colour and a matching depth program so shadows deform exactly like the surface.
// vert: must define  void deform(inout vec3 P,inout vec3 N)  (world space). frag: void surface(inout Surf s)
const WORLD=new Set(); export const paperName=n=>WORLD.add(n);
export function makeMat({name='mat',attrs='',vary='',vert='void deform(inout vec3 P,inout vec3 N){}',vmain='',frag='void surface(inout Surf s){}',alpha='',uniforms={},defines={},side=THREE.FrontSide,shadowSide=null,skin=false,inst=false,a2c=false,transparent=false,post='',depthWrite=true,color=false}){
  const u={...G,...uniforms}; const d={...defines}; if(skin) d.USE_SKINNING=''; if(inst) d.INST=''; if(/^(terrain|bark|flower|grass|mush|leaf|heart|maple|mI|card)/.test(name)||WORLD.has(name)) d.PAPERY='';
  const V=(depth)=>/*glsl*/`${COMMON}${VWIND}
  ${skin?`#include <skinning_pars_vertex>`:''}
  ${attrs}
  #ifdef INST
  in vec4 iPos; in vec4 iRot; in vec4 iTint;
  vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
  #endif
  out vec3 vP; out vec3 vN; out vec2 vUv; out vec3 vL; out float vDb; ${vary.replace(/\b(varying)\b/g,'out')}
  ${uniDecl(uniforms)}
  ${vert}
  void main(){ vec3 p=position; vec3 n=normal; vUv=uv; vL=position;
  #ifdef INST
    p=qr(iRot,p*iPos.w)+iPos.xyz; n=qr(iRot,n);
  #endif
  ${skin?`#include <skinbase_vertex>
    vec4 sv=bindMatrix*vec4(p,1.); vec4 sk=vec4(0.); sk+=boneMatX*sv*skinWeight.x; sk+=boneMatY*sv*skinWeight.y; sk+=boneMatZ*sv*skinWeight.z; sk+=boneMatW*sv*skinWeight.w; p=(bindMatrixInverse*sk).xyz;
    mat4 sm=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW; n=mat3(bindMatrixInverse*sm*bindMatrix)*n;`:''}
    vec3 P=(modelMatrix*vec4(p,1.)).xyz; vec3 N=normalize(mat3(modelMatrix)*n);
    ${vmain}
    deform(P,N); vP=P; vN=N; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); vDb=0.; }`;
  const head=/*glsl*/`${COMMON}
  in vec3 vP; in vec3 vN; in vec2 vUv; in vec3 vL; in float vDb; ${vary.replace(/\b(varying)\b/g,'in')}
  ${uniDecl(uniforms)}`;
  const F=/*glsl*/`${head} ${LIGHT} layout(location=0) out vec4 oC; float gA=1.; ${alpha} ${frag}
  void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; ${alpha?'gA=alphaAt(); ':''}
    ${alpha?(a2c?'gA=sat((gA-.5)/max(fwidth(gA),1e-3)+.5); if(gA<.02) discard;':transparent?'':'if(gA<.5) discard;'):''}
    Surf s; s.alb=vec3(.5); s.N=N; s.Ng=N; s.ao=1.; s.rough=.8; s.trans=0.; s.emis=vec3(0.); s.spec=.03; s.wrap=.25; surface(s); vec3 c=lightSurf(s,vP); ${post} c=fogged(c,vP); oC=vec4(max(c,0.),gA); }`;
  const FD=/*glsl*/`${head} float gA=1.; uniform sampler2D tRock,tMoss,tStreak,tPaper; ${alpha} void main(){ ${alpha?'if(alphaAt()<.5) discard;':''} }`;
  const base={glslVersion:THREE.GLSL3,uniforms:u,defines:d};
  const m=new THREE.ShaderMaterial({...base,name,vertexShader:V(0),fragmentShader:F,side,transparent,depthWrite}); m.alphaToCoverage=a2c;
  m.userData.depth=new THREE.ShaderMaterial({...base,name:name+'_d',vertexShader:V(1),fragmentShader:FD,side:shadowSide??side}); m.userData.depth.colorWrite=false;
  return m; }
function uniDecl(u){ const t=v=>v?.isTexture||v===null?'sampler2D':v?.isMatrix4?'mat4':v?.isVector4?'vec4':v?.isVector3||v?.isColor?'vec3':v?.isVector2?'vec2':'float'; return Object.entries(u).filter(([k])=>!(k in G)).map(([k,o])=>Array.isArray(o.value)?`uniform ${t(o.value[0])} ${k}[${o.value.length}];`:`uniform ${o.type||t(o.value)} ${k};`).join('\n'); }
export {G};
