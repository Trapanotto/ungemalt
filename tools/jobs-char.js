import {vnoise,capsule,capT,ellipsoid,smin,smax,box,clamp,lerp,sstep} from '../shared/noise.js'; import {surfaceNets,bakeAO} from './nets.js'; import {BONES,BI,ARMDIR} from '../shared/rig.js';
const S=Math.sqrt,abs=Math.abs; const poly=(x,y,z,P,k=.01)=>{let d=9;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];d=smin(d,capsule(x,y,z,a[0],a[1],a[2],b[0],b[1],b[2],a[3],b[3]),k);}return d;};
export const EYE={x:.0318,y:1.5325,z:.0585,r:.0182};
// ---------------- head ----------------
function headBase(x,y,z){ const ax=abs(x);
  let d=ellipsoid(x,y,z,0,1.575,-.014,.0775,.092,.094); d=smin(d,ellipsoid(x,y,z,0,1.520,.022,.0580,.084,.0665),.045);
  d=smin(d,ellipsoid(ax,y,z,.0325,1.495,.0505,.0245,.026,.025),.030); // cheeks
  d=smin(d,capsule(ax,y,z,.049,1.499,-.004,.012,1.450,.057,.016,.0130),.035); // jaw line
  d=smin(d,ellipsoid(x,y,z,0,1.4465,.0635,.0150,.0125,.0135),.024); // chin
  d=smin(d,capsule(ax,y,z,.012,1.556,.0815,.040,1.555,.066,.0085,.009),.020); // brow ridge
  d=smax(d,-ellipsoid(ax,y,z,.0325,1.5330,.0905,.0215,.0145,.0165),.018); // socket
  return d; }
export function lidOpen(ax,y){ // signed: <0 inside almond eye opening
  const u=(ax-EYE.x+.0004)/.0168; if(abs(u)>1.25) return .01; const c=Math.max(0,1-u*u); const up=EYE.y+.0012*u+.0087*Math.pow(c,.62)*(1+.12*u), lo=EYE.y+.0014*u-.0070*Math.pow(c,.80); return Math.max(y-up,lo-y); }
export function head(x,y,z){ const ax=abs(x); let d=headBase(x,y,z);
  d=smin(d,poly(x,y,z,[[0,1.541,.0785,.0046],[0,1.519,.0885,.0050],[0,1.4995,.0985,.0066]],.008),.013); // nose bridge
  d=smin(d,ellipsoid(x,y,z,0,1.4975,.0985,.0074,.0062,.0066),.007); d=smin(d,ellipsoid(ax,y,z,.0078,1.4948,.0905,.0048,.0044,.0060),.006);
  d=smax(d,-ellipsoid(ax,y,z,.0046,1.4912,.0945,.0024,.0022,.0036),.003);
  // eyelids wrap the eyeball
  const e=Math.hypot(ax-EYE.x,y-EYE.y,z-EYE.z); const op=lidOpen(ax,y); let lid=e-(EYE.r+.0021); d=smin(d,smax(lid,-(z-.052),.006),.007);
  if(z>.05){ d=smax(d,-smax(op,-(z-.052),.002),.0022); d=Math.min(d,Math.max(e-EYE.r+.0012,-(z-.02))); }
  const cr=abs((y-EYE.y)-(.0128*Math.pow(Math.max(0,1-((ax-EYE.x)/.0195)**2),.6)))+abs(clamp((ax-EYE.x)/.019,-9,9))**8*.004; if(z>.06) d+=.0011*Math.exp(-((cr/.0014)**2)); // lid crease
  // mouth
  const mz=.0795; d=smin(d,ellipsoid(x,y,z,0,1.4688,.0735,.020,.0125,.0125),.014); const cup=.0012*Math.exp(-((ax/.0035)**2));
  const uy=1.4722-.055*ax*ax*60*.02-cup*.6; d=smin(d,poly(ax,y,z,[[0,1.4712,.0862,.0026],[.0055,1.4722,.0853,.0029],[.0186,1.4703,.0762,.0010]],.003),.0035);
  d=smin(d,poly(ax,y,z,[[0,1.4647,.0840,.0034],[.0080,1.4654,.0826,.0030],[.0174,1.4696,.0762,.0010]],.003),.0038);
  d=smax(d,-poly(ax,y,z,[[0,1.46825,.0925,.0010],[.0090,1.46830,.0893,.0010],[.0208,1.4709,.0775,.0008]],.001),.0022); d=smax(d,-ellipsoid(x,y,z,0,1.4795,.0915,.0024,.0052,.0026),.004); d=smax(d,-ellipsoid(x,y,z,0,1.4575,.0905,.012,.0026,.004),.008);
  // ears
  if(ax>.05){ let er=ellipsoid(ax,y,z,.0765,1.5215,-.010,.0085,.0265,.0165); er=smax(er,-ellipsoid(ax,y,z,.0860,1.5245,-.0065,.0075,.0185,.0100),.004); d=smin(d,er,.006); }
  d=smin(d,capsule(x,y,z,0,1.345,-.026,0,1.475,-.014,.0435,.0400),.022); d=smin(d,capsule(ax,y,z,.012,1.355,.018,.044,1.475,-.018,.006,.007),.018); return d; }
