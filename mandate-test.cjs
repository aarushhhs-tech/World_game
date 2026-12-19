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
function tick(){S.m++;updateExecutiveMonth();syncWorld();save();loadSave(JSON.stringify(S));}
function offer(){return S.executive.offers.at(-1)}
function scenario(){
 newGame('USA','',0,0,0,{seed:77});S.parliament=75;S.world.MEX.rel=15;S.s.trust=80;
 const op=execute('Sell Texas to Mexico for $2 trillion')[0];
 const id=offer().id;
 assert.equal(offer().stage,'Negotiation');assert(caseNotice().includes('Texas'));
 assert.throws(()=>validateExecutive([op]));tick();assert.equal(offer().stage,'Counteroffer');
 assert(treatyCard(offer()).includes('financing'));assert(scripts().length===6);return {op,id};
}
let {op,id}=scenario();
const pop=S.world.USA.pop,other=S.world.MEX.pop,gdp=S.s.gdp,cash=S.s.cash;
assert.equal(treatyAction(id,'credit'),'');assert.equal(treatyAction(id,'protect'),'');
tick();assert.equal(offer().stage,'Public hearing');tick();assert.equal(offer().stage,'Judicial review');assert.equal(S.s.cash,cash-5);assert.equal(regionOwner('USA',op.index),'USA');
tick();assert.equal(offer().status,'Ratified');assert.equal(S.s.cash,cash+1995);
assert.equal(regionOwner('USA',op.index),'MEX');assert.equal(round(S.world.MEX.pop+S.world.USA.pop),round(pop+other));
assert(S.s.gdp<gdp);assert(S.world.MEX.pop>other);tick();assert.equal(S.s.cash,cash+1995);assert(treatyAction(id,'accept'));
scenario();assert.equal(treatyAction(offer().id,'accept'),'');tick();S.parliament=0;tick();assert.equal(offer().status,'Rejected');assert.equal(S.s.cash,cash);assert(ownRegion(op.index));
scenario();treatyAction(offer().id,'accept');tick();tick();S.s.trust=0;S.court=100;tick();assert.equal(offer().status,'Rejected');assert.match(offer().reason,/court/);assert(ownRegion(op.index));
scenario();assert.equal(treatyAction(offer().id,'withdraw'),'');assert(ownRegion(op.index));assert.equal(offer().status,'Withdrawn');
scenario();let broken=JSON.parse(JSON.stringify(S));broken.executive.offers[0].key='USA:999';assert.throws(()=>loadSave(JSON.stringify(broken)));
newGame('USA','',0,0,0,{seed:12});
executeExecutiveOperation({kind:'review',name:'City libraries',category:'Education'});const program=S.executive.initiatives[0];
assert(approveBudget(program.id,6,2,'Education'));tick();tick();assert.equal(S.executive.initiatives[0].status,'Completed');
S.parliament=90;const pickName=shortlist(0)[2].n;nominateMinister(0,2);assert.equal(S.ministers[0].n,pickName);
S.s.corrupt=98;S.s.rival=90;S.parliament=10;const vp=govState().vice;inquiryMonth();assert(govState().inquiry.active);
S.m++;inquiryMonth();assert.equal(govState().inquiry.stage,'Trial');S.m++;inquiryMonth();assert.equal(S.player.n,vp);assert(!govState().inquiry.active);
for(let i=0;i<48;i++){S.m++;internationalMonth();}assert(govState().foreign.some(x=>/fictional election/.test(x.title)));
S.s.supply=10;execute('Deploy 1 formation of the navy to Canada');S.m++;milMonth();assert(S.units.some(x=>x.transit?.delayed));S.m++;milMonth();assert(S.units.some(x=>x.loc==='CAN'));
const outcomes=new Set();
for(let i=1;i<=15;i++){
 startCandidate({name:'Taylor',senate:'TX',party:'ind',primary:true,seed:i});
 assert(careerLocked());assert(primaryPanel(S.career).includes('Opening debate'));primaryChoice(0);primaryChoice(1);
 save();loadSave(JSON.stringify(S));assert.equal(S.career.primary.endorsements.length,1);primaryChoice(2);outcomes.add(S.career.primary.result);
 if(S.career.phase==='candidate'){S.career.tab='interview';assert(pressPanel(S.career).includes('ON THE RECORD'));pressAnswer(0);assert.equal(S.career.actions,2);assert.equal(S.career.tab,'news');}
 save();loadSave(JSON.stringify(S));
}
assert.equal(outcomes.size,2);
console.log('Mandate passed · financed $2T settlement, congressional and court refusal, cancellation, migration, follow-up funding, cabinet, impeachment, world elections, logistics, interviews and primary branches.');
`,ctx);
