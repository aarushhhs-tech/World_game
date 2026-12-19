'use strict';
// All AI traffic leaves through askAI. The endpoint is a proxy URL, never a key.
let endpoint = '',
  talk = '',
  lastAnswer = null;
const suggestions = ['Declare a national holiday', 'Lower taxes', 'Call the leader of India'];
const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
function requireShape(v) {
  if (!v) throw Error('Invalid briefing');
}
function cleanAI(r) {
  const exact = (o, keys) => requireShape(obj(o) && Object.keys(o).every((k) => keys.includes(k))),
    str = (s, n) => {
      requireShape(typeof s === 'string');
      return s.slice(0, n);
    },
    numeric = (n, c) => {
      requireShape(Number.isFinite(n));
      return clamp(int(n), -c, c);
    };
  exact(r, [
    'narration',
    'dialogue',
    'effects',
    'newsHeadline',
    'spawnEvents',
    'followUpOptions',
    'feasible',
    'clarify',
    'worldChanges',
    'operations',
  ]);
  requireShape(
    Array.isArray(r.dialogue) &&
      Array.isArray(r.spawnEvents) &&
      Array.isArray(r.followUpOptions) &&
      r.followUpOptions.length === 3 &&
      typeof r.feasible === 'boolean',
  );
  let e = r.effects;
  exact(e, ['approval', 'economy', 'relations', 'regions']);
  let eff = {
    approval: numeric(e.approval ?? 0, 5),
    economy: numeric(e.economy ?? 0, 2),
    relations: {},
    regions: {},
  };
  for (let k of ['relations', 'regions']) {
    requireShape(obj(e[k] ?? {}));
    for (let [n, v] of Object.entries(e[k] || {}).slice(0, 3)) {
      if (k === 'relations') {
        let id = ids.find((x) => raw(x) === n);
        requireShape(id);
        eff.relations[id] = numeric(v, 9);
      } else {
        let i = S.regions.findIndex((a) => a.n === n);
        requireShape(i >= 0);
        exact(v, ['unrest']);
        eff.regions[i] = numeric(v.unrest, 8);
      }
    }
  }
  return {
    clarify: r.clarify ? str(r.clarify, 100) : null,
    narration: str(r.narration, 630),
    dialogue: r.dialogue.slice(0, 4).map((d) => {
      exact(d, ['speaker', 'line']);
      return { speaker: str(d.speaker, 70), line: str(d.line, 360) };
    }),
    effects: eff,
    newsHeadline: str(r.newsHeadline, 155),
    spawnEvents: r.spawnEvents.slice(0, 1).map((t) => str(t, 100)),
    followUpOptions: r.followUpOptions.map((t) => str(t, 120)),
    feasible: r.feasible,
    operations: Array.isArray(r.operations) && r.operations.length ? cleanExecutiveOps(r.operations) : [],
    worldChanges: Array.isArray(r.worldChanges) ? r.worldChanges.slice(0, 8).map(x => { exact(x, ['name','status','detail']); return {name:str(x.name,100),status:str(x.status,40),detail:str(x.detail,400)}; }) : [],
  };
}
// Conservative fuzzy matching for every country and region, not just India.
function orderDistance(a,b) {
 const d=Array.from({length:a.length+1},(_,i)=>[i]);
 for(let j=0;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
 d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]));
 if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
 }return d[a.length][b.length];
}
function matchOrderName(text, entries) {
 const words=text.toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim().split(/ +/);
 const phrase=' '+words.join(' ')+' ';
 const names=entries.map(([id,name])=>[id,name.toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim()]).filter(x=>x[1]);
 const exact=names.filter(x=>phrase.includes(' '+x[1]+' ')).sort((a,b)=>b[1].length-a[1].length);
 if(exact.length)return exact[0][0];
 let scores=[];
 for(const [id,name] of names){
 if(name.length<5)continue;
 const count=name.split(' ').length;
 for(let i=0;i+count<=words.length;i++){
 const part=words.slice(i,i+count).join(' ');
 if(Math.abs(part.length-name.length)>2)continue;
 const d=orderDistance(part,name);
 if(d<= (name.length>=9?2:1))scores.push([id,d/name.length]);
 }}
 scores.sort((a,b)=>a[1]-b[1]);
 return scores.length&&!scores.some(x=>x[0]!==scores[0][0]&&x[1]===scores[0][1])?scores[0][0]:null;
}
function targetFor(text) {
 const t=normalizeOrder(text.toLowerCase());
 const entries=ids.filter(k=>k!==S.home).flatMap(k=>[[k,raw(k)],...(k==='AND'?[]:[[k,k]])]);
 if(S.home!=='GBR')entries.push(['GBR','britain'],['GBR','uk']);
 if(S.home!=='USA')entries.push(['USA','america'],['USA','united states']);
 return matchOrderName(t,entries)||'';
}
// Local policy catalog: 12 sectors x 10 subjects x 5 policy approaches.
const policySectors = [
 ['Education', 'schools|universities|teachers|scholarships|tuition|literacy|vocational training|classrooms|student loans|school meals', 3,1],
 ['Health', 'hospitals|clinics|healthcare|medicine|vaccines|mental health|ambulances|nurses|medical research|insurance', 3,1],
 ['Transport', 'roads|bridges|railways|airports|ports|buses|subways|highways|bike lanes|public transit', 2,2],
 ['Energy', 'solar|wind power|power plants|electric grid|oil|natural gas|batteries|hydropower|geothermal|energy storage', 1,2],
 ['Housing', 'housing|rent|apartments|homelessness|mortgages|public housing|zoning|construction|shelters|urban renewal', 3,1],
 ['Industry', 'factories|manufacturing|semiconductors|steel|automobiles|robotics|small businesses|shipbuilding|textiles|exports', 1,2],
 ['Agriculture', 'farms|crops|irrigation|livestock|food prices|fertilizer|fisheries|grain|food banks|agricultural research', 2,1],
 ['Environment', 'forests|recycling|pollution|clean water|wildlife|parks|emissions|waste|flood defenses|conservation', 2,1],
 ['Science', 'space program|satellites|laboratories|artificial intelligence|computing|biotechnology|fusion|engineering|research|innovation', 1,2],
 ['Social policy', 'pensions|childcare|minimum wage|unemployment benefits|disability benefits|paid leave|veterans|poverty|social security|worker safety', 3,0],
 ['Culture', 'museums|libraries|sports|music|arts|tourism|festivals|heritage|theaters|public broadcasting', 2,1],
 ['Commerce', 'banks|stock market|consumer protection|competition|trade|tariffs|startups|credit|investment|digital payments', 1,2],
 ['Justice','courts|legal aid|prisons|rehabilitation|public defenders|anti corruption|consumer fraud|civil rights|forensics|legal education',2,1],
 ['Digital infrastructure','broadband|fiber networks|data centers|digital identity|public wifi|cybersecurity|software education|digital services|cloud computing|open data',1,2],
 ['Disaster preparedness','emergency shelters|fire stations|rescue teams|early warning systems|disaster insurance|food reserves|water reserves|earthquake defenses|storm shelters|emergency communications',3,1],
 ['Public administration','civil service|public records|government transparency|public procurement|municipal services|tax administration|postal services|public audits|regional administration|public consultations',2,1],
 ['Water and sanitation','water treatment|sewers|desalination|reservoirs|drinking water|sanitation|water pipes|wastewater|water conservation|drainage',3,1]
];
const policyApproaches = [
 ['Expand', /\b(build|expand|fund|invest|increase|raise|subsidize|establish|create|improve|support|provide|introduce)\b/,1],
 ['Restrict', /\b(ban|restrict|prohibit|limit|cap|regulate|control)\b/,-1],
 ['Reduce', /\b(cut|lower|reduce|abolish|remove|defund|eliminate)\b/,-1],
 ['Reform', /\b(reform|modernize|change|overhaul|restructure|privatize|nationalize)\b/,1],
 ['Review', /\b(review|study|investigate|audit|assess|inspect)\b/,0]
];
function localPolicy(text,k,i) {
 const t=normalizeOrder(text.toLowerCase());
 if (/\b(not|never|don't|do not|cancel|withdraw)\b/.test(t)) return null;
 const approach=policyApproaches.find(a=>a[1].test(t));
 if(!approach)return null;
 const matches=policySectors.flatMap(([sector,subjects,approval,economy])=>subjects.split('|').filter(subject=>(' '+t+' ').includes(' '+subject+' ' ) || new RegExp('\\\\b'+subject+'\\\\b').test(t)).map(subject=>({sector,subject,approval,economy}))).sort((a,b)=>b.subject.length-a.subject.length);
 if(!matches.length)return null;
 const p=matches[0], [verb,,direction]=approach;
 const support=S.s.approval>=55?1:S.s.approval<30?-1:0;
 const pressure=i>=0&&S.regions[i].unrest>60?-1:0;
 const approval=direction===0?0:clamp(direction*p.approval+support+pressure+pick([-1,0,1]),-5,5);
 const economy=direction===0?0:clamp(direction*p.economy+pick([-1,0,1]),-2,2);
 const name=verb+' '+p.subject, status=direction===0?'Under review':'Policy initiated';
 return {narration:name+' in '+(i>=0?S.regions[i].n:S.name)+'. '+(approval>0?'Public response is favorable.':approval<0?'The policy faces public resistance.':'Public reaction is mixed.')+' Aggregate approval and GDP effects are simulated; sector-specific assets are not created.',newsHeadline:p.sector+' · '+name,dialogue:[{speaker:'Policy office',line:'We have registered your instruction and assessed the initial national impact.'}],effects:{approval,economy,regions:{},relations:{}},spawnEvents:[],followUpOptions:['Review '+p.subject,'Reform '+p.subject,'Reduce funding for '+p.subject],feasible:true,worldChanges:[{name,status,detail:text}]};
}
function offline(text, k, i, context) {
  if (!context && (!directOrder(normalizeOrder(text.toLowerCase()),k,i) || /^(assembly|resources|science|economy|fortune):?/.test(directOrder(normalizeOrder(text.toLowerCase()),k,i)))) { const p=localPolicy(text,k,i); if(p)return p; }
  let t = normalizeOrder(text.toLowerCase()),
    a = k ? S.world[k] : null,
    min = context.startsWith('cab') ? S.ministers[+context.slice(3)] : null;
  let speaker = min ? min.n : a ? a.leader : context === 'press' ? 'Press pool' : S.ministers[4].n,
    line = min
      ? advice(+context.slice(3))
      : a
        ? rel(k) < -20
          ? 'We reject these terms. Offer a concession first.'
          : a.trait === 'Hawk'
            ? 'We want guarantees in writing.'
            : 'We can discuss this at the next summit.'
        : 'The staff has circulated a memo. A pilot program will test public support.';
  let n = 'The cabinet opens a limited policy review. No new powers or assets have been granted.',
    e = { approval: pick([-2, -1, 1, 2]), economy: 0, regions: {}, relations: {} },
    headline = 'Executive office announces a policy review',
    opts = ['Review the consequences of this order', 'Revise the terms of this order', 'Ask the cabinet for an implementation plan'],
    developments = [];
  if (k) e.relations[k] = rel(k) < -20 ? -1 : 2;
  if (i >= 0) e.regions[i] = -2;
  if (context === 'press') {
    n = 'Your answer leads the evening coverage.';
    line =
      text.length < 24
        ? 'Critics call the response evasive.'
        : 'The public welcomes a detailed answer. What comes next?';
    e.approval = text.length < 24 ? -2 : 2;
  } else if (context === 'speech') {
    n = 'The assembly records your address.';
    line = 'Delegates will weigh your words when voting.';
  } else if (context) {
    speaker = npcName(context);
    line = npcLine(context);
    n = 'A closed-door exchange concludes.';
    e.approval = 0;
    if (a && /insult|fool|idiot/.test(t)) {
      e.relations[k] = -9;
      a.grudge = clamp(a.grudge + 8);
      line = 'I will remember that.';
    }
    if (context === 'address') {
      n = 'The networks carry your address.';
      e.approval = text.length > 25 ? 3 : -1;
    }
  } else if (/\b(sell|transfer|cede|purchase|buy)\b/.test(t) && k && i >= 0) {
    const region = S.regions[i].n, partner = raw(k);
    n = 'A territorial proposal concerning '+region+' and '+partner+' has been registered. Ownership remains unchanged until an agreement is implemented.';
    headline = 'Territorial negotiations proposed';
    developments.push({name:region+' territorial proposal',status:'Pending',detail:text});
    opts = ['Ask '+partner+' for terms', 'Consult the governor of '+region, 'Withdraw the territorial proposal'];
  } else if (/ice cream|gelato/.test(t)) {
    n =
      'Exporters accept a small order. Buying the entire supply would empty supermarket freezers. The first refrigerated convoy melts in customs.';
    line = 'We can guarantee vanilla. Pistachio is a strategic reserve.';
    e.approval = 3;
    e.economy = -1;
    headline = 'A sweet deal lands in cold storage';
    opts = [
      'Build refrigerated warehouses',
      'Negotiate a deal with '+(k ? raw(k) : 'exporters'),
      'Host an ice cream festival',
    ];
  } else if (/holiday/.test(t)) {
    n = 'Schools close and crowds fill the squares. Retail sales climb while factories lose a shift.';
    e.approval = 4;
    e.economy = -1;
    headline = 'President signs national holiday';
    opts = ['Fund public transit', 'Lower taxes', 'Meet the finance minister'];
  } else if (/moon|alien|dinosaurs|unicorn|mars/.test(t)) {
    n =
      'The science ministry funds a feasibility study. Parliament requests evidence before appropriating a second dollar.';
    line = 'We have the logo. The physics will take longer.';
    headline = 'Moonshot gets a hearing';
    e.economy = -1;
  }
  if (!context && !developments.length && n.startsWith('The cabinet opens')) {
    n = 'The executive office records your directive: '+text+'. '+(k ? raw(k)+' will be consulted. ' : '')+'Implementation is pending; no unsupported world changes are assumed.';
    headline = 'Custom presidential directive registered';
    developments.push({name:text.slice(0,100),status:'Pending',detail:'Awaiting implementation through the simulation systems.'});
    opts = [k ? 'Negotiate terms with '+raw(k) : 'Ask the cabinet to assess this directive', 'Review costs and consequences', 'Revise or withdraw this directive'];
  }
  return {
    worldChanges: developments,
    narration: n,
    newsHeadline: headline,
    dialogue: [{ speaker, line }],
    effects: e,
    spawnEvents: [],
    followUpOptions: opts,
    feasible: true,
  };
}
async function requestBrief(text, k, i, context = '') {
  const fallback = () => (context === 'world' ? null : offline(text, k, i, context));
  if (!endpoint) {
    await new Promise((r) => setTimeout(r, 320));
    return fallback();
  }
  let state = {
    memory: S.memory.slice(0, 8),
    customWorld: (S.threads.sandbox || []).slice(-20),
    customEntities: (S.threads.sandboxEntities || []).slice(-20),
    sandboxMode: campaignMode(),
    initiatives: executiveState().initiatives.slice(-10),
    territory: Object.entries(executiveState().territory).slice(-12),
    negotiations: pendingTreaties().slice(-6).map(x=>({region:treatyName(x),partner:treatyPartner(x),stage:x.stage,price:x.operation.amount,counter:x.counter,nextReview:x.due,protections:x.protections})),
    policyCommitments: S.career?.promises||[],
    oversight: govState().inquiry,
    policies: S.policy,
    planKinds: executiveKinds,
    recentOrders: S.aiLog.slice(0, 6).map(a => [a.input, a.result?.narration]),
    promises: S.favors,
    actor: context === 'world' ? agentPacket() : context ? npcName(context) : S.player.n,
    prior: S.storyEnd.slice(0, 320),
    country: S.name,
    date: date(),
    stats: S.s,
    unlimited: unlocked(),
    government: govs[S.gov],
    target: k ? { name: raw(k), ...S.world[k] } : null,
    regions: (Number.isInteger(i) && i >= 0
      ? [S.regions[i]]
      : S.regions.filter((r) => r.problem).slice(0, 4)
    ).map((r) => [r.n, r.unrest, r.problem]),
    ministers: S.ministers.map((m) => [m.role, m.n, m.loy]),
    units: S.units.slice(0, 35).map((u) => [catalog[u.id][0], u.q, locName(u.loc)]),
    conflicts: S.wars.slice(0, 5).map((w) => w.p.map(raw)),
    recent: S.log.slice(0, 5).map((a) => a.t),
    earlier: (
      S.summary +
      ' ' +
      S.decisions
        .slice(5, 12)
        .map((x) => x[1])
        .join(' / ')
    ).slice(-540),
    thread: (S.threads[context] || []).slice(-4),
  };
  try {
    let response = await fetch(endpoint, {
      method: 'POST',
      credentials: 'omit',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(16000),
      body: JSON.stringify({ text, state, context }),
    });
    points = response.headers.get('x-intel-remaining');
    if (!response.ok) throw Error();
    if (context === 'world') return cleanBatch(await response.json());
    return cleanAI(await response.json());
  } catch {
    let r = fallback();
    if (r) r.failed = true;
    return r;
  }
}
// Synonym-based intent routing; existing action handlers enforce campaign rules.
function normalizeOrder(t) {
  t=t.replace(/\b(inida|indiaa|indai)\b/g,'india').replace(/\b(take over|conquer|capture|seize control of|occupy)\b/g,'invade');
  const rules = [
    [/\b(?:annex|overrun|launch an invasion of|invade and capture)\b/g,'invade'],
    [/\b(?:dismiss|remove from office|oust)\b/g,'fire'],
    [/\b(?:construct|erect|set up)\b/g,'build'],
    [/\b(?:enlist|hire|raise troops)\b/g,'recruit'],
    [/\b(?:peace treaty|make peace|negotiate peace)\b/g,'ceasefire'],
    [/\b(?:trade pact|commercial agreement|free trade agreement)\b/g,'trade deal'],
    [/\b(?:humanitarian assistance|provide aid|donate aid)\b/g,'send aid'],
    [/\b(?:surveillance of the press|silence the media|ban the press)\b/g,'censor'],
    [/\b(?:military government|absolute power|one man rule)\b/g,'dictator'],
    [/\b(?:inspect|display|look at)\b/g,'show'],
    [/\b(?:become|be|make myself) (?:a |the )?(?:autocrat|absolute ruler|strongman|dictator)\b/g,'dictator'],
    [/\b(?:abolish|suspend|end|scrap) (?:all |the )?elections\b/g,'cancel elections'],
    [/\b(?:return to|reinstate|restore|bring back) democracy\b/g,'restore democracy'],
    [/\b(?:reduce|decrease|slash|drop)\b/g,'lower'],
    [/\b(?:hike|boost|increase)\b/g,'raise'],
    [/\b(?:taxation|income tax|taxes)\b/g,'tax'],
    [/\b(?:form|establish|create|forge) (?:an? )?(?:military pact|defense pact|coalition|alliance)\b/g,'alliance'],
    [/\b(?:embargo|impose restrictions on|economic penalties against)\b/g,'sanction'],
    [/\b(?:start a war with|go to war with|attack the country of)\b/g,'declare war'],
    [/\b(?:end hostilities|stop fighting|truce|armistice)\b/g,'ceasefire'],
    [/\b(?:purchase|acquire|procure)\b/g,'buy'],
    [/\b(?:dispatch|station|mobilise)\b/g,'deploy'],
    [/\b(?:sack|terminate|replace)\b/g,'fire'],
    [/\b(?:telephone|contact|speak with|speak to)\b/g,'call'],
    [/\b(?:take over private companies|state ownership)\b/g,'nationalize'],
    [/\b(?:space exploration|space agency)\b/g,'space program'],
    [/\b(?:state of emergency|emergency rule)\b/g,'emergency powers'],
    [/\b(?:new constitution|replace the constitution)\b/g,'rewrite constitution'],
    [/\b(?:cede|transfer ownership of)\b/g,'sell']
  ];
  for (const [pattern,replacement] of rules) t=t.replace(pattern,replacement);
  return t;
}
function directOrder(t, k, i) {
  t = normalizeOrder(t);
  if (/restore democracy/.test(t)) return 'restore';
  if (/^(pause|pause time|stop time)$/.test(t)) return 'clock:0';
  if (/^(resume|resume time|normal speed)$/.test(t)) return 'clock:45';
  if (/^(speed up time|fast forward)$/.test(t)) return 'clock:8';
  if (/^(slow down time)$/.test(t)) return 'clock:45';
  if (/^(advance time|next month|advance one month)$/.test(t)) return 'turn';
  if (/^(save|save game|save campaign)$/.test(t)) return 'save';
  if (/^(show|open|view) (the |my )?(world map|map)$/.test(t)) return 'zoom:0';
  if (/^(show|open|view) (the |my )?(military|army|navy|air force)$/.test(t)) return 'military';
  if (/^(show|open|view) (the |my )?(economy|budget|treasury|stock market)$/.test(t)) return 'economy';
  if (/^(show|open|view) (the |my )?(research|technology|science)$/.test(t)) return 'science';
  if (/^(show|open|view) (the |my )?(parliament|congress|assembly)$/.test(t)) return 'assembly';
  if (/^(show|open|view) (the |my )?(resources|energy)$/.test(t)) return 'resources';
  if (/^(show|open|view) (the |my )?(settings|configuration)$/.test(t)) return 'settings';
  if (/new game|start over/.test(t)) return 'setup';
  if (/press conference/.test(t)) return 'meet:press';
  if (/address (the )?nation/.test(t)) return 'meet:address';
  if (/intel report|analy[zs]e/.test(t)) return 'meet:analysis';
  if (/opposition leader|my rival/.test(t) && /call|meet/.test(t)) return 'meet:rival';
  if (/governor/.test(t) && /call|meet|talk/.test(t)) return 'meet:gov' + Math.max(0, i);
  if (/research|space program|satellite/.test(t) && !/nuclear/.test(t)) return 'science';
  if (/kickback|insider trading|pardon|skim|make money|rich|memoir/.test(t)) return 'fortune:Income';
  if (/palace|mansion|yacht|jet ski|supercar/.test(t)) return 'fortune:Luxury';
  if (/build|construct/.test(t)) {
    let j = buildings.findIndex((n) => t.includes(n.toLowerCase()));
    if (j >= 0) return 'buildHere:' + Math.max(0, i);
  }
  if (/congress|parliament|pass a bill|court/.test(t)) return 'assembly';
  if (/resources|electricity|steel|import|export/.test(t)) return 'resources';
  if (k && /schedule|meet|visit|summit/.test(t) && !/buy|sell|ice cream/.test(t)) return 'visit:' + k;
  if (/watch tv|watch (the )?news/.test(t)) return 'tv';
  if (/my fortune|my wealth/.test(t)) return 'fortune';
  if (/tour|parade|rally|concert/.test(t))
    return /tour/.test(t)
      ? 'tour:' + Math.max(0, i)
      : 'festival:' + Math.max(0, i) + ':' + (/parade/.test(t) ? 0 : /rally/.test(t) ? 1 : 2);
  if (/office$/.test(t)) return 'office';
  if (/rebel state/.test(t) && /send|army/.test(t))
    return 'local:' + S.regions.indexOf(S.regions.slice().sort((a, b) => b.unrest - a.unrest)[0]) + ':3';
  if (/nuke|nuclear|atomic/.test(t))
    return /launch|fire|strike|nuke /.test(t) ? 'launch:' + k : 'military:Strategic';
  if (/dictator|cancel elections/.test(t)) return 'decree:0';
  if (/censor/.test(t)) return 'decree:1';
  if (/purge/.test(t)) return 'decree:2';
  if (/secret police/.test(t)) return 'decree:3';
  if (/rewrite.*constitution/.test(t)) return 'decree:4';
  if (/emergency powers/.test(t)) return 'decree:5';
  if (/fire |dismiss |meet |call /.test(t)) {
    let j = ['defen', 'financ', 'foreign', 'intelligence', 'chief of staff'].findIndex((a) => t.includes(a));
    if (j >= 0) return (/fire |dismiss /.test(t) ? 'fire:' : 'cab:') + j;
  }
  if (i >= 0 && /deploy|send|visit|arrest|autonomy|martial|infrastructure|negotiate|grant/.test(t))
    return (
      'local:' +
      i +
      ':' +
      (/martial/.test(t)
        ? 9
        : /arrest/.test(t)
          ? 7
          : /autonomy/.test(t)
            ? 8
            : /visit/.test(t)
              ? 10
              : /police/.test(t)
                ? 2
                : /army|troop|military/.test(t)
                  ? 3
                  : /infrastructure/.test(t)
                    ? 1
                    : /negotiate/.test(t)
                      ? 5
                      : 0)
    );
  if (/tax/.test(t) && /lower|raise|cut|increase/.test(t))
    return 'tax:' + (/raise|increase/.test(t) ? 2 : -2);
  if (/regulate|nationalize|bail out|stock market/.test(t)) return 'economy:Markets';
  if (/buy|build|recruit/.test(t)) {
    let j = catalog.findIndex(([n]) => t.includes(n.toLowerCase().replace(/s$/, '')));
    if (j >= 0) return (/build/.test(t) ? 'build:' : 'buy:') + j;
  }
  if (k) {
    if (/declare war|wage war/.test(t)) return 'dip:' + k + ':7';
    if (/ceasefire|peace/.test(t) && !war(k)) return 'meet:' + k;
    if (/invade|blockade|bomb|ceasefire|peace/.test(t))
      return war(k)
        ? 'battle:' +
            k +
            ':' +
            (/blockade/.test(t) ? 2 : /bomb/.test(t) ? 3 : /ceasefire/.test(t) ? 5 : /peace/.test(t) ? 6 : 0)
        : 'dip:' + k + ':7';
    let j = [
      /allianc/,
      /trade deal|trade agreement/,
      /sanction/,
      /send aid/,
      /^(call|meet with|talk to)/,
      /spy|covert/,
      /threaten/,
      /declare war/,
      /deploy|send.*(navy|army|force)/,
    ].findIndex((re) => re.test(t));
    if (j >= 0) return 'dip:' + k + ':' + j;
  }
  if (/war|blockade|bomb|invade|deploy|troops|navy|military/.test(t)) return 'military:Wars';
  return '';
}
function blockedAction(a) {
  let [cmd, k, i] = a.split(':');
  if (cmd === 'local') return localReason(+k, +i);
  if (cmd === 'dip') return dipReason(k, +i);
  if (cmd === 'battle') return battleReason(k, +i);
  if (cmd === 'buy' || cmd === 'build') return canBuy(+k, cmd === 'build');
  if (cmd === 'launch' && !S.world[S.home].nukes) return 'No nuclear weapons in stock.';
  if (cmd === 'decree' && S.decrees.includes(+k)) return 'Decree already in force.';
  return '';
}
function applyEffects(e) {
  change({ approval: e.approval, gdp: (S.s.gdp * e.economy) / 1000 });
  for (let [k, v] of Object.entries(e.relations)) relations(k, v);
  for (let [j, v] of Object.entries(e.regions)) {
    let r = S.regions[j];
    r.unrest = clamp(r.unrest + v);
    settle(r);
  }
}
async function issue(text, context = '') {
  text = text.trim().slice(0, 600);
  if (!text || busy || S.ending) return;
  if(careerLocked())return toast('Campaign mode: win the election to unlock presidential commands.');
  if (!context) {
    text=text.replace(/^(?:could you |can you |please |i(?:'d| would) like to |i want to |let[’']s |order my (?:team|cabinet) to )+/i,'').replace(/[?.!]+$/,'').trim();
    const route=dispatchOrder(text);
    if(route){
      $('#order').value='';
      if(route.startsWith('?'))return orderQuestion(text,route.slice(1));
      return act(route);
    }
    if(mandateCommand(text)){$('#order').value='';return;}
    if (governanceCommand(text)) { const el=$('#order'); if(el)el.value=""; return; }
    if (/^(?:show|open|review|view) (?:the )?(?:executive ledger|orders ledger|initiatives|territorial treaties)$/i.test(text)) return executiveLedger();
    const plan = localExecutivePlan(text);
    if (plan) return previewExecutive(plan,text);
  }
  if (
    /give (me|myself)|win (the )?game|infinite money|unlimited cash|set (my )?(approval|wealth)|free nukes/i.test(
      text,
    )
  )
    return toast('That order cannot override campaign rules.');
  let t = normalizeOrder(text.toLowerCase()),
    k = ids.includes(context) ? context : targetFor(text),
    i = matchOrderName(t,S.regions.map((r,j)=>[j,r.n])) ?? -1,
    direct = context ? '' : directOrder(t, k, i);
  if(!context&&/^(?:show|open|view)\b/i.test(text)&&/^(?:zoom:0|economy|military|science|assembly|resources|settings|fortune)$/.test(direct)){
    $('#order').value='';return act(direct==='zoom:0'?'world':direct);
  }
  if (direct && /^(assembly|resources|science|economy|fortune):?/.test(direct) && !/^(open|show|view)\b/i.test(text)) direct = '';
  if (!context && /^(clock:|turn$|save$|settings$|zoom:)/.test(direct)) { $('#order').value=''; return act(direct); }
  if (!context && /^(open|show|view) (the )?(world )?sandbox$/.test(t) && typeof sandboxPanel==='function') { $('#order').value=''; return sandboxPanel(); }
  const modeMatch = !context && t.match(/^(?:switch to|enable|enter|set mode to) (realistic|sandbox|god)(?: mode)?$/);
  if (modeMatch && typeof sandboxState==='function') { checkpoint(); sandboxState(); S.threads.sandboxMode=[['mode',modeMatch[1]]]; save(); render(); $('#order').value=''; return toast('Mode: '+modeMatch[1]); }
  let match = t.match(/\$?\s*([\d,.]+)\s*(trillion|billion|million|[btm])\b/),
    cost = context
      ? 0
      : match
        ? Math.ceil(Number(match[1].replaceAll(',', '')) * { t: 1000, b: 1, m: 0.001 }[match[2][0]])
        : /buy|fund|build|subsid|invest/.test(t)
          ? 8
          : /holiday/.test(t)
            ? 2
            : 1;
  const why = reason(direct ? 0 : cost) || blockedAction(direct);
  if (why || !Number.isFinite(cost) || (!unlocked() && match && cost > S.s.cash))
    return toast(why || 'The requested sum exceeds the treasury.');
  if (
    !context &&
    /send|deploy|use/.test(t) &&
    ['army', 'navy', 'air force'].some((b, n) => t.includes(b) && !S.units.some((u) => u.b === n))
  )
    return toast('No formations available in that branch.');
  if (!context && /send|deploy|mobilize|use/.test(t)) {
    let idx = catalog.findIndex(([n]) => t.includes(n.toLowerCase().replace(/s$/, '')));
    let count = Number(t.match(/\d+/)?.[0] || 1);
    if (idx >= 0 && sum(S.units.filter((u) => u.id === idx).map((u) => u.q)) < count)
      return toast('Insufficient units for this order.');
  }
  busy = true;
  document.body.classList.add('busy');
  $('#send').textContent = 'Intel incoming…';
  $('#order').value = '';
  let r = await askAI(text, k, i, context);
  busy = false;
  document.body.classList.remove('busy');
  $('#send').textContent = 'Execute';
  S.suggest = r.followUpOptions;
  S.last = text;
  if (r.clarify)
    return orderQuestion(text,r.clarify);
  if (!r.feasible) return responseDialog(r, 'Order declined');
  if (!context && !direct && r.operations?.length) return previewExecutive({operations:r.operations,source:'AI-proposed, engine-validated plan'},text);
  if (!context && !direct && endpoint && !r.failed && !r.operations?.length) return previewExecutive({operations:[{kind:'review',name:cleanLabel(text,100),category:classifyInitiative(text)}],source:'AI briefing · no executable operation proposed',note:r.narration},text);
  if (!context && !direct && (!endpoint || r.failed) && /limited policy review|custom presidential directive registered/i.test(r.narration+' '+r.newsHeadline)) {
    return previewExecutive({operations:[{kind:'review',name:cleanLabel(text,100),category:classifyInitiative(text)}],source:'Local planner · needs clarification'},text);
  }
  if (direct) {
    act(direct);
    if (
      !$('#modal').open &&
      !S.ending &&
      !['fortune', 'military', 'economy', 'assembly', 'science', 'resources'].includes(direct.split(':')[0])
    )
      responseDialog(r, 'Command report', true);
    else if (r.failed) toast('Proxy unavailable · local rules applied.');
    return;
  }
  if (!spend(cost)) return;
  applyEffects(r.effects);
  if (r.worldChanges?.length) {
    const ledger = S.threads.sandbox || [];
    for (const x of r.worldChanges) ledger.push([x.name, x.status + ': ' + x.detail]);
    S.threads.sandbox = ledger.slice(-100);
  }
  if (context === 'speech') {
    S.poll = clamp(S.poll + 1, -5, 5);
    S.speech = true;
  }
  if (context.startsWith('cab')) {
    let m = S.ministers[+context.slice(3)];
    m.loy = clamp(m.loy + 2);
  }
  if (r.spawnEvents.length) S.pendingEvents.push({ id: 1 + dice(events.length - 1), note: r.spawnEvents[0] });
  if (context) {
    logConvo(context);
    let a = S.threads[context] || [];
    a.push(['You', text], ...[...r.dialogue.map((d) => [d.speaker, d.line]), ['Briefing', r.narration]]);
    S.threads[context] = a.slice(-16);
  }
  if (/ice cream/.test(t)) award('Soft power');
  finish(r.newsHeadline, [S.home, ...(k ? [k] : [])], true);
  if (!S.ending) {
    if (!context && /holiday/.test(t)) {
      tour(Math.max(0, i), 'National holiday');
      $('#modal .body').insertAdjacentHTML('beforeend', '<p>' + esc(r.narration) + '</p>' + followups());
      return;
    }
    if (ids.includes(context) && /trade agreement|alliance|ceasefire|trade deal/.test(t))
      return act('deal:' + context);
    if (context === 'address') pressReaction(text);
    else if (context) meeting(context, r.failed);
    else responseDialog(r, 'Command report', false, cost);
  }
}
function followups() {
  return group(...(S.suggest.length ? S.suggest : suggestions).map((n, i) => btn('suggest:' + i, esc(n))));
}
function responseDialog(r, title, official = false, cost = 0) {
  let e = r.effects;
  if (official && !endpoint) {
    r = {
      ...r,
      newsHeadline: S.log[0].t,
      narration: 'Your order has been recorded by the executive office.',
      dialogue: [],
    };
  }
  popup(
    title,
    '<small>' +
      (r.failed ? 'Proxy unavailable · local fallback' : endpoint ? 'AI briefing' : 'Local briefing') +
      '</small><h2>' +
      esc(r.newsHeadline) +
      '</h2><p>' +
      esc(r.narration) +
      '</p>' +
      r.dialogue
        .map((d) => '<blockquote><b>' + esc(d.speaker) + '</b><p>' + esc(d.line) + '</p></blockquote>')
        .join('') +
      (official
        ? '<p>Official effects are recorded in the activity log.</p>'
        : r.feasible
          ? '<p>Cost $' +
            cost +
            'B · Approval ' +
            signed(e.approval) +
            ' · GDP ' +
            signed(e.economy / 10) +
            '%</p>'
          : '') +
      label('Follow-up orders') +
      followups() + '<form id="customFollowup"><label>Issue any follow-up order<input id="customFollowupText" maxlength="600" placeholder="Type your next presidential command"></label><button type="submit">Execute follow-up</button></form>' + (r.worldChanges?.length ? '<h3>Custom world developments</h3>' + r.worldChanges.map(x => '<p><b>' + esc(x.name) + '</b> · ' + esc(x.status) + '<br>' + esc(x.detail) + '</p>').join('') : ''),
  );
}
