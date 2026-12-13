// Paired opening suite. A game that reaches the cap is left unscored.
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {replay,advance,START} from '../dist/core.mjs'
import {search,botMove,levels} from '../dist/engine.mjs'
const openings=['','e2e4 e7e5','d2d4 d7d5','c2c4 e7e5','g1f3 d7d5','e2e4 c7c5','d2d4 g8f6 c2c4 e7e6','e2e4 e7e6 d2d4 d7d5',
'e2e4 c7c6 d2d4 d7d5','d2d4 d7d5 c2c4 d5c4','e2e4 e7e5 g1f3 b8c6 f1c4 f8c5','g1f3 g8f6 g2g3 g7g6','e2e4 d7d5 e4d5 d8d5','d2d4 g8f6 c2c4 g7g6','b2b3 e7e5 c1b2 b8c6','e2e4 e7e5 f2f4 e5f4',
'e2e4 e7e5 g1f3 g8f6','c2c4 c7c5','d2d4 f7f5','e2e4 d7d6','d2d4 d7d5 g1f3 g8f6 c1f4','g2g3 d7d5 f1g2 e7e5','e2e4 e7e5 b1c3 g8f6','e2e4 g7g6 d2d4 f8g7']
function play(l,j){
 const high=j%2?-1:1,seed=120926+8192*l+j
 let state=seed
 const rng=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const h=replay(START,openings[Math.floor(j/2)%openings.length].split(' ').filter(Boolean))
 let nodes=0,ply=0
 while(!h.at(-1).end&&ply<240){
  const p=h.at(-1).p,config=levels[p.s===high?l+1:l]
  const r=search(p,{...config,time:Infinity,hash:8,keys:h.map(t=>t.key)})
  nodes+=r.nodes
  const move=botMove(r,config,rng)
  if(!move)break
  h.push(advance(h,move.code));ply++
 }
 const e=h.at(-1).end
 return {l,j,w:e?e.w*high:null,why:e?.why||'limit',ply,nodes,seed,game:h.slice(1).map(x=>x.code).join(' ')}
}
if(!isMainThread){
 parentPort.on('message',([l,j])=>parentPort.postMessage(play(l,j)))
}else{
 const pairs=(process.argv[2]||'4321').split('').map(Number),start=Number(process.argv[3]||0),n=Number(process.argv[4]||40)
 const queue=[]
 for(let j=start;j<start+n;j++)for(let l of pairs)queue.push([l,j])
 const results=[]
 const begin=Date.now()
 function next(w){
  if(!queue.length){w.terminate();return}
  w.postMessage(queue.shift())
 }
 await Promise.all(Array.from({length:Math.min(7,availableParallelism())},()=>new Promise((resolve,reject)=>{
  const w=new Worker(new URL(import.meta.url))
  w.on('error',reject)
  w.on('exit',resolve)
  w.on('message',r=>{
   results.push(r)
   console.log(JSON.stringify(r));next(w)
  })
  next(w)
 })))
 for(const l of pairs){
  const rows=results.filter(r=>r.l===l)
  const [wins,draws,losses,unknown]=[1,0,-1,null].map(v=>rows.filter(r=>r.w===v).length)
  const delta=400*Math.log10((wins+draws/2)/(losses+draws/2))
  console.error({l,wins,draws,losses,unknown,delta,sec:(Date.now()-begin)/1000})
 }
}
