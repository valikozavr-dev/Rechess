// Original inline vector artwork. Each piece uses a common 64-unit grid.
const paths={
 play:'M6 4l14 8L6 20z',
 swords:'M3 3l4 1 12 12-3 3L4 7zM14 20l6-6m-2 4 4 4M14.5 7.5 18 4l3-1-1 4-3 3M8.5 13.5 5 17l2 2 4-4M4 14l6 6m-4-2-4 4',
 chart:'M3 3v17h18M6 14l5-5 4 3 6-8',
 pen:'M14 5l5 5M4 16 17 3q1.4-1.4 2.8 0L21 4.2q1.4 1.4 0 2.8L8 20l-5 1z',
 learn:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 10v6',
 history:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
 stats:'M4 20v-7h3v7zM10.5 20V4h3v16zM17 20V9h3v11z',
 volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
 settings:'M10 2h4l.7 2.6 2 .9 2.3-1.2 2.8 3.1-1.5 2.3.5 1.9L23 13l-1 3.8-2.8.1-1.3 1.6.2 2.3-3.7 1.6-1.7-2H11l-1.7 2-3.7-1.6.3-2.6-1.4-1.4-2.6-.1L1 13l2.4-1.5.4-1.9L2.4 7.5 5 4.4l2.5 1 1.9-.8zM15.7 12a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01',
 bot:'M12 3v4m-2-4h2M6 7h12q3 0 3 3v7q0 3-3 3H6q-3 0-3-3v-7q0-3 3-3zM8 12v3m8-3v3M1 12v3m22-3v3',
 users:'M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 20q0-5 7-5t7 5M16 4q7 3 0 8M18 15q5 1 5 5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 board:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
 book:'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-4-2-10 1v14',
 flip:'M4 10a8 8 0 0 1 14-3l2 2M20 4v5h-5M20 14a8 8 0 0 1-14 3l-2-2M4 20v-5h5',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 close:'M5 5l14 14M5 19 19 5',down:'M6 9l6 6 6-6',back:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',first:'M17 6l-6 6 6 6M6 5v14',last:'M7 6l6 6-6 6M18 5v14',
 flag:'M5 21V4q4-2 8 0t7 0v10q-4 2-7 0t-8 0',equal:'M5 9h14M5 15h14',
 plus:'M12 5v14M5 12h14',check:'M4 12l5 5L20 6',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 save:'M4 15v6h16v-6M12 3v13m-5-5 5 5 5-5',load:'M4 15v6h16v-6M12 16V3M7 8l5-5 5 5',
 slide:'M3 8h4m4 0h10M3 16h10m4 0h4M7 5h4v6H7zM13 13h4v6h-4z',
 Rebirth:'M4 15 2 7l6 4 4-8 4 8 6-4-2 8M5 19h14',
 Countermate:'M2 7h17m-4-4 4 4-4 4M22 17H5m4-4-4 4 4 4',
 Afterlife:'M4 21V10a8 8 0 1 1 16 0v11l-4-3-4 3-4-3zM9 9v3m6-3v3',
 'King Sacrifice':'M12 3v5m-3-3h6M3 8l3 9h12l3-9-5 4-4-4-4 4zM6 21h12M20 2 4 22',
 Perpetual:'M12 12C22-3 27 27 12 12S-3 27 12 12Z',
 'Mutual Death':'M4 20 20 4M4 4l16 16M3 14v7h7M14 3h7v7',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 neutral:'M3 17V7h18v10zM2 20h20',bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
 copy:'M8 8h13v13H8zM16 5V3H3v13h2',undo:'M3 11h12a5 5 0 0 1 0 10h-3M8 6l-5 5 5 5',
 shield:'M12 2 3 6v5q0 6 9 11 9-5 9-11V6zM8 12l3 3 5-6',
 dice:'M8 2l13 5-5 15-14-6zM9 7h.01M12 12h.01M15 17h.01'
}
export const icon=(n,size=20)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'
export const brand='<svg viewBox="0 0 56 56" width="47" height="47" fill="currentColor"><path d="M27 3 22 13 8 27l2 8 9-1 9-8c2 10-12 9-13 19h27c11-23-9-26-9-36l-5 6Z"/><path d="M8 19C-3 39 12 54 32 52 19 58 0 50 0 34q0-9 8-15M39 8q19 6 14 26c-1-15-10-16-14-26M10 6l1.8 5.2L17 13l-5.2 1.8L10 20l-1.8-5.2L3 13l5.2-1.8Z"/><path d="m19 22 5-3-2 4zM32 21q12 9 3 20 4-11-3-20" fill="#211633"/></svg>'
const body=[
 '',
 'M16 55v-3q0-4 5-7c4-2 5-7 5-12l-4-2v-4l4-1a9 9 0 1 1 12 0l4 1v4l-4 2c0 5 1 10 5 12q5 3 5 7v3Z',
 'M12 54v-5c1-7 15-11 16-21l-8 5-3 6-7-1-3-6L21 14l4-2 1-8 8 7 7-3-1 6c13 5 17 20 14 36v4Z',
 'M12 54v-5c9-1 13-5 14-11l-5-2v-4c-11-10 2-16 8-23a4 4 0 1 1 6 0l5 5-8 10 11-7q8 8 0 15v4l-5 2c1 6 5 10 14 11v5Z',
 'M11 55v-6l5-3 3-5V25l-6-5V8h8v7h7V8h8v7h7V8h8v12l-6 5v16l3 5 5 3v6Z',
 'M11 54v-5l5-4 2-8L8 15l13 12L19 11l9 15 4-18 5 18 9-15-2 16 13-12-11 22 2 8 5 4v5Z',
 'M13 54v-5l4-5v-7C-1 19 16 12 26 21q0-6 6-9 6 3 6 9c10-9 27-2 9 16v7l4 5v5Z'
]
const detail=['','M23 31h18M21 46h22','M32 16C49 25 30 37 24 43M21 21l4-2-2 3zM12 32l1-1M15 48h36','M22 32h20M25 37h14M17 49h30','M15 21h34M20 26h24M20 41h24M16 46h32M12 50h40','M18 37q14-5 28 0M18 41q14-5 28 0M16 46q16-6 32 0M13 50q19-6 38 0','M26 21l6 12 6-12M17 37q15-6 30 0M18 43q14-6 28 0M15 48q17-7 34 0']
const modern=['','M16 54l10-21a12 12 0 1 1 12 0l10 21Z','M10 54l19-26-13 7-8-6L28 8l7 6 6-3 12 43Z','M12 54l11-18-8-11L32 4l7 9-9 14 13-10 6 8-8 11 11 18Z','M13 54l6-29-6-3V8h9v9h6V8h8v9h6V8h9v14l-6 3 6 29Z','M14 54 7 12l15 16L32 6l10 22 15-16-7 42Z','M14 54l4-17L9 19l15 4 8-8 8 8 15-4-9 18 4 17Z']
const cache={}
export function piece(value,set='classic'){
 const t=Math.abs(value),dark=value<0,m=set==='modern',k=set+value
 if(cache[k])return cache[k]
 const ink='#191622',fill=dark?ink:'#fffef9',line=dark?'#ede8fb':ink
 let art='<g stroke="'+ink+'" fill="'+fill+'" stroke-width="'+(m?3.3:2.85)+'" stroke-linejoin="round" stroke-linecap="round">'
 if(t===6)art+='<path d="M32 4v12M27 8h10" stroke-width="3.9"/>'
 art+='<path d="'+(m?modern:body)[t]+'"/>'
 if(t===5&&!m)for(const [x,y]of [[8,15],[19,11],[32,7],[46,11],[56,15]])art+='<circle cx="'+x+'" cy="'+y+'" r="3.2" stroke-width="2.3"/>'
 if(!m){
  const a=t===1?14:t===2?10:9
  art+='<path d="M'+a+' 57v-3q0-3 4-3h'+(56-2*a)+'q4 0 4 3v3z"/>'
 }
 art+='<path d="'+(m?['','M25 36h14','M25 21h3M36 24l-5 12','M24 36h16','M20 26h24','M17 39h30','M19 38h26'][t]+'M18 48h28':detail[t])+'" stroke="'+line+'" stroke-width="'+(dark?1.65:2.15)+'" fill="none"/>'
 if(!m&&dark)art+='<path d="M'+(t===1?18:14)+' 52h'+(t===1?28:36)+'" stroke="'+line+'" stroke-width="1.5"/>'
 return cache[k]='<svg viewBox="0 0 64 64" class="piece" aria-hidden="true">'+art+'</g></svg>'
}
export const face=(bot=false,n=3)=>'<span class="avatar '+(bot?'bot':'human')+'" style="--hue:'+(bot?[0,95,210,0,322,49][n]:0)+'deg">'+(bot?`<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#473879"/><path fill="#7255bc" d="M0 0h48v15L0 41z"/><path fill="#1c1631" d="M0 48V38l6-6L9 15l7-9 11-4 12 7 6 24-5 3 8 6v6"/><path fill="#bba2ff" d="m9 31 5-16 9-8 6-1 7 6-10 1-9 7z"/><path fill="#8c62ed" d="m14 19 9-10 7-3 7 6 5 20-8-12-7-4z"/><path fill="#5e3da9" d="m35 12-9 2 9 10 5 9-16 6 5 6 14-13zM11 29l3-9 9-4-6 7-3 10z"/><path fill="#0e0a20" d="M13 31l7-11 6-3 9 7 1 7-10 7h-6z"/><path fill="#ffc775" d="m15 25 6 2v4h-4l-2-3zm16 0-6 2v4h4l2-3z"/><path fill="#ffffcb" d="M16 27h3v3h-3zm10 0h3v3h-3z"/><path fill="#8358de" d="m0 43 8-8 13 6-9 2-4 5H0zm27-2 12-4 9 7v4H32z"/><path fill="#ffe29e" d="m23 40 4 3-4 4-4-4zM5 7h2v2H5zm34 11h2v2h-2z"/></svg>`:`<svg viewBox="0 0 48 48"><rect width="48" height="48" fill="#376582"/><path fill="#61abbe" d="M0 0h48v9L0 40z"/><path fill="#162641" d="M0 45l13-8-4-12 3-9L7 9l12 1L26 4l11 8 1 7 5 5-4 12 9 9v3H0Z"/><path fill="#dcecff" d="m14 24 1-7 9-7 8 3 3 8-13 9zM9 41l8-4 9 5-3 6H6zm21 2 8-4 8 9H30z"/><path fill="#7394ba" d="m13 20 12-9-5 14zm8 10 15-7 5 2-4 10-10 6-6-3zM11 44l8-4 4 4-4 4H8z"/><path fill="#fff" d="m28 29 12-5-5 11-6 3z"/><path fill="#142440" d="M14 23l12-4 14 3-13 7zM30 31l2-1-1 5-2 1zm4-2 2-1-1 5-2 1z"/><path fill="#69ebff" d="m24 22 9 1-7 2z"/><path fill="#295991" d="m20 13-6-5-8 1 3-5 10-1 5 7z"/><path fill="#8feafd" d="M4 9V5l7-4 8 2-9 2z"/></svg>`)+'</span>'
