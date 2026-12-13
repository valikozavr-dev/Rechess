// The outer two settings extrapolate beyond the rated opponents.
export const ratings=[400,1050,1320,1600,1790,2110,2800]
const limits=[
 // depth, ms, nodes, candidates (0 = all), chance of sampling, temperature, jitter
 [1,90,180,0,1,490,180],
 [1,100,320,0,.93,185,65],
 [2,240,650,0,.78,80,35],
 [3,500,1800,12,.65,42,20],
 [5,1100,6200,6,.34,15,8],
 [8,3500,24000,2,.04,4,2],
 [14,8000,800000,1,0,1,0]
]
export function eloOf(g){return Number.isInteger(g.elo)&&g.elo>=400&&g.elo<=2800?g.elo:ratings[g.level]}
export function nearestLevel(elo){
 let n=1
 for(let i=2;i<=5;i++)if(Math.abs(elo-ratings[i])<Math.abs(elo-ratings[n]))n=i
 return n
}
export function strength(elo){
 const e=Math.max(400,Math.min(2800,Math.round(elo)))
 let i=1
 while(ratings[i]<e)i++
 const t=(e-ratings[i-1])/(ratings[i]-ratings[i-1])
 const [depth,time,nodes,pv,rate,noise,jitter]=limits[i].map((hi,k)=>{
  const lo=limits[i-1][k]
  if(t===0)return lo
  if(t===1)return hi
  if(k===3&&lo===0)return 0
  if(k===2||k===5)return lo*Math.pow(hi/lo,t)
  return lo+(hi-lo)*t
 })
 return {depth:Math.round(depth),time:Math.round(time),nodes:Math.round(nodes),pv:Math.round(pv),rate,noise,jitter}
}
export const presets=[null,...ratings.slice(1,6).map(strength)]
