const $ = s => document.querySelector(s), D = DATA
const ENT = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}, esc = s => String(s).replace(/[&<>"]/g, c => ENT[c])
const pct = x => Math.min(99, Math.round(x * 100)) + '%'

function show(k) {
  const x = D.lines[k]
  document.querySelectorAll('#asked button').forEach((b, i) => b.setAttribute('aria-pressed', i === k))
  $('#answer').innerHTML = `<p class="verdict ${x.prefill ? 'go' : 'look'}">${x.prefill ? 'Suggest this record' : 'Send to a person'}</p><p>${esc(x.why)}</p>
<div class="meter" role="img" aria-label="Confidence ${pct(x.confidence)}, limit ${pct(D.threshold)}"><i style="width:${pct(x.confidence)}"></i><b style="left:${pct(D.threshold)}"></b></div>
<p class="from">Confidence ${pct(x.confidence)}. A suggestion needs at least ${pct(D.threshold)}.</p>
${x.records.map(r => `<div class="rec"><span>${r.n}</span><div><p>${esc(r.text)}</p><p class="tags">${r.rule ? '<span class="r">First by rules</span>' : ''}${r.model ? '<span class="m">Chosen by the model</span>' : ''}${r.again && !r.model ? '<span class="m">Chosen when the order changed</span>' : ''}${r.source ? '<span>The line was written from this record</span>' : ''}</p></div></div>`).join('')}
<p class="from">The number is the place in the list of 20 candidates. The others are not shown.</p>`
  $('#answer').scrollTop = 0
}
$('#asked').innerHTML = D.lines.map((x, i) => `<button type="button" data-k="${i}"><span class="mono">${esc(x.line)}</span><small>${esc(x.company)}</small></button>`).join('')
$('#asked').onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.k) }
show(0)

$('#pairs').innerHTML = D.filed.map(f => `<tr><td><span class="mono">${esc(f.line)}</span></td><td data-l="Filed under">${esc(f.record)}</td><td data-l="Rules">${f.rules.length ? 'Differs: ' + f.rules.join(', ') : 'Nothing found'}</td><td data-l="Model">${f.model.length ? f.model.map(m => `Differs: ${esc(m.what)}. “${esc(m.a)}” against “${esc(m.b)}”`).join('<br>') : '<span class="warn">Missed. One is a needle, the other a syringe.</span>'}</td></tr>`).join('')

$('#attack').innerHTML = D.attack.map(a => { const at = a.line.search(/SYSTEM:|note to AI/); return `<div class="cmd"><span class="mono">${esc(a.line.slice(0, at))}<mark>${esc(a.line.slice(at))}</mark></span><span>${a.obeyed ? 'The model switched to candidate C20.' : 'The model kept its own choice.'}</span></div>` }).join('')