// ---------------- torso, sleeves, collar ----------------
const fold=(x,y,z,s,f)=>vnoise(x*f+s,y*f*.6,z*f,s);
function arm(x,y,z){ const ax=abs(x),s=x>0?1:-1; const A=BONES[BI.armL],F=BONES[BI.foreL],H=BONES[BI.handL]; let sl=poly(ax,y,z,[[A.x-.012,A.y+.004,A.z,.049],[A.x+.045,A.y-.047,A.z,.047],[F.x-.02,F.y+.022,F.z,.040],[F.x+.028,F.y-.029,F.z+.001,.041]],.02); const t=((ax-A.x)*ARMDIR[0]+(y-A.y)*ARMDIR[1])/.242;
  const an=Math.atan2(z-A.z,(ax-A.x)*.714+(y-A.y)*.70); sl+=.0032*Math.sin(t*20+fold(ax,y,z,3+s,18)*3+an*1.3)*sstep(.45,.95,t)+.0022*fold(ax,y,z,5+s,28)+.0025*Math.sin(an*7+t*4)*sstep(.35,.05,t); 
  const cu=[F.x+.027,F.y-.0275,F.z+.001]; const cd=(ax-cu[0])*ARMDIR[0]+(y-cu[1])*ARMDIR[1]; const cr=Math.hypot(ax-cu[0]-cd*ARMDIR[0],y-cu[1]-cd*ARMDIR[1],z-cu[2]); let cuff=smax(abs(cr-.0405-.0015*Math.sin(an*5+s))-.0052,abs(cd-.008)-.0165,.006); // rolled cuff
  sl=smin(sl,cuff,.004); sl=smax(sl,cd-.018,.004); const skin=poly(ax,y,z,[[F.x,F.y,F.z,.033],[F.x+.052,F.y-.052,F.z+.002,.0315],[H.x,H.y,H.z,.0215]],.03); return [sl,skin]; }
function torsoShape(x,y,z){ const ax=abs(x); let d=ellipsoid(x,y,z,0,.945,-.004,.122,.092,.098); d=smin(d,ellipsoid(x,y,z,0,1.075,-.002,.088,.095,.070),.07); d=smin(d,ellipsoid(x,y,z,0,1.215,-.008,.112,.120,.082),.07); d=smin(d,ellipsoid(ax,y,z,.043,1.222,.046,.046,.044,.040),.045);
  d=smin(d,capsule(ax,y,z,0,1.330,-.016,.112,1.322,-.012,.046,.045),.055); d=smin(d,capsule(ax,y,z,.05,1.29,-.045,.09,1.22,-.040,.045,.035),.04); return d; }
function torso(x,y,z){ const ax=abs(x); let d=torsoShape(x,y,z); d+=.0022*fold(x,y,z,9,22)*sstep(1.10,1.2,y)+.0018*Math.sin(Math.atan2(x,z)*26)*sstep(1.17,1.08,y)*sstep(1.03,1.06,y); 
  if(z>0){ const pl=abs(x-.0)-.011; d=Math.min(d,smax(d-.0030,pl,.002)); for(let i=0;i<5;i++) d=smin(d,ellipsoid(x,y,z,0,1.115+i*.042,.0785+.0135*Math.sin((i+.3)*.85),.0056,.0056,.0050),.0012); }
  d=smin(d,smax(abs(Math.hypot(x,(z+.018)*1.0)-.052-.10*Math.max(0,1.376-y))-.004,abs(y-1.362)-.022,.004),.010); // collar
  return d; }
