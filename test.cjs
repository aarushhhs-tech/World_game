// Run with Node 22+. Browser rendering is stubbed, campaign logic is unchanged.
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const base = __dirname + (fs.existsSync(__dirname + '/dist') ? '/dist/' : '/docs/');
let ctx = vm.createContext({
  console,
  assert,
  document: { addEventListener() {}, querySelector: () => ({}) },
  innerWidth: 1440,
  localStorage: { setItem() {}, getItem() {} },
  setTimeout() {},
  clearTimeout() {},
  clearInterval() {},
  Date,
});
for (let [, file] of fs.readFileSync(base + 'index.html', 'utf8').matchAll(/<script src="(.*?)"/g)) {
  file=file.split('?')[0];
  if(['lobby.js','handbook.js','dispatch-art.js','media-center.js'].includes(file))continue;
  let code = fs.readFileSync(base + file, 'utf8');
  if (file === 'actions.js') code = code.split(/document\.addEventListener\(['"']click/)[0];
  vm.runInContext(code, ctx, { filename: file });
}
vm.runInContext(
  `
function introScenes(){}function toast(){}function panel(){} function render(){}function closeModal(){}function closePanel(){}function popup(){}function showEvent(){}function summit(){}function attackRoom(){}function crisisRoom(){}function stopAudio(){}
newGame();let count=0;for(let k of ids){assert(countryPanel(k).length);for(let i=0;i<atlas[k].a.length;i++){assert(regionPanel(k,i).length);count++}for(layer=0;layer<layers.length;layer++)assert(landColor(k))}
console.log(ids.length,'countries,',count,'regions,',layers.length,'overlays');
let rawReply=offline('holiday','',-1,'');rawReply.effects.approval=900;assert.equal(cleanAI(rawReply).effects.approval,5);
assert.throws(()=>cleanAI({...rawReply,secret:3}));assert.throws(()=>cleanBatch({moves:[]}));
for(let i=0;i<events.length;i++)for(let j=0;j<=1;j++){S.events=[i];answer(j)}
for(let i=0;i<5;i++)escalate('RUS');assert(war('RUS'));
let turns=0,ends={},longest=0;
for(let n=0;n<15;n++){
 newGame(['USA','DEU','IND','CHN','LUX'][n%5],'',0,n<5?0:n%8,[3,0,1,0,2][n%5],{seed:77+n,term:n===0?120:48});
 let limit=0;
 const target=n===0?132:48;
 while(S.m<target){
  assert(++limit<target*4);
  if(S.summit>=0)vote(dice(3));
  if(S.crisis)resolveCrisis(0);
  if(S.dyn)resolveDynamic(dice(2));
  if(S.events.length)answer(dice(2));
  if(S.ending)S.ending='';
  if(n===0){
   for(let k of S.agents)if(war(k))battle(k,6);
   for(let [i,r] of S.regions.entries())if(r.problem&&S.ap>2)intervene(i,0);
   if(S.ap>0&&S.s.approval<75)act('campaign');
   S.policy.health=14;S.policy.welfare=11;S.policy.police=10;S.policy.reg=60;
  }
  for(let i=0;i<2;i++){
   let r=S.regions.findIndex(x=>x.problem);
   if(r>=0&&dice(2))intervene(r,pick([0,1,2,5,8,10]));
   else act(pick(['campaign','debate','rest','spin:2','spyCost:4','research:0:0','pander:0','stock:0:3','goods:'+dice(7)+':0']));
  }
  let old=S.m;month();assert(S.ending||S.m===old+1);turns+=S.m-old;
  for(let [k,v] of Object.entries(S.s))assert(Number.isFinite(v)&&v>=0,k+' '+v);
  for(let r of S.regions)assert(r.unrest>=0&&r.unrest<=100);
  assert(S.stock.every(x=>x>=0&&x<=100));assert(S.units.every(u=>u.q>=1&&catalog[u.id]));
  if(S.m%9===0){save();loadSave(JSON.stringify(S))}
 }
 longest=Math.max(longest,S.m);ends[S.ending]=(ends[S.ending]||0)+1;
 console.log(n,S.m,S.ending);
}
console.log(turns,'turns, longest campaign',longest,ends);assert(turns>=100);assert(longest>=130);
`,
  ctx,
);
