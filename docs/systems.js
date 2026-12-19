'use strict';
// Expanded campaign state, reproducible scenarios and snapshots.
const traitsPC = ['Charismatic', 'Paranoid', 'Military hero', 'Billionaire', 'Outsider'],
  backgrounds = ['Civil service', 'Industry', 'Armed forces', 'Community organizer'],
  goods = ['Oil', 'Gas', 'Food', 'Water', 'Rare earths', 'Steel', 'Electricity'],
  buildings = ['Gas plant', 'Solar plant', 'Port', 'Railway', 'Airport', 'Hospital', 'School', 'Dam'],
  luxury = [
    ['Mansion', 5],
    ['Yacht', 12],
    ['Private jet', 24],
    ['Supercar', 1],
    ['Art collection', 3],
    ['Private island', 45],
    ['Private zoo', 18],
    ['Golden statue', 9],
    ['Palace', 95],
  ],
  routes = [
    ['Suez Canal', 'EGY', 'IND', 0, 21300, 8150],
    ['Panama Canal', 'PAN', 'USA', 2, 10000, 11000],
    ['Malacca Strait', 'MYS', 'CHN', 4, 28300, 11800],
    ['Northern pipeline', 'NOR', 'DEU', 1, 19000, 4200],
    ['Hormuz Strait', 'IRN', 'IND', 0, 23600, 8550],
  ],
  factionDefs = [
    ['Workers', 'Fund social support', 'welfare', 8],
    ['Business owners', 'Ease regulation', 'reg', 40],
    ['Military', 'Increase defense funding', 'defense', 14],
    ['Faith communities', 'Fund health services', 'health', 9],
    ['Youth', 'Fund schools', 'education', 9],
    ['Rural voters', 'Reduce tariffs', 'tariff', 5],
    ['Minorities', 'Defend press freedom', 'media', 70],
    ['Wealthy elite', 'Cut taxes', 'tax', 22],
  ];
let undo = [],
  past = [],
  compared = null,
  clock = 0,
  clockSpeed = 0,
  settingsState = { volume: 0.45, speech: false, calm: false, contrast: false, large: false };
