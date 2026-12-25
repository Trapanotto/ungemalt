import {parentPort} from 'node:worker_threads'; const mods={};
parentPort.on('message',async job=>{ mods[job.mod]??=await import(job.mod); const r=await mods[job.mod][job.fn](job); parentPort.postMessage(r.msg); });
