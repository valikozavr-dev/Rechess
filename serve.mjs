import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const base=path.resolve('dist')
http.createServer((req,res)=>{
 let pathname=new URL(req.url,'http://localhost').pathname
 if(pathname==='/')pathname='/index.html'
 const f=path.resolve(base,'.'+pathname)
 if(!f.startsWith(base+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.css':'text/css; charset=utf-8'})[path.extname(f)]||'text/plain','Cache-Control':'no-cache'})
 fs.createReadStream(f).pipe(res)
}).listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173/'))
