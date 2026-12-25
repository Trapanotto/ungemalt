// Level layout: single source of truth for baker, gameplay and rendering. Metres, y up, player travels towards -z.
export const PATH=[ // x,y,z, half-width, wall thickness, wall height
  [ 1,0, 13,11,13,13],[ 0,0, -2,17,12,14],[ 1,.3,-20,10,12,16],[ 6,1.4,-33,5.2,13,19],[12,2.8,-46,5.4,13,21],[ 8,4,-62,12.5,11,17],[-3,5.2,-79,6,9,13],[ 1,6.6,-95,8.5,1.5,1]];
export const VIEW=[[-8,-.2,-5,9,14,14],[ 14,-.3,-3,10,12,9],[33,-1.2,1,11,1,0]];
export const STREAM=[[-11,-6,8.2],[-3,-7,2.6],[6,-6.5,2],[14,-3.5,2.2],[22,-2,2.0],[31,0,2.3],[42,2,2.4]]; // x,z,halfwidth
export const POND_Y=-.55;
export const ISLES=[ // x,y,z,r,depth,seed, top amplitude
  {n:'c1',c:[19,8.2,-119],r:9.5,d:17,s:3,a:.7},
  {n:'c2',c:[-1,11.2,-136],r:11,d:22,s:7,a:.6},
  {n:'c3',c:[-25,18.5,-152],r:8.5,d:15,s:11,a:.6},
  {n:'c4',c:[-13,20.5,-168],r:5.5,d:10,s:15,a:.3},
];
export const LAKE={c:[0,20,-216],r:43,d:46,lakeR:20,waterY:18.9,seed:21};
export const PAGE={c:[0,27,-303],r:27,d:26,seed:31};
export const FALLS=[ // from top lip to landing; width
  {n:'a',top:[-23.5,13.2,-12],end:[-15.5,-.55,-9],w:4.6},
  {n:'exit',top:[37.2,-1.52,1.3],end:[43,-46,3],w:4.2},
  {n:'lake',top:[-21,33.6,-243.5],end:[-13.8,18.9,-231.5],w:6.5},
  {n:'lakeout',top:[36,18.75,-203],end:[47,-40,-199],w:4},
];
