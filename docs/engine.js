'use strict';
// A mandate lasts 48 months. Currency is billions of simulation dollars.
// All mutations pass through the engine. The model never writes state directly.
const roles = ['Defense', 'Finance', 'Foreign affairs', 'Intelligence', 'Chief of staff'];
const statNames = {
  approval: 'Approval',
  stability: 'Stability',
  gdp: 'GDP',
  inflation: 'Inflation',
  jobs: 'Unemployment',
  debt: 'Debt',
  strength: 'Military',
  order: 'Public order',
  rep: 'Reputation',
  corrupt: 'Corruption',
  power: 'Personal power',
  cash: 'Treasury',
  loyalty: 'General loyalty',
  supply: 'Supply',
  morale: 'Morale',
  rival: 'Opposition',
  wealth: 'Net worth',
  trust: 'Media trust',
  relations: 'Foreign ties',
};
const strats = [
  'Guard shipping lanes before committing ground forces.',
  'Borrowing buys time. Watch the interest bill.',
  'Trade first. Offer a pact when relations reach +25.',
  'Check loyalty before granting emergency powers.',
  'Districts vote locally. Visit states that are close to 50%.',
];
const historyKeys = Object.keys(statNames),
  saveKey = 'sovereign.1';
let election = [],
  result = '',
  memorySave = '',
  activeEvent = false;
// Dated reference scenario: public officeholders from the UN list of 20 October 2026.
// All subsequent actions and outcomes are fictional simulation content.
const historicalLeaders={USA:'Donald Trump',GBR:'Andy Burnham',CAN:'Mark Carney',DEU:'Friedrich Merz',JPN:'Sanae Takaichi',IND:'Narendra Modi',CHN:'Xi Jinping',RUS:'Vladimir Putin',FRA:'Emmanuel Macron',MEX:'Claudia Sheinbaum',BRA:'Luiz Inácio Lula da Silva',ARG:'Javier Milei',TUR:'Recep Tayyip Erdoğan',UKR:'Volodymyr Zelenskyy',AUS:'Anthony Albanese',ITA:'Giorgia Meloni',ZAF:'Cyril Ramaphosa',IDN:'Prabowo Subianto',EGY:'Abdel Fattah el-Sisi',KOR:'Lee Jae Myung',PRK:'Kim Jong Un',SAU:'Mohammed bin Salman',ISR:'Benjamin Netanyahu',PAK:'Shehbaz Sharif',IRN:'Masoud Pezeshkian',NLD:'Rob Jetten',IRL:'Micheál Martin',COL:'Abelardo de la Espriella',CHL:'José Antonio Kast',POL:'Donald Tusk',ARE:'Mohamed bin Zayed Al Nahyan',SGP:'Lawrence Wong',VNM:'To Lam',PHL:'Ferdinand Marcos Jr.',VEN:'Delcy Rodríguez',IRQ:'Ali Falih Al-Zaidi'};
const leadershipReference='20 October 2026 · United Nations Protocol and Liaison Service';
// Government labels are simplified scenario categories; no generated personality
// or policy choice should be read as a factual claim about an actual officeholder.
const referenceGov={GBR:'Parliamentary monarchy',CAN:'Parliamentary monarchy',AUS:'Parliamentary monarchy',JPN:'Parliamentary monarchy',NLD:'Parliamentary monarchy',DEU:'Federal parliamentary republic',IND:'Federal parliamentary republic',IRL:'Parliamentary republic',ITA:'Parliamentary republic',FRA:'Semi-presidential republic',MEX:'Federal presidential republic',BRA:'Federal presidential republic',ARG:'Federal presidential republic',CHN:'Single-party state',VNM:'Single-party state',PRK:'Single-party state',RUS:'Presidential system',UKR:'Republic',SAU:'Monarchy',ARE:'Federal monarchy',POL:'Parliamentary republic',ISR:'Parliamentary republic',PAK:'Parliamentary republic',KOR:'Presidential republic',PHL:'Presidential republic',TUR:'Presidential republic',IDN:'Presidential republic',EGY:'Presidential republic'};