function initializeSystems(p) {
  undo = [];
  past = [];
  compared = null;
  Object.assign(S, {
    term: p.term || 48,
    daily: !!p.daily,
    cheated: false,
    agents: ['USA', 'CHN', 'RUS', 'IND', 'BRA', 'GBR', 'FRA', 'DEU', 'JPN', 'IRN', 'CAN']
      .filter((k) => k !== S.home)
      .slice(0, 10),
    player: {
      n: cleanLabel(p.n,70) || 'Alex Morgan',
      age: p.age || 45,
      background: p.bg || 0,
      party: cleanLabel(p.party,70) || 'Civic',
      trait: p.trait || 0,
      health: 95,
      stress: 11,
      liquid: p.trait === 3 ? 1000 : 6,
      hidden: 0,
      assets: [],
      business: 0,
      exposure: 0,
      family: person(702),
      successor: '',
      friends: [],
      enemies: [],
    },
    stock: goods.map(() => 65 + dice(28)),
    stored: goods.map(() => false),
    blocks: [],
    climate: 23,
    refugees: 0,
    parliament: 52,
    court: 66,
    bill: -1,
    laws: [],
    factions: factionDefs.map((_, i) => ({
      app: 50 + dice(21),
      influence: [18, 13, 12, 10, 14, 10, 12, 11][i],
    })),
    research: projects.map(() => ({ lvl: 0, cost: 0, progress: 0 })),
    sat: [],
    spyBudget: 4,
    shield: [0, 0, 0, 0],
    fog: {},
    alert: '',
    crisis: '',
    deadline: 0,
    urgent: '',
    dyn: null,
    delay: [],
    personalLog: [],
    photos: [],
    aiLog: [],
    broadcast: [],
    editorials: [],
    suggested: [],
    why: [],
    memory: [],
    favors: [],
    aiTurn: null,
    storyEnd: '',
    headlines: [],
    briefNotes: '',
    damage: {},
    plots: [],
    note: '',
    speech: false,
  });
  for (let r of S.regions) Object.assign(r, { sites: [], occupied: '', damage: 0 });
  change(
    [
      { approval: 6 },
      { power: 9, loyalty: -5 },
      { loyalty: 12, morale: 9 },
      { corrupt: 6 },
      { rep: 6, power: -4 },
    ][S.player.trait],
  );
  change([{ stability: 4 }, { cash: 40 }, { supply: 8 }, { approval: 4 }][S.player.background]);
  if (S.scenario === 5) {
    let k = S.agents.find((k) => !ally(k, S.home) && S.world[k].nukes);
    S.world[k].pressure = 3;
    S.world[k].rel = -87;
    S.events = [28];
    S.alert = k;
  }
  if (S.scenario === 6) {
    change({ inflation: 12, cash: -S.s.cash + 35, stability: -17 });
    S.events = [31];
    marketMove(2, -43);
  }
  if (S.scenario === 7) {
    change({ loyalty: -34, stability: -41, order: -40 });
    S.stock[2] = 10;
    S.regions[0].unrest = 76;
    S.events = [46];
  }
  if (S.scenario === 8) {
    S.research[3].lvl = 2;
    S.events = [60];
  }
  if (S.level === 3) change({ cash: 190, stability: 8, loyalty: 8 });
  if (S.gov === 2) S.decrees = [0];
  if (S.gov === 3) S.policy.media = 12;
}
function validateSave(a) {
  const ok = (v) => {
    if (!v) throw Error('Invalid campaign');
  };
  ok(
    Number.isSafeInteger(a.term) && a.term > 0 && a.term <= a.m + 144 &&
      a.m <= a.term &&
      Number.isInteger(a.rng) &&
      Number.isInteger(a.gov) &&
      govs[a.gov],
  );
  ok(
    a.agents.length === 10 &&
      a.agents.every((k) => ids.includes(k)) &&
      a.stock.length === 7 &&
      a.research.length === 7 &&
      a.player.assets.every((i) => Number.isInteger(i) && luxury[i]),
  );
  ok(
    a.regions.every((r) => typeof r.n === 'string' && Array.isArray(r.sites) && Number.isFinite(r.unrest)) &&
      a.ministers.length === 5 &&
      a.factions.length === 8,
  );
  for (let k of ['trade', 'sanctions', 'embargo', 'pending', 'flashes', 'favors'])
    ok(a[k].every((x) => ids.includes(x)));
  for (let k of ['log', 'photos', 'memory', 'delay', 'aiLog', 'broadcast', 'suggested', 'why', 'decisions'])
    ok(Array.isArray(a[k]));
  function scan(x) {
    if (typeof x === 'string') ok(!/<[^>]*>|javascript:/i.test(x));
    else if (x && typeof x === 'object') Object.values(x).forEach(scan);
  }
  if(a.executive){
    const e=a.executive;
    ok(e.version===1 && Number.isSafeInteger(e.serial) && Array.isArray(e.ledger) && e.ledger.length<=100 && Array.isArray(e.offers) && e.offers.length<=100 && Array.isArray(e.initiatives) && e.initiatives.length<=80 && e.territory && e.foreign && e.bilateral && e.occupations && e.likes && Array.isArray(e.posts));
    for(const [key,x] of Object.entries(e.territory)){const [k,i]=key.split(':');ok(ids.includes(k)&&atlas[k].a[+i]&&ids.includes(x.owner)&&Number.isFinite(x.gdp)&&x.gdp>=0&&Number.isFinite(x.pop)&&x.pop>=0);}
    for(const o of e.offers){ok(o.operation?.kind==='territory'&&ids.includes(o.operation.origin)&&atlas[o.operation.origin].a[o.operation.index]&&ids.includes(o.operation.to)&&Number.isFinite(o.operation.amount)&&o.operation.amount>=0);}
    for(const o of e.initiatives)ok(typeof o.name==='string'&&executiveCategories.includes(o.category)&&Number.isFinite(o.budget)&&Number.isInteger(o.remaining));
  }
  for(const [key,owner] of Object.entries(a.threads?.territoryOwners||{})){const [k,i]=key.split(':');ok(ids.includes(k)&&atlas[k].a[+i]&&ids.includes(owner));}
  validateGovernance(a);
  validateCareer(a);validateMandate(a);validateAlmanac(a);
  if(a.calendarStart!=null)ok(Number.isInteger(a.calendarStart)&&a.calendarStart>=2029&&a.calendarStart<=2201);
  scan(a);
}
function checkpoint(turn = false) {
  S.rng = rngState;
  let a = turn ? past : undo;
  if (turn) undo = [];
  a.push(JSON.stringify(S));
  if (a.length > (turn ? 12 : 3)) a.shift();
}
function restore(str) {
  let old = S;
  try {
    loadSave(str);
    closeModal();
    closePanel(false);
    render();
    if(typeof document.createElement==="function"&&!document.body.classList.contains("lobby-open")){if(careerLocked())showCareer();else hideCareer();}
    return true;
  } catch {
    S = old;
    toast('Invalid or missing campaign.');
    return false;
  }
}
function recall(i) {
  let turns = i >= 0,
    arr = turns ? past : undo,
    oldScore = score();
  if (!arr.length) return toast('No earlier snapshot in this session.');
  if (restore(turns ? arr[i] : arr.at(-1))) {
    if (turns) {
      arr.splice(i);
      undo = [];
      compared = oldScore;
    } else arr.pop();
    toast('Restored ' + date());
  }
}
function remember(t, ks, major) {
  for (let k of ks)
    if (k !== S.home && S.world[k]) {
      let a = S.world[k];
      a.memory = [t, ...a.memory].slice(0, 6);
      if (/sanctions imposed|ended with|mobilization|exposes|insult/i.test(t))
        a.grudge = clamp(a.grudge + 18);
    }
  if (major) {
    S.memory = [t, ...S.memory].slice(0, 20);
    S.player.stress = clamp(S.player.stress + 2);
  }
  if (/trade agreement signed|hostilities ended|alliance sealed|treaty signed/i.test(t))
    S.photos.unshift([S.m, ks.find((k) => k !== S.home) || S.home, t]);
}
function charFields() {
  return (
    '<div class="fields"><label>President<input id="pres" maxlength="32" placeholder="Alex Morgan"></label><label>Party<input id="party" maxlength="22" placeholder="Civic"></label><label>Age<input id="age" type="number" min="30" max="88" value="45"></label><label>Background<select id="bg">' +
    opt(
      backgrounds.map((n, i) => [i, n]),
      0,
    ) +
    '</select></label><label>Trait<select id="trait">' +
    opt(
      traitsPC.map((n, i) => [i, n]),
      0,
    ) +
    '</select></label><label>Seed<input type="number" id="seed" placeholder="Random"></label><label>Campaign length<select id="term">' +
    opt(
      [
        [48, '4 years'],
        [96, '8 years'],
        [120, '10 years'],
        [144, '12 years'],
      ],
      48,
    ) +
    '</select></label></div>'
  );
}
function profile() {
  return {
    n: $('#pres').value.trim(),
    party: $('#party').value.trim(),
    age: clamp(int(+$('#age').value), 30, 88),
    bg: +$('#bg').value,
    trait: +$('#trait').value,
    seed: +$('#seed').value >>> 0,
    term: +$('#term').value,
    goal: $('#startGoal')?.value || "free",
  };
}
function slots() {
  let html = label('Campaign slots');
  for (let i = 0; i < 3; i++) {
    let a;
    try {
      a = JSON.parse(localStorage.getItem('slot' + i));
    } catch {}
    html += row(
      'Slot ' + (i + 1) + ' · ' + (a ? esc(a.name) + ' / ' + date(a.m) : 'Empty'),
      group(btn('write:' + i, 'Save'), btn('read:' + i, 'Load', '', a ? '' : 'Empty slot')),
    );
  }
  return (
    html +
    group(
      btn('undo', 'Undo order', '', undo.length ? '' : 'No action to undo'),
      btn('rewind', 'Rewind turn', '', past.length ? '' : 'No turn snapshots'),
    ) +
    label('Portable save')
  );
}
function archives() {
  popup(
    'Alternate history',
    '<p>Choose a month to replay. The current score will be retained for comparison. Up to 12 monthly snapshots are held during play.</p>' +
      past
        .map((str, i) => {
          let a = JSON.parse(str);
          return btn('back:' + i, date(a.m) + ' · ' + esc(a.decisions[0]?.[1] || 'Opening month'), 'choice');
        })
        .reverse()
        .join(''),
  );
}
function score() { return legacyValue(); }
function grade() {
  return ['F', 'D', 'C', 'B', 'A', 'S'][[35, 50, 65, 80, 90].filter((t) => score() >= t).length];
}
function download(n, data, type = 'text/plain') {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = n;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function report() {
  download(
    'The-World-Game-report.json',
    JSON.stringify(
      {
        country: S.name,
        month: date(),
        president: S.player.n,
        stats: S.s,
        chronology: S.decisions,
        history: S.history,
        foreignPolicy: S.why,
        ai: S.aiLog,
        score: score(),
        seed: S.seed,
      },
      null,
      2,
    ),
    'application/json',
  );
}
function scoreCard() {
  let code =
    (S.daily ? 'DAY' : 'SOV') + '-' + S.seed + '-' + S.m + '-' + score() + (S.cheated ? '-TEST' : '');
  let card =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 420" width="840" height="420">' +
    rect(0, 0, 840, 420, '#0b192a') +
    rect(32, 36, 6, 340, '#efc074') +
    [
      'S O V E R E I G N',
      raw(S.home),
      date(0) + ' – ' + date(),
      S.ending || 'In office',
      grade() + '   /   ' + score() + ' points',
      code,
    ]
      .map(
        (n, i) =>
          '<text x="72" y="' +
          (75 + i * 56) +
          '" font-size="' +
          (i === 1 ? 35 : 24) +
          '" font-family="sans-serif" fill="' +
          (i % 2 ? 'white' : '#efc074') +
          '">' +
          esc(n) +
          '</text>',
      )
      .join('') +
    '</svg>';
  download('The-World-Game-card.svg', card, 'image/svg+xml');
}
function trends() {
  return (
    ['approval', 'gdp', 'strength', 'relations', 'wealth']
      .map((k) => {
        let a = S.history[k].slice(12).concat(S.s[k]),
          m = Math.min(...a),
          d = Math.max(1, Math.max(...a) - m);
        return (
          label(statNames[k] + ' · ' + statVal(k)) +
          artboard(
            rect(0, 0, 560, 98, '#111f32') +
              path(
                a
                  .map(
                    (n, i) => (i ? 'L' : 'M') + (i * 558) / (a.length - 1) + ' ' + (90 - ((n - m) / d) * 80),
                  )
                  .join(' '),
                'none',
                '#5ee4b8',
                3,
              ),
            560,
            98,
          )
        );
      })
      .join('') +
    group(btn('report', 'Export report'), btn('card', 'Share score card'), btn('library', 'My legacy'))
  );
}
function clockSet(n) {
  clearInterval(clock);
  clockSpeed = n;
  if (n)
    clock = setInterval(() => {
      if (
        !busy &&
        !modal.open &&
        !S.ending &&
        !view &&
        !document.hidden &&
        document.activeElement !== $('#order')
      )
        advance();
    }, n * 1000);
}
function config() {
  return (
    label('Real-time mode') +
    group(
      ...[0, 45, 20, 8].map((n) =>
        btn('clock:' + n, n ? n + 's / month' : 'Pause', clockSpeed === n ? 'active' : ''),
      ),
    ) +
    '<p>Time stops for decisions and while a panel is open.</p>' +
    label('Display and audio') +
    group(
      ...['calm', 'contrast', 'large', 'speech'].map((k, i) =>
        btn(
          'setting:' + k,
          ['Reduced motion', 'Colorblind palette', 'Large text', 'Spoken news'][i],
          settingsState[k] ? 'active' : '',
        ),
      ),
    ) +
    '<label>Volume<input type="range" id="volume" min="0" max="100" value="' +
    int(settingsState.volume * 100) +
    '"></label><p>/ Command · O Office · T Television · Space End turn · Esc Close · P Pause · ? Help</p>'
  );
}
function applySettings() {
  for (let k of ['large', 'contrast', 'calm']) document.documentElement.classList.toggle(k, settingsState[k]);
  try {
    localStorage.setItem('sov.settings', JSON.stringify(settingsState));
  } catch {}
}
function debugPanel() {
  popup(
    'Simulation diagnostics',
    '<p>Modifications mark this run as a test.</p><label>Turn<input id="jump" type="number" value="' +
      S.m +
      '"></label><label>Stat<select id="dstat">' +
      opt(
        historyKeys.map((k) => [k, statNames[k]]),
        'approval',
      ) +
      '</select></label><input type="number" id="val" value="60"><select id="dev">' +
      opt(
        events.map((e, i) => [i, e[1]]),
        0,
      ) +
      '</select>' +
      group(
        ...[
          'Jump',
          'Set stat',
          'Trigger event',
          'Spawn war',
          'Missile alert',
          'Coup',
          'Pandemic',
          'Hostage crisis',
          'Financial collapse',
          'End term',
        ].map((x, i) => btn('debug:' + i, x)),
      ),
  );
}
