const $ = selector => document.querySelector(selector)
const mint='#62efc2', red='#ff897e', gold='#f3c877', gray='#8aa1b5'
const labs = [
 ['TrailWatch','Identity detection','Follow a login from failed attempts to a role grant. See when the sequence triggers a high-severity alert.','M2 12h5l3-9 4 18 3-9h5',
 ['Failed logins','3 attempts','2 attempts'],['Time from login to grant','1 minute','12 minutes'],['Grant source','Same IP','Different IP']],
 ['AgentGate','AI agent security','Decide whether a support agent can read and close a ticket. Watch what happens when it repeats the request.','M12 2 21 6v6q0 6-9 10Q3 18 3 12V6Z M8 12l3 3 5-6',
 ['Agent role','Operator','Reader'],['Target ticket','Blue / 17','Red / 17'],['Approval for Blue / 17','None','One use']],
 ['ScopeCheck','Cloud permissions','Compare two sample IAM policies. The original grants read access to one public object. Which permissions change?','M6 19h12a4 4 0 0 0 0-8A7 7 0 0 0 4 10a5 5 0 0 0 2 9Z',
 ['Allowed actions','All S3 actions','Read only'],['Private object denial','Enabled','Removed'],['Allowed resources','Entire bucket','Public only']],
 ['BomPath','Supply chain security','Trace flagged packages through a dependency graph. Find the shortest path from the app to each match.','M12 2 22 7v10l-10 5-10-5V7Z M2 7l10 5 10-5M12 12v10 M7 5l10 5',
 ['Parser dependency','Via UI','Also direct'],['Legacy package','Unlinked','Direct'],['Demo advisories','Both packages','Legacy only']],
 ['LogVeil','Data privacy','Redact credentials and replace identifiers in two sample log events. Check which details still connect the events.','M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 ['Authorization header','Present','Absent'],['Bearer in message','Present','Absent'],['User IDs','Same','Different']]
]
const key = i => labs[i][0].toLowerCase()
let current, mask
const url = () => '#'+key(current)+'-'+mask
const icon = d => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
$('nav').innerHTML=labs.map(l=>'<button>'+icon(l[3])+l[0]+'</button>').join('')
Array.from($('nav').children).forEach((b,i)=>b.onclick=()=>{location.hash=key(i)+'-0'})
function radar(){
 const rings=[37,72,107,142,178].map(r=>'<circle cx="284" cy="120" r="'+r+'"/>').join('')
 const marks=Array.from({length:120},(_,i)=>'<path transform="rotate('+i*3+' 284 120)" d="M284 9v'+(i%5?3:8)+'"/>').join('')
 const dots=[[231,85],[324,142],[356,74],[204,163],[282,120],[303,52],[372,174]].map(([x,y],i)=>'<g transform="translate('+x+' '+y+')" fill="'+(i===2?gold:mint)+'"><circle r="12" opacity=".1"/><circle r="7" opacity=".2"/><circle r="3.5"/></g>').join('')
 return '<svg viewBox="0 0 480 240" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="beam" x2="0" y2="1"><stop stop-color="#53facc" stop-opacity=".52"/><stop offset="1" stop-color="#53facc" stop-opacity="0"/></linearGradient></defs><g fill="none" stroke="#3d8b80" opacity=".55">'+rings+marks+'<path d="M0 120h480M284 0v240M164 0l240 240M164 240 404 0" stroke-dasharray="4 5"/></g><g class="sweep"><path d="M284 120h142a142 142 0 0 1-71 123Z" fill="url(#beam)"/><path d="M284 120h142" stroke="#6dffd4"/></g>'+dots+'</svg>'
}
$('#illustration').innerHTML=radar()
function loadLab(){
 const [id,n]=location.hash.slice(1).split('-')
 current=Math.max(0,labs.findIndex((_,i)=>key(i)===id))
 mask=/^[0-7]$/.test(n)?Number(n):0
 const l=labs[current]
 $('h1').textContent=l[0]
 document.title=l[0]+' · Security Labs by Anmol Rathod'
 $('#category').textContent='0'+(current+1)+' / '+l[1]
 $('#desc').textContent=l[2]
 $('#source').href='https://github.com/anmol-infinex/anmol-infinex/tree/main/security-labs/'+key(current)
 Array.from($('nav').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===current))
 $('#params').innerHTML=l.slice(4).map(([q,a,b])=>'<fieldset><legend>'+q+'</legend><div><button>'+a+'</button><button>'+b+'</button></div></fieldset>').join('')
 document.querySelectorAll('fieldset button').forEach((b,j)=>b.onclick=()=>{
   const bit=4>>Math.floor(j/2)
   mask=j%2?mask|bit:mask&~bit
   history.replaceState(null,'',url())
   render()
 })
 render()
}
function render(){
 document.querySelectorAll('fieldset button').forEach((b,j)=>b.setAttribute('aria-pressed',Number(!!(mask & (4>>Math.floor(j/2))))===j%2))
 const [data,r]=cases[key(current)][mask]
 $('#input').textContent=JSON.stringify(data,null,2)
 $('#output').textContent=JSON.stringify(r,null,2)
 const panel=$('#results')
 panel.replaceChildren()
 function signal(title,detail,tone){
   const box=document.createElement('div')
   box.className='signal'
   box.style.setProperty('--tone',tone)
   const b=document.createElement('b'),p=document.createElement('p')
   b.textContent=title;p.textContent=detail;box.append(b,p);panel.append(box)
 }
 function row(name,value,color=gray){
   const line=document.createElement('div'),code=document.createElement('code')
   line.className='row';line.style.setProperty('--dot',color)
   code.textContent=value;line.append(document.createElement('i'),name,code);panel.append(line)
 }
 $('#status').textContent='● Scenario '+(mask+1)+' / 8'
 if(current===0){
   signal(['No alert','Medium severity','High severity'][r.length],[
     'The rule needs three failed logins within five minutes before a successful login.',
     'The login triggered an alert. The role grant must follow within ten minutes from the same IP to escalate.',
     'Three failed logins preceded a successful login and a role grant from the same IP within ten minutes.'
   ][r.length],[mint,gold,red][r.length])
   data.forEach(e=>row(({failure:'Login failed',login:'Login succeeded',grant:'Role granted'})[e.kind],e.time.slice(11,16)+' UTC · '+e.ip,e.kind==='failure'?gold:e.kind==='login'?mint:r.length===2?red:gray))
 }else if(current===1){
   signal(r[1].startsWith('allow')?'Update authorized':r[1].startsWith('hold')?'Approval required':'Update denied',
   ({'deny:scope':'Only Blue / 17 belongs to this session.','deny:write':'Readers cannot close a ticket.','hold:approval':'An operator needs a matching one-use approval.','allow:approved':'The first update consumed the approval. The repeat request is held.'})[r[1]],
   r[1].startsWith('deny')?red:r[1].startsWith('hold')?gold:mint)
   r.forEach((v,i)=>row(['Read ticket','Close ticket','Repeat close'][i],v.replace(':',' · '),v.startsWith('deny')?red:v.startsWith('hold')?gold:mint))
 }else if(current===2){
   const n=r.filter(x=>x.gained).length
   signal(n+' new permission'+(n===1?'':'s'),'Only sampled requests with changed decisions appear below. An explicit denial takes priority.',n?gold:mint)
   r.forEach(x=>row(x.action.slice(3)+' · '+x.resource.split('/')[1],x.before.decision+' → '+x.after.decision,x.gained?gold:mint))
   if(!r.length)row('Four requests compared','No changes',mint)
 }else if(current===3){
   signal(r.matches.length+' advisory match'+(r.matches.length===1?'':'es'),'Synthetic advisories use exact package versions. An unknown path needs inventory review.',gold)
   r.matches.forEach(x=>row(x.advisory+' · '+x.scope,x.path.join(' → ')||'No known path',x.path.length?gold:gray))
   row('Missing dependency records',r.missing_edges_for.join(', ')||'None')
 }else{
   signal(((r.counts.secret||0)+(r.counts.bearer||0))+' credentials masked',r.counts.identity+' identifier occurrences replaced. Matching aliases connect records within this batch.',mint)
   row('First user',r.events[0].user_id,mint);row('Second user',r.events[1].user_id,mint)
   row('Email',r.events[0].email);row('Message',r.events[1].message)
 }
}
$('#run').textContent='View evidence ↓'
$('#run').onclick=()=>{$('details').open=true;$('details').scrollIntoView({block:'end'})}
$('#reset').onclick=()=>{mask=0;history.replaceState(null,'',url());render()}
$('#share').onclick=async()=>{
 const link=location.href.split('#')[0]+url()
 try{await navigator.clipboard.writeText(link);$('#share').textContent='Copied ✓';setTimeout(()=>$('#share').textContent='Copy link',1600)}
 catch{prompt('Copy this scenario link',link)}
}
window.onhashchange=loadLab
loadLab()
