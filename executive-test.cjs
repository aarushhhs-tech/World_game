// Reproducible end-to-end checks of the structured fictional game engine.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/'+(fs.existsSync(__dirname+'/docs')?'docs':'dist')+'/';
const ctx=vm.createContext({console,assert,innerWidth:1440,localStorage:{setItem(){},getItem(){}},document:{querySelector:()=>({}),addEventListener(){}},setTimeout(){},clearTimeout(){},clearInterval(){},Date});
for(let [,file] of fs.readFileSync(root+'index.html','utf8').matchAll(/<script src="(.*?)"/g)){
  file=file.split('?')[0];if(['actions.js','handbook.js','lobby.js','media-center.js','dispatch-art.js'].includes(file))continue;
  vm.runInContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
}
vm.runInContext(`
function toast(){}function panel(){}function render(){}function closeModal(){}function closePanel(){}function popup(){}function showEvent(){}function summit(){}function attackRoom(){}function crisisRoom(){}function stopAudio(){}function introScenes(){}
function execute(text){const plan=localExecutivePlan(text);assert(plan&&!plan.error,plan?.error||text);const ops=cleanExecutiveOps(plan.operations);validateExecutive(ops);for(const x of ops)executeExecutiveOperation(x);syncWorld();return ops;}
newGame('USA','',0,0,0,{seed:77,term:48});
const op=localExecutivePlan('Sell Texas to Mexico for $2 trillion').operations[0];
assert.equal(atlas[op.origin].a[op.index][0],'Texas');assert.equal(op.to,'MEX');assert.equal(op.amount,2000);
const initial=S.s.cash, initialGDP=S.s.gdp, initialPop=S.world.USA.pop;
execute('Sell Texas to Mexico for $2 trillion');
assert.equal(regionOwner(op.origin,op.index),'USA');assert.equal(S.s.cash,initial);assert.equal(S.executive.offers[0].status,'Pending');
S.m++;updateExecutiveMonth();assert.equal(S.executive.offers[0].stage,'Counteroffer');for(let i=0;i<3;i++){S.m++;updateExecutiveMonth();}assert.equal(S.executive.offers[0].status,'Expired');assert.equal(regionOwner(op.origin,op.index),'USA');
S.threads.sandboxMode=[['mode','god']];
execute('Sell Texas to Mexico for $2 trillion');assert.equal(regionOwner(op.origin,op.index),'MEX');assert.equal(S.s.cash,initial+2000);assert(S.s.gdp<initialGDP);assert(S.world.USA.pop<initialPop);assert(S.executive.foreign.MEX.debt>0);
assert(!ownRegion(op.index));assert(localReason(op.index,0));assert(S.executive.territory[op.origin+':'+op.index]);
execute('Set income tax to 20% and raise healthcare to $14 billion');assert.equal(S.policy.tax,20);assert.equal(S.policy.health,14);
execute('Regulate the stock market');assert(S.shares.every(x=>x.regulated));
execute('Establish a renewable energy program with $30 billion');assert.equal(S.executive.initiatives.at(-1).budget,30);assert.equal(S.executive.initiatives.at(-1).remaining,6);
execute('Send $5 billion humanitarian aid to Canada');assert(S.executive.ledger[0].title.includes('Canada'));
const n=S.units.length;execute('Deploy 1 formation of the navy to Canada');assert(S.units.some(u=>u.transit?.to==='CAN'));S.m++;milMonth();assert(S.units.some(u=>u.loc==='CAN'&&!u.transit));assert(S.units.length>=n);
for(let i=0;i<6;i++){S.m++;updateExecutiveMonth();}assert.equal(S.executive.initiatives.at(-1).status,'Completed');assert(Object.keys(S.executive.foreign).length>=5);assert(S.executive.ledger.some(x=>x.kind==='foreign'));
S.term=168;S.m=126;save();const data=JSON.stringify(S);loadSave(data);assert.equal(S.term,168);assert.equal(regionOwner(op.origin,op.index),'MEX');assert.equal(S.policy.tax,20);
assert.throws(()=>cleanExecutiveOps([{kind:'policy',key:'tax',value:900}]));assert.throws(()=>cleanExecutiveOps([{kind:'territory',origin:'XXX',index:0,to:'USA',amount:1}]));assert.throws(()=>cleanExecutiveOps([{kind:'initiative',name:'P',category:'Not implemented',amount:1,months:2}]));
const denied=localExecutivePlan('Set income tax to 19% and then invent teleportation');assert(denied.error);
newGame('USA','',0,0,0,{seed:80,term:48});S.world.MEX.rel=20;S.parliament=65;
const p=localExecutivePlan('Sell Texas to Mexico for $1 billion').operations[0];const cash=S.s.cash;execute('Sell Texas to Mexico for $1 billion');assert.equal(treatyAction(S.executive.offers[0].id,'protect'),'');for(let i=0;i<3;i++){S.m++;updateExecutiveMonth();}assert.equal(S.executive.offers[0].status,'Ratified');assert.equal(regionOwner(p.origin,p.index),'MEX');assert.equal(S.s.cash,cash-5+1);
console.log('Executive tests passed: priced transfers, refusal and ratification, policy bundle, market regulation, programs, aid, transit, foreign AI, extended save, invalid proposals.');
`,ctx);
