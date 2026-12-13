import {moves,moveBoard,king,threat,captured,uci,rays,P,N,B,R,Q,K} from './moves.mjs'
import {adjudicate,key,san} from './core.mjs'
import {evaluate,values,hasWasm,squareGain} from './evaluate.mjs'
import {presets} from './strength.mjs'
export const WIN=30000
export const levels=presets
const INF=40000,val=t=>t===K?20000:values[t]
const token=m=>m.a*64+m.b+4096*(m.p||0)
const relative=(q,m)=>(m.a^(q.s<0?56:0))*64+(m.b^(q.s<0?56:0))
function hash(k){
 let h=0
 for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619)
 return h>>>0
}
// Static exchange estimate is for ordering only. A king capture has to go
// through adjudicate and the afterlife search, even when SEE dislikes it.
function least(b,j,s){
 let a=-1,t=7
 for(const ray of rays[j][N])if(b[ray[0]]===s*N){a=ray[0];t=N;break}
 for(let d=0;d<8;d++){
  const ray=rays[j][Q][d]
  for(let i=0;i<ray.length;i++){
   const x=ray[i],v=b[x]*s
   if(!v)continue
   if(v>0&&v<t&&(v===Q||v===(d<4?R:B)||!i&&(v===K||v===P&&d>=4&&(x>>3)+s===(j>>3)))){
    if(v===P)return x
    a=x;t=v
   }
   break
  }
 }
 return a
}
export function see(p,m){
 const b=p.b.slice(),j=m.b,g=[val(Math.abs(captured(p,m)))+(m.p?val(m.p)-100:0)]
 b[m.a]=0;if(m.e!=null)b[m.e]=0
 let victim=m.p||Math.abs(p.b[m.a]),s=-p.s
 while(victim!==K){
  const a=least(b,j,s);if(a<0)break
  const t=Math.abs(b[a]),prom=t===P&&(j<8||j>55)
  g.push(val(victim)+(prom?values[Q]-100:0)-g.at(-1))
  victim=prom?Q:t;b[a]=0;s=-s
 }
 for(let i=g.length-1;i;i--)g[i-1]=Math.min(g[i-1],-g[i])
 return g[0]
}
const leaf=(score,terminal)=>({score,pv:[],terminal})
const endScore=(e,s,n)=>e.w?e.w*s*(WIN-n):0
export function search(p,opts={},report=null){
 const start=performance.now(),deadline=start+(opts.time??500),depth=opts.depth||3
 const prior=opts.keys?.length?opts.keys:[key(p)],counts=new Map()
 let memory=0
 for(const k of prior.slice(-p.h-1)){counts.set(k,(counts.get(k)||0)+1);memory=(memory+hash(k))>>>0}
 const limit=Math.max(32,Math.floor((opts.hash||2)*1048576/600)),cache=new Map()
 const killers=[],history=new Int32Array(4096),cut=Symbol(),maxNodes=opts.nodes||Infinity
 const baseCounts=new Map(counts),firstLimit=Math.max(2048,Math.min(12000,maxNodes))
 let nodes=0,iteration=1,results=[],reached=0,compact=false
 const root=moves(p).sort((a,b)=>relative(p,a)-relative(p,b)).filter((_,i)=>i%(opts.parts||1)===(opts.part||0))
 const end=adjudicate(p,null,counts.get(key(p)),opts.parts>1?undefined:root)
 if(end||!root.length)return {lines:[],nodes:0,depth:0,ms:0,score:end?endScore(end,p.s,0):null,wasm:hasWasm}
 const want=Math.min(root.length,opts.pv||root.length)
 function order(q,list,n,hint){
  const pair=killers[n]||[]
  for(const m of list){
   const take=Math.abs(captured(q,m)),v=q.b[m.a],id=token(m),idx=relative(q,m)
   let rank
   if(id===hint)rank=2e6
   else if(take===K||m.p===K)rank=1e6
   else if(m.p)rank=5e5+val(m.p)+val(take)
   else if(take){
    const gain=val(take)-val(Math.abs(v))
    rank=(gain>=0||see(q,m)>=0?2e5:-2e5)+16*val(take)-val(Math.abs(v))
   }else rank=(id===pair[0]?8e4:id===pair[1]?7e4:0)+history[idx]+squareGain(v,m.a,m.b)+(m.r!=null?50:0)
   m.o=rank*8192-idx
  }
  return list.sort((a,b)=>b.o-a.o)
 }
 function child(q,m,d,alpha,beta,n,extra,mem,synthetic,prepared){
  const r=prepared||moveBoard(q,m)
  nodes++
  const timed=!(nodes&127)&&performance.now()>=deadline
  if(iteration>1?nodes>maxNodes||timed:!compact&&(nodes>firstLimit||timed))throw cut
  const k=key(r),count=(counts.get(k)||0)+1
  const e=adjudicate(r,q,synthetic?1:count)
  if(e)return {score:-endScore(e,r.s,n)||0,pv:[m],terminal:e.why}
  if(!synthetic)counts.set(k,count)
  const v=visit(r,d,-beta,-alpha,n,extra,k,mem,synthetic,true)
  if(!synthetic){if(count===1)counts.delete(k);else counts.set(k,count-1)}
  return {score:-v.score||0,pv:[m,...v.pv],terminal:v.terminal}
 }
 function visit(q,d,alpha,beta,n,extra,k,mem,synthetic,canNull){
  const absent=king(q)<0,otherGone=king(q,-q.s)<0,danger=!absent&&threat(q)
  const normal=!absent&&!otherGone&&!danger&&!threat(q,-q.s)
  const quiet=d<=0,low=alpha,pv=beta-alpha>1
  let best=leaf(-INF),next=mem,entry
  if(quiet){
   if(iteration===1&&compact&&extra>=2&&!absent)return leaf(evaluate(q))
   // Never pass in lieu of a required reply. In particular, the last capture
   // of a king still grants an answer at the tactical search boundary.
   if(!absent&&!danger){
    best=leaf(evaluate(q))
    if(best.score>=beta||extra>=10)return best
    alpha=Math.max(alpha,best.score)
   }else if(!absent&&extra>=(otherGone?2:5))return leaf(evaluate(q))
  }else if(!synthetic){
   next=((q.h?mem:0)+hash(k))>>>0
   entry=cache.get(k)
   if(entry&&entry.d===d&&entry.n===n&&entry.h===q.h&&entry.mem===next){
    if(!entry.bound||entry.bound>0&&entry.v.score>=beta||entry.bound<0&&entry.v.score<=alpha)return entry.v
   }
   // No pass in a royal race, pawn ending, repeat, or near a draw. Never
   // accept a null PV. Verify the bound with actual moves and null disabled.
   if(canNull&&!pv&&normal&&d>=4&&Math.abs(beta)<26000&&q.h<80&&counts.get(k)===1&&q.ep<0&&
      q.b.filter(v=>v*q.s>=N&&v*q.s<=Q).length>=2&&evaluate(q)>=beta){
    const pass={...q,s:-q.s,ep:-1}
    const probe=visit(pass,d-3,-beta,1-beta,n+1,extra,'',0,true,false)
    if(-probe.score>=beta){
     const check=visit(q,d-1,beta-1,beta,n,extra,k,mem,false,false)
     if(check.score>=beta&&Math.abs(check.score)<29000)return check
    }
   }
  }
  const list=moves(q,-1,quiet&&!absent&&!danger)
  if(!list.length)return best.score===-INF?leaf(evaluate(q)):best
  order(q,list,n,entry?.hint)
  let i=0,ignored=false,failed=false
  for(const m of list){
   const isQuiet=!m.p&&m.r==null&&!captured(q,m)
   const r=moveBoard(q,m)
   if(quiet&&normal&&!m.p&&m.o<0&&Math.abs(captured(q,m))!==K&&!threat(r)&&!threat(r,-r.s)){
    // Only losing non-royal swaps in a quiet node, without a new king threat.
    if(see(q,m)<-80)continue
   }
   if(absent&&m.p!==K&&Math.abs(captured(q,m))!==K&&!threat(r)){
    // All failed afterlife replies lose in exactly one ply. Keep one witness.
    if(failed)continue
    failed=true
   }
   if(quiet&&danger&&threat(r,-r.s)&&!m.p&&Math.abs(captured(q,m))!==K){
    // At the horizon prefer a defence, counter-capture, counter-threat or
    // potential rebirth. Retain a representative quiet king sacrifice.
    if(isQuiet&&extra>=2&&ignored)continue
    if(isQuiet&&!(Math.abs(q.b[m.a])===P&&(m.b<16||m.b>=48))&&!threat(r)){
     if(ignored)continue
     ignored=true
    }
   }
   const reduce=d>=4&&i>=4&&normal&&isQuiet&&!threat(r)&&!threat(r,-r.s)&&
    !(Math.abs(q.b[m.a])===P&&(m.b<16||m.b>=48))&&!killers[n]?.includes(token(m))
   const go=(depth,high)=>child(q,m,depth,alpha,high,n+1,extra+Number(quiet),next,synthetic,r)
   let v
   if(!i||quiet)v=go(d-1,beta)
   else{
    if(reduce)v=go(d-2-Number(i>=10&&d>=5&&!pv),alpha+1)
    if(!v||v.score>alpha)v=go(d-1,alpha+1)
    if(v.score>alpha&&v.score<beta&&pv)v=go(d-1,beta)
   }
   i++
   if(v.score>best.score)best=v
   if(best.score>alpha)alpha=best.score
   if(alpha>=beta){
    if(!quiet&&isQuiet&&!synthetic){
     const id=token(m),idx=relative(q,m)
     if(killers[n]?.[0]!==id)killers[n]=[id,killers[n]?.[0]]
     history[idx]+=Math.round(d*d*(1-history[idx]/32000))
    }
    break
   }
  }
  if(!quiet&&!synthetic&&(!entry||entry.d<=d)){
   if(cache.size>=limit&&!entry){
    // Evict a batch to keep long analyses bounded without discarding every PV.
    let left=Math.ceil(limit/8)
    for(const id of cache.keys()){cache.delete(id);if(!--left)break}
   }
   cache.set(k,{d,n,h:q.h,mem:next,bound:best.score<=low?-1:best.score>=beta?1:0,v:best,hint:token(best.pv[0])})
  }
  return best
 }
 function pack(){return {lines:results,depth:reached,nodes,ms:Math.round((performance.now()-start)*10)/10,wasm:hasWasm}}
 let ordered=order(p,root.slice(),0)
 for(;iteration<=depth;iteration++){
  try{
   const done=[],rest=[]
   for(const m of ordered){
    const code=uci(m),last=results.find(l=>l.code===code)
    let margin=last&&iteration>=3?22:INF,center=margin===INF?0:last.score
    const floor=done.length<want?-INF:done.at(-1).score
    let a=Math.max(floor,center-margin),b=Math.min(INF,Math.max(a+1,center+margin)),v
    if(!last&&floor>-INF)b=floor+1
    for(;;){
     v=child(p,m,iteration-1,a,b,1,0,memory,false)
     if(v.score<=a&&a>floor){margin*=2;a=Math.max(floor,v.score-margin)}
     else if(v.score>=b&&b<INF){margin*=2;b=Math.min(INF,v.score+margin)}
     else break
    }
    if(v.score<=floor){rest.push(m);continue}
    done.push({...v,code});done.sort((a,b)=>b.score-a.score)
    if(done.length>want)rest.push(done.pop().pv[0])
   }
   results=done;reached=iteration;ordered=[...results.map(v=>v.pv[0]),...rest]
   if(report)report(pack())
   if(performance.now()>=deadline||nodes>=maxNodes||Math.abs(results[0].score)>=WIN-iteration&&iteration>=2&&!opts.full)break
  }catch(e){
   if(e!==cut)throw e
   if(iteration!==1||compact)break
   // Never publish a partial root. On a tactical explosion, restart every
   // candidate with the same shorter quiescence, still including recaptures.
   compact=true;counts.clear()
   for(const [k,v] of baseCounts)counts.set(k,v)
   iteration--
  }
 }
 return pack()
}
export function botMove(r,level,random=Math.random){
 const a=r.lines,config=typeof level==='number'?levels[level]:level
 if(!a.length)return null
 if(a.length===1||a[0].score>29000||random()>=config.rate)return a[0]
 // Keep the engine's real grades intact. Noise affects the bot's choice only.
 const w=a.map(v=>{
  const jitter=(random()+random()-1)*config.jitter
  return Math.exp(Math.max(-100,(v.score-a[0].score+jitter)/config.noise))
 })
 let x=random()*w.reduce((sum,v)=>sum+v,0)
 return a.find((_,i)=>(x-=w[i])<=0)||a[0]
}
export function lineText(p,line){
 let q=p,text=[]
 for(let m of line.pv){text.push(san(q,m));q=moveBoard(q,m)}
 return {code:line.code,text:text.join(' '),score:line.score*p.s}
}
