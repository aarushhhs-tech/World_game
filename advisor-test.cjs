// Advisor logic and top-layer lifecycle test, with a small DOM fixture.
// Browser rendering and physical-device checks are separate from this test.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Element{
 constructor(id=''){this.id=id;this.dataset={};this.hidden=false;this.open=false;this.parentElement=null;this.children=[];this.nodes={};this.handlers={};const classes=new Set();this.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)};}
 set innerHTML(value){this.markup=value;this.nodes={};for(const k of ['.advisor-message p','h3','.advisor-show','.advisor-done'])this.nodes[k]=new Element(k);}
 get innerHTML(){return this.markup||'';}
 querySelector(k){return this.nodes[k]||null;}
 getClientRects(){return [{}];}
 append(e){e.remove();this.children.push(e);e.parentElement=this;}
 remove(){if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null;}}
 setAttribute(){}
 addEventListener(k,fn){this.handlers[k]=fn;}
 clickAction(action){this.handlers.click({target:{closest:()=>({dataset:{advisor:action}})},preventDefault(){},stopPropagation(){}});}
 scrollIntoView(){this.scrolled=true;}
 focus(){this.focused=true;}
}
const body=new Element('body'),lobby=new Element('campaignLobby'),trail=new Element('campaignTrail'),modal=new Element('modal'),sheet=new Element('sheet'),order=new Element('order');
order.value='';sheet.hidden=true;const nodes={campaignLobby:lobby,campaignTrail:trail,modal,sheet,order};
const commands=[],writes=[];
const context=vm.createContext({console,assert,body,lobby,trail,modal,sheet,order,commands,writes,
 document:{body,getElementById:k=>nodes[k]||null,querySelectorAll:()=>[lobby,trail,modal].filter(d=>d.open)},
 portrait:()=>'<svg></svg>',save:()=>writes.push(1),act:k=>commands.push(k),careerUI:k=>commands.push(k),busy:false,Element});
vm.runInContext(fs.readFileSync(__dirname+'/docs/advisor.js','utf8'),context);
vm.runInContext(`
document.createElement=()=>new Element();
let S={m:0,ap:6,s:{approval:64,cash:100},wars:[],career:{phase:'candidate',round:0,actions:3,runningMate:'',cash:20,energy:90,raised:0,spent:0,reveal:0}};
function careerLocked(){return S.career&&S.career.phase!=='president';}
assert.equal(advisorStage(S),'candidate');
assert.equal(advisorProgress(S,'candidate').step,0);
assert.match(advisorHint(S,'candidate'),/running mate/);
S.advisor={candidate:{step:999,mode:'unknown'}};assert.equal(advisorProgress(S,'candidate').step,advisorLessons.candidate.length-1);
assert.equal(advisorProgress(S,'candidate').mode,'open');delete S.advisor;
lobby.open=true;advisorSync();assert.equal(advisorRoot.parentElement,lobby);assert.equal(advisorRoot.dataset.expanded,'');
advisorOpen(true);assert.equal(advisorRoot.dataset.expanded,'guide');assert.match(advisorRoot.innerHTML,/GUIDED WALKTHROUGH/);
lobby.open=false;modal.open=true;modal.nodes['#candidateName']=new Element();advisorSync();assert.equal(advisorRoot.parentElement,modal);assert.equal(advisorRoot.dataset.stage,'nomination');
modal.open=false;trail.open=true;advisorSync();assert.equal(advisorRoot.parentElement,trail);assert.equal(advisorRoot.dataset.stage,'candidate');assert.equal(advisorRoot.dataset.expanded,'guide');
advisorRoot.clickAction('next');assert.equal(S.advisor.candidate.step,1);
advisorRoot.clickAction('show');assert.equal(commands.at(-1),'tab:platform');
S.career.runningMate='Fictional VP';advisorSync();assert.match(advisorRoot.querySelector('.advisor-done').textContent,/selected/);
advisorRoot.clickAction('brief');assert.equal(advisorRoot.dataset.expanded,'brief');assert.match(advisorRoot.querySelector('.advisor-message p').textContent,/Round 1/);
S.career.actions=0;advisorSync();assert.match(advisorRoot.querySelector('.advisor-message p').textContent,/all three/);
advisorRoot.clickAction('resume');assert.equal(advisorRoot.dataset.expanded,'guide');assert.equal(S.advisor.candidate.step,1);
advisorRoot.clickAction('hide');assert.equal(S.advisor.candidate.mode,'minimized');assert.equal(advisorRoot.dataset.expanded,'');
S=JSON.parse(JSON.stringify(S));advisorSync();assert.equal(advisorRoot.dataset.expanded,'');advisorRoot.clickAction('open');assert.equal(advisorRoot.dataset.expanded,'guide');assert.equal(S.advisor.candidate.step,1);
advisorRoot.clickAction('skip');assert.equal(S.advisor.candidate.mode,'finished');advisorRoot.clickAction('open');assert.equal(advisorRoot.dataset.expanded,'brief');advisorRoot.clickAction('restart');assert.equal(S.advisor.candidate.step,0);
S.career.phase='counting';S.career.reveal=9;advisorSync();assert.equal(advisorRoot.dataset.stage,'counting');assert.match(advisorHint(S,'counting'),/9 of 51/);
S.career.phase='lost';advisorSync();assert.equal(advisorRoot.dataset.stage,'lost');assert.match(advisorHint(S,'lost'),/Senate/);
S.career.phase='president-elect';advisorSync();assert.equal(advisorRoot.dataset.stage,'president-elect');
S.career.phase='president';trail.open=false;advisorSync();assert.equal(advisorRoot.parentElement,body);assert.equal(advisorRoot.dataset.stage,'president');assert.equal(advisorRoot.dataset.expanded,'guide');
advisorRoot.clickAction('next');advisorRoot.clickAction('next');advisorRoot.clickAction('show');assert.equal(order.value,'Show economy');assert.equal(commands.at(-1),'world');assert.equal(S.m,0);assert.equal(S.ap,6);
modal.open=true;delete modal.nodes['#candidateName'];advisorSync();assert.equal(advisorRoot.parentElement,null);modal.open=false;advisorSync();assert.equal(advisorRoot.parentElement,body);assert.equal(S.advisor.president.step,2);
const safe=new Set(['world','example','economy','military','diplomacy','domestic','cabinet']);assert(advisorLessons.president.every(x=>!x.go||safe.has(x.go)));assert(advisorLessons.candidate.every(x=>!x.go||x.go.startsWith('tab:')));
assert(writes.length>0);console.log('Advisor tests passed: lobby, nomination, campaign/defeat/counting/inauguration, presidential guide, live suggestions, safe navigation, skip/reopen/reset, saved progress, and modal lifecycle.');
`,context);
