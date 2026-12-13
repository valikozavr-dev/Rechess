// Frozen self-play sample from v1, three games, seed 719, depth 2, levels
// 3/3, 2/2 and 2/3. Sample every third ply starting at 2, before search.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {key,parse,START,replay,advance} from '../dist/core.mjs'
import {search,see} from '../dist/engine.mjs'
import {evaluate} from '../dist/evaluate.mjs'
import {findMove} from '../dist/moves.mjs'
import {classify} from '../dist/classify.mjs'
import {point} from '../dist/review.mjs'
const games=readFileSync(new URL('./games.txt',import.meta.url),'utf8').trim().split('\n')
function mirror(p){
 const cr=p.c.split('').map(x=>x===x.toUpperCase()?x.toLowerCase():x.toUpperCase())
 return {...p,b:p.b.map((_,i)=>-p.b[i^56]),s:-p.s,c:[...'KQkq'].filter(x=>cr.includes(x)).join(''),ep:p.ep<0?-1:p.ep^56}
}
function calc(h,d){
 const r=search(h.at(-1).p,{depth:d,time:Infinity,pv:1,hash:16,keys:h.map(t=>t.key),full:true})
 assert.equal(r.depth,d)
 return r.lines[0]
}
if(process.argv[2]==='openings'){
 for(const moves of [[],['e2e4','e7e5'],['d2d4','d7d5']]){
  const h=replay(START,moves)
  const a=calc(h,8),b=calc(h.map(t=>({p:mirror(t.p),key:key(mirror(t.p))})),8)
  console.log(moves.join(' ')||'start',a.code,a.score,b.code,-b.score)
  assert.equal(a.score,b.score)
  assert.ok(moves.length?Math.abs(a.score)<=25:a.score>=20&&a.score<=35)
 }
}else{
 const rows=[]
 for(const [gi,game] of games.entries())for(let ply=2;ply<=23;ply+=3){
  const h=replay(START,game.split(' ').slice(0,ply)),p=h.at(-1).p,q=mirror(p)
  assert.ok(evaluate(p)*p.s===-evaluate(q)*q.s)
  const a=calc(h,4),flip=calc(h.map(t=>({p:mirror(t.p),key:key(mirror(t.p))})),4)
  assert.ok(a.score*p.s===-flip.score*q.s)
  h.push(advance(h,a.code))
  const b=calc(h,3),c=calc(h,4)
  rows.push([gi+1,ply,p.s,a.code,a.score,-b.score,-b.score-a.score,-c.score,-c.score-a.score])
 }
 for(const row of rows)console.log(row.join(' '))
 assert.equal(rows.length,24)
 assert.ok(rows.every(row=>row[6]<=15&&row[8]<=15))
 const h=replay(START,['e2e4','h7h5','d1f3','d7d5']),p=h.at(-1).p,r=search(p,{depth:3,time:Infinity})
 assert.ok(see(p,findMove(p,'f3f7'))<0)
 for(const [code,expected] of [['f3f7','Blunder'],[r.lines[0].code,'Best']]){
  const v=classify(p,advance(h,code),r)
  console.log(code,v.grade,v.before,v.after)
  assert.equal(v.grade,expected)
  if(expected==='Best')assert.equal(v.before,v.after)
 }
 assert.equal(point([{before:52,after:0},{before:-34,after:-70}],1),0)
 const steps=[]
 const incomplete=search(parse(),{depth:8,time:Infinity,nodes:400,pv:1},x=>steps.push(x.depth))
 assert.deepEqual(steps,[1,2])
 assert.equal(incomplete.depth,2)
}
