import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parse,replay,START} from '../dist/core.mjs'
import {findMove,index,moveBoard,uci} from '../dist/moves.mjs'
import {search} from '../dist/engine.mjs'

// Minimal DOM for deterministic interleaving between two pointer events.
// The real board module and the real engine are used. No fake timers.
class Element{
 constructor(){
  this.children=[];this.style={};this.dataset={};this.writes=0;this.classList=new Set()
  this.classList.toggle=(s,t)=>t?this.classList.add(s):this.classList.delete(s)
  this.classList.remove=x=>this.classList.delete(x)
 }
 set innerHTML(x){this.html=x;this.writes++}
 setAttribute(k,v){if(k==='class')this.className=v;this[k]=v}
 querySelectorAll(s){return this.children.filter(c=>c.className?.split(' ').includes(s.slice(1))||c.classList.has(s.slice(1)))}
 querySelector(s){return this.querySelectorAll(s)[0]}
 replaceChildren(...a){this.children=a}
 append(x){this.children.push(x);x.parent=this}
 remove(){this.parent.children=this.parent.children.filter(v=>v!==this)}
 getBoundingClientRect(){return {left:0,top:0,width:800,height:800}}
 setPointerCapture(n){this.pointer=n}
 hasPointerCapture(n){return n===this.pointer}
 releasePointerCapture(){this.pointer=null}
 closest(){return null}
}
const el=new Element();el.clientWidth=800
globalThis.document={getElementById:()=>el,createElement:()=>new Element(),createElementNS:()=>new Element()}
const {renderBoard,resetBoard,cancel}=await import('../dist/board.mjs')
const tile=s=>el.children.find(c=>+c.dataset.i===index(s))
const ghost=()=>el.querySelector('.ghost')
function harness(pointerType,flip=false){
 resetBoard()
 const sent=[],canceled=[]
 const show=(p,pre=[])=>renderBoard({p,pre,side:1,signature:JSON.stringify(pre),editor:false,flip,
  prefs:{hints:true,set:'classic',motion:false,coords:true,preHighlight:true},
  onMove:m=>sent.push(uci(m)),cancelPre:n=>canceled.push(n)})
 function emit(type,s,button=0){
  const n=index(s)^(flip?7:56)
  el['onpointer'+type]({button,pointerId:3,isPrimary:true,pointerType,target:tile(s),preventDefault(){},clientX:50+100*(n%8),clientY:50+100*(n>>3)})
 }
 const tap=s=>{emit('down',s);emit('up',s)}
 return {show,emit,sent,canceled,tap}
}
for(const type of ['mouse','touch']){
 test(type+' — король остаётся в руке между ходом бота и отпусканием',()=>{
  const {show,emit,sent}=harness(type,type==='touch')
  const p=replay(START,['e2e4']).at(-1).p
  show(p);emit('down','e1');emit('move','f3')
  const hand=ghost(),origin=tile('e1'),writes=el.children.slice(0,64).map(x=>x.writes)
  assert.ok(hand);assert.equal(el.pointer,3)
  const bot=search(p,{depth:2,time:Infinity,pv:1}).lines[0].pv[0]
  show(moveBoard(p,bot))
  assert.equal(tile('e1'),origin);assert.equal(hand,ghost());assert.equal(el.pointer,3)
  assert.equal(writes.filter((x,i)=>x!==el.children[i].writes).length,2)
  emit('move','e2');assert.notEqual(ghost().style.left,'550px')
  emit('up','e2');assert.deepEqual(sent,['e1e2']);assert.ok(!ghost()&&!el.pointer)
 })
 test(type+' — выбор кликом сохраняется, при перекрытии луч укорачивается',()=>{
  const {show,emit,sent,tap}=harness(type)
  const p=parse('4k3/8/8/8/8/8/1r6/R3K3 b')
  show(p);tap('a1')
  assert.ok(tile('c1').classList.has('possible'))
  show(moveBoard(p,findMove(p,'b2b1')))
  assert.ok(tile('a1').classList.has('selected'))
  assert.ok(!tile('c1').classList.has('possible')&&tile('b1').classList.has('capture'))
  tap('b1');assert.deepEqual(sent,['a1b1'])
 })
 test(type+' — взятие в руке, закрытый путь и потеря захвата указателя',()=>{
  for(const [f,u] of [['4k3/8/8/8/8/8/r7/R3K3 b','a2a1'],['4k3/8/8/8/8/8/1r6/R3K3 b','b2b1']]){
   const {show,emit,sent}=harness(type),p=parse(f)
   show(p);emit('down','a1');emit('move','c1');assert.ok(ghost())
   show(moveBoard(p,findMove(p,u)))
   if(u==='a2a1')assert.ok(!ghost()&&!el.pointer)
   emit('up','c1');assert.deepEqual(sent,[]);assert.ok(!ghost())
   show(p);emit('down','a1');emit('move','c1')
   el.onlostpointercapture({pointerId:3});assert.ok(!ghost()&&!el.pointer)
  }
 })
 test(type+' — рокировка на ладью и на поле обоими способами',()=>{
  for(const aim of ['g1','h1'])for(const dragging of [true,false]){
   const {show,emit,sent,tap}=harness(type)
   show(parse('4k3/8/8/8/8/8/8/4K2R b K'))
   if(dragging){emit('down','e1');emit('move',aim);emit('up',aim)}
   else{tap('e1');tap(aim)}
   assert.deepEqual(sent,['e1g1'])
  }
 })
 test(type+' — перетаскивание не снимает очередь, ПКМ и Esc снимают',()=>{
  const {show,emit,canceled}=harness(type)
  show(replay(START,['e2e4']).at(-1).p,[{a:6,b:21,piece:2}])
  emit('down','f3');emit('move','g5');assert.deepEqual(canceled,[])
  emit('up','g5');emit('down','d4',2);cancel()
  assert.deepEqual(canceled,[undefined,undefined])
 })
}
