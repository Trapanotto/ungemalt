// Ida's skeleton in bind (A) pose. Faces +z, metres.
const L=(n,p,x,y,z)=>({n,p,x,y,z});
export const BONES=[L('hips',null,0,.93,0),L('spine','hips',0,1.045,-.004),L('chest','spine',0,1.18,-.008),L('neck','chest',0,1.372,-.020),L('head','neck',0,1.452,-.006)];
for(const [s,q] of [['L',1],['R',-1]]) BONES.push(L('clav'+s,'chest',.028*q,1.335,-.004),L('arm'+s,'clav'+s,.138*q,1.322,-.010),L('fore'+s,'arm'+s,.3075*q,1.149,-.010),L('hand'+s,'fore'+s,.4635*q,.990,-.002),L('thigh'+s,'hips',.080*q,.90,0),L('shin'+s,'thigh'+s,.086*q,.485,.004),L('foot'+s,'shin'+s,.088*q,.088,-.016),L('toe'+s,'foot'+s,.090*q,.030,.085));
export const BI=Object.fromEntries(BONES.map((b,i)=>[b.n,i]));
export const ARMDIR=[.70,-.714,0];
