'use strict';
// Ten strategic rivals are active each month. Orders are constrained by readiness,
// threat level, force ratios and commitments regardless of who proposed them.
function quality() {
  return clamp(
    22 + S.spyBudget * 3 + S.research[2].lvl * 6 + S.ministers[3].skill * 0.26 + (S.sat.includes(0) ? 20 : 0),
    10,
    97,
  );
}
function estimate(k) {
  let a = S.world[k];
  if (k === S.home || S.intel[k] > S.m) return a;
  let c = S.fog[k];
  if (!c || S.m - c.m >= 3) {
    let e = 1 + (seed(atlas[k].i + S.m * 13) - 0.5) * (1.6 - quality() * 0.015);
    c = S.fog[k] = {
      m: S.m,
      force: a.force.map((n) => int(Math.max(1, n * e))),
      nukes: quality() < 50 && e < 0.82 ? 0 : a.nukes,
    };
  }
  return { ...a, ...c };
}
function risk(k) {
  let a = S.world[k],
    s = S.s,
    h = S.home,
    ratio = sum(a.force) / (1 + s.strength),
    protection = allies(h).length,
    near = atlas[k].land === atlas[h].land;
  return clamp(
    a.aggression * 0.34 -
      rel(k) * 0.42 +
      a.grudge * 0.45 +
      Math.min(20, ratio * 10) +
      (near ? 5 : 0) +
      (a.stab < 38 ? 9 : 0) +
      (s.stability < 40 ? 15 : 0) +
      (s.loyalty < 40 ? 9 : 0) +
      (s.supply < 35 ? 12 : 0) +
      (s.jobs > 10 ? 6 : 0) +
      (S.sanctions.includes(k) ? 10 : 0) -
      (S.world[h].nukes ? 13 : 0) -
      Math.min(protection, 12) -
      s.rep * 0.15 +
      [0, 23, 0, -27][S.level],
    0,
    100,
  );
}
function damageRegion(k, i, n) {
  let r = atlas[k].a[i],
    a = S.world[k],
    loss = round(Math.min(a.pop * 0.002, n * 0.003));
  a.pop = Math.max(0.001, round(a.pop - loss));
  S.refugees += int(n * 1200);
  S.damage[k + '.' + i] = clamp((S.damage[k + '.' + i] || 0) + n);
  if (k === S.home) {
    let q = S.regions[i];
    q.damage = clamp(q.damage + n);
    q.infra = clamp(q.infra - n);
    q.unrest = clamp(q.unrest + int(n / 2));
    q.problem = 'Conflict damage';
    if (n > 14) q.sites.pop();
    change({ gdp: (-S.s.gdp * n) / 2500, stability: -2 });
  } else a.gdp = round(Math.max(0.1, a.gdp * (1 - n / 2500)));
  notice(r[1] + ' · damage reported in ' + r[0] + ' · ' + int(n * 1200).toLocaleString() + ' displaced', [k]);
}
const pressures = [
  'Monitoring',
  'Ambassador expelled',
  'Assets frozen',
  'Covert disruption',
  'Forces mobilizing',
  'Invasion',
];
function escalate(k, surprise = false) {
  let a = S.world[k],
    h = S.home;
  if (ally(h, k) || war(k)) return;
  a.pressure = surprise ? 5 : Math.min(5, a.pressure + 1);
  let lv = a.pressure;
  relations(k, -4);
  S.alert = k;
  S.flashes.push(k);
  let t = pressures[lv];
  if (lv === 1) adjust('rep', -2);
  if (lv === 2) {
    if (!S.embargo.includes(k)) S.embargo.push(k);
    change({ inflation: 0.3, cash: -3 });
  }
  if (lv === 3) {
    let sector = dice(4);
    t = ['Grid sabotage', 'Bank disruption', 'Disinformation campaign', 'Military network incident'][sector];
    if (dice(100) < S.shield[sector] + quality() * 0.4) t += ' intercepted';
    else {
      if (!sector) S.stock[6] = clamp(S.stock[6] - 15);
      if (sector === 1) marketMove(2, -16);
      if (sector === 2) {
        change({ trust: -6, rival: 4 });
        pick(S.regions).unrest = clamp(S.regions[0].unrest + 9);
      }
      if (sector === 3) adjust('supply', -12);
    }
  }
  if (lv === 4) {
    t = pick([
      'Satellite watch · troops mass at the border',
      'Airspace violation',
      'Fleet approaching territorial waters',
      'Missile tests intensify',
    ]);
    change({ stability: -2 });
  }
  if (lv === 5) {
    startWar(k, h);
    damageRegion(h, dice(S.regions.length), 15);
    let partner = allies(k).find((x) => !ally(h, x) && !war(x) && rel(x) < -30);
    if (partner && dice(3) === 0) startWar(partner, h);
  }
  S.urgent = raw(k) + ' · ' + (surprise ? 'Surprise attack' : t);
  notice(S.urgent, [k, h], true);
}
function agentMonth() {
  let h = S.home,
    major = false;
  S.why = [];
  S.alert = '';
  S.urgent = '';
  for (let k of S.agents) {
    let a = S.world[k],
      r = risk(k),
      order = S.aiTurn?.moves.find((x) => x.k === k),
      intent = order?.action || '',
      why =
        order?.why ||
        a.goal +
          ' · ' +
          (r > 45
            ? 'sees a strategic opening'
            : rel(k) > 15
              ? 'protecting friendly ties'
              : 'avoiding escalation'),
      decision = 'Hold position';
    if (war(k)) {
      let w = conflict(k, h);
      decision =
        w.last === 'Invade'
          ? 'Fortify the front'
          : w.last === 'Blockade'
            ? 'Escort supply ships'
            : pick(['Blockade', 'Air strikes', 'Ground offensive', 'Missile attack']);
      w.counter = decision;
      if (!major && dice(100) < (S.level === 1 ? 63 : 28)) {
        S.alert = k;
        major = true;
        let idx = dice(S.regions.length);
        damageRegion(h, idx, dice(13) + 5);
        if (decision === 'Blockade') S.stock[0] = clamp(S.stock[0] - 12);
        let loss = w.score * (w.p[0] === h ? 1 : -1);
        if (loss < -30) {
          S.regions[idx].occupied = k;
          notice(raw(k) + ' occupies ' + S.regions[idx].n, [k, h], true);
        }
        S.urgent = raw(k) + ' · ' + decision;
        notice(S.urgent, [k, h], true);
        if (a.nukes && w.age >= 3 && dice(100) < (loss > 50 ? 25 : 4)) S.crisis = 'Missile alert';
      }
    } else if (
      !major &&
      !ally(k, h) &&
      rel(k) < -12 &&
      (r > 30 || a.pressure >= 2) &&
      dice(100) <
        clamp(
          (r - 25) * 0.34 +
            a.pressure * 4 +
            (['attack', 'pressure', 'sanction', 'covert'].includes(intent) ? 22 : 0),
          2,
          87,
        )
    ) {
      escalate(k, r > 70 && dice(100) < (100 - quality()) * 0.06);
      major = true;
      decision = pressures[a.pressure];
    } else if (intent === 'trade' || (rel(k) >= 40 && dice(55) === 0)) {
      if (rel(k) > 20 && !S.trade.includes(k) && !S.sanctions.includes(k)) {
        S.trade.push(k);
        decision = 'Trade access granted';
        notice(raw(k) + ' opens a trade corridor', [h, k]);
      }
    } else if (intent === 'ally' && rel(k) > 49 && !ally(k, h)) {
      S.pacts.push([k, h]);
      decision = 'Ratified mutual protection';
      notice(raw(k) + ' signs mutual protection', [h, k], true);
    } else if (intent === 'mobilize' || dice(9) === 0) {
      a.force[0] += 3;
      decision = 'Expand reserves';
    } else if (intent === 'research' || dice(13) === 0) {
      a.tech = clamp(a.tech + 1, 1, 10);
      decision = 'Defense research';
    } else if (intent === 'peace' || (rel(k) > 10 && a.pressure)) {
      a.pressure = Math.max(0, a.pressure - 1);
      relations(k, 2);
      decision = 'De-escalate';
    } else if (intent === 'war' && S.wars.length < 6) {
      let b = S.agents.find((b) => k !== b && !ally(k, b) && !enemies(k, b) && bloc(b) !== bloc(k));
      if (b) {
        startWar(k, b);
        decision = 'Mobilize against ' + raw(b);
      }
    }
    a.grudge = Math.max(0, a.grudge - 1);
    S.why.push(raw(k) + ' · ' + decision + ' — ' + why);
  }
  if (S.wars.filter((w) => w.p.includes(h)).length >= 3)
    notice('World war · multiple coalitions mobilize', [h], true);
  if (!S.crisis && !S.ending && (S.m % 11 === 0 || S.s.loyalty < 22 || S.s.inflation > 20))
    S.crisis =
      S.s.loyalty < 22
        ? 'Coup in progress'
        : S.s.inflation > 20
          ? 'Financial collapse'
          : pick(['Pandemic', 'Hostage crisis', 'Financial collapse']);
  if (S.crisis) S.deadline = 0;
  if (!S.alert) {
    let k = S.agents.find((x) => S.world[x].pressure >= 3 && !war(x));
    if (k) {
      S.alert = k;
      S.urgent = raw(k) + ' · ' + pressures[S.world[k].pressure];
    }
  }
  directed();
  S.story.push([S.m, S.why]);
  S.aiTurn = null;
}
function attackRoom() {
  let k = S.alert;
  if (!k) return panel('military', 'Wars');
  let a = S.world[k],
    w = war(k);
  popup(
    'Breaking news · Security council',
    photo(1, 'wide') +
      '<h2 class="red">' +
      esc(S.urgent) +
      '</h2><p>' +
      esc(a.leader) +
      ' · ' +
      a.trait +
      ' · ' +
      status(k) +
      ' · Escalation ' +
      a.pressure +
      '/5</p>' +
      group(
        btn('tv:3', 'Watch live', 'danger'),
        btn('country:' + k, 'Open dossier'),
        btn('meet:' + k, 'Negotiate'),
        btn('respond:0', 'Call allies'),
        btn('respond:1', 'Request UN intervention'),
        btn('respond:2', 'Mobilize $8B'),
        w ? btn('respond:3', 'Defend') : btn('dip:' + k + ':7', 'Declare war'),
        w ? btn('respond:4', 'Counterattack') : '',
        w ? btn('yield', 'Surrender', 'danger') : '',
      ),
    'full',
  );
}
function respond(i) {
  let k = S.alert,
    w = conflict(S.home, k);
  closeModal();
  if (!k) return;
  if (i >= 3) return battle(k, i === 3 ? 1 : 0);
  if (!spend(i === 2 ? 8 : 0, 'response' + i)) return;
  let text = '';
  if (i === 0) {
    let list = allies(S.home)
      .filter((a) => rel(a) > 40 && !ally(a, k) && dice(100) < rel(a) * 0.75)
      .slice(0, 3);
    if (w) for (let a of list) if (!enemies(k, a)) startWar(a, k);
    change({ morale: list.length * 3 });
    if (list.length && !w) S.world[k].pressure = Math.max(0, S.world[k].pressure - 1);
    text = list.length ? 'Treaty honored by ' + list.map(raw).join(', ') : 'Allies decline the call';
  } else if (i === 1) {
    let ok = dice(100) < S.s.rep;
    if (ok) {
      if (w) peace(w);
      S.world[k].pressure = 0;
      relations(k, 24);
    }
    text = ok ? 'UN monitors broker de-escalation' : 'Security Council vetoes intervention';
  } else {
    change({ supply: 12, morale: 6, loyalty: 3 });
    text = 'Reserves mobilized';
  }
  finish(text, [S.home, k], true);
}
let crisisTimer;
function crisisRoom() {
  if (!S.crisis) return;
  let missile = S.crisis === 'Missile alert',
    list = missile
      ? ['Intercept', 'Evacuate', 'Authorize retaliation']
      : ['Negotiate', 'Emergency spending · $14B', 'Force a resolution'];
  if (!S.deadline) S.deadline = Date.now() + 45000;
  popup(
    'Situation room · ' + esc(S.crisis),
    '<div class="crisis">' +
      crisisBoard() +
      '<h1 class="red" id="timer">00:45</h1></div><p>Defense · ' +
      (missile ? 'Attempt interception now.' : 'Act immediately. Delay weakens our position.') +
      '</p><p>Chief of staff · ' +
      (missile ? 'Evacuate first. Defense systems can fail.' : 'An agreement will preserve trust.') +
      '</p>' +
      group(
        ...list.map((n, i) =>
          btn(
            'resolve:' + i,
            n,
            i === 2 ? 'danger' : '',
            missile && i === 0 && !S.units.some((u) => u.id === 22)
              ? 'No missile defense'
              : missile && i === 2 && !S.world[S.home].nukes
                ? 'No weapons'
                : !missile && i === 1 && !unlocked() && S.s.cash < 14
                  ? 'Insufficient funds'
                  : '',
          ),
        ),
      ) +
      '<small>Closing this scene pauses the clock. On timeout the emergency council acts.</small>',
    'full',
  );
  atmosphere('alarm');
  clearInterval(crisisTimer);
  let time = S.deadline;
  crisisTimer = setInterval(() => {
    if (!modal.open || !$('#timer') || !S.crisis) {
      clearInterval(crisisTimer);
      if (S.crisis) S.deadline = 0;
      return;
    }
    let left = Math.max(0, Math.ceil((time - Date.now()) / 1000));
    $('#timer').textContent = '00:' + String(left).padStart(2, '0');
    if (!left) resolveCrisis(-1);
  }, 250);
}
function resolveCrisis(i) {
  clearInterval(crisisTimer);
  let t = S.crisis;
  S.crisis = '';
  S.deadline = 0;
  closeModal();
  if (t === 'Missile alert') {
    if (i === 2) {
      S.crisis = t;
      return act('launch:' + S.alert);
    }
    if (i === 0 && S.units.some((u) => u.id === 22) && dice(100) < 65 + (S.sat.includes(2) ? 25 : 0)) {
      award('Shield of the republic');
      return finish('Strategic warning · missile intercepted', [S.home], true);
    }
    if (i !== 1) S.ending = 'Nuclear annihilation';
    else {
      damageRegion(S.home, 0, 55);
      change({ approval: -12, stability: -18 });
      S.fallout = 10;
    }
  } else {
    change(
      i === 0
        ? { power: -6, trust: 5, loyalty: 4 }
        : i === 1
          ? { cash: unlocked() ? 0 : -14, stability: 6, loyalty: 8 }
          : i === 2
            ? { order: 7, power: 5, approval: -7 }
            : { approval: -7, stability: -5, loyalty: -8 },
    );
    if (t === 'Financial collapse' && i >= 0) adjust('inflation', -6);
    if (t === 'Coup in progress' && i < 0) S.ending = 'Military coup';
  }
  finish(t + ' · ' + (i < 0 ? 'Emergency council took control' : 'Response recorded'), [S.home], true);
}

function dossier(k) {
  let a = S.world[k];
  return (
    '<div class="dossier">' +
    portrait(k) +
    '<div><b>' +
    esc(a.leader) +
    '</b><small>' +
    a.ideology +
    ' · ' +
    a.trait +
    '</small><p>' +
    a.goal +
    '<br>Fears ' +
    a.fear.toLowerCase() +
    '</p></div></div>' +
    (k === S.home
      ? ''
      : '<small>Military estimate · ' +
        int(quality()) +
        '% intel quality · ' +
        (S.fog[k] ? date(S.fog[k].m) : 'current') +
        '<br>Grudge ' +
        a.grudge +
        ' · Threat ' +
        int(risk(k)) +
        '%</small>')
  );
}
