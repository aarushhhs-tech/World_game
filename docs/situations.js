'use strict';
// Handwritten situation, two choices, consequence family and illustration index.
// Follow-ups use bounded identifiers. Narration can never author executable events.
const families = [
  [{ cash: -12, approval: 4, jobs: -0.4 }, { order: 5, approval: -3, power: 2 }, 0, 'Labor'],
  [{ corrupt: -6, approval: -3, rep: 4 }, { power: 4, corrupt: 5, stability: 2 }, 4, 'Scandal'],
  [{ cash: -18, stability: 5, approval: 2 }, { debt: 9, order: 4, rep: -3 }, 5, 'Emergency'],
  [{ rep: 5, power: -3, cash: -4 }, { rep: -5, loyalty: 5, power: 3 }, 1, 'Security'],
  [{ cash: -15, jobs: -0.6, inflation: 0.4 }, { inflation: -0.6, jobs: 0.5, cash: 6 }, 2, 'Markets'],
  [{ cash: -10, rep: 6, order: -2 }, { order: 4, rep: -5, approval: 1 }, 3, 'Diplomacy'],
  [{ approval: 4, power: -4, order: -2 }, { power: 6, approval: -5, order: 5 }, 4, 'Domestic'],
  [{ cash: -14, approval: 3, stability: 3 }, { jobs: -0.3, stability: -4, rep: 2 }, 5, 'Health'],
  [{ cash: -22, rep: 4, corrupt: -3 }, { cash: 8, corrupt: 4, power: 2 }, 2, 'Technology'],
];
function drawEvents() {
  let pool = events.map((_, i) => i).filter((i) => !S.seen.includes(i) && i !== 29 && i !== 30);
  let extra = S.pendingEvents.shift(),
    id = extra?.id ?? (S.m === 8 ? 28 : pick(pool.length ? pool : [1, 3, 4]));
  S.note = extra?.note || '';
  S.events = [id];
  S.seen.push(id);
}
function effectText(e) {
  return Object.entries(e)
    .map(([k, v]) => statNames[k] + ' ' + signed(v) + (k === 'cash' || k === 'debt' ? 'B' : ''))
    .join('  ·  ');
}
function showEvent() {
  let id = S.events[0];
  if (id == null) return panel('log');
  let [type, n, t, a, b] = events[id],
    f = families[type];
  popup(
    'Decision required',
    photo(f[2], 'wide') +
      '<h2>' +
      n +
      '</h2><p>' +
      esc(S.note || '') +
      ' ' +
      t +
      '</p>' +
      [a, b]
        .map((v, i) =>
          btn(
            'answer:' + i,
            '<b>' + v + '</b><small>' + effectText(f[i]) + '</small>',
            'choice',
            !unlocked() && S.s.cash < -(f[i].cash || 0) ? 'Insufficient treasury' : '',
          ),
        )
        .join('') +
      '<p>Resolve before advancing the month. This uses no order.</p>',
  );
}
function answer(i) {
  if(!S.events.length||![0,1].includes(i))return;
  const before={...S.s};
  let id = S.events.shift(),
    [type, n, t, a, b] = events[id],
    f = families[type],
    e = { ...f[i] };
  if (unlocked()) delete e.cash;
  change(e);
  marketMove([4, 2, 5, 3, 2, 0, 4, 4, 1][type], i ? -6 : 5);
  if (type === 8 && !i) S.tech = clamp(S.tech + 1, 1, 10);
  if (id === 0) {
    let r = S.regions.find((r) => r.problem === 'Labor strike');
    if (r) {
      r.unrest = clamp(r.unrest - (i ? 12 : 24));
      settle(r);
    }
  }
  if (id === 28 || id === 29)
    S.pendingEvents.unshift({
      id: id + 1,
      note: i ? 'Your hard line has raised tensions.' : 'Diplomats build on the last concession.',
    });
  if (id === 30 && !i) award('Thaw');
  if (id === 52 && i) S.pendingEvents.unshift({ id: 53, note: 'Travel remains unrestricted.' });
  if (id === 26 && i && S.s.loyalty < 30) S.ending = 'Assassinated';
  if (id === 27 && i && S.s.loyalty < 35) S.ending = 'Military coup';
  closeModal();
  const impact=Object.fromEntries(Object.keys(e).map(k=>[k,round(S.s[k]-before[k])]).filter(([,v])=>v));
  S.lastDecision={month:S.m,label:i?b:a,impact:effectText(impact),follow:S.pendingEvents[0]?.note||''};
  finish(n + ' · ' + (i ? b : a), [S.home], true);
}
const summitNames = [
  'G20 summit',
  'UN Security Council',
  'Climate conference',
  'Trade negotiations',
  'Arms control talks',
  'Emergency crisis summit',
];
function delegates() {
  return ids
    .filter((k) => k !== S.home)
    .sort((a, b) => S.world[b].gdp - S.world[a].gdp)
    .slice(0, 9);
}
function summit() {
  if (S.summit < 0) return toast('The next summit is in ' + date(S.m + 6 - (S.m % 6)));
  popup(
    summitNames[S.summit],
    hall(delegates()[0], 6) +
      '<p>Six of nine delegates must support a proposal. Relations, bloc ties, personality and your address influence each vote.</p><div class="delegates">' +
      delegates()
        .map((k) =>
          btn(
            'meet:' + k,
            flag(k) + ' ' + name(k) + '<small>' + S.world[k].leader + ' · ' + S.world[k].trait + '</small>',
          ),
        )
        .join('') +
      '</div>' +
      group(
        btn('meet:speech', 'Give a speech'),
        btn('side', 'Side deal'),
        btn('vote:3', 'Walk out'),
        btn('vote:4', 'Cause an incident'),
      ) +
      label('Propose a resolution') +
      group(
        btn('vote:0', 'Trade corridor'),
        btn('vote:1', 'Arms freeze'),
        btn('vote:2', 'Climate fund', '', !unlocked() && S.s.cash < 12 ? 'Requires $12B' : ''),
      ),
    'full',
  );
}
function vote(j) {
  let lines = '',
    yes = 0;
  if (j < 3) {
    for (let k of delegates()) {
      let a = S.world[k],
        support =
          rel(k) * 0.38 +
            (ally(S.home, k) ? 14 : 0) +
            (S.speech ? 13 : 0) +
            (j === 1 && a.trait === 'Hawk'
              ? -28
              : j === 2 && a.trait === 'Idealist'
                ? 27
                : j === 0 && a.gdp > 2000
                  ? 13
                  : 0) +
            dice(100) >
          52;
      yes += +support;
      relations(k, support ? 4 : -2);
      lines += row(flag(k) + ' ' + name(k), support ? 'In favor' : 'Against');
      if (support && j === 0 && yes <= 2 && !S.trade.includes(k) && !war(k) && !S.sanctions.includes(k))
        S.trade.push(k);
    }
    change({ rep: yes >= 6 ? 7 : -3, approval: yes >= 6 ? 3 : -2 });
    if (j === 1 && yes >= 6) change({ stability: 4, loyalty: -4 });
    if (j === 2 && yes >= 6) change({ cash: unlocked() ? 0 : -12, rep: 5 });
    if (yes >= 6) award('Consensus builder');
  } else {
    change({ rep: j === 3 ? -5 : -12, power: 5 });
    for (let k of delegates()) relations(k, j === 3 ? -2 : -8);
  }
  let t =
    summitNames[S.summit] +
    ' · ' +
    (j >= 3
      ? j === 3
        ? 'Walkout'
        : 'Diplomatic incident'
      : (yes >= 6 ? 'Passed' : 'Rejected') + ' · ' + yes + '/9');
  S.summit = -1;
  S.speech = false;
  closeModal();
  finish(t, delegates(), true);
  if (!S.ending)
    popup('Summit outcome', '<h2>' + t + '</h2>' + lines + btn('event', 'Morning briefing', 'gold'));
}
