import {K,king,sq,files,index} from './moves.mjs'
import {fen,parse,validRights,phase,START} from './core.mjs'
export function createEditor(p=parse()){
 return {p:structuredClone(p),brush:1}
}
export function place(ed,i,v=ed.brush){
 if(i<0)return
 let p=ed.p
 if(Math.abs(v)===K&&p.b.includes(v))p.b[p.b.indexOf(v)]=0
 p.b[i]=v;p.ep=-1;p.c=validRights(p)
}
export function setPhase(ed,v){
 for(const s of [1,-1]){
  const i=king(ed.p,s)
  if(v===(s===1?'w':'b')){if(i>=0)place(ed,i,0)}
  else if(i<0){
   const j=[s===1?4:60,...Array.from({length:64},(_,x)=>s===1?x:63-x)].find(j=>!ed.p.b[j])
   if(j!=null)place(ed,j,K*s)
  }
 }
}
export function epChoices(p){
 return [...files].map(f=>f+(p.s===1?'6':'3')).filter(f=>{
  const j=index(f);return !p.b[j]&&!p.b[j+8*p.s]&&p.b[j-8*p.s]===-p.s
 })
}
export function clean(ed){const p=parse(fen(ed.p));if(phase(p)==='both')throw Error('Поставьте на доску хотя бы одного короля');return p}
