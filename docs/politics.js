'use strict';
const decrees = [
  ['Cancel elections', 22, -12, -9],
  ['Censor media', 9, -5, -7],
  ['Purge opponents', 14, -10, -8],
  ['Create secret police', 12, -6, -9],
  ['Rewrite constitution', 15, -7, -5],
  ['Emergency powers', 10, -4, -3],
];
function decree(i) {
  if (S.decrees.includes(i) || !spend(0, 'decree')) return;
  let [n, p, a, r] = decrees[i];
  S.decrees.push(i);
  change({ power: p, approval: a, rep: r, order: 5, rival: -5, loyalty: i === 2 ? -12 : 1 });
  if (i === 0) S.gov = 3;
  if (i === 1) S.policy.media = 10;
  if (i === 2) S.ministers.forEach((m) => (m.loy = clamp(m.loy + 9)));
  for (let region of S.regions) region.unrest = clamp(region.unrest + 4);
  finish(n + ' · executive decree', [S.home], true);
}
function politicsMonth() {
  let s = S.s;
  adjust('rival', s.approval < 47 ? 3 : s.approval > 66 ? -1 : 0.5);
  if (S.decrees.length >= 2) {
    let k = pick(ids.filter((k) => k !== S.home && rel(k) < 10));
    if (k && !S.embargo.includes(k) && dice(4) === 0) {
      S.embargo.push(k);
      notice(raw(k) + ' sanctions your administration', [k]);
    }
    if (dice(10) < S.decrees.length && s.power > 78)
      S.pendingEvents.push({ id: 26, note: 'Emergency laws have stirred underground resistance.' });
    if (s.approval < 26 && dice(10) < 2) S.ending = 'Assassinated';
  }
  if (s.loyalty < 35) {
    S.pendingEvents.unshift({ id: 27, note: 'Commanders question your authority.' });
    if (dice(100) < 30 - s.loyalty) S.ending = 'Military coup';
  }
  if (s.rival > 80 && s.corrupt > 65 && s.power < 55) S.ending = 'Impeached';
  for (let [i, m] of S.ministers.entries()) {
    m.loy = clamp(m.loy + dice(5) - 2 + (s.stability < 42 ? -3 : 0) - (m.amb > 70 ? 1 : 0));
    if (m.loy < 32 && dice(4) === 0) {
      if (m.amb > 68) {
        change({ loyalty: -7, rival: 4 });
        notice(m.n + ' plots against the cabinet', [S.home]);
      } else if (dice(2)) {
        change({ rep: -4, approval: -3 });
        notice(m.n + ' leaks a cabinet memo', [S.home]);
      } else {
        notice(m.n + ' resigns. A deputy takes office.', [S.home]);
        replaceMinister(i);
      }
    }
  }
  if (S.m % 6 === 0) S.poll = round(S.poll * 0.7);
}
function replaceMinister(i) {
  S.ministers[i] = {
    n: person(dice(930)),
    role: roles[i],
    skill: 35 + dice(60),
    loy: 55 + dice(33),
    amb: 15 + dice(78),
  };
}
function fire(i) {
  if (!spend(0, 'fire' + i)) return;
  let n = S.ministers[i].n;
  replaceMinister(i);
  change({ loyalty: -3, power: 3 });
  finish(n + ' dismissed · ' + S.ministers[i].n + ' sworn in', [S.home], true);
}
function advice(i) {
  if (S.suggested[i]) return esc(S.suggested[i]);
  let m = S.ministers[i];
  return m.skill < 50 || m.loy < 35
    ? [
        'Attack now. Supply can wait.',
        'A borrowing spree will solve inflation.',
        'Sanction every partner who hesitates.',
        'Ignore the opposition. Polls always recover.',
        'A curfew will win back the press.',
      ][i]
    : strats[i];
}
function cabinet() {
  return (
    group(btn('meet:analysis', 'Analyze the situation'), btn('room:cabinet', 'Cabinet room')) +
    S.ministers
      .map(
        (m, i) =>
          '<article><small>' +
          roles[i] +
          '</small><h2>' +
          esc(m.n) +
          '</h2>' +
          row('Loyalty / Skill / Ambition', m.loy + ' / ' + m.skill + ' / ' + m.amb) +
          '<p>“' +
          advice(i) +
          '”</p>' +
          group(btn('shortlist:'+i,'Nominate replacement'),btn('cab:' + i, 'Meet'), btn('fire:' + i, 'Dismiss', 'danger', reason(0, 'fire' + i))) +
          '</article>',
      )
      .join('')
  );
}
function pressQuestion() {
  return (
    S.briefNotes ||
    pick([
      'Why should voters trust your cabinet with ' + round(S.s.corrupt) + '% corruption?',
      'What will you do about the cost of living?',
      'Will you commit to holding free elections?',
      'Why is public approval at ' + S.s.approval + '%?',
      'What would you say to the families of deployed service members?',
    ])
  );
}
function domestic() {
  let s = S.s;
  return (
    group(btn('governance','Government & elections','gold'),btn('civicCrises','Crisis center'),btn('assembly', 'Congress'), btn('people', 'Factions'), btn('media', 'Press')) +
    tabs('domestic', ['Regions', 'Policy', 'Power', 'Elections']) +
    (tab === 'Policy'
      ? policyFields(['health', 'education', 'police', 'media', 'migration']) +
        '<p>Restricting the press builds executive power at the cost of transparency. Immigration supports growth.</p>'
      : tab === 'Power'
        ? cards({
            'Personal power': s.power + '%',
            Order: s.order + '%',
            Corruption: s.corrupt + '%',
            Approval: s.approval + '%',
          }) +
          '<p>Executive rule can trigger sanctions, resistance and assassination attempts. One decree per month.</p>' +
          decrees
            .map(([n, p, a, r], i) =>
              btn(
                'decree:' + i,
                '<b>' + n + '</b><small>Power +' + p + ' · Approval ' + a + ' · Reputation ' + r + '</small>',
                'choice',
                S.decrees.includes(i) ? 'In force' : reason(0, 'decree'),
              ),
            )
            .join('') +
          btn(
            'restore',
            'Restore democratic elections',
            '',
            !S.decrees.length ? 'No decrees in force' : reason(),
          )
        : tab === 'Elections'
          ? '<h2>' +
            esc(S.opponent) +
            '</h2><p>National opposition leader · Strength ' +
            s.rival +
            '%</p>' +
            row('Your approval', s.approval + '%') +
            row('Campaign bonus', signed(S.poll)) +
            row('Ballot', S.decrees.includes(0) ? 'Suspended' : date(S.term)) +
            group(
              btn('campaign', 'Campaign $8B', '', reason(8, 'campaign')),
              btn('debate', 'Debate', '', reason(0, 'debate')),
              btn('meet:press', 'Press conference'),btn('electionDesk','Election desk'),
            ) +
            '<p>Win regions representing half the population to secure another term. Each region weighs local approval, the national mood, campaign performance and your opponent.</p>'
          : '<p>Unrest rises in neglected regions. At 55 expect riots, at 70 secession attempts and at 85 civil war. Bring unrest below 26.</p>' +
            [...S.regions.keys()]
              .sort((a, b) => S.regions[b].unrest - S.regions[a].unrest)
              .map((i) => {
                let r = S.regions[i];
                return btn(
                  'region:' + S.home + ':' + i,
                  esc(r.n) + ' · ' + r.unrest + '% unrest<small>' + esc(r.problem || 'Stable') + '</small>',
                  'choice',
                );
              })
              .join(''))
  );
}
function intelPanel() {
  return (
    group(btn('security', 'Intelligence network'), btn('aiLog', 'AI record')) +
    label('Intelligence service') +
    row('Director skill', S.ministers[3].skill + '%') +
    group(
      btn('probe', 'Investigate leaks $5B', '', reason(5, 'probe')),
      btn('surveil', 'Monitor opposition $5B', '', reason(5, 'probe')),
      btn('find', 'Foreign operations'),
    ) +
    label('Active sources') +
    (ids
      .filter((k) => S.intel[k] > S.m)
      .map((k) => row(chip(k), S.intel[k] - S.m + ' months'))
      .join('') ||
      '<p>Select a country to run a spy operation. Exposed agents hurt international standing.</p>') +
    label('Press room') +
    btn('meet:press', 'Press conference') +
    label('Recent bulletins') +
    logHtml()
  );
}
function launch(k) {
  let u = S.units.find((u) => u.id === 24 && u.q > 0);
  if (!u || !ids.includes(k) || k === S.home || !spend()) return;
  S.crisis = '';
  damageRegion(k, dice(atlas[k].a.length), 68);
  if (!--u.q) S.units.splice(S.units.indexOf(u), 1);
  let retaliate = S.world[k].nukes > 0 || (allies(k).some((a) => S.world[a].nukes > 0) && dice(2));
  if (!war(k)) startWar(S.home, k);
  S.fallout = 14;
  for (let j of ids) {
    relations(j, -65);
    let a = S.world[j];
    a.stab = clamp(a.stab - (j === k ? 60 : 12));
    a.gdp = round(Math.max(0.1, a.gdp * (j === k ? 0.35 : 0.89)));
  }
  change({ gdp: -S.s.gdp * 0.14, approval: -28, rep: -90, stability: -30, order: -18 });
  S.shares.forEach((_, i) => marketMove(i, -42));
  if (retaliate && (!S.units.some((u) => u.id === 22) || dice(3))) S.ending = 'Nuclear annihilation';
  let msg = S.ending
    ? 'Retaliation confirmed. National communications lost.'
    : 'Fallout spreads. Markets close and international trade seizes up.';
  notice('Strategic launch against ' + raw(k) + ' · ' + msg, [S.home, k], true);
  syncWorld();
  checkEnd();
  save();
  let [x, y] = geo(S.home),
    [a, b] = geo(k);
  popup(
    'Strategic alert',
    '<div class="flash">' +
      strategicSequence() +
      '<svg viewBox="0 0 36000 24300">' +
      ids.map((j) => '<path fill="#733842" d="' + atlas[j].p + '"/>').join('') +
      '<path class="missile" fill="none" stroke="#ffdc90" stroke-width="120" pathLength="1" d="M' +
      x +
      ' ' +
      y +
      ' Q' +
      (a + x) / 2 +
      ' ' +
      (Math.min(y, b) - 6000) +
      ' ' +
      a +
      ' ' +
      b +
      '"/></svg><h2>' +
      msg +
      '</h2></div>' +
      btn('afterStrike', 'Assess damage', 'danger'),
    'full',
  );
  atmosphere('alarm', msg);
}
