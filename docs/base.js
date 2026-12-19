'use strict';
// Only app-defined action tokens are interpolated into data-a. Escape player/model text.
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
const clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x)),
  round = (x) => Math.round(x * 10) / 10,
  pick = (a) => a[Math.floor(rand() * a.length)],
  dice = (n) => Math.floor(rand() * n),
  sum = (a) => a.reduce((t, x) => t + x, 0),
  signed = (x) => (x > 0 ? '+' : '') + round(x),
  money = (x) => (Math.abs(x) >= 1000 ? '$' + (x / 1000).toFixed(2) + 'T' : '$' + round(x) + 'B'),
  fmt = (n) => (n >= 1 ? round(n) + 'M' : Math.ceil(n * 1000) + 'K'),
  ids = Object.keys(atlas).sort((a, b) => atlas[a].n.localeCompare(atlas[b].n));
const paths = {
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20M12 2Q3 12 12 22Q21 12 12 2',
  bank: 'M2 9l10-6 10 6zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  shield: 'M12 2Q17 5 21 5V11Q21 18 12 22Q3 18 3 11V5Q7 5 12 2ZM8 12l4 3 4-3M8 8l4 3 4-3',
  flag: 'M5 22V3m0 1C10 0 14 8 21 4v11C14 19 10 11 5 15',
  people:
    'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4a4 4 0 0 1 0 7.5M17 14q5 1 5 7',
  case: 'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M8 7V3h8v4M2 12q10 4 20 0M12 13v3',
  eye: 'M1 12Q12-4 23 12Q12 28 1 12M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  chart: 'M3 3v18h18M8 17v-5m5 5V7m5 10V3',
  save: 'M4 3h13l4 4v14H3V3zM8 3v7h8V3M7 21v-7h10v7',
  settings:
    'M10 2h4l.6 2.5 2 .9 2.4-1.3 2.7 3.6-1.7 2 .2 2 2.3 1.5-1.3 4.1-2.7.1-1.4 1.5V21l-4.1 1-1.6-2h-2l-2.1 1.3-3.1-3.1 1-2.2-1-2-2.4-.8V9L4 8l1-1.5L4.7 4l3-1.5 1.7 1.6zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3v.2',
  sound: 'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l6-5v16l-6-5H3zM17 9l6 6m-6 0 6-6',
  down: 'M5 9l7 7 7-7',
  close: 'M5 5l14 14M5 19 19 5',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  target: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  trend: 'M2 18l7-7 4 4 9-10m-7 0h7v7',
  heart: 'M3 12q-4-10 6-9l3 3 3-3q10-1 6 9l-9 10zM2 12h6l2-4 4 8 2-4h6',
  star: 'M12 2l3 7 7 .5-5 5 1.5 7-6.5-4-6.5 4 1.5-7-5-5L9 9z',
  scale: 'M12 3v18m-6 0h12M3 6h18M5 6 1 15q4 4 8 0zm14 0-4 9q4 4 8 0z',
  calendar: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2',
  log: 'M4 3h16v18H4zM8 8h8M8 12h8m-8 4h5',
  radio: 'M8 6q-6 6 0 12m8-12q6 6 0 12M5 3q-9 9 0 18M19 3q9 9 0 18M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  light: 'M8 16c0-3-3-3-3-8a7 7 0 0 1 14 0c0 5-3 5-3 8zM9 20h6m-4 3h2',
  alert: 'M12 3 1 21h22zM12 9v5m0 3v.2',
  check: 'M4 12l5 5L20 6',
  pin: 'M19 9q0 6-7 13Q5 15 5 9a7 7 0 1 1 14 0M14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  ship: 'M2 13l10-4 10 4-3 6H5zM6 11V6h12v5M12 6V2M3 22h18',
  jet: 'M11 3q1-2 2 0l1 6 8 5v2l-8-2v4l3 3v1l-5-1-5 1v-1l3-3v-4l-8 2v-2l8-5z',
  atom: 'M19 19C10 25-4 5 5 5s23 14 14 14ZM5 19C-1 10 19-4 19 5S5 28 5 19Z',
  expand: 'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  chat: 'M3 3h18v14H9l-6 5zM7 8h10M7 12h6',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  menu: 'M3 5h18M3 12h18M3 19h18',
};
const icon = (k, n = 20) =>
  '<svg aria-hidden="true" width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const btn = (a, t, c = '', why = '') =>
    '<button type="button" data-a="' +
    a +
    '" class="' +
    c +
    '" ' +
    (why ? 'disabled title="' + esc(why) + '"' : '') +
    '>' +
    t +
    '</button>',
  ib = (a, i, t) =>
    '<button type="button" data-a="' +
    a +
    '" aria-label="' +
    esc(t) +
    '" title="' +
    esc(t) +
    '">' +
    icon(i) +
    '</button>',
  row = (a, b) => '<div class="row"><span>' + a + '</span><b>' + b + '</b></div>',
  group = (...b) => '<div class="actions">' + b.join('') + '</div>',
  label = (t) => '<h3>' + t + '</h3>',
  cards = (obj) =>
    '<div class="cards">' +
    Object.entries(obj)
      .map(([k, v]) => '<div><small>' + esc(k) + '</small><b>' + v + '</b></div>')
      .join('') +
    '</div>',
  opt = (arr, v) =>
    arr
      .map(
        ([id, t]) => '<option value="' + id + '" ' + (id == v ? 'selected' : '') + '>' + esc(t) + '</option>',
      )
      .join(''),
  flag = (k) =>
    '<i class="flag" style="background-position:' +
    ((atlas[k].i % 16) / 15) * 100 +
    '% ' +
    (Math.floor(atlas[k].i / 16) / 15) * 100 +
    '%"></i>',
  photo = (i, c = '') => '<div class="photo ' + c + '">' + art(i) + '</div>';
