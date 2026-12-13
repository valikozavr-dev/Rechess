import {test} from 'node:test'
import assert from 'node:assert/strict'
import {START,parse,replay,fen} from '../dist/core.mjs'
import {K,Q,N,index,findMove,moveBoard,uci} from '../dist/moves.mjs'
import {project,enqueue,resolvePre} from '../dist/premoves.mjs'
function add(p,q,code,s=1){
 assert.ok(enqueue(p,s,q,{a:index(code.slice(0,2)),b:index(code.slice(2))}))
}
const step=(p,u)=>moveBoard(p,findMove(p,u))
test('План меняет только копию, можно продолжить с новой клетки',()=>{
 let p=step(parse(),'e2e4'),original=fen(p),q=[]
 for(const code of ['g1f3','f3g5','d2d4'])add(p,q,code)
 assert.equal(project(p,1,q).b[index('g5')],N)
 assert.equal(fen(p),original)
 for(const [opp,expected] of [['a7a6','g1f3'],['a6a5','f3g5'],['b7b6','d2d4']]){
  p=step(p,opp)
  const m=resolvePre(p,q.shift())[0]
  assert.equal(uci(m),expected);p=moveBoard(p,m)
 }
})
test('Отмена одного хода сохраняет независимые планы',()=>{
 const p=parse(),q=[]
 for(const code of ['e7e5','b8c6','g8f6'])add(p,q,code,-1)
 q.splice(1,1)
 assert.equal(project(p,-1,q).b[index('f6')],-N)
 assert.equal(project(p,-1,q).b[index('c6')],0)
})
test('Изменившаяся позиция, взятие фигуры и перекрытие пути',()=>{
 for(const [f,u,v] of [['4k3/8/8/8/8/8/r7/R3K3 b','a1c1','a2a1'],['4k3/8/8/8/8/8/1r6/R3K3 b','a1c1','b2b1']]){
  const q=[],p=parse(f);add(p,q,u)
  assert.deepEqual(resolvePre(step(p,v),q[0]),[])
 }
})
test('Обе рокировки и взятие на проходе с реальной проверкой',()=>{
 const p=parse('4k3/8/8/8/8/8/8/R3K2R b KQ')
 for(const code of ['e1g1','e1c1']){
  const q=[];add(p,q,code);assert.ok(resolvePre(step(p,'e8d7'),q[0])[0].r!=null)
 }
 const a=replay(START,['e2e4','a7a6','e4e5']).at(-1).p,q=[];add(a,q,'e5d6')
 assert.equal(resolvePre(step(a,'d7d5'),q[0])[0].e,index('d5'))
 assert.equal(resolvePre(step(a,'d7d6'),q[0])[0].e,undefined)
 assert.deepEqual(resolvePre(step(a,'c7c6'),q[0]),[])
})
test('Под угрозой и после потери короля, различные превращения',()=>{
 const p=parse('4k3/P7/8/8/8/8/8/r3K2R b')
 for(const [code,valid] of [['h1h8',true],['h1h2',false],['a7a8',true]]){
  const q=[];add(p,q,code);const result=resolvePre(step(p,'a1e1'),q[0])
  assert.equal(!!result.length,valid)
  if(code==='a7a8'){
   assert.ok(result.some(m=>m.p===K))
   assert.deepEqual(resolvePre(step(p,'e8e7'),q[0]).map(t=>t.p),[Q,4,3,2])
  }
 }
 const a=parse('4r2k/p7/8/8/8/8/8/4K3 b'),q=[]
 add(a,q,'e1e2');assert.equal(resolvePre(step(a,'a7a6'),q[0]).length,1)
})
