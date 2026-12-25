import * as THREE from 'three';
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
export const MAXC=10; // corruption spheres
// Uniform objects shared by reference across every material.
export const G={
  uTime:{value:0}, uSunDir:{value:v3(-.60,.60,-.53).normalize()}, uSunCol:{value:v3(3.3,2.65,1.80)},
  uSkyCol:{value:v3(.30,.44,.80)}, uGndCol:{value:v3(.24,.19,.12)}, uCam:{value:v3(0,0,0)},
  uFogCol:{value:v3(.27,.50,.84)}, uFogSun:{value:v3(.95,.70,.40)}, uFogDen:{value:.0027}, uGloom:{value:0},
  tShN:{value:null}, tShF:{value:null}, uShN:{value:new THREE.Matrix4()}, uShF:{value:new THREE.Matrix4()}, uShTex:{value:new THREE.Vector4()},
  tRock:{value:null}, tMoss:{value:null}, tStreak:{value:null}, tPaper:{value:null}, tSky:{value:null},
  uPlayer:{value:v3(0,-999,0)}, uWind:{value:new THREE.Vector4(.8,.0,.6,1)},
  uInk:{value:Array.from({length:MAXC},()=>new THREE.Vector4(0,-9999,0,0))}, // xyz,r
  uPaint:{value:new THREE.Vector4(0,-9999,0,0)}, uPaintK:{value:0},
  uRes:{value:new THREE.Vector2(1,1)}, uNF:{value:new THREE.Vector2(.1,1500)},
  uPt:{value:Array.from({length:6},()=>new THREE.Vector4(0,-9999,0,1))}, uPtC:{value:Array.from({length:6},()=>v3(0,0,0))},
};
