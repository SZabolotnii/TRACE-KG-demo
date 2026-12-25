const assert = require('node:assert/strict')
const {test} = require('node:test')
const {decide, decideNaive} = require('../docs/gate.js')
const ok = {valid: true, verified: true, amount: 60, balance: 100}
test('a missing fact never gives ELIGIBLE', () => {
  for (const k of Object.keys(ok)) assert.equal(decide({...ok, [k]: null}), 'UNKNOWN')
  assert.equal(decide(ok), 'ELIGIBLE')
})
test('the shortcut lets a missing validity through', () => assert.equal(decideNaive({...ok, valid: null}), 'ELIGIBLE'))
