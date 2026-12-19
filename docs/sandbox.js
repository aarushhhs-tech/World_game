'use strict';
// Persistent sandbox extensions, stored in the existing campaign save.
function sandboxState() {
  if (!S.threads.sandboxMode) S.threads.sandboxMode = [['mode',S.level===2?'sandbox':'realistic']];
  if (!S.threads.sandboxEntities) S.threads.sandboxEntities = [];
  return S.threads.sandboxEntities;
}
function sandboxMode() { return campaignMode(); }
function sandboxPanel() {
  const entities = sandboxState();
  popup('World sandbox', '<p>Choose your campaign rules. Custom entities are saved with your campaign.</p>' +
    '<label>Mode<select id="sbMode"><option value="realistic">Realistic</option><option value="sandbox">Sandbox</option><option value="god">God mode</option></select></label>' +
    '<button type="button" id="sbApply">Apply mode</button>' +
    '<h3>Custom world entities</h3><label>Type<select id="sbType">' +
    ['Law','Company','Institution','Treaty','City','Research program','Political party','Currency','Territorial agreement'].map(x=>'<option>'+x+'</option>').join('') +
    '</select></label><label>Name<input id="sbName" maxlength="100"></label><label>Details<textarea id="sbDetail" maxlength="400"></textarea></label><button type="button" id="sbAdd">Record entity</button>' +
    entities.map((x,i)=>'<p><b>'+esc(x[0])+'</b><br>'+esc(x[1])+' <button type="button" data-sb-remove="'+i+'">Remove</button></p>').join('') +
    '<h3>AI world developments</h3>'+ (S.threads.sandbox||[]).slice(-20).map(x=>'<p><b>'+esc(x[0])+'</b><br>'+esc(x[1])+'</p>').join('') +
    (sandboxMode()==='god' ? '<h3>Direct stat editor</h3><label>Stat<select id="sbStat">'+['cash','approval','gdp','loyalty','trust','power'].map(x=>'<option>'+x+'</option>').join('')+'</select></label><label>Value<input id="sbValue" type="number"></label><button type="button" id="sbSet">Set value</button>':''));
  $('#sbMode').value=sandboxMode();
  $('#sbApply').onclick=()=>{checkpoint();S.threads.sandboxMode=[['mode',$('#sbMode').value]];save();render();sandboxPanel();};
  $('#sbAdd').onclick=()=>{const n=$('#sbName').value.trim(),d=$('#sbDetail').value.trim();if(!n)return toast('Enter a name');if(sandboxMode()==='realistic')return toast('Use presidential orders in realistic mode');if(entities.length>=100)return toast('Entity limit reached');checkpoint();entities.push([$('#sbType').value+': '+n,d]);save();sandboxPanel();};
  document.querySelectorAll('[data-sb-remove]').forEach(b=>b.onclick=()=>{if(sandboxMode()==='realistic')return toast('Use presidential orders in realistic mode');checkpoint();entities.splice(Number(b.dataset.sbRemove),1);save();sandboxPanel();});
  if($('#sbSet')) $('#sbSet').onclick=()=>{const k=$('#sbStat').value,v=Number($('#sbValue').value);if(sandboxMode()!=='god'||!Number.isFinite(v)||!$('#sbValue').value)return;checkpoint();S.s[k]=Math.max(0,Math.min(['cash','gdp'].includes(k)?1e9:100,v));syncWorld();save();render();sandboxPanel();};
}
$('#sandboxControl').onclick=()=>{if(!busy)sandboxPanel();};