const historicalScenarios=[
 ['2008 global financial crisis','A simulated credit shock inspired by the 2008 financial crisis.',{gdp:-8, jobs:1,approval:-2}],
 ['2021 global supply-chain disruption','A simulated shipping and supply bottleneck inspired by 2021.',{inflation:0.5,supply:-3}],
 ['2022 energy price shock','A simulated energy-market disruption inspired by 2022.',{inflation:0.7,approval:-2}],
 ['2015 Paris Agreement','A fictional new climate cooperation opportunity inspired by the Paris Agreement.',{rep:2}],
 ['2020 pandemic preparedness','A fictional public-health preparedness challenge inspired by the COVID-19 pandemic.',{cash:-3,stability:-2}],
 ['2016 Brexit referendum','A fictional trade-policy uncertainty scenario inspired by Brexit.',{gdp:-3,rep:-1}],
 ['2023 generative AI boom','A simulated technology investment wave inspired by the rise of generative AI.',{gdp:5}],
 ['2021 semiconductor shortage','A simulated industrial shortage inspired by the global chip shortage.',{supply:-2,inflation:0.3}]
];
// Fictional diplomatic styles, not factual psychological assessments.
const diplomaticStyles=['trade-focused','security-focused','coalition-builder','non-aligned','domestic-first'];
function evolvingLeadership(){
 S.threads.leaderProfiles ||= {};
 for(const k of ids.filter(k=>k!==S.home)){
 const w=S.world[k];if(!w)continue;
 const p=S.threads.leaderProfiles[k] ||= {style:diplomaticStyles[ids.indexOf(k)%5],since:0,term:48+ids.indexOf(k)%12};
 if(S.m>=p.since+p.term&&!/republic|democra|parliament/i.test(w.gov)){
 const old=w.leader;w.leader=person(500+ids.indexOf(k)+S.m);
 p.since=S.m;p.style=diplomaticStyles[(ids.indexOf(k)+S.m)%5];
 notice('SIMULATION · Leadership transition in '+raw(k)+': '+old+' succeeded by fictional leader '+w.leader,[k],true);
 }
 if(S.m%6===0&&S.agents.includes(k)){
 const delta=p.style==='trade-focused'?2:p.style==='security-focused'?-1:0;
 if(delta)relations(k,delta);
 }
 }
}
function historicalMonth(){
 evolvingLeadership();
 if(S.m%2!==0)return;
 const home=raw(S.home), stats=S.s;
 const partners=ids.filter(k=>k!==S.home&&S.world[k]);
 const partner=partners[dice(partners.length)]||partners[0];
 const foreign=partner?raw(partner):'foreign governments';
 const headlines=[];
 if(stats.inflation>5)headlines.push(home+' faces renewed cost-of-living pressure as inflation reaches '+round(stats.inflation)+'%.');
 if(stats.approval<45)headlines.push('Opposition in '+home+' calls for a policy rethink as presidential approval falls below 45%.');
 if(stats.approval>75)headlines.push('Government in '+home+' enjoys strong public support, with approval at '+round(stats.approval)+'%.');
 if(stats.cash<100)headlines.push('Budget analysts in '+home+' warn of limited treasury reserves.');
 if(S.wars.length)headlines.push('International observers call for diplomatic talks amid '+S.wars.length+' active conflicts in the simulated world.');
 if(partner&&rel(partner)<-25)headlines.push('Diplomatic tensions between '+home+' and '+foreign+' raise concerns over future cooperation.');
 if(partner&&rel(partner)>25)headlines.push(home+' and '+foreign+' face growing calls for closer economic cooperation.');
 const transfers=Object.entries(S.threads.territoryOwners||{});
 if(transfers.length){const [key,owner]=transfers[transfers.length-1];const [k,i]=key.split(':');if(atlas[k]?.a[i])headlines.push('Diplomats assess the status of '+atlas[k].a[i][0]+', currently controlled by '+raw(owner)+' in this timeline.');}
 if(!headlines.length)headlines.push('Economic outlook in '+home+': unemployment stands at '+round(stats.jobs)+'%, with analysts watching upcoming policy decisions.');
 notice('SIMULATED NEWS · '+(headlines[dice(headlines.length)]||headlines[0]),[S.home,...(partner?[partner]:[])],true);
}
function newGame(home = 'USA', nm = '', gov = 0, scenario = 0, level = 0, profile = {}) {
  rngState = profile.seed || Math.floor(Math.random() * 2 ** 31) + 1;
  const world = makeWorld(home),
    me = world[home],
    mil = scenario === 3,
    rich = scenario === 2,
    weak = scenario === 1,
    rev = scenario === 4;
  let g = home === 'USA' ? 28740 : Math.max(75, me.gdp);
  S = {
    v: 2,
    seed: rngState,
    rng: rngState,
    home,
    name: cleanLabel(nm,35) || atlas[home].n,
    gov,
    scenario,
    level,
    world,
    m: 0,
    ap: 6,
    used: [],
    s: {
      approval: weak ? 43 : rev ? 52 : 64,
      stability: rev ? 40 : weak ? 49 : 78,
      gdp: g,
      inflation: weak ? 11 : 3.2,
      jobs: weak ? 14 : 5.3,
      debt: round(g * (weak ? 1.2 : 0.56)),
      strength: 0,
      order: rev ? 44 : 79,
      rep: mil ? 32 : 68,
      corrupt: rich ? 72 : 23,
      power: gov >= 2 ? 68 : mil ? 56 : 32,
      cash: weak ? 70 : rich ? 1800 : home === 'USA' ? 842 : Math.max(145, round(g * 0.055)),
      loyalty: mil ? 90 : 73,
      supply: 84,
      morale: 78,
      rival: 36,
      wealth: 6,
      trust: 61,
      relations: 50,
    },
    policy: {
      tax: 24,
      rate: 4,
      reg: 45,
      tariff: 6,
      trade: 0,
      health: 8,
      education: 8,
      police: 6,
      defense: 12,
      welfare: 7,
      media: 86,
      migration: 45,
    },
    tech: home === 'USA' ? 8 : me.tech,
    units: [],
    lab: me.nukes > 0 ? 3 : 0,
    queue: [],
    regions: [],
    ministers: roles.map((role, i) => ({
      role,
      n: person(246 + i),
      loy: 54 + dice(37),
      skill: 42 + dice(52),
      amb: 15 + dice(77),
    })),
    opponent: person(176),
    decrees: gov === 3 ? [0, 1] : [],
    poll: 0,
    wars: [],
    pacts: [],
    sanctions: [],
    pending: [],
    trade: [],
    embargo: [],
    intel: {},
    shares: [110, 138, 92, 112, 98, 86].map((p) => ({
      p,
      delta: 0,
      owned: 0,
      nat: false,
      bubble: 0,
      regulated: false,
    })),
    events: [0],
    pendingEvents: [],
    seen: [0],
    summit: -1,
    log: [],
    summary: '',
    story: [],
    medals: [],
    decisions: [],
    history: {},
    flashes: [],
    effects: [],
    ending: '',
    fallout: 0,
    front: 0,
    threads: {},
    suggest: [],
    last: '',
    voted: [],
    chain: 0,
  };
  for(const [k,n] of Object.entries(historicalLeaders))if(k!==home&&S.world[k]){const w=S.world[k];w.leader=n;w.trait='Simulated profile';if(referenceGov[k])w.gov=referenceGov[k];}
  notice('Contemporary realistic fiction · foreign leadership reference: 20 October 2026. All subsequent campaign events are fictional.',[home],true);
  S.regions = makeRegions(home, S.s.approval);
  let r = S.regions.find((r) => r.n === 'California') || S.regions[0];
  r.problem = 'Labor strike';
  r.unrest = 46;
  if (weak || rev)
    for (let i = 1; i < Math.min(S.regions.length, 6); i++) {
      let r = S.regions[i];
      r.problem = pick(problems);
      r.unrest = 36 + dice(25);
    }
  initializeSystems(profile);
  executiveState();
  equip(mil);
  initGovernance(profile);
  const openings=[['SDN','SDS','ETH'],['BOL','PRY','PER'],['MNG','KAZ','CHN'],['DZA','MAR','TUN']];
  let pair = openings[Math.floor(seed(S.seed+39)*openings.length)].filter((k) => k !== home).slice(0, 2);
  startWar(...pair);
  syncWorld();
  me.growth = 2.4;
  for (let k of historyKeys)
    S.history[k] = Array.from({ length: 12 }, (_, i) =>
      round(Math.max(0, S.s[k] * (1 + Math.sin(i * 1.83 + k.length) * 0.04 - (11 - i) * 0.005))),
    );
  snapshot();
  notice('A new administration takes office in ' + S.name, [home]);
  notice('Shipping delays spread as dockworkers plan walkout', [home]);
  notice('Naval drills intensify in the western Pacific', ['CHN', 'JPN']);
  notice(['Technology shares surge on new chip orders','Retail firms brace for higher import costs','Renewable infrastructure draws new lending'][Math.floor(seed(S.seed+63)*3)], []);
  notice('Delegates prepare for the G20 summit', []);
  layer = 0;
  selected = '';
  region = -1;
  view = '';
  tab = '';
  z = 1;
  cx = innerWidth < 650 ? geo(home)[0] : 18800;
  cy = 10500;
  voteMap = false;
  activeEvent = false;
}
function syncWorld() {
  const a = S.world[S.home],
    s = S.s;
  s.wealth = round(
    S.player.liquid +
      S.player.hidden +
      S.player.assets.reduce((n, i) => n + luxury[i][1], 0) +
      S.player.business * 15,
  );
  s.relations = round(50 + sum(S.agents.map((k) => rel(k))) / 20);
  a.leader = careerLocked()?'Incumbent administration (fictional)':S.player.n;
  a.gov = govs[S.gov];
  a.trait = S.decrees.includes(0) ? 'Executive rule' : 'Incumbent';
  a.force = [0, 1, 2].map((b) => int(sum(S.units.filter((u) => u.b === b).map(unitPower))));
  a.nukes = sum(S.units.filter((u) => u.id === 24).map((u) => u.q));
  a.tech = S.tech;
  a.gdp = s.gdp;
  a.stab = s.stability;
  a.infl = s.inflation;
  s.strength = sum(a.force);
}
function snapshot() {
  for (let k of historyKeys) {
    S.history[k].push(S.s[k]);
    if (S.history[k].length > 160) S.history[k].shift();
  }
}
function notice(t, ks = [], major = false) {
  S.log.unshift({ t: String(t).slice(0, 300), ks, m: S.m, major });
  if (S.log.length > 140) {
    let item = S.log.pop();
    S.summary = (S.summary + ' • ' + item.t).slice(-420);
  }
  if (major) { S.decisions.unshift([S.m, String(t).slice(0, 240)]); if(S.decisions.length>600)S.decisions.length=600; }
}
function newsFor(k) {
  return (
    S.log
      .filter((a) => a.ks.includes(k))
      .slice(0, 4)
      .map((a) => '<p>' + esc(a.t) + '</p>')
      .join('') || '<p>Station reports normal activity.</p>'
  );
}
function award(n) {
  if (!S.medals.includes(n)) {
    S.medals.push(n);
    notice('Achievement · ' + n);
  }
}
function adjust(k, v) {
  if (!historyKeys.includes(k) || !Number.isFinite(v)) return;
  S.s[k] = round(
    clamp(S.s[k] + v, k === 'gdp' ? 1 : 0, ['cash', 'debt', 'gdp', 'strength'].includes(k) ? 1e9 : 100),
  );
}
function change(o) {
  for (let [k, v] of Object.entries(o)) adjust(k, v);
}
function relations(k, d) {
  if (k && k !== S.home) S.world[k].rel = clamp(int(rel(k) + d), -100, 100);
}
function reason(c = 0, key = '') {
  if(careerLocked())return "Executive powers unlock at inauguration.";
  return S.ending
    ? 'Mandate ended'
    : busy
      ? 'Intel incoming'
      : unlocked()
        ? ''
        : S.ap<=0&&!String(key).startsWith('response')
          ? 'No orders remaining. Advance to next month.'
          : S.s.cash < c
            ? 'Insufficient treasury'
            : key && S.used.includes(key)
              ? 'Already issued this month'
              : '';
}
function spend(c = 0, key = '') {
  let why = reason(c, key);
  if (why) {
    toast(why);
    return false;
  }
  checkpoint();
  if (!unlocked()) {
    S.ap = Math.max(0, S.ap - 1);
    S.player.stress = clamp(S.player.stress + 1);
    adjust('cash', -c);
  }
  if (key) S.used.push(key);
  return true;
}
function finish(t, ks = [S.home], major = false) {
  remember(t, ks, major);
  syncWorld();
  notice(t, ks, major);
  checkEnd();
  render();
  toast(t);
  introScenes(t);
}
function localReason(i, j) {
  if(!ownRegion(i))return 'Region is no longer under your administration';
  return j === 3 && !S.units.some((u) => u.b === 0 && u.loc === 'base')
    ? 'No army unit at base'
    : reason(localActs[j][1], 'l' + i + j);
}
function intervene(i, j) {
  const r = S.regions[i],
    [t, c, u, a, p] = localActs[j];
  if (localReason(i, j) || !spend(c, 'l' + i + j)) return;
  if (j === 3) S.units.find((u) => u.b === 0 && u.loc === 'base').loc = S.home + '.' + i;
  if (j === 1) {
    r.infra = clamp(r.infra + 14);
    r.job = clamp(r.job - 2);
  }
  if ([6, 7].includes(j)) {
    r.gov = person(dice(900));
    r.loy = 85;
    adjust('rep', -4);
  }
  if (j === 5 && r.loy < 35) {
    r.loy += 14;
    return finish('Governor refuses terms but agrees to keep talking.');
  }
  r.unrest = clamp(r.unrest + u);
  r.app = clamp(r.app + a);
  r.sep = clamp(r.sep + (j === 8 ? -24 : p));
  r.crime = clamp(r.crime - (j === 2 ? 15 : 0));
  r.loy = clamp(r.loy + (j === 5 ? 14 : j === 8 ? 6 : 0));
  change({ approval: Math.sign(a) * 2, power: p, order: int(-u / 4), rep: j === 9 ? -6 : 0 });
  settle(r);
  finish(t + ' · ' + r.n);
}
function settle(r) {
  if (r.unrest < 26 && r.problem) {
    notice(r.n + ' resolves ' + r.problem.toLowerCase(), [S.home]);
    r.age = 0;
    r.problem = '';
    adjust('stability', 2);
    award('Crisis manager');
  }
}
function unrestMonth() {
  let s = S.s,
    hard = S.level === 1,
    crises = 0;
  for (let [i, r] of S.regions.entries()) {
    if(!ownRegion(i)) continue;
    const garrison = S.units.some((u) => u.loc === S.home + '.' + i && u.b === 0);
    r.app = clamp(int(r.app + (s.approval - r.app) * 0.13 + Math.min(2, r.budget) + dice(5) - 2));
    r.unrest = clamp(
      int(
        r.unrest +
          (r.problem ? (hard ? 5 : S.level === 3 ? 2 : 3) : -2) +
          (s.order < 40 ? 3 : 0) +
          S.decrees.length * 0.6 +
          (r.app < 36 ? 3 : 0) -
          r.budget * 2 -
          (garrison ? 8 : 0),
      ),
    );
    if (r.problem) {
      r.age++;
      r.sep = clamp(r.sep + (r.unrest > 54 ? 7 : -1));
      r.app = clamp(r.app - 2);
      if (r.unrest > 54) {
        crises++;
        if (crises <= 3) change({ order: -1, approval: -0.5, stability: r.unrest >= 70 ? -1.5 : -0.5 });
        if (r.unrest >= 85 || r.sep > 85) {
          notice('Civil war · ' + r.n + ' rebels seize the capital', [S.home]);
          change({ loyalty: -2, gdp: -s.gdp * 0.003 });
          r.problem = 'Armed rebellion';
        }
      }
      settle(r);
    }
  }
  if (hard ? S.m % 2 === 1 || dice(4) === 0 : S.m % (S.level === 3 ? 4 : 3) === 1 || dice(9) === 0) {
    let pool = S.regions.filter((r,i) => !r.problem && ownRegion(i));
    if (pool.length) {
      let r = pick(pool);
      r.problem = pick(problems);
      r.unrest = clamp(r.unrest + 32);
      if (r.problem === 'Governor defiance') r.loy = 20;
      notice(r.n + ' · ' + r.problem, [S.home]);
    }
  }
  if (!crises) change({ stability: 1, order: 1 });
}
function checkEnd() {
  let s = S.s;
  if (S.ending) { notice('Presidential crisis: '+S.ending+' · administration continues', [S.home]); S.ending=''; }
  if (s.approval >= 85) award('Popular mandate');
  if (S.trade.length >= 4) award('Trade architect');
  if (S.power >= 90) award('Iron grip');
  if (S.s.gdp > S.history.gdp[12] * 1.1) award('Economic expansion');
  if (s.loyalty <= 8) notice('Military coup · presidency continues', [S.home]);
  else if (s.stability <= 4 || s.order <= 3) notice('Revolution · presidency continues', [S.home]);
  else if (s.corrupt >= 97 && s.power < 65) notice('Impeachment threat · presidency continues', [S.home]);
  else if (s.approval <= 5 && S.decrees.includes(0)) notice('Assassination threat · presidency continues', [S.home]);
  else if (s.approval <= 5) notice('Impeachment threat · presidency continues', [S.home]);
}
function month() {
  if(careerLocked())return;
  if (busy || S.ending) return;
  if (S.crisis) return crisisRoom();
  if (S.dyn) return dynamicEvent();
  if (S.events.length) return showEvent();
  if (S.summit >= 0) return summit();
  if(S.almanac?.alert!=null)return calendarDesk();
  checkpoint(true);
  const z=almanac();
  for(let h=(Math.floor(z.hour/168)+1)*168;h<=daysInOfficeMonth()*24;h+=168){
    z.hour=Math.min(h,daysInOfficeMonth()*24-1);
    for(const w of S.wars)frontWeek(w);
  }
  z.hour=8;
  const s = S.s;
  S.m++;
  S.ap = 6;
  S.used = [];
  S.flashes = [];
  S.suggest = [];
  S.last = '';
  financeMonth();costsMonth();
  milMonth();
  foreignMonth();
  unrestMonth();
  politicsMonth();
  societyMonth();
  agentMonth();
  historicalMonth();
  updateExecutiveMonth();
  governanceMonth();
  inquiryMonth();internationalMonth();
  careerPromiseMonth();
  syncWorld();
  snapshot();
  checkEnd();
  if (!S.ending && S.m >= S.term) {
    if (S.decrees.includes(0)) {
      notice('Executive rule extended', [S.home]);
      award('Unbroken rule');
      recordTerm('Executive rule extended',0);
    } else {
      S.voted = S.regions.map((r) =>
        round(clamp(0.55 * r.app + 0.32 * s.approval + 0.13 * (100 - s.rival) + dice(11) - 5 + S.poll)),
      );
      let voteShare=sum(S.regions.map((r,i)=>ownRegion(i)?r.share:0));
      let win = sum(S.voted.map((v, i) => ownRegion(i)?S.regions[i].share * (v >= 50 ? 1 : 0):0)) >= voteShare*0.5;
      notice(win ? 'Re-elected for another term' : 'Election defeat · results recorded', [S.home]);
      if (win) award('Second mandate');
      const share=voteShare?sum(S.voted.map((v,i)=>ownRegion(i)?v*S.regions[i].share:0))/voteShare:0;
      recordTerm(win?'Re-election':'Election defeat',share);
    }
    S.term = S.m + 48;
    S.poll = 0;
  }
  closePanel(false);
  if (S.ending) {
    render();
    return;
  }
  drawEvents();
  if (S.m % 6 === 0) S.summit = (S.m / 6 - 1) % 6;
  render();
  if (S.crisis) crisisRoom();
  else if (S.alert) attackRoom();
  else if (govState().terms[0]?.end===S.m) popup('Election night · national results',electionPanel(),'full');
  else if (S.summit >= 0) summit();
  else if (S.dyn) dynamicEvent();
  else showEvent();
}
function encodeSave() {
  S.rng=rngState;
  return btoa(
    Array.from(new TextEncoder().encode(JSON.stringify(S)), (b) => String.fromCharCode(b)).join(''),
  );
}
let saveWarning=false;
function save() {
  S.rng = rngState;
  try {
    localStorage.setItem(saveKey, JSON.stringify(S));
    if(saveWarning&&document.body){document.getElementById('saveWarning')?.remove();saveWarning=false;}
    return true;
  } catch {
    if(typeof document.createElement==='function'&&document.body){
      saveWarning=true;
      const warning=document.getElementById('saveWarning')||document.createElement('button');
      warning.id='saveWarning';warning.type='button';warning.textContent='Autosave failed · Download backup';warning.onclick=downloadCampaign;
      (document.querySelector('dialog[open]')||document.body).append(warning);
    }
    return false;
  }
}
function loadSave(data) {
  let a = JSON.parse(data, (k, v) => {
    if (
      ['__proto__', 'prototype', 'constructor'].includes(k) ||
      (typeof v === 'number' && !Number.isFinite(v))
    )
      throw Error();
    return v;
  });
  if (
    a.v !== 2 ||
    !ids.includes(a.home) ||
    a.regions.length !== atlas[a.home].a.length ||
    !Number.isInteger(a.m) ||
    a.m < 0 ||
    !Number.isSafeInteger(a.m)
  )
    throw Error();
  const validLoc = (l) =>
    l === 'base' ||
    ids.includes(l) ||
    (new RegExp('^' + a.home + '\\.\\d+$').test(l) && a.regions[+l.split('.')[1]]);
  for (let k of ids) {
    let w = a.world[k];
    if (!w || !Number.isFinite(w.rel) || !blocs[w.bloc] || !Array.isArray(w.force) || w.force.length !== 3)
      throw Error();
  }
  for (let k of historyKeys)
    if (!Array.isArray(a.history[k]) || !Number.isFinite(a.s[k]) || a.s[k] < 0) throw Error();
  if (
    a.units.concat(a.queue).some((u) => !catalog[u.id] || u.q < 1 || !validLoc(u.loc) || (u.transit && (!validLoc(u.transit.from) || !validLoc(u.transit.to) || !Number.isInteger(u.transit.arrive)))) ||
    a.events.some((i) => !events[i]) ||
    a.wars.some((w) => w.p.some((k) => !ids.includes(k)))
  )
    throw Error();
  if (
    !Array.isArray(a.shares) ||
    a.shares.length !== 6 ||
    !a.policy ||
    !a.pendingEvents ||
    !Array.isArray(a.log) ||
    !Array.isArray(a.medals)
  )
    throw Error();
  // Restore only data, never markup. For code imports validate shape against the live game.
  validateSave(a);
  S = a;
  S.ending = '';
  if (S.term <= S.m) S.term = S.m + 48;
  executiveState();
  govState();
  rngState = S.rng;
}
