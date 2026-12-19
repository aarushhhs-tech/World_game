'use strict';
// Fictional institutions and stateful negotiations. Values are in billions.
function pendingTreaties(){return executiveState().offers.filter(x=>x.status==='Pending')}
function treatyPartner(x){return x.from===S.home?x.operation.to:x.from}
function treatyName(x){return atlas[x.operation.origin].a[x.operation.index][0]}
function treatyStep(x,stage,detail,wait=1){
  x.stage=stage;x.reason=detail;x.due=S.m+wait;
  x.history.push({m:S.m,stage,detail});
  executiveLog(treatyName(x)+' · '+stage,detail,'territory',[treatyPartner(x)]);
}
function endTreaty(x,why,status='Rejected'){
  x.status=status;relations(treatyPartner(x),-2);
  treatyStep(x,status,why+' No payment or border change.',0);
}
function openTreaty(o){
  const e=executiveState(),key=o.origin+':'+o.index;
  if(e.offers.length>=100)e.offers.splice(e.offers.findIndex(x=>x.status!=='Pending'),1);
  const x={id:++e.serial,key,from:regionOwner(o.origin,o.index),operation:{...o},m:S.m,status:'Pending',history:[],original:o.amount,protections:false,rounds:0};
  e.offers.push(x);
  const selling=x.from===S.home;
  change({approval:selling?-3:1,trust:-1});S.parliament=clamp(S.parliament-(selling?3:1));
  if(selling&&o.origin===S.home)S.regions[o.index].unrest=clamp(S.regions[o.index].unrest+6);
  govState().worldTension=clamp(govState().worldTension+2);
  treatyStep(x,'Negotiation',raw(treatyPartner(x))+' reviews '+money(o.amount)+'. '+(selling?'Residents demand a vote. Approval −3, legislature −3.':'The opposition questions the purchase cost.')+' No funds have moved.');
}
function treatyCapacity(x){
  const k=x.operation.to;
  return k===S.home?S.s.cash:round(executiveCountry(k).cash+S.world[k].gdp*(x.credit?1.25:.30));
}
function treatyVote(x){
  const publicSupport=x.from===S.home&&x.operation.origin===S.home?S.regions[x.operation.index].app:S.s.approval;
  const votes=Math.round(clamp(S.parliament*.55+sum(govState().caucuses.map(c=>c.seats*c.support/100))*.25+publicSupport*.2+(x.protections?9:-4)-(x.credit?5:0)));
  return {votes,publicSupport};
}
function treatyMonth(x){
  const o=x.operation,k=treatyPartner(x),name=raw(k);
  if(regionOwner(o.origin,o.index)!==x.from||war(k)||S.sanctions.includes(k)||executiveState().occupations[x.key]||o.origin===S.home&&S.regions[o.index].occupied)return endTreaty(x,'Ownership, sanctions or conflict prevented settlement.');
  if(x.stage==='Counteroffer')return endTreaty(x,'The counteroffer expired.','Expired');
  if(x.stage==='Negotiation'){
    const cap=treatyCapacity(x);
    if(rel(k)<-35)return endTreaty(x,name+' broke off talks because of poor relations.');
    const floor=round(S.world[k].gdp*province(o.origin,o.index).share*.55);
    if((o.to!==S.home&&o.amount>cap)||(o.to===S.home&&o.amount<floor)){
      if(x.rounds>=3)return endTreaty(x,'Negotiators failed to agree after three revisions.');
      x.counter=o.to===S.home?floor:round(cap*.88);
      return treatyStep(x,'Counteroffer',name+' proposes '+money(x.counter)+' instead of '+money(o.amount)+'. Answer within three months through Treaty desk.',3);
    }
    relations(k,2);
    return treatyStep(x,'Public hearing',name+' agrees in principle. Local representatives request guarantees for residents. You may add protections before the vote.');
  }
  if(x.stage==='Public hearing'){
    const {votes,publicSupport}=treatyVote(x);
    x.votes=votes;change({trust:x.protections?2:-2,approval:publicSupport>=50?1:-2});
    if(votes<51)return endTreaty(x,'Legislature voted '+votes+'–'+(100-votes)+'. A majority was required.');
    return treatyStep(x,'Judicial review','Legislature approved '+votes+'–'+(100-votes)+'. A constitutional challenge now goes to the Supreme Court.');
  }
  if(x.stage==='Judicial review'){
    const decision=Math.round(clamp(42+S.s.trust*.25+(x.protections?19:-10)-S.court*.2+(x.votes-50)*.45+(seed(S.seed+x.id*83)-.5)*16));
    if(decision<50){adjust('trust',-3);return endTreaty(x,'The court upheld the challenge over resident rights and procedure.');}
    if(o.amount>treatyCapacity(x)||rel(k)<-25)return endTreaty(x,'Financing or diplomatic consent fell through at closing.');
    x.status='Ratified';treatyStep(x,'Ratified','Court clears the agreement. Ownership and payment settle at '+money(o.amount)+'.',0);
    applyTerritory(o);
    const asset=executiveState().territory[x.key];
    const shock=clamp(asset.gdp/Math.max(S.s.gdp,1)*100,0,10);
    change({jobs:(x.from===S.home?.14:-.04)*shock,inflation:.05*shock});
    x.settlement={gdp:asset.gdp,pop:asset.pop,cash:x.from===S.home?o.amount:-o.amount};
    if(S.trade.includes(k))adjust('rep',2);
    if(x.credit){const f=executiveCountry(k);f.service=round((f.service||0)+o.amount/240);}
    for(const a of S.agents.filter(a=>a!==k&&a!==S.home))relations(a,ally(a,k)?2:-1);
    if(x.protections)change({stability:2,approval:2});
  }
}
function treatyAction(id,action,value){
  const x=pendingTreaties().find(x=>x.id===id);if(!x||careerLocked())return 'Treaty unavailable.';
  const o=x.operation;
  if(action==='withdraw'){checkpoint();endTreaty(x,'The administration withdrew the proposal.','Withdrawn');return '';}
  if(action==='protect'&&!x.protections&&['Public hearing','Negotiation','Counteroffer'].includes(x.stage)){
    if(!spend(5,'charter'+id))return 'Requires an order and $5B in standard play.';
    x.protections=true;
    x.history.push({stage:'Resident charter',m:S.m,detail:'Rights guarantees and transition funding improve the legislative outlook.'});
    executiveLog(treatyName(x)+' · resident charter','A transition fund and civil guarantees are attached.','territory',[treatyPartner(x)]);return '';
  }
  if(x.stage!=='Counteroffer'||!['accept','revise','credit'].includes(action))return 'No counteroffer to answer.';
  const price=action==='accept'?x.counter:action==='credit'?o.amount:value;
  if(!Number.isFinite(price)||price<0||price>1e7||o.to===S.home&&price>S.s.cash)return 'Enter an affordable price in billions.';
  if(action==='credit'&&(x.credit||o.to===S.home))return 'Financing unavailable.';
  checkpoint();o.amount=round(price);x.rounds++;if(action==='credit')x.credit=true;
  treatyStep(x,'Negotiation',(x.credit?'Long-term borrowing requested. ':'')+'Revised terms sent at '+money(o.amount)+'.');return '';
}
function treatyCard(x){
  const k=treatyPartner(x),active=x.status==='Pending',cmd='docket:'+x.id+':';
  return '<article class="treaty-card"><small>'+esc(x.stage)+' · '+esc(raw(k))+'</small><h2>'+esc(treatyName(x))+' · '+money(x.operation.amount)+'</h2>'+
    (x.settlement?row('GDP transferred',money(x.settlement.gdp))+row('Population transferred',fmt(x.settlement.pop))+row('Net treasury payment',signed(x.settlement.cash)+'B'):'')+
    (active?row('Next review',date(x.due))+row('Projected legislative votes',treatyVote(x).votes+' / 100'):'')+
    '<ol>'+x.history.map(h=>'<li><b>'+date(h.m)+' · '+esc(h.stage)+'</b><p>'+esc(h.detail)+'</p></li>').join('')+'</ol>'+
    (active&&x.stage==='Counteroffer'?'<label>Revised price · $B<input id="price'+x.id+'" type="number" min="0" max="10000000" step="0.1" value="'+x.counter+'"></label>'+group(btn(cmd+'accept','Accept '+money(x.counter),'gold'),btn(cmd+'revise','Send new price'),x.from===S.home&&!x.credit?btn(cmd+'credit','Request long-term financing'):'')+'<p>Financing raises the buyer’s debt and reduces legislative support. It may still be declined.</p>':'')+
    (active?group(!x.protections&&x.stage!=='Judicial review'?btn(cmd+'protect','Protect residents · $5B'):'',btn(cmd+'withdraw','Withdraw','danger')):'')+'</article>';
}
function treatyDesk(){
  const list=executiveState().offers.filter(x=>x.stage).reverse().sort((a,b)=>Number(b.status==='Pending')-Number(a.status==='Pending'));
  popup('Treaty desk','<p>Fictional process · diplomacy, local hearings, legislative consent and judicial review. Advance a month to process each step. Only ratified deals change borders.</p>'+
   (list.map(treatyCard).join('')||'<p>No negotiations yet. Try “Sell Texas to Mexico for $2 trillion” as the United States.</p>')+
   group(btn('executiveLedger','Executive ledger'),btn('dismiss','Return to map')),'full');
}
function caseNotice(){
  const list=pendingTreaties().filter(x=>x.stage).sort((a,b)=>a.due-b.due);
  const q=govState().inquiry;
  return (q?.active?btn('oversight','Impeachment inquiry · respond','danger wide'):'')+
    (list.length?btn('treaties',esc(list[0].stage)+' · '+esc(treatyName(list[0]))+' · '+list.length+' open','gold wide'):'');
}
function validateMandate(a){
  const valid=v=>{if(!v)throw Error('Invalid political record')};
  for(const x of a.executive?.offers||[]){
    if(!x.stage)continue;
    valid(Number.isSafeInteger(x.id)&&x.key===x.operation.origin+':'+x.operation.index&&ids.includes(x.from)&&Number.isInteger(x.due)&&Number.isInteger(x.rounds)&&x.rounds>=0&&x.rounds<=3);
    valid(['Pending','Rejected','Withdrawn','Ratified','Expired'].includes(x.status)&&Array.isArray(x.history)&&x.history.length<=20&&x.history.every(h=>typeof h.detail==='string'&&typeof h.stage==='string'&&Number.isInteger(h.m)));
    if(x.status==='Pending')valid(['Negotiation','Public hearing','Judicial review','Counteroffer'].includes(x.stage));
    if(x.stage==='Counteroffer')valid(Number.isFinite(x.counter)&&x.counter>=0);
    if(x.stage==='Judicial review')valid(Number.isFinite(x.votes));
    if(x.settlement)valid(['gdp','pop','cash'].every(k=>Number.isFinite(x.settlement[k])));
  }
  for(const f of Object.values(a.executive?.foreign||{}))if(f.service!=null)valid(Number.isFinite(f.service)&&f.service>=0);
  const p=a.career?.primary;
  if(p)valid((a.career.phase!=='primary'||p.round<3||p.result==='Nomination lost')&&Number.isInteger(p.round)&&p.round>=0&&p.round<=3&&Number.isInteger(p.delegates)&&Array.isArray(p.endorsements)&&p.endorsements.length<=3&&p.endorsements.every(v=>typeof v==='string')&&typeof p.result==='string');
  const q=a.governance?.inquiry;
  if(q)valid(Number.isInteger(q.due)&&typeof q.active==='boolean'&&typeof q.response==='string'&&typeof q.result==='string');
}

