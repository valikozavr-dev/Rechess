import {P,N,B,R,Q,K,threat,king,rays} from './moves.mjs'
export const values=[0,100,310,330,505,935,0]
const weight=[0,0,1,1,2,4,0],passBonus=[0,4,8,18,34,70,151,0]
// Signed midgame table and endgame corrections, mirrored vertically by colour.
const table=new Int32Array(13*64),delta=new Int16Array(13*64)
for(let t=-6;t<=6;t++)for(let i=0;i<64;i++){
 const y=t>0?i>>3:7-(i>>3),x=i&7,d=Math.abs(3.5-x)+Math.abs(3.5-y),k=Math.abs(t)
 const mid=[0,5*y+6*(4-d),30-11*d,17-5*d,y===6?18:y,3-1.5*d-(y>1?25:0),y===0&&[1,2,6].includes(x)?30:-y*9][k]
 const late=[0,6*y+2*(4-d),19-7*d,17-4*d,2*y,6-2*d,35-11*d][k]
 const j=(t+6)*64+i
 table[j]=Math.sign(t)*(values[k]+Math.round(mid))
 delta[j]=Math.sign(t)*(Math.round(late)-Math.round(mid))
}
export function squareGain(v,a,b){return Math.sign(v)*(table[64*(v+6)+b]-table[64*(v+6)+a])}
let kernel,buf
try{
 // (module (memory (export "mem") 1) (func (export "eval") (result i32) (local i32 i32) ...))
 const code=[1,2,127,3,64,32,1,32,0,44,0,0,65,6,106,65,6,116,32,0,106,65,2,116,40,2,64,106,33,1,32,0,65,1,106,34,0,65,192,0,73,13,0,11,32,1,11]
 const wasm=new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,127,3,2,1,0,5,3,1,0,1,7,14,2,3,109,101,109,2,0,4,101,118,97,108,0,0,10,code.length+2,1,code.length,...code])
 const exp=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports
 buf=new Int8Array(exp.mem.buffer,0,64);new Int32Array(exp.mem.buffer,64,table.length).set(table)
 kernel=exp.eval
}catch{}
export const hasWasm=!!kernel
export function material(b,js=false){
 if(kernel&&!js){buf.set(b);return kernel()}
 let v=0;for(let i=0;i<64;i++)v+=table[(b[i]+6)*64+i];return v
}
// Always from the perspective of the player about to move.
export function evaluate(p){
 const b=p.b
 let n=material(b),late=0,phase=0,mob=0,home=0
 for(let i=0;i<64;i++){
  const v=b[i];if(!v)continue
  const t=Math.abs(v),s=Math.sign(v)
  if((t===N||t===B)&&(i>>3)===(s>0?0:7))home++
  phase+=weight[t];late+=delta[(v+6)*64+i]
  if(t===P){
   let pass=true,stack=false
   for(let j=i+8*s;j>=0&&j<64;j+=8*s){
    if(b[j]===s)stack=true
    if(b[j]===-s||((j&7)>0&&b[j-1]===-s)||((j&7)<7&&b[j+1]===-s))pass=false
   }
   const y=s>0?i>>3:7-(i>>3)
   if(pass)n+=s*passBonus[y]
   if(stack)n-=s*15
   if(y===6&&king(p,s)<0&&!b[i+s*8])n+=260*s
  }else if(t!==K){
   for(const line of rays[i][t])for(const j of line){if(s*b[j]<=0)mob+=s;if(b[j])break}
  }
 }
 phase=Math.min(24,phase)
 for(const s of [1,-1]){
  if(king(p,s)<0)n-=s*465
  else if(threat(p,s))n-=s*(s===p.s?12:32)
 }
 // Round only after switching perspective so half-centipawn ties mirror exactly.
 return Math.round((n+mob*1.5+late*(24-phase)/24)*p.s+phase*Math.min(23,14+home*3)/24)||0
}
