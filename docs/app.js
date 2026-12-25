{
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)]
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const money = v => '€' + v.toLocaleString('en-GB', {minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2})
const day = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'})
const segments = (box, names, pick) => {
  box.innerHTML = names.map(n => `<button type="button">${esc(n)}</button>`).join('')
  const buttons = [...box.children]
  const mark = i => buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j))
  buttons.forEach((b, i) => b.onclick = () => { mark(i); pick(i) })
  return mark
}

// Ask the graph
const dates = Object.keys(SNAP.dates).sort()
let date = dates[1], question = 0, selected = null
const mat = {}
SNAP.dates[dates[1]].nodes.forEach(n => { if (n.label === 'Material') mat[n.id] = n.props.name })
const table = (head, rows) => `<table><thead><tr>${head.map((h, i) => `<th${i === head.length - 1 ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i === r.length - 1 ? ' class="num"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
const quote = s => `<blockquote>“${esc(s.quote.replace(/^- /, ''))}”<cite>${esc(s.document.replace('DOC:', '').replace('-A1', ', amendment 1'))}</cite></blockquote>`
const offers = r => table(['Supplier', 'Contract ends', 'Price'], r.map(x => [x.supplier, day(x.contract_valid_to), money(x.unit_price)])) + r.map(x => quote(x.source)).join('')
const questions = [
  ['pump', 'Who can supply the HP-200 pump, and at what price?', offers, r => r.flatMap(x => [x.supplier_id, x.contract_id, 'MAT-001', x.source.document])],
  ['bearing', 'What is the contract price for the 6205 bearing?', offers, r => r.flatMap(x => [x.supplier_id, x.contract_id, 'MAT-002', x.source.document])],
  ['compliance', 'Which purchases had no contract, or cost more than agreed?', r =>
    `<div class="big">${money(r.off_contract_spend)} outside contracts</div>` +
    table(['Purchase', 'Problem', 'Amount'], [...r.off_contract.map(x => [`${x.supplier}, ${mat[x.material_id]}`, 'No valid contract', money(x.amount)]),
      ...r.price_deviations.map(x => [`${x.supplier}, ${mat[x.material_id]}`, `${(x.variance * 100).toFixed(1)}% above contract price`, money(x.amount)])]),
    r => [...r.off_contract, ...r.price_deviations].flatMap(x => [x.po_line, x.supplier_id, x.material_id, x.contract_id])],
  ['expiring', 'Which contracts end within 90 days, and who else could supply?', r => r.length
    ? table(['Material', 'Other supplier', 'Days left'], r.map(x => [`${x.material}, ${x.supplier}`, x.alternatives.join(', ') || 'None', x.days_left]))
    : '<div class="big">None on this date</div>', r => r.flatMap(x => [x.contract_id, x.supplier_id, x.material_id])],
  ['spend', 'How much did we spend with Müller in both ERPs?', r =>
    `<div class="big">${money(r.total_spend)}</div>` + table(['Name in the ERP', 'Order lines', 'Spend'], r.by_source_record.map(x => [`${x.name_in_source} (${x.record.replace('_', ' ').replace(':', ', ')})`, x.po_lines, money(x.spend)])),
    r => [r.supplier_id, ...r.by_source_record.map(x => x.record)]],
]
const why = a => a.verdict === 'PASS' ? ['ok', 'PASS: the agent may act', 'Every fact behind this answer is resolved and carries its source.']
  : ['wait', 'UNDETERMINED: ask a person', a.why[0].includes('G_entity_resolution')
    ? 'Nordic Bearings appears in both ERPs, but ERP B has no tax number. Nobody has confirmed yet that they are the same company.'
    : 'Iberia’s contract is cheaper, but its penalty for late delivery is only “further detailed in Annex 3”. The extractor did not guess.']
const typeNames = {Supplier: 'Supplier', SupplierRecord: 'ERP supplier record', Contract: 'Contract', PriceTerm: 'Price or clause', Material: 'Material', PurchaseOrderLine: 'Order line', Document: 'Document', Category: 'Category or plant'}
$('#types').innerHTML = Object.entries(typeNames).map(([k, v]) => `<span style="--c:var(--${k})">${v}</span>`).join('')
const radius = {Supplier: 19, Contract: 17, Material: 17, Document: 11}
const nameOf = n => n.label === 'Contract' ? n.id : n.label === 'PurchaseOrderLine' ? 'Order ' + n.id.split(':')[1] : n.label === 'PriceTerm' ? money(n.props.amount) : n.label === 'Clause' ? n.props.type.replace(/_/g, ' ') : n.label === 'Document' ? n.id.replace('DOC:', 'Document ') : n.props.name
const about = n => {
  const p = n.props
  return {Supplier: () => `one company after matching, ${p.vat ? 'tax number ' + p.vat : 'no tax number'}`, SupplierRecord: () => `as written in ${p.system.replace('_', ' ')}`,
    Contract: () => `valid ${day(p.valid_from)} to ${day(p.valid_to)}`, Material: () => n.id, PriceTerm: () => `per ${p.per_unit}, valid ${day(p.valid_from)} to ${day(p.valid_to)}. “${p.quote.replace(/^- /, '')}”`,
    Clause: () => `“${p.quote}”${p.needs_review ? ' Marked for human review.' : ''}`, PurchaseOrderLine: () => `${day(p.date)}, ${p.qty.toLocaleString('en-GB')} × ${money(p.unit_price)} = ${money(p.amount)}`,
    Document: () => p.path, Category: () => 'UNSPSC category ' + n.id, Plant: () => 'plant ' + n.id}[n.label]()
}
let lit = new Set()
function drawGraph() {
  const g = SNAP.dates[date], [key, , , ids] = questions[question], byId = new Map(g.nodes.map(n => [n.id, n]))
  lit = new Set(ids(g.answers[key].result).filter(i => i && byId.has(i)))
  const touching = new Map()
  g.edges.forEach(([a, , b]) => { for (const [x, y] of [[a, b], [b, a]]) touching.set(x, [...touching.get(x) || [], y]) })
  // Join the entities in the answer through the price terms and ERP records that connect them.
  g.nodes.forEach(n => {
    const near = (touching.get(n.id) || []).filter(i => lit.has(i)).map(i => byId.get(i).label)
    if (n.label === 'PriceTerm' && near.includes('Contract') && near.includes('Material')) lit.add(n.id)
  })
  if (question === 2 || question === 4) g.edges.forEach(([a, t, b]) => {
    if (question === 2 && t === 'ORDERED_FROM' && lit.has(a)) lit.add(b)
    if (question === 4 && t === 'ORDERED_FROM' && lit.has(b)) lit.add(a)
  })
  const at = i => SNAP.layout[i], svg = $('#net'), size = 1000 / (svg.clientWidth || 700)
  const font = Math.max(17, 13 * size)
  // Put each label below, above or beside its node, wherever it is clear of the others.
  const boxes = [], hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
  const dots = g.nodes.filter(n => lit.has(n.id)).map(n => { const [x, y] = at(n.id), r = radius[n.label] || 9; return [x - r, y - r, x + r, y + r] })
  const labels = g.nodes.filter(n => lit.has(n.id) && ['Supplier', 'Contract', 'Material'].includes(n.label)).map(n => {
    const [x, y] = at(n.id), w = nameOf(n).length * font * .56, spots = []
    for (const k of [0, 1, 2]) for (const [dx, dy] of [[0, 22 + font * .9], [0, -26], [w / 2 + 26, font * .35], [-w / 2 - 26, font * .35]])
      spots.push([Math.min(995 - w / 2, Math.max(5 + w / 2, x + dx * (1 + k * .3))), Math.min(690, Math.max(font + 4, y + dy + Math.sign(dy) * k * font * 1.1))])
    const cost = ([a, b]) => { const q = [a - w / 2, b - font * .85, a + w / 2, b + font * .25]; return 3 * boxes.filter(o => hit(q, o)).length + dots.filter(o => hit(q, o)).length }
    const [a, b] = spots.reduce((best, s) => cost(s) < cost(best) ? s : best)
    boxes.push([a - w / 2, b - font * .85, a + w / 2, b + font * .25])
    return `<text x="${a}" y="${b}" font-size="${font}">${esc(nameOf(n))}</text>`
  }).join('')
  svg.innerHTML = g.edges.map(([a, , b]) => `<line class="${lit.has(a) && lit.has(b) ? 'on' : ''}" x1="${at(a)[0]}" y1="${at(a)[1]}" x2="${at(b)[0]}" y2="${at(b)[1]}"/>`).join('') +
    g.nodes.map((n, i) => `<circle data-i="${i}" class="${lit.has(n.id) ? 'on' : ''} ${selected === n.id ? 'sel' : ''}" style="--c:var(--${n.label})" cx="${at(n.id)[0]}" cy="${at(n.id)[1]}" r="${radius[n.label] || 9}"/>`).join('') +
    labels
  all('#net circle').forEach(c => c.onclick = () => { selected = g.nodes[c.dataset.i].id; drawGraph() })
  const s = byId.get(selected)
  $('#node').innerHTML = s ? `<b>${esc(nameOf(s))}</b>: ${esc(about(s))}` : 'Select a node to see what it holds.'
}
function ask() {
  const [key, , show] = questions[question], a = SNAP.dates[date].answers[key], [cls, title, text] = why(a)
  $('#answer').innerHTML = show(a.result) + `<div class="gate"><b class="${cls}">${title}</b>${esc(text)}</div>`
  $('#cypher').textContent = SNAP.queries[a.tool].trim()
  drawGraph()
}
segments($('#dates'), dates.map(day), i => { date = dates[i]; ask() })(1)
segments($('#questions'), questions.map(q => q[1]), i => { question = i; selected = null; ask() })(0)
ask()
const resized = new ResizeObserver(drawGraph)
resized.observe($('.graph'))

// Pipeline
const now = SNAP.dates[dates[1]], count = l => now.nodes.filter(n => n.label === l).length
$('#flow').innerHTML = [[2, 'ERP exports with different columns, plus 7 contract documents'], [59, 'events in an append-only log; loading twice adds none'],
  [count('SupplierRecord'), `ERP supplier records resolved to ${count('Supplier')} companies`], [now.nodes.length, `nodes and ${now.edges.length} relationships in Neo4j, tested by 32 quality checks`], [9, 'read-only tools an agent can call over MCP']]
  .map(([n, t]) => `<li><strong>${n}</strong><span>${t}</span></li>`).join('')
const rows = (body, heads, data) => body.innerHTML = data.map(r => `<tr>${r.map((c, i) => `<td${i ? ` data-l="${heads[i]}"` : ''}>${c}</td>`).join('')}</tr>`).join('')
rows($('#pairs'), ['', 'Compared with', 'Decision', 'Reason'], [
  ['Müller Hydraulik GmbH', 'MUELLER HYDRAULIK', '<b class="ok">Same company</b>', 'The tax numbers match once spaces are removed'],
  ['Kyiv Fasteners LLC', 'TOV Kyiv Kriplennia (Kyiv Fasteners)', '<b class="ok">Same company</b>', 'Different registered names, the same tax number'],
  ['Nordic Bearings AB', 'Nordic Bearings Aktiebolag', '<b class="wait">A person decided</b>', 'No tax number in ERP B; confirmed by phone on 4 May 2026'],
  ['Alpen Lubricants GmbH', 'Alpen Logistik GmbH, also in ERP A', '<b class="stop">Kept apart</b>', 'Same street, similar name, different tax numbers']])
rows($('#skills tbody'), ['', 'In this project', 'Not yet'], [
  ['Ontology and semantic modelling', 'Ten classes, each there because a business question needs it. Exported to OWL, SKOS and SHACL.', 'No SPARQL store in use'],
  ['Neo4j and Amazon Neptune', 'Neo4j 5, run locally and on AuraDB, with the queries shown on this page.', 'Neptune: only a <a href="https://github.com/SZabolotnii/TRACE-KG-demo/blob/main/neptune/README.md">comparison plan</a>'],
  ['Structured and unstructured data', 'Two ERP schemas joined with contracts and an amendment. Each extracted term keeps its quote.', 'The extractor here is rule-based; the LLM version has only been tested with mock replies'],
  ['Data pipelines for AI agents', 'Repeatable loading, rebuild for any past date, tools over MCP, a verdict on every answer.', 'No streaming load from a live ERP'],
  ['Production readiness', '195 automated tests, run together with a Neo4j container.', 'My own project: no commercial graph in production and no load test']])

// Payment check
const TRI = [['true', true], ['false', false], ['not recorded', null]]
const cases = [['Revoked work item', {valid: false, verified: true, amount: 60}], ['Unknown supplier', {valid: true, verified: false, amount: 60}],
  ['Verified payment', {valid: true, verified: true, amount: 60}], ['Missing record', {valid: null, verified: true, amount: 60}]]
let facts
const tri = (id, label) => `<label for="${id}">${label}</label><select id="${id}">${TRI.map(([t], i) => `<option value="${i}">${t}</option>`).join('')}</select>`
$('#chain').innerHTML = [['Supplier', 'Supplier', 'supplierId', tri('verified', 'Identity verified')], ['Contract', 'Contract', '', '<p>100 units available</p>', 'C-104'],
  ['Material', 'Milestone', '', '<p>Covered by the contract</p>', 'M-8'], ['Document', 'Work item', 'itemId', tri('valid', 'Still valid')],
  ['SupplierRecord', 'Payment request', 'units', '<label for="amount">Units requested</label><input type="range" id="amount" min="10" max="150" step="10">']]
  .map(([c, name, id, control, text]) => `<div><div class="box" style="--c:${c === 'SupplierRecord' ? '#4a525b' : c === 'Document' ? '#94570a' : `var(--${c})`}">${name}<small${id ? ` id="${id}"` : ''}>${text || ''}</small></div>${control}</div>`).join('')
function pay() {
  const f = {...facts, balance: 100}, safe = decide(f), naive = decideNaive(f)
  for (const k of ['verified', 'valid']) $('#' + k).value = TRI.findIndex(t => t[1] === facts[k])
  $('#amount').value = facts.amount
  $('#supplierId').textContent = facts.verified ? 'S-17' : 'Alias 17'
  $('#itemId').textContent = facts.valid === false ? 'BOQ-3' : 'BOQ-4'
  $('#units').textContent = facts.amount + ' of 100 units'
  const cls = {BLOCKED: 'stop', UNKNOWN: 'wait', ELIGIBLE: 'ok'}
  $('#safe').textContent = safe; $('#safe').className = cls[safe]
  $('#naive').textContent = naive; $('#naive').className = naive === safe ? cls[naive] : 'stop'
  $('#safeWhy').textContent = safe === 'BLOCKED' ? (facts.valid === false ? 'A design change revoked the work item.' : 'The request is larger than the available balance.')
    : safe === 'UNKNOWN' ? (facts.valid === null ? 'Nobody recorded whether the work item is still valid.' : 'The supplier’s legal identity is not confirmed.') : 'Every fact is recorded and none forbids the payment.'
  $('#naiveWhy').textContent = naive === safe ? 'Same result in this case.' : 'Wrong: the missing value slips past both tests and the payment goes through.'
}
const markCase = segments($('#cases'), cases.map(c => c[0]), i => { facts = {...cases[i][1]}; pay() })
for (const k of ['verified', 'valid']) $('#' + k).onchange = e => { facts[k] = TRI[e.target.value][1]; markCase(-1); pay() }
$('#amount').oninput = e => { facts.amount = +e.target.value; markCase(-1); pay() }
facts = {...cases[3][1]}; markCase(3); pay()

// Trust Lab
let link = false
const signals = {AP: 'Construction and procurement mean the same record', PT: 'Procurement and the registry mean the same record', AT: 'Construction and the registry mean the same record', Fresh: 'The evidence is current', Cap: 'Funds are available', Purpose: 'Research use is allowed'}
function count512() {
  const r = test(link, all('#switches input:checked').map(x => x.value))
  $('#count').textContent = r.unsafe; $('#count').className = r.unsafe ? 'stop' : 'ok'
  $('#result').textContent = `${r.unsafe === 1 ? 'situation' : 'situations'} approved by mistake, out of ${r.total} approved. All ${r.must} that must be approved still are. Cost of sharing: ${r.cost}.`
  $('#meter i').style.width = 100 * r.unsafe / r.total + '%'
}
function setup() {
  $('#switches').innerHTML = (link ? ['AP', 'PT', 'AT', 'Fresh', 'Purpose'] : ['AP', 'Fresh', 'Cap']).map(k => `<label><input type="checkbox" id="s-${k}" value="${k}">${signals[k]}</label>`).join('')
  count512()
}
$('#switches').onchange = count512
$('#reset').onclick = () => { all('#switches input').forEach(b => b.checked = b.value !== 'AT'); count512() }
segments($('#tasks'), ['Reserve funds', 'Link records in three systems'], i => { link = !!i; setup() })(0)
setup()
}
