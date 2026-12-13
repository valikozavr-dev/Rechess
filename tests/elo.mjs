import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ratings,eloOf,nearestLevel,strength,presets} from '../dist/strength.mjs'
import {fresh,decode,encode} from '../dist/store.mjs'
import {replay} from '../dist/core.mjs'
import {botMove,search} from '../dist/engine.mjs'
import {botTitle,nameFor,setup,player} from '../dist/ui.mjs'
import {panel} from '../dist/review.mjs'
import {archive,profile} from '../dist/pages.mjs'
import {findMove} from '../dist/moves.mjs'
test('Уровни и интерполяция на всей шкале',()=>{
 let prev=strength(400)
 for(let elo=401;elo<=2800;elo++){
  const x=strength(elo)
  assert.ok(x.depth>=prev.depth&&x.nodes>=prev.nodes&&x.time>=prev.time)
  assert.ok(x.rate<=prev.rate&&x.jitter<=prev.jitter&&x.noise<=prev.noise)
  assert.ok(Object.values(x).every(Number.isFinite))
  prev=x
 }
 for(let i=1;i<=5;i++){
  assert.equal(nearestLevel(ratings[i]),i)
  assert.deepEqual(strength(ratings[i]),presets[i])
  const g=fresh({level:i})
  assert.equal(eloOf(g),ratings[i])
  assert.ok(nameFor(g,-1).includes(ratings[i]))
  assert.ok(setup({...g,control:'600:0'},{}).includes(ratings[i]))
 }
})
test('Свой бот, экспорт в старом диапазоне Level и повторное чтение',()=>{
 for(const elo of [400,1350,1600,2247,2800]){
  const g=fresh({customBot:true,elo,me:-1,base:0})
  assert.equal(eloOf(g),elo)
  assert.ok(g.level<=5&&g.level>=1)
  g.steps=['e2e4','e7e5'];g.end={w:1,why:'resign'}
  const text=encode(g)
  assert.ok(text.includes('[BotElo "'+elo+'"]')&&text.includes('[WhiteElo "'+elo+'"]'))
  assert.deepEqual(decode(text)[0],g)
  assert.deepEqual(decode(JSON.stringify({version:1,games:[g]}))[0],g)
  const h=replay(g.initial,g.steps)
  assert.ok(archive([g]).includes('Бот '+elo))
  assert.ok(profile([g]).includes('Бот '+elo))
  assert.ok(player(g,1,{},h,false,true,true,0).includes('Бот '+elo))
  assert.ok(panel({record:g,h,cursor:0,quick:true},{threads:1}).includes('Бот '+elo))
  const opt=strength(elo),p=h[0].p,r=search(p,{...opt,time:Infinity,nodes:Math.min(2000,opt.nodes)})
  assert.ok(findMove(p,botMove(r,opt,()=>.8).code))
 }
})
test('Старые R-PGN и JSON без Elo не требуют обновления IndexedDB',()=>{
 const g=fresh({level:2});delete g.elo;delete g.customBot
 g.steps=['d2d4']
 assert.deepEqual(decode(encode(g))[0],g)
 assert.equal(eloOf(decode(JSON.stringify(g))[0]),ratings[2])
 assert.ok(botTitle(g).includes(ratings[2]))
 assert.throws(()=>decode(JSON.stringify({...g,elo:'<b>'})))
 assert.throws(()=>decode(JSON.stringify({...g,customBot:true,elo:3000})))
})
test('Выбор силы не меняет данные анализа',()=>{
 const r={lines:[{code:'a',score:42},{code:'b',score:0},{code:'c',score:-90}]}
 const orig=structuredClone(r)
 assert.equal(botMove(r,strength(2800),()=>.99).code,'a')
 assert.equal(botMove(r,strength(400),()=>.99).code,'c')
 assert.deepEqual(r,orig)
})

test('Результаты 160 рейтинговых партий и округление Elo',async()=>{
 const {readFileSync}=await import('node:fs')
 const {START}=await import('../dist/core.mjs')
 const rows=readFileSync(new URL('./ratings.jsonl',import.meta.url),'utf8').trim().split('\n').map(x=>JSON.parse(x))
 const offsets=[0]
 for(let i=1;i<=4;i++){
  const matches=rows.filter(r=>r.l===i)
  assert.equal(new Set(matches.map(r=>r.j)).size,40)
  for(const r of matches){
   const h=replay(START,r.game.split(' ')),end=h.at(-1).end
   assert.equal(end.w*(r.j%2?-1:1)||0,r.w)
   assert.equal(end.why,r.why)
  }
  const s=matches.reduce((sum,r)=>sum+(r.w+1)/2,0)/matches.length
  offsets.push(offsets.at(-1)+400*Math.log10(s/(1-s)))
 }
 assert.deepEqual(offsets.map(x=>10*Math.round((1600+x-offsets[2])/10)),ratings.slice(1,6))
})
