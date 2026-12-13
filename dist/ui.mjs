import {icon,brand,face,piece} from './graphics.mjs'
import {landscape} from './landscape.mjs'
import {K,sq,king,color,threat,moves} from './moves.mjs'
import {phase,clockAt,sideIndex,reasons,result,START,fen,validRights} from './core.mjs'
import {epChoices} from './editor.mjs'
import {ratings,eloOf} from './strength.mjs'
export const $=s=>document.querySelector(s)
export const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const btn=(op,title,ic='',cls='',attr='')=>`<button class="btn ${cls}" data-op="${op}" ${attr}>${ic?icon(ic):''}${title}</button>`
export const tool=(op,title,ic,cls='',attr='')=>btn(op,'',ic,'tool '+cls,`aria-label="${title}" title="${title}" ${attr}`)
export const toggle=(key,name,v)=>`<label class="toggle"><span>${name}</span><input type="checkbox" data-change="${key}" ${v?'checked':''}></label>`
export const sel=(key,choices,v,ic='',name='')=>`<div class="select">${ic?icon(ic):''}<select aria-label="${name||key}" data-change="${key}">${choices.map(([a,t])=>`<option value="${a}" ${String(v)===String(a)?'selected':''}>${esc(t)}</option>`).join('')}</select>${icon('down',17)}</div>`
export const field=(t,html)=>`<div class="field"><div class="label">${t}</div>${html}</div>`
export const number=(name,v,min,max,role)=>`<input type="number" aria-label="${role}" min="${min}" max="${max}" value="${v}" data-change="${name}">`
const art=landscape()
export const hero=(title,sub)=>`<div class="hero">${art}<div><h1>${title}</h1>${sub}</div></div>`
export const nav=[['play','Играть','swords'],['analysis','Анализ','chart'],['editor','Редактор','pen'],['learn','Обучение','learn'],['history','История','history'],['stats','Статистика','stats']]
export const header=(page,p)=>`<div class="bar"><button data-op="play" class="brand">${brand}<span>Rechess<small>Death is not defeat</small></span></button><nav>${nav.map(([k,t,i])=>btn(k,t,i,k===page?'active':'')).join('')}</nav><div class="actions">${tool('sound',p.sound?'Выключить звук':'Включить звук',p.sound?'volume':'mute')}${tool('settings','Настройки','settings')}</div></div>`
export const levels=['','Начальная','Лёгкая','Средняя','Сложная','Максимальная']
export const bots=['','Искра','Миро','Нокс','Вега','Оникс']
const times=[['60:0','Пуля  ·  1 мин'],['120:1','Пуля  ·  2 + 1'],['180:0','Блиц  ·  3 мин'],['180:2','Блиц  ·  3 + 2'],['300:0','Блиц  ·  5 мин'],['300:3','Блиц  ·  5 + 3'],['600:0','Рапид  ·  10 мин'],['900:10','Рапид  ·  15 + 10'],['3600:0','Классика  ·  60 мин'],['5400:30','Классика  ·  90 + 30'],['0:0','Без ограничения'],['custom','Своё время']]
export const tc=c=>c.base?((c.base%60?c.base+' с':(c.base/60)+' мин')+(c.inc?' + '+c.inc+' с':'')):'Без времени'
export function botName(g){
 return g.customBot?'Бот '+eloOf(g):bots[g.level]
}
export function botTitle(g){
 return botName(g)+(g.customBot?' Elo':' · ≈'+eloOf(g)+' Elo')
}
function botControls(cfg){
 const custom=cfg.customBot
 const heading='<span>'+(custom?'Свой бот · Elo':bots[cfg.level]+' · '+levels[cfg.level].toLowerCase())+'</span>'+btn('customBot',custom?'Уровни':'Свой бот','','link accent')
 const choices=[1,2,3,4,5].map(i=>btn('level:'+i,i+'<small>≈'+ratings[i]+'</small>','',cfg.level===i?'choice':'','aria-label="Уровень '+i+' · '+bots[i]+', около '+ratings[i]+' Elo" title="'+bots[i]+' · '+levels[i]+'"')).join('')
 const range='<div class="row eloControl"><input type="range" aria-label="Сила бота" data-change="botElo" min="400" max="2800" step="1" value="'+cfg.elo+'">'+number('botElo',cfg.elo,400,2800,'Elo бота')+'</div>'
 return field(heading,(custom?range:'<div class="levels">'+choices+'</div>')+'<small class="eloNote">Elo примерный, по партиям ботов Rechess.</small>')
}
export function setup(cfg,p,hasCustom){
 const bot=cfg.mode==='bot',c=cfg.me
 return hero('Новая партия',btn('rules','Правила игры','book','link'))+
 `<div class="body setup"><div class="modes">${btn('mode:bot','С ботом','bot',bot?'chosen':'')}${btn('mode:local','Вдвоём','users',bot?'':'chosen')}</div>
 ${bot?botControls(cfg):toggle('auto','Переворачивать после хода',p.auto)}
 ${field('Контроль времени',sel('timeControl',times,cfg.control,'clock','Контроль времени')+(cfg.control==='custom'?`<div class="row compact"><label>Минуты ${number('minutes',cfg.minutes,0,720,'Минуты')}</label><label>Секунды ${number('seconds',cfg.seconds,0,59,'Секунды')}</label><label>Бонус, с ${number('bonus',cfg.bonus,0,600,'Бонус')}</label></div>`:''))}
 ${field(bot?'Цвет фигур':'Фигуры снизу',`<div class="colors">${[[1,'Белые'],[0,'Случайно'],[-1,'Чёрные']].map(([v,n])=>btn('side:'+v,(v?piece(v*K):'<span class="split">'+piece(6)+piece(-6)+'</span>')+n,'',c===v?'choice':'')).join('')}</div>`)}
 ${field('Начальная позиция',sel('startpos',[[0,'Стандартная'],...(hasCustom?[[1,'Из редактора']]:[]),[2,'Задать в редакторе…'],[3,'Вставить FEN…']],cfg.initial===START?0:1,'board','Начальная позиция'))}
 ${btn('start',bot?'Играть':'Играть за одной доской','play','primary big')}
 ${bot?'':'<div class="row equal">'+btn('host','Создать приглашение')+btn('join','Ввести код')+'</div><small>Для игры на двух устройствах в одной сети. Цвет и время выбирает создатель приглашения.</small>'}</div>`
}
export const nameFor=(g,s)=>g.paired?(s===g.me?'Вы':'Соперник'):g.mode==='local'?(s===1?'Игрок 1':'Игрок 2'):s===g.me?'Вы':botTitle(g)
export function player(g,s,prefs,h,below,active,playing,displayTime){
 const bot=g.mode==='bot'&&s!==g.me
 const taken=h.filter(t=>t.take*s<0).map(t=>t.take).sort((a,b)=>Math.abs(a)-Math.abs(b))
 return `<div class="person">${face(bot,g.level)}<div class="who"><div>${bot?botName(g):nameFor(g,s)}${bot?'<small class="badge">'+(g.customBot?'Elo':'≈'+eloOf(g)+' Elo')+'</small>':''}</div>${taken.length?'<div class="taken">'+taken.map(v=>piece(v,prefs.set)).join('')+'</div>':'<small>'+color(s)+'</small>'}</div></div>
 <div class="row">${below?tools():''}<span data-clock="${s}" class="clock ${playing&&active?'turn':''}">${icon('clock',19)}<b>${timeText(displayTime)}</b></span></div>`
}
export const tools=()=>tool('flip','Перевернуть доску','flip')+tool('fullscreen','Полный экран','full')
export const timeText=ms=>ms==null?'∞':Math.floor(Math.ceil(ms/1000)/60).toString().padStart(2,'0')+':'+(Math.ceil(ms/1000)%60).toString().padStart(2,'0')
export const tags=items=>items.map(t=>`<span class="tag">${icon(t,16)} ${esc(t)}</span>`).join('')
export const verdict=e=>e.w===0?'Ничья':e.w>0?'Белые победили':'Чёрные победили'
export const historyNav=(cursor,n)=>`<div class="transport">${[['first','В начало',0],['back','Назад',cursor-1],['next','Вперёд',cursor+1],['last','В конец',n]].map(([i,t,k])=>tool('goto:'+k,t,i,'',k<0||k>n||k===cursor?'disabled':'')).join('')}</div>`
export function table(h,cursor,review){
 let html='',last
 for(let i=1;i<h.length;i++){
  const p=h[i-1].p,t=h[i],a=review?.[i-1]
  if(last!==p.f){
   html+=`<span>${p.f}.</span>`+(p.s<0?'<span>…</span>':'');last=p.f
  }
  html+=btn('goto:'+i,t.name+(a?'<b class="'+a.grade.split(' ')[0]+'">'+(grades[a.grade]?.[1]||'')+'</b>':t.tags.length?icon(t.tags[0],16):''),'',cursor===i?'current':'')
 }
 return '<div class="moves">'+(html||'<div class="emptyMoves">'+icon('board',36)+'<span>Здесь появятся ходы партии</span></div>')+'</div>'
}
export const grades={Brilliant:['Гениальный','!!'],Great:['Отличный','!'],Best:['Лучший','★'],Excellent:['Превосходный','✓'],Good:['Хороший',''],Book:['Дебютный',''],Inaccuracy:['Неточность','?!'],Mistake:['Ошибка','?'],Blunder:['Грубая ошибка','??'],'Missed Win':['Упущенная победа','×']}
export function gamePanel(g,h,cursor,busy,connected,pre=[]){
 const t=h[cursor],p=t.p,ph=phase(p),now=cursor===h.length-1,e=g.end,after=!e&&ph!=='-'
 let label=e?verdict(e):!now?'Просмотр партии':busy?'Бот думает…':g.paired&&!connected?'Связь прервана':(g.mode==='bot'||g.paired)&&p.s===g.me?'Ваш ход':p.s===1?'Ход белых':'Ход чёрных'
 return `<div class="body live">${e?hero(label,'<p>'+reasons[e.why]+' · '+result(e.w)+'</p>'):`<div class="spread"><h2><span class="disc ${p.s<0?'black':''}"></span> ${label}</h2>${tool('rules','Правила игры','book')}</div>`}
 ${after?`<div class="after"><b>${icon('Afterlife')} Посмертная фаза</b><p>${ph==='w'?'Белые':'Чёрные'} потеряли короля. Для продолжения нужна угроза или коронация. Взятие второго короля даёт ничью.</p></div>`:''}
 <div class="spread"><b>Ходы</b><small>${tc(g.clock)} · ${g.paired?'Два устройства':g.mode==='bot'?'С ботом':'Вдвоём'}</small></div>
 ${pre.length?'<div class="row wrap"><small>Премувы</small>'+pre.map((m,i)=>btn('unqueue:'+i,(i+1)+'. '+sq(m.a)+'–'+sq(m.b)+' ×','','subtle','title="Отменить премув"')).join('')+'</div>':''}
 ${table(h,cursor)}${historyNav(cursor,h.length-1)}
 ${t.tags.length?'<div class="row wrap">'+tags(t.tags)+'</div>':''}
 ${e?btn('review','Разбор партии','chart','primary')+'<div class="row equal">'+(g.paired?'':btn('rematch','Реванш','flip'))+btn('new','Новая игра','plus')+'</div>':g.paired&&!connected?btn('oneBoard','Продолжить за одной доской','users','primary'):!now?btn('goto:'+(h.length-1),'К текущему ходу','play','primary'):`<div class="row equal">${btn('draw','Ничья','equal','',busy?'disabled':'')}${btn('resign','Сдаться','flag')}</div>`}
 ${!e&&(!g.paired||!connected)?btn('new','Новая партия','plus','subtle'):''}</div>`
}
export function editorPanel(ed,p){
 const q=ed.p
 return `<div class="body edit"><h2>Редактор позиции</h2><div class="palette">${[1,-1].map(s=>[6,5,4,3,2,1].map(t=>btn('brush:'+t*s,piece(t*s,p.set),'',ed.brush===t*s?'choice':'','aria-label="Фигура '+t*s+'"')).join('')).join('')}</div>
 <div class="row equal">${btn('brush:0','Ластик','trash',ed.brush===0?'choice':'')}${btn('empty','Очистить')}${btn('reset','С начала')}</div>
 <small>Выберите фигуру и клетку. Перетаскивайте фигуры. Правая кнопка удаляет фигуру.</small>
 <div class="row equal">${field('Ход',sel('turn',[[1,'Белые'],[-1,'Чёрные']],q.s))}${field('На проходе',sel('ep',[['-','Нет'],...epChoices(q).map(x=>[x,x])],sq(q.ep)))}</div>
 ${field('Фаза',sel('phase',[['-','Обычная'],['w','Без белого короля'],['b','Без чёрного короля'],...(phase(q)==='both'?[['both','Нет королей']]:[])],phase(q)))}
 <div class="spread">Рокировка ${[...'KQkq'].map(v=>`<label><input type="checkbox" data-change="castle${v}" ${q.c.includes(v)?'checked':''} ${validRights({...q,c:v})?'':'disabled'}>${v}</label>`).join('')}</div>
 ${field('FEN',`<input id="fen" aria-label="FEN" value="${fen(q)}">`)}
 <div class="row equal">${btn('apply','Загрузить','load')}${btn('copy','Копировать','copy')}</div>
 ${btn('fromEditor','Играть отсюда','swords','primary')}${btn('evalEditor','Анализ позиции','chart')}</div>`
}
export function settings(p){
 return `<div class="stack">${field('Тема',sel('theme',[['dark','Тёмная'],['light','Светлая']],p.theme,'sun'))}
 ${field('Доска',sel('board',[['iris','Лаванда'],['pine','Шалфей'],['oak','Орех'],['sky','Океан'],['ash','Графит']],p.board,'board'))}
 ${field('Фигуры',sel('set',[['classic','Rechess · Классика'],['modern','Rechess · Геометрия']],p.set))}
 ${toggle('coords','Координаты',p.coords)}${toggle('hints','Подсвечивать ходы',p.hints)}${toggle('motion','Анимация ходов',p.motion)}<h3>Премувы и превращения</h3>
 ${toggle('premove','Разрешить премувы',p.premove)}${toggle('preHighlight','Подсветка премувов',p.preHighlight)}
 ${field('Задержка премува, мс',number('preDelay',p.preDelay,0,5000,'Задержка премува в миллисекундах'))}
 ${toggle('autoQueen','Всегда превращать в ферзя',p.autoQueen)}
 <small>При возможности коронации фигуру нужно выбрать вручную. Премувы доступны против бота и на двух устройствах. За одной доской они отключены. Нажмите номер, чтобы убрать один ход. Правая кнопка или Esc очищают очередь.</small>${toggle('auto','Переворот в игре вдвоём',p.auto)}
 ${toggle('sound','Звуки',p.sound)}<label class="spread">Громкость <input type="range" min="0" max="100" data-change="volume" value="${p.volume}"></label>
 <h3>Движок</h3>${engineControls(p)}${btn('ok','Готово','','primary')}</div>`
}
export function engineControls(p){
 return `<div class="row equal compact">${field('Глубина',number('depth',p.depth,1,16,'Глубина'))}${field('Время, мс',number('time',p.time,50,30000,'Время поиска'))}</div><div class="row equal compact">${field('Потоки',sel('threads',Array.from({length:Math.min(navigator.hardwareConcurrency||1,4)},(_,i)=>[i+1,i+1]),p.threads))}${field('Кеш, МБ',sel('hash',[2,4,8,16,32,64].map(v=>[v,v]),p.hash))}${field('Варианты',sel('pv',[1,2,3,4,5].map(v=>[v,v]),p.pv))}</div>`
}