let rngState = 12345;
function rand() {
  rngState = (Math.imul(1664525, rngState) + 1013904223) >>> 0;
  return rngState / 4294967296;
}
let S,
  view = '',
  selected = '',
  region = -1,
  tab = '',
  sound = false,
  modalName = '',
  busy = false;
const raw = (k) => (k === S.home ? S.name : atlas[k].n),
  name = (k) => esc(raw(k)),
  chip = (k) => btn('country:' + k, flag(k) + name(k), 'chip'),
  countryOpts = (k) =>
    opt(
      ids.map((i) => [i, raw(i)]),
      k,
    );
const blocs = [
  ['Non-aligned', '#485967', ''],
  [
    'Atlantic Pact',
    '#417cbd',
    'USA CAN GBR FRA DEU ESP PRT ITA NOR POL SWE FIN NLD BEL DNK ISL AUS JPN KOR NZL',
  ],
  ['Meridian Union', '#34867b', 'BRA ARG MEX CHL ZAF IND IDN MYS THA COL PER'],
  ['Eastern Accord', '#a05156', 'RUS BLR CHN IRN PRK SYR KAZ MNG'],
];
const govs = ['Democracy', 'Parliamentary republic', 'Military council', 'Autocracy'],
  scenarios = [
    'Stable democracy',
    'Struggling nation',
    'Rich but corrupt',
    'Military state',
    'Post-revolution',
    'Cold War standoff',
    'Financial crisis',
    'Failing state',
    'Orbital race',
    'Global conflict',
    'Constitutional crisis',
    'Unlimited sandbox',
    'Alternate history',
  ],
  levels = ['Standard', 'Hard', 'Sandbox', 'Easy'];
const first =
    'Elena Elias Irina Sana Kai Nora Asha Safiya Leo Raj Andre Mei Kiran Claudia Tomás Viktor Jules Ren Layla Arin Sasha Ravi Alina Mika Javier Leila Zara Amir Felix Amina Nadia Omar Diego'.split(
      ' ',
    ),
  last =
    'Chen Mercer Haddad Ito Vale Reyes Kim Novak Morgan Silva Volkov Weber Moreau Patel Okafor Hayes Laurent Khan Santos Costa Marin Rossi Wu Torres Berg Novak Sharma Vega Park Liu Silva Stone Grant'.split(
      ' ',
    );
const person = (n) =>
    first[n % first.length] + ' ' + last[Math.floor(n / first.length + 7 * n) % last.length],
  traits = ['Pragmatist', 'Hawk', 'Idealist', 'Opportunist', 'Diplomat'];