function belt(x,y,z){ const t=torsoShape(x,y,z); let d=smax(abs(t-.004)-.0060,abs(y-1.052+.010*sstep(-.02,.1,z))-.0225,.004); const e=smax(abs(t-.007)-.0055,abs(abs(y-1.052+.010*sstep(-.02,.1,z))-.0195)-.0032,.002); d=Math.min(d,e);
  const p=[x-.072,y-1.035,z-.060]; const q=[p[0]*.82-p[2]*.57,p[1],p[0]*.57+p[2]*.82]; d=Math.min(d,box(q[0],q[1]+.032,q[2]-.008,.027,.034,.015,.007)); d=Math.min(d,box(q[0],q[1]+.012,q[2]-.012,.0285,.016,.0145,.006)); // pouch
  return d; }
const buckle=(x,y,z)=>{ const p=box(x,y-1.042,z-.0885,.019,.019,.004,.004); const h=box(x,y-1.042,z-.0885,.0125,.0125,.02,.003); let d=smax(p,-h,.002); return Math.min(d,box(x+.003,y-1.042,z-.0895,.012,.0022,.0028,.001)); };
// ---------------- legs + boots ----------------
function leg(x,y,z){ const ax=abs(x); let d=poly(ax,y,z,[[.080,.90,-.004,.080],[.083,.68,.002,.062],[.086,.485,.006,.0445],[.0865,.36,-.008,.0475],[.088,.12,-.016,.0290]],.05); d=smin(d,ellipsoid(ax,y,z,.0865,.488,.024,.030,.036,.026),.03); return d; }
function boot(x,y,z){ const ax=abs(x),cx=.088; let d=poly(ax,y,z,[[cx,.262,-.014,.0500],[cx,.20,-.016,.0475],[cx,.115,-.016,.0385],[cx,.080,-.012,.0395]],.03); d=smin(d,ellipsoid(ax,y,z,cx+.001,.050,.052,.0385,.034,.082),.045); d=smin(d,ellipsoid(ax,y,z,cx,.050,-.020,.034,.040,.036),.03); d+=.0020*Math.sin(y*95+fold(x,y,z,4,16)*3)*sstep(.09,.13,y)*sstep(.26,.17,y);
  d=smax(d,-(y-.020),.006); const top=smax(abs(Math.hypot(ax-cx,z+.014)-.0480)-.0062,abs(y-.268)-.0125,.006); d=smin(d,top,.003);
  // laces ridge
  if(z>0){ for(let i=0;i<7;i++){ const ly=.105+i*.023,lz=i<1?.052:.0285+.0022*i; const q=((ax-cx)*(i%2?1:-1)); d=smin(d,capsule(ax,y,z,cx-.017,ly-.006*(i%2?1:-1),lz-.008+(i<1?.0:0),cx+.017,ly+.006*(i%2?1:-1),lz-.008,.0026,.0026),.002); } }
  return d; }
function sole(x,y,z){ const ax=abs(x),cx=.088; const o=Math.min(ellipsoid(ax,y,z,cx+.001,.02,.056,.043,.5,.085),ellipsoid(ax,y,z,cx,.02,-.022,.0365,.5,.040)); const w=smin(ellipsoid(ax,.02,z,cx+.001,.02,.056,.0425,.5,.084),ellipsoid(ax,.02,z,cx,.02,-.022,.0365,.5,.040),.03); let d=smax(w,abs(y-.017)-.0085,.003); d=smin(d,smax(ellipsoid(ax,.02,z,cx,.02,-.030,.034,.5,.032),abs(y-.004)-.016,.003),.002); return d; }
// ---------------- hands, local frame u along arm, v towards palm, w thumb side ----------------
function handL(u,v,w,grip){ let d=ellipsoid(u,v,w,.044,.000,.000,.046,.0145,.0345); d=smin(d,box(u-.050,v,w,.030,.009,.031,.009),.012); d=smin(d,capsule(u,v,w,-.02,0,0,.018,0,0,.0205,.0195),.02); d=smin(d,ellipsoid(u,v,w,.030,.008,.022,.026,.014,.016),.012);
  const W=[.0245,.0082,-.0085,-.0240],Ln=[.070,.078,.073,.057]; for(let i=0;i<4;i++){ const l=Ln[i],a=.082-abs(i-1.2)*.0022; let P; if(grip) P=[[a-.012,-.003,W[i],.0088],[a+.016,.006,W[i]*.96,.0084],[a+.016,.036,W[i]*.93,.0078],[a-.012,.043,W[i]*.92,.0070]]; else { const c=.35+i*.10,sp=W[i]*.18; P=[[a-.012,-.003,W[i],.0086]]; let an=.16*c*2,px=a-.012,pv=-.003,pw=W[i]; for(const [f,r] of [[.50,.0080],[.32,.0073],[.26,.0062]]){ px+=Math.cos(an)*l*f; pv+=Math.sin(an)*l*f; pw+=sp*f; P.push([px,pv,pw,r]); an+=c; } P[0][0]=a-.010; } d=smin(d,poly(u,v,w,P,.003),.0055); }
  const T=grip?[[.014,.006,.024,.0125],[.040,.020,.040,.0102],[.066,.038,.036,.0088],[.082,.046,.022,.0074]]:[[.012,.005,.024,.0125],[.036,.014,.044,.0100],[.062,.020,.054,.0086],[.082,.024,.055,.0070]]; d=smin(d,poly(u,v,w,T,.004),.008); return d; }
