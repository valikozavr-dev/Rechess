// Local-network WebRTC. Session descriptions are exchanged by the players,
// never sent to a signalling service or stored in a game record.
export function channel(host,onOpen,onPacket,onClose){
 if(!globalThis.RTCPeerConnection)throw Error('В этом браузере недоступен WebRTC.')
 const pc=new RTCPeerConnection({iceServers:[]})
 let data,closed=false,timer
 function close(notify=false){
  if(closed)return
  closed=true;clearTimeout(timer)
  data?.close();pc.close()
  if(notify)onClose()
 }
 function attach(c){
  if(data||c.label!=='rechess'){c.close();return}
  data=c
  c.onopen=()=>{if(!closed)onOpen()}
  c.onclose=c.onerror=()=>close(true)
  c.onmessage=e=>{
   if(closed||typeof e.data!=='string'||e.data.length>4096)return
   try{onPacket(JSON.parse(e.data))}catch{close(true)}
  }
 }
 if(host)attach(pc.createDataChannel('rechess'))
 else pc.ondatachannel=e=>attach(e.channel)
 pc.onconnectionstatechange=()=>{
  clearTimeout(timer)
  if(pc.connectionState==='failed')close(true)
  if(pc.connectionState==='disconnected')timer=setTimeout(()=>close(true),12000)
 }
 async function local(){
  await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer())
  if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
   const id=setTimeout(resolve,4500)
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(id);resolve()}}
  })
  if(closed)return ''
  const {type,sdp}=pc.localDescription
  if(!sdp.includes('a=candidate:'))throw Error('Браузер не нашёл доступную локальную сеть.')
  return 'RC1.'+btoa(JSON.stringify({type,sdp}))
 }
 async function remote(code){
  try{
   code=code.trim().replace(/\s/g,'')
   if(code.length>32768||!code.startsWith('RC1.'))throw Error()
   const {type,sdp}=JSON.parse(atob(code.slice(4)))
   if(type!==(host?'answer':'offer')||!/^m=application /m.test(sdp)||/^m=(?!application )/m.test(sdp))throw Error()
   await pc.setRemoteDescription({type,sdp})
  }catch{throw Error('Проверьте код второго устройства. Скопируйте его целиком.')}
 }
 return {host,local,remote,close,send(packet){
  if(!closed&&data?.readyState==='open')data.send(JSON.stringify(packet))
 }}
}
