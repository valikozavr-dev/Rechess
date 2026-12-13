import {piece} from './graphics.mjs'
import {king,threat,sq,index,K,Q} from './moves.mjs'
import {candidates,project} from './premoves.mjs'
const el=document.getElementById('board')
const names=['','Пешка','Конь','Слон','Ладья','Ферзь','Король']
let opt,sel=-1,marks=[],drag=null,ghost=null,opts=[],right,aim,pointer=null
export function resetBoard(){sel=-1;opts=[];marks=[];clearDrag()}
function clearDrag(){
 const id=pointer
 pointer=null;drag=null;right=null;aim=null
 ghost?.remove();ghost=null
 el.querySelector('.origin')?.classList.remove('origin')
 if(id!=null&&el.hasPointerCapture(id))el.releasePointerCapture(id)
}
const cell=i=>cells[i]
const pos=i=>[(opt.flip?7-(i&7):i&7),(opt.flip?i>>3:7-(i>>3))]
function hit(e){
 const r=el.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*8/r.width),y=Math.floor((e.clientY-r.top)*8/r.height)
 return x<0||y<0||x>7||y>7?-1:opt.flip?y*8+7-x:(7-y)*8+x
}
function arrow([a,b,c]){
 if(a<0||b<0)return ''
 const [x,y]=pos(a).map(n=>n*100+50),[u,v]=pos(b).map(n=>n*100+50)
 if(a===b)return '<circle cx="'+x+'" cy="'+y+'" r="44" stroke="'+c+'" stroke-width="8" fill="none"/>'
 let d=Math.hypot(u-x,v-y),r=Math.atan2(v-y,u-x)*180/Math.PI
 return '<g transform="translate('+x+' '+y+') rotate('+r+')" fill="'+c+'"><path d="M0 -9H'+(d-42)+'v-17L'+d+' 0l-42 26V9H0a9 9 0 0 1 0-18"/></g>'
}
function overlay(){
 const svg=el.querySelector('.arrows')
 if(svg)svg.innerHTML=[...(opt.arrows||[]),...(opt.prefs.preHighlight?opt.pre.map(m=>[m.a,m.b,'#d84123']):[]),...marks,...(aim?[aim]:[])].map(arrow).join('')
}
function highlight(){
 for(const c of el.querySelectorAll('.sq')){
  const i=+c.dataset.i,m=opts.find(x=>x.b===i)
  c.classList.toggle('selected',sel===i)
  c.classList.toggle('possible',!!m&&opt.prefs.hints)
  c.classList.toggle('capture',opt.prefs.hints&&!!m&&!!(opt.board.b[i]||m.e!=null||m.epPlan))
 }
}
const cells=new Array(64),drawn=new Array(64)
function makeGrid(flip){
 // The grid is replaced only when the board is turned. The capture target
 // is always the same parent, independent of any moving or captured piece.
 const tiles=[]
 for(let n=0;n<64;n++){
  const i=flip?n^7:n^56
  const tile=document.createElement('button')
  tile.setAttribute('role','gridcell')
  tile.dataset.i=String(i)
  tile.className='sq '+(((i&7)+(i>>3))%2?'light':'dark')
  cells[i]=tile;tiles.push(tile)
 }
 const layer=document.createElementNS('http://www.w3.org/2000/svg','svg')
 layer.setAttribute('class','arrows');layer.setAttribute('viewBox','0 0 800 800')
 el.replaceChildren(...tiles,layer);drawn.fill(null)
}
function syncSquares(o){
 const danger=[1,-1].filter(s=>threat(o.p,s)).map(s=>king(o.p,s))
 for(let i=0;i<64;i++){
  const v=o.board.b[i],c=cells[i],prev=drawn[i]
  const nums=o.pre.length?badges(o.pre,i):''
  if(!prev||prev.v!==v||prev.set!==o.prefs.set||prev.coords!==o.prefs.coords||prev.nums!==nums){
   const [x,y]=pos(i)
   let html=''
   if(o.prefs.coords)html+=(x===0?'<i>'+sq(i)[1]+'</i>':'')+(y===7?'<i class="file">'+sq(i)[0]+'</i>':'')
   if(v)html+=piece(v,o.prefs.set)
   c.innerHTML=html+nums
   c.setAttribute('aria-label',sq(i)+(v?' '+names[Math.abs(v)]+(v>0?' белых':' чёрных'):''))
   drawn[i]={v,set:o.prefs.set,coords:o.prefs.coords,nums}
  }
  c.classList.toggle('last',o.last?.a===i||o.last?.b===i)
  c.classList.toggle('pre',o.prefs.preHighlight&&o.pre.some(m=>m.a===i||m.b===i))
  c.classList.toggle('threat',danger.includes(i))
 }
}
export function renderBoard(o,animate=false){
 const old=opt,turned=!old||o.flip!==old.flip
 o.planning=!!o.side&&o.p.s!==o.side
 o.board=o.planning?project(o.p,o.side,o.pre):o.p
 if(turned||old.editor!==o.editor||old.side!==o.side||o.editor){
  resetBoard()
 }else if(old.p!==o.p||o.signature!==old.signature){
  if(right)clearDrag()
  marks=[];aim=null
  const stillHere=i=>i>=0&&old.board.b[i]===o.board.b[i]&&o.board.b[i]*o.side>0
  if((drag?.can&&!stillHere(drag.i))||(sel>=0&&!stillHere(sel)))resetBoard()
  else if(sel>=0)opts=candidates(o.board,sel,o.planning)
 }
 opt=o
 if(turned)makeGrid(o.flip)
 syncSquares(o);highlight();overlay()
 if(animate&&old&&o.last&&o.prefs.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const {a,b,p,r,e}=o.last,take=old.p.b[e??b]
  const slide=(f,t)=>{const [x,y]=pos(f),[u,v]=pos(t)
   cell(t)?.querySelector('svg')?.animate([{transform:'translate('+((x-u)*100)+'%,'+((y-v)*100)+'%)'},{transform:'none'}],{duration:165,easing:'ease-out'})}
  if(old.flip===o.flip&&animate!=='drag'){slide(a,b);if(r!=null)slide(r,(a+b)/2)}
  if(take){
   const x=document.createElement('span');x.className='vanish';x.innerHTML=piece(take,o.prefs.set);cell(e??b).prepend(x)
   x.animate([{opacity:1},{opacity:0,transform:'scale(.55) rotate(-12deg)'}],{duration:180}).onfinish=()=>x.remove()
  }
  if(p===K||Math.abs(take)===K){
   let target=cell(b),c=king(o.p,1)<0&&king(o.p,-1)<0?'#bf89ff':p===K?'#ffe287':'#ff577c'
   target.animate([{boxShadow:'inset 0 0 0 50px '+c},{boxShadow:'inset 0 0 0 0 transparent'}],600)
   for(let k=0;k<12;k++){
    const spark=document.createElement('b');spark.className='spark';spark.style.background=c;target.append(spark)
    spark.animate([{opacity:1},{opacity:0,transform:'rotate('+k*30+'deg) translateY(-75px) scale(.2)'}],650).onfinish=()=>spark.remove()
   }
  }
 }
}
function badges(queue,i){
 const nums=[]
 queue.forEach((m,n)=>{if(m.b===i)nums.push('<b class="preNum" data-pre="'+n+'" title="Отменить премув '+(n+1)+'">'+(n+1)+'</b>')})
 return nums.length?'<span class="preNums">'+nums.join('')+'</span>':''
}
function select(i){
 sel=i;opts=i<0?[]:candidates(opt.board,i,opt.planning)
 highlight()
}
function go(i,how){
 const options=opts.filter(m=>m.b===i||m.r===i)
 if(!options.length)return false
 select(-1)
 if(opt.planning)opt.onMove(options.find(m=>m.p===Q)||options[0],how)
 else if(options.length===1)opt.onMove(options[0],how)
 else opt.onPromotion(options,how)
 return true
}
function click(i){
 if(i===-1)return
 if(opt.editor){opt.onEdit(i);return}
 if(!opt.side)return
 marks=[];overlay()
 if(sel!==i&&go(i,true))return
 const n=opt.pre.findIndex(m=>m.a===i||m.b===i)
 if(n>=0&&(sel===i||opt.board.b[i]*opt.side<=0)){select(-1);opt.cancelPre(n);return}
 select(sel!==i&&opt.board.b[i]*opt.side>0?i:-1)
}
el.oncontextmenu=e=>e.preventDefault()
el.onpointerdown=e=>{
 if(!opt||!e.isPrimary||e.button===1||pointer!=null)return
 const i=hit(e);if(i<0)return
 e.preventDefault()
 if(e.button===2){
  if(opt.editor){opt.onEdit(i,0);return}
  if(opt.pre.length){resetBoard();opt.cancelPre();return}
  pointer=e.pointerId;el.setPointerCapture(pointer)
  right=[i,i,e.shiftKey?'#ffbe47':e.ctrlKey?'#cc3548':'#168963'];return
 }
 const badge=e.target.closest('[data-pre]')
 if(badge){resetBoard();opt.cancelPre(+badge.dataset.pre);return}
 if(!opt.side&&!opt.editor)return
 const movable=opt.editor?opt.p.b[i]:opt.board.b[i]*opt.side>0&&!opts.some(m=>m.r===i)
 pointer=e.pointerId;el.setPointerCapture(pointer)
 drag={i,x:e.clientX,y:e.clientY,prev:sel,can:movable}
 if(movable&&!opt.editor){marks=[];overlay();select(i)}
}
el.onpointermove=e=>{
 if(e.pointerId!==pointer)return
 if(right){aim=[right[0],hit(e),right[2]];overlay();return}
 if(!drag?.can)return
 if(!ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4){
  ghost=document.createElement('div');ghost.className='ghost';ghost.innerHTML=piece(opt.board.b[drag.i],opt.prefs.set)
  ghost.style.width=el.clientWidth/8+'px';el.append(ghost);cell(drag.i).classList.add('origin')
 }
 if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px'}
}
el.onpointerup=e=>{
 if(e.pointerId!==pointer)return
 const i=hit(e)
 if(right){
  const [a,,c]=right;let j=marks.findIndex(v=>v[0]===a&&v[1]===i)
  if(j>=0)marks.splice(j,1);else if(i>=0)marks.push([a,i,c])
  clearDrag();overlay();return
 }
 if(!drag)return
 const {i:a,prev,can}=drag,moved=!!ghost;clearDrag()
 if(moved){if(opt.editor){if(i>=0)opt.moveEdit(a,i)}else if(!go(i,'drag'))select(-1)}
 else if(opt.editor||!can)click(i)
 else if(prev===a)click(a)
}
el.onpointercancel=el.onlostpointercapture=e=>{
 if(e.pointerId!==pointer)return
 clearDrag();select(-1);overlay()
}
el.onclick=e=>{if(e.detail===0&&e.target.closest('.sq'))click(+e.target.closest('.sq').dataset.i)}
el.ondragstart=()=>false
export function cancel(){resetBoard();highlight();overlay();opt?.cancelPre?.()}
export function drawArrows(arrows){opt.arrows=arrows;overlay()}
