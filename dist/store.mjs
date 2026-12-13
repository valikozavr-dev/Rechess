import {START,replay,fen,parse,adjudicate,reasons,result,clockAt} from './core.mjs'
import {ratings,nearestLevel,eloOf} from './strength.mjs'
export const defaults={sound:true,volume:45,theme:'dark',board:'iris',set:'classic',coords:true,hints:true,motion:true,auto:false,premove:true,autoQueen:true,preDelay:0,preHighlight:true,depth:8,time:15000,hash:8,threads:1,pv:3}
export function prefs(){
 try{return {...defaults,...JSON.parse(localStorage.getItem('rechess.prefs')||'{}')}}catch{return {...defaults}}
}
export function remember(p){try{localStorage.setItem('rechess.prefs',JSON.stringify(p));return true}catch{return false}}
export const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
export function fresh(cfg){
 const {initial=START,mode='bot',me=1,level=3,base=600,inc=0}=cfg
 const h=replay(initial)
 const customBot=!!cfg.customBot,elo=customBot?eloOf(cfg):ratings[level]
 const bot=mode==='bot'?{customBot,elo}:{}
 return {id:uid(),date:Date.now(),mode,me,level:bot.customBot?nearestLevel(elo):level,...bot,initial:fen(h[0].p),clock:{base,inc,left:[base*1000,base*1000],start:0},steps:[],times:[],end:h[0].end,review:null}
}
let db
function open(){
 return db??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('rechess-local',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('games',{keyPath:'id'})
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>resolve(req.result)
 })
}
async function tx(action,mode='readwrite'){
 const db=await open()
 return new Promise((resolve,reject)=>{
  const tr=db.transaction('games',mode),s=tr.objectStore('games'),op=action(s)
  tr.oncomplete=()=>resolve(op?.result)
  tr.onabort=tr.onerror=()=>reject(tr.error)
 })
}
export const save=g=>{const snap=structuredClone(g);return tx(s=>s.put(snap))}
export const remove=id=>tx(s=>s.delete(id))
export const all=async()=> (await tx(s=>s.getAll(),'readonly')).sort((a,b)=>b.date-a.date)
export const restore=games=>tx(s=>{for(let g of games)s.put(g)})
export function encode(g){
 const h=replay(g.initial,g.steps),v=result(g.end?.w),c=g.clock
 const tags={Event:'Rechess',Variant:'Rechess',Date:new Date(g.date).toISOString().slice(0,10).replaceAll('-','.'),SetUp:1,FEN:g.initial,TimeControl:c.base?c.base+'+'+c.inc:'-',Mode:g.mode,Player:g.me,Level:g.level,Termination:g.end?.why||'open',Result:v}
 if(g.mode==='bot'&&g.elo!=null){
  tags.BotElo=g.elo;tags[g.me===1?'BlackElo':'WhiteElo']=g.elo
 }
 const meta={...g,steps:undefined,clock:{...c,left:clockAt(c,h.at(-1).p.s),start:0}}
 const data=btoa(encodeURIComponent(JSON.stringify(meta)))
 return Object.entries(tags).map(([k,v])=>'['+k+' "'+v+'"]').join('\n')+'\n\n'+h.slice(1).map((t,i)=>(h[i].p.s>0?h[i].p.f+'. ':i?'':h[i].p.f+'... ')+t.name+' {[%uci '+t.code+']'+t.tags.map(x=>' [%event '+x+']').join('')+'}').join(' ')+' '+v+'\n{[%rechess '+data+']}\n'
}
const validTime=v=>Number.isFinite(v)&&v>=0&&v<=1e12
function validate(g){
 const bad=()=>{throw Error('Некорректная запись партии Rechess')}
 if(!g||!['bot','local'].includes(g.mode)||![1,-1].includes(g.me)||![1,2,3,4,5].includes(g.level)||!Array.isArray(g.steps)||!g.steps.every(u=>typeof u==='string'&&/^[a-h][1-8][a-h][1-8][qkrbn]?$/.test(u)))bad()
 if(g.elo!=null&&(!Number.isInteger(g.elo)||g.elo<400||g.elo>2800))bad()
 if(g.customBot!=null&&(typeof g.customBot!=='boolean'||g.customBot&&(g.mode!=='bot'||g.elo==null)))bad()
 if(g.paired!=null&&(typeof g.paired!=='boolean'||g.paired&&g.mode!=='local'))bad()
 const h=replay(g.initial,g.steps),last=h.at(-1)
 if(g.end&&(!Object.hasOwn(reasons,g.end.why)||![0,1,-1].includes(g.end.w)))bad()
 if(last.end&&(last.end.why!==g.end?.why||last.end.w!==g.end?.w))bad()
 if(!last.end&&g.end&&!(g.end.why==='agreement'&&g.end.w===0||['resign','timeout'].includes(g.end.why)&&g.end.w!==0))bad()
 const c=g.clock
 if(!validTime(c?.base)||!validTime(c.inc)||!Array.isArray(c.left)||c.left.length!==2||!c.left.every(validTime))bad()
 if(!Number.isFinite(g.date)||Math.abs(g.date)>8e15)bad()
 if(!Array.isArray(g.times)||g.times.some(a=>!Array.isArray(a)||a.length!==2||!a.every(validTime)))bad()
 if(g.review){
  if(!Array.isArray(g.review)||g.review.length!==g.steps.length)bad()
  for(let i=0;i<g.review.length;i++){
   const a=g.review[i]
   if(!a||![a.before,a.after,a.acc,a.depth].every(Number.isFinite)||a.acc<0||a.acc>100||!['Brilliant','Great','Best','Excellent','Good','Inaccuracy','Mistake','Blunder','Missed Win'].includes(a.grade)||typeof a.note!=='string'||!Array.isArray(a.lines)||!a.lines.length||!a.lines.every(x=>typeof x.text==='string'&&Number.isFinite(x.score)&&typeof x.code==='string'&&/^[a-h][1-8][a-h][1-8][qkrbn]?$/.test(x.code))||!Array.isArray(a.tags)||!a.tags.every(t=>typeof t==='string'))bad()
  }
 }
 return {...g,initial:fen(h[0].p),id:/^[a-z0-9-]{4,60}$/.test(String(g.id))?String(g.id):uid(),clock:{...c,start:0}}
}
export function decode(text){
 text=text.trim()
 if(text.startsWith('{')||text.startsWith('[')&&!text.startsWith('[Event')&&!text.startsWith('[Variant')){
  const a=JSON.parse(text);return (Array.isArray(a)?a:a.games||[a]).map(validate)
 }
 const raw=text.match(/\[%rechess ([\w+/=]+)\]/)
 if(!raw)throw Error('Нужна запись R-PGN или резервная копия Rechess')
 const g=JSON.parse(decodeURIComponent(atob(raw[1])))
 g.steps=Array.from(text.matchAll(/\[%uci ([a-h1-8kqrbn]+)\]/g),m=>m[1])
 return [validate(g)]
}
export function download(name,data){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}))
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
