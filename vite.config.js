import {defineConfig} from 'vite'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
// world data is stored gzipped in the finished build (47 MB -> 24 MB); src/engine/load.js unpacks it in the browser
const pack={name:'pack-assets',apply:'build',closeBundle(){ const d=path.resolve('dist/assets'); for(const f of fs.readdirSync(d)) if(f.endsWith('.bin')){ fs.writeFileSync(path.join(d,f+'z'),zlib.gzipSync(fs.readFileSync(path.join(d,f)),{level:9})); fs.unlinkSync(path.join(d,f)); } fs.writeFileSync(path.resolve('dist/.nojekyll'),''); }};
export default defineConfig({base:'./',plugins:[pack],server:{port:5184,strictPort:true},build:{target:'esnext',chunkSizeWarningLimit:3000}});
