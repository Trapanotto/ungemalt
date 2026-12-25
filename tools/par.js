// Persistent worker pool: many small jobs, load balanced.
import {Worker} from 'node:worker_threads'; import os from 'node:os';
export const POOL=Math.max(2,os.cpus().length-4); let ws=null;
export async function runAll(jobs){ ws??=Array.from({length:POOL},()=>new Worker(new URL('./bake-worker.js',import.meta.url))); const out=new Array(jobs.length); let i=0;
  await Promise.all(ws.map(async w=>{ while(i<jobs.length){ const k=i++; out[k]=await new Promise((res,rej)=>{ w.removeAllListeners(); w.once('message',res); w.once('error',rej); w.postMessage(jobs[k]); }); } })); return out; }
export const closePool=()=>{ws?.forEach(w=>w.terminate());ws=null;};
