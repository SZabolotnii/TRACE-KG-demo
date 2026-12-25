const assert = require('node:assert/strict')
const {test} = require('node:test')
const {sweep} = require('../trust-lab/run.js')
for (const link of [false,true]) test(link?'Three-system link':'Reservation',()=>{
  const rows=sweep(link)
  assert.equal(rows.length,link?32:8)
  assert.equal(rows[0].unsafe,link?60:112)
  for(const row of rows){
    const has=k=>row.signals.includes(k)
    const connected=['AP','PT','AT'].filter(has).length>=2
    const possible=has('Fresh') && (link? connected && has('Purpose'):has('AP') && has('Cap'))
    assert.equal(row.unsafe===0,possible)
    assert.equal(row.total-row.unsafe,link?4:16)
  }
  const feasible=rows.filter(x=>!x.unsafe)
  assert.equal(feasible.length,link?4:1)
  assert.equal(Math.min(...feasible.map(x=>x.cost)),link?8:7)
})