// Clarifications keep the original instruction visible and editable.
function orderQuestion(text,question){
  popup('Clarify your order','<p>'+esc(question)+'</p><form id="customFollowup"><label>Revised order<input id="customFollowupText" maxlength="600" value="'+esc(text)+'"></label><button class="gold">Review revised order</button></form>'+group(btn('dismiss','Cancel')));
}
function mandateCommand(text){
  if(/^(?:show |open |review |check )?(?:my |the )?(?:treaty desk|negotiations|treaties|counteroffers?|treaty status)$/i.test(text)){treatyDesk();return true;}
  const pending=pendingTreaties().filter(x=>x.stage);
  if(/^(accept (?:the |their )?(?:deal|offer|counteroffer)|withdraw (?:the )?(?:treaty|offer)|protect residents|request financing|(?:make it|counter with|change (?:the )?price to) \$?[\d,.]+(?:\s*(?:trillion|billion|million|[btm]))?)\.?$/i.test(text)&&pending.length){
    if(pending.length!==1){treatyDesk();return true;}
    const x=pending[0],action=/^accept/i.test(text)?'accept':/^withdraw/i.test(text)?'withdraw':/^protect/i.test(text)?'protect':/^request/i.test(text)?'credit':'revise';
    if(['credit','accept','revise'].includes(action)&&x.stage!=='Counteroffer'){treatyDesk();return true;}
    const price=orderAmount(text);
    if(action==='revise'&&price==null){orderQuestion(text,'Specify a price such as $500 billion.');return true;}
    popup('Confirm treaty instruction','<h2>'+esc(treatyName(x))+' · '+esc(raw(treatyPartner(x)))+'</h2><p>'+esc(text)+'</p>'+
      (action==='revise'?'<input type="hidden" id="price'+x.id+'" value="'+price+'">':'')+
      group(btn('docket:'+x.id+':'+action,'Confirm '+(action==='protect'?'· $5B':action==='accept'?money(x.counter||0):action==='revise'?money(price):action),'gold'),btn('treaties','See case')));return true;
  }
  const recent=executiveState().initiatives.at(-1),amount=orderAmount(text);
  if(recent&&/^(?:fund it|allocate|give it|increase its budget by|add)\s+\$?[\d,.]+\s*(?:trillion|billion|million|[btm])(?: to it)?$/i.test(text)&&amount>0){
    programBudget(recent.id,amount);return true;
  }
  return false;
}
function programBudget(id,amount){
  const item=executiveState().initiatives.find(p=>p.id===id);if(!item)return;
  popup('Program follow-up','<h2>'+esc(item.name)+'</h2><p>Model the proposal through a funded policy area. This creates sector effects over time. It cannot create arbitrary new mechanics.</p>'+
    '<label>Policy area<select id="projectArea">'+opt(executiveCategories.map(k=>[k,k]),item.category)+'</select></label><label>Additional funding · $B<input id="projectBudget" type="number" min="0.1" step="0.1" max="100000" value="'+amount+'"></label><label>Delivery period · months<input id="projectMonths" type="number" min="1" max="24" value="6"></label>'+group(btn('fundReview:'+id,'Authorize additional funding','gold'),btn('dismiss','Cancel')));
}
function approveBudget(id,amount,months,category){
  const p=executiveState().initiatives.find(x=>x.id===id);
  if(!p||!Number.isFinite(amount)||amount<.1||amount>100000||!Number.isInteger(months)||months<1||months>24||!executiveCategories.includes(category))return false;
  if(!spend(amount))return false;
  if(unlocked())cashFlow(-amount);
  const left=p.status==='In progress'?p.budget*p.remaining/p.months:0;
  Object.assign(p,{category,budget:round(left+amount),months,remaining:months,status:'In progress'});
  executiveLog(p.name+' · funding approved',money(amount)+' additional funding for '+category+' over '+months+' months.','initiative',[],{cash:-amount});
  return true;
}

