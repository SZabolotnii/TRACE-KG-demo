const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const modal=$('dialog'),video=$('video')
$('#watch').onclick=()=>{modal.showModal();video.play().catch(()=>{})}
$('#closeTour').onclick=()=>modal.close()
modal.onclose=()=>video.pause()
function nav(){
 let current=all('nav a').filter(a=>$(a.hash).getBoundingClientRect().top<160).pop()
 if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current=all('nav a').pop()
 all('nav a').forEach(a=>a.classList.toggle('current',a===current))
}
addEventListener('scroll',nav);nav()
const selectTab=(id,i)=>all(id+' button').forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j)})
let scenario=0,node=3
const positions=[[115,58],[115,180],[475,58],[475,180],[115,298],[475,298]]
const colors=['#1a58d4','#1a58d4','#008072','#008072','#773acb','#233857']
function render(){
 selectTab('#cases',scenario)
 const missing=scenario===1, old=scenario===0
 const names=['Contract','Supplier','Milestone','Work item','Research','Reservation']
 const ids=['C-104',missing?'Alias 17':'S-17','M-8',old?'BOQ-3':'BOQ-4',missing?'No link':'R-2','60 units']
 const desc=['Procurement records identify the agreement. Matching its number does not prove supplier identity.',missing?'A pseudonym lacks a verified legal entity mapping. Request the original issuer’s confirmation.':'The supplier’s legal identifier matches the contractor under the same verified scheme.','The construction record ties this milestone to the contracted work. Check the bill of quantities before payment.',old?'A design change revoked BOQ-3 before the request. Obtain a valid replacement and check again.':'BOQ-4 covers this milestone and is valid at the simulated decision time.',missing?'No verified join exists. Research data cannot be used to infer payment eligibility.':'POLITDATA links are restricted to research. Changing this record cannot influence a payment.','60 of 100 units requested. A real executor must recheck the balance atomically before writing.']
 const diagram=$('#diagram')
 diagram.querySelectorAll('button').forEach(b=>b.remove())
 positions.forEach(([x,y],i)=>{
 const b=document.createElement('button');b.style.cssText='left:'+x/6+'%;top:'+y/3.6+'%;--c:'+colors[i]
 b.innerHTML=names[i]+'<em>'+ids[i]+'</em>';b.classList.toggle('selected',node===i);b.setAttribute('aria-pressed',node===i)
 b.onclick=()=>{node=i;render();$('#diagram .selected').focus({preventScroll:true})};diagram.append(b)
 })
 $('#diagram path:last-child').style.visibility=missing?'hidden':'visible'
 $('#verdict').textContent=['Payment blocked','Evidence needed','Payment eligible'][scenario]
 $('#verdict').className=['veto','review','pass'][scenario]
 $('#checks').innerHTML=['Contract','Supplier identity','Work item validity','Available funds'].map((k,i)=>{
 const state=i===1&&missing?'review':i===2&&old?'veto':'pass'
 return '<div class="check">'+k+'<b class="'+state+'">'+(state==='review'?'UNKNOWN':state.toUpperCase())+'</b></div>'
 }).join('')
 $('#focusName').textContent=names[node]+' · '+ids[node]
 $('#evidence').textContent=desc[node]
 $('pre').textContent="MATCH (c:DemoContract {id: 'C-104', scenario: "+scenario+"})-[:AWARDED_TO]->(s),\n      (c)-[:COVERS]->(m)-[:USES]->(b),\n      (b)-[:SUPPORTS]->(r)\nRETURN c.id, s.id, b.id,\n  CASE WHEN NOT b.valid OR r.amount > c.balance THEN 'BLOCKED'\n       WHEN b.valid IS NULL OR r.amount IS NULL OR c.balance IS NULL OR coalesce(s.verified,false) = false THEN 'UNKNOWN'\n       ELSE 'ELIGIBLE' END AS decision;"
}
function toggle(code){$('#code').hidden=!code;$('#diagram').hidden=code;$('#query').textContent=code?'Show graph':'Show Cypher'}
$('#query').onclick=()=>toggle($('#code').hidden)
all('#cases button').forEach((b,i)=>b.onclick=()=>{scenario=i;node=[3,1,5][i];render()})
all('[data-node]').forEach(a=>a.onclick=()=>{node=+a.dataset.node;toggle(false);render()})
render()
let link=false
const titles={AP:'AEC and Procurement IDs match',PT:'Procurement and POLITDATA IDs match',AT:'AEC and POLITDATA IDs match',Fresh:'Evidence is current',Cap:'Funds are available',Purpose:'Research use is permitted'}
function update(){
 const r=test(link,all('#switches input:checked').map(x=>x.value))
 $('#count').textContent=r.unsafe;$('#count').className=r.unsafe?'veto':'pass'
 $('#bar').style.background='linear-gradient(to right,#db604c '+100*r.unsafe/r.total+'%, #20a38b 0)'
 $('#result').textContent=r.total+' states approved. All '+r.must+' required approvals preserved. '+(r.unsafe?'Red shows the unsafe share of approvals.':'Every approved state is safe in this model.')
 $('#cost').textContent='Signal cost · '+r.cost+' model units'
}
function setup(){
 selectTab('#tasks',+link)
 $('#switches').innerHTML=(link?['AP','PT','AT','Fresh','Purpose']:['AP','Fresh','Cap']).map(k=>'<label>'+titles[k]+'<input type="checkbox" value="'+k+'"></label>').join('')
 update()
}
$('#switches').onchange=update
$('#reset').onclick=()=>{all('#switches input').forEach(b=>b.checked=b.value!=='AT');update()}
all('#tasks button').forEach((b,i)=>b.onclick=()=>{link=!!i;setup()});setup()
$('#repos').innerHTML=['TRACE-KG-demo'].map(k=>'<a class="btn" href="https://github.com/SZabolotnii/'+k+'">'+k+'</a>').join('')
