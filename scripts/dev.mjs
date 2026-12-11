import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { watch, createReadStream } from 'node:fs';
import path from 'node:path';
import { build, root } from './build.mjs';
await build();
let pending = Promise.resolve();
for (const folder of ['apps/portfolio', 'libs/ui']) {
  watch(path.join(root, folder), { recursive: true }, () => {
    pending = pending.then(build).catch(error => console.error(error.message));
  });
}
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.pdf':'application/pdf','.mp4':'video/mp4'};
const dist = path.join(root, 'dist');
const server = http.createServer(async (req,res) => {
  try {
    await pending;
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    // Vista previa local de los espacios de proyecto (#local): datos y fotos reales desde private/interno/<ruta>/
    // (excluido de Git). El build nunca los copia a dist/, así que no llegan a GitHub Pages.
    const local = /^\/([A-Za-z0-9-]+)\/(datos-local\.json|media\/[\w./-]+)$/.exec(pathname);
    if (local) {
      const { proyectos } = JSON.parse(await readFile(path.join(root, 'apps/portfolio/content/interno.json'), 'utf8'));
      if (proyectos.some(p => p.ruta === local[1])) {
        const base = path.join(root, 'private/interno', local[1]);
        const target = path.resolve(base, local[2]);
        const data = target.startsWith(base + path.sep) ? await readFile(target).catch(() => null) : null;
        if (!data) { res.writeHead(404).end('No encontrado'); return; }
        res.writeHead(200, {'Content-Type': types[path.extname(target)] || 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}).end(data);
        return;
      }
    }
    const file = path.resolve(dist, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!file.startsWith(dist + path.sep)) { res.writeHead(404).end('No encontrado'); return; }
    const info = await stat(file);
    if (!info.isFile()) { res.writeHead(404).end('No encontrado'); return; }
    const headers = {'Content-Type':types[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-cache','Accept-Ranges':'bytes'};
    let start=0, end=info.size-1, status=200;
    if(req.headers.range){
      const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if(!match || (!match[1] && !match[2])) {res.writeHead(416,{'Content-Range':`bytes */${info.size}`}).end();return;}
      start=match[1]?Number(match[1]):Math.max(0,info.size-Number(match[2]));
      end=match[1]&&match[2]?Math.min(Number(match[2]),info.size-1):info.size-1;
      if(start>end || start>=info.size){res.writeHead(416,{'Content-Range':`bytes */${info.size}`}).end();return;}
      status=206;headers['Content-Range']=`bytes ${start}-${end}/${info.size}`;
    }
    headers['Content-Length']=Math.max(0,end-start+1);
    res.writeHead(status,headers);
    if(req.method==='HEAD'){res.end();return;}
    const stream=createReadStream(file,{start,end});
    stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
  } catch { res.writeHead(404).end('No encontrado'); }
});
const port = Number(process.env.PORT || 8766);
// Por defecto solo este computador. Para probar en el celular: `npm start -- --red` (o HOST=0.0.0.0 npm start)
// sirve en la red local mientras corre. Ojo: cualquiera en la misma red puede abrirlo (incluidos los datos de #local).
const enRed = process.argv.includes('--red') || process.env.HOST === '0.0.0.0';
const host = enRed ? '0.0.0.0' : '127.0.0.1';
server.listen(port, host, async () => {
  console.log(`Local: http://127.0.0.1:${port}`);
  if (!enRed) return;
  const { networkInterfaces } = await import('node:os');
  const ips = Object.values(networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log('\n⚠️  EXPUESTO EN LA RED LOCAL: cualquier equipo en esta red puede abrir el sitio y los datos privados de #local.');
  console.log('   Úsalo solo para probar y ciérralo (Ctrl+C) al terminar. Sin --red vuelve a ser solo 127.0.0.1.');
  for (const ip of ips) console.log(`   En el celular: http://${ip}:${port}/`);
  console.log('');
});
server.on('error', error => { console.error(error.message); process.exit(1); });