// Cabinet shortlists are stable while the player reads them, without consuming RNG.
function shortlist(i){
  return ['Career official','Coalition nominee','Independent expert'].map((type,j)=>{
    const n=S.m*263+i*11+j+S.seed%997;
    return {type,n:person(n),role:roles[i],skill:[75,55,83][j]+Math.floor(seed(n)*15),loy:[70,82,49][j],amb:[36,66,47][j],votes:Math.round(clamp(S.parliament+[2,10,-7][j]+(seed(n+81)-.5)*8))};
  });
}
function cabinetDesk(i){
  if(!roles[i])return;
  popup('Nominate · '+roles[i],'<p>Incumbent · '+esc(S.ministers[i].n)+'. Standard governments need 51 of 100 simulated confirmation votes. A nomination uses one order.</p>'+
    shortlist(i).map((n,j)=>'<article><small>'+n.type+'</small><h2>'+esc(n.n)+'</h2>'+row('Skill / loyalty / ambition',[n.skill,n.loy,n.amb].join(' / '))+row('Projected votes',n.votes)+btn('nominate:'+i+':'+j,'Submit nomination','gold',reason(0,'nominate'+i))+'</article>').join(''));
}
function nominateMinister(i,j){
  if(!roles[i])return;
  const n=shortlist(i)[j];if(!n||!spend(0,'nominate'+i))return;
  const confirmed=n.votes>=51||S.gov>=2||campaignMode()==='god';
  if(confirmed){S.ministers[i]={n:n.n,role:n.role,skill:n.skill,loy:n.loy,amb:n.amb};change({loyalty:n.loy>=70?2:-1,trust:n.skill>=75?2:-1});}
  else adjust('approval',-2);
  executiveLog(roles[i]+' nomination '+(confirmed?'confirmed':'rejected'),n.n+' · '+n.votes+' projected votes. '+(confirmed?'The new minister takes office.':'The incumbent remains.'),'government');
}
function inquiryMonth(){
  const g=govState(),s=S.s;
  if(g.inquiry?.active){
    const q=g.inquiry;if(q.due>S.m)return;
    const votes=Math.round(clamp(.5*s.corrupt+.35*(100-S.parliament)+.15*s.rival+(q.response==='Disclose'?-12:q.response==='Contest'?4:0)));
    if(q.active&&q.stage==='Inquiry'&&votes>=51){
      q.stage='Trial';q.due=S.m+1;q.result=votes+' votes to impeach. A two-thirds vote at trial removes the incumbent.';
    }else{
      q.active=false;q.due=S.m+12;
      if(q.stage==='Trial'&&votes>=67&&campaignMode()==='realistic'){
        const old=S.player.n;S.player.n=g.vice;g.vice=person(S.m+487);S.player.exposure=0;
        q.result=old+' removed by '+votes+' votes. '+S.player.n+' assumes office for the rest of this term.';
        change({corrupt:-25,trust:8,power:-15,stability:-6});S.poll=0;
      }else{q.result=votes+' votes. The administration remains in office.';adjust('trust',2);}
    }
    executiveLog('Oversight · '+q.stage,q.result,'government');return;
  }
  if((!g.inquiry||g.inquiry.due<=S.m)&&S.gov<2&&(s.corrupt>70&&s.rival>60||S.player.exposure>=90||S.ending==='Impeached')){
    g.inquiry={stage:'Inquiry',active:true,due:S.m+1,result:'Legislators will vote next month. Disclosure costs 3 power and reduces the vote against you. Contesting costs 2 trust and raises the vote by 4.',response:''};
    executiveLog('Congress opens impeachment inquiry','The administration faces a public hearing. Respond in Oversight.','government');
  }
}
function oversight(){
  const q=govState().inquiry;popup('Congressional oversight',q?'<h2>'+esc(q.stage)+'</h2><p>'+esc(q.result)+'</p>'+row('Response',esc(q.response||'None'))+
    (q.active&&!q.response?group(btn('hearing:0','Disclose records · −3 power'),btn('hearing:1','Contest · −2 trust')):''):'<p>No inquiry is pending.</p>');
}
function internationalMonth(){
  const g=govState();
  const pool=ids.filter(k=>k!==S.home&&/republic|democra|parliament/i.test(S.world[k].gov)&&S.world[k].pop>.5);
  for(const k of pool){
    if((S.m+Math.floor(seed(S.seed+atlas[k].i*173)*48))%48)continue;
    const w=S.world[k],loss=seed(S.seed+atlas[k].i*209+S.m)*100>clamp(w.stab+w.growth-w.infl,15,85);
    if(loss){w.leader=person(S.m*79+atlas[k].i);relations(k,dice(15)-7);w.stab=clamp(w.stab+3);}
    const title=raw(k)+' · fictional election',detail=loss?w.leader+' takes office. Relations reviewed.':w.leader+' retains office.';
    g.foreign.unshift({m:S.m,title,detail,countries:[k]});g.foreign=g.foreign.slice(0,70);
    if(S.trade.includes(k)||S.agents.includes(k))notice(title+' · '+detail,[k],true);
  }
  for(const [k,f] of Object.entries(executiveState().foreign)){
    if(!Number.isFinite(f.service)||f.service<=0||!S.world[k])continue;
    const payment=Math.min(f.cash,f.debt,f.service);
    f.debt=round(f.debt-payment);f.cash=round(Math.max(0,f.cash-payment));
    if(f.cash===0)S.world[k].growth=round(Math.max(-12,S.world[k].growth-.08));
    if(f.debt<=0)delete f.service;
  }
}
function mandateAction(a,k,b){
  const i=Number(k);
  if(a==='treaties')treatyDesk();
  else if(a==='docket'){
    const price=$('#price'+i),err=treatyAction(i,b,price?.value?Number(price.value):NaN);
    if(err){toast(err);return true;}render();treatyDesk();
  }else if(a==='fundProject')programBudget(i,8);
  else if(a==='fundReview'){
    if(!approveBudget(i,+$('#projectBudget').value,+$('#projectMonths').value,$('#projectArea').value)){toast('Check funding, duration and available orders.');return true;}
    render();executiveLedger();
  }else if(a==='shortlist')cabinetDesk(i);
  else if(a==='nominate'){nominateMinister(i,Number(b));closeModal();panel('cabinet');}
  else if(a==='oversight')oversight();
  else if(a==='hearing'){
    const q=govState().inquiry;
    if(q?.active&&!q.response&&[0,1].includes(i)){checkpoint();q.response=i?'Contest':'Disclose';change(i?{trust:-2}:{power:-3});render();oversight();}
  }else if(a==='mapFocus'){
    document.body.classList.toggle('map-expanded');
    closePanel(false);paint();queueMap();
  }else return false;
  return true;
}

