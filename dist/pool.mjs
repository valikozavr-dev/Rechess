import {moves} from './moves.mjs'
let jobs=[],stop
export function abort(){
 jobs.forEach(w=>w.terminate());jobs=[]
 if(stop)stop(null)
 stop=null
}
export function run(p,opts,pulse){
 abort()
 const count=Math.max(1,Math.min(opts.threads||1,navigator.hardwareConcurrency||1,4,moves(p).length))
 return new Promise((resolve,reject)=>{
  stop=resolve
  const samples=Array.from({length:count},()=>[]),finished=[]
  let shown=0
  function merge(last){
   const sets=samples.map((a,i)=>a.length?a:finished[i]?[finished[i]]:[])
   if(sets.some(a=>!a.length))return
   const depth=Math.min(...sets.map(a=>a.at(-1).depth))
   const data=sets.map(a=>a.find(x=>x.depth===depth))
   if(data.some(x=>!x))return
   const out={depth,lines:data.flatMap(x=>x.lines).sort((a,b)=>b.score-a.score).slice(0,opts.pv||Infinity),nodes:data.reduce((s,x,i)=>s+(last?finished[i]:x).nodes,0),ms:Math.max(...(last?finished:data).map(x=>x.ms)),wasm:data[0].wasm}
   if(last){stop=null;abort();resolve(out)}
   else if(depth>shown){
    shown=depth;pulse?.(out)
    for(const a of samples)while(a.length>1&&a[1].depth<=shown)a.shift()
   }
  }
  for(let i=0;i<count;i++){
   const w=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'})
   jobs.push(w)
   w.onerror=e=>{stop=null;abort();reject(Error(e.message||'Браузер не запустил движок'))}
   w.onmessage=({data})=>{
    if(!jobs.includes(w))return
    if(data.x)samples[i].push(data.x)
    if(data.result)finished[i]=data.result
    merge(finished.filter(Boolean).length===count)
   }
   w.postMessage({p,opts:{...opts,part:i,parts:count,hash:opts.hash/count,nodes:opts.nodes?Math.ceil(opts.nodes/count):undefined}})
  }
 })
}
