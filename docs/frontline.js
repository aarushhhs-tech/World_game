// Calendar offsets are relative to the campaign month. Economic settlement stays monthly.
function almanac(){
  return S.almanac??={hour:8,alert:null,history:[],wars:[],answered:0};
}
function daysInOfficeMonth(){return new Date(S.calendarStart||2030,S.m+1,0).getDate()}
function gameTime(){
  const h=almanac().hour;
  return new Date(S.calendarStart||2030,S.m,1+Math.floor(h/24)).toLocaleString('en-US',{month:'short',day:'numeric'})+' · '+String(h%24).padStart(2,'0')+':00';
}
function validateAlmanac(a){
  const z=a.almanac;
  if(z&&(!Number.isInteger(z.hour)||z.hour<0||z.hour>=24*new Date(a.calendarStart||2030,a.m+1,0).getDate()||
    !Array.isArray(z.history)||!Array.isArray(z.wars)||!Number.isInteger(z.answered)||
    (z.alert!==null&&(!Number.isInteger(z.alert)||!dailyCases[z.alert]))))throw Error('Invalid campaign calendar');
  if(z?.costs&&(!['oil','housing','freight'].every(k=>Number.isFinite(z.costs[k])&&z.costs[k]>0)||!Array.isArray(z.costs.history)||z.costs.history.length>12||!z.costs.history.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))))throw Error('Invalid cost series');
  for(const w of a.wars)if((w.reports&&!Array.isArray(w.reports))||(w.posture!=null&&![0,1,2].includes(w.posture))||
    (w.fatigue!=null&&(!Number.isFinite(w.fatigue)||w.fatigue<0||w.fatigue>100)))throw Error('Invalid front');
}
const dailyCases=[
 ['Capitol Hill','The swing caucus wants a public hearing before backing your agenda.','Hold hearings',{power:-2,trust:3},'Push ahead',{power:2,trust:-3}],
 ['Press gallery','A leaked memo shows a cabinet split. Reporters want the full record.','Release minutes',{approval:-2,trust:4},'Defend cabinet privacy',{trust:-2,power:2}],
 ['National exchange','A lender has frozen withdrawals. Depositors are gathering outside.','Guarantee deposits',{cash:-8,approval:3},'Order an audit',{approval:-2,trust:2}],
 ['Emergency line','Flooding has closed a freight corridor. Governors request emergency assistance.','Send relief',{cash:-6,approval:3},'Reroute shipments',{supply:-4,trust:1}],
 ['War cabinet','Displaced families need shelter as the front shifts.','Open shelters',{cash:-5,rep:3},'Divert army supplies',{supply:-5,trust:2}],
 ['Foreign office','An international observer mission requests access to the front.','Allow access',{rep:4,power:-2},'Decline access',{rep:-3,power:1}]
];
function calendarDesk(){
  const z=almanac(),a=dailyCases[z.alert],effects=o=>Object.entries(o).map(([k,v])=>k+' '+signed(v)+(k==='cash'?'B':'')).join(' · ');
  popup('Presidential calendar','<div class="tw-hero"><small>'+date()+' / '+esc(S.name)+'</small><h2>'+gameTime()+'</h2><p>'+S.wars.length+' wars worldwide · '+(unlocked()?'Unlimited':S.ap)+' orders · '+round(S.s.approval)+'% approval</p></div>'+
   (a?'<article><small>TIME PAUSED / '+a[0]+'</small><h2>'+a[1]+'</h2>'+[0,1].map(j=>btn('respondDay:'+j,a[2+j*2]+' · '+effects(a[3+j*2]),'tw-option',S.s.cash<-(a[3+j*2].cash||0)&&!unlocked()?'Insufficient funds':'')).join('')+'</article>':
   group(btn('elapse:1','+1 hour'),btn('elapse:24','+1 day'),btn('elapse:168','+1 week'),btn('elapse:0','Next month','gold'))+
   '<p>Short steps pause for urgent calls. Next month delegates routine calls. Monthly settlement processes budgets, deployments and elections.</p>')+
   group(btn('floor','Legislative floor'),btn('outlook','Advisor forecast'),btn('phoneDesk','Phone'),btn('presBrief','Morning brief'),btn('fronts','Conflict tracker'),btn('office','Office'),btn('log','History'))+
   label('Recent decisions')+z.history.slice(0,4).map(x=>'<p>'+esc(x)+'</p>').join(''));
}
function respondDay(i){
  const z=almanac(),a=dailyCases[z.alert];if(!a||![0,1].includes(i))return;
  const effect=a[3+2*i];if(!unlocked()&&S.s.cash<-(effect.cash||0))return toast('Insufficient funds');
  checkpoint();change(effect);z.alert=null;z.answered++;
  const text=gameTime()+' · '+a[0]+' — '+a[2+i*2];
  z.history.unshift(date()+' · '+text);z.history.length=Math.min(24,z.history.length);
  closeModal();finish(text,[S.home],true);if(!S.ending&&!modal.open)calendarDesk();
}
async function elapse(n){
  if(![0,1,24,168].includes(n)||busy||careerLocked()||S.ending)return;
  closeModal();closePanel(false);clockSet(0);
  const z=almanac();
  if(z.alert!==null)return calendarDesk();
  if(!n||S.crisis||S.dyn||S.events.length||S.summit>=0)return advance();
  checkpoint();
  const end=daysInOfficeMonth()*24,target=Math.min(end,z.hour+n);
  for(let h=z.hour+1;h<=target;h++){
    if(h===end)return advance();
    z.hour=h;
    if(h%168===0)for(const w of S.wars)frontWeek(w);
    if(h%168===58){
      z.alert=S.wars.some(w=>w.p.includes(S.home))&&dice(2)?4+dice(2):dice(4);
      break;
    }
  }
  render();if(!S.ending)calendarDesk();
}
function fieldReport(w,text){
  w.reports??=[];w.reports.unshift(gameTime()+' · '+text);if(w.reports.length>6)w.reports.pop();
}
function frontWeek(w){
  const own=w.p.includes(S.home),dir=w.p[0]===S.home?1:-1;
  const k=w.p.find(x=>x!==S.home),stance=w.posture||0;
  let delta;
  if(own){
    const deployed=new Set(S.units.filter(u=>!u.transit&&u.loc===k).map(u=>u.b)).size;
    const support=Math.min(2,allies(S.home).filter(x=>enemies(x,k)).length);
    w.fatigue=clamp((w.fatigue||0)+[2,4,-4][stance]);
    const pressure=(S.s.supply<20?3:0)+(w.fatigue>=65?2:0);
    delta=dir*(dice(5)-2+deployed+support+[0,2,-1][stance]-pressure);
    if(stance===1)adjust('supply',-2);
    if(stance===2)adjust('supply',1);
    if(w.fatigue>=65)adjust('approval',-1);
  }else delta=dice(7)-3;
  w.score=clamp(w.score+delta,-110,110);
  fieldReport(w,delta?raw(w.p[delta>0?0:1])+' advances '+Math.abs(delta):'Lines hold');
  if(own)recordOccupation(w);
}
function frontSummary(w){
  const own=w.p.includes(S.home),p=clamp(50+w.score/2);
  return '<div class="tw-front"><small>'+esc(w.terrain)+' / MONTH '+(w.age+1)+'</small><h2>'+w.p.map(name).join(' · ')+'</h2><div class="tw-line"><i style="width:'+p+'%"></i></div><p>'+
  (w.score?name(w.p[w.score>0?0:1])+' leads by '+Math.abs(w.score):'Even front')+(own?' · Exhaustion '+(w.fatigue||0)+'% · Supply '+round(S.s.supply):'')+'</p></div>';
}
function fronts(){
 const z=almanac();
 popup('Conflict tracker','<div class="tw-hero"><small>WORLD SITUATION / '+gameTime()+'</small><h2>'+S.wars.length+' active · '+z.wars.length+' settled</h2></div>'+
 S.wars.map(w=>frontSummary(w)+group(btn('conflict:'+w.p.join(':'),'View front','gold'),btn('theater:'+w.p.join(':'),'Locate on map'))).join('')+
 (!S.wars.length?'<p>No active wars. Open diplomacy to meet a country or review its alliances.</p>':'')+
 group(btn('diplomacy','Diplomacy'),btn('military:Wars','Military orders'),btn('calendar','Calendar'))+
 label('Recent settlements')+z.wars.slice(0,8).map(x=>'<p>'+esc(x)+'</p>').join(''),'full');
}
function frontDetail(w){
 if(!w)return fronts();
 const k=w.p.find(x=>x!==S.home),own=w.p.includes(S.home);
 popup('Field dispatch',frontSummary(w)+(own?group(...['Hold','Press','Regroup'].map((v,i)=>btn('posture:'+k+':'+i,v,i===(w.posture||0)?'gold':'')))+
 '<p>Press gains ground at 2 supply per week. Regroup trades ground for supply and lower exhaustion. At 65% exhaustion public support falls. Stationed branches and allies fighting this opponent help.</p>':'')+
 group(btn('theater:'+w.p.join(':'),'Locate on map'),btn('fronts','All fronts'))+
 (w.reports||[]).map(t=>'<p>'+esc(t)+'</p>').join('')+warsPanel([w]));
}
function dispatchWorld(a,k,b){
 if(a==='livingCosts')costDesk();
 else if(a==='floor')floor(+k||0);
 else if(a==='whip'||a==='rollCall')floorAction(a,+k,+b);
 else if(a==='forecast')forecast(k==='input'?Number($('#testRate').value):k==null?S.policy.tax:+k);
 else if(a==='phoneDesk')phoneDesk();
 else if(a==='outlook')outlook();
 else if(a==='dial'||a==='callHistory'){
   const who=$('#phonePartner').value;
   if(a==='dial'){closeModal();meeting(who);}
   else popup(name(who),row('Relations',signed(rel(who)))+newsFor(who)+btn('phoneDesk','Back to phone'));
 }else if(a==='pickStation')chooseStation(null,'',+k);
 else if(a==='fronts')fronts();
 else if(a==='calendar')calendarDesk();
 else if(a==='elapse')elapse(+k);
 else if(a==='respondDay')respondDay(+k);
 else if(a==='conflict')frontDetail(conflict(k,b));
 else if(a==='posture'){
   const w=conflict(S.home,k);if(w&&[0,1,2].includes(+b)){w.posture=+b;save();frontDetail(w);}
 }else if(a==='theater'){
   closeModal();closePanel(false);layer=5;render();
   const [x,y]=geo(k),[u,v]=geo(b),dx=Math.abs(u-x),dy=Math.abs(v-y);
   const width=Math.max(1,mapEl.clientWidth),height=Math.max(1,mapEl.clientHeight);
   const baseScale=Math.min(Math.max(width,Math.min(780,height*1.6))/34800,height/18300);
   const fit=Math.min(width*.69/(dx+240),height*.55/(dy+Math.min(120,.29*dx)+260))/baseScale;
   fly((x+u)/2,(y+v)/2,Math.min(40,fit));
 }else return false;
 return true;
}
function dispatchOrder(text){
  const t=normalizeOrder(text.toLowerCase().replace(/\s+/g,' ').trim());
  const show=t.replace(/^(?:show|open|check|view|watch|review)(?: me)? (?:the |my )?/,'');
  if(/^(?:what if|what happens if|forecast|model|simulate)\b.*\btax\b/.test(t)){
    const rate=t.match(/(\d+(?:\.\d+)?)\s*%?/);
    return 'forecast:'+(rate?rate[1]:/abolish|eliminate|remove|zero/.test(t)?0:S.policy.tax);
  }
  const routes={'cost of living':'livingCosts','housing prices':'livingCosts','oil prices':'livingCosts','legislative floor':'floor','floor':'floor','tax forecast':'forecast','wars':'fronts','conflicts':'fronts','active wars':'fronts','war map':'fronts','conflict tracker':'fronts','calendar':'calendar','schedule':'calendar','oval office':'office','office':'office','news':'tv','tv':'tv','army':'military:Army','navy':'military:Navy','air force':'military:Air Force','airforce':'military:Air Force','cabinet':'cabinet','world map':'world','activity log':'log','press conference':'meet:press','war room':'room:war','phone':'phoneDesk','advisor forecast':'outlook'};
  if(Object.hasOwn(routes,show))return routes[show];
  const time=t.match(/^(?:advance(?: by)?|next|skip|pass|go forward)(?: an?| one| 1)? (hour|day|week|month)$/);
  if(time)return 'elapse:'+({hour:1,day:24,week:168,month:0}[time[1]]);
  if(/^(?:deploy|mobilize|move|send) (?:the |my )?(?:army|navy|troops|military|air ?force)$/.test(t))return 'pickStation:'+(/navy/.test(t)?1:/air/.test(t)?2:0);
  if(/^(?:declare (?:a )?war|start (?:a )?war|wage war|attack|invade|blockade|bomb|ceasefire|make peace|end (?:the )?war|negotiate peace|defend against|go to war)\b/.test(t)){
    const k=exactCountry(t)||targetFor(t);
    if(!k||k===S.home)return '?Which country? Include its name, for example “Declare war on Canada”.';
    if(/\b(?:and|then|also)\b|;/.test(t.replace(raw(k).toLowerCase(),'')))return '?Specify one conflict order at a time.';
    if(/ceasefire|peace|^end /.test(t))return war(k)?'battle:'+k+':'+(/^end |negotiate peace|make peace/i.test(text)?6:5):'?You are not at war with '+raw(k)+'.';
    if(/^defend/.test(t)&&!war(k))return '?There is no active front with '+raw(k)+'.';
    if(war(k))return /war/.test(t)?'conflict:'+S.home+':'+k:'battle:'+k+':'+(/^defend/.test(t)?1:/^blockade/.test(t)?2:/^bomb/.test(t)?3:0);
    return 'dip:'+k+':7';
  }
  if(/^(?:buy|recruit|build)\b/.test(t)){
    const unitText=t.replace(/fighter jets?/,'fighters').replace(/soldiers?/,'infantry');
    const i=catalog.findIndex(([n])=>unitText.includes(n.toLowerCase().replace(/s$/,'')));
    if(i>=0&&i!==24){
      if(/\d|\band\b|;/.test(t))return '?Procurement buys one formation at a time. Try “Buy '+catalog[i][0]+'”.';
      return (/^build/.test(t)?'build:':'buy:')+i;
    }
  }
  return '';
}
function phoneDesk(){
  popup('Presidential phone','<div class="tw-hero"><small>SECURE LINE / '+gameTime()+'</small><h2>Choose a conversation</h2></div>'+
  group(btn('meet:press','Press room'),btn('meet:rival','Opposition leader'),btn('outlook','Ask for advice'))+
  label('Cabinet')+group(...S.ministers.map((m,i)=>btn('cab:'+i,esc(m.n))))+
  '<label>International line<select id="phonePartner">'+opt(ids.filter(k=>k!==S.home).sort((a,b)=>raw(a).localeCompare(raw(b))).map(k=>[k,raw(k)+' · '+signed(rel(k))]))+'</select></label>'+
  group(btn('dial','Place call','gold'),btn('callHistory','Relationship history')));
}
function outlook(){
 const s=S.s,net=ledger(S.policy).net,own=S.wars.filter(w=>w.p.includes(S.home));
 popup('Advisor · Avery Shaw','<div class="tw-hero"><small>PRIVATE BRIEF / '+gameTime()+'</small><h2>'+ (own.length?'Review the fronts':net<0?'Watch the deficit':'Plan your next vote')+'</h2></div>'+
 '<p>At the current monthly balance, the treasury would reach '+money(s.cash+net*3)+' in three months. This estimate excludes new shocks, policy changes and emergency spending.</p>'+
 '<p>'+ (own.length?'Your wars cost an additional '+money(4*own.length)+' each month in field expenses. '+(s.supply<30?'Regroup to recover supply.':'Watch exhaustion as the campaign continues.'):'No active home fronts. Review allies before making a commitment.')+'</p>'+
 '<p>Legislative support is '+round(S.parliament)+'%. '+(S.parliament<50?'Build support before taking a controversial measure to Congress.':'You have a working majority, but individual votes can still fail.')+'</p>'+
 group(btn('forecast','Model taxes','gold'),btn('floor','Legislative floor'),btn('economy:Budget','Budget'),btn('fronts','Wars'),btn('governance','Government'),btn('calendar','Calendar')));
}
// Floor votes use a stable fictional roster within each term. A monthly swing makes the whip count a forecast.
const floorBills=[
 ['Housing relief',14,[6,10,16,-14,4],{approval:4,order:3,inflation:.2}],
 ['Veterans and recovery',12,[4,3,6,-5,8],{morale:7,trust:3}],
 ['Independent ethics office',6,[-10,18,4,-6,9],{corrupt:-7,power:-4,trust:6}],
 ['Industrial credit',18,[7,-5,6,15,-8],{jobs:-.4,gdp:12,inflation:.3}]
];
function whipCount(id,actual=false){
 const bill=floorBills[id],z=almanac(),g=govState(),roster=[];
 g.caucuses.forEach((c,i)=>{
   for(let j=0;j<c.seats;j++){
     const seat=roster.length,n=seat+g.termStart*101+atlas[S.home].i;
     const hurdle=Math.round(seed(n+3)*100);
     const margin=Math.round(c.support+bill[2][i]+(S.s.approval-50)*.22+(z.lobby===seat&&z.lobbyMonth===S.m?22:0)-hurdle);
     const swing=actual?dice(15)-7:0;
     roster.push({seat,name:person(n),party:caucusNames[i],margin,yes:margin+swing>=0});
   }
 });
 return roster;
}
function floor(id=0){
 const z=almanac(),bill=floorBills[id],roster=whipCount(id),yes=roster.filter(x=>x.yes).length;
 const list=roster.sort((a,b)=>Math.abs(a.margin)-Math.abs(b.margin));
 popup('Legislative floor',group(...floorBills.map((v,i)=>btn('floor:'+i,v[0],id===i?'gold':'')))+
 '<div class="tw-hero"><small>WHIP COUNT / 51 REQUIRED</small><h2>'+yes+' projected votes</h2><p>'+bill[0]+' · '+money(bill[1])+' if passed</p><p>'+Object.entries(bill[3]).map(([k,v])=>k+' '+signed(v)).join(' · ')+'</p></div>'+
 '<p>Members within seven points can swing. Meet one member per month to improve their margin by 22 points. The floor allows one vote per month.</p>'+
 group(btn('rollCall:'+id,'Call vote','gold',z.voteMonth===S.m?'Already voted':reason(bill[1])),btn('governance','Caucuses'))+
 (z.result?'<p>'+esc(z.result)+'</p>':'')+label('Closest votes first')+list.map(x=>'<article><b>#'+(x.seat+1)+' · '+esc(x.name)+'</b><p>'+x.party+' · '+signed(x.margin)+' · '+(x.yes?'Leans yes':'Leans no')+'</p>'+
 btn('whip:'+id+':'+x.seat,'Meet · $2B','',z.lobbyMonth===S.m?'Meeting already held':reason(2))+'</article>').join(''),'full');
}
function floorAction(a,id,seat){
 const z=almanac(),bill=floorBills[id];if(!bill)return;
 if(a==='whip'){
   if(!whipCount(id)[seat]||z.lobbyMonth===S.m||!spend(2))return;
   z.lobbyMonth=S.m;z.lobby=seat;
   finish('Floor meeting with '+whipCount(id)[seat].name);return floor(id);
 }
 if(z.voteMonth===S.m||reason(bill[1])||!spend(0))return;
 const votes=whipCount(id,true),yes=votes.filter(x=>x.yes).length;
 z.voteMonth=S.m;z.result=date()+' · '+bill[0]+(yes>=51?' passed ':' failed ')+yes+'–'+(votes.length-yes);
 if(yes>=51){if(!unlocked())adjust('cash',-bill[1]);change(bill[3]);if(id===0)livingCosts().housing=Math.max(40,livingCosts().housing-4);if(id===1)for(const w of S.wars)if(w.p.includes(S.home))w.fatigue=Math.max(0,(w.fatigue||0)-20);}
 else change({approval:-2,power:-2});
 closeModal();finish(z.result,[S.home],true);
 if(!S.ending)popup('Roll call', '<h2>'+esc(z.result)+'</h2>'+group(btn('floor:'+id,'Back to floor'),btn('newspaper','Read coverage'))+votes.map(x=>row('#'+(x.seat+1)+' '+esc(x.name),x.yes?'Yes':'No')).join(''));
}
function forecast(rate=S.policy.tax){
 if(!Number.isFinite(rate)||rate<0||rate>55)return toast('Use a tax rate between 0 and 55%.');
 const after=ledger({...S.policy,tax:rate}).net,net=ledger().net;
 popup('Advisor · Tax forecast','<div class="tw-hero"><small>WHAT IF / NO POLICY CHANGE</small><h2>'+rate+'% income tax</h2><p>Monthly balance '+signed(after)+'B · change '+signed(round(after-net))+'B</p></div>'+
 row('Treasury after 12 months',money(S.s.cash+12*after))+'<p>Assumes unchanged GDP, borrowing costs and spending. '+(rate<5?'Eliminating income tax falls below the current 5% policy floor.':'The actual vote and public response may change this outcome.')+'</p>'+
 '<label>Compare a rate (%)<input id="testRate" type="number" value="'+rate+'" min="0" max="55"></label>'+group(btn('forecast:input','Recalculate','gold'),btn('economy:Budget','Edit budget'),btn('outlook','Back to advisor')));
}
function livingCosts(){
 const z=almanac();
 return z.costs??={oil:75,housing:100,freight:100,history:[]};
}
function costsMonth(){
 const v=livingCosts(),s=S.s,p=S.policy,oldOil=v.oil;
 const exposure=S.wars.reduce((n,w)=>n+(w.p.includes(S.home)?2:w.p.some(k=>S.trade.includes(k))?1:.35),0);
 v.oil=round(clamp(v.oil*.75+(70+exposure*8)*.25+dice(9)-4,25,220));
 v.freight=round(clamp(v.freight*.75+(100+exposure*6+p.tariff*.3-S.trade.length)*.25,65,220));
 v.housing=round(clamp(v.housing*(1+(s.inflation*.5+4-p.rate+(6-s.jobs)*.4)/1200),40,450));
 const shock=(v.oil-oldOil)/oldOil;
 change({inflation:shock*.8+(v.freight-103)*.001,approval:v.housing>125&&p.welfare<10?-.4:0});
 if(Math.abs(shock)>.07){marketMove(0,round(shock*40));notice('Oil price '+signed(round(100*shock))+'% · freight index '+v.freight,[S.home]);}
 v.history.unshift([v.oil,v.housing,v.freight]);v.history.length=Math.min(12,v.history.length);
}
function costDesk(){
 const v=livingCosts(),s=S.s;
 popup('Household economy','<div class="tw-hero"><small>ECONOMIC MONITOR / '+date()+'</small><h2>'+round(s.inflation)+'% inflation</h2><p>'+s.jobs+'% unemployment · '+S.policy.rate+'% interest</p></div>'+
 row('Crude oil','$'+v.oil+' / barrel')+row('Housing index',v.housing)+row('Freight index',v.freight)+
 '<p>Housing and freight start at 100. Conflict involving trade partners pushes up freight and fuel prices. Higher rates cool housing demand. A housing index above 125 erodes approval when welfare spending is below $10B.</p>'+
 group(btn('forecast','Tax forecast'),btn('floor:0','Housing bill'),btn('exchange','National exchange'))+label('Oil / Housing / Freight')+v.history.map((x,i)=>row(date(S.m-i),x.join(' · '))).join(''));
}
