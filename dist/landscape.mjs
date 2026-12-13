// Render a small, deterministic pixel illustration at native integer coordinates.
export function landscape(){
 let seed=1833,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let s='<svg viewBox="0 0 240 82" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#372561"/><stop offset=".52" stop-color="#ac77e6"/><stop offset=".8" stop-color="#f6acd6"/><stop offset="1" stop-color="#9a69d2"/></linearGradient><linearGradient id="veil"><stop stop-color="#211736" stop-opacity=".95"/><stop offset=".52" stop-color="#29203f" stop-opacity=".57"/><stop offset=".79" stop-color="#302547" stop-opacity="0"/></linearGradient></defs>'
 function box(x,y,w,h,c){s+='<path fill="'+c+'" d="M'+Math.round(x)+' '+Math.round(y)+'h'+Math.round(w)+'v'+Math.round(h)+'h-'+Math.round(w)+'z"/>'}
 box(0,0,240,82,'url(#sky)')
 for(let i=0;i<110;i++){
  let x=rand()*240,y=rand()*38
  box(x,y,1,1,rand()<.7?'#c099ee':'#fff2ed')
  if(i%16===0){box(x-1,y,3,1,'#f2d8ff');box(x,y-1,1,3,'#f2d8ff')}
 }
 for(let r of [18,16,14])for(let y=-r;y<=r;y++){
  let x=Math.round(Math.sqrt(r*r-y*y))
  box(173-x,25+y,2*x,1,r===14?'#fff3dc':r===16?'#ffdbec55':'#ffdbec28')
 }
 for(let i=0;i<20;i++){
  let x=80+rand()*165,y=25+rand()*25
  for(let j=0;j<7;j++)box(x+rand()*28,y-rand()*4,3+rand()*14,1+rand()*2,'#ffd5ee4a')
 }
 function hill(points,col,noisy){
  for(let j=1;j<points.length;j++){
   const [x,y]=points[j-1],[a,b]=points[j]
   for(let i=x;i<a;i+=2){
    let v=y+(b-y)*(i-x)/(a-x)+(rand()-.5)*noisy
    box(i,v,2,84-v,col)
   }
  }
 }
 hill([[0,32],[72,50],[102,34],[116,46],[123,41],[133,51],[142,48],[156,57],[182,43],[198,53],[224,34],[240,45]],'#8e64c1',4)
 hill([[0,32],[52,40],[88,50],[108,47],[120,57],[132,54],[154,63],[168,57],[196,66],[220,49],[240,40]],'#614792',4)
 hill([[0,53],[50,56],[86,50],[110,62],[130,60],[150,68],[164,65],[190,70],[240,45]],'#483475',3)
 function tree(x,y,h,c){
  box(x,y-h,1,h,c)
  for(let i=2;i<h;i+=2){
   const w=Math.round(i*.25*rand()+i*.06)
   box(x-w,y-h+i,2*w+1,2,c)
  }
 }
 for(let i=0;i<46;i++)tree(80+rand()*160,70,3+rand()*12,'#493674')
 hill([[0,50],[32,66],[90,68],[120,73],[148,70],[156,64],[166,63],[172,55],[186,53],[204,54],[218,61],[238,71],[240,70]],'#261c46',3)
 for(let i=0;i<40;i++){
  let x=159+rand()*54
  box(x,61+Math.abs(x-188)*.29,rand()*3,rand()*10,'#3d2b60')
 }
 function tower(x,y,w,h,roof,c,light,flag=false){
  box(x,y,w,h,c);box(x,y,2,h,light)
  box(x-1,y,w+2,2,c)
  if(roof){
   const mid=x+Math.floor(w/2)
   box(mid,y-roof-4,1,5,c)
   if(flag){box(mid+1,y-roof-4,5,2,'#eed1ff');box(mid+5,y-roof-3,4,2,'#e1abfc')}
   for(let i=0;i<roof;i++){
    let j=Math.floor((1+w/2)*Math.pow(i/roof,1.5))
    box(mid-j,y-roof+i,2*j+1,1,c)
    if(j>1)box(mid-j,y-roof+i,1,1,light)
   }
  }else for(let j=0;j<w;j+=3)box(x+j,y-2,2,3,c)
  for(let i=2;i<w-1;i+=3)for(let j=4;j<h-2;j+=5)
   if(rand()<.73)box(x+i,y+j,1,2,rand()<.62?'#ffc584':'#a076d9')
 }
 tower(177,34,7,23,11,'#503377','#8356a0');tower(200,29,6,29,11,'#51387c','#80569f')
 tower(184,31,17,25,0,'#412962','#6d4493')
 tower(187,22,9,34,12,'#2b1b4d','#7353a4',true)
 tower(171,43,7,15,10,'#312050','#784f98')
 tower(204,38,7,20,11,'#352351','#7951a1')
 tower(180,37,10,20,9,'#271c47','#654890')
 tower(196,34,7,24,15,'#2e1f50','#79519e')
 tower(176,48,29,9,0,'#211944','#422b6c')
 tower(189,43,7,14,10,'#211944','#684395')
 tower(166,49,5,13,7,'#2a1a49','#644890')
 for(let i=0;i<13;i++)tree(207+rand()*33,67,8+rand()*15,'#251941')
 for(let i=0;i<10;i++)tree(127+rand()*42,77,5+rand()*12,'#251941')
 hill([[0,71],[98,63],[136,79],[154,80],[168,76],[188,81],[218,70],[240,56]],'#19142f',3)
 for(let i=0;i<13;i++)tree(214+rand()*30,82,13+rand()*Math.max(15,i*3.1),'#19142f')
 for(let i=0;i<16;i++)tree(84+rand()*49,79,10+rand()*16,'#211939')
 for(let [x,y] of [[149,28],[152,23],[143,26],[163,34]]){box(x,y,1,1,'#352454');box(x-1,y-1,1,1,'#352454');box(x+1,y-1,2,1,'#352454')}
 box(0,0,240,82,'url(#veil)')
 return s+'</svg>'
}