function seed(n) {
  let x = Math.sin(n * 91.4) * 17723;
  return x - Math.floor(x);
}
const bloc = (k) => S.world[k].bloc,
  ally = (a, b) =>
    a !== b &&
    !enemies(a, b) &&
    ((bloc(a) && bloc(a) === bloc(b)) || S.pacts.some((p) => p.includes(a) && p.includes(b))),
  allies = (a) => ids.filter((b) => ally(a, b)),
  enemies = (a, b) => S.wars.some((w) => w.p.includes(a) && w.p.includes(b) && a !== b),
  war = (k) => enemies(S.home, k),
  rel = (k) => S.world[k].rel,
  status = (k) =>
    k === S.home
      ? 'Your nation'
      : war(k)
        ? 'At war'
        : ally(S.home, k)
          ? 'Allied'
          : rel(k) >= 30
            ? 'Friendly'
            : rel(k) <= -55
              ? 'Hostile'
              : rel(k) <= -20
                ? 'Tense'
                : 'Neutral';
function makeWorld(home) {
  const w = {};
  for (const k of ids) {
    const d = atlas[k],
      n = d.i,
      b = blocs.findIndex((x) => x[2].split(' ').includes(k)),
      power = Math.sqrt(d.g) * 3 + Math.sqrt(d.pop);
    w[k] = {
      bloc: Math.max(0, b),
      leader: person(n + 33),
      trait: traits[n % 5],
      grudge: 0,
      memory: [],
      ideology: ['Federalist', 'Nationalist', 'Progressive', 'Liberal'][n % 4],
      goal: ['Energy security', 'Open markets', 'Regional influence', 'Arms parity'][n % 4],
      fear: ['Isolation', 'Debt', 'Regime change'][n % 3],
      aggression: int(15 + seed(n) * 70),
      pressure: 0,
      gov: govs[Math.floor(seed(n) * 4)],
      gdp: round(d.g * 1.24),
      growth: round(seed(n + 2) * 7 - 1),
      pop: d.pop,
      infl: round(1 + seed(n + 5) * 11),
      stab: Math.floor(39 + seed(n + 4) * 55),
      tech: Math.ceil(seed(n + 1) * 6 + 2),
      force: [0.53, 0.19, 0.28].map((m) => 1 + Math.round(power * m)),
      nukes: 'USA RUS FRA GBR CHN IND PAK PRK ISR'.split(' ').includes(k) ? 3 : 0,
      rel: 0,
    };
  }
  for (const k of ids) {
    let a = w[k],
      b = w[home];
    a.rel =
      k === home
        ? 100
        : a.bloc && a.bloc === b.bloc
          ? 72
          : a.bloc + b.bloc === 4 && a.bloc !== b.bloc
            ? -68
            : a.bloc === 2 || a.bloc === 1
              ? 34
              : Math.floor(seed(atlas[k].i) * 52 - 24);
  }
  return w;
}
const types = [
  'Logistics',
  'Finance',
  'Energy',
  'Tourism',
  'Agriculture',
  'Manufacturing',
  'Technology',
  'Mining',
];
const problems = [
  'Water shortage',
  'Wildfires',
  'Mass layoffs',
  'Labor strike',
  'Floods',
  'Crime wave',
  'Governor defiance',
  'Health emergency',
  'Bridge collapse',
  'Corruption scandal',
  'Refugee influx',
  'Earthquake',
  'Separatist rally',
];
function makeRegions(k, approval) {
  let a = atlas[k].a,
    weights = a.map((_, i) => 0.1 + seed(i + 20)),
    total = sum(weights);
  return a.map(([n, cap], i) => ({
    n,
    cap,
    gov: person(i + 321),
    party: pick(['Civic', 'National', 'Labor']),
    loy: 40 + dice(54),
    share: weights[i] / total,
    job: 3 + dice(9),
    crime: 15 + dice(55),
    infra: 35 + dice(60),
    edu: 35 + dice(60),
    industry: types[i % 8] + ', ' + types[(i + 3) % 8],
    app: clamp(approval + dice(30) - 14),
    unrest: 5 + dice(24),
    sep: dice(24),
    problem: '',
    age: 0,
    budget: 0,
  }));
}
function province(k, i) {
  if (k === S.home) return S.regions[i];
  let [n, cap] = atlas[k].a[i],
    r = atlas[k].i * 300 + i,
    unrest = clamp(Math.round(92 - S.world[k].stab + seed(r) * 32));
  return {
    n,
    cap,
    unrest,
    problem: unrest > 54 ? problems[r % problems.length] : '',
    share: 1 / atlas[k].a.length,
  };
}
const date = (m = S.m, year = S?.calendarStart || 2030) => new Date(year, m, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' }),
  unlocked = () => ['sandbox','god'].includes(S.threads?.sandboxMode?.[0]?.[1] || (S.level===2?'sandbox':'realistic'));
