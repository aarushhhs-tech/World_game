// International relations and abstract conflict resolution.
function startWar(a, b) {
  if (a === b || enemies(a, b)) return;
  S.pacts = S.pacts.filter((p) => !(p.includes(a) && p.includes(b)));
  S.wars.push({
    p: [a, b],
    score: 0,
    age: 0,
    terrain: pick(['Highlands', 'Open plains', 'Coastal', 'Urban']),
  });
  if ([a, b].includes(S.home)) {
    let k = a === S.home ? b : a;
    relations(k, -200);
    S.trade = S.trade.filter((x) => x !== k);
    S.pending = S.pending.filter((x) => x !== k);
  }
  notice(raw(a) + ' and ' + raw(b) + ' are at war', [a, b], true);
}
const conflict = (a, b) => S.wars.find((w) => w.p.includes(a) && w.p.includes(b));
function peace(w) {
  if (w.p.includes(S.home))
    relations(
      w.p.find((k) => k !== S.home),
      62,
    );
  for (let r of S.regions) if (w.p.includes(r.occupied)) r.occupied = '';
  const e=executiveState();for(const [key,o] of Object.entries(e.occupations))if(w.p.includes(o.owner)&&w.p.includes(key.split(':')[0]))delete e.occupations[key];
  const outcome=Math.abs(w.score)>=90?raw(w.p[w.score>0?0:1])+' prevailed':'Negotiated settlement';
  almanac().wars.unshift(date()+' · '+w.p.map(raw).join(' / ')+' · '+outcome+' · '+w.age+' months');
  almanac().wars.length=Math.min(100,almanac().wars.length);
  S.wars.splice(S.wars.indexOf(w), 1);
  notice(w.p.map(raw).join(' and ') + ' sign a settlement', w.p, true);
}
function dipReason(k, i) {
  let w = war(k),
    a = ally(S.home, k);
  return i === 4 || (i === 7 && w) || i === 8
    ? ''
    : i === 0 && (a || S.pending.includes(k))
      ? 'Existing alliance or pending offer'
      : i === 1 && S.trade.includes(k)
        ? 'Trade deal active'
        : [0, 1, 3].includes(i) && w
          ? 'At war'
          : i === 1 && S.sanctions.includes(k)
            ? 'Lift sanctions first'
            : i === 7 && a
              ? 'Break alliance first'
              : i === 9 && !a
                ? 'No alliance'
                : reason([2, 3, 0, 12, 0, 5, 0, 8, 0, 0][i], 'dip' + k + i);
}
function splitPact(a, b) {
  S.pacts = S.pacts.filter((p) => !(p.includes(a) && p.includes(b)));
  if (bloc(a) === bloc(b)) S.world[a].bloc = 0;
}
function diplomacy(k, i, confirmWar = false) {
  let why = dipReason(k, i);
  if (why) return toast(why);
  let a = S.world[k],
    n = raw(k),
    t = '',
    h = S.home;
  if (i === 4) return meeting(k);
  if (i === 8) return chooseStation(null, k);
  if (i === 7 && war(k)) return panel('military', 'Wars');
  if (i === 7 && !confirmWar)
    return popup(
      'Declare war',
      '<p>Open hostilities with ' +
        name(k) +
        '? Mobilization costs $8B, 12 reputation and 5 approval. Allies may intervene.</p>' +
        btn('war:' + k, 'Confirm declaration', 'danger'),
    );
  if (!spend([2, 3, 0, 12, 0, 5, 0, 8, 0, 0][i], 'dip' + k + i)) return;
  switch (i) {
    case 0:
      S.pending.push(k);
      t = 'Alliance request sent to ' + n;
      break;
    case 1:
      if (rel(k) < 0) {
        relations(k, 3);
        t = n + ' declines. Negotiators keep a channel open.';
      } else {
        S.trade.push(k);
        relations(k, 8);
        t = 'Trade agreement signed with ' + n;
      }
      break;
    case 2:
      if (S.sanctions.includes(k)) {
        S.sanctions = S.sanctions.filter((x) => x !== k);
        relations(k, 8);
        t = 'Lifted sanctions on ' + n;
      } else {
        S.sanctions.push(k);
        S.trade = S.trade.filter((x) => x !== k);
        relations(k, -17);
        a.gdp = round(Math.max(0.1, a.gdp * 0.96));
        change({ inflation: 0.4 });
        t = 'Sanctions imposed on ' + n;
      }
      break;
    case 3:
      relations(k, 12);
      a.stab = clamp(a.stab + 6);
      adjust('rep', 3);
      t = 'Relief package delivered to ' + n;
      break;
    case 5:
      if (dice(100) < (S.ministers[3]?.skill || 20) * 0.55 + 30) {
        S.intel[k] = S.m + 5;
        adjust('rep', -1);
        t = 'Network active in ' + n + ' for 5 months. Combat intelligence improved.';
      } else {
        relations(k, -24);
        adjust('rep', -7);
        t = n + ' exposes an intelligence operation';
      }
      break;
    case 6:
      relations(k, -18);
      change({ rep: -4, power: 3 });
      t = n + (sum(a.force) > S.s.strength ? ' mobilizes reserves' : ' offers talks');
      if (rel(k) < -85 && dice(3) === 0) startWar(k, h);
      break;
    case 7:
      startWar(h, k);
      change({ rep: -12, approval: -5 });
      t = 'Mobilization ordered against ' + n;
      panel('military', 'Wars');
      break;
    case 9:
      splitPact(h, k);
      relations(k, -35);
      t = 'Alliance ended with ' + n;
      break;
  }
  finish(t, [h, k], i === 7 || i === 1);
}
const tactics = ['Invade', 'Defend', 'Blockade', 'Bomb', 'Covert ops', 'Ceasefire', 'Negotiate peace'];
function battleReason(k, i) {
  let b = [0, 0, 1, 2, 0][i];
  return i < 5 && !S.units.some((u) => !u.transit && u.b === b && (u.loc === k || u.loc === 'base'))
    ? 'No available ' + branches[b] + ' formation'
    : reason([9, 4, 7, 8, 5, 1, 4][i], 'battle' + k);
}
function battle(k, i) {
  let w = conflict(S.home, k),
    s = S.s,
    a = S.world[k];
  if(!w)return toast('This war has ended.');
  const blocked=battleReason(k,i);if(blocked)return toast(blocked);
  if (!spend([9, 4, 7, 8, 5, 1, 4][i], 'battle' + k)) return;
  let dir = w.p[0] === S.home ? 1 : -1;
  if (i >= 5) {
    if (i === 5 && w.age < 2 && w.score * dir < 10) return finish(raw(k) + ' refuses an early truce.');
    if (i === 6 && w.score * dir < 0) change({ approval: -6, debt: 18 });
    peace(w);
    adjust('rep', 5);
    award('Peacemaker');
    return finish('Hostilities ended · ' + raw(k), [k, S.home], true);
  }
  let b = [0, 0, 1, 2, 0][i],
    available = S.units.filter((u) => !u.transit && u.b === b && (u.loc === k || u.loc === 'base'));
  let force =
    (((sum(available.map((u) => unitPower(u) * (u.loc === k ? 1.5 : 1))) * (S.tech + 3)) / 10) *
      (s.supply + s.morale)) /
    160;
  let terrain = w.terrain === 'Highlands' && i === 0 ? 0.7 : w.terrain === 'Coastal' && i === 2 ? 1.4 : 1;
  let enemy = ((a.force[b] + sum(allies(k).map((x) => S.world[x].force[b])) * 0.05) * (a.tech + 4)) / 11;
  let chance = clamp(
      (force * terrain) / (force * terrain + enemy + 1) -
        (w.last === tactics[i] ? 0.12 : 0) +
        ((S.intel[k] || 0) > S.m ? 0.16 : 0) +
        (i === 1 ? 0.18 : 0),
      0.12,
      0.91,
    ),
    win = rand() < chance;
  w.last = tactics[i];
  if (win && i !== 1) damageRegion(k, dice(atlas[k].a.length), 5 + dice(12));
  if (!win && i === 0) damageRegion(S.home, dice(S.regions.length), 6);
  let delta = win ? 12 + dice(17) : -9 - dice(9);
  w.score = clamp(w.score + dir * delta,-110,110);
  fieldReport(w,tactics[i]+' · '+signed(delta));
  recordOccupation(w);
  available.forEach((u) => {
    u.hp = clamp(u.hp - (win ? 4 : 14), 5, 100);
    u.m = clamp(u.m + (win ? 4 : -9));
  });
  change({ supply: -6, approval: win ? 2 : -4, rep: i === 3 ? -6 : -1, morale: win ? 2 : -6 });
  if (i === 2 && win) a.gdp = round(Math.max(0.1, a.gdp * 0.94));
  if (i === 4 && win) a.stab = clamp(a.stab - 8);
  if (i === 1) w.cover = true;
  finish(tactics[i] + ' · ' + raw(k) + ' · ' + signed(delta) + ' front progress', [k, S.home], true);
}
function warsPanel(wars=S.wars) {
  return (
    wars
      .map((w) => {
        let [a, b] = w.p,
          k = w.p.find((x) => x !== S.home),
          own = w.p.includes(S.home);
        return (
          '<article>' +
          (wars===S.wars?btn('conflict:'+a+':'+b,'View front · '+(w.reports?.length||0)+' reports'):'')+
          chip(a) +
          ' vs ' +
          chip(b) +
          warBar(a, b) +
          '<p>' +
          w.terrain +
          ' · Month ' +
          (w.age + 1) +
          ' · ' +
          (w.score >= 0 ? name(a) : name(b)) +
          ' leads by ' +
          Math.abs(w.score) +
          '</p><meter min="-100" max="100" value="' +
          w.score +
          '"></meter>' +
          (own
            ? group(
                ...tactics.map((n, i) =>
                  btn(
                    'battle:' + k + ':' + i,
                    n + ' $' + [9, 4, 7, 8, 5, 1, 4][i] + 'B',
                    '',
                    battleReason(k, i),
                  ),
                ),
                btn('dip:' + k + ':8', 'Deploy'),
              )
            : group(
                btn('dip:' + a + ':7', 'Join ' + name(b)),
                btn('dip:' + b + ':7', 'Join ' + name(a)),
                btn('mediate:' + a + ':' + b, 'Mediate $8B', '', reason(8)),
                btn('profit:' + a + ':' + b, 'Sell supplies', '', reason(0, 'arms')),
              )) +
          '</article>'
        );
      })
      .join('') || '<p>No active conflicts.</p>'
  );
}
function diplomacyPanel() {
  let alliesList = allies(S.home);
  return (
    alliancesGraphic() +
    group(btn('find', 'Find a country'), btn('summitInfo', 'Summit calendar')) +
    Object.entries({
      Allies: alliesList,
      Rivals: ids.filter((k) => rel(k) <= -45),
      Sanctions: S.sanctions,
      'Foreign embargoes': S.embargo,
      'Pending treaties': S.pending,
      'Trade deals': S.trade,
    })
      .map(([t, ks]) => label(t) + (ks.map(chip).join('') || 'None'))
      .join('') +
    label('Active conflicts') +
    warsPanel()
  );
}
function foreignMonth() {
  let h = S.home,
    s = S.s;
  for (let k of S.pending) {
    let ok = rel(k) >= (S.world[k].trait === 'Hawk' ? 45 : 25) && s.rep > 25 && !war(k);
    if (ok) {
      S.photos.push([S.m, k, 'Mutual defense agreement']);
      S.pacts.push([h, k]);
      relations(k, 15);
      award('Coalition builder');
    }
    notice(raw(k) + (ok ? ' ratifies the alliance' : ' refuses the alliance'), [k, h], true);
  }
  S.pending = [];
  for (let k of ids)
    if (k !== h) {
      let a = S.world[k];
      a.gdp = round(Math.max(0.1, a.gdp * (1 + a.growth / 1200)));
      a.stab = clamp(a.stab + dice(5) - 2);
      if (S.trade.includes(k)) relations(k, 1);
      if (S.sanctions.includes(k) && !S.embargo.includes(k) && dice(6) === 0) {
        S.embargo.push(k);
        notice(raw(k) + ' imposes counter-sanctions', [k]);
      }
    }
  for (let w of [...S.wars]) {
    w.age++;
    const oldScore=w.score;
    let [a, b] = w.p,
      own = w.p.includes(h),
      k = a === h ? b : a,
      dir = a === h ? 1 : -1;
    if (own) {
      let pressure = sum(S.world[k].force) / (s.strength + 1);
      w.score = clamp(w.score + dir * (w.cover ? 6 : int(clamp(3 - 6 * pressure - dice(6), -25, 2))),-110,110);
      recordOccupation(w);
      fieldReport(w,'Monthly change '+signed((w.score-oldScore)*dir)+' · '+(w.cover?'Defensive cover':'Enemy pressure'));
      w.cover = false;
      change({ supply: -3, cash: -4, approval: -1 });
      marketMove(3, 5);
      if (w.score * dir <= -100) {
        change({approval:-12,stability:-10,rep:-8,debt:25});
        executiveLog('Forced armistice','The administration accepted an unfavorable simulated settlement. Occupations end; economic and political damage persists.','conflict',[k]);
        peace(w);continue;
      }
      if (w.score * dir >= 100) {
        peace(w);
        change({ approval: 9, cash: 22 });
        S.world[k].gov = 'Puppet government';
        award('Victory abroad');
      }
    } else {
      w.score += int(12 * Math.sign(sum(S.world[a].force) - sum(S.world[b].force))) + dice(23) - 11;
      fieldReport(w,raw(w.p[w.score>oldScore?0:1])+' · monthly advantage '+Math.abs(w.score-oldScore));
      if (Math.abs(w.score) > 90 || w.age > 12) peace(w);
    }
  }
  let pool = ids.filter((k) => k !== h && atlas[k].pop > 4),
    a = pick(pool),
    b = pick(pool.filter((k) => k !== a && atlas[k].land === atlas[a].land)) || pick(pool);
  S.flashes = [a];
  let w = S.world[a];
  switch (dice(6)) {
    case 0:
      if (!ally(a, b) && a !== b) {
        S.pacts.push([a, b]);
        notice(raw(a) + ' signs a defense pact with ' + raw(b), [a, b]);
        break;
      }
    case 1: {
      let k = allies(a).find((k) => k !== h);
      if (k) {
        splitPact(a, k);
        notice(raw(a) + ' withdraws from its pact with ' + raw(k), [a, k]);
        break;
      }
    }
    case 2:
      w.leader = person(dice(940));
      w.gov = 'Military council';
      w.stab = 35;
      notice('Coup in ' + raw(a) + ' · new military council', [a]);
      break;
    case 3:
      if (!ally(a, b) && !enemies(a, b) && S.wars.length < 6) {
        startWar(a, b);
        break;
      }
    case 4:
      w.stab = clamp(w.stab - 18);
      S.refugees += 8500;
      notice('Severe flooding across ' + raw(a), [a]);
      marketMove(5, -6);
      break;
    default:
      w.tech = clamp(w.tech + 1, 1, 10);
      notice(raw(a) + ' unveils a new satellite program', [a]);
      marketMove(1, 6);
  }
}

function recordOccupation(w){
  const h=S.home;if(!w.p.includes(h))return;
  const progress=Math.abs(w.score),winner=w.score>=0?w.p[0]:w.p[1],loser=w.score>=0?w.p[1]:w.p[0];
  const e=executiveState(), already=Object.entries(e.occupations).filter(([key,x])=>key.startsWith(loser+':')&&x.owner===winner).length;
  if(progress<30||already>=Math.min(3,Math.floor(progress/30)))return;
  const candidates=atlas[loser].a.map((_,i)=>i).filter(i=>regionOwner(loser,i)===loser&&!e.occupations[loser+':'+i]);
  if(!candidates.length)return;
  const index=candidates[dice(candidates.length)],key=loser+':'+index;
  e.occupations[key]={owner:winner,m:S.m};if(loser===h)S.regions[index].occupied=winner;
  executiveLog('Temporary control changed',atlas[loser].a[index][0]+' is marked as occupied by '+raw(winner)+' in the fictional campaign. Sovereignty remains unchanged pending settlement.','conflict',[winner,loser]);
}
