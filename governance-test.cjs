// Tests of seeded scenarios, legacy, government, corporate and foreign simulation, and migration.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/docs/';
const ctx=vm.createContext({console,assert,innerWidth:390,localStorage:{setItem(){},getItem(){}},document:{querySelector:()=>({}),addEventListener(){}},setTimeout(){},clearTimeout(){},clearInterval(){},Date});
for(let [,file] of fs.readFileSync(root+'index.html','utf8').matchAll(/<script src="(.*?)"/g)){
  file=file.split('?')[0];if(['actions.js','handbook.js','lobby.js','media-center.js','dispatch-art.js'].includes(file))continue;
  vm.runInContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
}
vm.runInContext(`
function toast(){}function panel(){}function render(){}function closeModal(){}function closePanel(){}function popup(){}function showEvent(){}function summit(){}function attackRoom(){}function crisisRoom(){}function stopAudio(){}function introScenes(){}
function execute(text){let p=localExecutivePlan(text);assert(p&&!p.error,text+' '+p?.error);const ops=cleanExecutiveOps(p.operations);validateExecutive(ops);for(const o of ops)executeExecutiveOperation(o);return ops;}
newGame('USA','',0,0,0,{seed:81,goal:'economy'});
let g=govState();assert.equal(g.companies.length,18);assert.equal(g.goal,'economy');assert.equal(g.caucuses.reduce((a,c)=>a+c.seats,0),100);
for(const fn of [legacyPanel,briefingPanel,governancePanel,exchangePanel,fundPanel,civicCrisesPanel,worldAffairsPanel,electionPanel,newspaper,documentaryPanel,addressPanel])assert(fn().length>100);
const cash=S.s.cash;execute('Deposit $50 billion into the sovereign wealth fund and then invest $20 billion from the sovereign wealth fund in Prism Systems');assert.equal(S.s.cash,cash-50);assert.equal(g.fund.cash,30);assert(g.fund.shares[3]>0);assert.equal(fundValue(),50);
execute('Nationalize Prism Systems');assert(g.companies[3].national);execute('Privatize Prism Systems');assert(!g.companies[3].national);
execute('Regulate the stock market');assert(g.companies.every(c=>c.regulated));execute('Set my goal to the statesman');assert.equal(g.goal,'statesman');
assert.throws(()=>validateExecutive(cleanExecutiveOps([{kind:'fund',action:'buy',index:3,amount:100000}])));
assert.throws(()=>cleanExecutiveOps([{kind:'company',index:18,action:'nationalize'}]));
for(let i=0;i<24;i++){S.m++;governanceMonth();}assert(g.companies.every(c=>c.history.length===24));assert(g.crises.length>0);assert(g.foreign.length>0);assert(g.lastBrief.length===6);
const oldPresident=S.player.n;S.m=36;recordTerm('Election defeat',42);assert.notEqual(S.player.n,oldPresident);assert.equal(g.terms[0].name,oldPresident);assert.equal(g.terms[0].share,42);assert.equal(sum(g.caucuses.map(x=>x.seats)),100);
S.term=84;loadSave(JSON.stringify(S));g=govState();assert.equal(g.terms.length,1);assert(g.fund.shares[3]>0);assert.equal(g.companies[0].history.length,24);
let old=JSON.parse(JSON.stringify(S));delete old.governance;loadSave(JSON.stringify(old));assert.equal(govState().companies.length,18);
for(const scenario of [9,10,11,12]){newGame('USA','',0,scenario,0,{seed:100+scenario});assert.equal(S.scenario,scenario);if(scenario===10)assert(S.parliament<40);if(scenario===11)assert.equal(campaignMode(),'sandbox');if(scenario===9)assert(govState().worldTension>70);loadSave(JSON.stringify(S));}
newGame('USA','',0,0,2,{seed:99});S.m=2;civicCrisisMonth();g=govState();assert(g.crises.some(x=>x.status==='Active'));const c=g.crises[0];crisisResponse(0);assert.equal(c.status,'Resolved');
console.log('Governance checks passed: 18 companies, compound fund transactions, nationalization/privatization, regulation, goal changes, 24 monthly economic/diplomatic updates, succession, new scenarios, migrations, crisis response and all dashboard renderers.');
`,ctx);
