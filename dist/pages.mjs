import {icon} from './graphics.mjs'
import {king,color} from './moves.mjs'
import {replay,reasons,result} from './core.mjs'
import {btn,tool,hero,botTitle,nameFor,tc,verdict,tags} from './ui.mjs'
import {lessons,puzzles} from './lessons.mjs'
import {mean,pct} from './classify.mjs'
import {distribution} from './review.mjs'
export function archive(games,error){
 const bar=`<div class="spread"><h1>История партий</h1><div class="row wrap">${btn('upload','Импорт','load')}${btn('backup','Резервная копия','save','',games.length?'':'disabled')}</div></div>`
 return bar+`<p><small>${error?'Хранилище недоступно.':'Партии хранятся в этом браузере. Перед очисткой данных скачайте резервную копию.'}</small></p><div class="records">`+(games.map((g,i)=>`<div class="record"><div><b>${nameFor(g,1)} — ${nameFor(g,-1)}</b> · ${tc(g.clock)}<small>${new Date(g.date).toLocaleString('ru')} · Ходов сторон — ${g.steps.length}${g.review?' · Есть разбор':''}</small></div><div>${g.end?result(g.end.w)+'<small>'+reasons[g.end.why]+'</small>':'Не завершена'}</div><div class="row">${g.end?btn('open:'+i,'Разбор','chart'):btn('continue:'+i,'Продолжить','play')}${tool('export:'+i,'Экспорт R-PGN','save')}${tool('remove:'+i,'Удалить','trash')}</div></div>`).join('')||empty('Здесь появятся ваши партии.','history'))+'</div>'
}
const empty=(t,i)=>'<div class="empty">'+icon(i,42)+'<p>'+t+'</p>'+btn('play','Играть','swords','primary')+'</div>'
export function profile(records){
 const games=records.filter(g=>g.end),rev=[]
 const title='<h1>Статистика</h1>'
 if(!games.length)return title+empty('Завершите первую партию, чтобы увидеть результаты.','stats')
 let win=0,loss=0,saved=0,rebirth=0,after=0
 const by=new Map()
 for(const g of games){
  const h=replay(g.initial,g.steps),s=g.mode==='bot'?g.me:1,score=g.end.w*s
  if(score>0)win++;if(score<0)loss++
  if(g.mode==='bot'){
   const label=botTitle(g),count=by.get(label)||[0,0,0]
   count[1-score]++;by.set(label,count)
  }
  if(score>=0&&h.some(t=>king(t.p,s)<0))saved++
  let chain=false
  for(let i=1;i<h.length;i++){
   if(h[i-1].p.s!==s)continue
   const t=h[i]
   if(t.tags.includes('Rebirth'))rebirth++
   if(t.tags.includes('Afterlife')&&!chain)after++
   chain=t.tags.includes('Afterlife')
   if(g.review?.[i-1])rev.push(g.review[i-1])
  }
 }
 const n=games.length
 return `<div class="stack">${title}<small>Завершённые партии на этом устройстве. В играх вдвоём учитываются результаты первого игрока (белые).</small><div class="kpis">${[[n,'Партий'],[win,'Побед'],[loss,'Поражений'],[n-win-loss,'Ничьих'],[pct(mean(rev.map(v=>v.acc))),'Точность'],[rebirth,'Коронаций'],[after,'Посмертных серий'],[saved,'Спасённых партий'],[rev.filter(x=>x.grade==='Brilliant').length,'Гениальных ходов'],[rev.filter(x=>x.grade==='Great').length,'Отличных ходов']].map(([v,n])=>'<div><b>'+v+'</b><small>'+n+'</small></div>').join('')}</div><h3>Игра против ботов</h3>${[...by].map(([label,[a,b,c]])=>a+b+c?'<div class="spread"><b>'+label+'</b><span>Победы '+a+' · Ничьи '+b+' · Поражения '+c+'</span></div>':'').join('')||'<small>Партий с ботами пока нет.</small>'}<h3>Качество ходов</h3>${distribution(rev)||'<small>Для оценки точности запустите разбор завершённой партии.</small>'}${btn('history','История партий','history')}</div>`
}
export function lessonView(st){
 const a=st.book?puzzles:lessons,n=st.lesson,t=a[n],last=n===a.length-1
 const code=t[3].split(' ')[st.cursor]
 return hero(st.book?'Задачи':'Обучение',`<small style="color:#e5dcff">${st.book?'Задача':'Урок'} ${n+1} из ${a.length}</small>`)+`<div class="body lesson">
 <div class="modes">${btn('book:0','Уроки','learn',!st.book?'chosen':'')}${btn('book:1','Задачи','bolt',st.book?'chosen':'')}</div>
 <div class="steps">${a.map((_,i)=>btn('lesson:'+i,i+1,'',i===n?'choice':'')).join('')}</div>
 <h2>${t[0]}</h2><p>${t[2]}</p>
 ${st.solved?'<div class="note"><b class="good">Верно!</b><p>'+t[4]+'</p></div>':st.hint&&code?'<div class="note">Ход '+code.slice(0,2)+'–'+code.slice(2,4)+(code[4]?' с коронацией':'')+'</div>':'<small>Сделайте ход на доске. Соперник ответит автоматически.</small>'}
 <div class="row equal">${btn('again','Заново','flip')}${!st.solved?btn('hint',st.hint?'Скрыть':'Подсказка','help'):''}</div>
 ${st.solved?last?st.book?btn('play','Играть','swords','primary'):btn('book:1','К задачам','bolt','primary'):btn('lesson:'+(n+1),'Дальше','play','primary'):''}</div>`
}
export function rules(){return `<div class="stack"><p>Короля можно взять. Шах сообщает об угрозе, и вы вправе её игнорировать. Короли могут стоять рядом. Разрешены ходы из-под связки и рокировка через атакованные поля.</p>
 <h3>После потери короля</h3><p>Заберите второго короля для ничьей. Чтобы продолжить, угрожайте ему после каждого своего хода или превратите пешку в нового короля. Иной ход или отсутствие хода у стороны без короля означает поражение.</p>
 <p>При взятии короля с одновременной коронацией посмертный ход получает соперник. Новый король не может рокироваться.</p>
 <p>Мата и пата нет. Если все доступные поля под боем, ходить всё равно можно. Третье повторение и 50 ходов без взятия или хода пешкой дают ничью.</p>
 <h3>Управление</h3><p>Нажмите на фигуру и клетку или перетащите фигуру. Правой кнопкой рисуйте стрелки и круги. Shift и Ctrl меняют цвет. Пока соперник думает, можно сделать несколько премувов. Фигуры показывают будущую расстановку. Нажмите номер, чтобы убрать один ход. Правая кнопка или Esc отменяют очередь. Если ход невозможен, вся очередь сбрасывается. Клавиша F переворачивает доску.</p>
 ${btn('learnStart','Пройти обучение','learn','primary')}${btn('method','Документация','book')}</div>`}
export function method(){return `<div class="stack"><p>Rechess оценивает каждый допустимый ход одним локальным движком на общей глубине. Оценка +1 соответствует примерно пешке преимущества белых.</p><p>Точность зависит от потери ожидаемого результата относительно лучшего варианта. Классификатор ходов калибровался на 192 завершённых партиях ботов. Рейтинг силы ботов вычислен отдельно по 160 партиям. При другом времени поиска оценки могут измениться.</p><p>Гениальный ход требует подтверждённого выигрыша с принятой жертвой. Метки игровых событий считаются отдельно. Дебютная база Rechess пока отсутствует.</p><a href="./guide.html" target="_blank" rel="noopener">Правила, формулы и источники</a>${btn('ok','Закрыть','','primary')}</div>`}
