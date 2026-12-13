import {P,Q,K,king,moves,moveBoard,threat} from './moves.mjs'

// Advance our own pieces only. No speculative move ever modifies real history,
// clocks, castling rights or the real en-passant target.
export function candidates(q,a,planning=false){
 const out=moves(q,a)
 if(!planning||q.b[a]!==q.s*P)return out
 const s=q.s,y=a>>3
 for(const dx of [-1,1]){
  if((a&7)+dx<0||(a&7)+dx>7)continue
  const b=a+8*s+dx
  if(q.b[b]!==0||out.some(m=>m.b===b))continue
  // The opponent may just have advanced two squares beside this pawn.
  if(y===(s>0?4:3)&&!q.b[a+dx]&&q.b[b+8*s]===-s*P){
   out.push({a,b,epPlan:true});continue
  }
  // Conditional diagonal capture, including a capture on the last rank.
  if(moves({...q,s:-s,ep:-1}).some(m=>m.b===b))out.push(b<8||b>=56?{a,b,p:Q}:{a,b})
 }
 return out
}
export function project(p,s,queue){
 let q={...p,s,ep:-1}
 for(const item of queue){
  if(q.b[item.a]!==item.piece)continue
  const m=candidates(q,item.a,true).find(x=>x.b===item.b&&(!x.p||x.p===Q))
  if(m)q={...moveBoard(q,m),s,ep:-1}
 }
 return q
}
export function enqueue(p,s,queue,action){
 const q=project(p,s,queue),m=candidates(q,action.a,true).find(m=>m.b===action.b)
 if(!m)return false
 queue.push({a:m.a,b:m.b,piece:q.b[m.a],rook:m.r,promote:!!m.p})
 return true
}
export function resolvePre(p,item){
 if(!item||p.b[item.a]!==item.piece)return []
 return moves(p,item.a).filter(m=>{
  if(m.b!==item.b||m.r!==item.rook||!!m.p!==item.promote)return false
  if(king(p)>=0||m.p===K)return true
  const next=moveBoard(p,m)
  return king(next)<0||threat(next)
 })
}
