'use strict';
// All systems are fictional and use the same campaign state and monthly engine.
// Nothing here makes external requests or executes user-supplied code.
const campaignGoals=[
  ['free','Open presidency','Define your own history.'],
  ['statesman','The Statesman','Win public trust, democratic legitimacy and alliances.'],
  ['strongman','Executive ruler','Consolidate authority while maintaining national stability.'],
  ['power','Global superpower','Build diplomatic influence, preparedness and lasting peace.'],
  ['economy','Economic giant','Grow industry, prosperity and national reserves.']
];
const campaignScenarioCards=[
  [0,'Modern World','A balanced alternate-history presidency.','world'],
  [1,'Rising Nation','Develop a struggling economy and rebuild public trust.','growth'],
  [6,'Global Recession','Restore the treasury and financial stability.','market'],
  [9,'Global Conflict','Manage a world of fictional international crises.','global'],
  [5,'Cold War','Navigate competing power blocs and tension.','global'],
  [10,'Constitutional Crisis','Rebuild legitimacy amid political gridlock.','politics'],
  [11,'Unlimited Sandbox','Experiment with policy and the world without budget limits.','sandbox'],
  [12,'Alternate History','Begin with randomized diplomatic alignments.','world'],
  [8,'Space Race','Invest in research and civilian space exploration.','space']
];
const caucusNames=['Governing coalition','Reform caucus','Labor alliance','Business caucus','Regional coalition'];
const companyNames=[
  ['Helio Power','Aurora Grid','Solstice Renewables'],['Prism Systems','Nova Computing','Vertex Robotics'],
  ['Civic Bank','Atlas Capital','Meridian Insurance'],['Aegis Works','Pioneer Engineering','Orion Aerospace'],
  ['Harbor Retail','Evergreen Logistics','Unity Consumer'],['Greenbelt Foods','Harvest Cooperative','Terra Agritech']
];
const crisisTypes=[
 {id:'prices',name:'Cost-of-living surge',desc:'Household costs are rising faster than wages.',cost:12,key:'welfare',policy:10,outcome:{approval:3,order:3,inflation:-.6},failure:{approval:-4,order:-3,inflation:.5}},
 {id:'credit',name:'Credit market stress',desc:'Businesses report tighter access to financing.',cost:18,key:'reg',policy:60,outcome:{jobs:-.7,stability:3},failure:{jobs:.8,gdp:-5,approval:-3}},
 {id:'services',name:'Public service emergency',desc:'Local public services are struggling with demand.',cost:10,key:'health',policy:12,outcome:{approval:4,stability:3},failure:{approval:-3,stability:-3}},
 {id:'housing',name:'Housing affordability crisis',desc:'Rents and home prices are straining households.',cost:14,key:'education',policy:10,outcome:{order:3,jobs:-.4,approval:3},failure:{approval:-4,order:-3}},
 {id:'supply',name:'Supply chain disruption',desc:'Trade delays are affecting consumer and industrial goods.',cost:16,key:'trade',policy:2,outcome:{inflation:-.7,jobs:-.3},failure:{inflation:.6,jobs:.5}},
 {id:'climate',name:'Severe weather recovery',desc:'Several communities need recovery assistance.',cost:15,key:'welfare',policy:11,outcome:{stability:4,order:2},failure:{stability:-4,order:-2}}
];
const companyActs=['Acquire 10%','Sell 10%','Regulate','Nationalize','Privatize','Rescue'];
function govState(){
  if(!S.governance){
    const initial=S.regions.map(r=>({name:r.n,loyalty:clamp(r.loy??65),autonomy:0}));
    S.governance={
      version:1,goal:'free',started:S.m,startGDP:S.s.gdp,startApproval:S.s.approval,startDebt:S.s.debt,
      termStart:S.m,termGDP:S.s.gdp,termApproval:S.s.approval,termDebt:S.s.debt,
      vice:person(391+atlas[S.home].i),party:'Reform',terms:[],milestones:[],publications:[],crises:[],foreign:[],
      caucuses:[0,1,2,3,4].map((i)=>({seats:[40,23,16,12,9][i],support:clamp(S.parliament+[20,-7,5,-3,-8][i])})),
      governors:initial,
      companies:companyNames.flatMap((arr,sector)=>arr.map((name,i)=>({name,sector,price:round(S.shares[sector].p*(.7+i*.28)),delta:0,owned:0,national:false,regulated:false,health:72+i*6,history:[]}))),
      fund:{cash:0,shares:[],deposits:0,withdrawals:0,returns:0},lastBrief:[],worldTension:30
    };
    S.governance.fund.shares=S.governance.companies.map(()=>0);
  }
  return S.governance;
}
function validateGovernance(a){
  const g=a.governance;if(!g)return;
  const valid=(v)=>{if(!v)throw Error('Invalid governance data')};
  valid(g.version===1&&campaignGoals.some(x=>x[0]===g.goal)&&Number.isFinite(g.startGDP)&&g.startGDP>0&&Number.isFinite(g.termGDP)&&g.termGDP>0&&Number.isInteger(g.started)&&g.started>=0&&g.started<=a.m);
  valid(Array.isArray(g.companies)&&g.companies.length===18&&Array.isArray(g.caucuses)&&g.caucuses.length===5&&Array.isArray(g.governors)&&g.governors.length===a.regions.length);
  valid(g.companies.every((c,i)=>c.name===companyNames.flat()[i]&&c.sector===Math.floor(i/3)&&Number.isFinite(c.price)&&c.price>=1&&Number.isFinite(c.owned)&&c.owned>=0&&c.owned<=10&&Array.isArray(c.history)&&c.history.length<=36));
  valid(g.fund&&Number.isFinite(g.fund.cash)&&g.fund.cash>=0&&Array.isArray(g.fund.shares)&&g.fund.shares.length===18&&g.fund.shares.every(v=>Number.isFinite(v)&&v>=0));
  valid(g.caucuses.every(c=>Number.isFinite(c.seats)&&c.seats>=0&&Number.isFinite(c.support)&&c.support>=0&&c.support<=100)&&sum(g.caucuses.map(c=>c.seats))===100);
  for(const k of ['terms','milestones','publications','crises','foreign','lastBrief'])valid(Array.isArray(g[k])&&g[k].length<=120);
  valid(g.crises.every(c=>crisisTypes.some(t=>t.id===c.id)&&Number.isInteger(c.deadline)&&['Active','Resolved','Expired'].includes(c.status)));
}
function initGovernance(profile={}){
  const g=govState();g.goal=campaignGoals.some(x=>x[0]===profile.goal)?profile.goal:'free';
  if(S.scenario===9){
    g.worldTension=76;change({inflation:4,rep:-5,stability:-5});
    for(const k of S.agents){if(!ally(S.home,k))S.world[k].rel=clamp(S.world[k].rel-15,-100,100);}
    S.stock[0]=36;S.stock[2]=48;S.events=[28];
    const pool=ids.filter(k=>k!==S.home&&S.world[k].pop>3);for(let n=0;n<2;n++){const a=pool[(atlas[S.home].i*7+n*29)%pool.length],b=pool.find(k=>k!==a&&!ally(a,k)&&!enemies(a,k)&&bloc(a)!==bloc(k));if(b)startWar(a,b);}
    notice('GLOBAL CONFLICT SCENARIO · competing blocs face a diplomatic crisis.',[S.home],true);
  }
  if(S.scenario===10){
    S.parliament=31;S.court=86;change({approval:-15,stability:-22,rival:18,trust:-14});S.regions[0].problem='Governor defiance';S.regions[0].unrest=72;
    g.caucuses.forEach((c,i)=>c.support=clamp([65,20,30,23,18][i]));g.goal=profile.goal||'statesman';
    notice('CONSTITUTIONAL CRISIS · opposition blocs deny the government a working majority.',[S.home],true);
  }
  if(S.scenario===11){S.level=2;S.threads.sandboxMode=[['mode','sandbox']];g.goal='free';notice('UNLIMITED SANDBOX · campaign constraints relaxed.',[S.home],true);}
  if(S.scenario===12){
    for(const k of ids.filter(k=>k!==S.home)){const w=S.world[k];w.bloc=dice(4)===0?0:w.bloc;w.rel=clamp(w.rel+dice(31)-15,-100,100);}
    notice('ALTERNATE HISTORY · diplomatic alignments have been reshuffled.',[S.home],true);
  }
  g.startGDP=g.termGDP=S.s.gdp;g.startApproval=g.termApproval=S.s.approval;g.startDebt=g.termDebt=S.s.debt;
  g.lastBrief=briefEntries();
}
function governanceMetrics(){
  const g=govState(),s=S.s,base=Math.max(1,g.startGDP);
  return {
    'Prosperity':clamp(55+(s.gdp/base-1)*120+(7-s.jobs)*3-Math.max(0,s.inflation-4)*2-Math.max(0,s.debt/s.gdp-.8)*15),
    'Military readiness':clamp(s.supply*.42+s.morale*.3+s.loyalty*.18+S.tech),
    'Global influence':clamp(s.rep*.65+s.relations*.2+Math.min(15,S.trade.length*2+allies(S.home).length*.5)),
    'Domestic stability':clamp(s.stability*.45+s.order*.35+s.approval*.2),
    'Public welfare':clamp(s.approval*.35+(100-s.jobs*4)*.25+(S.policy.health+S.policy.education+S.policy.welfare)/72*25+s.order*.15),
    'Innovation':clamp(S.tech*6+sum(S.research.map(x=>x.lvl))*2.2+S.sat.length*4),
    'Institutional integrity':clamp((100-s.corrupt)*.3+S.court*.22+S.policy.media*.22+s.trust*.2+(S.decrees.includes(0)?0:6))
  };
}
function legacyValue(){return Math.round(sum(Object.values(governanceMetrics()))/7)}
function goalTasks(goal=govState().goal){
  const m=governanceMetrics(),s=S.s,g=govState();
  return ({
    statesman:[['Approval ≥ 75%',s.approval,75],['Institutional integrity ≥ 70',m['Institutional integrity'],70],['Three new trade partners',S.trade.length,3],['Domestic stability ≥ 75',m['Domestic stability'],75]],
    strongman:[['Executive authority ≥ 85',s.power,85],['Government continuity ≥ 24 months',S.m-g.termStart,24],['Public order ≥ 70',s.order,70],['Cabinet loyalty ≥ 70',sum(S.ministers.map(x=>x.loy))/5,70]],
    power:[['Global influence ≥ 80',m['Global influence'],80],['Military readiness ≥ 80',m['Military readiness'],80],['Technology level 10',S.tech,10],['Five trade partners',S.trade.length,5]],
    economy:[['GDP growth ≥ 15%',(s.gdp/g.startGDP-1)*100,15],['Prosperity ≥ 75',m.Prosperity,75],['Sovereign fund ≥ $100B',fundValue(),100],['Innovation ≥ 70',m.Innovation,70]],
    free:[['Survive 12 months',S.m-g.started,12],['Complete two national programs',executiveState().initiatives.filter(x=>x.status==='Completed').length,2],['Legacy score ≥ 70',legacyValue(),70]]
  })[goal]||[];
}
function checkGoals(){
  const g=govState(),tasks=goalTasks();
  if(tasks.length&&tasks.every(([,v,target])=>v>=target)&&!g.milestones.includes(g.goal)){
    g.milestones.push(g.goal);award(campaignGoals.find(x=>x[0]===g.goal)[1]+' · ambition fulfilled');
  }
}
function recordTerm(result,share){
  const g=govState(),m=governanceMetrics(),s=S.s;
  const term={name:S.player.n,party:S.player.party,start:g.termStart,end:S.m,outcome:result,share:round(share),score:legacyValue(),metrics:Object.fromEntries(Object.entries(m).map(([k,v])=>[k,round(v)])),growth:round((s.gdp/Math.max(1,g.termGDP)-1)*100),approval:round(s.approval-g.termApproval),debt:round(s.debt-g.termDebt),headline:S.decisions[0]?.[1]||'A term of public service'};
  g.terms.unshift(term);g.terms=g.terms.slice(0,40);
  g.termStart=S.m;g.termGDP=s.gdp;g.termApproval=s.approval;g.termDebt=s.debt;
  if(result!=='Executive rule extended'){
    const seats=clamp(Math.round(share*.78),22,67),remaining=100-seats;
    g.caucuses[0].seats=result==='Re-election'?seats:Math.max(35,100-seats-14);
    const rest=100-g.caucuses[0].seats;
    const weights=g.caucuses.slice(1).map(c=>Math.max(5,100-c.support));
    let allocated=0;
    for(let i=1;i<5;i++){g.caucuses[i].seats=i===4?rest-allocated:Math.floor(rest*weights[i-1]/sum(weights));allocated+=g.caucuses[i].seats;}
    if(result==='Election defeat')g.caucuses[0].support=72;
    S.parliament=round(sum(g.caucuses.map(c=>c.seats*c.support/100)));
  }
  if(result==='Election defeat'&&campaignMode()==='realistic'){
    const previous=S.player.n,next=S.opponent;
    S.player={...S.player,n:next,party:g.party,age:45+dice(18),health:95,stress:12,liquid:6,hidden:0,assets:[],business:0,exposure:0,family:person(700+S.m),successor:'',friends:[],enemies:[]};
    S.opponent=previous;g.party=term.party;g.vice=person(800+S.m);S.ministers.forEach((_,i)=>replaceMinister(i));S.poll=0;
    change({approval:Math.max(0,46-S.s.approval),power:-12,trust:3});S.parliament=50;
    notice('Peaceful transfer of power · '+raw(S.home)+' welcomes '+next+'. You now govern as the successor; all national state persists.',[S.home],true);
  }
}
function caucusMonth(){
  const g=govState(),s=S.s,p=S.policy;
  const targets=[s.approval+16,(s.trust+S.court)/2,50+(p.welfare-7)*4+(p.health-8)*2,60-(p.tax-24)*2+(45-p.reg)*.4,65-sum(S.regions.map(r=>r.unrest))/Math.max(1,S.regions.length)*.5];
  g.caucuses.forEach((c,i)=>c.support=round(clamp(c.support+(targets[i]-c.support)*.16+(rand()-.5)*3)));
  const forecast=sum(g.caucuses.map(c=>c.seats*c.support/100));S.parliament=round(clamp(S.parliament*.65+forecast*.35));
  for(let i=0;i<S.regions.length;i++){
    const r=S.regions[i],v=g.governors[i];v.loyalty=round(clamp(v.loyalty+(r.app-v.loyalty)*.1+(r.budget-.5)*.3-(r.problem?1:0)));
    if(r.sep>=65&&ownRegion(i)){v.autonomy=clamp(v.autonomy+.5);if(v.autonomy>=15&&S.m%12===0)notice(r.n+' · regional assembly requests greater autonomy',[S.home],true);}
  }
}
function fundValue(){const g=govState();return round(g.fund.cash+sum(g.fund.shares.map((q,i)=>q*g.companies[i].price/10)))}
function companyMonth(){
  const g=govState(),s=S.s;let income=0;
  for(let i=0;i<g.companies.length;i++){
    const c=g.companies[i],q=S.shares[c.sector],old=c.price;
    const drift=q.delta*.65+S.world[S.home].growth*.2+(c.health-65)*.035+(rand()-.5)*(c.regulated||q.regulated?3:8);
    c.delta=round(clamp(drift,-40,30));c.price=round(clamp(c.price*(1+c.delta/100),1,10000));c.health=round(clamp(c.health+(q.delta*.15)+(s.jobs>10?-.7:.25)));
    c.history.push(c.price);c.history=c.history.slice(-36);
    income+=c.owned*c.price*.001+(c.national?c.price*.005:0);
    const dividend=g.fund.shares[i]*c.price*.001;g.fund.cash=round(clamp(g.fund.cash+dividend,0,1e9));g.fund.returns=round(g.fund.returns+dividend+g.fund.shares[i]*(c.price-old)/10);
  }
  adjust('cash',income);
}
function companyAction(i,j){
  const g=govState(),c=g.companies[i];if(!c||!companyActs[j])return;
  const cost=[c.price/10,0,2,c.price*.6,0,12][j];
  if((j===0&&c.owned>=10)||(j===1&&c.owned===0)||(j===3&&c.national)||(j===4&&!c.national))return toast('That transaction is unavailable.');
  if(!spend(round(cost),'company'+i))return;
  if(j===0)c.owned++;
  if(j===1){c.owned--;adjust('cash',c.price/10);}
  if(j===2)c.regulated=!c.regulated;
  if(j===3){c.national=true;change({power:2,rep:-2,approval:-1});}
  if(j===4){c.national=false;adjust('cash',c.price*.45);change({rep:2,corrupt:1});}
  if(j===5){c.health=clamp(c.health+25);change({jobs:-.4,approval:1});}
  finish(companyActs[j]+' · '+c.name,[S.home],true);
}
function fundAction(k,i,amount){
  const g=govState(),f=g.fund;
  if(!Number.isFinite(amount)||amount<=0||amount>1e6)return toast('Enter a positive amount in billions.');
  amount=round(amount);if(!amount)return toast('Amount must be at least $0.1B.');
  if(k==='deposit'){if(S.s.cash<amount&&!unlocked())return toast('Insufficient treasury');if(!spend(0,'fundDeposit'))return;adjust('cash',-amount);f.cash=round(f.cash+amount);f.deposits=round(f.deposits+amount);}
  else if(k==='withdraw'){if(f.cash<amount)return toast('Insufficient fund cash');if(!spend(0,'fundWithdraw'))return;f.cash=round(f.cash-amount);f.withdrawals=round(f.withdrawals+amount);adjust('cash',amount);}
  else{
    const c=g.companies[i];if(!c)return;
    if(k==='buy'){if(f.cash<amount)return toast('Deposit funds first.');if(!spend(0,'fundTrade'))return;f.cash=round(f.cash-amount);f.shares[i]+=amount*10/c.price;}
    else if(k==='sell'){const value=f.shares[i]*c.price/10;if(value+.00001<amount)return toast('Not enough holdings.');if(!spend(0,'fundTrade'))return;f.shares[i]=Math.max(0,f.shares[i]-amount*10/c.price);f.cash=round(f.cash+amount);}
    else return;
  }
  finish('Sovereign wealth fund · '+k+' '+money(amount),[S.home],true);
}
function foreignDiplomacyMonth(){
  const g=govState(),e=executiveState(),actors=ids.filter(k=>k!==S.home&&S.world[k].pop>.5);
  if(actors.length<2)return;
  g.worldTension=round(clamp(g.worldTension+(S.wars.length-1)*.4-(g.worldTension-35)*.05+(rand()-.5)*1.8));
  if(S.m%12===0&&g.worldTension>=65&&S.wars.length<6){
    const a=actors[(S.m*7)%actors.length],b=actors.find(k=>k!==a&&!ally(a,k)&&!enemies(a,k)&&bloc(a)!==bloc(k));if(b){startWar(a,b);g.foreign.unshift({m:S.m,title:'Diplomatic crisis escalates',detail:raw(a)+' and '+raw(b)+' enter an abstract simulated conflict.',countries:[a,b]});g.foreign=g.foreign.slice(0,70);}
  }
  if(S.m%2===0){
    const a=actors[(S.m*7)%actors.length],w=S.world[a];
    const pool=actors.filter(k=>k!==a&&!enemies(a,k)&&atlas[k].land===atlas[a].land);
    const b=pool.length?pool[(S.m+atlas[a].i)%pool.length]:actors.find(k=>k!==a),key=[a,b].sort().join(':');
    let title='',detail='';
    if(w.stab<34&&w.gov!=='Military council'){
      w.gov='Parliamentary republic';w.leader=person(atlas[a].i+S.m*11);w.stab=clamp(w.stab+12);title='Government transition';detail='A new fictional administration is formed in '+raw(a)+'.';
    }else if(w.bloc&&w.stab<49&&dice(3)===0){
      w.bloc=0;title='Non-aligned policy';detail=raw(a)+' leaves its existing bloc and adopts a non-aligned foreign policy.';
    }else if(!ally(a,b)&&w.stab>57&&S.world[b].stab>52&&dice(3)===0){
      S.pacts.push([a,b]);title='Diplomatic alignment';detail=raw(a)+' and '+raw(b)+' establish a mutual cooperation pact.';
    }else if(!e.bilateral[key]){
      e.bilateral[key]={kind:'Trade agreement',m:S.m};w.growth=round(clamp(w.growth+.2,-20,15));S.world[b].growth=round(clamp(S.world[b].growth+.15,-20,15));title='New trading bloc';detail=raw(a)+' and '+raw(b)+' agree to a bilateral commercial arrangement.';
    }else if(e.bilateral[key]&&w.infl>8&&dice(3)===0){
      delete e.bilateral[key];w.growth=round(w.growth-.3);title='Trade agreement suspended';detail=raw(a)+' suspends its commercial agreement with '+raw(b)+'.';
    }
    if(title){g.foreign.unshift({m:S.m,title,detail,countries:[a,b]});g.foreign=g.foreign.slice(0,70);notice(title+' · '+detail,[a,b],true);}
  }
}
function crisisResponse(i){
  const g=govState(),c=g.crises[i],t=crisisTypes.find(x=>x.id===c?.id);
  if(!t||c.status!=='Active')return;
  if(!spend(t.cost,'civicCrisis'+c.id))return;
  c.status='Resolved';c.resolved=S.m;change(t.outcome);finish(t.name+' · emergency support delivered',[S.home],true);
}
function civicCrisisMonth(){
  const g=govState();
  for(const c of g.crises.filter(x=>x.status==='Active')){
    const t=crisisTypes.find(x=>x.id===c.id);
    if(S.policy[t.key]>=t.policy&&S.m>c.m){c.status='Resolved';c.resolved=S.m;change(t.outcome);notice(t.name+' · existing policy measures resolve the crisis.',[S.home],true);}
    else if(S.m>=c.deadline){c.status='Expired';change(t.failure);notice(t.name+' · response window expired; economic or social consequences recorded.',[S.home],true);}
  }
  if(S.m%4===2&&g.crises.filter(x=>x.status==='Active').length<2){
    const s=S.s,candidates=crisisTypes.filter(t=>!g.crises.some(x=>x.id===t.id&&x.status==='Active'));
    const id=s.inflation>8?'prices':s.jobs>9?'credit':s.stability<45?'services':'';
    const t=candidates.find(x=>x.id===id)||pick(candidates);if(t){
      g.crises.unshift({id:t.id,m:S.m,deadline:S.m+3,status:'Active'});
      g.crises=g.crises.slice(0,35);notice('Domestic briefing · '+t.name+' · response due '+date(S.m+3),[S.home],true);
    }
  }
}
function briefEntries(){
  const g=govState(),s=S.s,l=ledger(),crises=g.crises.filter(x=>x.status==='Active'),region=S.regions.filter((_,i)=>ownRegion(i)).sort((a,b)=>b.unrest-a.unrest)[0];
  return [
    ['Economy',s.inflation>7?'Price pressure':'Fiscal outlook','Inflation '+s.inflation+'% · unemployment '+s.jobs+'% · budget '+signed(l.net)+'B/month.','economy'],
    ['Politics',S.parliament<51?'Legislative deadlock':'Legislative outlook',S.parliament+'% legislative support · '+s.approval+'% approval · ballot '+(S.decrees.includes(0)?'suspended':date(S.term))+'.','governance'],
    ['Domestic',crises.length?'Response required':region?.problem?'Regional concern':'Regional conditions',crises.length?crises.map(x=>crisisTypes.find(t=>t.id===x.id).name).join(' · '):region?region.n+' · '+region.unrest+'% unrest · '+(region.problem||'Stable'):'No controlled home regions.','civicCrises'],
    ['Diplomacy','International situation',S.wars.length+' active simulated conflicts · '+allies(S.home).length+' allies · '+g.worldTension+' global tension index.','worldAffairs'],
    ['Defense','Readiness assessment',S.units.filter(u=>u.transit).length+' formations in transit · '+s.supply+'% supply · '+s.morale+'% morale.','military'],
    ['Markets','Exchange report',g.companies.slice().sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,2).map(c=>c.name+' '+signed(c.delta)+'%').join(' · '),'exchange']
  ];
}
function governanceMonth(){
  govState();caucusMonth();companyMonth();foreignDiplomacyMonth();civicCrisisMonth();checkGoals();govState().lastBrief=briefEntries();
}
function metricBar(labelText,value,target=100){
  return '<div class="gov-meter"><div><span>'+esc(labelText)+'</span><b>'+round(value)+(target!==100?' / '+target:'')+'</b></div><meter min="0" max="'+Math.max(1,target)+'" value="'+clamp(value,0,target)+'"></meter></div>';
}
function sparkCompany(c){
  const h=c.history.length>1?c.history:[c.price,c.price],lo=Math.min(...h),hi=Math.max(...h),points=h.map((v,i)=>[i/(h.length-1)*120,31-(v-lo)/Math.max(1,hi-lo)*27].join(',')).join(' ');
  return '<svg class="company-spark" aria-label="Historical simulated share price" viewBox="0 0 120 35"><polyline points="'+points+'" fill="none" stroke="'+(c.delta<0?'#ff8985':'#66dbb5')+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function legacyPanel(){
  const g=govState(),score=legacyValue(),m=governanceMetrics(),goal=campaignGoals.find(x=>x[0]===g.goal);
  return '<div class="gov-hero"><div><small>PRESIDENTIAL LEGACY</small><h2>'+esc(S.player.n)+'</h2><p>'+esc(S.name)+' · '+(S.m-g.started)+' months in this timeline</p></div><div class="legacy-score">'+score+'<small>/100</small></div></div>'+
    group(btn('fronts',almanac().wars.length+' wars settled'),btn('calendar',almanac().answered+' urgent calls answered'))+
    '<div class="gov-grid">'+Object.entries(m).map(([k,v])=>metricBar(k,v)).join('')+'</div>'+label('Your ambition')+
    '<label>Presidential path<select id="goalSelect">'+opt(campaignGoals.map(x=>[x[0],x[1]]),g.goal)+'</select></label>'+btn('goalSet','Set ambition','gold')+
    '<p>'+esc(goal[2])+'</p>'+goalTasks().map(([n,v,t])=>metricBar(n,v,t)).join('')+
    (g.milestones.includes(g.goal)?'<p class="green">Ambition fulfilled. Continue governing or choose another path.</p>':'')+
    label('Completed terms')+(g.terms.map(t=>'<article class="term-card"><small>'+date(t.start)+' – '+date(t.end)+'</small><h2>'+esc(t.name)+' · '+esc(t.outcome)+'</h2>'+cards({'Legacy':t.score+'/100','Popular vote':t.outcome==='Executive rule extended'?'Not held':t.share+'%','GDP growth':signed(t.growth)+'%','Approval change':signed(t.approval)})+'<p>'+esc(t.headline)+'</p></article>').join('')||'<p>Your first term is still in progress.</p>')+
    group(btn('documentary','View campaign documentary','gold'),btn('library','Full timeline'),btn('report','Export report'));
}
function briefingPanel(){
  const g=govState(),decision=S.crisis||S.alert||S.dyn||S.events.length||S.summit>=0;
  return '<div class="gov-hero"><div><small>OFFICE OF THE PRESIDENT</small><h2>Presidential briefing</h2><p>'+date()+' · '+esc(S.name)+'</p></div>'+icon('sun',38)+'</div>'+
    caseNotice()+group(btn('floor','Legislative floor'),btn('calendar',almanac().alert!=null?'Urgent call':'Calendar'),btn('phoneDesk','Phone'),btn('outlook','Advisor forecast'),btn('fronts','Wars'))+(decision?btn('brief','Resolve urgent decision','gold wide'):btn('turn','Advance to next month','gold wide'))+
    '<div class="gov-grid">'+briefEntries().map(([category,title,body,action])=>'<article class="brief-card"><small>'+esc(category)+'</small><h2>'+esc(title)+'</h2><p>'+esc(body)+'</p>'+btn(action,'Open report','link')+'</article>').join('')+'</div>'+
    group(btn('newspaper','Read today’s newspaper'),btn('legacyDashboard','Presidential legacy'),btn('address','Address the nation'));
}
function governancePanel(){
  const g=govState(),s=S.s;return '<div class="gov-hero"><div><small>GOVERNMENT & ELECTIONS</small><h2>'+esc(S.player.n)+'</h2><p>'+esc(S.player.party)+' · '+govs[S.gov]+'</p></div>'+icon('bank',38)+'</div>'+
    cards({'Approval':s.approval+'%','Congress':S.parliament+'%','Next election':S.decrees.includes(0)?'Suspended':date(S.term),'Institutional integrity':round(governanceMetrics()['Institutional integrity'])})+
    row('Vice president',esc(g.vice))+row('Opposition leader',esc(S.opponent))+
    '<label>Appoint vice president<input id="viceName" maxlength="45" placeholder="'+esc(g.vice)+'"></label>'+btn('appointVice','Appoint','gold')+
    label('Legislative caucuses')+'<div class="caucus-chart">'+g.caucuses.map((c,i)=>'<div style="width:'+c.seats+'%;background:'+['#77b1f5','#d5aa71','#7ed4aa','#bf9bd5','#aab7c4'][i]+';height:15px" title="'+esc(caucusNames[i])+'"></div>').join('')+'</div>'+
    g.caucuses.map((c,i)=>'<article>'+row(caucusNames[i],c.seats+' seats')+metricBar('Support for administration',c.support)+btn('caucus:'+i,'Negotiate commitments $2B','',reason(2,'caucus'+i))+'</article>').join('')+
    group(btn('floor','Legislative floor'),btn('treaties','Treaty desk'),btn('oversight','Oversight'),btn('assembly','Bills and courts'),btn('domestic:Elections','Campaign'),btn('electionDesk','Election results'),btn('cabinet','Cabinet'),btn('people','Voter groups'))+
    label('Regional governments')+g.governors.map((v,i)=>!ownRegion(i)?'':'<article>'+row(esc(v.name),round(v.loyalty)+'% cooperation')+'<p>Autonomy index '+round(v.autonomy)+' · unrest '+S.regions[i].unrest+'%</p>'+group(btn('region:'+S.home+':'+i,'Regional office'),btn('governor:'+i,'Negotiate autonomy $3B','',reason(3,'governor'+i)),btn('regionalVote:'+i,'Hold autonomy referendum','',S.regions[i].sep<35&&v.autonomy<15?'Low autonomy demand':reason(4,'regionalVote'+i)))+'</article>').join('');
}
function exchangePanel(){
  const g=govState();return '<div class="gov-hero"><div><small>NATIONAL EXCHANGE</small><h2>Market dashboard</h2><p>18 simulated companies · 6 industries</p></div>'+icon('trend',34)+'</div>'+cards({'Sovereign fund':money(fundValue()),'State-owned':g.companies.filter(c=>c.national).length,'Change':signed(sum(g.companies.map(c=>c.delta))/g.companies.length)+'%'})+
    group(btn('fundDesk','Sovereign wealth fund','gold'),btn('economy:Budget','National budget'),btn('economy:Markets','Sector exchange'))+
    '<div class="company-list">'+g.companies.map((c,i)=>'<article class="company-card"><div class="company-head"><div><small>'+esc(sectors[c.sector])+'</small><h2>'+esc(c.name)+'</h2><b>$'+c.price+' <span class="'+(c.delta<0?'red':'green')+'">'+signed(c.delta)+'%</span></b></div>'+sparkCompany(c)+'</div><p>'+c.owned*10+'% treasury stake · '+(c.national?'State-owned':'Independent')+' · '+(c.regulated?'Regulated':'Market-led')+'</p>'+metricBar('Business health',c.health)+group(...companyActs.map((n,j)=>btn('company:'+i+':'+j,j===2&&c.regulated?'Deregulate':n,'',j===0&&c.owned>=10||j===1&&!c.owned||j===3&&c.national||j===4&&!c.national?'Unavailable':'')))+'</article>').join('')+'</div>';
}
function fundPanel(){
  const g=govState(),f=g.fund;return '<div class="gov-hero"><div><small>NATIONAL RESERVE PORTFOLIO</small><h2>'+money(fundValue())+'</h2><p>Fictional long-term investments</p></div>'+icon('bank',34)+'</div>'+cards({'Cash':money(f.cash),'Deposited':money(f.deposits),'Withdrawn':money(f.withdrawals),'Investment returns':money(f.returns)})+
    '<label>Amount ($B)<input id="fundAmount" type="number" min=".1" max="1000000" step=".1" value="10"></label>'+group(btn('fundAct:deposit','Transfer from treasury','gold'),btn('fundAct:withdraw','Return to treasury'))+
    '<label>Company<select id="fundCompany">'+opt(g.companies.map((c,i)=>[i,c.name+' · '+money(f.shares[i]*c.price/10)]),0)+'</select></label>'+group(btn('fundAct:buy','Invest selected amount','gold'),btn('fundAct:sell','Sell selected amount'))+
    '<p>The fund holds actual simulated investments; its cash cannot also be spent by the treasury. Prices and returns change every month.</p>'+group(btn('exchange','Back to exchange'));
}
function civicCrisesPanel(){
  const g=govState();return '<div class="gov-hero"><div><small>DOMESTIC CRISIS CENTER</small><h2>'+g.crises.filter(c=>c.status==='Active').length+' active responses</h2><p>Policy choices and deadlines have lasting consequences.</p></div>'+icon('alert',34)+'</div>'+
    (g.crises.map((c,i)=>{const t=crisisTypes.find(x=>x.id===c.id);return '<article><small>'+esc(c.status)+' · '+date(c.m)+'</small><h2>'+esc(t.name)+'</h2><p>'+esc(t.desc)+'</p>'+(c.status==='Active'?'<p class="red">Response due '+date(c.deadline)+'</p>'+group(btn('civicRespond:'+i,'Emergency response '+money(t.cost),'gold',reason(t.cost,'civicCrisis'+c.id)),btn('economy:Budget','Adjust underlying policy')):'')+'</article>'}).join('')||'<p>No civic crises yet. Conditions change as time advances.</p>')+
    btn('presBrief','Back to presidential briefing');
}
function worldAffairsPanel(){
  const g=govState(),e=executiveState();return '<div class="gov-hero"><div><small>WORLD AFFAIRS</small><h2>'+round(g.worldTension)+'/100</h2><p>International tension index</p></div>'+icon('globe',34)+'</div>'+cards({'Active conflicts':S.wars.length,'Foreign pacts':S.pacts.filter(p=>!p.includes(S.home)).length,'Bilateral deals':Object.keys(e.bilateral).length,'Your allies':allies(S.home).length})+
    group(btn('diplomacy','Diplomacy'),btn('summitInfo','International summits'),btn('overview:Blocs','Coalition map'),btn('military:Wars','Conflicts'))+
    label('Independent world developments')+(g.foreign.map(x=>'<article><small>'+date(x.m)+'</small><h2>'+esc(x.title)+'</h2><p>'+esc(x.detail)+'</p>'+group(...x.countries.map(chip))+'</article>').join('')||'<p>The first independent diplomatic developments arrive as time advances.</p>');
}
function electionPanel(){
  const g=govState(),t=g.terms[0];return '<div class="gov-hero"><div><small>ELECTION NIGHT</small><h2>'+(!t?'Awaiting results':esc(t.outcome))+'</h2><p>'+(!t?'Next scheduled vote: '+date(S.term):date(t.end)+' · '+esc(t.name))+'</p></div>'+icon('people',36)+'</div>'+
    (t?cards({'Popular vote':t.outcome==='Executive rule extended'?'Not held':t.share+'%','Legacy':t.score+'/100','Term length':t.end-t.start+' months'}):'<p>Campaign events and regional approval determine electoral outcomes.</p>')+
    (S.voted?.length?S.voted.map((v,i)=>ownRegion(i)?metricBar(S.regions[i].n,v):'').join(''):'')+group(btn('domestic:Elections','Campaign planning'),btn('legacyDashboard','Legacy record'),btn('world','Return to map'));
}
function newspaper(){
  const g=govState(),stories=S.log.filter(x=>x.major).slice(0,7),main=stories[0]||S.log[0];return '<div class="newspaper"><div class="paper-top"><small>FICTIONAL CAMPAIGN EDITION</small><h1>THE SOVEREIGN</h1><p>'+date()+' · '+esc(S.name)+'</p></div><div class="paper-lead">'+photo(3,'wide')+'<h2>'+esc(main?.t||'A new administration takes office')+'</h2><p>National approval stands at '+S.s.approval+'%. The treasury balance is '+money(S.s.cash)+'.</p></div><div class="paper-columns">'+stories.slice(1).map(x=>'<article><h3>'+esc(x.t)+'</h3><small>'+date(x.m)+'</small></article>').join('')+'</div>'+g.publications.slice(0,2).map(p=>'<article><small>PRESIDENTIAL STATEMENT</small><p>'+esc(p.text)+'</p></article>').join('')+'</div>'+group(btn('mediaCenter','Open media center'),btn('presBrief','Presidential briefing'));
}
function documentaryPanel(){
  const g=govState(),story=[...S.decisions].reverse().slice(-15);return '<div class="gov-hero"><div><small>THE PRESIDENTIAL ARCHIVE</small><h2>'+esc(S.name)+': A presidency in history</h2><p>Legacy '+legacyValue()+'/100 · '+S.m+' months</p></div>'+icon('log',36)+'</div>'+photo(3,'wide')+'<p>'+esc(S.player.n)+' leads a nation shaped by '+S.decisions.length+' major recorded events. GDP changed '+signed((S.s.gdp/g.startGDP-1)*100)+'% from the starting timeline.</p>'+
    g.terms.slice().reverse().map(t=>'<article><small>'+date(t.start)+' – '+date(t.end)+'</small><h2>'+esc(t.name)+'</h2><p>'+esc(t.outcome)+' · Legacy '+t.score+'/100</p></article>').join('')+
    label('Historical chapters')+story.map(([m,t])=>'<article><small>'+date(m)+'</small><h2>'+esc(t)+'</h2></article>').join('')+
    group(btn('montage','Play illustrated retrospective','gold'),btn('legacyDashboard','Return to legacy'));
}
function addressPanel(){return '<p>Your message will be published to the fictional newspaper and campaign log. It will not send anything outside the game.</p><label>Presidential statement<textarea id="speechDraft" maxlength="500" rows="5" placeholder="Write your address to the nation…"></textarea></label>'+btn('addressPublish','Publish address in simulation','gold')}
function handleGovernance(a,k,b,i,j){
  const routes={presBrief:['Presidential briefing',briefingPanel],governance:['Government & elections',governancePanel],exchange:['National exchange',exchangePanel],fundDesk:['Sovereign wealth fund',fundPanel],legacyDashboard:['Presidential legacy',legacyPanel],civicCrises:['Domestic crisis center',civicCrisesPanel],worldAffairs:['World affairs',worldAffairsPanel],electionDesk:['Election desk',electionPanel],newspaper:['Today’s newspaper',newspaper],documentary:['Presidential documentary',documentaryPanel],address:['Address the nation',addressPanel]};
  if(routes[a]){const [title,fn]=routes[a];popup(title,fn(),'full');return true;}
  const g=govState();
  if(a==='company'){companyAction(i,j);popup('National exchange',exchangePanel(),'full');return true;}
  if(a==='fundAct'){const amount=Number($('#fundAmount')?.value),firm=Number($('#fundCompany')?.value);fundAction(k,firm,amount);popup('Sovereign wealth fund',fundPanel(),'full');return true;}
  if(a==='goalSet'){const v=$('#goalSelect')?.value;if(campaignGoals.some(x=>x[0]===v)){checkpoint();g.goal=v;save();checkGoals();popup('Presidential legacy',legacyPanel(),'full');}return true;}
  if(a==='appointVice'){const n=cleanLabel($('#viceName')?.value,45);if(n&&spend(0,'vice')){g.vice=n;finish('Vice president appointed · '+n,[S.home],true);}popup('Government & elections',governancePanel(),'full');return true;}
  if(a==='caucus'){const c=g.caucuses[i];if(c&&spend(2,'caucus'+i)){c.support=clamp(c.support+12);S.parliament=clamp(S.parliament+round(c.seats*.12));finish('Policy commitments negotiated with '+caucusNames[i],[S.home],true);}popup('Government & elections',governancePanel(),'full');return true;}
  if(a==='governor'){const v=g.governors[i];if(v&&ownRegion(i)&&spend(3,'governor'+i)){v.autonomy=clamp(v.autonomy+8);v.loyalty=clamp(v.loyalty+12);S.regions[i].unrest=clamp(S.regions[i].unrest-12);S.regions[i].sep=clamp(S.regions[i].sep-8);finish('Regional autonomy agreement · '+v.name,[S.home],true);}popup('Government & elections',governancePanel(),'full');return true;}
  if(a==='regionalVote'){const v=g.governors[i],r=S.regions[i];if(v&&r&&ownRegion(i)&&(r.sep>=35||v.autonomy>=15)&&spend(4,'regionalVote'+i)){const yes=round(clamp(r.sep+(100-v.loyalty)*.2+(rand()-.5)*10));if(yes>=50){v.autonomy=clamp(v.autonomy+24);r.sep=clamp(r.sep-25);r.unrest=clamp(r.unrest-20);change({power:-3,trust:3,stability:2});}else{r.sep=clamp(r.sep-9);r.unrest=clamp(r.unrest-7);change({trust:2});}finish('Regional autonomy referendum · '+v.name+' · '+yes+'% support. '+(yes>=50?'Additional self-government granted.':'Existing constitutional status retained.'),[S.home],true);}popup('Government & elections',governancePanel(),'full');return true;}
  if(a==='civicRespond'){crisisResponse(i);popup('Domestic crisis center',civicCrisesPanel(),'full');return true;}
  if(a==='addressPublish'){const text=cleanLabel($('#speechDraft')?.value,500);if(text&&spend(0,'address')){g.publications.unshift({m:S.m,text});g.publications=g.publications.slice(0,30);executiveState().posts.unshift({id:++executiveState().serial,m:S.m,text});executiveState().posts=executiveState().posts.slice(0,40);change({trust:S.policy.media>=60?2:-1,approval:S.s.stability>55?1:0});finish('Presidential address published · '+text.slice(0,120),[S.home],true);popup('Today’s newspaper',newspaper(),'full');}return true;}
  return false;
}
function governanceCommand(text){
  const t=text.trim().toLowerCase();
  const views=[[/^(?:open|show|view|review) (?:the )?(?:presidential |daily |morning )?briefing$/,'presBrief'],[/^(?:open|show|view) (?:the )?(?:legacy|legacy score|presidential legacy)$/,'legacyDashboard'],[/^(?:open|show|view) (?:the )?(?:stock exchange|company exchange|companies)$/,'exchange'],[/^(?:open|show|view) (?:the )?sovereign wealth fund$/,'fundDesk'],[/^(?:open|show|view) (?:the )?(?:government|legislature|congress|caucuses)$/,'governance'],[/^(?:open|show|view) (?:the )?(?:world affairs|global developments)$/,'worldAffairs'],[/^(?:open|show|view|read) (?:the )?newspaper$/,'newspaper'],[/^(?:open|show|view) (?:the )?(?:election results|election desk)$/,'electionDesk'],[/^(?:open|show|view) (?:the )?(?:domestic crises|crisis center)$/,'civicCrises']];
  const x=views.find(([r])=>r.test(t));if(x){act(x[1]);return true;}
  return false;
}

// Same typed transaction schema is shared by the command planner and optional model.
function governanceClause(t,amount){
  const i=companyNames.flat().findIndex(n=>t.includes(n.toLowerCase()));
  if(/\bsovereign (?:wealth )?fund\b/.test(t)){
    const verb=/^(?:deposit|transfer|allocate|put|fund)\b/.test(t)?'deposit':/^(?:withdraw|return)\b/.test(t)?'withdraw':/^(?:invest|buy)\b/.test(t)?'buy':/^(?:sell|divest)\b/.test(t)?'sell':'';
    if(verb){if(amount===null)return {error:'Specify an amount in billions or trillions.'};if(['buy','sell'].includes(verb)&&i<0)return {error:'Specify a company on the national exchange.'};return {kind:'fund',action:verb,index:Math.max(i,0),amount};}
  }
  if(i>=0){
    const verb=/^(?:privatize|privatise)\b/.test(t)?'privatize':/^(?:nationalize|nationalise)\b/.test(t)?'nationalize':/^regulate\b/.test(t)?'regulate':/^(?:rescue|bail out)\b/.test(t)?'rescue':/^(?:acquire|buy)\b/.test(t)?'acquire':/^sell\b/.test(t)?'sell':'';
    if(verb)return {kind:'company',index:i,action:verb};
  }
  if(/^(?:choose|set|switch to|pursue)\b.*\b(?:ambition|goal|path)\b/.test(t)){
    const target=campaignGoals.find(([k,n])=>t.includes(n.toLowerCase())||t.includes(k));
    if(target)return {kind:'ambition',goal:target[0]};
  }
  return null;
}
function advancedCompanyCost(o){
  const c=govState().companies[o.index];
  return round(({acquire:c.price/10,sell:0,regulate:2,nationalize:c.price*.6,privatize:0,rescue:12})[o.action]);
}
function executeGovernanceOperation(o){
  const g=govState();
  if(o.kind==='ambition'){g.goal=o.goal;executiveLog('Presidential ambition changed',operationText(o),'governance');checkGoals();return;}
  if(o.kind==='company'){
    const c=g.companies[o.index],cost=advancedCompanyCost(o);cashFlow(-cost);
    if(o.action==='acquire')c.owned++;
    if(o.action==='sell'){c.owned--;cashFlow(c.price/10);}
    if(o.action==='regulate')c.regulated=true;
    if(o.action==='nationalize'){c.national=true;change({power:2,rep:-2,approval:-1});}
    if(o.action==='privatize'){c.national=false;cashFlow(c.price*.45);change({rep:2,corrupt:1});}
    if(o.action==='rescue'){c.health=clamp(c.health+25);change({jobs:-.4,approval:1});}
    executiveLog('Company order · '+c.name,operationText(o)+'; the exchange and national accounts reflect this action.','company',[],{cash:-cost});return;
  }
  const f=g.fund,c=g.companies[o.index];
  if(o.action==='deposit'){cashFlow(-o.amount);f.cash=round(f.cash+o.amount);f.deposits=round(f.deposits+o.amount);}
  if(o.action==='withdraw'){cashFlow(o.amount);f.cash=round(f.cash-o.amount);f.withdrawals=round(f.withdrawals+o.amount);}
  if(o.action==='buy'){f.cash=round(f.cash-o.amount);f.shares[o.index]+=o.amount*10/c.price;}
  if(o.action==='sell'){f.shares[o.index]=Math.max(0,f.shares[o.index]-o.amount*10/c.price);f.cash=round(f.cash+o.amount);}
  executiveLog('Sovereign fund · '+o.action,operationText(o)+' · portfolio value '+money(fundValue()),'fund');
}
