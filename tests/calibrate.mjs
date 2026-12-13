// Reproducible mini-corpus. Training-only self-play, never added to player records.
import {search,botMove} from '../dist/engine.mjs'
import {replay,advance,START,phase} from '../dist/core.mjs'
let seed=233,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const rows=[],outcomes=[0,0,0],starts=[START,START,START,START,'6k1/P4ppp/8/8/8/8/1PP5/3K3r w','7k/8/8/1p2r3/3P4/8/8/Q5K1 b','k7/2P5/8/8/5Q2/8/p7/7K b','8/P4pp1/8/8/8/3k4/6P1/R7 w','4k3/1p6/8/8/2q5/P6R/8/4K3 b','1k6/PP6/6r1/8/4B3/8/7p/4K3 w']
let abandoned=0
for(let game=0;game<200;game++){
 const h=replay(starts[game%starts.length]),samples=[],strong=rand()<.5?1:-1
 for(let i=0;i<240&&!h.at(-1).end;i++){
  const p=h.at(-1).p,r=search(p,{depth:1,keys:h.map(t=>t.key),time:20000})
  const v=botMove(r,p.s===strong?3:(game%3===0?2:1),rand);if(!v)break
  if(Math.abs(r.lines[0].score)<29000)samples.push({x:r.lines[0].score/100,al:+(phase(p)!=='-'),s:p.s,loss:[r.lines[0].score,v.score]})
  h.push(advance(h,v.code))
 }
 if(!h.at(-1).end){abandoned++;continue}
 const w=h.at(-1).end.w;outcomes[w+1]++
 for(const a of samples)rows.push({...a,w:w*a.s})
}
const logit=x=>1/(1+Math.exp(-x))
function learn(data,features,target){
 const w=features(data[0]).map(()=>0),set=data.map(a=>[features(a),target(a)])
 for(let round=0;round<1200;round++){
  const grad=w.map(z=>-.05*z)
  for(const [v,y] of set){
   let z=0;for(let j=0;j<w.length;j++)z+=w[j]*v[j]
   const err=y-logit(z);for(let j=0;j<w.length;j++)grad[j]+=v[j]*err
  }
  for(let j=0;j<w.length;j++)w[j]+=grad[j]*.045/set.length
 }
 return w
}
const clip=x=>Math.max(-12,Math.min(12,x))
const [slope]=learn(rows.filter(a=>a.w),a=>[clip(a.x)],a=>+(a.w>0))
const [d0,d1,d2]=learn(rows,a=>[1,Math.abs(clip(a.x)),a.al*4],a=>+(a.w===0))
const ep=(x,a)=>{if(Math.abs(x)>29000)return +(x>0);const v=clip(x/100),d=logit(d0+d1*Math.abs(v)+4*d2*a);return .5*d+(1-d)*logit(slope*v)}
const loss=rows.map(a=>ep(a.loss[0],a.al)-ep(a.loss[1],a.al)).filter(v=>v>0).sort((a,b)=>a-b)
console.log({outcomes,abandoned,n:rows.length,al:rows.filter(a=>a.al).length,slope,d0,d1,d2:4*d2,loss:[.25,.5,.75,.9,.95,.99].map(f=>loss[Math.floor(loss.length*f)])})
