// Prints docs/gate.js results in cypher-shell's plain format, to diff against neo4j/gate.cypher.
const {decide, decideNaive} = require('../docs/gate.js')
const show = v => v === null ? 'NULL' : `"${v}"`
console.log('valid, verified, amount, safe, shortcut')
for (const valid of [true, false, null]) for (const verified of [true, false, null]) for (const amount of [60, 150]) {
  const f = {valid, verified, amount, balance: 100}
  console.log(`${show(valid)}, ${show(verified)}, ${amount}, "${decide(f)}", "${decideNaive(f)}"`)
}
