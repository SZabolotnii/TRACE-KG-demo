const $ = s => document.querySelector(s), D = DATA
const ENT = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}, esc = s => String(s).replace(/[&<>"]/g, c => ENT[c])
const short = c => c.replace('ORA-LAB.', ''), doc = Object.fromEntries(D.docs.map(d => [d.code, d]))
const title = d => d.title.replace(' for ORA Regulatory Laboratories', '')
const long = iso => new Date(iso + 'T12:00Z').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'})
const pdf = (code, page) => `https://www.fda.gov/media/${doc[code].media}/download#page=${page}`
const num = id => id.split('#')[1].replace(/\.text$/, '')
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`

// map of citations
const small = matchMedia('(max-width:860px)'), order = ['QM', '5.9', '5.5.1', '4.9', '4.6', '4.3', '4.14', '4.13', '4.12', '4.11'].map(c => 'ORA-LAB.' + c)
let chosen = 'ORA-LAB.4.9'
function drawMap() {
  const m = small.matches, W = m ? 640 : 1000, H = m ? 640 : 760, rx = m ? 255 : 285, ry = m ? 255 : 270, r = m ? 46 : 32
  const at = Object.fromEntries(order.map((c, i) => [c, [W / 2 + rx * Math.sin(i * Math.PI / 5), H / 2 - ry * Math.cos(i * Math.PI / 5)]]))
  const old = new Set(D.old.map(o => o.a + o.b)), hits = new Set(D.links.filter(l => l.b === chosen).map(l => l.a))
  let s = ''
  for (const l of [...D.links].sort((p, q) => (p.b === chosen) - (q.b === chosen))) {
    const [x1, y1] = at[l.a], [x2, y2] = at[l.b], d = Math.hypot(x2 - x1, y2 - y1), u = (x2 - x1) / d, v = (y2 - y1) / d
    const mx = (x1 + x2) / 2 - v * 24, my = (y1 + y2) / 2 + u * 24, on = l.b === chosen, bad = old.has(l.a + l.b)
    const ex = x2 - u * (r + 5), ey = y2 - v * (r + 5), a = Math.atan2(ey - my, ex - mx), wing = n => `${ex - 13 * Math.cos(a + n)} ${ey - 13 * Math.sin(a + n)}`
    s += `<path class="${bad ? 'old ' : ''}${on ? 'on' : 'dim'}" d="M${x1 + u * r} ${y1 + v * r}Q${mx} ${my} ${ex} ${ey}M${wing(.45)}L${ex} ${ey}L${wing(-.45)}"/>`
  }
  for (const c of order) {
    const [x, y] = at[c], mid = Math.abs(x - W / 2) < 20, side = mid ? 'middle' : x > W / 2 ? 'start' : 'end', dx = mid ? 0 : x > W / 2 ? r + 10 : -r - 10
    const lines = ['']
    for (const w of title(doc[c]).split(' ')) { const t = (lines[lines.length - 1] + ' ' + w).trim(); if (t.length < 18) lines[lines.length - 1] = t; else lines.push(w) }
    const y0 = mid ? (y < H / 2 ? y - r - 12 - 22 * (lines.length - 1) : y + r + 26) : y + 6 - 11 * (lines.length - 1)
    s += `<g tabindex="0" role="button" data-c="${c}" aria-pressed="${c === chosen}" aria-label="${short(c)} ${esc(title(doc[c]))}" class="${c === chosen ? 'sel' : hits.has(c) ? 'cite' : ''}"><circle cx="${x}" cy="${y}" r="${r}"/><text class="c" x="${x}" y="${y + (m ? 10 : 7)}">${short(c)}</text>`
      + lines.map((t, i) => `<text class="t" x="${x + dx}" y="${y0 + 22 * i}" text-anchor="${side}">${esc(t)}</text>`).join('') + '</g>'
  }
  $('#map').setAttribute('viewBox', `0 0 ${W} ${H}`); $('#map').innerHTML = s
}
function drawPanel() {
  const d = doc[chosen], into = D.links.filter(l => l.b === chosen), places = into.reduce((n, l) => n + l.at.length, 0)
  $('#panel').innerHTML = `<p class="sub">If ${esc(chosen)} ${esc(title(d))} changes</p><p class="big">${into.length ? `Check ${many(places, 'place')} in ${many(into.length, 'procedure')}` : 'No other procedure in this set cites it'}</p>`
    + `<p class="sub">Revision ${esc(d.rev)}, ${long(d.day)}. <a href="${pdf(chosen, 1)}">Open the PDF</a></p>`
    + into.map(l => {
      const o = D.old.find(o => o.a === l.a && o.b === chosen)
      return `<h3>${esc(l.a)} ${esc(title(doc[l.a]))}</h3>${o ? `<p class="warn">Cites it as “${esc(o.written)}”, an old title</p>` : ''}`
        + l.at.map(p => `<p class="quote"><b>Section ${esc(num(p.id))}, ${esc(p.s)}</b>${esc(p.t)}${p.t.length > 259 ? '…' : ''}</p>`).join('')
    }).join('')
  $('#panel').scrollTop = 0
}
function choose(c) { chosen = c; drawMap(); drawPanel() }
$('#map').onclick = e => { const g = e.target.closest('g'); if (g) choose(g.dataset.c) }
$('#map').onkeydown = e => {
  const g = e.target.closest('g')
  if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(g.dataset.c); $(`#map [data-c="${chosen}"]`).focus() }
}
small.onchange = drawMap; choose(chosen)

// old titles
$('#old').innerHTML = D.old.map(o => `<tr><td>${esc(o.a)}, section ${esc(num(o.id))}<small><a href="${pdf(o.a, o.page)}">Page ${o.page}</a>, revision of ${long(doc[o.a].day)}</small></td><td><s>${esc(o.written)}</s></td><td>${esc(o.now)}<small>${esc(o.b)}, revision ${esc(o.rev)} of ${long(o.day)}</small></td></tr>`).join('')

// recorded answers
function show(i) {
  const a = D.answers[i], miss = !a.ok, plan = JSON.parse(a.trace[0].slice(6)).map(c => c.tool)
  $('#asked').innerHTML = D.answers.map((q, j) => `<button type="button" aria-pressed="${i === j}" data-i="${j}">${esc(q.q)}</button>`).join('')
  $('#answer').innerHTML = `<p class="say">${a.answered ? '' : '<b>No answer.</b> '}${esc(a.a)}</p>`
    + (miss ? '<p class="warn">This is a miss. The manual does say it, but the agent chose a query that did not find the passage.</p>' : '')
    + (!a.answered && !miss ? '<p class="sub">This is right. The manual cites ORA-LAB.5.8, but its text is not in the graph.</p>' : '')
    + a.quotes.map(q => `<p class="quote"><b>${esc(q.d)}, ${q.page ? `section ${esc(num(q.id))}, <a href="${pdf(q.d, q.page)}">page ${q.page}</a>` : esc(q.s)}</b>${esc(q.t)}${q.t.length > 419 ? '…' : ''}</p>`).join('')
    + `<p class="sub">Queries chosen: <code>${esc([...new Set(plan)].join(', '))}</code>. ${a.run === 'test' ? 'Held-out question.' : 'Development question, used for tuning.'} ${Math.round(a.seconds)} s on a laptop.</p>`
  $('#answer').scrollTop = 0
}
$('#asked').onclick = e => { const b = e.target.closest('button'); if (b) { show(+b.dataset.i); $(`#asked [data-i="${b.dataset.i}"]`).focus() } }
show(0)

// the regulation on a date
const numbers = [...new Set(D.law.map(s => s.n))]
$('#law').innerHTML = numbers.map(n => { const s = D.law.filter(s => s.n === n).pop(); return `<option value="${n}"${n === '820.22' ? ' selected' : ''}>${n} ${esc(s.h.replace(/\.$/, ''))}</option>` }).join('')
function law() {
  const n = $('#law').value, day = $('#day').value, all = D.law.filter(s => s.n === n); if (!day) return
  const s = all.find(s => s.f <= day && (!s.u || day <= s.u)), last = all[all.length - 1]
  $('#text').innerHTML = s ? `<p class="state">In force on ${long(day)}</p><p class="sub">This text applies from ${long(s.f)}${s.u ? ` to ${long(s.u)}, then it was ${s.st}` : ''}.</p><p class="body" tabindex="0">${esc(s.t)}</p>`
    : `<p class="state warn">No text in force on ${long(day)}</p><p class="sub">${day < all[0].f ? `The graph has a text of ${n} only from ${long(all[0].f)}.` : `Section ${n} was removed. Its last text applied until ${long(last.u)}.`}</p>`
}
$('#law').onchange = law; $('#day').oninput = law; law()

// results
const S = D.score, names = {single: 'One passage', role: 'Duties of a role', cross: 'Links between documents', revision: 'Revisions and titles', regulation: 'Regulation', none: 'No answer in the corpus'}
const box = (k, label) => `<div><h3>${label}</h3><strong>${S[k].right} of ${S[k].total}</strong><p>${S[k].wrong ? `Gave ${many(S[k].wrong, 'wrong answer')}` : 'Gave no wrong answer. It declined instead.'}</p></div>`
$('#score').innerHTML = box('graph', 'Graph') + box('bm25', 'Text search')
const bar = ([a, b], c) => `<div class="bar"><span>${a} of ${b}</span><i style="--w:${100 * a / b}%;--c:${c}"></i></div>`
$('#kinds').innerHTML = Object.keys(names).map(k => `<tr><td>${names[k]}</td><td>${bar(S.graph.kinds[k], 'var(--blue)')}</td><td>${bar(S.bm25.kinds[k], '#7d848b')}</td></tr>`).join('')
$('#provisions').textContent = D.count.provisions.toLocaleString('en')
