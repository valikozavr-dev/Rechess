import test from 'node:test'
import assert from 'node:assert/strict'
import {replay,parse,fen,key,clockAt,tickMove,START} from '../dist/core.mjs'
import {king,threat,moves,findMove,index} from '../dist/moves.mjs'
const play=(f,...list)=>replay(f,list).at(-1)
const check=(name,fn)=>test(name,()=>assert.ok(fn()))
check('Начальная позиция',()=>moves(parse()).length===20&&fen(parse(),false)===START)
check('Игнорирование угрозы',()=>threat(play('4r2k/8/8/8/8/8/P7/4K3 w','a2a3').p,1))
check('Соседние короли и выход под удар',()=>threat(play('8/8/8/8/8/4k3/8/4K3 w','e1e2').p))
check('Связка',()=>threat(play('4r2k/8/8/8/8/8/4B3/4K3 w','e2b5').p,1))
const cross='4k3/8/8/8/8/8/8/r3K2R b'
const duel='4k2R/8/8/8/8/8/8/r3K3 b'
check('Король взят, партия идёт',()=>!play(cross,'a1e1').end)
check('Взаимное взятие',()=>play(duel,'a1e1','h8e8').end.why==='mutual')
check('Встречная угроза',()=>play('4k3/7R/8/8/8/8/8/r3K3 w','h7h8').tags.includes('Countermate'))
check('После взятия нет ходов',()=>play('8/8/8/8/8/8/4k3/4K3 w','e1e2').end.why==='empty')
check('Посмертная угроза',()=>play(cross,'a1e1','h1h8').tags.includes('Afterlife'))
check('Нет угрозы',()=>play(cross,'a1e1','h1h7').end.w===-1)
check('Вечная угроза',()=>play('4k2R/8/8/8/8/8/8/8 b',...Array(2).fill(['e8e7','h8h7','e7e8','h7h8']).flat()).tags.includes('Perpetual'))
check('Коронация и повторная коронация',()=>king(play('7k/PP6/8/8/8/8/8/r7 w','a7a8k','a1a8','b7b8k').p,1)===57)
check('Одновременный захват и коронация',()=>{let x=play('1k6/P7/8/8/8/8/7p/8 w','a7b8k');return !x.end&&king(x.p)<0&&king(x.p,1)===57&&findMove(x.p,'h2h1k')})
check('Ничья при выборе ферзя',()=>play('1k6/P7/8/8/8/8/7p/8 w','a7b8q').end.why==='mutual')
check('При живом короле 4 превращения',()=>moves(parse('4k3/P7/8/8/8/8/8/7K w'),48).length===4)
check('Рокировка под шахом через атаку',()=>play('4rr1k/8/8/8/8/8/8/4K2R w K','e1g1').p.b[5]===4)
check('Нет рокировки после ухода ладьи',()=>!play('7k/8/8/8/8/8/8/4K2R w K','h1h2').p.c)
check('На проходе',()=>!play(START,'e2e4','a7a6','e4e5','d7d5','e5d6').p.b[index('d5')])
check('Повторение',()=>play(START,...Array(2).fill(['b1c3','b8c6','c3b1','c6b8']).flat()).end.why==='repeat')
check('Правило 50 ходов',()=>play('k7/8/8/8/8/8/8/7K w - - 99 51','h1h2').end.why==='fifty')
check('Часы',()=>{const c=tickMove({base:60,inc:2,left:[60000,60000],start:1000},1,4500);return c.left[0]===58500&&clockAt(c,-1,6500)[1]===58000&&clockAt(c,-1,67000)[1]===0})
check('FEN без короля',()=>key(parse(fen(parse('k7/5P2/8/8/8/8/8/8 w'))))===key(parse('k7/5P2/8/8/8/8/8/8 w')))
