import test from 'node:test'
import assert from 'node:assert/strict'
import {START,parse,fen,replay,advance,key,phase} from '../dist/core.mjs'
import {findMove,uci,king,moves,moveBoard,captured} from '../dist/moves.mjs'
import {evaluate,hasWasm,material} from '../dist/evaluate.mjs'
import {search,botMove} from '../dist/engine.mjs'
import {classify,model} from '../dist/classify.mjs'
import {fresh,decode,encode} from '../dist/store.mjs'
import {createEditor,place,setPhase,clean} from '../dist/editor.mjs'
import {lessons,puzzles} from '../dist/lessons.mjs'
const opts={depth:3,time:8000,hash:2,full:true}
test('WASM с теми же таблицами, что JS',()=>{
 assert.ok(hasWasm)
 for(const f of [START,...lessons.map(a=>a[1]),...puzzles.map(a=>a[1])]){
  const p=parse(f)
  assert.equal(material(p.b),material(p.b,true))
  const flipped={...p,b:p.b.map((_,i)=>-p.b[i^56]),s:-p.s}
  assert.ok(evaluate(p)===evaluate(flipped))
 }
})
test('Первая линия анализатора видит шах после потери короля',()=>{
 const p=parse('4k3/8/8/8/4p3/8/8/4r2R w')
 const r=search(p,opts)
 assert.equal(r.lines[0].code,'h1h8')
 assert.ok(r.lines.find(t=>t.code==='h1h2').score < -29000)
 assert.ok(r.lines[0].score>-29000)
})
test('Троекратное повторение найдено с учётом предыстории',()=>{
 const line=lessons.at(-1),h=replay(line[1],line[3].split(' ').slice(0,-1)),p=h.at(-1).p
 const v=search(p,{...opts,keys:h.map(t=>t.key)})
 assert.equal(v.lines.find(x=>x.code==='e7e8').terminal,'repeat')
})
test('Стартовая позиция без искусственных запретов и все уровни выбирают допустимые ходы',()=>{
 const p=parse()
 const r=search(p,{...opts,depth:2})
 assert.equal(r.lines.length,20)
 for(const l of [1,2,3,4,5])for(let i=1;i<=20;i++)assert.ok(findMove(p,botMove(r,l,()=>i/21).code))
 const split=[0,1].flatMap(part=>search(p,{...opts,depth:2,parts:2,part}).lines)
 for(const v of r.lines)assert.equal(v.score,split.find(t=>t.code===v.code).score)
})
test('Разбор отличает коронацию с выигрышем и потерю выигрыша',()=>{
 const a=puzzles[1],h=replay(a[1]),p=h[0].p,r=search(p,opts)
 const c=classify(p,advance(h,'a7b8q'),r)
 assert.equal(c.grade,'Missed Win');assert.equal(c.after,0);assert.ok(c.acc<100)
 const d=classify(p,advance(h,'a7b8k'),r)
 assert.ok(d.tags.includes('Rebirth'));assert.equal(d.acc,100)
 assert.equal(model(0,false,'mutual').draw,1)
})
test('R-PGN, JSON и результаты анализа восстанавливаются',()=>{
 const g=fresh({initial:puzzles[1][1]}),h=replay(g.initial,['a7b8k'])
 g.end=h[1].end;g.steps.push(h[1].code);g.review=[classify(h[0].p,h[1],search(h[0].p,opts))]
 const backup=decode(encode(g))[0]
 assert.deepEqual(backup,JSON.parse(JSON.stringify(g)))
 assert.deepEqual(decode(JSON.stringify({games:[g]}))[0],backup)
 assert.throws(()=>decode(encode(g).replace('[%uci a7b8k]','[%uci a7a5]')))
})
test('Автосохранение восстанавливает полупартию с оставшимся временем',()=>{
 const g=fresh({base:180,inc:2,mode:'local'})
 g.steps=['e2e4','e7e5','g1f3'];g.clock.left=[156000,177000]
 const restored=decode(encode(g))[0]
 assert.deepEqual(restored,g)
 assert.equal(replay(g.initial,g.steps).at(-1).key,replay(restored.initial,restored.steps).at(-1).key)
})
test('Редактор и сброс прав новому королю',()=>{
 const ed=createEditor()
 setPhase(ed,'w');assert.equal(phase(clean(ed)),'w')
 setPhase(ed,'-');assert.equal(clean(ed).c,'kq')
 place(ed,0,6);assert.equal(king(ed.p,1),0)
})
test('Состояние взятия на проходе отличает только фактически доступные взятия',()=>{
 const p=parse('k7/8/8/4p3/8/8/8/7K w - e6 0 3')
 assert.equal(key(p),key({...p,ep:-1}))
 const q=parse('k7/8/8/3Pp3/8/8/8/7K w - e6 0 3')
 assert.notEqual(key(q),key({...q,ep:-1}))
})
for(const [i,item] of [...lessons,...puzzles].entries()){
 test('Сценарий '+(i+1)+' / '+item[0],()=>{
  const h=replay(item[1])
  for(const [j,code] of item[3].split(' ').entries()){
   const p=h.at(-1).p
   const r=search(p,{...opts,depth:i<lessons.length?2:3,keys:h.map(t=>t.key)})
   const chosen=r.lines.find(v=>v.code===code)
   assert.ok(chosen)
   if(i>=lessons.length)assert.equal(chosen.score,r.lines[0].score,JSON.stringify(r.lines.slice(0,3)))
   for(const v of r.lines){
    let q=p
    for(const m of v.pv){
     assert.ok(findMove(q,uci(m)));q=moveBoard(q,m)
    }
   }
   h.push(advance(h,code))
   const c=classify(p,h.at(-1),r,h.at(-1).end)
   assert.ok(c.acc>=0&&c.acc<=100&&Number.isFinite(c.after))
  }
 })
}
test('Самоигра с проверкой записи после каждого хода',()=>{
 let seed=203,n=0
 for(let game=0;game<4;game++){
  const h=replay(START)
  for(let x=0;x<110&&!h.at(-1).end;x++){
   const p=h.at(-1).p
   const r=search(p,{depth:1,keys:h.map(t=>t.key),hash:2,time:40})
   const m=botMove(r,2,()=>((seed=Math.imul(seed,16807)>>>0)/4294967296))
   assert.ok(m);h.push(advance(h,m.code));n++
   assert.equal(key(parse(fen(h.at(-1).p))),key(h.at(-1).p))
  }
 }
 assert.ok(n>30)
})
