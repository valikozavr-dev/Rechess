export const P=1
export const N=2
export const B=3
export const R=4
export const Q=5
export const K=6
export const letters=' PNBRQK'
export const files='abcdefgh'
export const sq=i=>files[i&7]+(1+(i>>3))
export const index=s=>/^[a-h][1-8]$/.test(s)?files.indexOf(s[0])+8*(s[1]-1):-1
export const uci=m=>sq(m.a)+sq(m.b)+(m.p?letters[m.p].toLowerCase():'')
export const white=c=>c===1
export const color=s=>s===1?'Белые':'Чёрные'
export const king=(p,s=p.s)=>p.b.indexOf(s*K)
const diag=[[1,1],[1,-1],[-1,1],[-1,-1]], orth=[[1,0],[0,1],[-1,0],[0,-1]], both=orth.concat(diag)
const steps=[[1,2],[2,1],[1,-2],[2,-1],[-1,-2],[-2,-1],[-1,2],[-2,1]]
function path(i,dx,dy,once){
 const a=[]
 for(let x=(i&7)+dx,y=(i>>3)+dy;x>=0&&y>=0&&x<8&&y<8;x+=dx,y+=dy){a.push(x+8*y);if(once)break}
 return a
}
export const rays=Array.from({length:64},(_,i)=>[[],[],steps.map(d=>path(i,...d,true)),diag.map(d=>path(i,...d)),orth.map(d=>path(i,...d)),both.map(d=>path(i,...d)),both.map(d=>path(i,...d,true))])
export function attacked(p,j,s){
 if(j<0)return false
 const b=p.b
 for(const line of rays[j][N])if(b[line[0]]===s*N)return true
 for(let d=0;d<8;d++){
  const line=rays[j][Q][d]
  for(let n=0;n<line.length;n++){
   const v=b[line[n]]*s
   if(!v)continue
   if(v===Q||v===(d<4?R:B)||(!n&&(v===K||v===P&&d>=4&&((line[n]>>3)+s===(j>>3)))))return true
   break
  }
 }
 return false
}
export const threat=(p,s=p.s)=>attacked(p,king(p,s),-s)
export const captured=(p,m)=>p.b[m.e??m.b]
export function moves(p,from=-1,tactical=false){
 const out=[],{b,s,c,ep}=p
 for(let a=from<0?0:from;a<(from<0?64:from+1);a++){
  const t=b[a]*s
  if(t<=0)continue
  if(t===P){
   const push=(j,e)=>{
    if(j<8||j>55){for(let u=Q;u>=N;u--)out.push({a,b:j,p:u});if(king(p)<0)out.push({a,b:j,p:K})}
    else out.push({a,b:j,e})
   }
   const f=a+s*8
   if(b[f]===0&&(!tactical||f<8||f>=56)){
    push(f)
    if((a>>3)===(s>0?1:6)&&!b[f+s*8])push(f+s*8)
   }
   for(let x=-1;x<=1;x+=2){
    if((a&7)+x<0||(a&7)+x>7)continue
    const j=f+x
    if(b[j]*s<0)push(j)
    else if(j===ep&&b[j]===0&&b[a+x]===-s*P)push(j,a+x)
   }
  }else{
   for(const line of rays[a][t])for(const j of line){
    if(b[j]*s>0)break
    if(!tactical||b[j])out.push({a,b:j})
    if(b[j])break
   }
   if(!tactical&&t===K&&a===(s>0?4:60)){
    if(c.includes(s>0?'K':'k')&&b[a+3]===s*R&&!b[a+1]&&!b[a+2])out.push({a,b:a+2,r:a+3})
    if(c.includes(s>0?'Q':'q')&&b[a-4]===s*R&&!b[a-1]&&!b[a-2]&&!b[a-3])out.push({a,b:a-2,r:a-4})
   }
  }
 }
 return out
}
export const findMove=(p,t)=>moves(p,index(t.slice(0,2))).find(m=>uci(m)===t.toLowerCase())
export const corners={0:'Q',7:'K',56:'q',63:'k'}
export function moveBoard(pos,m){
 const {s,ep}=pos,b=pos.b.slice(),v=b[m.a],taken=captured(pos,m)
 let c=pos.c
 if(c){
  if(Math.abs(v)===K)c=c.replace(s>0?/[KQ]/g:/[kq]/g,'')
  if(Math.abs(taken)===K)c=c.replace(s<0?/[KQ]/g:/[kq]/g,'')
  if(corners[m.a])c=c.replace(corners[m.a],'')
  if(corners[m.b])c=c.replace(corners[m.b],'')
 }
 b[m.a]=0;b[m.b]=m.p?s*m.p:v
 if(m.e!=null)b[m.e]=0
 if(m.r!=null){b[m.r]=0;b[(m.a+m.b)/2]=s*R}
 const pawn=v===s*P
 return {b,s:-s,c,ep:pawn&&Math.abs(m.a-m.b)===16?(m.a+m.b)/2:-1,h:pawn||taken?0:pos.h+1,f:pos.f+(s<0?1:0)}
}