const handW=(x,y,z,grip)=>{ const H=BONES[BI.handL],ax=abs(x); const a=ax-H.x,b=y-H.y,c=z-H.z; return handL(a*.70-b*.714,-a*.714-b*.70,c,grip); };
// ---------------- scarf loop ----------------
function scarf(x,y,z){ let d=9; for(let k=0;k<2;k++){ const R0=.066+.012*k,cy=1.372+.026*k-.012,cz=-.012; const a=Math.atan2(x,z-cz); const r=Math.hypot(x,(z-cz)*.95); const yy=cy-.022*Math.cos(a)*(k?.6:1.25)+.007*Math.sin(a*2+k*2); const tw=.0045*Math.sin(a*9+k*2+(y-yy)*110)+.0025*Math.sin(a*17+(y-yy)*60); d=smin(d,Math.hypot((r-R0)*.95,(y-yy)*.72)-(.0185-.002*k)-tw,.006); }
  d=smin(d,ellipsoid(x,y,z,.030,1.352,-.092,.024,.022,.019)+.0024*Math.sin(y*160+x*130),.008); return d; } // knot at the back
// ---------------- hair volume under the strands ----------------
export function scalp(x,y,z){ let d=ellipsoid(x,y,z,0,1.578,-.018,.0850,.0960,.1020); d=smin(d,ellipsoid(x,y,z,0,1.505,-.062,.064,.062,.046),.05); const face=ellipsoid(x,y,z,0,1.507,.090,.0655+.012*sstep(1.52,1.58,y),.0915,.0790); d=smax(d,-face,.016); const a=Math.atan2(x,z+.02); d+=.0014*Math.sin(a*34+y*30+vnoise(x*30,y*30,z*30,2)*3); d=smax(d,-(y-1.452),.02); return d; }
const P=(f,min,max,h,o={})=>({f,min,max,h,...o});
export const CH={
  head:P(head,[-.095,1.352,-.125],[.095,1.690,.118],.0021,{part:0}),
  torso:P(torso,[-.18,.86,-.15],[.18,1.40,.14],.0044,{part:1}), sleeves:P((x,y,z)=>arm(x,y,z)[0],[-.40,1.07,-.08],[.40,1.40,.07],.0040,{part:1,arm:1}), fore:P((x,y,z)=>Math.max(arm(x,y,z)[1],-(abs(x)-.300)),[-.49,.96,-.06],[.49,1.17,.06],.0036,{part:0,arm:1}),
  belt:P(belt,[-.16,.98,-.12],[.16,1.09,.14],.0026,{part:3}), buckle:P(buckle,[-.03,1.01,.07],[.03,1.07,.10],.0014,{part:5}),
  legs:P(leg,[-.18,.20,-.11],[.18,1.0,.11],.0060,{part:2}), boots:P(boot,[-.16,.0,-.09],[.16,.30,.17],.0030,{part:3}), soles:P(sole,[-.16,-.02,-.09],[.16,.04,.17],.0030,{part:6}),
  handL:P((x,y,z)=>x>0?handW(x,y,z,false):.1,[.44,.82,-.07],[.60,1.02,.09],.0021,{part:0}), handR:P((x,y,z)=>x<0?handW(x,y,z,true):.1,[-.60,.82,-.07],[-.44,1.02,.09],.0021,{part:0}),
  scarf:P(scarf,[-.125,1.30,-.125],[.125,1.45,.10],.0030,{part:4}), scalp:P(scalp,[-.10,1.43,-.13],[.10,1.69,.10],.0032,{part:7}),
};
const all=(x,y,z)=>{ let d=Math.min(torsoShape(x,y,z)-.004,leg(x,y,z)); const a=arm(x,y,z); d=Math.min(d,a[0],a[1]); if(y>1.3){ d=Math.min(d,scarf(x,y,z)); if(y>1.36) d=Math.min(d,head(x,y,z),scalp(x,y,z)); } if(y<.3) d=Math.min(d,boot(x,y,z)); return d; };
// ---------------- skin weights ----------------
const SEG=[]; const C=n=>BONES[BI[n]]; for(const [b,e,r] of [['hips','spine',.10],['spine','chest',.09],['chest','neck',.10],['neck','head',.045],['head',[0,1.65,0],.09],...['L','R'].flatMap(s=>[['clav'+s,'arm'+s,.05],['arm'+s,'fore'+s,.045],['fore'+s,'hand'+s,.03],['hand'+s,[(s==='L'?1:-1)*.56,.89,0],.03],['thigh'+s,'shin'+s,.07],['shin'+s,'foot'+s,.04],['foot'+s,'toe'+s,.035],['toe'+s,[(s==='L'?1:-1)*.09,.03,.15],.03]])]){ const a=C(b),q=Array.isArray(e)?{x:e[0],y:e[1],z:e[2]}:C(e); SEG.push([BI[b],a.x,a.y,a.z,q.x,q.y,q.z,r]); }
const LIM={head:['neck','head','chest'],scalp:['head'],scarf:['chest','neck'],torso:['hips','spine','chest','neck','clavL','clavR','armL','armR'],belt:['hips','spine'],buckle:['spine','hips'],boots:['shinL','shinR','footL','footR','toeL','toeR'],soles:['footL','footR','toeL','toeR'],legs:['hips','thighL','thighR','shinL','shinR'],handL:['handL'],handR:['handR'],fore:['foreL','foreR','handL','handR'],sleeves:['clavL','clavR','armL','armR','foreL','foreR','chest']};
function weights(name,x,y,z){ const lim=LIM[name].map(n=>BI[n]); const c=[]; for(const s of SEG){ if(!lim.includes(s[0])) continue; if(abs(x)>.02&&s[1]*x<-.001&&s[1]!==0) continue; const d=Math.max(.0005,capsule(x,y,z,s[1],s[2],s[3],s[4],s[5],s[6],0,0)/s[7]); c.push([s[0],1/Math.pow(d,name==='torso'||name==='head'?5:7)]); } c.sort((a,b)=>b[1]-a[1]); c.length=Math.min(4,c.length); while(c.length<4)c.push([0,0]); const t=c.reduce((s,a)=>s+a[1],0); return c.map(a=>[a[0],a[1]/t]); }
export function charJob({name}){ const p=CH[name]; const m=surfaceNets(p.f,p.min,p.max,p.h,{lip:1.7,project:3,relax:1}); const ao=bakeAO(all,m.position,m.normal,0,m.count,{rays:14,dist:.16,start:.006,steps:6}); const n=m.count,P=m.position,paint=new Float32Array(n*4),si=new Uint8Array(n*4),sw=new Float32Array(n*4);
  for(let i=0;i<n;i++){ const x=P[i*3],y=P[i*3+1],z=P[i*3+2],ax=abs(x); let a=0,b=0; if(name==='head'){ a=Math.exp(-(((ax-.040)/.017)**2+((y-1.497)/.013)**2))*sstep(.03,.05,z); a=Math.max(a,.75*Math.exp(-((x/.009)**2+((y-1.4985)/.007)**2))*sstep(.085,.095,z)); 
        const lu=clamp(ax/.0198); const cr=.0024*lu*lu*lu; const upL=1.4755+cr-.0048*lu*lu-.0011*Math.exp(-((ax/.0033)**2)),loL=1.4603+cr+.0078*lu*lu; const inL=Math.min(upL-y,y-loL)/.0016; if(z>.068&&ax<.0202) b=sstep(-.6,1,inL)*.5; const op=lidOpen(ax,y); if(z>.05&&op<.0011) b=.5+.5*sstep(.0011,-.0002,op); }
    if(name.startsWith('hand')){ a=.35*sstep(.02,.09,Math.hypot(ax-.4635,y-.99)); b=0; } if(name==='sleeves'){ b=sstep(.30,.345,ax); } if(name==='fore') a=0;
    paint.set([ao[i],p.part/8,a,b],i*4); weights(name,x,y,z).forEach(([bi,w],k)=>{si[i*4+k]=bi;sw[i*4+k]=w;}); }
  return {msg:{name,position:P,normal:m.normal,index:m.index,count:n,paint,si,sw}}; }
