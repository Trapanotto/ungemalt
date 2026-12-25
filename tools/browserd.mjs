// long-lived test browser; shot.mjs connects to it
import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const b=await puppeteer.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:'new',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']}); fs.writeFileSync(process.argv[2],b.wsEndpoint()); console.log('up'); await new Promise(r=>b.on('disconnected',r));
