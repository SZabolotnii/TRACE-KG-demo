// Same decision as neo4j/decision.cypher, with Cypher's three-valued logic. null means "not recorded".
const not = v => v === null ? null : !v
const or = (a, b) => a === true || b === true ? true : a === null || b === null ? null : false
const more = (a, b) => a === null || b === null ? null : a > b
function decide({valid, verified, amount, balance}) {
  if (or(not(valid), more(amount, balance)) === true) return 'BLOCKED'
  if (valid === null || amount === null || balance === null || verified !== true) return 'UNKNOWN'
  return 'ELIGIBLE'
}
// The common shortcut: test only for explicit failures. NULL falls through to ELSE.
function decideNaive({valid, verified, amount, balance}) {
  if (or(not(valid), more(amount, balance)) === true) return 'BLOCKED'
  if (not(verified) === true) return 'UNKNOWN'
  return 'ELIGIBLE'
}
if (typeof module !== 'undefined') module.exports = {decide, decideNaive}
