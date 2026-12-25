import {MAXC} from './globals.js';
export const COMMON=/*glsl*/`
precision highp float; precision highp int; precision highp sampler2DShadow;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
uniform float uTime; uniform vec3 uSunDir,uSunCol,uSkyCol,uGndCol,uCam,uFogCol,uFogSun; uniform float uFogDen,uGloom;
uniform vec3 uPlayer; uniform vec4 uWind; uniform vec4 uInk[${MAXC}];
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec3 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.5;}return r;}
float fbm2(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return r;}
float inkMask(vec3 p){ float m=-1.; for(int i=0;i<${MAXC};i++){ vec4 k=uInk[i]; if(k.w<=.01) continue; float d=distance(p,k.xyz)/k.w; if(d<1.45) m=max(m,1.-d);} return m; } // >0 inside
`;
export const VWIND=/*glsl*/`
vec3 windOff(vec3 wp,float k,float ph){ float t=uTime; float g=vn2(wp.xz*.05-uWind.xz*t*.35)*1.5+.25; float s=sin(t*1.7+ph+dot(wp.xz,vec2(.35,.22)))*.55+sin(t*3.9+ph*2.3+wp.x*.8)*.18; return (vec3(uWind.x,0.,uWind.z)*(g*.8+s*.55)+vec3(0.,-.25*g+s*.18,0.))*k*uWind.w; }
`;
export const LIGHT=/*glsl*/`
uniform sampler2DShadow tShN,tShF; uniform mat4 uShN,uShF; uniform vec4 uShTex; // texel n, texel f, world texel n, world texel f
uniform vec4 uPt[6]; uniform vec3 uPtC[6];
uniform sampler2D tRock,tMoss,tStreak,tPaper,tSky;
float pcf(sampler2DShadow s,vec3 c,float t){ float r=0.; // 3x3 bilinear taps ≈ 4x4 tent
  r+=texture(s,c)*4.; r+=(texture(s,c+vec3(t,0,0))+texture(s,c-vec3(t,0,0))+texture(s,c+vec3(0,t,0))+texture(s,c-vec3(0,t,0)))*2.;
  r+=texture(s,c+vec3(t,t,0))+texture(s,c+vec3(-t,t,0))+texture(s,c+vec3(t,-t,0))+texture(s,c+vec3(-t,-t,0)); return r/16.; }
float shadowAt(vec3 P,vec3 N){ float nl=1.-sat(dot(N,uSunDir));
  vec4 a=uShN*vec4(P+N*uShTex.z*(1.+2.2*nl),1.); vec3 c=a.xyz*.5+.5; vec2 e=abs(a.xy); float k=smoothstep(.86,.98,max(e.x,e.y)); float sn=1.,sf=1.;
  if(k<1.&&c.z<1.) sn=pcf(tShN,vec3(c.xy,c.z-.0006),uShTex.x*1.25);
  if(k>0.){ vec4 b=uShF*vec4(P+N*uShTex.w*(1.+1.6*nl),1.); vec3 d=b.xyz*.5+.5; if(all(greaterThan(d,vec3(0.)))&&all(lessThan(d,vec3(1.)))) sf=pcf(tShF,vec3(d.xy,d.z-.0012),uShTex.y); }
  return mix(sn,sf,k); }
vec3 skyFog(vec3 rd){ float s=pow(sat(dot(rd,uSunDir)),4.); vec3 c=mix(uFogCol,uFogCol*vec3(.62,.76,.98),sat(rd.y*1.6)); return c+uFogSun*s*.30; }
vec3 fogged(vec3 col,vec3 P){ vec3 d=P-uCam; float L=length(d); vec3 rd=d/L; float h=exp(-max(P.y+2.,-30.)*.012); float f=1.-exp(-pow(L*uFogDen*(.55+.45*h),1.25)); f=min(f,.93); vec3 fc=skyFog(rd); return mix(col,fc,f); }
vec3 gradeInk(vec3 col){ return col; }
// Unpainted zones: colour drains to paper, form is carried by pen strokes of constant screen density
float pen(vec2 q,float seed,float dark){ float w=max(length(vec2(dFdx(q.x),dFdy(q.x))),1e-5); float L=log2(.072/w); float f0=floor(L),k=fract(L); float r=0.; for(int i=0;i<2;i++){ float f=exp2(f0+float(i)); vec2 u=q*f; u.x+=(vn2(vec2(u.y*.16,floor(u.x*.1)+seed))-.5)*1.1; float id=floor(u.x); float x=abs(fract(u.x)-.5)*2.; float br=vn2(vec2(id*7.3+seed,u.y*.13+id*3.1)); float on=smoothstep(.04,-.06,br-dark*1.02); float th=(.12+.34*dark)*(.5+.8*vn2(vec2(id*3.7,u.y*.35))); float aa=w*f*2.2; float l=(1.-smoothstep(th-aa*.5,th+aa,x))*on; r+=l*(i==0?1.-smoothstep(.35,1.,k)*.0:smoothstep(.35,1.,k))*(i==0?1.:.9); } return sat(r); }
vec3 paperize(vec3 col,vec3 alb,vec3 P,vec3 N,float lit,out float edge){ edge=0.; float m=inkMask(P); if(m<=-.45) return col;
  float n=(fbm(P*.55)-.47)*.75+(vn(P*3.1)-.5)*.11; float d=m+n*.8; if(d<-.12) return col; float in_=smoothstep(-.006,.010,d);
  vec3 an=abs(N); vec2 uv=an.y>.6?P.xz:(an.x>an.z?P.zy:P.xy); vec3 V=normalize(uCam-P); float nv=abs(dot(N,V)); float al=dot(alb,vec3(.3,.6,.1));
  float l=sat(lit*1.05); float shade=1.-l; shade=sat(shade*(.82+.35*smoothstep(.16,.02,al))); vec2 q=uv*mat2(.8,.6,-.6,.8),q2=uv*mat2(.45,-.893,.893,.45);
  float h1=pen(q,1.,smoothstep(.30,.95,shade)*.92), h2=pen(q2,9.,smoothstep(.72,1.05,shade)*.8); float ol=smoothstep(.30,.16,nv+.10*(vn(P*4.)-.5));
  float g=texture(tPaper,uv*.23).r; vec3 paper=mix(vec3(.74,.67,.55),vec3(.97,.92,.82),g); paper*=mix(vec3(.40,.40,.52),vec3(1.12,1.06,.97),smoothstep(0.,.75,l)); vec3 ink=vec3(.040,.030,.085);
  float wash=smoothstep(.52,.60,fbm(P*.42+7.)+.10*shade-.02); paper=mix(paper,paper*vec3(.52,.50,.68),wash*.55); vec3 pc=mix(paper,ink,sat(max(h1*.86,h2*.80)+ol*.75));
  float blot=smoothstep(.625,.645,fbm(P*.8+7.)+m*.05); pc=mix(pc,ink*(.8+.7*l),blot*.96); float wet=smoothstep(.055,.0,abs(d-.012+.02*(vn(P*9.)-.5))); vec3 r=mix(col,pc,in_); r=mix(r,vec3(.030,.018,.070),wet*.94); float rim=smoothstep(-.11,-.0,d)*(1.-in_); return mix(r,r*vec3(.50,.44,.62),rim*.75); }
// see-through cone between camera and Ida, screen-door pattern
bool veil(vec3 P){ vec3 b=uPlayer+vec3(0.,1.15,0.)-uCam; float L=length(b); if(L>9.||L<.5) return false; b/=L; float t=dot(P-uCam,b); if(t<0.||t>L-.55) return false; float k=length(P-uCam-b*t)/max(t,.05); return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>smoothstep(.20,.46,k)+.10; }
struct Surf{ vec3 alb; vec3 N; vec3 Ng; float ao; float rough; float trans; vec3 emis; float spec; float wrap; };
vec3 lightSurf(Surf s,vec3 P){ vec3 V=normalize(uCam-P); float ndl=dot(s.N,uSunDir); float sh=shadowAt(P,s.Ng);
  float d=sat((ndl+s.wrap)/(1.+s.wrap)); d=mix(d,smoothstep(.02,.72,d),.35); float lit=d*sh;
  vec3 sun=uSunCol*(1.-.72*uGloom); vec3 sky=uSkyCol*mix(vec3(1.),vec3(.62,.55,.80),uGloom), gnd=uGndCol*mix(vec3(1.),vec3(.5,.4,.62),uGloom);
  float up=s.N.y*.5+.5; float ao=mix(.13,1.,s.ao); vec3 amb=mix(gnd,sky,up*up*.85+.15*up)*ao*1.28; amb+=sun*vec3(1.,.86,.6)*.055*ao*sat(.6-s.N.y*.6)*(.4+.6*sat(1.-uGloom)); // bounce
  vec3 c=s.alb*(sun*lit*vec3(1.,.97,.93)+amb); c+=s.alb*vec3(.24,.16,.30)*(1.-lit)*.20*ao;
  float bk=sat(dot(-uSunDir,V)*-1.); if(s.trans>0.){ float t=sat(-ndl*.75+.35)*s.trans; float tv=pow(sat(dot(V,-uSunDir)),3.); c+=s.alb*s.alb*sun*(t*1.35+tv*s.trans*1.1)*mix(.18,1.,sh)*vec3(1.15,1.,.55); }
  vec3 H=normalize(V+uSunDir); float nh=sat(dot(s.N,H)),a=s.rough*s.rough,a2=a*a; float D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)); float vh=sat(dot(V,H)),nv=sat(dot(s.N,V)); float F=s.spec+(1.-s.spec)*pow(1.-vh,5.); float Vis=.25/max(mix(sat(ndl)*max(nv,.05),1.,a),.05); c+=sun*D*F*Vis*sat(ndl)*sh;
  vec3 R=reflect(-V,s.N); float fr=s.spec+(max(1.-s.rough,s.spec)-s.spec)*pow(1.-nv,5.); c+=mix(gnd,skyFog(R)*.8,smoothstep(-.25,.35,R.y))*fr*ao*(1.-s.rough*.6);
  for(int i=0;i<6;i++){ vec3 L=uPt[i].xyz-P; float q=dot(L,L),r=uPt[i].w; if(q<r*r){ float at=pow(1.-q/(r*r),2.)/(1.+q*.6); c+=s.alb*uPtC[i]*at*(sat(dot(s.N,normalize(L)))*.8+.2); } }
  
#ifdef PAPERY
  float e; c=paperize(c,s.alb,P,s.N,lit*.8+.26*ao,e);
#endif
  return c+s.emis; }
`;
