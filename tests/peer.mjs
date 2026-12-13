import {test} from 'node:test'
import assert from 'node:assert/strict'
import {channel} from '../dist/peer.mjs'
import {START,advance,replay} from '../dist/core.mjs'
import {enqueue,resolvePre} from '../dist/premoves.mjs'
import {index} from '../dist/moves.mjs'
// Deliberately test packet exchange independently of ICE/network availability.
test('Обмен ходами и премувами между двумя клиентами с тестовым каналом',async()=>{
 const pcs=[]
 class Channel{
  label='rechess';readyState='open'
  send(packet){queueMicrotask(()=>this.peer.onmessage({data:packet}))}
  close(){}
 }
 class Peer{
  iceGatheringState='complete'
  constructor(){pcs.push(this)}
  createDataChannel(){return this.ch=new Channel()}
  createOffer(){return {type:'offer',sdp:'m=application 9\na=candidate:1'}}
  createAnswer(){return {...this.createOffer(),type:'answer'}}
  setLocalDescription(x){this.localDescription=x}
  setRemoteDescription(x){
   if(x.type==='offer')return
   const a=this.ch,b=new Channel()
   a.peer=b;b.peer=a
   pcs[1].ondatachannel({channel:b});b.onopen();a.onopen()
  }
  close(){}
 }
 globalThis.RTCPeerConnection=Peer
 const a=replay(START),b=replay(START),queue=[]
 const host=channel(true,()=>{},m=>a.push(advance(a,m.code)),()=>{})
 const guest=channel(false,()=>{},m=>{
  b.push(advance(b,m.code))
  const response=resolvePre(b.at(-1).p,queue.shift())[0]
  b.push(advance(b,response));guest.send({code:b.at(-1).code})
 },()=>{})
 await assert.rejects(guest.remote('RC1.bad'))
 await guest.remote(await host.local());await host.remote(await guest.local())
 for(const [u,v] of [['g8','f6'],['f6','g4']])enqueue(b[0].p,-1,queue,{a:index(u),b:index(v)})
 for(const code of ['e2e4','d2d4']){
  a.push(advance(a,code));host.send({code})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(a.at(-1).key,b.at(-1).key)
 }
 assert.deepEqual(a.map(t=>t.code),['','e2e4','g8f6','d2d4','f6g4'])
 host.close();guest.close()
 delete globalThis.RTCPeerConnection
})
