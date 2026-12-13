import {search} from './engine.mjs'
self.onmessage=({data:{p,opts}})=>{
 const result=search(p,opts,x=>postMessage({x}))
 postMessage({result})
}
