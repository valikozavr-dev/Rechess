import {phase,san} from './core.mjs'
import {captured,moveBoard,king,threat,K,sq,uci} from './moves.mjs'
import {lineText} from './engine.mjs'
import {values} from './evaluate.mjs'
const sigmoid=x=>1/(1+Math.exp(-x))
export const clip=x=>Math.min(1,Math.max(0,x))
export function model(raw,al=false,terminal){
 if(Math.abs(raw)>29000)return {win:+(raw>0),draw:0,ep:+(raw>0)}
 if(terminal&&raw===0)return {win:0,draw:1,ep:.5}
 const x=Math.max(-12,Math.min(12,raw/100))
 const draw=sigmoid(2.15302-.1452*Math.abs(x)-2.15991*al),win=(1-draw)*sigmoid(.18423*x)
 return {win,draw,ep:win+.5*draw}
}
export function classify(p,step,r,after){
 const best=r.lines[0],played=r.lines.find(l=>l.code===step.code)
 if(!played||!best)throw Error('Движок не нашёл ход из записи')
 const estimate=x=>model(x.score,phase(p)!=='-',x.terminal)
 const a=estimate(best),b=estimate(played)
 const loss=Math.max(0,a.ep-b.ep),top=best.code===played.code,ties=r.lines.filter(l=>a.ep-estimate(l).ep<.006).length
 const second=r.lines[1],gap=second?a.ep-estimate(second).ep:0
 const acc=100*Math.exp(-loss/.058),m=played.pv[0],reply=played.pv[1],q=step.p
 const give=reply?Math.abs(captured(q,reply)):0,take=Math.abs(captured(p,m))
 const forcedWin=played.score>29000
 const sac=!!reply&&reply.b===m.b&&give!==K&&values[give]-values[take]>=200
 const kingSac=give===K&&!threat(p)&&top&&played.score>=0&&(forcedWin||played.terminal&&played.score===0&&gap>=.04)
 const complex=r.lines.length>=4&&ties<=2
 const saved=second&&second.score < -29000&&played.score>=0
 const tags=[...step.tags]
 if(kingSac)tags.push('King Sacrifice')
 let grade
 if(top&&complex&&gap>.015&&(sac||kingSac)&&forcedWin&&played.pv.length>=3)grade='Brilliant'
 else if(top&&ties===1&&second&&(saved||gap>=.055&&complex&&played.score>=0))grade='Great'
 else if(top||best.score===played.score)grade='Best'
 else if(best.score>29000&&played.score<29000)grade='Missed Win'
 else if(loss<.002)grade='Excellent'
 else if(loss<.006)grade='Good'
 else if(loss<.014)grade='Inaccuracy'
 else if(loss<.035)grade='Mistake'
 else grade='Blunder'
 const move=san(p,best.pv[0]),answer=reply?san(q,reply):'',note=[]
 if(step.end?.why==='failed')note.push('После хода у вас нет короля и нет угрозы чужому. Посмертная фаза заканчивается поражением.')
 else if(step.end?.why==='mutual')note.push('Оба короля взяты. Это ничья.')
 else if(m.p===K)note.push(take===K?'Коронация передаёт сопернику право на посмертный ход.':'Коронация возвращает короля и снимает обязанность угрожать каждый ход.')
 else if(take===K)note.push(step.end?.why==='empty'?'У соперника не осталось фигур для ответа.':'Взятие короля оставляет сопернику посмертный ход.')
 else if(give===K)note.push(kingSac?'Жертва короля оправдана расчётом продолжения после '+answer+'.':'После '+answer+' ваш король будет взят. Понадобится посмертный ответ.')
 else if(king(p)<0&&threat(q))note.push('Ход сохраняет угрозу королю на '+sq(king(q))+' и продлевает игру.')
 else if(sac&&forcedWin)note.push('После принятия жертвы ходом '+answer+' движок видит выигрыш.')
 else if(give&&loss>.002)note.push('Ответ '+answer+' позволяет сопернику забрать '+['','пешку','коня','слона','ладью','ферзя','короля'][give]+' на '+sq(reply.b)+'.')
 else if(threat(q))note.push('Создана угроза королю на '+sq(king(q))+'.')
 if(grade==='Missed Win')note.push('Вариант '+move+' ведёт к победе в пределах расчёта.')
 else if(saved)note.push('Только этот ход избегает найденного движком поражения.')
 else if(!top&&loss>.0001)note.push('Ход '+move+' сильнее. Потеря ожидаемого результата составила '+(100*loss).toFixed(1)+' п. п.')
 else if(!note.length)note.push((ties===1?'Лучший найденный ход.':'Сопоставимых ходов в позиции — '+ties+'.')+(answer?' Сильный ответ соперника — '+answer+'.':''))
 return {grade,tags,acc,loss,depth:r.depth,nodes:r.nodes,ms:r.ms,before:best.score*p.s,after:(after?.w!=null&&['empty','failed','mutual','repeat','fifty'].includes(after.why)?after.w*30000:played.score*p.s),lines:r.lines.slice(0,5).map(x=>lineText(p,x)),note:note.join(' '),chance:{best:a,played:b}}
}
export const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null
export function sideReviews(h,r,s){return (r||[]).filter((_,i)=>h[i].p.s===s)}
export const pct=n=>n==null?'—':n.toFixed(1)+'%'
