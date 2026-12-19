'use strict';
// Monthly treasury and six-sector exchange. Values in billions.
const sectors = ['Energy', 'Technology', 'Banking', 'Defense', 'Consumer goods', 'Agriculture'],
  firms = ['Helio Power', 'Prism Systems', 'Civic Bank', 'Aegis Works', 'Harbor Retail', 'Greenbelt Foods'];
const controls = {
  tax: ['Income tax', 5, 55],
  rate: ['Interest rate', 0, 20],
  reg: ['Regulation', 0, 100],
  tariff: ['Tariffs', 0, 45],
  trade: ['Trade openness', -5, 5],
  health: ['Healthcare', 0, 24],
  education: ['Education', 0, 24],
  police: ['Police', 0, 24],
  defense: ['Defense', 0, 36],
  welfare: ['Social support', 0, 24],
  media: ['Press freedom', 0, 100],
  migration: ['Immigration', 0, 100],
};
function ledger(p = S.policy) {
  const s = S.s,
    scale = Math.max(s.gdp, 800) / 1200,
    base = scale * 18.74,
    programs = S.spyBudget + sum(S.research.map((r) => r.cost)),
    income =
      Math.max(55 - scale * 2.5, 0) +
      scale * (p.tax + 0.08 * p.tariff + 0.25 * p.trade) +
      S.trade.length * 4 +
      sum(S.shares.map((x) => x.owned * 0.01 * x.p + (x.nat ? 2 : 0))) -
      S.embargo.length * 3,
    sectors = p.health + p.education + p.police + p.defense + p.welfare,
    regional = sum(S.regions.map((r,i) => ownRegion(i)?r.budget:0)),
    interest = (s.debt * p.rate) / 1200,
    maintenance = upkeep();
  return {
    programs,
    income: round(income),
    base: round(base),
    sectors,
    regional,
    interest: round(interest),
    maintenance: round(maintenance),
    net: round(income - programs - base - sectors - regional - interest - maintenance),
  };
}
function financeMonth() {
  let { net } = ledger(),
    s = S.s,
    p = S.policy;
  if (!unlocked()) {
    if (s.cash + net < 0) {
      adjust('debt', -(s.cash + net));
      change({ approval: -3, rep: -2, inflation: 0.6 });
      notice('Emergency borrowing covers the treasury shortfall', [S.home]);
    }
    adjust('cash', net);
  }
  let g = round(
    clamp(
      2.5 +
        (p.education - 8) * 0.16 +
        (p.health - 8) * 0.08 +
        (p.migration - 45) * 0.018 +
        0.45 * S.trade.length +
        0.28 * p.trade -
        (p.tariff - 6) * 0.08 -
        (p.rate - 4) * 0.34 -
        (p.tax - 24) * 0.27 -
        (p.reg - 45) * 0.023 -
        s.corrupt * 0.02 +
        (0.5 - rand()) * 3 -
        S.wars.filter((w) => w.p.includes(S.home)).length * 2 -
        S.fallout * 0.4 -
        S.embargo.length * 0.6 -
        (s.stability < 40 ? 3 : 0),
      -20,
      15,
    ),
  );
  S.world[S.home].growth = g;
  change({
    gdp: (s.gdp * g) / 1200,
    inflation: (3.3 - s.inflation) * 0.14 + (4 - p.rate) * 0.22 + (p.tariff - 6) * 0.024 + (g - 2) * 0.08,
    jobs: (5.5 - s.jobs) * 0.12 + (2 - g) * 0.14,
    order: (p.police - 6) * 0.25 + (p.welfare - 7) * 0.15 - (s.jobs > 10 ? 2 : 0.5),
    approval: clamp(
      (p.health + p.welfare - 15) * 0.15 +
        (24 - p.tax) * 0.29 +
        (g - 2) * 0.18 -
        (s.inflation > 7 ? 2 : 0) -
        (s.debt > s.gdp * 1.3 ? 2 : 0) -
        (S.level === 1 ? 0.8 : 0),
      -7,
      4,
    ),
    corrupt: (45 - p.reg) * 0.018 + (70 - p.media) * 0.011,
    power: (65 - p.media) * 0.018,
  });
  if (S.fallout) S.fallout--;
  for (let [i, q] of S.shares.entries()) {
    let bias = [
        p.tariff * 0.04,
        S.tech * 0.22,
        p.rate * 0.22,
        S.wars.length * 1.8,
        (s.approval - 50) * 0.09,
        2 - p.tariff * 0.15,
      ][i],
      d = (rand() - 0.47) * 13 + g * 0.5 + bias - 1 - p.rate * 0.31 + (45 - p.reg) * 0.047;
    q.bubble = clamp(q.bubble + int(d) + (q.regulated ? -7 : 1), 0, 60);
    if (q.bubble >= 36 && dice(3) === 0) {
      d = -32;
      q.bubble = 0;
      change({ approval: -3, jobs: 0.6 });
      notice(sectors[i] + ' bubble bursts · shares plunge', [S.home]);
    }
    if (q.owned && dice(45) === 0) {
      change({ corrupt: 6, approval: -4 });
      notice('Insider trading probe at ' + firms[i], [S.home], true);
    }
    marketMove(i, d * (q.regulated ? 0.55 : 1));
  }
}
function marketMove(i, d) {
  let q = S.shares[i];
  q.delta = round(clamp(d, -65, 50));
  q.p = round(clamp(q.p * (1 + q.delta / 100), 5, 2500));
}
function budgetField(i) {
  return (
    '<div class="actions"><input id="fund' +
    i +
    '" aria-label="Monthly funding in billions" type="number" min="0" max="10" value="' +
    S.regions[i].budget +
    '">' +
    btn('fund:' + i, 'Set $B / mo') +
    '</div>'
  );
}
function policyFields(keys) {
  return (
    keys
      .map((k) => {
        let [n, a, b] = controls[k],
          v = S.policy[k];
        return (
          '<label class="range">' +
          n +
          '<input aria-label="' +
          n +
          '" type="range" min="' +
          a +
          '" max="' +
          b +
          '" data-p="' +
          k +
          '" value="' +
          v +
          '"><output>' +
          v +
          (b === 24 || b === 36 ? 'B' : k === 'trade' ? '' : '%') +
          '</output></label>'
        );
      })
      .join('') +
    '<p id="projection">Monthly balance · ' +
    signed(ledger().net) +
    'B</p>' +
    btn('policy', 'Enact changes', 'gold', reason(0, 'policy' + view))
  );
}
function staged() {
  let p = { ...S.policy };
  for (let el of all('[data-p]')) p[el.dataset.p] = Number(el.value);
  return p;
}
function enact() {
  let p = staged();
  if (Object.keys(p).every((k) => p[k] === S.policy[k])) return toast('Adjust a slider first.');
  if (!spend(0, 'policy' + view)) return;
  change({
    approval: clamp((S.policy.tax - p.tax) * 0.3, -6, 4),
    rep: clamp((p.media - S.policy.media) * 0.1, -5, 5),
  });
  S.policy = p;
  if (p.media > 60) S.decrees = S.decrees.filter((j) => j !== 1);
  finish('Policy signed · monthly balance ' + signed(ledger().net) + 'B', [S.home], true);
}
const marketActs = ['Buy stake', 'Sell stake', 'Bail out', 'Regulate', 'Nationalize', 'Intervene'];
function marketCost(i, j) {
  let q = S.shares[i];
  return [round(q.p * 0.1), 0, 14, 2, round(q.p * 0.34), 6][j];
}
function marketReason(i, j) {
  let q = S.shares[i];
  return j === 1 && !q.owned
    ? 'No holdings'
    : j === 0 && q.owned >= 4
      ? 'Holding limit'
      : j === 4 && q.nat
        ? 'Already state owned'
        : reason(marketCost(i, j), 'market' + i);
}
function tradeStock(i, j) {
  let q = S.shares[i],
    c = marketCost(i, j);
  if (marketReason(i, j) || !spend(c, 'market' + i)) return;
  if (j === 0) {
    q.owned++;
    adjust('corrupt', 1);
  }
  if (j === 1) {
    q.owned--;
    adjust('cash', q.p * 0.1);
  }
  if (j === 2) change({ jobs: -0.4, approval: -2, corrupt: 2 });
  if (j === 3) q.regulated = !q.regulated;
  if (j === 4) {
    q.nat = true;
    change({ power: 5, rep: -5, approval: -3 });
  }
  if (j === 5) adjust('corrupt', 3);
  marketMove(i, [2, -1, 13, q.regulated ? -3 : 4, -9, 8][j]);
  finish(marketActs[j] + ' · ' + firms[i]);
}
function economy() {
  let l = ledger();
  return (
    group(btn('livingCosts','Cost of living'),btn('forecast','Tax forecast'),btn('exchange','National exchange','gold'),btn('fundDesk','Sovereign fund'),btn('resources', 'Resources'), btn('science', 'Research'), btn('fortune', 'My Fortune')) +
    tabs('economy', ['Budget', 'Markets', 'States']) +
    (tab === 'Markets'
      ? '<p>Buy 10% stakes for dividends. Regulation reduces volatility. A bubble above 35 risks a crash.</p>' +
        S.shares
          .map(
            (q, i) =>
              '<article><b>' +
              firms[i] +
              ' · $' +
              q.p +
              '</b> <strong class="' +
              (q.delta < 0 ? 'red' : 'green') +
              '">' +
              signed(q.delta) +
              '%</strong><p>' +
              sectors[i] +
              ' · ' +
              q.owned * 10 +
              '% stake · Bubble ' +
              q.bubble +
              (q.regulated ? ' · Regulated' : '') +
              (q.nat ? ' · State owned' : '') +
              '</p>' +
              group(
                ...marketActs.map((n, j) =>
                  btn(
                    'stock:' + i + ':' + j,
                    (j === 3 && q.regulated ? 'Deregulate' : n) +
                      (marketCost(i, j) ? ' $' + marketCost(i, j) + 'B' : ''),
                    '',
                    marketReason(i, j),
                  ),
                ),
              ) +
              '</article>',
          )
          .join('')
      : tab === 'States'
        ? S.regions
            .map(
              (r, i) =>
                '<article>' +
                btn('region:' + S.home + ':' + i, esc(r.n), 'link') +
                ' · Unrest ' +
                r.unrest +
                '%' +
                budgetField(i) +
                '</article>',
            )
            .join('')
        : cards({
            Treasury: unlocked() ? '∞' : money(S.s.cash),
            'Monthly net': signed(l.net) + 'B',
            Debt: money(S.s.debt),
            Unemployment: round(S.s.jobs) + '%',
          }) +
          label('Monthly ledger · $B') +
          Object.entries(l)
            .map(([k, v]) => row(k, v))
            .join('') +
          label('Fiscal policy') +
          policyFields([
            'tax',
            'rate',
            'reg',
            'tariff',
            'trade',
            'health',
            'education',
            'welfare',
            'police',
            'defense',
          ]) +
          '<p>Higher taxes raise revenue and cost approval. High rates cool prices and raise debt service. Trade openness promotes growth. The base covers standing services.</p>' +
          group(
            btn('borrow', 'Issue $50B bonds', '', reason(0, 'bonds')),
            btn('repay', 'Repay $50B', '', S.s.debt < 50 ? 'Debt below $50B' : reason(50, 'bonds')),
          ))
  );
}
