'use strict';
const ids=['sleeve','day','net','gross','stale'], names=['Sleeve','Last session','Net cap','Gross cap','Stale mark cap'], units=['',' sessions',' bps',' bps',' marks'], base=[0,240,2,9,2];
const model=(source,[sleeve,day,net,gross,stale])=>source.filter(r=>(!sleeve||r[2]===sleeve)&&r[0]<=day).map(r=>[...r,r[5]>stale?'Review: stale':r[4]>gross?'Review: gross':Math.abs(r[3])>net?'Review: net':'Clear']);
if(typeof module!=='undefined')module.exports={model,base};
if(typeof document!=='undefined'){
const el=id=>document.getElementById(id), num=x=>x.toLocaleString('en-US'), setters=ids.map(el);
let rows=[], last, picked=null, decision='all';
const bucketKey=r=>Math.floor(Math.abs(r[3]))+','+Math.floor(r[4]);
const format=(i,n)=>i===0?setters[0].options[n].textContent:n+units[i], stats=r=>[r.length,r.filter(x=>x[7]!=='Clear').length,r.filter(x=>x[7]==='Clear').length];
function chart(rows,xCap,yCap){
const buckets=new Map(), xmax=Math.max(8,...rows.map(r=>Math.ceil(Math.abs(r[3]))),Math.ceil(xCap))+1,ymax=Math.max(14,...rows.map(r=>Math.ceil(r[4])),Math.ceil(yCap))+1;
const sx=x=>52+410*x/xmax, sy=y=>246-216*y/ymax;
for(const r of rows){let k=bucketKey(r);buckets.set(k,(buckets.get(k)||0)+1);}
let svg='<path d="M52 30V246H462" fill="none" stroke="var(--hairline)"/>';
for(let t=1;t<5;t++){const x=52+t*82,y=30+t*43.2;svg+=`<path d="M${x} 30V246M52 ${y}H462" stroke="var(--grid)" fill="none"/>`;}
for(const [k,n] of buckets){const [x,y]=k.split(',').map(Number),opacity=Math.min(.97,.30+n*.05),label=`${x}–${x+1} net bps; ${y}–${y+1} gross bps: ${n} fund-days`;svg+=`<rect tabindex="0" role="button" aria-label="${label}" aria-pressed="false" class="tile" data-key="${k}" x="${sx(x)+1}" y="${sy(y+1)+1}" width="${410/xmax-2}" height="${216/ymax-2}" rx="2" fill="var(--primary)" fill-opacity="${opacity}"><title>${label}</title></rect>`;}
svg+=`<path d="M${sx(xCap)} 30V246M52 ${sy(yCap)}H462" stroke="var(--warn)" stroke-width="1.4" stroke-dasharray="6 4" pointer-events="none"/><g fill="var(--ink)" font-family="system-ui" font-size="13"><text x="50" y="20">Gross gap (bps), 0 to ${ymax}</text><text x="50" y="272">Absolute net gap (bps), 0 to ${xmax}</text><text x="50" y="292">${buckets.size} occupied tiles · ${rows.length} fund-days</text></g>`;
el('map').innerHTML=svg;
}
function evidence(){
  const inTile=picked?rows.filter(r=>bucketKey(r)===picked):rows;
  const scope=inTile.filter(r=>decision==='all'||(r[7]==='Clear')===(decision==='clear'));
  for(const b of document.querySelectorAll('[data-evidence]'))b.setAttribute('aria-pressed',String(b.dataset.evidence===decision));
  const w=picked?.split(',').map(Number);
  el('evidence-title').textContent=picked?'Selected tile evidence':'Highest gross gaps in scope';
  el('evidence-desc').textContent=w?`${w[0]}–${w[0]+1} net bps · ${w[1]}–${w[1]+1} gross bps · ${scope.length} fund-days. Showing up to 10. CSV still exports the full scope.`:'Select an exposure-map tile to narrow this table.';
  if(decision!=='all') el('evidence-desc').textContent+=' '+(decision==='held'?'Held':'Clear')+' evidence: '+scope.length+' fund-days. CSV remains full scope.';
  el('clear-selection').hidden=!picked;
  for(const tile of el('map').querySelectorAll('.tile')){
    const active=tile.dataset.key===picked;
    tile.setAttribute('aria-pressed',String(active));tile.dataset.active=String(active);tile.dataset.dim=String(!!picked&&!active);
  }
  el('evidence').innerHTML=[...scope].sort((a,b)=>b[4]-a[4]).slice(0,10).map(r=>`<tr class="${r[7]==='Clear'?'clear-row':''}"><td>${r[0]}</td><td>F${r[1]}</td><td>${r[3].toFixed(6)}</td><td>${r[4].toFixed(6)}</td><td>${r[5]}</td><td>${r[7]}</td></tr>`).join('')||'<tr><td colspan="6">No fund-days match this scope.</td></tr>';
}
function choose(tile){
  if(!tile?.classList.contains('tile'))return;
  picked=tile.dataset.key===picked?null:tile.dataset.key;evidence();
}
el('map').addEventListener('click',e=>choose(e.target));
el('map').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(e.target);}});
el('clear-selection').onclick=()=>{picked=null;evidence();el('map').querySelector('.tile')?.focus();};
function draw(reason){
const pv=setters.map(x=>x.valueAsNumber===undefined?Number(x.value):x.valueAsNumber);
if(setters.some(x=>!x.checkValidity())||pv.some(x=>!Number.isFinite(x))) {el('change').textContent='Input unavailable or out of range. Last valid scenario remains displayed.';return;}
rows=model(window.MARKS,pv); const now=stats(rows);
let updates=[];
if(reason==='Baseline reset')updates.push(reason);
else if(last){pv.forEach((x,i)=>{if(x!==last.pv[i])updates.push(`${i<2?'Scope':'Policy'}: ${names[i]} ${format(i,last.pv[i])} → ${format(i,x)}`);});}
el('change').textContent=updates.join(' · ')||'Baseline: all sleeves through session 240 at caps of 2 net bps, 9 gross bps and 2 stale marks.';
el('counts').textContent=['In scope','Held','Clear'].map((label,i)=>last&&updates.length?`${label}: ${num(last.now[i])} → ${num(now[i])} (${now[i]===last.now[i]?'unchanged':(now[i]>last.now[i]?'+':'')+(now[i]-last.now[i])} fund-days)`:`${label}: ${num(now[i])} fund-days`).join(' · ')+(now[0]?'':' · Empty scope');
const reference=stats(model(window.MARKS,[pv[0],pv[1],...base.slice(2)]));
const diff=now[1]-reference[1];
el('baseline-comparison').textContent=now[0]?`Same-scope baseline: ${num(reference[1])} → ${num(now[1])} held (${diff>0?'+':''}${num(diff)} fund-days). Baseline caps: 2 net bps, 9 gross bps, 2 stale marks.`:'Same-scope comparison unavailable: no fund-days.';
last={pv,now};picked=null;chart(rows,pv[2],pv[3]);evidence();
el('metric-scope').textContent=num(now[0]);el('metric-held').textContent=num(now[1]);el('metric-clear').textContent=num(now[2]);
el('metric-rate').textContent=now[0]?`${Math.round(now[1]*100/now[0])}% of scope`:'No scope';
}
for(const b of document.querySelectorAll('[data-evidence]'))b.addEventListener('click',()=>{decision=b.dataset.evidence;evidence();});
for(const x of setters)x.addEventListener('change',draw);
el('reset').onclick=()=>{decision='all';setters.forEach((x,i)=>x.value=base[i]);draw('Baseline reset');};
el('download').onclick=()=>{const b=new Blob(['session,fund,sleeve,net_bps,gross_bps,stale_marks,reference_nav_cents,decision\n'+rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'});const url=URL.createObjectURL(b);const a=document.createElement('a');a.href=url;a.download='nav-release-scope.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
draw();
}
