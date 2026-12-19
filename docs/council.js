'use strict';
// Legislative, resource and technology systems. Foreign cyber actions are abstract game rolls.
const bills = [
  ['Labor charter', { approval: 5, jobs: -1, cash: -9 }],
  ['Defense appropriations', { supply: 12, loyalty: 6, cash: -16 }],
  ['Integrity act', { corrupt: -10, power: -5, trust: 6 }],
  ['Energy transition', { rep: 8, cash: -12 }],
  ['Emergency censorship', { power: 14, trust: -12, order: 8 }],
];
const networks = ['Power grid', 'Banks', 'Elections', 'Military communications'],
  satNames = ['Observation', 'Communications', 'Missile warning', 'Moon landing'],
  lobby = ['Negotiate', 'Promise a favor', 'Bribe', 'Pressure', 'Bypass by decree'];
function hub() {
  return (
    label('Presidency') +
    group(
      btn('setup', 'New game'),
      btn('office', 'Office'),
      ...(S.career?.phase==='president'?[btn('careerAgenda','Election mandate & promises','gold')]:[]),
      btn('presBrief','Presidential briefing'),
      btn('legacyDashboard','Legacy & ambitions'),
      btn('newspaper','Newspaper'),
      btn('address','Address the nation'),
      btn('treaties','Treaty desk'),btn('oversight','Oversight'),btn('executiveLedger','Executive ledger'),
      btn('sandboxPanel','Campaign rules'),
      btn('fortune', 'My Fortune'),
      btn('tv', 'Watch TV'),
      btn('tour:0', 'City tour'),
      btn('library', 'My legacy'),
      btn('nation', 'Statistics & reports'),
    ) +
    label('Administration') +
    group(
      btn('governance', 'Government & elections'),
      btn('assembly', 'Legislature & courts'),
      btn('domestic','Regional politics'),
      btn('civicCrises','Crisis center'),
      btn('exchange','National exchange'),
      btn('fundDesk','Sovereign wealth fund'),
      btn('worldAffairs','World affairs'),
      btn('diplomacy','Diplomacy'),
      btn('intel','Intelligence'),
      btn('overview','World overview'),
      btn('people', 'People & factions'),
      btn('mediaCenter', 'Media / Pulse'),
      btn('realNews','External news'),
      btn('resources', 'Resources & trade'),
      btn('science', 'Research & space'),
      btn('security', 'Cyber & espionage'),
      btn('cabinet', 'Cabinet'),
      btn('military:Wars', 'War room'),
    ) +
    label('Game') +
    group(
      btn('commandHandbook','Command handbook'),
      btn('help', 'Help'),
      btn('settings', 'Settings'),
      btn('save', 'Save & rewind'),
      btn('aiLog', 'AI record'),
    ) +
    '<p>Seed ' +
    S.seed +
    ' · ' +
    levels[S.level] +
    ' · ' +
    scenarios[S.scenario] +
    '</p>'
  );
}
function assembly() {
  return (
    cards({
      Support: S.parliament + '%',
      Independence: S.court + '%',
      Authority: S.s.power,
      Scandals: S.s.corrupt,
    }) +
    '<p>A bill needs 51 votes. A hostile chamber can trigger a confidence vote. High authority allows direct decrees.</p>' +
    (S.bill >= 0
      ? '<article><b>Supreme court blocks ' +
        bills[S.bill][0] +
        '</b>' +
        group(btn('court:0', 'Respect'), btn('court:1', 'Pack court'), btn('court:2', 'Ignore')) +
        '</article>'
      : '<label>Proposed bill<select id="bill">' +
        opt(
          bills.map(([n, e], i) => [i, n + (S.laws.includes(i) ? ' · enacted' : '')]),
          0,
        ) +
        '</select></label><p id="billText">' +
        effectText(bills[0][1]) +
        '</p>' +
        group(
          ...lobby.map((v, i) =>
            btn('bill:' + i, v, '', i === 4 && S.s.power < 65 ? 'Needs 65 power' : reason(0, 'bill')),
          ),
        )) +
    label('On the books') +
    (S.laws.map((i) => bills[i][0]).join(' · ') || 'No bills yet') +
    group(btn('domestic:Power', 'Executive powers'), btn('confidence', 'Confidence vote'))
  );
}
function passLaw(id) {
  let [n, e] = bills[id];
  S.bill = -1;
  S.laws.push(id);
  change({ ...e, cash: unlocked() ? 0 : e.cash || 0 });
  if (id === 3) S.climate = clamp(S.climate - 15);
  finish(n + ' becomes law', [S.home], true);
}
function legislation(i) {
  let id = +$('#bill').value;
  if (S.laws.includes(id)) return toast('Already enacted.');
  if (!unlocked() && S.s.cash < -(bills[id][1].cash || 0)) return toast('Cannot fund this bill.');
  if (!spend(0, 'bill')) return;
  let votes = clamp(int(S.parliament + [-3, 7, 15, 10, 100][i] + dice(21) - 8));
  if (i === 1) {
    S.parliament = clamp(S.parliament - 3);
    S.favors.push(S.home);
  }
  if (i === 2) {
    adjust('corrupt', 7);
    S.player.exposure = clamp(S.player.exposure + 8);
  }
  if (i >= 3) change({ trust: -5, power: 2 });
  if (votes < 51) return finish('Bill rejected · ' + votes + ' in favor');
  if (dice(100) < S.court * (i >= 3 ? 0.75 : 0.22)) {
    S.bill = id;
    return finish('Court stays the bill · ' + votes + ' votes');
  }
  passLaw(id);
}
function confidence() {
  if (!spend(0, 'confidence')) return;
  if ((S.parliament + S.s.approval) / 2 + dice(10) < 36) S.ending = 'No confidence';
  else change({ rep: 4, power: 1 });
  finish(S.ending || 'Confidence vote won', [S.home], true);
}
function peoplePanel() {
  let p = S.player;
  return (
    '<div class="dossier">' +
    portrait(S.home) +
    '<div><b>' +
    esc(p.n) +
    '</b><small>' +
    esc(p.party) +
    ' · ' +
    traitsPC[p.trait] +
    '</small>' +
    esc(backgrounds[p.background]) +
    '</div></div>' +
    cards({ Age: p.age, Health: p.health, Stress: p.stress, Trust: S.s.trust + '%' }) +
    '<p>Family · ' +
    esc(p.family) +
    '<br>Successor · ' +
    esc(p.successor || 'Undecided') +
    '</p>' +
    group(
      btn('heir', 'Name family heir'),
      btn('deputy', 'Choose chief of staff'),
      btn('rest', 'Take leave'),
      btn('meet:general', 'Call general'),
      btn('meet:rival', 'Meet rival'),
    ) +
    label('Constituencies') +
    S.factions
      .map(
        (f, i) =>
          '<article>' +
          row(factionDefs[i][0], f.app + '%') +
          '<p>' +
          factionDefs[i][1] +
          ' · ' +
          f.influence +
          '% influence</p>' +
          group(btn('pander:' + i, 'Grant $4B'), btn('meet:cit' + i, 'Talk')) +
          '</article>',
      )
      .join('')
  );
}
function resources() {
  return (
    cards({ Emissions: S.climate, Displaced: S.refugees.toLocaleString() }) +
    group(btn('routes', 'Trade map'), btn('allBuild', 'Construction'), btn('global', 'Global response')) +
    '<p>Stocks hold up to 100 units. Below 15, shortages hit public order and prices. Hoarding pauses consumption at an approval cost.</p>' +
    goods
      .map(
        (g, i) =>
          '<article>' +
          row(g, S.stock[i] + ' / 100') +
          '<meter min="0" max="100" value="' +
          S.stock[i] +
          '"></meter>' +
          group(
            ...['Import $5B', 'Export', S.stored[i] ? 'Release' : 'Hoard', 'Embargo'].map((n, j) =>
              btn(
                'goods:' + i + ':' + j,
                n,
                '',
                j === 1 && S.stock[i] < 12 ? 'Need 12 units' : reason(j === 0 ? 5 : 0, 'goods' + i),
              ),
            ),
          ) +
          '</article>',
      )
      .join('') +
    label('Trade chokepoints') +
    routes.map(([n], i) => btn('route:' + i, n, 'chip')).join('') +
    label('Displaced families') +
    group(
      ...['Accept', 'Refuse', 'Use as leverage'].map((n, i) =>
        btn('refuge:' + i, n, '', S.refugees ? '' : 'No arrivals'),
      ),
    )
  );
}
function construct(i) {
  let r = S.regions[i];
  popup(
    esc(r.n) + ' · Infrastructure',
    '<p>Permanent projects improve local services and require 4 steel. Choose gas for rapid output or solar to reduce emissions.</p>' +
      buildings
        .map((n, j) =>
          btn(
            'site:' + i + ':' + j,
            n +
              ' · $' +
              (8 + j) +
              'B<small>' +
              [
                '+4 power, +2 emissions',
                '+3 power, −1 emissions',
                'Improves imports',
                'Improves steel',
                'Improves supply',
                'Improves healthcare',
                'Improves education',
                'Improves water',
              ][j] +
              '</small>',
            'choice',
            r.sites.includes(j) ? 'Already built' : S.stock[5] < 4 ? 'Need steel' : reason(8 + j),
          ),
        )
        .join(''),
  );
}
function buildSite(i, j) {
  let r = S.regions[i];
  if (r.sites.includes(j) || S.stock[5] < 4 || !spend(8 + j)) return;
  r.sites.push(j);
  S.stock[5] -= 4;
  r.infra = clamp(r.infra + 12);
  r.damage = clamp(r.damage - 15);
  r.unrest = clamp(r.unrest - 6);
  settle(r);
  if (j === 6) r.edu = clamp(r.edu + 12);
  closeModal();
  layer = 6;
  focusMap(S.home, i);
  finish(buildings[j] + ' completed in ' + r.n);
}
function science() {
  return (
    '<p>Assign monthly budgets. Each discipline has three levels, requiring 15, 30 and 45 research points. AI accelerates research.</p>' +
    S.research
      .map(
        (r, i) =>
          '<article>' +
          row(projects[i], r.lvl + ' / 3') +
          '<meter min="0" max="' +
          15 * (r.lvl + 1) +
          '" value="' +
          r.progress +
          '"></meter><small>' +
          [
            'Combat strength',
            'GDP growth',
            'Signals quality',
            'Mission access',
            'Public health',
            'Electricity reserves',
            'Research bonus',
          ][i] +
          '</small>' +
          group(
            ...[0, 3, 6, 10].map((n) =>
              btn(
                'research:' + i + ':' + n,
                '$' + n + 'B',
                r.cost === n ? 'active' : '',
                r.lvl === 3 ? 'Completed' : '',
              ),
            ),
          ) +
          '</article>',
      )
      .join('') +
    label('Space program') +
    satNames
      .map((n, i) =>
        btn(
          'space:' + i,
          n + ' $' + (15 + 10 * i) + 'B',
          'choice',
          S.sat.includes(i)
            ? 'Mission complete'
            : S.research[3].lvl < (i === 3 ? 3 : 1)
              ? 'Advance space research'
              : reason(15 + 10 * i),
        ),
      )
      .join('')
  );
}
function security() {
  return (
    row('Intel quality', int(quality()) + '%') +
    '<p>Estimates can be stale or planted. Deploy agents for verified strength. Increase the monthly budget to reduce surprises.</p>' +
    group(
      ...[0, 4, 8, 12].map((n) => btn('spyCost:' + n, '$' + n + 'B', S.spyBudget === n ? 'active' : '')),
    ) +
    '<label>Target<select id="foreign">' +
    opt(
      ids.filter((k) => k !== S.home).map((k) => [k, raw(k)]),
      S.agents[0],
    ) +
    '</select></label>' +
    group(
      btn('spy', 'Spy $5B'),
      btn('steal', 'Steal research $7B'),
      btn('counter', 'Counterintelligence $5B'),
    ) +
    networks
      .map(
        (n, i) =>
          '<article>' +
          row(n, S.shield[i] + '% cover') +
          group(
            btn('net:' + i + ':0', 'Defend $4B'),
            btn('net:' + i + ':1', 'Disrupt $6B'),
            btn('net:' + i + ':2', 'False flag $9B'),
          ) +
          '</article>',
      )
      .join('') +
    label('Foreign decisions') +
    S.why.map(esc).join('<hr>')
  );
}
function covert(k, i, c) {
  if (!spend(c, 'covert' + k)) return;
  let a = S.world[k],
    ok = dice(100) < quality() * 0.68 + (100 - a.stab) * 0.36;
  if (ok) {
    if (i === 2) {
      a.leader = person(dice(900));
      a.gov = 'Military council';
      relations(k, 18);
    }
    a.stab = clamp(a.stab - [16, 8, 28][i]);
    change({ rep: -3 });
  } else {
    relations(k, -25);
    change({ rep: -12 });
    a.grudge = clamp(a.grudge + 20);
    a.pressure = clamp(a.pressure + 1, 0, 4);
  }
  finish(
    raw(k) + (ok ? ' · opposition gains influence' : ' exposes foreign interference'),
    [k, S.home],
    true,
  );
}
function societyMonth() {
  const p = S.player,
    s = S.s;
  p.age += +(S.m % 12 === 0);
  p.stress = clamp(p.stress - 5 + (S.wars.some((w) => w.p.includes(S.home)) ? 5 : 0));
  p.health = clamp(
    p.health - (p.age > 64 ? 1 : 0) - (p.stress > 75 ? 3 : 0) + (S.research[4].lvl > 0 ? 1 : 0),
  );
  if (p.health < 45 || p.stress > 80) S.ap = Math.max(1, S.ap - 2);
  if (p.health <= 0) {
    if (p.successor) {
      p.n = p.successor;
      p.age = 35;
      p.health = 90;
      p.successor = '';
      award('Dynasty');
    } else S.ending = 'Medical resignation';
  }
  p.liquid = round(p.liquid + 0.2 + p.business * 1.2);
  if (p.assets.length > 3) change({ approval: -1 });
  if (S.m % 9 === 0 && dice(3) === 0) {
    p.exposure = clamp(p.exposure + 12);
    notice('Family business attracts scrutiny', [S.home]);
  }
  if (dice(100) < p.exposure * 0.33) {
    p.liquid = round(p.liquid * 0.8);
    p.hidden = round(p.hidden * 0.5);
    change({ approval: -6, trust: -7, corrupt: 6, rival: 4 });
    notice('Investigators seize presidential assets', [S.home], true);
    if (p.exposure >= 90) S.ending = s.power > 70 ? 'Exile' : 'Impeached';
    p.exposure = clamp(p.exposure - 12);
  }
  S.parliament = clamp(int(0.85 * S.parliament + 0.15 * (s.approval + 50 - s.rival)));
  if (S.parliament < 20 && s.power < 50 && S.m % 3 === 0) S.ending = 'No confidence';
  if (S.favors.includes(S.home) && S.m % 4 === 0) {
    S.favors.splice(S.favors.indexOf(S.home), 1);
    adjust('cash', -5);
    notice('Coalition calls in a budget favor', [S.home]);
  }
  for (let [i, f] of S.factions.entries()) {
    let [n, , k, v] = factionDefs[i],
      ok = ['reg', 'tariff', 'tax'].includes(k) ? S.policy[k] <= v : S.policy[k] >= v;
    f.app = clamp(f.app + (ok ? 2 : -1) + (s.approval < 35 ? -1 : 0));
    if (f.app < 30 && dice(4) === 0) {
      let t = pick(['strike', 'boycott', 'protest', 'capital flight']);
      notice(n + ' · ' + t, [S.home]);
      change({ order: -2, approval: -1, gdp: -s.gdp * 0.001 });
    }
  }
  let support = sum(S.factions.map((f) => f.influence * f.app)) / 100;
  change({
    approval: clamp((support - s.approval) * 0.032, -1, 1),
    trust: (S.policy.media > 70 ? 0.4 : -0.4) - (s.corrupt > 50 ? 1 : 0),
  });
  for (let [i, r] of S.research.entries())
    if (r.cost && r.lvl < 3) {
      r.progress += r.cost + S.research[6].lvl;
      if (r.progress >= 15 * (r.lvl + 1)) {
        r.progress = 0;
        r.lvl++;
        if (r.lvl === 3) r.cost = 0;
        notice(projects[i] + ' reaches level ' + r.lvl, [S.home]);
        if (!i) S.tech = clamp(S.tech + 1, 1, 10);
      }
    }
  change({ gdp: s.gdp * S.research[1].lvl * 0.0006, loyalty: S.research[0].lvl * 0.2 });
  const sites = S.regions.flatMap((r) => r.sites),
    count = (n) => sites.filter((j) => j === n).length;
  S.climate = clamp(S.climate + count(0) * 2 - count(1) + (S.m % 4 === 0 ? 1 : 0));
  let crisis = false;
  S.stock = S.stock.map((n, i) => {
    let supply =
      [0, 0, count(2), count(7) * 3, 0, count(3) * 2, count(0) * 4 + count(1) * 3 + S.research[5].lvl][i] +
      Math.min(2, Math.floor(S.trade.length / 3));
    let v = clamp(
      n + supply + dice(5) - (S.stored[i] ? 0 : 3) - S.blocks.filter((j) => routes[j][3] === i).length * 4,
    );
    if (v < 15) {
      change({ order: -0.5, inflation: 0.1 });
      if (!crisis && !S.dyn) {
        crisis = true;
        S.dyn = {
          title: goods[i] + ' shortage',
          summary: 'Stocks are low. Open Resources to replenish supplies.',
          choices: ['Fund ration cards', 'Order rationing'],
        };
      }
    }
    return v;
  });
  change({
    supply: count(4),
    approval: -S.stored.filter(Boolean).length * 0.5,
    stability: Math.min(1, count(5)),
  });
  if (S.climate > 65 && dice(3) === 0) {
    let r = pick(S.regions);
    r.problem = 'Floods';
    r.unrest = clamp(r.unrest + 25);
    S.refugees += 9000;
  }
  if (S.m % 12 === 0 && !S.dyn)
    S.dyn = {
      title: ['Climate tipping point', 'Financial contagion', 'Global pandemic'][(S.m / 12) % 3],
      summary: 'Other nations seek a shared response. Take the lead or let partners bear the cost.',
      choices: ['Lead the coalition', 'Free-ride on partners'],
      global: true,
    };
}
