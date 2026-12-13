import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {Script} from 'node:vm'
// The tree consists of named ES exports only. Keep module scope in the offline build.
const read=n=>readFileSync('dist/'+n,'utf8').replaceAll('\r\n','\n')
function combine(entry){
 const added=new Set(),exportsByModule=new Map()
 let js='"use strict";\nconst units=Object.create(null);\n'
 function add(file){
  if(added.has(file))return
  added.add(file)
  const names=[]
  const body=read(file).replace(/^import +\{([^}]+)\} +from +['"]\.\/([^'"]+)['"];?$/gm,(_,imports,dep)=>{
   add(dep)
   for(const name of imports.split(',').map(n=>n.trim()))if(!exportsByModule.get(dep)?.includes(name))throw Error('Missing '+name+' in '+dep)
   return 'const {'+imports+'}=units["'+dep+'"];'
  }).replace(/^export +((?:async )?(?:const|let|function|class)) +([\w$]+)/gm,(_,type,name)=>{
   names.push(name);return type+' '+name
  })
  exportsByModule.set(file,names)
  if(/^export |^import /m.test(body))throw Error('Unsupported module '+file)
  js+='units["'+file+'"]=(()=>{\n'+body+'\nreturn {'+names.join(',')+'}\n})();\n'
 }
 add(entry)
 return js
}
const worker=combine('worker.mjs')
new Script(worker)
const data=read('guide.html').split('<article class="stack">')[1].split('</article>')[0].replace('<a href="./">Rechess</a>','')
const js='const workerSource=URL.createObjectURL(new Blob(['+JSON.stringify(worker)+'],{type:"text/javascript"}));\nconst guide='+JSON.stringify(data)+';\n'+combine('app.mjs')
 .replace("new URL('./worker.mjs',import.meta.url),{type:'module'}","workerSource")
 .replace(/if\('serviceWorker'in navigator[^\n]*/,'')
 .replace('<a href="./guide.html" target="_blank" rel="noopener">','<button data-op="guide" class="accent">')
 .replace('Правила, формулы и источники</a>','Правила, формулы и источники</button>')
 .replace("case 'method':","case 'guide':modal('Документация','<article class=stack>'+guide+'</article>');break\n case 'method':")
new Script(js)
const icon='data:image/svg+xml;base64,'+Buffer.from(read('mark.svg')).toString('base64')
const html=read('index.html').replace('./mark.svg',icon)
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+'\narticle code,article a{overflow-wrap:anywhere}article code{color:var(--violet)}article li{margin-bottom:.6rem}article h1{font-size:1.2rem}</style>')
 .replace('<script type="module" src="./app.mjs"></script>',()=>'<script>\n'+js.replaceAll('</script','<\\/script')+'\n</script>')
if(/(href|src)="\.\//.test(html)||html.includes('import.meta'))throw Error('Found external dependencies')
const dest=resolve(process.argv[2]||'../Rechess.html')
mkdirSync(dirname(dest),{recursive:true})
writeFileSync(dest,html)
console.log('Offline HTML',Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