const primaryRounds=[
 ['Opening debate','Your rival calls the manifesto too expensive. How do you respond?',['Publish estimates','Defend the full platform','Seek common ground']],
 ['Endorsements','Three fictional groups offer a place on their stage. Which invitation do you accept?',['Civic Forum','Governors’ Council','Independent Journal']],
 ['Convention floor','The delegate count is close. Choose a closing statement.',['Commit to transparency','Stand by the platform','Invite rivals into the cabinet']]
];
function primaryPanel(c){
  const p=c.primary;
  return '<div class="career-panel primary-panel"><small>FICTIONAL NOMINATION · '+c.year+'</small><h1>'+esc(careerParty(c.party).name)+'</h1>'+
    metricBar('Delegates secured',p.delegates,300)+row('Majority needed','151 of 300')+
    row('Endorsements',esc(p.endorsements.join(', ')||'None yet'))+
    (p.result?'<h2>'+esc(p.result)+'</h2>'+cbtn('retry','Run again in '+(c.year+4),'gold'):
     '<h2>'+primaryRounds[p.round][0]+' · '+(p.round+1)+' / 3</h2><p>'+primaryRounds[p.round][1]+'</p><div class="career-actions">'+primaryRounds[p.round][2].map((label,i)=>cbtn('primary:'+i,label)).join('')+'</div>')+
    c.records.slice(0,5).map(x=>'<p class="career-record">'+esc(x.t)+'</p>').join('')+'</div>';
}
function primaryChoice(i){
  const c=S.career,p=c.primary;
  if(c.phase!=='primary'||!p||p.round>=3||![0,1,2].includes(i))return;
  const r=p.round,choice=primaryRounds[r][2][i];
  const localMood=Math.floor(seed(S.seed+791*r)*3);
  const points=34+dice(29)+(localMood===i?9:0)+Math.floor((c.trust+c.partyUnity-120)/5);
  if(r===0)c.energy=clamp(c.energy-[6,8,4][i]);
  if(r===1){c.cash=round(c.cash+[1,3,0][i]);c.raised=round(c.raised+[1,3,0][i]);}
  p.delegates+=points;p.round++;c.trust=clamp(c.trust+[4,0,2][i]);c.partyUnity=clamp(c.partyUnity+[0,4,2][i]);
  if(r===1){p.endorsements.push(choice);c.recognition=clamp(c.recognition+4);}
  careerPress(choice+' · '+points+' delegates won.');
  if(p.round===3){
    if(p.delegates>=151){p.result='Nomination won';c.phase='candidate';careerPress(careerParty(c.party).name+' nominates Senator '+S.player.n+'.');}
    else{p.result='Nomination lost';careerPress('The rival ticket wins the convention. You remain a senator.');}
  }
  careerSavePoll();
}
function pressPanel(c){
  const i=c.round%careerIssues.length,issue=careerIssues[i];
  return '<div class="career-panel"><small>ON THE RECORD · '+esc(campaignOutlets[c.outlet][0])+'</small><h2>“What would you deliver on '+esc(issue[0].toLowerCase())+'?”</h2><p>Your published position is '+esc(issue[1][c.platform[i]])+'. Each answer uses one action.</p><div class="career-actions">'+
   ['Commit to this position','Acknowledge the costs','Leave room for compromise'].map((t,j)=>cbtn('answer:'+j,t,'',!c.actions)).join('')+'</div>'+cbtn('tab:hq','Back to headquarters')+'</div>';
}
function pressAnswer(j){
  const c=S.career;if(c.phase!=='candidate'||c.tab!=='interview'||![0,1,2].includes(j)||careerSpend(0))return;
  const i=c.round%careerIssues.length,issue=careerIssues[i],answer=['pledges '+issue[1][c.platform[i]],'acknowledges costs and invites scrutiny','leaves room for a compromise'][j];
  c.energy=clamp(c.energy-4);c.trust=clamp(c.trust+[1,4,2][j]);c.partyUnity=clamp(c.partyUnity+[3,-1,1][j]);c.recognition=clamp(c.recognition+2);
  careerPress(campaignOutlets[c.outlet][0]+' simulation · On '+issue[0]+', '+S.player.n+' '+answer+'.');c.tab='news';careerSavePoll();
}
