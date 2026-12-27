'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const percent = n => (100*n).toFixed(1)+'%';
let report;

function metrics(stats) {
  $('metrics').innerHTML = Object.entries(stats).map(([title,number]) =>
    '<div><small>'+esc(title)+'</small><strong>'+esc(number)+'</strong></div>').join('');
}
function run(action) {
  $('notice').textContent = '';
  try {
    report = action();
    $('save').disabled = false;
  } catch (error) {
    report = null;
    $('save').disabled = true;
    $('notice').textContent = error.message+' The last results remain on screen.';
  }
}
$('save').onclick = () => {
  if (!report) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download = document.title+'.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),2000);
};
function pending() {
  $('notice').textContent = 'Inputs changed. Run again to refresh the results.';
  $('save').disabled = true;
}
const policies=['earliest arrival','least recent use','farthest next use'];
function inspect(r,i) {
  const f=r.frames[i];
  $('detail').innerHTML='<b>Request '+(i+1)+' · Page '+f.page+' · '+(f.hit?'Hit':'Miss')+
    '</b><p>'+(f.hit?'Reused slot '+(f.slot+1)+'.':f.evicted===null?'Filled empty slot '+(f.slot+1)+'.':
    'Evicted '+f.evicted+' from slot '+(f.slot+1)+' based on '+policies[+$('policy').value]+'.')+'</p>';
  for(const button of $('grid').querySelectorAll('button'))
    button.parentNode.classList.toggle('selected',+button.dataset.i===i);
}
function render(runs) {
  const r=runs[+$('policy').value],n=r.frames.length;
  $('badge').textContent=r.policy+' · '+r.size+' slots';
  $('size').textContent=r.size;
  metrics({'Hits':r.hits,'Misses':r.misses,'Hit rate':percent(r.hits/n)});
  const row=(name,value,style)=>'<tr><th>'+name+'</th>'+r.frames.map((f,i)=>
    '<td><button data-i="'+i+'" class="'+style(f)+'">'+value(f)+'</button></td>').join('')+'</tr>';
  let html=row('Page',f=>f.page,()=>'');
  for(let j=0;j<r.size;j++) html+=row('Slot '+(j+1),f=>f.contents[j]||'–',f=>f.slot===j?'touch':'');
  html+=row('Result',f=>f.hit?'H':'M',f=>f.hit?'hit':'miss');
  $('grid').innerHTML='<table>'+html+'</table>';
  $('grid').scrollLeft=0;
  const first=r.frames.findIndex(f=>f.evicted!==null);
  inspect(r,Math.max(0,first));
  $('bars').innerHTML=runs.map((p,i)=>'<div class="row"><button data-policy="'+i+'">'+p.policy+
    '</button><b>'+p.hits+' / '+n+'　'+percent(p.hits/n)+'</b></div><div class="track"><i style="width:'+
    percent(p.hits/n)+';background:'+['#ca5721','#3866b1','#138577'][i]+'"></i></div>').join('');
  const increase=runs[0].curve.findIndex((v,i,a)=>i&&v>a[i-1]);
  $('note').textContent='First requests account for '+r.cold+' misses. '+(increase<0?'No FIFO increase across these sizes.':
    'FIFO misses rise from '+runs[0].curve[increase-1]+' to '+runs[0].curve[increase]+' when moving from '+increase+' to '+(increase+1)+' slots.');
  $('curve').innerHTML='<table><tr><th>Slots</th>'+r.curve.map((_,i)=>'<th>'+(i+1)+'</th>').join('')+'</tr>'+
    runs.map(p=>'<tr><th>'+p.policy+'</th>'+p.curve.map((v,i)=>'<td class="'+(i+1===r.size?'selected':'')+
      '"><button data-size="'+(i+1)+'">'+v+'</button></td>').join('')+'</tr>').join('')+'</table>';
}
$('go').onclick=()=>run(()=>{
  const results=compare($('data').value,+$('slots').value);
  render(results);
  return results;
});
$('grid').onclick=e=>{if(report&&e.target.dataset.i!==undefined) inspect(report[+$('policy').value],+e.target.dataset.i);};
$('bars').onclick=e=>{
  if(e.target.dataset.policy!==undefined) {
    $('policy').value=e.target.dataset.policy;
    $('go').click();
  }
};
$('curve').onclick=e=>{
  if(e.target.dataset.size) {
    $('slots').value=e.target.dataset.size;
    $('go').click();
  }
};
$('data').oninput=pending;
$('policy').onchange=$('slots').oninput=()=>$('go').click();
$('reset').onclick=()=>{
  $('slots').value=3;
  $('policy').value=0;
  $('data').value='1 2 3 4 1 2 5 1 2 3 4 5';
  $('go').click();
};
$('reset').click();
