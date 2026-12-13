import {icon} from './graphics.mjs'
import {color,king,findMove} from './moves.mjs'
import {phase} from './core.mjs'
import {botTitle,btn,tool,table,historyNav,grades,tags,engineControls,esc,sel} from './ui.mjs'
import {mean,pct,sideReviews} from './classify.mjs'
import {lineText} from './engine.mjs'
export const score=x=>x==null?'—':Math.abs(x)>29000?x>0?'1–0':'0–1':(x>0?'+':'')+(x/100).toFixed(2)
export const density=x=>50+49*Math.tanh(x/560)
export function metrics(r){return r?`Глубина ${r.depth} · ${r.nodes.toLocaleString('ru')} поз. · ${Math.round(r.nodes*1000/Math.max(.1,r.ms)).toLocaleString('ru')} поз/с`:''}
export function point(rev,i){
 return i?rev?.[i-1]?.after:rev?.[0]?.before
}
function graph(rev,i){
 const values=Array.from({length:rev.length+1},(_,n)=>point(rev,n)),points=values.map((v,n)=>n*400/rev.length+','+(100-density(v))).join(' ')
 return `<div class="plot" id="plot" title="Выберите момент партии"><svg viewBox="0 0 400 100" preserveAspectRatio="none"><polygon points="0,100 ${points} 400,100" fill="#eae5f7"/><path d="M0 50H400" stroke="#917da9" stroke-dasharray="4 4"/><polyline points="${points}" stroke="#a584ed" stroke-width="2" fill="none"/><path d="M${400*i/rev.length} 0v100" stroke="#ea883d" stroke-width="3"/></svg></div>`
}
export function distribution(rev){
 const count=Math.max(1,rev.length)
 return Object.entries(grades).map(([k,[name,sign]])=>[k,name,sign,rev.filter(v=>v.grade===k).length]).filter(x=>x[3]).map(([k,t,a,n])=>`<div class="mini"><span class="${k}">${t} ${a}</span><i style="width:${n/count*41}%"></i><b>${n}</b></div>`).join('')
}
export function variations(lines,limit){
 return lines.slice(0,limit).map(l=>`<button data-op="line:${l.code}" class="variation" title="Разыграть ход"><b>${score(l.score)}</b><span>${esc(l.text)}</span></button>`).join('')
}
export function panel(st,pr){
 const {record:g,h,cursor:i,progress:progress,branch,calc:calc,quick:quick,busy}=st,n=h.length-1,p=h[i].p,review=g?.review,summary=review?.length&&!branch,graded=summary&&i?review[i-1]:null
 const lines=calc?.lines.map(l=>lineText(p,l))||[]
 const position=phase(p)!=='-'?'<div class="tag">'+icon('Afterlife',17)+' '+(phase(p)==='w'?'Белые без короля':phase(p)==='b'?'Чёрные без короля':'Оба короля взяты')+'</div>':''
 let html=`<div class="body analysis"><div class="spread"><h2>${branch?'Вариант':g?'Разбор партии':'Анализ позиции'}</h2>${tool('settings','Настройки поиска','slide')}</div>${position}`
 if(g?.mode==='bot')html+='<small>'+botTitle(g)+' · '+color(-g.me)+'</small>'
 if(summary){
  html+=`<div class="spread">${[1,-1].map(s=>`<span>${color(s)} <b>${pct(mean(sideReviews(h,review,s).map(x=>x.acc)))}</b></span>`).join('')}</div>`+graph(review,i)
  if(graded){
   const a=graded
   html+=`<div class="spread"><b class="${a.grade}">${h[i].name} ${grades[a.grade][1]} · ${grades[a.grade][0]}</b><b>${score(a.after)}</b></div>
   ${a.tags.length?'<div class="row wrap">'+tags(a.tags)+'</div>':''}
   <p class="note">${esc(a.note)}</p><small>Лучшие варианты до ${h[i].name} · глубина ${a.depth}</small>
   <div class="stack">${variations(a.lines,pr.pv)}</div>`
  }
  html+=`<div class="row equal">${btn('critical','Ключевой момент','bolt')}${btn('grades','Качество','stats')}</div>`
 }
 if(n)html+=table(h,i,summary?review:null)+historyNav(i,n)
 if(branch)html+=btn('return','К партии','undo')
 if(!summary){
  html+=`<div id="result" class="stack">${calcHTML(calc,p,pr)}${h[i].end?'<b>Вариант завершён</b>':''}</div>`
 }
 if(busy){
  html+=`<div class="stack"><small id="progressLabel">${progress===null?(st.infinite?'Бесконечный анализ…':'Поиск…'):'Разобрано '+progress+' из '+n+' ходов'}</small><progress id="progress" ${progress===null?'':'value="'+progress+'" max="'+n+'"'}></progress>${btn('stop','Остановить','close')}</div>`
  if(!summary&&progress===null&&!st.infinite)html+=btn('infinite','Бесконечный анализ','play')
 }else{
  if(g&&!branch&&n)html+=`<div class="row">${sel('quick',[[1,'Быстрый'],[0,'Глубокий']],+quick,'','Режим анализа')}${btn('scan',summary?'Пересчитать':'Разобрать','chart','primary','style="flex:1"')}</div>`
  if(!summary&&!h[i].end)html+=btn('eval','Оценить позицию','chart','primary')+btn('infinite','Бесконечный анализ','play')
 }
 if(!summary)html+='<small>Передвигайте фигуры, чтобы проверить продолжение. Оценки указаны за белых.</small>'
 html+=`<details><summary>Параметры поиска</summary><div class="stack">${engineControls(pr)}<small>Быстрый разбор ограничен глубиной 4 и 350 мс на позицию. Глубокий использует заданные пределы.</small></div></details><div class="row equal">${btn('editHere','В редактор','pen')}${btn('method','Методика','book')}</div></div>`
 return html
}
export function calcHTML(r,p,pr){
 return r?`<small>${metrics(r)} · ${r.wasm?'WASM':'JS'}</small>${variations(r.lines.map(x=>lineText(p,x)),pr.pv)}`:''
}
