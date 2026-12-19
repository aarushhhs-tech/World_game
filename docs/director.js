'use strict';
// The turn director receives one compact batch for all ten major powers.
// Commands, dialogue, and world calls share the same gateway and audit trail.
let points = null,
  cache = new Map();
function cleanBatch(batch) {
  let only = (o, keys) => requireShape(obj(o) && Object.keys(o).every((k) => keys.includes(k))),
    str = (s, n = 210) => {
      requireShape(typeof s === 'string' && s.length > 0 && !/[<>]/.test(s));
      return s.slice(0, n);
    },
    list = (a, len, n) => {
      requireShape(Array.isArray(a) && a.length === len);
      return a.map((s) => str(s, n));
    };
  only(batch, [
    'moves',
    'event',
    'scripts',
    'opinion',
    'advice',
    'question',
    'history',
    'internal',
    'warReport',
  ]);
  requireShape(
    Array.isArray(batch.moves) &&
      batch.moves.length === 10 &&
      new Set(batch.moves.map((m) => m.k)).size === 10,
  );
  let moves = batch.moves.map((m) => {
    only(m, ['k', 'action', 'why']);
    requireShape(
      S.agents.includes(m.k) &&
        [
          'hold',
          'attack',
          'sanction',
          'pressure',
          'covert',
          'trade',
          'peace',
          'war',
          'research',
          'ally',
          'mobilize',
        ].includes(m.action),
    );
    return { k: m.k, action: m.action, why: str(m.why, 120) };
  });
  let e = batch.event;
  only(e, ['title', 'summary', 'choices', 'follow', 'delay']);
  requireShape(Number.isFinite(e.delay));
  let x = batch.internal;
  only(x, ['actor', 'plan']);
  requireShape(
    ['leak', 'resign', 'defect', 'protest', 'plot', 'hold'].includes(x.plan) && Number.isInteger(x.actor),
  );
  return {
    moves,
    event: {
      title: str(e.title, 90),
      summary: str(e.summary),
      choices: list(e.choices, 2, 90),
      follow: str(e.follow, 150),
      delay: clamp(int(e.delay), 2, 6),
    },
    scripts: list(batch.scripts, 6, 380),
    opinion: list(batch.opinion, 6, 180),
    advice: list(batch.advice, 5, 150),
    question: str(batch.question),
    history: str(batch.history, 1300),
    internal: { actor: clamp(x.actor, 0, 7), plan: x.plan },
    warReport: str(batch.warReport, 380),
  };
}
function agentPacket() {
  return S.agents.map((k) => {
    let a = S.world[k];
    return [
      k,
      a.leader,
      a.trait,
      a.ideology,
      a.goal,
      a.fear,
      rel(k),
      a.grudge,
      a.pressure,
      int(risk(k)),
      a.memory[0] || '',
      ally(S.home, k),
      war(k),
    ];
  });
}
async function askAI(text, k, i, context = '') {
  let batch = context === 'world',
    key = [S.seed, S.m, context, text, S.decisions.length, S.ap, S.log[0]?.t].join('#'),
    r = cache.get(key);
  if (!r) {
    try {
      r = await requestBrief(text, k, i, context);
    } catch {
      r = batch ? null : offline(text, k, i, context);
      if (r) r.failed = true;
    }
    if (r && !r.failed && endpoint) {
      cache.set(key, r);
      if (cache.size > 35) cache.delete(cache.keys().next().value);
    }
  }
  S.aiLog.unshift({
    m: S.m,
    context: context || 'Order',
    input: text,
    mode: endpoint && r && !r.failed ? 'Claude' : 'Local',
    result: r || { narration: 'Local strategy director' },
  });
  if (S.aiLog.length > 80) {
    let old = S.aiLog.pop();
    S.summary = (S.summary + ' / ' + old.input).slice(-600);
  }
  save();
  return r;
}
function npcName(w) {
  if (ids.includes(w)) return S.world[w].leader;
  if (w.startsWith('cab')) return S.ministers[+w.slice(3)].n;
  if (w.startsWith('gov')) return S.regions[+w.slice(3)].gov;
  if (w.startsWith('rebel')) return 'Regional opposition · ' + S.regions[+w.slice(5)].n;
  if (w.startsWith('cit')) return factionDefs[+w.slice(3)][0] + ' delegate';
  return (
    {
      press: 'Press pool',
      speech: 'Summit address',
      address: 'National address',
      general: 'General Mira Vale',
      rival: S.opponent,
      analysis: 'National analyst',
    }[w] || 'Citizen forum'
  );
}
function npcLine(w) {
  let n = S.threads[w]?.length ? 'On our earlier exchange, ' : '';
  if (ids.includes(w)) {
    let a = S.world[w];
    return a.grudge > 12
      ? 'Trust has a price after your recent actions.'
      : a.trait +
          ' · ' +
          status(w) +
          '. Our priority is ' +
          a.goal.toLowerCase() +
          '. What terms do you offer?';
  }
  if (w.startsWith('cab')) return advice(+w.slice(3));
  if (w.startsWith('gov'))
    return n + 'we need funding for ' + (S.regions[+w.slice(3)].problem || 'local infrastructure') + '.';
  if (w.startsWith('cit')) return n + factionDefs[+w.slice(3)][1] + '. That is our priority.';
  if (w.startsWith('rebel')) return 'Guarantee local autonomy before we stand down.';
  return (
    {
      press: pressQuestion(),
      speech: 'Present a resolution to the assembly.',
      address: 'The nation is listening.',
      general: 'Supply stands at ' + S.s.supply + '%. ' + advice(0),
      rival: 'Voters deserve an answer on corruption. Will you release your records?',
      analysis: analysisText(),
    }[w] || 'How will you represent us?'
  );
}
function analysisText() {
  let s = S.s;
  return (
    'Treasury flow ' +
    signed(ledger().net) +
    'B. ' +
    S.regions.filter((r) => r.problem).length +
    ' regions need attention. Highest external risk · ' +
    raw([...S.agents].sort((a, b) => risk(b) - risk(a))[0]) +
    '. ' +
    (s.loyalty < 45
      ? 'Restore military loyalty.'
      : s.trust < 45
        ? 'Restore trust with transparent reporting.'
        : 'Monitor shortages and maintain reserves.')
  );
}
async function advance() {
  if(S.almanac?.alert!=null){clockSet(0);return calendarDesk();}
  if (busy || S.ending) return;
  if (S.crisis || S.dyn || S.events.length || S.summit >= 0) return month();
  busy = true;
  document.body.classList.add('busy');
  $('#send').textContent = 'Intel incoming…';
  try {
    let r = await askAI('Plan the next world month. Use completed events for the press.', '', -1, 'world');
    S.aiTurn = r;
    S.broadcast = r?.scripts || [];
    S.editorials = r?.opinion || [];
    S.briefNotes = r?.question || '';
    S.suggested = r?.advice || [];
    S.storyEnd = r?.history || '';
    if (!r && endpoint) toast('Intel unavailable · local simulation active.');
  } finally {
    busy = false;
    document.body.classList.remove('busy');
    $('#send').textContent = 'Execute';
  }
  month();
}
function directed() {
  let batch = S.aiTurn,
    x = batch?.internal;
  if (x) {
    let a = S.ministers[x.actor];
    if (a && a.loy < 48) {
      if (x.plan === 'resign') {
        notice(a.n + ' resigns under pressure', [S.home]);
        replaceMinister(x.actor);
      }
      if (x.plan === 'leak') {
        change({ trust: -3, approval: -3 });
        notice(a.n + ' leaks an internal memo', [S.home]);
      }
      if (x.plan === 'plot') adjust('loyalty', -4);
    } else if (x.actor === 5 && x.plan === 'defect') {
      let r = pick(S.regions);
      r.loy = 10;
      r.problem = 'Governor defiance';
      r.unrest = clamp(r.unrest + 15);
    } else if (x.actor === 6 && x.plan === 'plot' && S.s.loyalty < 42) S.crisis = 'Coup in progress';
    else if (x.actor === 7 && x.plan === 'protest') change({ rival: 3, order: -2 });
  }
  if (batch?.warReport && S.wars.length) notice(batch.warReport, S.wars[0].p);
  let due = S.delay.find((x) => x.m <= S.m);
  if (due) S.delay.splice(S.delay.indexOf(due), 1);
  if (due || (batch && !S.crisis && !S.dyn)) {
    S.dyn = due || batch.event;
  }
}
function dynamicEvent() {
  let d = S.dyn;
  if (!d) return showEvent();
  popup(
    'Special briefing',
    (d.global ? btn('exploit', 'Exploit the crisis · $12B / −8 standing') : '') +
      '<h2>' +
      esc(d.title) +
      '</h2><p>' +
      esc(d.summary) +
      '</p>' +
      d.choices
        .map((v, i) =>
          btn(
            'dyn:' + i,
            esc(v) + '<small>' + (i ? 'Authority +3 · Trust −3' : 'Treasury −$7B · Trust +3') + '</small>',
            'choice',
            !i && !unlocked() && S.s.cash < 7 ? 'Insufficient funds' : '',
          ),
        )
        .join(''),
  );
}
function resolveDynamic(i) {
  let d = S.dyn;
  if (!d) return;
  change(i ? { power: 3, trust: -3 } : { cash: unlocked() ? 0 : -7, trust: 3 });
  if (d.follow)
    S.delay.push({
      m: S.m + d.delay,
      title: d.title + ' · aftermath',
      summary: d.follow + ' Previous choice · ' + d.choices[i],
      choices: ['Fund recovery', 'Delegate to governors'],
    });
  S.dyn = null;
  closeModal();
  finish(d.title + ' · ' + d.choices[i], [S.home], true);
}
function aiHistory() {
  popup(
    'Intelligence archive',
    S.aiLog
      .map(
        (r) =>
          '<details><summary>' +
          esc(date(r.m) + ' · ' + r.mode + ' · ' + r.input) +
          '</summary><pre>' +
          esc(JSON.stringify(r.result, null, 2)) +
          '</pre></details>',
      )
      .join('') || 'Issue a command to begin your archive.',
  );
}
function logConvo(w) {
  if (w.startsWith('gov')) {
    let r = S.regions[+w.slice(3)];
    r.loy = clamp(r.loy + 5);
    r.unrest = clamp(r.unrest - 3);
  }
  if (w.startsWith('cit')) {
    let f = S.factions[+w.slice(3)];
    f.app = clamp(f.app + 4);
  }
  if (w === 'general') adjust('loyalty', 2);
  if (w === 'rival') adjust('rival', -1);
}
