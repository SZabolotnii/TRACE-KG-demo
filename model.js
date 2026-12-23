const costs={AP:2,PT:3,AT:4,Fresh:2,Cap:3,Purpose:1}
function test(link,enabled){
 const worlds=Array.from({length:512},(_,w)=>{
 const [a,p,t,f,c,h,x,y,z]=Array.from({length:9},(_,i)=>(w>>i)&1)
 const s={AP:a===p,PT:p===t,AT:a===t,Fresh:f,Cap:c,Purpose:h}
 const shared=enabled.map(k=>+s[k]).join('')
 const views=[a+2*x,p+2*y,t+2*z].slice(0,link?3:2).map(v=>v+':'+shared)
 return {views,required:!!(x&&y&&f&&s.AP&&(link?z&&h&&s.PT:c))}
 })
 const required=worlds.filter(w=>w.required)
 const local=required[0].views.map((_,i)=>new Set(required.map(w=>w.views[i])))
 const allowed=worlds.filter(w=>w.views.every((v,i)=>local[i].has(v)))
 return {unsafe:allowed.length-required.length,total:allowed.length,must:required.length,cost:enabled.reduce((n,k)=>n+costs[k],0)}
}
if(typeof module!=="undefined") module.exports={test,costs}
