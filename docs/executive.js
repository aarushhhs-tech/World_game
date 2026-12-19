'use strict';
// Executive orders are data, not executable code. This is a deterministic game
// planner; an optional model may propose the same bounded operations.
let executiveDraft = null;
const executiveKinds = ['policy','market','initiative','territory','aid','trade','deployment','review','company','fund','ambition'];
const executiveCategories = ['Infrastructure','Education','Health','Energy','Industry','Science','Social policy','Environment','Commerce','Culture','Governance'];
function cleanLabel(value, max=100) {
  return String(value ?? '').replace(/[<>\u0000-\u001f]/g,' ').replace(/javascript:/gi,'').trim().slice(0,max);
}
function executiveState() {
  if (!S.executive) S.executive = {version:1,serial:0,ledger:[],offers:[],initiatives:[],territory:{},foreign:{},bilateral:{},occupations:{},likes:{},posts:[]};
  return S.executive;
}
function campaignMode() {
  return S.threads?.sandboxMode?.[0]?.[1] || (S.level === 2 ? 'sandbox' : 'realistic');
}
function regionOwner(k,i) { return S.threads?.territoryOwners?.[k+':'+i] || k; }
function ownRegion(i) { return regionOwner(S.home,i)===S.home; }
function executiveCountry(k) {
  let e=executiveState(), w=S.world[k];
  return e.foreign[k] ||= {cash:round(Math.max(5,w.gdp*.08)),debt:round(w.gdp*.42),stance:'Neutral',last:'No recent initiative',m:-1};
}
function executiveLog(title,detail,kind,partners=[],impact={}) {
  const e=executiveState();
  const x={id:++e.serial,m:S.m,title:cleanLabel(title,155),detail:cleanLabel(detail,620),kind,partners:partners.filter(k=>ids.includes(k)),impact};
  e.ledger.unshift(x); e.ledger=e.ledger.slice(0,100);
  notice(x.title+' · '+x.detail.slice(0,125),[...new Set([S.home,...x.partners])],true);
  return x;
}
function exactCountry(text, includeHome=false) {
  const norm=t=>(' '+String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()+' ');
  const clause=norm(text);
  const aliases={'USA':['united states','america','usa','us'],'GBR':['united kingdom','britain','uk'],'KOR':['south korea'],'PRK':['north korea'],'ARE':['uae'],'DEU':['germany']};
  let found=[];
  for (const k of ids) {
    if (!includeHome && k===S.home) continue;
    for(const n of [raw(k),...(aliases[k]||[])]) {
      const s=norm(n); if(s.trim().length>=2 && clause.includes(s)) found.push({k,len:s.length});
    }
  }
  found.sort((a,b)=>b.len-a.len);
  return found[0]?.k || '';
}
// Cache only geographic names. Ownership must always come from this save.
let provinceNames;
function exactRegions(text) {
  const norm=t=>' '+String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ').trim()+' ';
  provinceNames??=ids.flatMap(k=>atlas[k].a.map(([n],index)=>({origin:k,index,n,key:norm(n)}))).filter(r=>r.key.length>4).sort((a,b)=>b.key.length-a.key.length);
  const t=norm(text);
  return provinceNames.filter(r=>t.includes(r.key)).map(r=>({...r,len:r.key.length,owner:regionOwner(r.origin,r.index)}));
}
function orderAmount(text) {
  const m=String(text).match(/(?:\$\s*)?([\d,]+(?:\.\d+)?)\s*(trillion|billion|million|[tbm])\b/i);
  if(m) return round(Number(m[1].replaceAll(',',''))*({t:1000,b:1,m:.001}[m[2][0].toLowerCase()]));
  const d=String(text).match(/\$\s*([\d,]+(?:\.\d+)?)/);
  return d?round(Number(d[1].replaceAll(',',''))/1e9):null;
}
function findPolicy(text) {
  const terms=[['reg',/stock market regulation|market regulation|regulation/],['tax',/income tax|\btaxes?\b/],['rate',/interest rate|central bank rate/],['tariff',/tariffs?/],['trade',/trade openness/],['health',/healthcare|health spending|health budget/],['education',/education spending|education budget|school budget|\beducation\b/],['police',/police budget|police spending/],['defense',/defen[cs]e budget|defen[cs]e spending|military budget/],['welfare',/welfare|social support/],['media',/press freedom|media freedom/],['migration',/immigration|migration policy/]];
  return terms.find(([,re])=>re.test(text))?.[0] || '';
}
function classifyInitiative(text) {
  const t=text.toLowerCase();
  return ['Infrastructure','Education','Health','Energy','Industry','Science','Social policy','Environment','Commerce','Culture','Governance'][[/road|transit|bridge|infrastructure|rail|airport|port|housing/,/education|school|universit|scholarship/,/health|hospital|clinic|medical/,/energy|solar|power grid|renewable/,/industry|factory|manufactur|steel/,/research|space|technology|science|innovation/,/welfare|poverty|pension|childcare|social/,/climate|environment|conservation|water/,/business|commerce|economic|bank|market|trade/,/culture|sports|museum|holiday|festival/].findIndex(re=>re.test(t))]||'Governance';
}
function localExecutiveClause(text) {
  const t=text.toLowerCase().trim().replace(/\bairforce\b/g,'air force').replace(/\b(?:troops?|soldiers?|infantry)\b/g,'troops').replace(/\b(?:naval|fleet|ships?)\b/g,'navy').replace(/\b(?:planes?|jets?)\b/g,'air force'), amount=orderAmount(t), foreign=exactCountry(t);
  const advanced=governanceClause(t,amount);if(advanced)return advanced;
  const selling=/^(?:i want to |please )?(?:sell|cede|transfer(?: ownership of)?|give)\b/.test(t);
  const buying=/^(?:i want to |please )?(?:buy|purchase|acquire)\b/.test(t);
  const returning=/^(?:please )?return\b/.test(t);
  if(selling||buying||returning) {
    const split=t.split(/\s+(?:to|from|back to)\s+/), regions=exactRegions(split[0]);
    if(!regions.length&&/^sell\b/.test(t)&&split.length>1)return {error:'Which province do you want to sell? Give its name, the receiving country and a price.'};
    if(regions.length && (selling||returning||split.length>1)) {
      const buyer=selling?exactCountry(split[1]||'',true):S.home;
      const seller=buying?exactCountry(split[1]||'',true):S.home;
      const pool=regions.filter(r=>returning?r.owner===S.home:selling?r.owner===S.home:r.owner!==S.home&&(!seller||seller===r.owner));
      const r=pool[0];
      if(!r) return {error:'No matching province is controlled by the requested seller.'};
      if(pool.filter(x=>x.len===r.len).length>1) return {error:'More than one province matches. Specify its original country.'};
      const dest=returning?r.origin:buyer;
      if(!dest||dest===r.owner) return {error:'Specify a different receiving country.'};
      if(selling&&/\bsell\b/.test(t)&&!(amount>0))return {error:'Specify the sale price in billions or trillions, or use cede for a no-cost transfer.'};
      const c=amount??(buying?round(S.world[r.owner].gdp*province(r.origin,r.index).share):0);
      return {kind:'territory',origin:r.origin,index:r.index,to:dest,amount:c};
    }
  }
  const key=findPolicy(t);
  if(key && /^(?:please )?(?:set|change|raise|increase|lower|reduce|cut|decrease|fund|allocate)\b/.test(t)) {
    const numbers=[...t.matchAll(/([\d,]+(?:\.\d+)?)(?:\s*%|\s*(?:billion|[bB])\b)?/g)];
    let n=amount??(numbers.length?Number(numbers.at(-1)[1].replaceAll(',','')):2);
    if(/\bby\b/.test(t)||(!numbers.length&&/raise|increase|lower|reduce|cut|decrease/.test(t))) n=S.policy[key]+(/lower|reduce|cut|decrease/.test(t)?-n:n);
    return {kind:'policy',key,value:n};
  }
  if(/^(?:please )?(?:regulate|nationalize|nationalise|bail out|intervene in)\b/.test(t)) {
    let action=/nationali[sz]e/.test(t)?'nationalize':/bail out/.test(t)?'bailout':/intervene/.test(t)?'intervene':'regulate';
    let i=[...firms,...sectors].findIndex(n=>t.includes(n.toLowerCase()));
    if(/banks?\b/.test(t)&&i<0)i=2;
    if(i>=0) return {kind:'market',sector:i%sectors.length,action};
    if(action==='regulate'&&/stock|market|exchange/.test(t)) return {kind:'market',sector:-1,action};
  }
  if(foreign && /^(?:send|provide|give|donate)\b.*\b(?:aid|relief|assistance)\b/.test(t)) return {kind:'aid',country:foreign,amount:amount??12};
  if(foreign && /^(?:sign|negotiate|establish|create|offer|make)\b.*\b(?:trade deal|trade agreement|trade pact|free trade)\b/.test(t)) return {kind:'trade',country:foreign};
  if((foreign||/\b(?:home|base)\b/.test(t)) && /^(?:deploy|send|station|dispatch|recall|move|mobilize)\b/.test(t) && /\b(army|troops|navy|air force|formations)\b/.test(t)) {
    const branch=/navy/.test(t)?1:/air force/.test(t)?2:0;
    if([/\b(?:army|troops)\b/,/\bnavy\b/,/\bair force\b/].filter(x=>x.test(t)).length>1)return {error:'Specify one branch per deployment.'};
    if(/\brecall\b/.test(t)&&foreign)return {error:'Select the stationed formation in Military to recall it from a specific country.'};
    const q=t.match(/\b([\d,]+)\b/g);
    if(q?.length>1||/\b(?:all|half|entire|two|three|four|five|six|seven|eight|nine|ten)\b/.test(t))return {error:'Use one numeric formation count, for example “Send 2 army formations to Canada”.'};
    return {kind:'deployment',branch,country:foreign||'base',count:q?Number(q[0].replaceAll(',','')):1};
  }
  if(/^(?:please )?(?:create|establish|found|launch|start|fund|invest in|build|introduce|enact|implement|develop|reform)\b/.test(t)
      && !/\b(?:war|invasion|nuclear|bomb|weapon|military strike|secret police|purge)\b/.test(t)){
    const direct=directOrder(normalizeOrder(t),foreign,-1);
    if(direct && /^(buy|build|decree|launch|dip|battle|tech|visit|restore):/.test(direct)) return null;
    const title=cleanLabel(text.replace(/^(?:please )?(?:create|establish|found|launch|start|fund|invest in|build|introduce|enact|implement|develop|reform)\s+/i,'').replace(/\s+(?:with|for|using|at a cost of)\s+\$?[\d,]+(?:\.\d+)?\s*(?:trillion|billion|million|[tbm])\b.*$/i,'').replace(/\s+\$[\d,.]+\s*(?:trillion|billion|million|[tbm])\b.*$/i,''),100);
    if(title.length>3) return {kind:'initiative',name:title,category:classifyInitiative(title),amount:amount??8,months:6};
  }
  return null;
}
function localExecutivePlan(text) {
  const clauses=String(text).split(/\s*;\s*|\s+and then\s+|\s+then\s+|\s+and\s+(?=(?:set|raise|lower|increase|reduce|cut|fund|create|establish|sell|buy|regulate|nationalize|privatize|deposit|withdraw|invest|send|deploy)\b)/i).filter(Boolean);
  if(clauses.length>6)return {error:'Submit up to six connected actions per order.'};
  const operations=clauses.map(localExecutiveClause);
  if(operations.some(x=>x?.error))return {error:operations.find(x=>x?.error).error};
  if(operations.every(Boolean))return {operations,source:'Local executive planner'};
  if(operations.some(Boolean))return {error:'One part of this combined order needs clarification. Submit separate commands so nothing is silently ignored.'};
  return null;
}
function cleanExecutiveOps(ops) {
  if(!Array.isArray(ops)||!ops.length||ops.length>6)throw Error('Invalid operation list');
  return ops.map(o=>{
    if(!o||typeof o!=='object'||!executiveKinds.includes(o.kind))throw Error('Unknown operation');
    const number=(n,min,max)=>{if(!Number.isFinite(n)||n<min||n>max)throw Error('Invalid amount');return round(n)};
    const country=k=>{if(!ids.includes(k))throw Error('Unknown country');return k};
    const string=(s,n)=>{if(typeof s!=='string'||!cleanLabel(s,n))throw Error('Invalid name');return cleanLabel(s,n)};
    switch(o.kind){
      case 'policy': if(!Object.hasOwn(controls,o.key))throw Error('Unknown policy');return {kind:o.kind,key:o.key,value:number(o.value,controls[o.key][1],controls[o.key][2])};
      case 'market': if(!Number.isInteger(o.sector)||o.sector<-1||o.sector>=6||!['regulate','nationalize','bailout','intervene'].includes(o.action)||(o.sector===-1&&o.action!=='regulate'))throw Error('Invalid market action');return {kind:o.kind,sector:o.sector,action:o.action};
      case 'initiative': if(!executiveCategories.includes(o.category))throw Error('Unknown initiative category');return {kind:o.kind,name:string(o.name,100),category:o.category,amount:number(o.amount,0,100000),months:Math.round(number(o.months,1,24))};
      case 'territory': {const origin=country(o.origin);if(!Number.isInteger(o.index)||!atlas[origin].a[o.index])throw Error('Unknown province');return {kind:o.kind,origin,index:o.index,to:country(o.to),amount:number(o.amount,0,1e7)};}
      case 'aid': return {kind:o.kind,country:country(o.country),amount:number(o.amount,.1,100000)};
      case 'trade': return {kind:o.kind,country:country(o.country)};
      case 'deployment': if(![0,1,2].includes(o.branch)||!Number.isInteger(o.count)||o.count<1||o.count>100)throw Error('Invalid formation request');return {kind:o.kind,branch:o.branch,country:o.country==='base'?'base':country(o.country),count:o.count};
      case 'company': if(!Number.isInteger(o.index)||o.index<0||o.index>=18||!['acquire','sell','regulate','nationalize','privatize','rescue'].includes(o.action))throw Error('Invalid company operation');return {kind:o.kind,index:o.index,action:o.action};
      case 'fund': if(!['deposit','withdraw','buy','sell'].includes(o.action)||(['buy','sell'].includes(o.action)&&(!Number.isInteger(o.index)||o.index<0||o.index>=18)))throw Error('Invalid fund operation');return {kind:o.kind,action:o.action,index:['buy','sell'].includes(o.action)?o.index:0,amount:number(o.amount,.1,100000)};
      case 'ambition': if(!campaignGoals.some(x=>x[0]===o.goal))throw Error('Invalid ambition');return {kind:o.kind,goal:o.goal};
      case 'review': return {kind:o.kind,name:string(o.name,100),category:executiveCategories.includes(o.category)?o.category:'Governance'};
    }
  });
}
function operationCost(o) {
  switch(o.kind){
    case 'company':return advancedCompanyCost(o);
    case 'fund':return o.action==='deposit'?o.amount:0;
    case 'market':return o.sector===-1?3:marketCost(o.sector,{regulate:3,nationalize:4,bailout:2,intervene:5}[o.action]);
    case 'initiative': case 'aid':return o.amount;
    case 'territory':return o.to===S.home&&campaignMode()==='god'?o.amount:0;
    case 'trade':return 3;
    case 'deployment':return o.count*2;
    default:return 0;
  }
}
function operationText(o) {
  switch(o.kind){
    case 'policy':return controls[o.key][0]+' → '+o.value+(controls[o.key][2]===24||controls[o.key][2]===36?'B':o.key==='trade'?'':'%');
    case 'company':return o.action+' '+govState().companies[o.index].name;
    case 'fund':return 'Sovereign fund: '+o.action+' '+money(o.amount)+(['buy','sell'].includes(o.action)?' in '+govState().companies[o.index].name:'');
    case 'ambition':return 'Set ambition: '+campaignGoals.find(x=>x[0]===o.goal)[1];
    case 'market':return o.action+' '+(o.sector===-1?'entire exchange':firms[o.sector]);
    case 'initiative':return 'Launch '+o.name+' · '+money(o.amount)+' · '+o.months+' months';
    case 'territory':return atlas[o.origin].a[o.index][0]+' → '+raw(o.to)+' · '+money(o.amount)+(campaignMode()!=='god'?' · negotiate, hold hearings and seek court clearance':' · immediate god-mode transfer');
    case 'aid':return 'Send '+money(o.amount)+' of humanitarian aid to '+raw(o.country);
    case 'trade':return 'Offer trade agreement to '+raw(o.country);
    case 'deployment':return 'Reassign '+o.count+' '+branches[o.branch]+' formation(s) to '+(o.country==='base'?'home base':raw(o.country))+' · arrives next month';
    case 'review':return 'Open review: '+o.name+' (no policy enacted)';
  }
}
function validateExecutive(ops) {
  if(careerLocked())throw Error("Executive powers unlock at inauguration.");
  const mode=campaignMode(),e=executiveState();
  if(mode==='realistic'&&S.ap<1)throw Error('No executive orders remaining this month.');
  const total=sum(ops.map(operationCost));
  if(mode==='realistic'&&(total+sum(ops.filter(o=>o.kind==='territory'&&o.to===S.home).map(o=>o.amount)))>S.s.cash)throw Error('Insufficient treasury for '+money(total)+'.');
  const provinces=new Set(), markets=new Set(), pol=new Set(), deploys=new Set(), trades=new Set(),companies=new Set();
  const g=govState();let fundCash=g.fund.cash;const holdings=g.fund.shares.slice();
  for(const o of ops){
    if(o.kind==='company'){
      const c=g.companies[o.index];if(companies.has(o.index))throw Error('Only one change per company per order.');companies.add(o.index);
      if(o.action==='acquire'&&c.owned>=10||o.action==='sell'&&!c.owned||o.action==='nationalize'&&c.national||o.action==='privatize'&&!c.national)throw Error('Company operation unavailable.');
    }else if(o.kind==='fund'){
      if(o.action==='deposit')fundCash+=o.amount;
      else if(o.action==='withdraw'){if(fundCash<o.amount)throw Error('Insufficient sovereign fund cash.');fundCash-=o.amount;}
      else if(o.action==='buy'){if(fundCash<o.amount)throw Error('Deposit enough funds first.');fundCash-=o.amount;holdings[o.index]+=o.amount*10/g.companies[o.index].price;}
      else if(o.action==='sell'){const q=o.amount*10/g.companies[o.index].price;if(holdings[o.index]+.000001<q)throw Error('Insufficient sovereign fund holdings.');holdings[o.index]-=q;fundCash+=o.amount;}
    }else if(o.kind==='territory'){
      const key=o.origin+':'+o.index,from=regionOwner(o.origin,o.index);
      if(from===o.to||!(from===S.home||o.to===S.home))throw Error('Transfer must involve your government and a different current owner.');
      if(e.offers.filter(x=>x.status==='Pending').length+provinces.size>=100)throw Error('Close an existing negotiation first.');
      if(provinces.has(key)||e.offers.some(x=>x.key===key&&x.status==='Pending'))throw Error('This province already has a transfer in progress.');
      if(o.to===S.home&&mode==='realistic'&&o.amount>S.s.cash)throw Error('The purchase price exceeds your treasury.');
      if(from===S.home&&S.regions[o.index]?.occupied&&o.origin===S.home&&mode==='realistic')throw Error('Occupied territory cannot be sold during conflict.');
      provinces.add(key);
    }else if(o.kind==='market'){
      if(markets.has(o.sector)||markets.has(-1)||(o.sector===-1&&markets.size))throw Error('Combine each market change only once.');
      if(o.action==='nationalize'&&S.shares[o.sector].nat)throw Error('Company already nationalized.');
      markets.add(o.sector);
    }else if(o.kind==='policy'){
      if(pol.has(o.key))throw Error('A policy cannot have two final values in one order.');pol.add(o.key);
    }else if(o.kind==='initiative'||o.kind==='review'){if(e.initiatives.filter(x=>x.status!=='Completed').length+ops.filter(x=>['initiative','review'].includes(x.kind)).length>80)throw Error('Complete pending programs before adding more.');}
    else if(o.kind==='trade'||o.kind==='aid'){
      if(o.country===S.home||war(o.country))throw Error('Choose a foreign partner not currently at war with you.');
      if(o.kind==='trade'&&(S.trade.includes(o.country)||S.sanctions.includes(o.country)||trades.has(o.country)))throw Error('Trade already active or blocked by sanctions.');
      if(o.kind==='trade')trades.add(o.country);
    }else if(o.kind==='deployment'){
      const available=S.units.filter(u=>u.b===o.branch&&!u.transit&&u.loc!==o.country);
      if(mode==='realistic'&&sum(ops.filter(x=>x.kind==='deployment').map(x=>2*x.count))>S.s.supply)throw Error('Insufficient supply for all requested deployments.');
      if(deploys.has(o.branch)||sum(available.map(u=>u.q))<o.count)throw Error('Not enough available formations in '+branches[o.branch]+'.');
      deploys.add(o.branch);
    }
  }
  return total;
}
function previewExecutive(plan,text) {
  $('#order').value='';
  if(plan.error){orderQuestion(text,plan.error);return true;}
  try{
    const operations=cleanExecutiveOps(plan.operations), cost=validateExecutive(operations);
    executiveDraft={operations,text:cleanLabel(text,600),source:plan.source||'Validated model proposal',m:S.m,home:S.home};
    popup('Executive order · review','<p class="executive-source">'+esc(executiveDraft.source)+' · '+esc(campaignMode())+' mode</p><h2>'+esc(executiveDraft.text)+'</h2>'+(plan.note?'<p>'+esc(cleanLabel(plan.note,620))+'</p>':'')+'<div class="executive-ops">'+operations.map(o=>'<article><b>'+esc(operationText(o))+'</b></article>').join('')+'</div><p>Immediate expenditure: '+money(cost)+'. '+(operations.some(o=>o.kind==='territory')&&campaignMode()!=='god'?'Treaties require foreign acceptance and domestic approval. Ownership and payment change only after ratification. ':'')+'All changes are recorded in the campaign ledger.</p>'+group(btn('executiveConfirm','Authorize order','gold'),btn('dismiss','Cancel')));
  }catch(e){orderQuestion(text,e.message);}
  return true;
}
function cashFlow(delta) {
  if(delta<0&&S.s.cash+delta<0){adjust('debt',-(S.s.cash+delta));adjust('cash',-S.s.cash);}
  else adjust('cash',delta);
}
function applyTerritory(o) {
  const e=executiveState(),key=o.origin+':'+o.index,from=regionOwner(o.origin,o.index),to=o.to;
  const r=province(o.origin,o.index),title=atlas[o.origin].a[o.index][0];
  const old=e.territory[key];
  const source=S.world[from],dest=S.world[to];
  const value=round(Math.min(source.gdp*.45,old?.gdp??(S.world[o.origin].gdp*r.share)));
  const population=round(Math.min(source.pop*.45,old?.pop??(S.world[o.origin].pop*r.share)));
  const payer=to===S.home?null:executiveCountry(to),payee=from===S.home?null:executiveCountry(from);
  if(payer){if(payer.cash<o.amount){payer.debt=round(payer.debt+o.amount-payer.cash);payer.cash=0;}else payer.cash=round(payer.cash-o.amount);}
  else cashFlow(-o.amount);
  if(payee)payee.cash=round(payee.cash+o.amount);else cashFlow(o.amount);
  source.pop=round(Math.max(.001,source.pop-population));dest.pop=round(dest.pop+population);
  if(from===S.home)adjust('gdp',-value);else source.gdp=round(Math.max(.1,source.gdp-value));
  if(to===S.home)adjust('gdp',value);else dest.gdp=round(dest.gdp+value);
  S.threads.territoryOwners ||= {};
  if(to===o.origin)delete S.threads.territoryOwners[key];else S.threads.territoryOwners[key]=to;
  e.territory[key]={owner:to,gdp:value,pop:population,from,m:S.m,price:o.amount};
  if(o.origin===S.home&&from===S.home&&to!==S.home){
    for(const u of S.units)if(u.loc===S.home+'.'+o.index||u.transit?.to===S.home+'.'+o.index){u.loc='base';delete u.transit;}
    S.regions[o.index].budget=0;
  }
  const partner=from===S.home?to:from;
  const impact={cash:from===S.home?o.amount:-o.amount,gdp:from===S.home?-value:value,approval:from===S.home?-8:4,parliament:from===S.home?-7:2,relation:12};
  change({approval:impact.approval,stability:from===S.home?-4:1,rep:2,trust:from===S.home?-3:1});
  S.parliament=clamp(S.parliament+impact.parliament);relations(partner,impact.relation);
  marketMove(2,from===S.home?2:-2);marketMove(4,from===S.home?-3:2);
  const partnerFinance=executiveCountry(partner);partnerFinance.last='Ratified transfer of '+title;partnerFinance.m=S.m;
  executiveLog(title+' transferred to '+raw(to),'Treaty settled. '+raw(from)+' received '+money(o.amount)+'; simulated GDP '+money(value)+' and population '+fmt(population)+' transferred. Legislature and markets responded.','territory',[from,to],impact);
}
function executeExecutiveOperation(o) {
  const e=executiveState(),mode=campaignMode();
  if(['company','fund','ambition'].includes(o.kind)){executeGovernanceOperation(o);
  }else if(o.kind==='territory'){
    if(mode!=='god')openTreaty(o);else applyTerritory(o);
  }else if(o.kind==='policy'){
    const old=S.policy[o.key],delta=o.value-old;
    S.policy[o.key]=o.value;
    const approval=o.key==='tax'?clamp(-delta*.3,-6,4):['health','education','welfare'].includes(o.key)?clamp(delta*.2,-3,3):0;
    change({approval,rep:o.key==='media'?clamp(delta*.1,-5,5):0});
    if(o.key==='media'&&o.value>60)S.decrees=S.decrees.filter(j=>j!==1);
    executiveLog(controls[o.key][0]+' changed',old+' → '+o.value+'; monthly balance '+signed(ledger().net)+'B.','policy',[],{approval,policy:o.key,old,value:o.value});
  }else if(o.kind==='market'){
    const cost=operationCost(o);cashFlow(-cost);
    const indices=o.sector===-1?S.shares.map((_,i)=>i):[o.sector];
    for(const i of indices){const q=S.shares[i];if(o.action==='regulate'){q.regulated=true;q.bubble=Math.max(0,q.bubble-8);marketMove(i,-1);}if(o.action==='nationalize'){q.nat=true;q.owned=Math.max(q.owned,4);marketMove(i,-4);}if(o.action==='bailout'){q.bubble=Math.max(0,q.bubble-12);marketMove(i,8);}if(o.action==='intervene'){marketMove(i,5);q.bubble=clamp(q.bubble+4,0,60);}}
    for(const c of govState().companies.filter(c=>indices.includes(c.sector))){if(o.action==='regulate')c.regulated=true;if(o.action==='bailout')c.health=clamp(c.health+8);}
    if(o.sector===-1)S.policy.reg=clamp(S.policy.reg+10);
    change({approval:o.action==='nationalize'?-1:1,corrupt:o.action==='regulate'?-2:0,rep:o.action==='nationalize'?-2:0});
    executiveLog('Market intervention enacted',operationText(o)+'; prices, ownership or volatility updated.','market',[],{cash:-cost});
  }else if(o.kind==='initiative'||o.kind==='review'){
    const active=o.kind==='initiative',amount=active?o.amount:0;
    if(active)cashFlow(-amount);
    const item={id:++e.serial,name:o.name,category:o.category,budget:amount,months:active?o.months:0,remaining:active?o.months:0,status:active?'In progress':'Under review',m:S.m};
    if(e.initiatives.length>=80)e.initiatives.splice(e.initiatives.findIndex(x=>x.status==='Completed'),1);
    e.initiatives.push(item);
    executiveLog(active?'Program authorized: '+item.name:'Review opened: '+item.name,active?'Funded '+money(amount)+'; progress and economic/public effects accrue over '+item.months+' months.':'Unfunded proposal. No policy or resources were changed.','initiative',[],{cash:-amount});
  }else if(o.kind==='aid'){
    cashFlow(-o.amount);S.world[o.country].stab=clamp(S.world[o.country].stab+Math.min(8,Math.log1p(o.amount)*2));relations(o.country,Math.min(18,Math.round(Math.log1p(o.amount)*5)));adjust('rep',3);
    executiveLog('Relief agreement with '+raw(o.country),money(o.amount)+' committed. Foreign stability and bilateral relations improved.','diplomacy',[o.country],{cash:-o.amount});
  }else if(o.kind==='trade'){
    cashFlow(-3);
    if(rel(o.country)>=-10){S.trade.push(o.country);relations(o.country,8);executiveLog('Trade pact signed with '+raw(o.country),'Monthly trade revenue and growth now reflect the agreement.','diplomacy',[o.country]);}
    else{relations(o.country,3);executiveLog('Trade offer declined by '+raw(o.country),'Negotiation expenses paid; diplomatic channel remains open.','diplomacy',[o.country]);}
  }else if(o.kind==='deployment'){
    cashFlow(-operationCost(o));let count=o.count;
    for(const u of [...S.units])if(count>0&&u.b===o.branch&&!u.transit&&u.loc!==o.country){
      let moving=u;
      if(u.q>count){u.q-=count;moving={...u,q:count};S.units.push(moving);}
      count-=moving.q;moving.transit={from:moving.loc,to:o.country,depart:S.m,arrive:S.m+1};
    }
    adjust('supply',-2*o.count);
    if(o.country!=='base'&&!ally(S.home,o.country))relations(o.country,-3);
    executiveLog('Formation reassignment ordered',operationText(o)+'. Status: in transit.','deployment',o.country==='base'?[]:[o.country],{cash:-operationCost(o)});
  }
}
function commitExecutive() {
  const draft=executiveDraft;executiveDraft=null;
  if(!draft||draft.m!==S.m||draft.home!==S.home)return toast('Order expired. Reissue it.');
  try{
    const ops=cleanExecutiveOps(draft.operations);validateExecutive(ops);checkpoint();
    const before=JSON.stringify(S);
    try{
      if(campaignMode()!=='god')S.ap=Math.max(0,S.ap-1);
      for(const o of ops)executeExecutiveOperation(o);
    }catch(err){S=JSON.parse(before);throw err;}
    syncWorld();S.last=draft.text;
    S.suggest=ops.some(x=>x.kind==='territory')?['Review executive ledger','Show treasury','Show world map']:['Review executive ledger','Show economy','Show world map'];
    save();closeModal();render();
    const latest=executiveState().ledger.slice(0,ops.length);
    const review=ops.some(x=>x.kind==='review')?executiveState().initiatives.filter(x=>x.status==='Under review').at(-1):null;
    popup('Executive order · outcome','<h2>'+esc(draft.text)+'</h2>'+latest.map(x=>'<article><b>'+esc(x.title)+'</b><p>'+esc(x.detail)+'</p></article>').join('')+group(...(review?[btn('fundProject:'+review.id,'Define funded policy','gold')]:[]),...(ops.some(x=>x.kind==='territory')?[btn('treaties','Open treaty desk','gold')]:[]),btn('executiveLedger','Open executive ledger'),btn('dismiss','Return to map'))+'<form id="customFollowup"><label>Your next order<input id="customFollowupText" maxlength="600" placeholder="Type any follow-up"></label><button class="gold" type="submit">Execute follow-up</button></form>');
  }catch(err){toast(err.message||'Order could not be completed.');}
}
function executiveLedger() {
  const e=executiveState();
  popup('Executive ledger','<p>Persistent orders, ratifications, initiatives and international developments. Values are fictional simulation estimates.</p>'+cards({'Orders':e.ledger.length,'Treaties pending':e.offers.filter(o=>o.status==='Pending').length,'Programs':e.initiatives.length,'Territory changes':Object.keys(e.territory).length})+btn('treaties','Treaty desk · respond to offers','gold wide')+label('Treaty negotiations')+(e.offers.slice(-20).reverse().map(o=>'<article><b>'+esc(atlas[o.operation.origin].a[o.operation.index][0])+' · '+esc(o.status)+'</b><p>'+esc(operationText(o.operation))+' · '+esc(o.reason||'Review in '+date(o.due))+'</p></article>').join('')||'<p>No pending treaties.</p>')+label('National programs')+(e.initiatives.slice(-20).reverse().map(o=>'<article><b>'+esc(o.name)+'</b><p>'+esc(o.category)+' · '+esc(o.status)+' · '+money(o.budget)+'</p><meter min="0" max="'+Math.max(1,o.months)+'" value="'+Math.max(0,o.months-o.remaining)+'"></meter>'+btn('fundProject:'+o.id,o.status==='Under review'?'Define funded policy':'Extend program')+'</article>').join('')||'<p>No programs.</p>')+label('Latest developments')+e.ledger.slice(0,25).map(x=>'<article><small>'+date(x.m)+'</small><b>'+esc(x.title)+'</b><p>'+esc(x.detail)+'</p></article>').join(''),'full');
}
function updateExecutiveMonth() {
  const e=executiveState();
  for(const offer of e.offers.filter(o=>o.status==='Pending'&&o.due<=S.m)){
    if(offer.stage){treatyMonth(offer);continue;}
    const o=offer.operation,from=regionOwner(o.origin,o.index),partner=from===S.home?o.to:from;
    const treasury=o.to===S.home?S.s.cash:executiveCountry(o.to).cash;
    const foreignBudget=treasury+S.world[o.to].gdp*.3;
    const support=S.gov>=2?S.s.power:S.parliament+S.s.approval*.2-10;
    const affordability=o.to===S.home?treasury>=o.amount:foreignBudget>=o.amount;
    const consent=rel(partner)>=-15&&!war(partner)&&support>=48;
    if(from!==offer.from||!affordability||!consent){
      offer.status='Rejected';offer.reason=from!==offer.from?'Ownership changed':!affordability?'Purchaser cannot finance the price':'Domestic or foreign approval failed';
      executiveLog('Territorial treaty rejected',atlas[o.origin].a[o.index][0]+' · '+offer.reason+'. No payment or border change.','territory',[partner]);continue;
    }
    offer.status='Ratified';offer.reason='Domestic and foreign approval obtained';applyTerritory(o);
  }
  for(const p of e.initiatives.filter(p=>p.status==='In progress')){
    const scale=Math.min(4,Math.log1p(p.budget+1)/2),pulse=scale/Math.max(1,p.months);
    const factors={Infrastructure:{gdp:1,jobs:-.2},Education:{approval:.7,jobs:-.15},Health:{approval:1,stability:.3},Energy:{gdp:.8,inflation:-.1},Industry:{gdp:1,jobs:-.25},Science:{gdp:.7,approval:.3},'Social policy':{approval:1,order:.5},Environment:{stability:.5,approval:.4},Commerce:{gdp:.8,jobs:-.2},Culture:{approval:.6,rep:.3},Governance:{trust:.5,corrupt:-.3}};
    const delta={};for(const [k,v] of Object.entries(factors[p.category]||{}))delta[k]=k==='gdp'?S.s.gdp*v*pulse/1000:v*pulse;
    change(delta);
    if(--p.remaining<=0){p.status='Completed';executiveLog(p.name+' completed',p.category+' program delivered; its accumulated impacts are included in national indicators.','initiative');}
  }
  // Lightweight independent civilian policy simulation for foreign governments.
  // Their choices are based on their own economic and stability conditions.
  const actors=ids.filter(k=>k!==S.home&&S.world[k].pop>.5);
  const count=Math.min(5,actors.length);
  for(let j=0;j<count;j++){
    const k=actors[(S.m*5+j*13)%actors.length],w=S.world[k],f=executiveCountry(k);
    f.cash=round(Math.max(0,f.cash+w.gdp*.001));
    let text,kind='foreign';
    if(w.stab<42){w.stab=clamp(w.stab+3);f.cash=Math.max(0,round(f.cash-w.gdp*.002));f.stance='Domestic recovery';text='Funds domestic recovery and public services.';}
    else if(w.infl>7){w.infl=round(Math.max(1,w.infl-.4));w.growth=round(w.growth-.15);f.stance='Price stability';text='Tightens monetary policy to reduce inflation.';}
    else if(w.growth<1){w.growth=round(w.growth+.3);f.cash=round(Math.max(0,f.cash-w.gdp*.001));f.stance='Stimulus';text='Introduces an economic stimulus package.';}
    else{
      const partner=actors.find(x=>x!==k&&atlas[x].land===atlas[k].land&&!enemies(k,x)&&!e.bilateral[[k,x].sort().join(':')]);
      if(partner){const key=[k,partner].sort().join(':');e.bilateral[key]={kind:'Trade agreement',m:S.m};w.growth=round(Math.min(12,w.growth+.15));S.world[partner].growth=round(Math.min(12,S.world[partner].growth+.15));f.stance='Trade expansion';text='Signs a trade agreement with '+raw(partner)+'.';marketMove(4,.5);}
      else{f.stance='Investment';w.tech=Math.min(10,w.tech+(S.m%12===0?1:0));text='Invests in civilian research and industrial capacity.';}
    }
    f.last=text;f.m=S.m;
    if(j<2)executiveLog(raw(k)+' · '+f.stance,text,kind,[k]);
  }
  if(e.offers.length>100)e.offers=e.offers.filter(x=>x.status==='Pending').concat(e.offers.filter(x=>x.status!=='Pending').reverse()).slice(0,100);
}
// Portable local saves. A new campaign keeps a recoverable copy of the previous one.
function archiveCurrentCampaign(){
  if(!S)return;
  try{S.rng=rngState;localStorage.setItem('sov.previous',JSON.stringify(S));}catch{}
}
function downloadCampaign(){
  try{
    S.rng=rngState;
    const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='the-world-game-'+S.home.toLowerCase()+'-'+S.m+'.json';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast('Campaign backup downloaded.');
  }catch{toast('Download unavailable; export a save code instead.');}
}
async function importCampaignFile(file){
  if(!file||file.size>4e6)return toast('Choose a World Game or Sovereign JSON save under 4 MB.');
  try{
    const previous=S,data=await file.text();
    if(restore(data)){try{localStorage.setItem('sov.previous',JSON.stringify(previous));}catch{}undo=[];past=[];toast('Campaign restored from file.');}
  }catch{toast('Invalid or incompatible campaign file.');}
}
