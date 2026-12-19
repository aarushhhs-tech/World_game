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
const examples=Object.values(vm.runInNewContext('('+fs.readFileSync(base+'handbook.js','utf8').split('const groups=')[1].split('};')[0]+'})')).flat();
ctx.examples=examples;
vm.runInContext(`
let screen='',html='',lastPanel='',feedback='';
function fly(x,y,zoom){assert(Number.isFinite(x+y+zoom)&&zoom>0);screen='map'}
function popup(title,body){screen=title;html=body}
function toast(t){feedback=t}
function panel(k,t){lastPanel=k+':'+t}
function closeModal(){} function closePanel(){} function render(){save()}function introScenes(){}
function summit(){}function crisisRoom(){}function stopAudio(){}
(async()=>{
newGame('USA','',0,0,0,{seed:3});
assert.equal(priorityAction(),'event');assert(briefBody().includes('Decide now'));
act('event');assert(html.includes('Subsidize'));act('answer:0');
assert.equal(S.lastDecision.month,0);assert.equal(S.m,0);
assert(briefBody().includes('DECISION FILED'));assert(!briefBody().includes('data-a="turn"'));
save();loadSave(JSON.stringify(S));assert(briefingPanel().includes('Subsidize'));
newGame('USA','',0,0,0,{seed:72});S.events=[];S.crisis=null;S.dyn=null;S.summit=-1;
for(const x of examples){
 const t=normalizeOrder(x.toLowerCase()),k=targetFor(t);
 let route=dispatchOrder(x)||localExecutivePlan(x)?.operations?.[0].kind||directOrder(t,k,-1);
 if(!route){
   const known=mandateCommand(x)||governanceCommand(x)||/mode$|^Open sandbox$/.test(x)||offline(x,k,-1,'').newsHeadline==='President signs national holiday';
   assert(known,x);
 }
}
for(const [text,value] of [['Show airforce','military:Air Force'],['Deploy navy','pickStation:1'],['Attack India','dip:IND:7'],['Conquer Canada','dip:CAN:7'],['Next day','elapse:24'],['Show wars','fronts'],['Buy fighter jets','buy:14']]) assert.equal(dispatchOrder(text),value,text);
const ops=localExecutivePlan('Send 2 navy formations to India').operations;
assert.equal(ops[0].count,2);assert.equal(ops[0].branch,1);assert.equal(ops[0].country,'IND');
await issue('Show air force');assert.equal(lastPanel,'military:Air Force');
await issue('attack India');assert.equal(screen,'Declare war');assert(!war('IND'));
act('war:IND');assert(war('IND'));
act('fronts');assert(html.includes('View front'));assert(!warsPanel().includes('leads by 0'));
mapEl.clientWidth=390;mapEl.clientHeight=580;act('theater:USA:IND');assert.equal(screen,'map');assert.equal(layer,5);
act('conflict:USA:IND');assert.equal(screen,'Field dispatch');assert(html.includes('Regroup'));
act('posture:IND:1');assert.equal(conflict('USA','IND').posture,1);
act('calendar');assert(html.includes('+1 hour'));
await elapse(1);assert.equal(almanac().hour,9);
await elapse(24);assert.equal(almanac().hour,33);
await elapse(168);assert.equal(almanac().hour,58);assert.notEqual(almanac().alert,null);
save();loadSave(JSON.stringify(S));assert.equal(almanac().hour,58);
await elapse(1);assert.equal(almanac().hour,58);
act('respondDay:1');assert.equal(almanac().answered,1);
act('respondDay:1');assert.equal(almanac().answered,1);
await elapse(168);assert.equal(conflict('USA','IND').fatigue,4);
act('respondDay:1');month();assert.equal(S.m,1);assert.equal(almanac().hour,8);
assert.equal(conflict('USA','IND')?.fatigue,16);
act('floor');assert.equal(whipCount(0).length,100);assert(html.includes('Call vote'));
act('whip:0:3');assert.equal(almanac().lobby,3);act('rollCall:0');assert.equal(almanac().voteMonth,S.m);
const presTax=S.policy.tax;await issue('What happens if I abolish income tax?');assert(html.includes('0% income tax'));assert.equal(S.policy.tax,presTax);
act('livingCosts');assert(html.includes('Freight index'));assert.equal(livingCosts().history.length,1);act('outlook');assert(html.includes('treasury'));
act('phoneDesk');assert(html.includes('India'));
save();loadSave(JSON.stringify(S));assert.equal(conflict('USA','IND').posture,1);
const wrong=JSON.parse(JSON.stringify(S));wrong.almanac.hour=-1;assert.throws(()=>validateSave(wrong));
delete S.almanac;save();loadSave(JSON.stringify(S));assert.equal(almanac().hour,8);
console.log(examples.length,'guide examples scanned. Calendar, confirmation, front reports, desk actions and migration passed.');
})()
`,ctx).catch(err=>{console.error(err);process.exitCode=1});
