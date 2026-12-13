import {P,R,K,files,letters,sq,index,king,moves,threat,moveBoard,uci,captured,findMove,corners} from './moves.mjs'
export const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
export const reasons={mutual:'Взяты оба короля',repeat:'Троекратное повторение',fifty:'Правило 50 ходов',timeout:'Время истекло',resign:'Сдача партии',agreement:'Ничья по соглашению',failed:'Посмертный ход без угрозы',empty:'Нет посмертных ходов'}
export const result=w=>w===0?'1/2-1/2':w===1?'1-0':w===-1?'0-1':'*'
export const phase=p=>king(p,1)<0?king(p,-1)<0?'both':'w':king(p,-1)<0?'b':'-'
export function validRights(p){
 return [...'KQkq'].filter((l,n)=>p.c.includes(l)&&p.b[n<2?4:60]===(n<2?K:-K)&&p.b[[7,0,63,56][n]]===(n<2?R:-R)).join('')
}
export function fen(p,ext=true){
 const rows=[]
 for(let r=7;r>=0;r--)rows.push(p.b.slice(r*8,r*8+8).map(x=>x>0?letters[x]:x<0?letters[-x].toLowerCase():'1').join('').replace(/1+/g,m=>m.length))
 return [rows.join('/'),p.s===1?'w':'b',p.c||'-',p.ep<0?'-':sq(p.ep),p.h,p.f].join(' ')+(ext?' al='+phase(p):'')
}
export function parse(str=START,loose=false){
 const [board,turn='w',cr='-',ep='-',half='0',full='1',extra,...rest]=str.trim().split(/\s+/)
 const rows=board.split('/').reverse()
 const fail=t=>{throw Error(t||'Проверьте запись FEN')}
 if(rows.length!==8||!/^[wb]$/.test(turn)||!/^(-|K?Q?k?q?)$/.test(cr)||!/^\d{1,6}$/.test(half)||!/^\d{1,6}$/.test(full)||+full<1||rest.length)fail()
 const p={b:[],s:turn==='w'?1:-1,c:cr==='-'?'':cr,ep:index(ep),h:+half,f:+full}
 for(const row of rows){
  const start=p.b.length
  if(!/^[1-8pnbrqkPNBRQK]+$/.test(row))fail()
  for(const c of row)if(+c)p.b.push(...Array(+c).fill(0));else p.b.push(letters.indexOf(c.toUpperCase())*(c===c.toLowerCase()?-1:1))
  if(p.b.length-start!==8)fail()
 }
 if(extra&&extra!=='al='+phase(p))fail('Фаза не соответствует королям на доске')
 for(const s of [-1,1])if(p.b.filter(v=>v===K*s).length>1)fail('У стороны может быть только один король')
 if(!loose&&p.b.some((v,j)=>Math.abs(v)===P&&(j<8||j>55)))fail('На крайней горизонтали пешка должна превратиться')
 if(ep!=='-'&&(p.ep<0||(p.ep>>3)!==(p.s>0?5:2)||p.b[p.ep]||p.b[p.ep-8*p.s]!==-p.s||p.b[p.ep+8*p.s]))fail('Проверьте поле взятия на проходе')
 p.c=validRights(p)
 return p
}
export function effectiveEP(p){
 if(p.ep<0)return -1
 const i=p.ep-8*p.s
 return ((i&7)>0&&p.b[i-1]===p.s||(i&7)<7&&p.b[i+1]===p.s)?p.ep:-1
}
export const key=p=>String.fromCharCode(...p.b,p.s,effectiveEP(p))+p.c
export function adjudicate(p,previous=null,count=1,available){
 const royal=king(p)>=0,other=king(p,-p.s)>=0
 if(!royal&&!other)return {w:0,why:'mutual'}
 if(!other&&previous&&king(previous)<0&&!threat(p))return {w:p.s,why:'failed'}
 if(!royal&&!(available??moves(p)).length)return {w:-p.s,why:'empty'}
 if(count>=3)return {w:0,why:'repeat'}
 if(p.h>=100)return {w:0,why:'fifty'}
 return null
}
export function san(p,m,next=moveBoard(p,m)){
 if(m.r!=null)return (m.b>m.a?'O-O':'O-O-O')+(threat(next)?'+':'')
 const t=Math.abs(p.b[m.a]),take=captured(p,m)
 let name=t===P?take?files[m.a&7]:'':letters[t]
 if(t!==P&&t!==K){
  const same=moves(p).filter(u=>u.b===m.b&&u.a!==m.a&&p.b[u.a]===p.b[m.a])
  if(same.length)name+=!same.some(u=>(u.a&7)===(m.a&7))?sq(m.a)[0]:!same.some(u=>(u.a>>3)===(m.a>>3))?sq(m.a)[1]:sq(m.a)
 }
 return name+(take?'x':'')+sq(m.b)+(m.p?'='+letters[m.p]:'')+(threat(next)?'+':'')
}
export const seed=p=>({p,code:'',tags:[],key:key(p),end:adjudicate(p)})
export function advance(hist,m){
 const prev=hist.at(-1)
 if(prev.end)throw Error('Партия завершена')
 const q=prev.p,move=findMove(q,typeof m==='string'?m:uci(m))
 if(!move)throw Error('Недопустимый ход '+(typeof m==='string'?m:uci(m)))
 const p=moveBoard(q,move),k=key(p),tags=[],take=captured(q,move)
 const end=adjudicate(p,q,1+hist.reduce((v,x)=>v+Number(x.key===k),0))
 if(move.p===K)tags.push('Rebirth')
 if(!end&&threat(q)&&threat(p)&&king(q)>=0)tags.push('Countermate')
 if(king(q)<0&&threat(p)&&move.p!==K)tags.push('Afterlife')
 if(end?.why==='mutual')tags.push('Mutual Death')
 if(end?.why==='repeat'&&phase(p)!=='-'&&hist.slice(hist.findIndex(x=>x.key===k)+1).concat({tags}).filter(x=>x.tags.includes('Afterlife')).length>=2)tags.push('Perpetual')
 return {p,key:k,m:move,code:uci(move),name:san(q,move,p),take,tags,end}
}
export function replay(initial,steps=[]){
 const h=[seed(parse(initial))]
 for(const t of steps)h.push(advance(h,t))
 return h
}
export const sideIndex=s=>s===1?0:1
export function clockAt(clock,s,now=Date.now()){
 const t=clock.left.slice()
 if(clock.start&&clock.base)t[sideIndex(s)]=Math.max(0,t[sideIndex(s)]-Math.max(0,now-clock.start))
 return t
}
export function tickMove(c,s,now=Date.now()){
 const left=clockAt(c,s,now)
 if(!c.base||left[sideIndex(s)]<=0)return {...c,left,start:0}
 left[sideIndex(s)]+=c.inc*1000
 return {...c,left,start:now}
}
