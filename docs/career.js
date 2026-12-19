'use strict';
// Contemporary realistic fiction: real state names/electoral allocations, fictional
// candidate identities, polls, votes, spending, opinions and events. No live targeting data.
const careerParties=[
 {id:'dem',name:'Democratic Party',abbr:'D',color:'#427fc9',tone:'Progressive / center-left',mark:'D',platform:[1,2,1,2,2,1]},
 {id:'rep',name:'Republican Party',abbr:'R',color:'#cc535b',tone:'Conservative / center-right',mark:'R',platform:[0,0,2,0,0,0]},
 {id:'ind',name:'Independent',abbr:'I',color:'#a995cf',tone:'Choose an independent platform',mark:'I',platform:[1,1,1,1,1,1]},
 {id:'lib',name:'Libertarian Party',abbr:'L',color:'#d7af51',tone:'Individual liberty / smaller government',mark:'L',platform:[0,0,0,1,2,2]},
 {id:'grn',name:'Green Party',abbr:'G',color:'#45ac82',tone:'Environmental / social reform',mark:'G',platform:[2,2,0,2,2,2]}
];
const careerIssues=[
 ['Economy & taxation',['Lower taxes','Balanced taxation','Progressive taxation'],'tax',[18,24,32]],
 ['Healthcare & welfare',['Market-led care','Mixed public-private system','Expand public programs'],'health',[6,10,16]],
 ['National defense',['Diplomacy-first budget','Balanced readiness','Expanded defense budget'],'defense',[8,12,19]],
 ['Energy & industry',['Conventional energy','Balanced transition','Clean-energy investment'],'reg',[30,50,68]],
 ['Immigration & civil liberties',['Restrictive approach','Balanced framework','Expanded legal pathways'],'migration',[25,50,72]],
 ['Trade & foreign relations',['Domestic-first trade','Selective cooperation','Multilateral cooperation'],'trade',[-2,0,3]]
];
// National Archives, 2020 census allocations effective 2024 and 2028. Future
// fictional election cycles retain these counts. Grid positions are schematic.
const electoralStates=[
 ['WA','Washington',12,0,1],['OR','Oregon',8,0,2],['CA','California',54,0,3],['AK','Alaska',3,0,0],['HI','Hawaii',4,0,5],
 ['ID','Idaho',4,1,1],['NV','Nevada',6,1,2],['AZ','Arizona',11,1,3],['MT','Montana',4,2,1],['WY','Wyoming',3,2,2],['UT','Utah',6,2,3],
 ['NM','New Mexico',5,2,4],['CO','Colorado',10,3,3],['ND','North Dakota',3,3,1],['SD','South Dakota',3,3,2],['NE','Nebraska',5,4,2],['KS','Kansas',6,4,3],['OK','Oklahoma',7,4,4],['TX','Texas',40,4,5],
 ['MN','Minnesota',10,4,1],['IA','Iowa',6,5,2],['MO','Missouri',10,5,3],['AR','Arkansas',6,5,4],['LA','Louisiana',8,5,5],['WI','Wisconsin',10,5,1],['IL','Illinois',19,6,2],['MI','Michigan',15,6,1],['IN','Indiana',11,7,2],['OH','Ohio',17,8,2],
 ['KY','Kentucky',8,6,3],['TN','Tennessee',11,6,4],['MS','Mississippi',6,6,5],['AL','Alabama',9,7,5],['GA','Georgia',16,8,5],['FL','Florida',30,9,6],['SC','South Carolina',9,9,5],['NC','North Carolina',16,9,4],
 ['WV','West Virginia',4,8,3],['VA','Virginia',13,9,3],['PA','Pennsylvania',19,9,2],['NY','New York',28,9,1],['VT','Vermont',3,10,0],['NH','New Hampshire',4,11,0],['ME','Maine',4,12,0],
 ['MA','Massachusetts',11,11,1],['CT','Connecticut',7,10,1],['RI','Rhode Island',4,12,1],['NJ','New Jersey',14,10,2],
 ['DE','Delaware',3,11,2],['MD','Maryland',10,10,3],['DC','District of Columbia',3,11,3]
];
const campaignOutlets=[
 ['FOX NEWS','fox','Security & government desk','https://www.foxnews.com/politics'],
 ['CNN','cnn','Politics & accountability desk','https://www.cnn.com/politics'],
 ['BBC NEWS','bbc','International affairs desk','https://www.bbc.com/news'],
 ['ABC NEWS','abc','Election reporting desk','https://abcnews.go.com/Politics'],
 ['NBC NEWS','nbc','National politics desk','https://www.nbcnews.com/politics'],
 ['CBS NEWS','cbs','Public affairs desk','https://www.cbsnews.com/politics/'],
 ['CNBC','cnbc','Markets & finance desk','https://www.cnbc.com/politics/'],
 ['REUTERS','reuters','International wire desk','https://www.reuters.com/world/'],
 ['AP NEWS','ap','Election results desk','https://apnews.com/hub/politics'],
 ['PBS NEWS','pbs','Civic affairs desk','https://www.pbs.org/newshour/politics'],
 ['AL JAZEERA','aj','World report','https://www.aljazeera.com/'],
 ['SKY NEWS','sky','Global report','https://news.sky.com/']
];
const careerRounds=['July · National convention','August · Organizing','August · Summer campaign','September · Policy debate','September · National campaign','October · Final debate','October · Closing campaign','November · Election eve'];
const careerActions=[
 ['rally','Hold campaign rally',2,'Local fictional campaign fieldwork.'],
 ['fundraise','Fundraising event',0,'Raise simulated donations; no real payment.'],
 ['speech','Deliver national address',1,'Publish a campaign message to the fictional media.'],
 ['debate','Attend televised debate',1,'Respond to a fictional political question.'],
 ['interview','Press interview',0,'Discuss your manifesto and establish credibility.'],
 ['office','Senate workday',0,'Continue your duties as a senator.'],
 ['organize','Build campaign organization',3,'Invest in fictional volunteers and event logistics.'],
 ['rest','Rest and prepare',0,'Recover energy before the next campaign round.']
];
const careerParty=id=>careerParties.find(p=>p.id===id)||careerParties[2];
const stateByCode=code=>electoralStates.find(s=>s[0]===code);
const careerLocked=()=>!!S?.career&&S.career.phase!=='president';
const candidateCash=n=>'$'+round(n).toLocaleString('en-US')+'M';
// Synthetic ballots use congressional-seat weighting and a fixed seeded turnout variation.
const simulatedTurnout=(code)=>Math.round(Math.max(1,stateByCode(code)[2]-2)*460000*(.82+seed(S.seed+electoralStates.findIndex(x=>x[0]===code)*53)*.36));
const candidateYear=()=>S.career?.year||2028;
const candidateDate=()=>S.career.phase==='primary'?'Spring · Nomination '+candidateYear():S.career.phase==='president-elect'?'January '+(candidateYear()+1)+' · inauguration':S.career.phase==='counting'||S.career.phase==='lost'?'November '+candidateYear()+' · election night':(careerRounds[S.career.round]||careerRounds[7])+' '+candidateYear();
const partyMark=id=>'<span class="party-mark party-'+id+'" style="--party:'+careerParty(id).color+'"><b>'+careerParty(id).mark+'</b><small>★ ★ ★</small></span>';
const outletMark=(id)=>'<span class="outlet-mark outlet-'+campaignOutlets[id][1]+'">'+esc(campaignOutlets[id][0])+'</span>';
const candidateSlogan=c=>cleanLabel(c.slogan,75)||'A new chapter for America';
function careerState(profile={}){
 const p=careerParty(profile.party),yr=profile.year||2028,opponents=p.id==='dem'?[{party:'rep',name:'Senator Cameron Brooks'}]:p.id==='rep'?[{party:'dem',name:'Governor Jordan Ellis'}]:[{party:'dem',name:'Governor Jordan Ellis'},{party:'rep',name:'Senator Cameron Brooks'}];
 const c={
  v:1,phase:'candidate',candidateName:S.player.n,year:yr,party:p.id,senate:profile.senate||'TX',round:0,actions:3,partyUnity:75,trust:55,energy:82,recognition:45,momentum:0,
  cash:p.id==='dem'||p.id==='rep'?26:15,raised:0,spent:0,platform:p.platform.slice(),initialPlatform:p.platform.slice(),slogan:cleanLabel(profile.slogan,75)||'A new chapter for America',manifesto:'',opponents,
  runningMate:'',mates:[['Governor Avery Grant','State executive',6,0],['Senator Morgan Reed','Legislative experience',3,3],['Representative Riley Hayes','Public service',0,7]],
  campaignStates:electoralStates.map(([code],i)=>({code,base:round((seed(S.seed+i*31+77)-.5)*25),field:0,visits:0,opposition:0,noise:round((seed(S.seed+i*19+9)-.5)*5)})),
  records:[],press:[],pulse:[],likes:{},pollHistory:[],promises:[],result:null,reveal:0,tab:'hq',outlet:0,selected:profile.senate||'TX',event:null,attempts:profile.attempts||0
 };
 c.records.unshift({r:0,t:'The '+p.name+' nominates Senator '+S.player.n+' of '+stateByCode(c.senate)[1]+'.'});
 c.pollHistory.push(careerPoll(c));
 return c;
}
function validateCareer(a){
 if(!a.career)return;const c=a.career,ok=v=>{if(!v)throw Error('Invalid candidate campaign');};
 ok(a.home==='USA'&&c.v===1&&careerParties.some(p=>p.id===c.party)&&['primary','candidate','counting','president-elect','lost','president'].includes(c.phase));
 ok(Number.isInteger(c.year)&&c.year>=2028&&c.year<=2200&&Number.isInteger(c.round)&&c.round>=0&&c.round<=8&&Number.isInteger(c.actions)&&c.actions>=0&&c.actions<=3);
 ok(stateByCode(c.senate)&&stateByCode(c.selected)&&Array.isArray(c.platform)&&c.platform.length===careerIssues.length&&c.platform.every(n=>[0,1,2].includes(n)));
 ok(Array.isArray(c.initialPlatform)&&c.initialPlatform.length===6&&Array.isArray(c.campaignStates)&&c.campaignStates.length===51&&c.campaignStates.every((s,i)=>s.code===electoralStates[i][0]&&[s.base,s.field,s.visits,s.opposition,s.noise].every(Number.isFinite)));
 for(const k of ['cash','raised','spent','trust','recognition','energy','partyUnity','momentum'])ok(Number.isFinite(c[k]));
 ok(c.cash>=0&&c.raised>=0&&c.spent>=0&&Array.isArray(c.opponents)&&c.opponents.length>=1&&c.opponents.length<=2&&c.opponents.every(o=>careerParties.some(p=>p.id===o.party)&&typeof o.name==='string'));
 for(const k of ['records','press','pollHistory','promises','mates'])ok(Array.isArray(c[k])&&c[k].length<=150);
 ok(Number.isInteger(c.reveal)&&c.reveal>=0&&c.reveal<=51);
 if(c.result){
   const tickets=[c.party,...c.opponents.map(o=>o.party)];
   ok(tickets.includes(c.result.winner)&&Array.isArray(c.result.states)&&c.result.states.length===51&&new Set(c.result.states.map(r=>r.code)).size===51&&Object.keys(c.result.ev).length===tickets.length&&Object.entries(c.result.ev).every(([k,v])=>tickets.includes(k)&&Number.isInteger(v)&&v>=0)&&sum(Object.values(c.result.ev))===538&&c.result.states.every(r=>stateByCode(r.code)&&tickets.includes(r.winner)&&Array.isArray(r.shares)&&r.shares.length===tickets.length&&r.shares.every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&Array.isArray(r.awards)&&r.awards.every(([k,v])=>tickets.includes(k)&&Number.isInteger(v)&&v>0)&&sum(r.awards.map(x=>x[1]))===stateByCode(r.code)[2]));
   ok(c.phase==='counting'&&c.reveal<51||['president-elect','president'].includes(c.phase)&&c.result.winner===c.party&&c.reveal===51||c.phase==='lost'&&c.result.winner!==c.party&&c.reveal===51);
 }
 else ok(c.phase==='candidate'||c.phase==='primary'&&c.primary);
}
function startCandidate(profile){
 const p=careerParty(profile.party),name=cleanLabel(profile.name,45)||'Alex Morgan',senate=stateByCode(profile.senate)?profile.senate:'TX';
 newGame('USA','',0,0,0,{n:name,party:p.name,term:48,age:clamp(Number(profile.age)||45,35,85),seed:profile.seed||undefined,goal:'free'});
 S.calendarStart=(profile.year||2028)+1;
 S.career=careerState({...profile,party:p.id,senate});S.player.party=p.name;
 if(profile.primary){
   S.career.phase='primary';S.career.primary={round:0,delegates:0,endorsements:[],result:''};
   S.career.records=[{r:0,t:'Senator '+name+' enters the fictional nomination contest.'}];
 }
 // National finances are not campaign finances; no executive action is available.
 S.world.USA.leader='Incumbent administration (fictional)';
 save();
}
function careerWeights(c,state){
 const p=careerParty(c.party),major=['dem','rep'].includes(p.id);
 const unity=(c.partyUnity-65)*.07,quality=(c.trust-50)*.17+(c.recognition-45)*.09,energy=(c.energy-60)*.035;
 const fictLean=state.base*(p.id==='dem'?1:p.id==='rep'?-1:.25),values=c.platform.reduce((a,x,i)=>a+Math.abs(x-(Math.floor(seed(S.seed+i*67+17)*3))),0);
 const alignment=(6-values)*.5;
 const support=clamp((major?46:27)+fictLean+unity+quality+energy+c.momentum*.55+state.field*.65-state.opposition*.38+alignment,5,90);
 if(major)return [support,100-support];
 const split=clamp(50+state.base*.6,33,67);
 return [support,(100-support)*split/100,(100-support)*(100-split)/100];
}
function careerPoll(c=S.career){
 let vote=0,ev=0,totalWeight=0;const states=c.campaignStates.map(s=>{
  const shares=careerWeights(c,s),e=stateByCode(s.code)[2],win=shares[0]>=Math.max(...shares.slice(1));
  const turnout=simulatedTurnout(s.code);vote+=shares[0]*turnout;totalWeight+=turnout;if(win)ev+=e;
  return {code:s.code,share:round(shares[0]),leader:shares.indexOf(Math.max(...shares)),margin:round(shares[0]-Math.max(...shares.slice(1)))};
 });
 return {vote:round(vote/totalWeight),ev,states};
}
function careerRecord(text){const c=S.career;c.records.unshift({r:c.round,t:cleanLabel(text,260)});c.records=c.records.slice(0,100);}
function careerPress(text){const c=S.career;c.press.unshift({r:c.round,t:cleanLabel(text,350)});c.press=c.press.slice(0,40);careerRecord(text);}
function careerSavePoll(){const c=S.career,p=careerPoll(c);c.pollHistory.push({vote:p.vote,ev:p.ev});c.pollHistory=c.pollHistory.slice(-60);save();}
function careerSpend(cost){
 const c=S.career;if(c.phase!=='candidate'||c.actions<=0)return 'No campaign actions remain this round.';
 if(c.cash<cost)return 'Campaign account has insufficient funds.';
 c.actions--;c.cash=round(c.cash-cost);c.spent=round(c.spent+cost);return '';
}
function careerPerform(a,opts={}){
 const c=S.career,action=careerActions.find(x=>x[0]===a);if(!action)return 'Unknown campaign action.';
 const error=careerSpend(action[2]);if(error)return error;
 const state=c.campaignStates.find(x=>x.code===c.selected);
 if(a==='rally'){state.field=clamp(state.field+4,0,18);state.visits++;c.recognition=clamp(c.recognition+1.5);c.energy=clamp(c.energy-9);careerPress('Senator '+S.player.n+' holds a campaign event in '+stateByCode(state.code)[1]+'.');}
 if(a==='fundraise'){const raised=round(5+c.trust*.06+c.recognition*.03+rand()*4);c.cash=round(c.cash+raised);c.raised=round(c.raised+raised);c.energy=clamp(c.energy-5);careerRecord('Campaign fundraiser raises '+candidateCash(raised)+' in simulated donations.');}
 if(a==='speech'){const msg=cleanLabel(opts.message,350);c.trust=clamp(c.trust+2);c.recognition=clamp(c.recognition+3);c.momentum=clamp(c.momentum+1,-20,20);c.energy=clamp(c.energy-5);careerPress(msg?'Campaign address: '+msg:'The campaign issues a national address on its published platform.');}
 if(a==='debate'){const tone=Number(opts.tone)||0,quality=(c.energy*.45+c.trust*.3+c.partyUnity*.25)/100,delta=round((quality-.5)*6+(rand()-.44)*3+(tone===0?.3:tone===1?0:-.2));c.trust=clamp(c.trust+delta);c.momentum=clamp(c.momentum+delta*.7,-20,20);c.recognition=clamp(c.recognition+4);c.energy=clamp(c.energy-13);careerPress('Fictional televised debate concludes. Candidate credibility '+signed(delta)+' points.');}
 if(a==='interview'){c.trust=clamp(c.trust+2.5);c.recognition=clamp(c.recognition+1.5);c.energy=clamp(c.energy-4);careerPress('Candidate answers questions about the published campaign program.');}
 if(a==='office'){c.trust=clamp(c.trust+2);c.partyUnity=clamp(c.partyUnity+3);c.energy=clamp(c.energy-4);careerRecord('Senator '+S.player.n+' attends a legislative workday.');}
 if(a==='organize'){c.recognition=clamp(c.recognition+5);c.partyUnity=clamp(c.partyUnity+2);c.momentum=clamp(c.momentum+1.3,-20,20);c.energy=clamp(c.energy-6);careerRecord('The campaign hires fictional organizers and prepares upcoming events.');}
 if(a==='rest'){c.energy=clamp(c.energy+23);c.trust=clamp(c.trust+.5);careerRecord('The senator rests and prepares for the next round.');}
 careerSavePoll();return '';
}
function careerSetPlatform(values,slogan,manifesto){
 const c=S.career;if(c.phase!=='candidate'||!Array.isArray(values)||values.length!==6||!values.every(v=>[0,1,2].includes(v)))return 'Invalid platform.';
 const distance=sum(values.map((v,i)=>Math.abs(v-c.platform[i])));
 if(distance){c.partyUnity=clamp(c.partyUnity-distance*2);c.trust=clamp(c.trust-distance*.5);careerRecord('The candidate updates the political platform. Coalition support adjusts.');}
 c.platform=values;c.slogan=cleanLabel(slogan,75)||c.slogan;c.manifesto=cleanLabel(manifesto,500);careerSavePoll();return '';
}
function careerChooseMate(index){
 const c=S.career,a=c.mates[index];if(c.phase!=='candidate'||!a)return 'Choose a running mate.';
 if(c.runningMate===a[0])return '';
 if(c.runningMate){c.partyUnity=clamp(c.partyUnity-8);c.trust=clamp(c.trust-8);}
 c.runningMate=a[0];c.partyUnity=clamp(c.partyUnity+a[2]);c.trust=clamp(c.trust+a[3]);careerPress(a[0]+' joins the fictional presidential ticket.');careerSavePoll();return '';
}
const campaignEvents=[
 ['A difficult interview','A fictional broadcaster asks for specifics on your proposed fiscal program.','interview'],
 ['Campaign finance disclosure','Your fictional campaign publishes a routine donor and expenditure report.','finance'],
 ['Debate invitation','The opposing ticket accepts a televised debate invitation.','debate'],
 ['Community forum','A nonpartisan fictional community forum asks candidates about their platforms.','forum'],
 ['Economic report','A simulated national economic release changes the focus of the news cycle.','economy'],
 ['Campaign scheduling problem','Travel delays force campaign staff to reorganize the calendar.','schedule']
];
function careerAdvance(){
 const c=S.career;if(c.phase!=='candidate')return 'Campaign has ended.';
 if(!c.runningMate)return 'Choose a vice-presidential running mate before proceeding.';
 if(c.event&&!c.event.resolved){c.trust=clamp(c.trust-2);careerRecord('Unanswered event · credibility falls by 2.');}
 c.round++;c.energy=clamp(c.energy+11);c.cash=round(c.cash+2.5);c.raised=round(c.raised+2.5);
 c.momentum=clamp(c.momentum*.9+(rand()-.52)*2,-20,20);
 for(const st of c.campaignStates){st.opposition=clamp(st.opposition+(rand()>.72?1.5:0),0,13);st.field=round(st.field*.94);}
 if(c.round>=8){careerElection();return '';}
 const e=campaignEvents[dice(campaignEvents.length)];c.event={name:e[0],detail:e[1],type:e[2],resolved:false};
 careerPress('Campaign bulletin · '+e[0]+'. '+e[1]);c.actions=3;careerSavePoll();return '';
}
function careerEvent(response){
 const c=S.career;if(c.phase!=='candidate'||!c.event||c.event.resolved)return 'No pending campaign event.';
 c.event.resolved=true;
 if(response===0){c.trust=clamp(c.trust+2);c.energy=clamp(c.energy-3);careerRecord('The campaign publicly addresses: '+c.event.name+'.');}
 else{c.energy=clamp(c.energy+3);c.trust=clamp(c.trust-.5);careerRecord('The campaign records the matter and maintains its normal schedule.');}
 careerSavePoll();return '';
}
function careerElection(){
 const c=S.career,p=careerParty(c.party),tickets=[p.id,...c.opponents.map(o=>o.party)],ev=Object.fromEntries(tickets.map(t=>[t,0])),popular=Object.fromEntries(tickets.map(t=>[t,0])),states=[];
 for(const st of c.campaignStates){
  const row=stateByCode(st.code),shares=careerWeights(c,st),swing=(rand()-.5)*8+st.noise;
  shares[0]=clamp(shares[0]+swing,1,98);
  const rest=sum(shares.slice(1));for(let j=1;j<shares.length;j++)shares[j]=(100-shares[0])*shares[j]/rest;
  const won=shares.indexOf(Math.max(...shares)),awards={};
  // Maine/Nebraska: two statewide electors and simulated district elector results.
  awards[tickets[won]]=(st.code==='ME'||st.code==='NE')?2:row[2];
  if(st.code==='ME'||st.code==='NE')for(let d=0;d<row[2]-2;d++){
    const district=shares.map((v,i)=>v+(seed(S.seed+d*19+i*113+row[2]*47)-.5)*9),j=district.indexOf(Math.max(...district));awards[tickets[j]]=(awards[tickets[j]]||0)+1;
  }
  for(const [k,v] of Object.entries(awards))ev[k]+=v;
  const turnout=simulatedTurnout(st.code);const ballots=shares.map(v=>Math.round(v/100*turnout));ballots[0]+=turnout-sum(ballots);shares.forEach((v,i)=>popular[tickets[i]]+=ballots[i]);states.push({code:st.code,shares:shares.map(round),ballots,winner:tickets[won],awards:Object.entries(awards)});
 }
 let ranked=tickets.slice().sort((a,b)=>ev[b]-ev[a]),winner=ranked[0],contingent=false;
 if(ev[winner]<270){contingent=true;const votes=Object.fromEntries(tickets.map(x=>[x,0]));for(const st of states.filter(x=>x.code!=='DC'))votes[st.winner]++;ranked=tickets.slice().sort((a,b)=>votes[b]-votes[a]||ev[b]-ev[a]);winner=ranked[0];c.contingentVotes=votes;}
 c.result={winner,ev,popular:Object.fromEntries(Object.entries(popular).map(([k,v])=>[k,round(v/sum(Object.values(popular))*100)])),ballots:popular,states,contingent};c.phase='counting';c.reveal=0;
 c.records.unshift({r:8,t:'Polls close across the country. Election night begins.'});save();
}
function careerReveal(all=false){
 const c=S.career;if(c.phase!=='counting')return;
 c.reveal=Math.min(51,all?51:c.reveal+9);
 if(c.reveal===51){
  c.phase=c.result.winner===c.party?'president-elect':'lost';
  careerRecord(c.phase==='president-elect'?'The ticket wins the fictional presidential election.':'The ticket loses the fictional presidential election. The senator remains in office.');
 }
 save();
}
function inaugurateCandidate(){
 const c=S.career;if(c.phase!=='president-elect'||!c.result||c.result.winner!==c.party||c.reveal!==51)return false;
 c.phase='president';S.gov=0;S.decrees=[];S.term=48;S.m=0;
 S.player.party=careerParty(c.party).name;S.s.approval=round(clamp(46+c.result.popular[c.party]*.26+(c.trust-50)*.12,42,82));
 S.s.trust=round(clamp(c.trust));S.parliament=round(clamp(40+c.result.ev[c.party]/538*28,40,72));S.s.rival=round(clamp(100-S.s.approval));
 govState().vice=c.runningMate;govState().party=careerParty(c.opponents[0].party).name;
 govState().termStart=0;govState().startApproval=govState().termApproval=S.s.approval;
 for(const st of c.result.states){const row=stateByCode(st.code),i=S.regions.findIndex(r=>st.code==='DC'?r.cap.includes('D.C.'):r.n===row[1]&&!r.cap.includes('D.C.'));if(i>=0)S.regions[i].app=round(clamp(st.shares[0]));}
 c.promises=careerIssues.map((x,i)=>({title:x[0],stance:x[1][c.platform[i]],key:x[2],target:x[3][c.platform[i]]}));
 notice('Inauguration · '+S.player.n+' sworn in following a fictional '+c.year+' election · '+c.result.ev[c.party]+' electoral votes.',[S.home],true);
 award('Elected President');syncWorld();snapshot();save();return true;
}
function careerPromiseMonth(){
 const c=S.career;if(!c||c.phase!=='president'||S.m!==12||c.promiseReview)return;
 c.promiseReview=true;const achieved=c.promises.filter(p=>Math.abs(S.policy[p.key]-p.target)<=1).length;change({trust:achieved-3,approval:achieved-3});
 notice('First year promise review · '+achieved+' of '+c.promises.length+' campaign policy commitments met.',[S.home],true);
}
function careerSetup(){
 const stateOpts=electoralStates.filter(x=>x[0]!=='DC').slice().sort((a,b)=>a[1].localeCompare(b[1])).map(x=>[x[0],x[1]]);
 popup('Road to the White House','<div class="candidate-intro"><div class="candidate-seal">★<b>2028</b>★</div><div><small>CONTEMPORARY REALISTIC FICTION</small><h2>From Senator to President</h2><p>Choose a nomination route for the fictional presidential race. Build your ticket and win the election before the world map and executive departments unlock.</p></div></div><label>Starting point<select id="nominationRoute"><option value="nominee">Already nominated · general election</option><option value="primary">Contest the nomination · primary</option></select></label><label>Your senator’s name<input id="candidateName" maxlength="45" placeholder="Alex Morgan"></label><label>Age<input id="candidateAge" type="number" min="35" max="85" value="45"></label><label>Representing<select id="candidateState">'+opt(stateOpts,'TX')+'</select></label><h3>Select your party</h3><div class="party-picker">'+careerParties.map((p,i)=>'<label class="party-choice" style="--party:'+p.color+'"><input type="radio" name="candidateParty" value="'+p.id+'" '+(i===0?'checked':'')+'>'+partyMark(p.id)+'<span><b>'+p.name+'</b><small>'+p.tone+'</small></span></label>').join('')+'</div><label>Campaign slogan<input id="candidateSlogan" maxlength="75" placeholder="A new chapter for America"></label><p class="fiction-note">All candidates, polls, donations, vote outcomes and news stories are fictional. Party labels are real; initial platforms are simplified and fully editable. The game is not affiliated with any party or broadcaster.</p>'+group(btn('candidateStart','Begin campaign','gold'),btn('dismiss','Cancel')),'full');
}
function campaignTileMap(c,poll,results=false){
 const revealed=results?new Set(c.result.states.slice(0,c.reveal).map(x=>x.code)):null;
 return '<div class="election-map" aria-label="Schematic electoral map">'+electoralStates.map(([code,name,ev,x,y],idx)=>{
  let tint='#27384a',data=poll.states[idx],text=results?'Awaiting results':data.share+'% simulated support';
  if(results&&revealed.has(code)){const r=c.result.states[idx];tint=careerParty(r.winner).color;text=careerParty(r.winner).name+' · '+r.shares[0]+'% player support';}
  else if(!results){tint=Math.abs(data.margin)<4?'#b49c6e':data.leader===0?careerParty(c.party).color:careerParty(c.opponents[data.leader-1].party).color;}
  return '<button type="button" class="election-tile '+(c.selected===code?'selected':'')+'" data-cmd="state:'+code+'" style="--tx:'+(x+1)+';--ty:'+(y+1)+';--tile:'+tint+'" title="'+esc(name+' · '+ev+' EV · '+text)+'" aria-label="'+esc(name+' · '+ev+' electoral votes · '+text)+'"><b>'+code+'</b><small>'+ev+'</small></button>';
 }).join('')+'</div>';
}
const cbtn=(cmd,label,cls='',disabled=false)=>'<button type="button" class="'+cls+'" data-cmd="'+cmd+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
function careerRacePanel(c,poll){
 const party=careerParty(c.party),pcts=[poll.vote,...c.opponents.map((_,i)=>round(sum(c.campaignStates.map(s=>careerWeights(c,s)[i+1]*simulatedTurnout(s.code)))/sum(c.campaignStates.map(s=>simulatedTurnout(s.code)))))];
 return '<div class="race-bars">'+[party,...c.opponents.map(o=>careerParty(o.party))].map((p,i)=>'<div class="race-row"><div>'+partyMark(p.id)+'<span><b>'+esc(i?c.opponents[i-1].name:S.player.n)+'</b><small>'+p.name+'</small></span><strong>'+pcts[i]+'%</strong></div><meter min="0" max="100" value="'+pcts[i]+'" style="--party:'+p.color+'"></meter></div>').join('')+'</div>';
}
function careerElectionPanel(c,poll){
 const called=c.result.states.slice(0,c.reveal),counts=Object.fromEntries(Object.keys(c.result.ev).map(k=>[k,0]));
 called.forEach(r=>r.awards.forEach(([k,v])=>counts[k]+=v));
 const finished=c.reveal===51,winning=finished&&c.result.winner===c.party;
 return '<div class="election-night"><div class="election-hero"><small>FICTIONAL ELECTION NIGHT · '+c.year+'</small><h1>'+(finished?(winning?'PRESIDENT-ELECT':'ELECTION RESULT'):'THE ROAD TO 270')+'</h1><p>'+(finished?(winning?'Your ticket has won. The inauguration will unlock the world.':'Your ticket did not win. You remain a senator.'):'Counting simulated ballots across 50 states and the District of Columbia.')+'</p></div><div class="results-score">'+Object.entries(counts).map(([k,v])=>'<div style="--party:'+careerParty(k).color+'">'+partyMark(k)+'<span>'+careerParty(k).name+'</span><b>'+v+'</b>'+(finished&&c.result.ballots?'<small>'+c.result.ballots[k].toLocaleString('en-US')+' simulated ballots · '+c.result.popular[k]+'%</small>':'')+'</div>').join('')+'</div><div class="count-progress"><span style="width:'+c.reveal/51*100+'%"></span></div><small>'+c.reveal+' / 51 jurisdictions called · '+(538-sum(Object.values(counts)))+' electoral votes remaining · 270 required</small>'+campaignTileMap(c,poll,true)+'<p class="fiction-note">Simulated district splits for Maine and Nebraska. All vote estimates and outcomes are fictional.'+(finished&&c.result.contingent?' No ticket reached 270. A simplified simulated state-delegation tally selects the winner; it is not a full constitutional procedure.':'')+'</p>'+
 (!finished?'<div class="career-actions">'+cbtn('reveal','Call next states','gold')+cbtn('revealAll','Finish counting')+'</div>':(winning?cbtn('inaugurate','Take the oath · unlock presidency','gold wide'):cbtn('retry','Run again in '+(c.year+4),'gold wide'))+
 '<div class="career-results-list">'+called.map(r=>'<article><b>'+stateByCode(r.code)[1]+'</b><span>'+careerParty(r.winner).name+' · '+r.awards.map(([k,v])=>careerParty(k).abbr+' '+v).join(' / ')+'</span></article>').join('')+'</div>')+'</div>';
}
function careerHQ(c,poll){
 const state=stateByCode(c.selected),st=c.campaignStates.find(x=>x.code===c.selected),data=poll.states.find(x=>x.code===c.selected);
 return '<div class="career-layout"><section class="career-main"><div class="career-panel"><div class="career-section-head"><div><small>SIMULATED ELECTORAL OUTLOOK</small><h2>Road to 270</h2></div><div class="electoral-count">'+poll.ev+'<small> / 538 projected</small></div></div>'+campaignTileMap(c,poll)+'<div class="career-map-key"><span>■ '+careerParty(c.party).name+'</span><span>■ Opposition</span><span>■ Competitive</span></div><label class="state-selector">Selected state<select id="careerStateSelect">'+opt(electoralStates.slice().sort((a,b)=>a[1].localeCompare(b[1])).map(x=>[x[0],x[1]+' · '+x[2]+' EV']),c.selected)+'</select></label><div class="selected-state"><div><b>'+state[1]+'</b><small>'+state[2]+' electoral votes · '+st.visits+' campaign visits</small></div><strong>'+data.share+'%<small>fictional support</small></strong></div></div>'+
 '<div class="career-panel"><h2>Campaign actions</h2>'+(!c.runningMate?'<div class="event-panel"><p>First, complete your presidential ticket.</p>'+cbtn('tab:platform','Choose a running mate','gold')+'</div>':'')+'<p>Use up to three actions per round. All funds and reactions are simulated.</p><div class="action-grid">'+careerActions.map(([a,n,cost,desc])=>'<button type="button" class="career-action" data-cmd="perform:'+a+'" '+(c.actions<=0||c.cash<cost?'disabled':'')+'><b>'+n+'</b><small>'+desc+'</small><span>'+(cost?candidateCash(cost):'No cost')+'</span></button>').join('')+'</div><label>Optional speech or statement<textarea id="careerSpeech" maxlength="350" rows="2" placeholder="Write your own fictional campaign message"></textarea></label><label>Debate approach<select id="careerDebate"><option value="0">Discuss policy detail</option><option value="1">Explain your values</option><option value="2">Acknowledge tradeoffs</option></select></label>'+cbtn('advance',c.round===7?'Proceed to election night':'Advance campaign round','gold wide')+'</div></section>'+
 '<aside class="career-side"><div class="career-panel"><h2>National poll</h2>'+careerRacePanel(c,poll)+'<p>Generated for this campaign. Not real polling or a forecast.</p></div>'+
 '<div class="career-panel"><h2>Campaign headquarters</h2>'+metricBar('Credibility',c.trust)+metricBar('Party unity',c.partyUnity)+metricBar('Recognition',c.recognition)+metricBar('Energy',c.energy)+row('Donations raised',candidateCash(c.raised))+row('Expenses',candidateCash(c.spent))+'</div>'+
 (c.event&&!c.event.resolved?'<div class="career-panel event-panel"><small>CAMPAIGN EVENT</small><h2>'+esc(c.event.name)+'</h2><p>'+esc(c.event.detail)+'</p><div class="career-actions">'+cbtn('event:0','Respond publicly','gold')+cbtn('event:1','Maintain schedule')+'</div></div>':'')+
 '<div class="career-panel"><h2>Campaign updates</h2>'+c.records.slice(0,5).map(x=>'<p class="career-record">'+esc(x.t)+'</p>').join('')+'</div></aside></div>';
}
function careerPlatform(c){
 return '<div class="career-panel"><div class="career-section-head"><div><small>POLITICAL BELIEFS</small><h2>Your party, your platform</h2></div>'+partyMark(c.party)+'</div><p>The starting positions are fictional broad party archetypes, not official party platforms. Set your own views; shifts can affect your simulated credibility and party unity.</p><div class="platform-grid">'+careerIssues.map((issue,i)=>'<label><b>'+issue[0]+'</b><select id="belief'+i+'">'+opt(issue[1].map((x,j)=>[j,x]),c.platform[i])+'</select><small>Related presidential policy: '+controls[issue[2]][0]+' · '+issue[3][c.platform[i]]+'</small></label>').join('')+'</div><label>Campaign slogan<input id="careerSlogan" maxlength="75" value="'+esc(c.slogan)+'"></label><label>Custom manifesto<textarea id="careerManifesto" maxlength="500" rows="4" placeholder="Describe your beliefs in your own words">'+esc(c.manifesto)+'</textarea></label>'+cbtn('platformSave','Publish platform','gold')+'<h3>Presidential ticket</h3><div class="mate-grid">'+c.mates.map((m,i)=>'<article>'+portrait(m[0])+'<div><h2>'+esc(m[0])+'</h2><p>'+esc(m[1])+' · fictional candidate</p>'+cbtn('mate:'+i,c.runningMate===m[0]?'Selected':'Choose running mate',c.runningMate===m[0]?'active':'gold',c.runningMate===m[0])+'</div></article>').join('')+'</div></div>';
}
function careerNews(c,poll){
 const news=campaignOutlets[c.outlet],latest=c.press[0]?.t||c.records[0]?.t||'The nominating convention is underway.';
 const headlines=[latest,'Electoral outlook: '+poll.ev+' projected electoral votes in the fictional race.','Campaign account: '+candidateCash(c.cash)+' remaining.','Simulated credibility: '+c.trust+'%.'];
 return '<div class="career-panel"><h2>Election media center</h2><p>Independent fictional newsroom treatments, not actual broadcasts, endorsements or opinions of the named outlets.</p><div class="outlet-grid">'+campaignOutlets.map((n,i)=>cbtn('outlet:'+i,outletMark(i),c.outlet===i?'selected':'')).join('')+'</div><div class="career-broadcast outlet-'+news[1]+'"><div class="broadcast-title">'+outletMark(c.outlet)+'<span>SIMULATION<br>'+esc(news[2])+'</span></div><div class="broadcast-content">'+portrait('fictional anchor '+c.outlet,10,true)+'<div><small>ELECTION '+c.year+'</small><h2>'+esc(headlines[c.outlet%headlines.length])+'</h2><p>Our fictional analysts are following the campaign through its next stage. No real journalist is quoted.</p></div></div><div class="broadcast-ticker">FICTIONAL COVERAGE · '+esc(candidateDate())+' · POLLS NOT REAL</div></div><div class="career-actions"><a class="real-news-link" href="'+news[3]+'" target="_blank" rel="noopener noreferrer">Visit actual '+esc(news[0])+' coverage ↗</a></div><h3>Campaign wire</h3>'+c.records.slice(0,12).map(x=>'<article class="career-record"><small>'+esc(careerRounds[x.r]||'Election night')+'</small><p>'+esc(x.t)+'</p></article>').join('')+'</div>';
}
let careerDialog=null;
function careerHash(t){return Array.from(String(t)).reduce((h,k)=>Math.imul(h^k.charCodeAt(0),16777619)>>>0,2166136261).toString(36)}
function careerPulse(c){
 c.pulse ||= [];c.likes ||= {};
 const feed=c.pulse.map((p,i)=>['own:'+careerHash(p),'@'+S.player.n.replace(/[^a-z0-9]/gi,'')+'Campaign',p]).concat(c.records.slice(0,8).map((r,i)=>['wire:'+r.r+':'+careerHash(r.t),'@CampaignWire',r.t]));
 return '<div class="career-panel"><h2>Pulse · campaign timeline</h2><p>A fictional social network. Your posts and reactions stay within the saved game.</p><label>Write a campaign update<textarea id="careerPulseText" maxlength="350" rows="3" placeholder="Write a fictional post"></textarea></label>'+cbtn('pulsePost','Publish to simulation','gold')+feed.map(([id,handle,body],i)=>'<article class="career-record"><small>'+esc(handle)+'</small><p>'+esc(body)+'</p>'+cbtn('pulseLike:'+i,(c.likes[id]?'♥ ':'♡ ')+(12+((i*97+c.round*11)%190)+(c.likes[id]?1:0)))+'</article>').join('')+'</div>';
}
function careerElement(){if(careerDialog)return careerDialog;if(typeof document.createElement!=='function')return null;careerDialog=document.createElement('dialog');careerDialog.id='campaignTrail';document.body.append(careerDialog);
 careerDialog.addEventListener('cancel',e=>e.preventDefault());
 careerDialog.addEventListener('click',e=>{const b=e.target.closest('[data-cmd]');if(b&&!b.disabled)careerUI(b.dataset.cmd);});careerDialog.addEventListener('change',e=>{if(e.target.id==='careerStateSelect')careerUI('state:'+e.target.value);});return careerDialog;
}
function hideCareer(){if(careerDialog?.open)careerDialog.close();document.body?.classList?.remove('candidate-mode');}
function showCareer(){
 if(!careerLocked())return hideCareer();const c=S.career,d=careerElement();if(!d)return;
 document.body.classList.add('candidate-mode');clockSet(0);
 const p=careerParty(c.party),poll=careerPoll(c);
 d.innerHTML='<div class="career-shell" style="--party:'+p.color+'"><header class="career-header"><div class="career-brand">★ <span>THE WORLD GAME</span></div><span class="career-date">'+esc(candidateDate())+'</span>'+cbtn('backup','Save / export')+cbtn('menu','Main menu')+'</header><div class="career-banner"><div>'+partyMark(c.party)+'<div><small>'+(c.phase==='primary'?'UNITED STATES SENATOR · NOMINATION CONTEST':c.phase==='candidate'?'UNITED STATES SENATOR · NOMINATED CANDIDATE':c.phase==='lost'?'SENATOR · ELECTION DEFEAT':c.phase==='president-elect'?'PRESIDENT-ELECT':'PRESIDENTIAL ELECTION')+'</small><h1>'+esc(S.player.n)+'</h1><p>'+esc(p.name)+' · '+esc(candidateSlogan(c))+'</p></div></div><span class="locked-indicator">🔒 Executive powers locked</span></div>'+
 (c.phase==='primary'?primaryPanel(c):c.phase==='candidate'?'<div class="career-stats">'+[['Campaign fund',candidateCash(c.cash)],['Actions left',c.actions+'/3'],['Projected EV',poll.ev+'/538'],['Poll estimate',poll.vote+'%']].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div><nav class="career-nav" aria-label="Campaign departments">'+[['hq','Headquarters'],['platform','Platform & ticket'],['news','Media center'],['pulse','Pulse']].map(([k,n])=>cbtn('tab:'+k,n,c.tab===k?'active':'')).join('')+'</nav><main class="career-body">'+(c.tab==='interview'?pressPanel(c):c.tab==='platform'?careerPlatform(c):c.tab==='news'?careerNews(c,poll):c.tab==='pulse'?careerPulse(c):careerHQ(c,poll))+'</main>':'<main class="career-body">'+careerElectionPanel(c,poll)+'</main>')+
 '<footer class="career-footer">FICTIONAL SIMULATION · Election and media data generated in game · <span>Real-world reference: National Archives 2024/2028 allocation</span></footer></div>';
 if(!d.open)d.showModal();
 if(typeof advisorQueue==='function')advisorQueue();
}
function careerUI(cmd){
 const c=S.career,[a,b]=cmd.split(':');let err='';
 if(a==='menu'){hideCareer();document.getElementById('mainMenu')?.click();return;}
 if(a==='backup'){downloadCampaign();const msg=document.createElement('div');msg.className='career-alert';msg.textContent=saveWarning?'Autosave failed. Portable backup requested.':'Local campaign saved. Portable backup requested.';careerDialog.querySelector('.career-shell')?.prepend(msg);setTimeout(()=>msg.remove(),3500);return;}
 if(a==='tab'){if(['hq','platform','news','pulse'].includes(b))c.tab=b;save();}
 if(a==='state'&&stateByCode(b)){c.selected=b;save();}
 if(a==='outlet'&&campaignOutlets[+b]){c.outlet=+b;save();}
 if(a==='primary')primaryChoice(+b);
 if(a==='answer')pressAnswer(+b);
 if(a==='perform'&&b==='interview'&&c.phase==='candidate'&&c.actions>0){c.tab='interview';save();}
 else if(a==='perform')err=careerPerform(b,{message:careerDialog.querySelector('#careerSpeech')?.value,tone:careerDialog.querySelector('#careerDebate')?.value});
 if(a==='advance')err=careerAdvance();
 if(a==='event')err=careerEvent(+b);
 if(a==='mate'){
   const beliefs=careerIssues.map((_,i)=>+careerDialog.querySelector('#belief'+i).value);
   if(beliefs.some((v,i)=>v!==c.platform[i])||careerDialog.querySelector('#careerSlogan').value!==c.slogan||careerDialog.querySelector('#careerManifesto').value!==c.manifesto){
     const notice=document.createElement('div');notice.className='career-alert';notice.textContent='Publish your platform edits before choosing a running mate.';careerDialog.querySelector('.career-shell').prepend(notice);setTimeout(()=>notice.remove(),4000);return;
   }
   err=careerChooseMate(+b);
 }
 if(a==='pulsePost'){const text=cleanLabel(careerDialog.querySelector('#careerPulseText')?.value,350);if(text){c.pulse ||= [];c.pulse.unshift(text);c.pulse=c.pulse.slice(0,35);careerRecord('Campaign Pulse post · '+text.slice(0,150));save();}}
 if(a==='pulseLike'){c.likes ||= {};c.pulse ||= [];const feed=c.pulse.map(p=>'own:'+careerHash(p)).concat(c.records.slice(0,8).map(r=>'wire:'+r.r+':'+careerHash(r.t)));const id=feed[+b];if(id){if(c.likes[id])delete c.likes[id];else c.likes[id]=true;const likes=Object.keys(c.likes);if(likes.length>300)delete c.likes[likes[0]];save();}}
 if(a==='platformSave')err=careerSetPlatform(careerIssues.map((_,i)=>+careerDialog.querySelector('#belief'+i).value),careerDialog.querySelector('#careerSlogan').value,careerDialog.querySelector('#careerManifesto').value);
 if(a==='reveal')careerReveal();
 if(a==='revealAll')careerReveal(true);
 if(a==='inaugurate'&&inaugurateCandidate()){hideCareer();document.body.classList.remove('lobby-open');render();cutscene('Inauguration','President '+S.player.n+' takes the oath of office. The world is now yours to govern.',3);return;}
 if(a==='retry'&&(c.phase==='lost'||c.phase==='primary'&&c.primary.result)){const profile={primary:c.phase==='primary',party:c.party,name:S.player.n,senate:c.senate,slogan:c.slogan,age:S.player.age+4,year:c.year+4,attempts:c.attempts+1};archiveCurrentCampaign();startCandidate(profile);showCareer();return;}
 showCareer();if(['tab','answer','inaugurate','primary','retry'].includes(a)||a==='perform'&&b==='interview')careerDialog.scrollTop=0;if(err){const msg=document.createElement('div');msg.className='career-alert';msg.setAttribute('role','status');msg.textContent=err;careerDialog.querySelector('.career-shell').prepend(msg);setTimeout(()=>msg.remove(),4000);}
}
function careerAgenda(){
 const c=S.career;if(!c||c.phase!=='president')return '<p>No prior election campaign in this sandbox.</p>';
 return '<div class="gov-hero"><div><small>MANDATE FROM THE VOTERS</small><h2>'+esc(c.candidateName||S.player.n)+' · '+c.year+' election</h2><p>'+esc(careerParty(c.party).name)+' · '+c.result.ev[c.party]+' electoral votes · '+esc(c.runningMate)+' as vice president</p></div>'+partyMark(c.party)+'</div>'+label('Campaign promises')+c.promises.map((p,i)=>'<article>'+row(esc(p.title),Math.abs(S.policy[p.key]-p.target)<=1?'Fulfilled':'Pending')+'<p>'+esc(p.stance)+' · pledged '+p.target+' · actual '+S.policy[p.key]+'</p>'+btn('promise:'+i,'Propose policy order','gold')+'</article>').join('')+label('Campaign history')+c.records.slice(0,25).map(x=>'<p>'+esc(x.t)+'</p>').join('');
}
function careerGuardAction(a){
 if(!careerLocked())return false;
 return !['candidateStart','candidateSetup','save','dismiss','export','import','downloadSave','uploadSave','read','write','settings','endpoint','sound','help'].includes(a);
}
