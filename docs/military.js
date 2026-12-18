'use strict';
// Formation, cost, tech, strength, advantage and weakness.
const branches = ['Army', 'Navy', 'Air Force', 'Strategic'];
const branch = (id) => (id < 8 ? 0 : id < 14 ? 1 : id < 21 ? 2 : 3),
  unit = (id, q = 1) => ({ id, b: branch(id), q, loc: 'base', hp: 100, m: 85, lvl: 1 }),
  unitPower = (u) => ((catalog[u.id][3] * u.q * u.hp) / 100) * (0.6 + u.m / 200) * (1 + 0.22 * (u.lvl - 1)),
  upkeep = () => sum(S.units.map((u) => catalog[u.id][1] * 0.027 * u.q * u.lvl));
function equip(mil) {
  let q = mil ? 5 : 3;
  S.units = [unit(0, q), unit(2, q), unit(3, 2), unit(9, 2), unit(10), unit(14, q), unit(19, 2)];
  if (S.world[S.home].nukes) S.units.push(unit(24, 3));
}
function milMonth() {
  for (let u of S.queue) S.units.push(u);
  if (S.queue.length) notice(S.queue.length + ' formations enter service', [S.home]);
  S.queue = [];
  let supply = S.policy.defense - upkeep();
  change({ supply: clamp(supply - 4, -6, 3), morale: supply < 1 ? -4 : 1, loyalty: supply < 0 ? -3 : 0.5 });
  for (let u of S.units) {
    u.hp = clamp(u.hp + (u.loc === 'base' ? 6 : -1), 10, 100);
    u.m = clamp(int(u.m + (S.s.morale - u.m) * 0.15));
  }
}
const locName = (l) =>
  l === 'base' ? 'Home base' : l.includes('.') ? S.regions[+l.split('.')[1]].n : raw(l);
function canBuy(id, build = false) {
  let [, c, t] = catalog[id];
  return t > S.tech
    ? 'Requires tech ' + t
    : id === 24 && S.lab < 3
      ? 'Research deterrence first'
      : reason(build ? round(c * 0.8) : c);
}
function buy(id, build = false) {
  let cost = catalog[id][1];
  if (canBuy(id, build) || !spend(build ? round(cost * 0.8) : cost)) return;
  (build ? S.queue : S.units).push(unit(id));
  if (id === 24) change({ rep: -8, loyalty: 4 });
  marketMove(3, 3);
  finish(catalog[id][0] + (build ? ' scheduled for next month' : ' entered service'));
}
function deploy(i, l) {
  let u = S.units[i];
  if (!u || u.id === 24 || l === u.loc) return toast('Choose a different station.');
  if (!spend(2)) return;
  if (u.patrol != null) {
    S.blocks = S.blocks.filter((v) => v !== u.patrol);
    delete u.patrol;
  }
  u.loc = l;
  adjust('supply', -2);
  if (l.includes('.')) {
    let r = S.regions[+l.split('.')[1]];
    r.unrest = clamp(r.unrest - 9);
    r.app = clamp(r.app - 4);
  } else if (l !== 'base' && !ally(S.home, l)) relations(l, -6);
  finish(catalog[u.id][0] + ' deployed · ' + locName(l));
}
function military() {
  let s = S.s;
  return (
    group(btn('room:war', 'War room'), btn('security', 'Cyber'), btn('science', 'Research')) +
    cards({
      Strength: s.strength,
      Upkeep: money(upkeep()),
      Tech: S.tech + '/10',
      Supply: s.supply + '%',
      Morale: s.morale + '%',
      Loyalty: s.loyalty + '%',
    }) +
    tabs('military', ['Fleet', 'Army', 'Navy', 'Air Force', 'Strategic', 'Wars']) +
    (tab === 'Wars'
      ? warsPanel()
      : branches.includes(tab)
        ? (tab === 'Strategic'
            ? '<article>' +
              row('Nuclear research', S.lab + '/3') +
              row('Stockpile', S.world[S.home].nukes) +
              group(
                btn('lab', 'Research $30B', '', S.lab === 3 ? 'Complete' : reason(30, 'lab')),
                btn('nThreat', 'Nuclear ultimatum', '', !S.world[S.home].nukes ? 'No weapons' : ''),
                btn('launch', 'Launch authorization', 'danger', !S.world[S.home].nukes ? 'No weapons' : ''),
              ) +
              '</article>'
            : '') +
          btn('tech', 'Advance technology · $25B', '', S.tech >= 10 ? 'Maximum level' : reason(25, 'tech')) +
          catalog
            .map(([n, c, t, p, a, b], i) =>
              branches[branch(i)] !== tab
                ? ''
                : '<article><b>' +
                  n +
                  '</b><p>Tech ' +
                  t +
                  ' · Power ' +
                  p +
                  ' · Upkeep $' +
                  round(c * 0.027) +
                  'B<br>Strength · ' +
                  a +
                  ' / Weakness · ' +
                  b +
                  '</p>' +
                  group(
                    btn('buy:' + i, 'Buy $' + c + 'B', '', canBuy(i)),
                    btn('build:' + i, 'Build $' + round(c * 0.8) + 'B', '', canBuy(i, true)),
                  ) +
                  (canBuy(i) ? '<small>' + canBuy(i) + '</small>' : '') +
                  '</article>',
            )
            .join('')
        : '<p>Construction queue · ' +
          (S.queue.map((u) => catalog[u.id][0]).join(', ') || 'Empty') +
          '</p>' +
          S.units
            .map(
              (u, i) =>
                '<article><b>' +
                u.q +
                ' × ' +
                catalog[u.id][0] +
                ' · Lv ' +
                u.lvl +
                '</b><p>' +
                esc(locName(u.loc)) +
                ' · Condition ' +
                u.hp +
                '% · Morale ' +
                u.m +
                '%</p>' +
                group(
                  u.id !== 24 ? btn('station:' + i, 'Deploy $2B', '', reason(2)) : '',
                  btn('upgrade:' + i, 'Upgrade $8B', '', u.lvl >= 4 ? 'Maximum level' : reason(8)),
                  btn('retire:' + i, 'Retire one', '', reason()),
                ) +
                '</article>',
            )
            .join(''))
  );
}
