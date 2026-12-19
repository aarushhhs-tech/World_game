'use strict';
// Avery is a fictional, non-partisan guide. Navigation shortcuts never submit
// orders, spend money, advance the clock or choose political positions.
const advisorLessons={
 lobby:[
  {title:'Welcome to The World Game',text:'I’m Avery Shaw, your fictional advisor. Try Blackout for a quick crisis. Start as a senator to earn the presidency, or choose Direct presidency to govern immediately.',target:'#campaignLobby .lobbyActions',label:'Show game modes'},
  {title:'Keep your campaigns',text:'Continue campaign resumes your autosave. The archive stores three manual saves; Download backup makes a portable copy.',target:'#campaignLobby .lobbyArchive',label:'Show archive'}
 ],
 primary:[{title:'Win the nomination',text:'Three rounds award up to 300 fictional delegates. Your choices affect trust, party unity and endorsements. Secure 151 to reach the general election.',target:'.primary-panel',label:'Show delegate count'}],
 nomination:[
  {title:'Build your candidate',text:'Enter your senator’s name, age and home state. Pick a party and slogan. These are the foundations of your fictional election campaign.',target:'#candidateName',label:'Show profile'},
  {title:'Choose your own beliefs',text:'Party labels are starting archetypes, not a requirement to follow a fixed ideology. You can customize all six policy positions in campaign headquarters.',target:'.party-picker',label:'Show parties'},
  {title:'Accept your nomination',text:'Select a primary or begin already nominated. Begin campaign opens the selected race. You earn presidential power by winning the election.',target:'[data-a="candidateStart"]',label:'Show nomination button'}
 ],
 candidate:[
  {title:'Welcome, Senator',text:'This is campaign headquarters. You have eight campaign rounds and three actions per round. Your campaign account is separate from the national treasury.',go:'tab:hq',target:'.career-stats',label:'Show campaign dashboard'},
  {title:'Build your platform and ticket',text:'Open Platform & ticket, pick your policy beliefs and publish your platform. Choose a fictional running mate before advancing the campaign.',go:'tab:platform',target:'.mate-grid',label:'Show ticket choices',done:s=>!!s.career.runningMate,doneText:'Running mate selected.'},
  {title:'Read the electoral map',text:'Each tile shows a state and its electoral votes. Select a state to inspect its simulated support. A presidential ticket normally needs 270 of 538 electoral votes.',go:'tab:hq',target:'.election-map',label:'Show electoral map'},
  {title:'Use your campaign actions',text:'Fundraising raises fictional campaign funds. Rallies, debate, interviews, organization and Senate work use actions; campaigns also consume energy. Rest can restore it.',go:'tab:hq',target:'.action-grid',label:'Show actions',done:s=>s.career.raised>0||s.career.spent>0||s.career.round>0||s.career.actions<3,doneText:'Campaign action completed.'},
  {title:'Follow the media',text:'The media center and Pulse show fictional coverage, public reactions and your campaign updates. The news links lead to real outlets, but in-game coverage is invented.',go:'tab:news',target:'.outlet-grid',label:'Open media center'},
  {title:'Move the campaign forward',text:'When you’re ready, advance the campaign round. Each round replenishes your action allowance. Respond to unexpected campaign events as they arise.',go:'tab:hq',target:'[data-cmd="advance"]',label:'Show advance button',done:s=>s.career.round>0,doneText:'You have advanced a campaign round.'},
  {title:'Your goal: election night',text:'Finish all eight rounds to reach election night. You must win before the world and executive departments unlock. I’ll meet you again when counting starts.',go:'tab:hq',target:'.electoral-count',label:'Show projected electoral votes'}
 ],
 counting:[
  {title:'Election night has arrived',text:'Welcome to the count. The scoreboard totals called electoral votes. Uncalled states are still pending; the game reveals the fictional result in batches.',target:'.results-score',label:'Show scoreboard'},
  {title:'Follow the returns',text:'Call next states reveals nine jurisdictions at a time. Finish counting reveals them all. You do not need to do any more campaigning.',target:'[data-cmd="reveal"]',label:'Show counting controls',done:s=>s.career.reveal>0,doneText:'Election returns are coming in.'}
 ],
 'president-elect':[
  {title:'Congratulations, President-elect',text:'You won the election. Take the oath to unlock the presidency, your country’s treasury, military, world map and presidential command system. Your campaign promises carry over.',target:'[data-cmd="inaugurate"]',label:'Show inauguration'}
 ],
 lost:[
  {title:'The race is over',text:'You did not win this fictional election. You remain a senator: presidential authority stays locked. You may start another campaign four years later or return to the main menu.',target:'[data-cmd="retry"]',label:'Show next election'}
 ],
 president:[
  {title:'Welcome, President',text:'You now run your nation. The world map is your command center. Pan and zoom, or select a country or region to inspect its government, economy and relations.',go:'world',target:'#map',label:'Show world map'},
  {title:'Begin with your briefing',text:'Read the national indicators and presidential briefing to understand approval, stability, economic conditions and unfolding events. Check the briefing each time you return.',target:'#stats',label:'Show national indicators'},
  {title:'Issue your own orders',text:'Type your own presidential order in the command box. Try “Show economy” as a harmless example. Some orders require a preview, resources or approval; broad interpretations need the optional AI backend.',go:'example',target:'#order',label:'Fill example command'},
  {title:'Manage the economy',text:'Review the budget, taxes, jobs, debt and stock market. Policies can have monthly effects; the treasury and the country’s GDP are not the same thing.',go:'economy',target:'#sheet',label:'Open economy'},
  {title:'Your armed forces',text:'Open Military to review your army, navy, air force and supply. Deployments and conflicts take time and resources, and can trigger diplomatic and domestic consequences.',go:'military',target:'#sheet',label:'Open military'},
  {title:'Meet the world',text:'Diplomacy lets you inspect international relations, negotiate agreements and respond to external events. Decisions affect other governments as well as your country.',go:'diplomacy',target:'#sheet',label:'Open diplomacy'},
  {title:'Govern at home',text:'Domestic policy affects public approval, unrest and stability. Government institutions, elections and lawful constraints matter in realistic mode; sandbox gives you a different ruleset.',go:'domestic',target:'#sheet',label:'Open domestic affairs'},
  {title:'Listen to your government',text:'The Cabinet and briefing offer reports from advisers. Visit More for the government, exchange, media center and other departments. If you won an election, check Campaign promises in the briefing.',go:'cabinet',target:'#sheet',label:'Open cabinet'},
  {title:'Advance the month',text:'Advance time opens a calendar. Take short steps for calls or choose Next month. Monthly settlement processes budgets, troop movement, events and other consequences. Normal campaigns have a limited number of orders per month. You decide when time moves; the advisor never advances it.',go:'world',target:'#next',label:'Show time control'},
  {title:'Save and keep playing',text:'Your campaign autosaves locally. Main menu has manual slots and downloadable backups. Export a backup before clearing browser data. I’ll still be here when you need advice.',go:'world',target:'#mainMenu',label:'Show main menu'}
 ]
};
function advisorStage(s){const p=s?.career?.phase;return p&&Object.hasOwn(advisorLessons,p)?p:'president';}
function advisorProgress(s,stage){
 const old=s.advisor&&typeof s.advisor==='object'&&!Array.isArray(s.advisor)?s.advisor:{};
 // Use a constrained record only: imported saves cannot supply UI markup or commands.
 const rec=old[stage],max=advisorLessons[stage].length-1;
 const valid=rec&&typeof rec==='object'&&!Array.isArray(rec);
 const next={step:valid&&Number.isInteger(rec.step)?Math.max(0,Math.min(max,rec.step)):0,mode:valid&&['open','minimized','finished'].includes(rec.mode)?rec.mode:'open'};
 return next;
}
function advisorHint(s,stage){
 const c=s.career;
 if(stage==='lobby')return 'Choose a senator career or direct presidency. The campaign archive keeps your manual slots and backup options together.';
 if(stage==='nomination')return 'Choose the identity and party you want to roleplay. You can personalize your policy platform in the next screen.';
 if(stage==='primary')return c.primary.result||'Select a response to advance the nomination contest.';
 if(stage==='candidate'){
  if(!c.runningMate)return 'Your ticket is incomplete. Open Platform & ticket and choose a running mate.';
  if(c.event&&!c.event.resolved)return 'A campaign event is awaiting your response in Headquarters.';
  if(!c.actions)return 'You have used all three campaign actions. Advance the round when you’re ready.';
  if(c.cash<3)return 'Campaign funds are low. Fundraising is available without a campaign fee.';
  if(c.energy<35)return 'Your energy is low. Consider using Rest and prepare before advancing.';
  return 'Round '+(c.round+1)+' of 8 · '+c.actions+' actions left. Review your polling, finances and campaign updates before choosing your next move.';
 }
 if(stage==='counting')return c.reveal+' of 51 jurisdictions called. Continue revealing the fictional electoral returns.';
 if(stage==='president-elect')return 'The election is won. Take the oath when you’re ready to start governing.';
 if(stage==='lost')return 'You still hold your Senate role. A new election attempt is available.';
 if(s.ending)return 'Your administration has reached an ending. Review your legacy and archive your campaign.';
 if(s.governance?.inquiry?.active)return 'Congress has opened an inquiry. Open More → Oversight to review the vote and respond.';
 const pending=s.executive?.offers?.find(x=>x.status==='Pending'&&x.stage==='Counteroffer')||s.executive?.offers?.find(x=>x.status==='Pending'&&x.stage);
 if(pending)return pending.stage+' · open More → Treaty desk for the timeline and available choices. '+(pending.stage==='Counteroffer'?'Reply before the offer expires.':'Only a ratified deal moves funds or borders.');
 if(s.crisis)return 'An active national crisis needs attention. Read the crisis report and evaluate its choices.';
 if(s.alert)return 'An active security alert needs attention. Review the briefing before advancing time.';
 if(s.s.approval<30)return 'Approval is low. Review the domestic situation and current public concerns.';
 if(s.s.supply<15)return 'Supplies are low. New deployments may be delayed. Review defense funding and upkeep.';
 if(s.s.cash===0)return 'The treasury is depleted. Review the economy and monthly budget.';
 if(Array.isArray(s.wars)&&s.wars.some(w=>w.p?.includes(s.home)))return 'There are ongoing conflicts. Check Military and World affairs for updates before advancing time.';
 if(s.term-s.m<=4&&!s.decrees?.includes(0))return 'An election is approaching. Check Domestic → Elections to review approval, debate and campaign before the ballot.';
 if(s.ap===0)return 'You have used your monthly orders. Review the results and advance time when ready.';
 return 'Review your briefing, choose a policy or department, and advance time once you’re satisfied with your decisions.';
}
let advisorRoot=null,advisorMount=null,advisorSignature='',advisorTarget=null,advisorPending=false,advisorBriefMode=false;
const advisorTransient={lobby:{step:0,mode:'minimized'},nomination:{step:0,mode:'open'}};
function advisorSurface(){
 const lobby=document.getElementById('campaignLobby'),trail=document.getElementById('campaignTrail'),dialog=document.getElementById('modal');
 if(lobby?.open&&lobby.classList?.contains('bo-running'))return null;
 if(lobby?.open)return {mount:lobby,stage:'lobby'};
 if(dialog?.open&&dialog.querySelector('#candidateName'))return {mount:dialog,stage:'nomination'};
 // Avoid placing a second layer above crises, news, save dialogs and cinematics.
 if(Array.from(document.querySelectorAll('dialog[open]')).some(d=>d!==trail))return null;
 if(trail?.open&&careerLocked())return {mount:trail,stage:advisorStage(S)};
 if(careerLocked()||document.body.classList.contains('lobby-open'))return null;
 return {mount:document.body,stage:'president'};
}
function advisorGet(stage){return advisorTransient[stage]||advisorProgress(S,stage);}
function advisorSet(stage,rec){
 if(advisorTransient[stage])Object.assign(advisorTransient[stage],rec);
 else{if(!S.advisor||typeof S.advisor!=='object'||Array.isArray(S.advisor))S.advisor={};S.advisor[stage]=rec;save();}
}
function advisorClearTarget(){if(advisorTarget){advisorTarget.classList.remove('advisor-highlight');advisorTarget=null;}}
function advisorPoint(step,surface,scroll=false){
 advisorClearTarget();if(!step?.target||!surface)return;
 const el=surface.mount.querySelector(step.target);
 if(!el||!el.getClientRects().length)return;
 // Do not wrap the giant map or full-screen department with an animated outline.
 advisorTarget=el;el.classList.add('advisor-highlight');
 if(scroll&&surface.stage!=='president')el.scrollIntoView({block:'start',inline:'nearest',behavior:'auto'});
 if(scroll&&surface.stage==='president'&&el.id==='order')el.focus({preventScroll:true});
 if(scroll&&surface.stage==='president'&&['next','mainMenu'].includes(el.id))el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'auto'});
}
function advisorShow(step,surface){
 if(!step)return;
 if(surface.stage==='candidate'&&step.go&&step.go!=='tab:'+S.career.tab)careerUI(step.go);
 else if(surface.stage==='president'&&step.go){
  if(busy)return;
  if(step.go==='example'){act('world');const input=document.getElementById('order');if(!input.value.trim())input.value='Show economy';}
  else act(step.go);
 }
 advisorSync(true);
 // Renders may replace the target, so find the real current element again.
 advisorPoint(step,advisorSurface(),true);
}
function advisorOpen(restart=false){
 if(typeof document.createElement!=='function'||!document.body)return;
 const surf=advisorSurface();if(!surf)return;
 const rec=advisorGet(surf.stage);
 if(restart){rec.step=0;rec.mode='open';advisorBriefMode=false;}
 else if(rec.mode!=='finished'){rec.mode='open';advisorBriefMode=false;}
 else advisorBriefMode=true;
 advisorSet(surf.stage,rec);advisorSync(true,true);
}
function advisorSync(force=false,opened=false){
 if(typeof document.createElement!=='function'||!document.body)return;
 const surf=advisorSurface();
 if(!surf){advisorRoot?.remove();advisorMount=null;advisorSignature='';advisorClearTarget();return;}
 const {mount,stage}=surf,lessons=advisorLessons[stage],rec=advisorGet(stage);
 const changed=advisorMount!==mount||advisorRoot?.dataset.stage!==stage;
 if(changed&&!opened)advisorBriefMode=false;
 const liveBrief=advisorBriefMode;
 const isOpen=rec.mode==='open'||liveBrief;
 const step=lessons[rec.step],done=!!step.done?.(S),hint=advisorHint(S,stage);
 const signature=[stage,rec.step,rec.mode,isOpen,liveBrief,done,hint].join('|');
 if(!advisorRoot){
  advisorRoot=document.createElement('aside');advisorRoot.id='gameAdvisor';advisorRoot.setAttribute('aria-label','Avery Shaw, game advisor');
  advisorRoot.addEventListener('click',e=>{
   const b=e.target.closest('[data-advisor]');if(!b)return;e.preventDefault();e.stopPropagation();
   const surface=advisorSurface();if(!surface)return;
   const stage=surface.stage,rec=advisorGet(stage),steps=advisorLessons[stage];
   switch(b.dataset.advisor){
    case 'open':return advisorOpen();
    case 'restart':return advisorOpen(true);
    case 'brief':advisorBriefMode=true;break;
    case 'resume':advisorBriefMode=false;rec.mode='open';advisorSet(stage,rec);break;
    case 'hide':
     if(rec.mode==='open')rec.mode='minimized';
     advisorBriefMode=false;advisorRoot.dataset.expanded='';advisorSet(stage,rec);break;
    case 'skip':rec.mode='finished';advisorBriefMode=false;advisorRoot.dataset.expanded='';advisorSet(stage,rec);break;
    case 'back':rec.step=Math.max(0,rec.step-1);advisorSet(stage,rec);break;
    case 'next':
     if(rec.step===steps.length-1){rec.mode='finished';advisorBriefMode=false;advisorRoot.dataset.expanded='';}
     else rec.step++;
     advisorSet(stage,rec);break;
    case 'show':return advisorShow(steps[rec.step],surface);
   }
   advisorSync(true);
  });
 }
 if(advisorRoot.parentElement!==mount){mount.append(advisorRoot);advisorMount=mount;}
 advisorRoot.dataset.stage=stage;
 advisorRoot.dataset.expanded=liveBrief?'brief':isOpen?'guide':'';
 advisorRoot.classList.toggle('advisor-over-sheet',stage==='president'&&!document.getElementById('sheet')?.hidden);
 if(force||signature!==advisorSignature||changed){
  advisorSignature=signature;
  advisorRoot.innerHTML=isOpen?
    '<div class="advisor-bubble"><div class="advisor-header"><span class="advisor-avatar" aria-hidden="true">'+portrait('Avery Shaw',10)+'</span><div><b>Avery Shaw</b><small>'+ (stage==='candidate'||stage==='counting'?'Campaign advisor':'Your game advisor')+' · fictional</small></div><button type="button" data-advisor="hide" aria-label="Minimize advisor" title="Minimize advisor">−</button></div><div class="advisor-message" aria-live="polite">'+
    (liveBrief?'<small class="advisor-kicker">CURRENT BRIEFING</small><h3>What to do next</h3><p></p><div class="advisor-actions">'+(rec.mode!=='finished'?'<button type="button" data-advisor="resume">Resume lesson</button>':'')+'<button type="button" data-advisor="restart">Restart walkthrough</button></div>':
    '<small class="advisor-kicker">GUIDED WALKTHROUGH · '+(rec.step+1)+' / '+lessons.length+'</small><div class="advisor-progress" aria-hidden="true"><span style="width:'+((rec.step+1)/lessons.length*100)+'%"></span></div><h3></h3><p></p>'+(done?'<div class="advisor-done"></div>':'')+'<button class="advisor-show" type="button" data-advisor="show"></button><div class="advisor-actions"><button type="button" data-advisor="back" '+(rec.step===0?'disabled':'')+'>Back</button><button type="button" class="gold" data-advisor="next">'+(rec.step===lessons.length-1?'Finish':'Next')+'</button><button type="button" class="advisor-skip" data-advisor="skip">Skip</button></div><button class="advisor-brief-link" type="button" data-advisor="brief">What should I do now?</button>')+'</div></div>':
    '<button class="advisor-launch" type="button" data-advisor="open" aria-label="Open game advisor"><span class="advisor-launch-dot"></span><span>Advisor</span><small>?</small></button>';
  if(isOpen){
   advisorRoot.querySelector('.advisor-message p').textContent=liveBrief?hint:step.text;
   if(!liveBrief){
    advisorRoot.querySelector('h3').textContent=step.title;advisorRoot.querySelector('.advisor-show').textContent=step.label;
    if(done)advisorRoot.querySelector('.advisor-done').textContent='✓ '+step.doneText;
   }
  }
 }
 if(isOpen&&!liveBrief)advisorPoint(step,surf);else advisorClearTarget();
}
function advisorQueue(){if(typeof requestAnimationFrame!=='function'||advisorPending)return;advisorPending=true;requestAnimationFrame(()=>{advisorPending=false;advisorSync();});}
if(typeof document.createElement==='function'&&document.body){
 // Native dialogs enter the top layer. Keep the bubble inside the active
 // campaign/dialog so it remains clickable; hide it over unrelated modals.
 document.addEventListener('close',advisorQueue,true);
 new MutationObserver(advisorQueue).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 advisorSync();
}
