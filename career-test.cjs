// Candidate career, phase gates, electors and presidential hand-off regression tests.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/docs/';
const ctx=vm.createContext({console,assert,innerWidth:390,localStorage:{setItem(){},getItem(){}},document:{querySelector:()=>({}),addEventListener(){}},setTimeout(){},clearTimeout(){},clearInterval(){},Date});
for(let [,file] of fs.readFileSync(root+'index.html','utf8').matchAll(/<script src="(.*?)"/g)){
  file=file.split('?')[0];if(['handbook.js','lobby.js','media-center.js','dispatch-art.js'].includes(file))continue;
  let code=fs.readFileSync(root+file,'utf8');if(file==='actions.js')code=code.split(/document\.addEventListener\(['"]click/)[0];
  vm.runInContext(code,ctx,{filename:file});
}
vm.runInContext(`
function toast(){}function panel(){}function render(){}function closeModal(){}function closePanel(){}function popup(){}function showEvent(){}function summit(){}function attackRoom(){}function crisisRoom(){}function stopAudio(){}function introScenes(){}
assert.equal(electoralStates.length,51);assert.equal(sum(electoralStates.map(x=>x[2])),538);assert.equal(new Set(electoralStates.map(x=>x[0])).size,51);
let cells=new Set(electoralStates.map(x=>x[3]+':'+x[4]));assert.equal(cells.size,51);
startCandidate({party:'dem',name:'Test Senator',senate:'TX',seed:58,age:41});
let c=S.career;assert.equal(S.player.age,41);assert(careerLocked());assert.equal(c.phase,'candidate');assert.equal(S.world.USA.leader,'Incumbent administration (fictional)');assert.equal(S.calendarStart,2029);
let tax=S.policy.tax,cash=S.s.cash,m=S.m;
assert.throws(()=>validateExecutive(cleanExecutiveOps([{kind:'policy',key:'tax',value:20}])));
assert.equal(spend(0),false);month();assert.equal(S.m,m);act('decree:0');assert.equal(S.gov,0);assert.equal(S.policy.tax,tax);assert.equal(S.s.cash,cash);
assert(careerAdvance());assert.equal(c.round,0);
assert.equal(careerChooseMate(0),'');assert.equal(c.runningMate,c.mates[0][0]);
assert.equal(careerPerform('fundraise'),'');assert(c.raised>0);assert.equal(S.s.cash,cash);assert.equal(c.actions,2);
assert.equal(careerPerform('rally'),'');assert.equal(c.campaignStates.find(s=>s.code==='TX').visits,1);
assert.equal(careerPerform('speech',{message:'Test fictional statement'}),'');assert.equal(c.actions,0);assert(careerPerform('rally'));
assert.equal(careerSetPlatform([1,1,1,1,1,1],'Test campaign','Fictional manifesto'),'');assert.equal(c.manifesto,'Fictional manifesto');
assert(careerHQ(c,careerPoll()).includes('Road to 270'));assert(careerPlatform(c).includes('Political beliefs')||careerPlatform(c).includes('POLITICAL BELIEFS'));assert(careerNews(c,careerPoll()).includes('FOX NEWS'));assert(careerPulse(c).includes('fictional social network'));
loadSave(JSON.stringify(S));c=S.career;assert.equal(c.actions,0);assert.equal(c.runningMate,c.mates[0][0]);assert.equal(c.phase,'candidate');assert(careerLocked());
for(let i=0;i<8;i++){if(c.actions>0){careerPerform('interview');careerPerform('organize');careerPerform('rest');}careerAdvance();}
assert.equal(c.phase,'counting');assert.equal(sum(Object.values(c.result.ev)),538);assert.equal(c.result.states.length,51);assert(careerElectionPanel(c,careerPoll()).includes('ROAD TO 270'));assert(!inaugurateCandidate());careerReveal();assert.equal(c.reveal,9);loadSave(JSON.stringify(S));c=S.career;assert.equal(c.reveal,9);careerReveal(true);assert.equal(c.reveal,51);
assert.equal(c.phase,c.result.winner===c.party?'president-elect':'lost');
if(c.phase==='president-elect'){assert(inaugurateCandidate());assert.equal(S.world.USA.leader,'Test Senator');assert.equal(S.career.promises.length,6);assert(!careerLocked());assert.equal(govState().vice,c.runningMate);}else{assert(!inaugurateCandidate());assert(careerLocked());}
// Deterministic strong campaign fixture reaches an actual election win and tests handoff.
startCandidate({party:'rep',name:'Winner',senate:'CA',seed:7});c=S.career;careerChooseMate(1);c.trust=95;c.recognition=96;c.energy=90;c.partyUnity=93;c.momentum=19;c.campaignStates.forEach(x=>x.field=14);
c.round=7;careerAdvance();careerReveal(true);assert.equal(c.phase,'president-elect');assert(inaugurateCandidate());assert.equal(S.player.party,'Republican Party');assert.equal(S.calendarStart,2029);assert.equal(date(0),'January 2029');assert(!careerLocked());assert(careerAgenda().includes('Campaign promises'));assert.equal(validateExecutive(cleanExecutiveOps([{kind:'policy',key:'tax',value:20}])),0);loadSave(JSON.stringify(S));assert.equal(S.career.phase,'president');
// Weak independent ticket loses; world power stays unavailable. A direct sandbox remains separate.
startCandidate({party:'lib',name:'Loss',senate:'OH',seed:2});c=S.career;careerChooseMate(0);c.trust=10;c.recognition=10;c.momentum=-20;c.round=7;careerAdvance();careerReveal(true);assert.equal(c.phase,'lost');assert(!inaugurateCandidate());assert(careerLocked());assert.equal(sum(Object.values(c.result.ev)),538);
newGame('IND','',0,0,2,{seed:16});assert(!careerLocked());assert.equal(S.home,'IND');
console.log('Career tests passed: 51 jurisdictions, 538 votes, nomination, separate funds, platform and running mate, campaign turns, save/resume, election reveal, defeat, successful inauguration, power gates and legacy sandbox.');
`,ctx);
