'use strict';
function orbitalUnlocked() {
  try {
    return !!localStorage.getItem('orbital');
  } catch {
    return false;
  }
}
function decorate() {
  $('#mobileBrief').textContent = S.alert || S.crisis ? 'Alert' : 'Briefing';
  $('#watch').innerHTML = icon('radio', 16) + ' Watch TV';
  $('#watch').classList.toggle('urgent', !!S.alert);
  if (S.crisis || S.dyn || S.alert || S.summit >= 0) {
    let a = S.crisis ? 'crisis' : S.alert ? 'attack' : S.summit >= 0 ? 'summit' : 'dynamic',
      n = S.crisis || S.urgent || summitNames[S.summit] || S.dyn?.title;
    if (a !== 'summit')
      $('#brief .hero').outerHTML = btn(
        a,
        photo(S.crisis || S.alert ? 1 : 4) +
          '<div class="shade"></div><span class="priority">Live bulletin</span><b>' +
          esc(n) +
          '</b>',
        'hero',
      );
  }
  $('#tools').insertAdjacentHTML(
    'afterbegin',
    btn(
      'aiLog',
      points != null ? 'Intel ' + esc(points) : endpoint ? 'Intel online' : 'Local engine',
      'hide signal',
    ),
  );
  if (S.m >= 12)
    try {
      localStorage.setItem('orbital', '1');
    } catch {}
  if (!$('#brief .onboard'))
    $('#brief').insertAdjacentHTML(
      'beforeend',
      group(btn('office', 'Office'), btn('setup', 'New game'), btn('help', 'Guide')),
    );
}
function handleExtra(a, k, b, i, j) {
  let s = S.s,
    h = S.home,
    p = S.player;
  if (a === 'quick' || a === 'daily') {
    let day = Number(new Date().toISOString().slice(0, 10).replaceAll('-', ''));
    archiveCurrentCampaign();
    newGame('USA', '', 0, a === 'daily' ? day % 8 : 0, 0, a === 'daily' ? { seed: day, daily: true } : {});
    closeModal();
    render();
    cutscene('Inauguration', 'Welcome to the presidency.', 3);
    return true;
  }
  if (a === 'report') {
    report();
    return true;
  }
  if (a === 'card') {
    scoreCard();
    return true;
  }
  if (a === 'rewind') {
    archives();
    return true;
  }
  if (a === 'back' || a === 'undo') {
    recall(a === 'undo' ? -1 : i);
    return true;
  }
  if (a === 'read' || a === 'write') {
    try {
      if (a === 'read') {
        if (restore(localStorage.getItem('slot' + i))) {
          undo = [];
          past = [];
        }
      } else {
        localStorage.setItem('slot' + i, JSON.stringify(S));
        saveDialog();
        toast('Slot saved');
      }
    } catch {
      toast('Storage unavailable. Export a save code instead.');
    }
    return true;
  }
  if (a === 'clock') {
    clockSet(i);
    closeModal();
    toast(i ? 'One month every ' + i + 's' : 'Paused');
    return true;
  }
  if (a === 'setting') {
    settingsState[k] = !settingsState[k];
    applySettings();
    settings();
    paint();
    return true;
  }
  if (a === 'aiLog') {
    aiHistory();
    return true;
  }
  if (a === 'debug') {
    S.cheated = true;
    if (!i) S.m = clamp(int(+$('#jump').value), 0, S.term - 1);
    if (i === 1) {
      let v = $('#dstat').value;
      adjust(v, +$('#val').value - s[v]);
    }
    if (i === 2) S.events = [+$('#dev').value];
    if (i === 3) startWar(S.agents.find((x) => !ally(h, x) && !war(x)) || S.agents[0], h);
    if (i >= 4 && i < 9) {
      S.crisis = ['Missile alert', 'Coup in progress', 'Pandemic', 'Hostage crisis', 'Financial collapse'][
        i - 4
      ];
      S.alert = S.agents[0];
    }
    if (i === 9) {
      S.crisis = '';
      S.m = S.term - 1;
      S.summit = -1;
      S.events = [];
      S.dyn = null;
      closeModal();
      month();
      return true;
    }
    closeModal();
    render();
    if (i === 2) showEvent();
    if (S.crisis) crisisRoom();
    return true;
  }
  if (a === 'brief' && (S.crisis || S.alert || S.dyn || S.summit >= 0)) {
    if (S.crisis) crisisRoom();
    else if (S.alert) attackRoom();
    else if (S.dyn) dynamicEvent();
    else summit();
    return true;
  }
  if (sceneAction(a, k, b, i, j)) return true;
  if (S.ending) return false;
  const doOrder = (cost, fn, key = '') => {
    if (!spend(cost, key)) return;
    let t = fn();
    finish(t || 'Order recorded', [h], true);
  };
  switch (a) {
    case 'attack':
      attackRoom();
      break;
    case 'crisis':
      crisisRoom();
      break;
    case 'resolve':
      resolveCrisis(i);
      break;
    case 'respond':
      respond(i);
      break;
    case 'yield':
      popup(
        'Capitulation',
        '<p>Surrender ends your presidency and transfers control to a puppet government.</p>' +
          btn('capitulate', 'Confirm surrender', 'danger'),
      );
      break;
    case 'capitulate':
      S.ending = 'Capitulation · puppet government';
      render();
      break;
    case 'dyn':
      resolveDynamic(i);
      break;
    case 'dynamic':
      dynamicEvent();
      break;
    case 'exploit':
      S.dyn = null;
      change({ cash: 12, rep: -8 });
      closeModal();
      finish('Profited from the global crisis');
      break;
    case 'clarify':
      closeModal();
      $('#order').value = S.last + ' ';
      $('#order').focus();
      break;
    case 'bill':
      legislation(i);
      break;
    case 'confidence':
      confidence();
      break;
    case 'court':
      if (S.bill >= 0) {
        if (!i) {
          S.bill = -1;
          change({ trust: 6, power: -3 });
          finish('Court ruling respected');
        } else if (!unlocked() && s.cash < -(bills[S.bill][1].cash || 0)) toast('Treasury too low');
        else if (spend()) {
          S.court = clamp(S.court - 18);
          change(i === 1 ? { corrupt: 8, trust: -6 } : { trust: -9, order: -4 });
          passLaw(S.bill);
        }
      }
      break;
    case 'rest':
      doOrder(
        0,
        () => {
          p.health = clamp(p.health + 7);
          p.stress = clamp(p.stress - 23);
          adjust('rival', 3);
          return 'Presidential leave announced';
        },
        'rest',
      );
      break;
    case 'heir':
    case 'deputy':
      doOrder(
        0,
        () => {
          p.successor = a === 'heir' ? p.family : S.ministers[4].n;
          change({ corrupt: a === 'heir' ? 4 : 0, power: 2 });
          return p.successor + ' named successor';
        },
        'heir',
      );
      break;
    case 'pander':
      doOrder(
        4,
        () => {
          S.factions[i].app = clamp(S.factions[i].app + 12);
          return factionDefs[i][0] + ' receive grant';
        },
        a + i,
      );
      break;
    case 'allBuild':
      panel('domestic', 'Regions');
      toast('Select a region, then Build here.');
      break;
    case 'buildHere':
      construct(i);
      break;
    case 'site':
      buildSite(i, j);
      break;
    case 'routes':
      layer = 6;
      act('reset');
      break;
    case 'route': {
      let [n, x, y, g] = routes[i];
      popup(
        n,
        '<p>' +
          name(x) +
          ' / ' +
          name(y) +
          ' · ' +
          goods[g] +
          '</p>' +
          group(
            btn(
              'block:' + i,
              S.blocks.includes(i) ? 'Reopen passage' : 'Blockade $6B',
              '',
              S.blocks.includes(i) || S.units.some((u) => u.b === 1 && u.loc === 'base')
                ? ''
                : 'A naval formation must be at home base.',
            ),
            chip(x),
            chip(y),
          ),
      );
      break;
    }
    case 'block': {
      let active = S.blocks.includes(i);
      doOrder(active ? 0 : 6, () => {
        let [, x, y] = routes[i];
        if (active) {
          S.blocks = S.blocks.filter((b) => b !== i);
          let u = S.units.find((u) => u.patrol === i);
          if (u) {
            u.loc = 'base';
            delete u.patrol;
          }
        } else {
          let u = S.units.find((u) => u.b === 1 && u.loc === 'base');
          u.loc = x === h ? y : x;
          u.patrol = i;
          S.blocks.push(i);
          relations(x, -14);
          relations(y, -14);
          adjust('rep', -4);
        }
        closeModal();
        return routes[i][0] + (active ? ' reopened' : ' blockaded');
      });
      break;
    }
    case 'goods':
      doOrder(
        !j ? 5 : 0,
        () => {
          if (!j) S.stock[i] = clamp(S.stock[i] + 18);
          if (j === 1 && S.stock[i] >= 12) {
            S.stock[i] -= 12;
            adjust('cash', 3);
          }
          if (j === 2) S.stored[i] = !S.stored[i];
          if (j === 3) {
            let k = S.agents.find((k) => !ally(h, k)) || S.agents[0];
            if (!S.sanctions.includes(k)) S.sanctions.push(k);
            relations(k, -15);
            S.stock[i] = clamp(S.stock[i] + 6);
            return goods[i] + ' embargo on ' + raw(k);
          }
          return goods[i] + ' policy updated';
        },
        'goods' + i,
      );
      break;
    case 'global':
      if (!S.dyn)
        S.dyn = {
          title: 'International aid appeal',
          summary: 'Partners request emergency relief.',
          choices: ['Lead the coalition', 'Free-ride'],
          global: true,
        };
      dynamicEvent();
      break;
    case 'refuge':
      doOrder(
        0,
        () => {
          S.refugees = Math.max(0, S.refugees - 25000);
          change(
            [
              { rep: 6, order: -3 },
              { order: 2, rep: -5 },
              { power: 4, rep: -10 },
            ][i],
          );
          return 'Border policy updated';
        },
        'refuge',
      );
      break;
    case 'research':
      S.research[i].cost = j;
      finish(projects[i] + ' budget set');
      break;
    case 'space':
      doOrder(15 + i * 10, () => {
        S.sat.push(i);
        change({ rep: i === 3 ? 12 : 4, trust: i === 1 ? 8 : 1 });
        if (i === 3) award('Lunar pioneer');
        return satNames[i] + ' mission successful';
      });
      break;
    case 'spyCost':
      S.spyBudget = i;
      finish('Intelligence allocation updated');
      break;
    case 'spy':
      diplomacy($('#foreign').value, 5);
      break;
    case 'counter':
      doOrder(
        5,
        () => {
          S.shield = S.shield.map((v) => clamp(v + 5));
          p.exposure = clamp(p.exposure + 2);
          return 'Counterintelligence removes a mole';
        },
        a,
      );
      break;
    case 'steal':
      doOrder(
        7,
        () => {
          let x = $('#foreign').value;
          if (dice(100) < quality()) {
            S.research[dice(7)].progress += 10;
            S.tech = clamp(S.tech + 1, 1, 10);
            return 'Research recovered';
          }
          relations(x, -22);
          return 'Agents exposed in ' + raw(x);
        },
        a,
      );
      break;
    case 'net':
      doOrder(
        [4, 6, 9][j],
        () => {
          if (!j) {
            S.shield[i] = clamp(S.shield[i] + 20);
            return networks[i] + ' defenses upgraded';
          }
          let x = $('#foreign').value,
            y = S.world[x];
          if (dice(100) > quality()) {
            relations(x, -18);
            adjust('rep', -6);
            return 'Operation traced to your office';
          }
          if (i === 1) y.gdp = round(Math.max(0.1, y.gdp * 0.96));
          else if (i === 3) y.force[0] = Math.max(1, y.force[0] - 7);
          else y.stab = clamp(y.stab - 9);
          if (j === 2) {
            let third = S.agents.find((a) => a !== x);
            splitPact(x, third);
            return raw(x) + ' blames ' + raw(third);
          }
          return raw(x) + ' · ' + networks[i] + ' disrupted';
        },
        'net' + i,
      );
      break;
    case 'interfere':
      covert(k, j, [9, 6, 18][j]);
      break;
    default:
      return false;
  }
  return true;
}
document.addEventListener('input', (e) => {
  let t = e.target;
  if (t.id === 'volume') {
    settingsState.volume = +t.value / 100;
    applySettings();
  }
  if (t.id === 'bill') $('#billText').textContent = effectText(bills[+t.value][1]);
  if (t.id === 'scrub') $('#record').innerHTML = recordCard(+t.value);
});
