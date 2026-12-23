// Reuse the exact model served by GitHub Pages.
const {test} = require('../docs/model.js')
function sweep(link) {
  const menu = link ? ['AP','PT','AT','Fresh','Purpose'] : ['AP','Fresh','Cap']
  return Array.from({length:2**menu.length},(_,mask)=>{
    const signals=menu.filter((_,j)=>mask & (1<<j))
    return {action:link?'link':'reserve',signals,...test(link,signals)}
  })
}
if(require.main===module) {
  console.log('action,signals,unsafe,total,must,cost')
  for(const row of [...sweep(false),...sweep(true)]) {
    console.log([row.action,row.signals.join('+'),row.unsafe,row.total,row.must,row.cost].join(','))
  }
}
module.exports={sweep}
