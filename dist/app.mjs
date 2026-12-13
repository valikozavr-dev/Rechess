import {K,king,threat,color,sq,index,moves,moveBoard,findMove,uci} from './moves.mjs'
import {START,phase,fen,parse,validRights,seed,replay,advance,clockAt,tickMove,sideIndex,reasons,result} from './core.mjs'
import {prefs,remember,uid,save,fresh,all,remove,restore,encode,decode,download} from './store.mjs'
import {renderBoard,resetBoard,drawArrows,cancel} from './board.mjs'
import {createEditor,place,clean,epChoices,setPhase} from './editor.mjs'
import {lessons,puzzles} from './lessons.mjs'
import {piece,icon} from './graphics.mjs'
import {$,btn,tool,header,player,timeText,setup,gamePanel,editorPanel,tools,settings,grades,tags,hero,tc,verdict,nav} from './ui.mjs'
import {panel,score,point,density,metrics,calcHTML,distribution} from './review.mjs'
import {classify,sideReviews} from './classify.mjs'
import {profile,archive,lessonView,rules,method} from './pages.mjs'
import {abort,run} from './pool.mjs'
import {botMove} from './engine.mjs'
import {strength,eloOf,nearestLevel,ratings} from './strength.mjs'
import {resolvePre,enqueue} from './premoves.mjs'
import {channel} from './peer.mjs'
const pr=prefs(),cfg={initial:START,mode:'bot',me:1,level:3,customBot:false,elo:ratings[3],control:'600:0',minutes:10,seconds:0,bonus:0}
const st={view:'play',g:null,h:replay(START),cursor:0,flip:false,ed:createEditor(),custom:'',pre:[],busy:false,progress:null,calc:null,record:null,quick:true,branch:null,infinite:false,book:0,lesson:0,solved:false,hint:false}
const endAt=()=>st.h.length-1,here=()=>st.h[st.cursor],task=()=>(st.book?puzzles:lessons)[st.lesson]
const dialog=$('#modal'),stage=$('#stage'),aside=$('#panel'),page=$('#page')
let context,timeout,refreshId=0,job=0,promotion=null,records=[],locked=false,storageError=false,thinkTimer
const showError=e=>{console.error(e);toast(e.message||'Не удалось выполнить действие')}
function toast(t){
 const x=$('#toast')
 if(dialog.open){let err=dialog.querySelector('.error');if(!err){err=document.createElement('p');err.className='error bad';dialog.append(err)}err.textContent=t;return}
 x.textContent=t;x.className='show';clearTimeout(timeout);timeout=setTimeout(()=>x.className='',3500)
}
const dbError=e=>{storageError=true;console.error(e);toast('Хранилище браузера недоступно. Экспортируйте партию до закрытия вкладки.')}
const persist=g=>{
 if(st.view==='play'&&g===st.g){
  try{localStorage.setItem('rechess.active',g.end?'':g.id)}catch{}
 }
 return save(g).catch(dbError)
}
function audio(){
 if(!pr.sound)return
 try{context??=new AudioContext();if(context.state==='suspended')context.resume()}catch{}
}
function sound(type){
 if(!pr.sound||!context||!pr.volume)return
 const ns={move:[315],take:[220,150],king:[390,195,98],mutual:[311,233,155,116],rebirth:[392,494,587,784],finish:[392,523],start:[330,494],error:[190,135]}[type]||[330]
 ns.forEach((f,i)=>{
  const a=context.createOscillator(),g=context.createGain(),t=context.currentTime+i*.084,len=ns.length===1?.095:.23
  a.type=type==='move'||type==='take'?'triangle':'sine';a.frequency.setValueAtTime(f,t)
  if(type==='move'||type==='take')a.frequency.exponentialRampToValueAtTime(f*.33,t+len)
  g.gain.setValueAtTime(pr.volume*.0027,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  a.connect(g);g.connect(context.destination);a.start(t);a.stop(t+len)
 })
}
let preTimer,pair,link,offered=false
const separateSide=g=>g?.mode==='bot'||!!g?.paired
function clearQueue(n){
 clearTimeout(preTimer);preTimer=null
 if(n==null)st.pre=[]
 else st.pre.splice(n,1)
}
function cancelPre(n){
 if(!st.pre.length&&preTimer==null)return
 clearQueue(n);resetBoard();draw()
 if(n!=null&&st.pre.length&&here().p.s===st.g?.me)runPre()
}
function runPre(){
 const g=st.g,p=here().p
 if(!st.pre.length||!separateSide(g)||p.s!==g.me||!pr.premove||g.end)return
 const item=st.pre[0]
 function execute(){
  preTimer=null
  if(st.g!==g||here().p!==p||g.end||item!==st.pre[0]||expire())return
  const options=resolvePre(p,item)
  if(!options.length){cancelPre();return}
  st.pre.shift()
  if(item.promote&&(!pr.autoQueen||options.some(m=>m.p===K))){
   draw();pickPromotion(options,'pre');return
  }
  play(options.find(m=>m.p===5)||options[0],'pre')
 }
 if(pr.preDelay>0){preTimer=setTimeout(execute,pr.preDelay);draw()}
 else execute()
}
function closePair(){pair?.close();pair=null}
function dropLink(){link?.close();link=null;offered=false}
function disconnect(){
 const g=st.g
 dropLink()
 if(!g?.paired||g.end)return
 syncClock(true);clearQueue();resetBoard();persist(g);draw()
 toast('Соединение прервано. Можно продолжить за одной доской.')
}
function receive(data){
 if(!link||!data||typeof data!=='object')return
 if(data.type==='start'&&!link.host&&!st.g){
  if(![1,-1].includes(data.me)||!Number.isInteger(data.base)||data.base<0||data.base>43259||!Number.isInteger(data.inc)||data.inc<0||data.inc>600||typeof data.initial!=='string')throw Error()
  const g=fresh({mode:'local',initial:data.initial,me:data.me,base:data.base,inc:data.inc})
  if(g.end)throw Error()
  g.paired=true;openGame(g,true);sound('start');return
 }
 const g=st.g
 if(!g?.paired||g.end||data.ply!==g.steps.length)return
 const p=st.h.at(-1).p
 if(data.type==='move'&&p.s===-g.me&&typeof data.code==='string'){
  const m=findMove(p,data.code)
  if(!m)throw Error()
  if(dialog.open&&$('#peerDraw'))close()
  offered=false
  play(m,true,data.left)
 }else if(data.type==='resign')finish({w:g.me,why:'resign'},true,true)
 else if(data.type==='timeout'&&p.s===-g.me)finish({w:g.me,why:'timeout'},true,true)
 else if(data.type==='accept'&&offered)finish({w:0,why:'agreement'},true,true)
 else if(data.type==='offer'&&!dialog.open)modal('Предложение ничьей','<div class="row equal" id="peerDraw">'+btn('ok','Отклонить')+btn('accept','Принять','','primary')+'</div>')
}
function pairDialog(host,code=''){
 const prompt=host?'Отправьте код второму игроку и вставьте его ответ.':code?'Отправьте ответ первому игроку. Оставьте это окно открытым.':'Вставьте приглашение от первого игрока.'
 modal('Два устройства','<div class="stack"><p>'+prompt+'</p><small>Подключитесь к одной локальной сети. Код содержит параметры соединения. Передавайте его только сопернику. При перезагрузке связь прервётся.</small>'+
 (code?'<textarea id="pairCode" readonly aria-label="Ваш код" rows="3"></textarea>'+btn('copyPair','Скопировать код','copy'):'')+
 (host||!code?'<textarea id="pairInput" aria-label="Код соперника" placeholder="Код соперника" rows="3"></textarea>'+btn('connectPair',host?'Соединить':'Получить ответ','','primary'):'<small>Ожидание подключения…</small>')+'</div>')
 if(code)$('#pairCode').value=code
}
async function connectPair(host){
 closePair()
 const g=host?configuredGame():null
 if(host&&!g)return
 const session=channel(host,()=>{
  if(pair!==session)return
  pair=null;link=session
  if(host){
   g.paired=true
   openGame(g,true)
   session.send({type:'start',initial:g.initial,me:-g.me,base:g.clock.base,inc:g.clock.inc})
   sound('start')
  }else close()
 },receive,()=>{
  if(link===session)disconnect()
  if(pair===session){closePair();toast('Нет соединения. Проверьте сеть и создайте новое приглашение.')}
 })
 pair=session
 if(!host)return pairDialog(false)
 modal('Два устройства','<p>Подготовка приглашения…</p>')
 try{
  const code=await session.local()
  if(pair===session)pairDialog(true,code)
 }catch(e){
  if(pair===session){
   closePair();modal('Два устройства','<p>Браузер не смог создать прямое соединение. Проверьте, что устройства в одной сети и WebRTC доступен.</p>'+btn('ok','Закрыть'))
  }
 }
}
async function answerPair(){
 const session=pair
 if(!session)return
 await session.remote($('#pairInput').value)
 if(session.host){
  if(pair===session)modal('Два устройства','<p>Соединение…</p>')
 }else{
  const code=await session.local()
  if(pair===session)pairDialog(false,code)
 }
}
function modal(title,body){
 dialog.innerHTML=`<div class="spread"><h2>${title}</h2>${tool('ok','Закрыть','close')}</div>${body}`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function close(){
  if(promotion?.how==='pre'){clearQueue();resetBoard();draw()}
  closePair();dialog.close();promotion=null
 }
function confirmAction(title,msg,action,yes){
 modal(title,`<div class="stack"><p>${msg}</p><div class="row equal">${btn('ok','Отмена')}${btn(action,yes,'','primary')}</div></div>`)
}
function applyTheme(){
 const d=document.documentElement.dataset;d.theme=pr.theme;d.board=pr.board
}
function savePrefs(){if(!remember(pr))toast('Настройки сохранятся только до перезагрузки.');applyTheme()}
function stop(){
 job++;abort();clearTimeout(thinkTimer);st.busy=false;st.progress=null;locked=false
}
function syncClock(suspend=false){
 const g=st.g
 if(g&&!g.end&&g.clock.start){
  const s=st.h.at(-1).p.s
  const now=Date.now(),t=clockAt(g.clock,s,now)
  g.clock.left=t;g.clock.start=suspend?0:now
 }
}
function leave(keep=false){
 if(!keep)dropLink()
 if(st.view==='play'&&st.g&&!st.g.end){syncClock(true);persist(st.g)}
 stop();clearQueue();st.calc=null;st.branch=null;st.infinite=false;st.record=null;st.hint=false;resetBoard();close()
}
function setH(h,i=h.length-1){st.h=h;st.cursor=i;st.calc=null;resetBoard()}
function orient(s=cfg.me){
 st.flip=s===-1
 if(st.g&&st.view==='play'&&st.g.mode==='local'&&!st.g.paired&&pr.auto)st.flip=here().p.s<0
}
function openGame(g,keep=false){
 leave(keep);st.view='play'
 if(g.paired&&!keep&&!g.end){g={...g,paired:false};toast('Партия продолжена за одной доской.')}
 st.g=g;setH(replay(g.initial,g.steps));orient(g.me)
 if(g.clock.base&&!g.end)g.clock.start=Date.now()
 draw();if(!g.end){persist(g);bot()}
}
function newGame(){
 leave();st.view='play';st.g=null;setH(replay(cfg.initial));orient();draw()
 try{localStorage.setItem('rechess.active','')}catch{}
}
function configuredGame(){
 let [base,inc]=cfg.control==='custom'?[60*cfg.minutes+cfg.seconds,cfg.bonus]:cfg.control.split(':').map(Number)
 if(cfg.control==='custom'&&!base)return toast('Задайте начальное время больше нуля.')
 const me=cfg.me||Math.random()<.5&&1||-1
 const g=fresh({...cfg,me,base,inc})
 if(g.end)return toast('В исходной позиции партия уже завершена.')
 return g
}
function start(){
 const g=configuredGame()
 if(!g)return
 openGame(g);sound('start')
 if(innerWidth<=910)stage.scrollIntoView({block:'start'})
}
function finish(e,redraw=true,remote=false){
 const g=st.g;if(!g||g.end)return
 if(link&&redraw&&!remote)link.send({type:e.why==='agreement'?'accept':e.why,ply:g.steps.length})
 syncClock(true);stop();close();g.end=e;clearQueue();resetBoard();st.cursor=endAt();persist(g)
 if(redraw){sound('finish');draw()}
}
function expire(){
 const g=st.g
 if(st.view!=='play'||!g||g.end||!g.clock.base||!g.clock.start)return false
 const s=st.h.at(-1).p.s
 if(g.paired&&s!==g.me)return false
 if(clockAt(g.clock,s)[sideIndex(s)]<=0){finish({w:-s,why:'timeout'});return true}
 return false
}
function tick(){
 const g=st.g
 if(expire()||st.view!=='play'||!g||g.end||!g.clock.base||st.cursor!==endAt())return
 const t=clockAt(g.clock,here().p.s)
 for(const c of document.querySelectorAll('[data-clock]')){
  const ms=t[sideIndex(+c.dataset.clock)],v=timeText(ms)
  if(c.lastChild.textContent!==v)c.lastChild.textContent=v
  c.classList.toggle('low',ms<=10000)
 }
}
setInterval(tick,100)
function play(m,how=true,peerTime=null){
 const g=st.g
 if(!g||g.end||expire())return
 const prev=st.h.at(-1),next=advance(st.h,m),s=prev.p.s
 const clock=tickMove(g.clock,s)
 if(g.paired&&s!==g.me&&clock.base){
  if(!Number.isFinite(peerTime)||peerTime<=0||peerTime>(clock.base+(g.steps.length+1)*clock.inc)*1000)throw Error('Некорректное время хода.')
  clock.left[sideIndex(s)]=peerTime;clock.start=Date.now()
 }
 if(g.clock.base&&!clock.left[sideIndex(s)]){finish({w:-s,why:'timeout'});return}
 g.clock=clock;g.steps.push(next.code);g.times.push(clock.left.slice());st.h.push(next);st.cursor=endAt()
 if(g.paired&&s===g.me){offered=false;link?.send({type:'move',ply:g.steps.length-1,code:next.code,left:clock.left[sideIndex(s)]})}
 if(pr.auto&&g.mode==='local'&&!g.paired)st.flip=next.p.s<0
 if(next.end)finish(next.end,false);else persist(g)
 sound(next.end?.why==='mutual'?'mutual':next.m.p===K?'rebirth':Math.abs(next.take)===K?'king':next.end?'finish':next.take?'take':'move')
 // When the reply triggers our immediate premove, avoid displaying a
 // transient position between the two moves. This also keeps a held
 // piece on its projected square when another premove is in the queue.
 if(!g.end&&separateSide(g)&&next.p.s===g.me&&st.pre.length&&!pr.preDelay)return runPre()
 draw(how)
 if(g.end){if(innerWidth<=910)toast(verdict(g.end)+' · '+reasons[g.end.why]);return}
 if(phase(next.p)!=='-'&&innerWidth<=910)toast('Посмертный ход · создайте угрозу, заберите короля или коронуйте пешку')
 if(separateSide(g)&&next.p.s===g.me&&st.pre.length)return runPre()
 bot()
}
const workerOpts=(keys,o={})=>({depth:pr.depth,time:pr.time,hash:pr.hash,threads:pr.threads,keys,...o})
function bot(){
 const g=st.g,p=st.h.at(-1).p
 if(st.view!=='play'||!g||g.end||g.mode!=='bot'||p.s===g.me||st.busy)return
 const ticket=++job,l=strength(eloOf(g)),left=g.clock.base?clockAt(g.clock,p.s)[sideIndex(p.s)]:1e8
 const began=Date.now()
 st.busy=true;drawPanel()
 run(p,workerOpts(st.h.map(x=>x.key),{depth:Math.min(l.depth,pr.depth),time:Math.min(l.time,pr.time,Math.max(20,left*.12)),nodes:l.nodes,pv:l.pv})).then(r=>{
  if(!r||ticket!==job)return
  const chosen=botMove(r,l)
  if(!chosen){st.busy=false;draw();toast('У бота нет ходов. Автоматического пата нет.');return}
  thinkTimer=setTimeout(()=>{
   if(ticket!==job)return
   st.busy=false
   if(promotion)close()
   play(chosen.code)
  },Math.max(0,Math.min(390+l.time*.55,2500,left*.06)-(Date.now()-began)))
 }).catch(e=>{if(ticket===job){st.busy=false;draw();showError(e)}})
}
function pickPromotion(options,how){
 if(st.view==='play'&&how!=='pre'){
  if(st.g&&here().p.s!==st.g.me&&separateSide(st.g))return tryMove(options[0],how)
  if(pr.autoQueen&&!options.some(m=>m.p===K))return tryMove(options.find(m=>m.p===5),how)
 }
 promotion={options,how,p:here().p}
 const s=st.view==='play'&&st.g?.mode==='bot'?st.g.me:here().p.s
 modal('Превращение пешки','<div class="row promote">'+options.map(m=>btn('promote:'+m.p,piece(m.p*s,pr.set),'','','aria-label="'+['','','Конь','Слон','Ладья','Ферзь','Король'][m.p]+'"')).join('')+'</div>'+(options.some(m=>m.p===K)?'<p class="note">Коронация вернёт вашего короля.</p>':''))
}
function inputSide(){
 const p=here().p,g=st.g
 if(st.view==='editor'||locked||here().end)return 0
 if(st.view==='learn')return st.solved?0:p.s
 if(st.view==='analysis')return p.s
 if(!g)return cfg.mode==='local'||!cfg.me||cfg.me===p.s?p.s:0
 if(g.end||st.cursor!==endAt()||g.paired&&!link)return 0
 if(separateSide(g))return pr.premove||p.s===g.me?g.me:0
 return p.s
}
function tryMove(m,how){
 if(st.view==='learn')return learnMove(m,how)
 if(st.view==='analysis')return branch(m,how)
 if(!st.g){
  if(cfg.mode==='bot'&&!cfg.me){cfg.me=here().p.s;start();cfg.me=0}
  else start()
  if(!st.g)return
 }
 if(separateSide(st.g)&&here().p.s!==st.g.me){
  if(pr.premove&&enqueue(here().p,st.g.me,st.pre,m))draw()
  return
 }
 if(how!=='pre'&&st.pre.length)clearQueue()
 play(m,how)
}
function showMeter(value){
 $('#meter').hidden=st.view!=='analysis'
 $('#meter').classList.toggle('rev',st.flip)
 $('#meter div').style.height=density(value??0)+'%'
 const label=$('#positionScore')
 if(label)label.textContent=score(value)
 $('#meter').title=score(value)
}
function recommendations(){
 if(st.view==='learn'&&st.hint&&!st.solved){
  const code=task()[3].split(' ')[st.cursor]
  if(code)return [[index(code.slice(0,2)),index(code.slice(2,4)),'#177c59']]
 }
 if(st.view!=='analysis')return []
 const a=st.record?.review?.[st.cursor],r=st.calc?.lines||(!st.branch&&a?.lines)||[]
 return r.slice(0,Math.min(pr.pv,3)).map((t,i)=>[index(t.code.slice(0,2)),index(t.code.slice(2,4)),['#108c65','#b68124','#3788d0'][i]])
}
function draw(animate=false,keepForm=false){
 $('#head').innerHTML=header(st.view,pr)
 const separate=['history','stats'].includes(st.view)
 stage.hidden=aside.hidden=separate;page.hidden=!separate
 if(separate)return drawRecords()
 const editor=st.view==='editor',p=editor?st.ed.p:here().p,s=st.flip?-1:1
 $('#app').classList.toggle('tall',st.view==='analysis'||editor)
 if(st.view==='play'){
  const g=st.g||cfg,clock=st.g?.clock
  let t=clock?(st.cursor===endAt()?clockAt(clock,st.h.at(-1).p.s):st.g.times[st.cursor-1]||[clock.base*1000,clock.base*1000]):null
  const base=clock?clock.base:cfg.control==='custom'?cfg.minutes*60+cfg.seconds:+cfg.control.split(':')[0]
  const info=(c,below)=>player(g.mode==='bot'&&!g.me?{...g,me:1}:g,c,pr,st.h.slice(0,st.cursor+1),below,c===p.s,st.g&&!st.g.end&&st.cursor===endAt(),base?t?.[sideIndex(c)]??base*1000:null)
  $('#top').innerHTML=info(-s,false);$('#bottom').innerHTML=info(s,true)
 }else{
  $('#top').innerHTML='<h2><span class="disc '+(p.s===-1?'black':'')+'"></span>'+(p.s===1?'Ход белых':'Ход чёрных')+'</h2><div class="row">'+(st.view==='analysis'?'<b id="positionScore"></b>':'')+tools()+'</div>'
  $('#bottom').innerHTML='<small>'+(phase(p)==='-'?'Rechess':phase(p)==='both'?'Оба короля отсутствуют':'Посмертная фаза')+'</small>'+btn('rules','Правила игры','book','link')
 }
 renderBoard({p,flip:st.flip,editor,prefs:pr,side:inputSide(),last:editor?null:here().m,pre:st.pre.slice(),signature:st.pre.map(m=>m.a+'-'+m.b).join(','),arrows:recommendations(),onMove:tryMove,onPromotion:pickPromotion,cancelPre,onEdit:(i,v)=>{place(st.ed,i,v);draw()},moveEdit:(a,b)=>{const t=st.ed.p.b[a];place(st.ed,a,0);place(st.ed,b,t);draw()}},animate)
 const rev=st.branch?null:st.record?.review
 const best=st.calc?.lines[0]
 showMeter(best?best.score*p.s:point(rev,st.cursor))
 if(!keepForm)drawPanel()
}
function drawPanel(){
 aside.innerHTML=st.view==='editor'?editorPanel(st.ed,pr):st.view==='learn'?lessonView(st):st.view==='analysis'?panel(st,pr):st.g?gamePanel(st.g,st.h,st.cursor,st.busy,!!link,st.pre):setup(cfg,pr,st.custom)
 const cur=$('.moves .current'),box=$('.moves')
 if(cur)box.scrollTop=cur.offsetTop-box.offsetTop-box.clientHeight/2+18
}
async function drawRecords(){
 const id=++refreshId
 const items=await all().catch(e=>{dbError(e);return []})
 if(id!==refreshId||page.hidden)return
 records=items;page.innerHTML=st.view==='history'?archive(records,storageError):profile(records)
}
function navigate(v){
 if(v===st.view)return
 if(link&&st.g?.paired&&!st.g.end)return toast('Сначала завершите партию на двух устройствах.')
 if(v==='play'){
  if(st.g)return openGame(st.g)
  return newGame()
 }
 if(v==='analysis'){const current=st.view==='editor'?clean(st.ed):here().p;return openAnalysis(null,current)}
 if(v==='editor')return edit()
 if(v==='learn')return learn(st.book,st.lesson)
 leave();st.view=v;draw()
}
function edit(p=null){
 leave();st.view='editor';if(p)st.ed=createEditor(p);setH([seed(st.ed.p)]);st.flip=false;draw()
}
function learn(book,i){
 leave();st.view='learn';st.book=book;st.lesson=i;st.solved=false;st.hint=false
 setH(replay(task()[1]));st.flip=here().p.s===-1;draw()
}
function learnMove(m,how){
 const line=task()[3].split(' ')
 if(uci(m)!==line[st.cursor]){sound('error');toast('Попробуйте другой ход. Можно включить подсказку.');draw();return}
 const add=(code,anim)=>{
  st.h.push(advance(st.h,code));st.cursor++;st.solved=st.cursor===line.length;st.hint=false
  sound(st.solved?'finish':'move');draw(anim)
 }
 locked=st.cursor+1<line.length;add(m,how)
 if(!st.solved)thinkTimer=setTimeout(()=>{locked=false;add(line[st.cursor],true)},540)
}
function openAnalysis(record=null,p=parse()){
 leave();st.view='analysis';st.record=record
 setH(record?replay(record.initial,record.steps):[seed(p)],record?.review?.length?1:0)
 st.flip=record?.mode==='bot'&&record.me<0;draw()
 if(record&&!record.review&&record.steps.length)scan()
 else if(!record||!record.steps.length)evaluateNow()
}
function goto(i){
 if(!['play','analysis'].includes(st.view)||i<0||i>endAt())return
 const seek=st.view==='analysis'&&st.progress===null&&(!st.record||!!st.branch)
 if(seek)stop()
 st.cursor=i;st.calc=null;clearQueue();resetBoard();draw()
 if(seek&&!here().end)evaluateNow()
}
function branch(m,how=true){
 stop()
 if(!st.branch&&st.record)st.branch={h:st.h,i:st.cursor}
 const h=st.h.slice(0,st.cursor+1);h.push(advance(h,m));setH(h);draw(how)
 if(!here().end)evaluateNow()
}
function showCalc(r){
 st.calc=r
 if($('#result'))$('#result').innerHTML=calcHTML(r,here().p,pr)
 showMeter(r.lines[0]?r.lines[0].score*here().p.s:null);drawArrows(recommendations())
}
async function evaluateNow(){
 stop();if(here().end)return
 const id=job;st.busy=true;st.calc=null;drawPanel()
 try{
  const opts=workerOpts(st.h.slice(0,st.cursor+1).map(x=>x.key),{pv:pr.pv})
  if(st.infinite)Object.assign(opts,{depth:128,time:Infinity})
  const r=await run(here().p,opts,v=>{if(id===job)showCalc(v)})
  if(id!==job||!r)return
  st.busy=false;showCalc(r);drawPanel()
 }catch(e){if(id===job){stop();draw();showError(e)}}
}
async function scan(){
 stop()
 const id=job,h=st.h,g=st.record,samples=[]
 let common=Infinity;st.infinite=false
 st.progress=0;st.busy=true;drawPanel()
 try{
  for(let i=1;i<h.length;i++){
   const p=h[i-1].p,keys=h.slice(0,i).map(x=>x.key)
   const row=[]
   const r=await run(p,workerOpts(keys,{time:Math.min(st.quick?350:30000,pr.time),depth:Math.min(st.quick?4:16,pr.depth),full:true}),v=>{
    if(id===job&&v.depth<=common)row[v.depth]=classify(p,h[i],v,h[i].end)
   })
   if(!r||id!==job)return
   common=Math.min(common,r.depth)
   if(!row[common])row[common]=classify(p,h[i],r,h[i].end)
   samples.push(row)
   st.progress=i
   if($('#progress')){$('#progress').value=i;$('#progressLabel').textContent=`Разобрано ${i} из ${endAt()} ходов · ${metrics(r)}`}
  }
  // Use one completed iteration for the entire graph. Before and after a
  // move are exact alternatives of the same search, including zero scores.
  const rev=samples.map(row=>row[common])
  g.review=rev;if(st.g?.id===g.id)st.g.review=rev
  st.busy=false;st.progress=null;st.calc=null;st.cursor=1;persist(g);draw()
 }catch(e){if(id===job){stop();draw();showError(e)}}
}
function fromLine(code){
 if(st.record?.review?.length&&!st.branch&&!st.calc){
  const old=st.cursor;st.branch={h:st.h,i:old}
  st.cursor=Math.max(0,old-1)
 }
 const m=findMove(here().p,code);if(m)branch(m)
}
function revert(){
 const {h,i}=st.branch;stop();st.branch=null;setH(h,i);draw()
}
function critical(){
 const list=st.record.review.map((a,i)=>[a,i+1]).filter(([a])=>['Great','Brilliant','Mistake','Blunder','Missed Win'].includes(a.grade)||a.tags.length)
 if(!list.length)return toast('Критических моментов на этой глубине не найдено.')
 goto((list.find(([,i])=>i>st.cursor)||list[0])[1])
}
function selectCustom(p){
 const f=fen(p);st.custom=f;cfg.initial=f;newGame()
}
function updateElo(el,commit=false){
 const raw=el.valueAsNumber
 if(!commit&&(!Number.isFinite(raw)||raw<400||raw>2800))return
 const elo=Math.max(400,Math.min(2800,Math.round(Number.isFinite(raw)?raw:cfg.elo)))
 cfg.elo=elo;cfg.level=nearestLevel(elo)
 for(const input of document.querySelectorAll('[data-change="botElo"]'))if(commit||input!==el)input.value=elo
 draw(false,true)
}
document.addEventListener('input',e=>{
 if(e.target.dataset.change==='botElo')updateElo(e.target)
})
function change(el){
 const k=el.dataset.change
 if(!k)return
 if(k==='botElo')return updateElo(el,true)
 let v=el.type==='checkbox'?el.checked:el.value
 if(el.type==='number'||el.type==='range')v=+el.value||0
 if(el.type==='number'){v=Math.min(+el.max,Math.max(+el.min,Math.round(v)));el.value=v}
 if(Object.hasOwn(pr,k)){
  pr[k]=typeof pr[k]==='number'?+v:v;savePrefs()
  if(k==='volume'||k==='sound')sound('move')
  if(k==='premove'&&!v){clearQueue();resetBoard()}
  if(k==='auto'&&st.g?.mode==='local'&&v)orient()
  draw();return
 }
 const q=st.ed.p
 if(k==='timeControl')cfg.control=v
 else if(['minutes','seconds','bonus'].includes(k))cfg[k]=v
 else if(k==='startpos'){
  el.value=cfg.initial===START?'0':'1'
  if(+v===2)return edit()
  if(+v===3)return modal('Начальная позиция','<div class="stack"><p>Вставьте FEN или R-FEN.</p><input id="customFen" placeholder="FEN" aria-label="FEN">'+btn('useFen','Применить','','primary')+'</div>')
  cfg.initial=+v===1?st.custom:START;setH(replay(cfg.initial))
 }else if(k==='turn'){q.s=+v;q.ep=-1}
 else if(k==='ep')q.ep=index(v)
 else if(k==='phase')setPhase(st.ed,v)
 else if(k.startsWith('castle'))q.c=validRights({...q,c:v?q.c+k.at(-1):q.c.replace(k.at(-1),'')})
 else if(k==='quick')st.quick=!!+v
 draw()
}
function settingsDialog(){modal('Настройки',settings(pr))}
function exportOne(g){download('Rechess-'+g.id+'.rpgn',encode(g))}
async function offerBotDraw(){
 const g=st.g,position=here()
 if(st.busy||position.p.s!==g.me){toast('Предложить ничью можно в свой ход.');return}
 modal('Предложение ничьей','<p>Бот оценивает позицию…</p>')
 const id=++job
 try{
  const r=await run(position.p,workerOpts(st.h.map(t=>t.key),{depth:Math.min(4,pr.depth),time:Math.min(640,pr.time)}))
  if(id!==job||!r||!dialog.open||st.g!==g||position!==here()||expire())return
  const best=r.lines[0]
  if(best&&(best.score>=300||best.score===0&&best.terminal))finish({w:0,why:'agreement'})
  else {close();toast('Бот отклонил предложение ничьей.')}
 }catch(e){close();showError(e)}
}
async function actions(op){
 if(!op)return
 audio()
 const [o,x]=op.split(':'),i=+x,g=st.g,rec=records[i]
 if(nav.some(([k])=>k===o))return navigate(o)
 switch(o){
 case 'ok':close();break
 case 'settings':settingsDialog();break
 case 'sound':pr.sound=!pr.sound;savePrefs();audio();sound('move');draw();break
 case 'rules':modal('Правила Rechess',rules());break
 case 'method':modal('Как устроен разбор',method());break
 case 'learnStart':learn(0,0);break
 case 'fullscreen':
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
  else toast('Браузер не разрешает полноэкранный режим.')
  break
 case 'flip':st.flip=!st.flip;draw();break
 case 'promote':{const c=promotion;promotion=null;close();if(c&&here().p===c.p)tryMove(c.options.find(m=>m.p===i),c.how);break}
 case 'mode':cfg.mode=x;draw();break
 case 'side':cfg.me=i;orient();draw();break
 case 'level':cfg.level=i;cfg.elo=ratings[i];cfg.customBot=false;draw();break
 case 'customBot':cfg.customBot=!cfg.customBot
  if(!cfg.customBot)cfg.elo=ratings[cfg.level]
  draw();break
 case 'start':start();break
 case 'host':await connectPair(true);break
 case 'join':await connectPair(false);break
 case 'connectPair':await answerPair();break
 case 'copyPair':{
  const area=$('#pairCode')
  area.select()
  try{await navigator.clipboard.writeText(area.value)}catch{if(!document.execCommand('copy'))return toast('Скопируйте выделенный код.')}
  $('[data-op="copyPair"]').textContent='Код скопирован';break
 }
 case 'oneBoard':openGame({...g,paired:false});break
 case 'unqueue':cancelPre(i);break
 case 'new':newGame();break
 case 'useFen':{const p=parse($('#customFen').value);if(phase(p)==='both')throw Error('Нужен хотя бы один король');selectCustom(p);break}
 case 'goto':goto(i);break
 case 'resign':confirmAction('Сдать партию?',color(separateSide(g)?g.me:here().p.s)+' признают поражение.','giveup','Сдаться');break
 case 'giveup':if(!expire())finish({w:separateSide(g)?-g.me:-here().p.s,why:'resign'});break
 case 'draw':
  if(g.mode==='bot')return offerBotDraw()
  if(g.paired){offered=true;link?.send({type:'offer',ply:g.steps.length});return toast('Ничья предложена.')}
  modal('Предложение ничьей','<div class="stack"><p>'+color(here().p.s)+' предлагают ничью. Передайте устройство сопернику.</p><div class="row equal">'+btn('ok','Отклонить')+btn('accept','Принять','','primary')+'</div></div>');break
 case 'accept':if(!expire())finish({w:0,why:'agreement'});break
 case 'rematch':openGame(fresh({...g,...g.clock,me:-g.me}));sound('start');break
 case 'review':openAnalysis(g);break
 case 'grades':modal('Качество ходов','<div class="stack">'+[1,-1].map(s=>'<h3>'+color(s)+'</h3>'+distribution(sideReviews(st.h,st.record.review,s))).join('')+btn('method','Методика','book')+'</div>');break
 case 'critical':critical();break
 case 'stop':st.infinite=false;stop();draw();break
 case 'return':revert();break
 case 'line':fromLine(x);break
 case 'scan':scan();break
 case 'infinite':st.infinite=true;evaluateNow();break
 case 'eval':st.infinite=false;evaluateNow();break
 case 'editHere':edit(here().p);break
 case 'brush':st.ed.brush=i;drawPanel();break
 case 'empty':st.ed=createEditor(parse('8/8/8/8/8/8/8/8 w'));draw();break
 case 'reset':st.ed=createEditor();draw();break
 case 'apply':st.ed=createEditor(parse($('#fen').value,true));draw();break
 case 'copy':{
  const input=$('#fen');input.select()
  try{await navigator.clipboard.writeText(input.value);toast('FEN скопирован')}catch{if(document.execCommand('copy'))toast('FEN скопирован');else toast('Скопируйте выделенный FEN.')}
  break
 }
 case 'fromEditor':selectCustom(clean(st.ed));break
 case 'evalEditor':openAnalysis(null,clean(st.ed));break
 case 'book':learn(i,0);break
 case 'lesson':learn(st.book,i);break
 case 'again':learn(st.book,st.lesson);break
 case 'hint':st.hint=!st.hint;draw();break
 case 'continue':openGame(rec);break
 case 'open':openAnalysis(rec);break
 case 'remove':confirmAction('Удалить партию?','Запись и результаты анализа будут удалены с этого устройства.','delete:'+i,'Удалить');break
 case 'delete':await remove(rec.id);if(g?.id===rec.id)st.g=null;close();draw();break
 case 'export':exportOne(rec);break
 case 'backup':download('Rechess-backup.json',JSON.stringify({version:1,games:records}));break
 case 'upload':$('#upload').click();break
 case 'resume':openGame(g);break
 }
}
document.addEventListener('click',e=>{
 const op=e.target.closest('[data-op]')?.dataset.op
 if(op)actions(op).catch(showError)
 if(e.target.closest('#plot')){
  const rect=$('#plot').getBoundingClientRect()
  goto(Math.round((e.clientX-rect.left)/rect.width*endAt()))
 }
})
document.addEventListener('pointerdown',audio,{passive:true})
document.addEventListener('change',async e=>{
 try{
  if(e.target.id==='upload'){
   const file=e.target.files[0];e.target.value=''
   if(!file)return
   const batch=decode(await file.text()),used=new Set(records.map(r=>r.id)),items=[]
   for(const g of batch){
    if(used.has(g.id)){
     const old=records.find(r=>r.id===g.id)
     if(old&&old.initial===g.initial&&old.steps.join()===g.steps.join()&&old.end?.why===g.end?.why&&(!g.review||old.review))continue
     g.id=uid()
    }
    used.add(g.id);items.push(g)
   }
   if(items.length)await restore(items)
   toast('Импортировано партий — '+items.length);draw();return
  }
  change(e.target)
 }catch(err){showError(err)}
})
dialog.addEventListener('cancel',()=>{close();cancelPre()})
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&st.pre.length)cancelPre()
 if(dialog.open||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return
 if(e.key==='Escape')cancel()
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();goto(st.cursor+(e.key==='ArrowLeft'?-1:1))}
 if(e.code==='KeyF'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!page.hidden)actions('flip')
})
addEventListener('pagehide',()=>{
 dropLink();closePair()
 if(st.view==='play'&&st.g&&!st.g.end){syncClock(true);persist(st.g)}
 stop()
})
addEventListener('pageshow',e=>{if(e.persisted&&st.view==='play'&&st.g)openGame(st.g)})
applyTheme();draw()
all().then(items=>{
 let active=null
 try{active=localStorage.getItem('rechess.active')}catch{}
 const g=items.find(g=>!g.end&&(active===null||g.id===active))
 if(g&&st.view==='play'&&!st.g&&!dialog.open)openGame(g)
}).catch(dbError)
if('serviceWorker'in navigator&&location.hostname!=='127.0.0.1'&&location.hostname!=='localhost')navigator.serviceWorker.register('./sw.js').catch(()=>{})
