'use strict';
// Declarative button dispatcher shared by map, panels and the language parser.
function chooseStation(i = null, k = '', branchId = null) {
  let units = S.units
    .map((u, j) => [j, catalog[u.id][0] + ' · ' + locName(u.loc)])
    .filter(([j]) => S.units[j].id !== 24 && !S.units[j].transit && (branchId===null||S.units[j].b===branchId));
  let locations = [
    ['base', 'Home base'],
    ...S.regions.map((r, j) => [S.home + '.' + j, r.n]).filter((_,j)=>ownRegion(j)),
    ...ids.filter((x) => x !== S.home).map((x) => [x, raw(x)]),
  ];
  popup(
    'Deploy forces',
    '<label>Formation<select id="formation">' +
      opt(units, i) +
      '</select></label><label>Station<select id="station">' +
      opt(locations, k) +
      '</select></label><p>Deployments cost $2B and 2 supply. Entering a non-allied country reduces relations.</p>' +
      btn('deploy', 'Confirm deployment', 'gold', units.length ? reason(2) : 'No units'),
  );
}
function act(token) {
  if (busy) return toast('Intel incoming…');
  let [a, k, b] = token.split(':'),
    i = Number(k),
    j = Number(b),
    s = S.s,
    h = S.home;
  if(a==='candidateSetup')return careerSetup();
  if(a==='candidateStart'){
    const p=document.querySelector('input[name=candidateParty]:checked')?.value||'dem';
    archiveCurrentCampaign();startCandidate({party:p,primary:$('#nominationRoute').value==='primary',name:$('#candidateName').value,age:$('#candidateAge').value,senate:$('#candidateState').value,slogan:$('#candidateSlogan').value});firstRun=false;closePanel(false);closeModal();render();showCareer();return;
  }
  if(careerGuardAction(a))return toast('Executive powers are locked until inauguration.');
  if(a==='careerAgenda')return popup('Election mandate & campaign promises',careerAgenda(),'full');
  if(a==='promise'){const p=S.career?.promises?.[i];if(p)return previewExecutive({source:'Election mandate',operations:[{kind:'policy',key:p.key,value:p.target}]},p.title+' campaign pledge');return;}
  if(dispatchWorld(a,k,b))return;
  if(mandateAction(a,k,b))return;
  if(handleGovernance(a,k,b,i,j))return;
  if(a==='commandHandbook'){closePanel();document.getElementById('guideToggle')?.click();return;}
  if(a==='executiveConfirm')return commitExecutive();
  if(a==='executiveLedger')return executiveLedger();
  if(a==='sandboxPanel')return sandboxPanel();
  if(a==='mediaCenter')return document.getElementById('mediaButton')?.click();
  if(a==='realNews')return document.getElementById('externalNews')?.click();
  if(a==='downloadSave')return downloadCampaign();
  if(a==='uploadSave')return document.getElementById('saveFile')?.click();
  if (handleExtra(a, k, b, i, j)) return;
  if (a === 'dismiss') {
    closeModal();
    if (S.ending && modal.className === 'full') return;
    return;
  }
  if (a === 'setup') return setup();
  if (a === 'save') return saveDialog();
  if (a === 'export') {
    let el = $('#code');
    el.value = encodeSave();
    el.select();
    try {
      navigator.clipboard.writeText(el.value).then(
        () => toast('Save code copied'),
        () => toast('Save code selected. Copy it now.'),
      );
    } catch {
      toast('Save code selected. Copy it now.');
    }
    return;
  }
  if (a === 'import') {
    let prev = S;
    try {
      let code = $('#code').value.trim();
      if (code.length > 3e6) throw Error();
      loadSave(new TextDecoder().decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0))));
      undo = [];
      past = [];
      closeModal();
      closePanel(false);
      render();
      toast('Campaign restored');
      if(careerLocked())showCareer();else hideCareer();
    } catch {
      S = prev;
      save();
      toast('Invalid or incompatible save code.');
    }
    return;
  }
  if (a === 'start') {
    archiveCurrentCampaign();
    newGame(
      $('#home').value,
      $('#rename').value,
      +$('#gov').value,
      +$('#scenario').value,
      +$('#difficulty').value,
      profile(),
    );
    firstRun = false;
    closeModal();
    render();
    cutscene('Inauguration', 'Sworn in as president of ' + S.name, 3);
    return;
  }
  if (a === 'help') return typeof advisorOpen==='function'?advisorOpen(true):help();
  if (a === 'settings') return settings();
  if (a === 'sound') {
    sound = !sound;
    settingsState.sound = sound;
    applySettings();
    beep();
    $('#tools').children[1].outerHTML = ib(
      'sound',
      sound ? 'sound' : 'mute',
      sound ? 'Mute' : 'Enable sound',
    );
    if (modal.open) settings();
    return;
  }
  if (a === 'endpoint') {
    let url = $('#url').value.trim();
    try {
      if (url) {
        let u = new URL(url);
        if (
          u.username ||
          u.password ||
          u.search ||
          u.hash ||
          (u.protocol !== 'https:' &&
            !(u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname)))
        )
          throw Error();
      }
    } catch {
      return toast('Use an HTTPS URL without secrets, or leave blank.');
    }
    endpoint = url;
    try {
      localStorage.setItem('sovereign.endpoint', url);
    } catch {}
    closeModal();
    toast(url ? 'Proxy configured' : 'Local command mode');
    return;
  }
  if (S.ending) return legacy();
  if (a === 'zoom') return zoomBy(i > 0 ? 1.55 : 1 / 1.55);
  if (a === 'reset') {
    closePanel();
    return fly(innerWidth < 650 ? geo(h)[0] : 18800, 10500, 1);
  }
  if (a === 'focus') {
    if (innerWidth < 951) closePanel();
    return focusMap(k || h, b == null ? -1 : j);
  }
  if (a === 'world' || a === 'close') {
    closePanel();
    closeModal();
    return;
  }
  if (a === 'country' || a === 'region') {
    selected = k;
    region = a === 'region' ? j : -1;
    panel(a);
    let [x, y] = point(geo(k));
    if (a === 'region' || x < 10 || y < 10 || x > W || y > H) focusMap(k, region);
    return;
  }
  if (a === 'intel' && k === '1')
    return popup(
      'Naval intelligence',
      photo(1, 'wide') +
        '<p>New exercises in the western Pacific have raised tensions. Our Atlantic fleet remains at normal readiness.</p>' +
        group(btn('country:CHN', 'Contact China'), btn('military:Fleet', 'Inspect fleet')),
    );

  if (a === 'bloc') {
    layer = 1;
    hoverBloc = -1;
    panel('overview', 'Blocs');
    return;
  }
  if (a === 'custom' || a === 'suggest') {
    closeModal();
    let input = $('#order');
    input.value =
      a === 'custom'
        ? 'Regarding ' + (b != null ? atlas[k].a[j][0] : raw(k)) + ', '
        : (S.suggest.length ? S.suggest : suggestions)[i];
    input.focus();
    return;
  }
  if (a === 'ideas')
    return popup(
      'Suggested orders',
      '<p>' +
        (endpoint ? 'Claude proxy' : 'Local mode') +
        ' · ' +
        (unlocked() ? 'Unlimited' : S.ap) +
        ' orders remaining. Select an example to edit it.</p>' +
        followups() +
        label('More actions') +
        group(
          btn('meet:press', 'Face the press'),
          btn('help', 'How to play'),
          btn('settings', 'Configure AI'),
        ),
    );
  if (a === 'turn') {
    firstRun = false;closeModal();
    return advance();
  }
  if (a === 'event') {
    closeModal();
    if (S.dyn) return dynamicEvent();
    return showEvent();
  }
  if (a === 'answer') return answer(i);
  if (a === 'summit') return summit();
  if (a === 'summitInfo')
    return S.summit >= 0
      ? summit()
      : popup(
          'Summit calendar',
          photo(3, 'wide') +
            Array.from({ length: 8 }, (_, n) => row(summitNames[n % 6], date(6 * (n + 1)))).join(''),
        );
  if (a === 'side')
    return popup(
      'Side negotiations',
      delegates()
        .map(
          (x) =>
            '<article>' +
            chip(x) +
            group(
              btn('dip:' + x + ':1', 'Trade deal', '', dipReason(x, 1)),
              ally(h, x)
                ? btn('dip:' + x + ':9', 'Break alliance')
                : btn('dip:' + x + ':0', 'Offer alliance', '', dipReason(x, 0)),
            ) +
            '</article>',
        )
        .join('') + btn('summit', 'Return to summit'),
    );
  if (a === 'vote') return vote(i);
  if (a === 'meet') return meeting(k);
  if (a === 'cab') return meeting('cab' + i);
  if (a === 'fire') return fire(i);
  if (a === 'local') return intervene(i, j);
  if (a === 'policy') return enact();
  if (a === 'fund') {
    if(!ownRegion(i))return toast('Region is no longer under your administration');
    let v = clamp(int(+$('#fund' + i).value), 0, 10);
    if (!spend()) return;
    S.regions[i].budget = v;
    return finish(S.regions[i].n + ' receives $' + v + 'B monthly');
  }
  if (a === 'stock') return tradeStock(i, j);
  if (a === 'tax') {
    if (!spend(0, 'tax')) return;
    S.policy.tax = clamp(S.policy.tax + i, 5, 55);
    adjust('approval', -i);
    return finish('Income tax set at ' + S.policy.tax + '%');
  }
  if (a === 'borrow' || a === 'repay') {
    let sign = a === 'borrow' ? 1 : -1;
    if (!spend(sign === 1 ? 0 : 50, 'bonds')) return;
    change({ debt: 50 * sign, cash: sign === 1 ? 50 : 0 });
    return finish('Debt ' + signed(50 * sign) + 'B');
  }
  if (a === 'dip' || a === 'war') {
    closeModal();
    return diplomacy(k, a === 'war' ? 7 : j, a === 'war');
  }
  if (a === 'battle') {closeModal();return battle(k,j);}
  if (a === 'mediate' || a === 'profit') {
    closeModal();let w = conflict(k, b);
    if (!w || !spend(a === 'profit' ? 0 : 8, a === 'profit' ? 'arms' : '')) return;
    if (a === 'profit') {
      change({ cash: 12, rep: -6, supply: -8 });
      return finish('Arms exports reported', [k, b]);
    }
    if (dice(100) < s.rep + 5) {
      peace(w);
      adjust('rep', 5);
      return finish('Mediation successful', [k, b], true);
    }
    return finish('Ceasefire talks fail', [k, b]);
  }
  if (a === 'buy' || a === 'build') return buy(i, a === 'build');
  if (a === 'station') return chooseStation(i);
  if (a === 'deploy') {
    let index = +$('#formation').value,
      loc = $('#station').value;
    closeModal();
    return deploy(index, loc);
  }
  if (a === 'tech' || a === 'lab') {
    if (!spend(a === 'tech' ? 25 : 30, a)) return;
    if (a === 'tech') S.tech = clamp(S.tech + 1, 1, 10);
    else S.lab = clamp(S.lab + 1, 0, 3);
    return finish('Research milestone reached');
  }
  if (a === 'upgrade' || a === 'retire') {
    if(S.units[i]?.transit)return toast('Wait for formation arrival');
    let u = S.units[i];
    if (!spend(a === 'upgrade' ? 8 : 0)) return;
    if (a === 'upgrade') {
      u.lvl++;
      u.hp = 100;
    } else {
      if (--u.q === 0) S.units.splice(i, 1);
      adjust('cash', catalog[u.id][1] * 0.15);
    }
    return finish(catalog[u.id][0] + (a === 'upgrade' ? ' upgraded' : ' retired'));
  }
  if (a === 'nThreat' || a === 'launch') {
    if (!S.world[h].nukes) return toast('Stockpile empty.');
    return popup(
      'Strategic command',
      '<p>Any launch causes global fallout. Nuclear powers and their allies may retaliate and end your presidency.</p><label>Target<select id="strategic">' +
        opt(
          ids.filter((x) => x !== h).map((x) => [x, raw(x)]),
          k || '',
        ) +
        '</select></label>' +
        btn(
          a === 'launch' ? 'authorize' : 'threat',
          a === 'launch' ? 'Review authorization' : 'Issue ultimatum',
          'danger',
          reason(),
        ),
    );
  }
  if (a === 'threat') {
    let x = $('#strategic').value;
    closeModal();
    if (!spend()) return;
    relations(x, -38);
    change({ rep: -10, power: 4 });
    return finish('Nuclear ultimatum issued to ' + raw(x), [x, h], true);
  }
  if (a === 'authorize') {
    let x = $('#strategic').value;
    return popup(
      'Final confirmation',
      '<h2 class="red">' +
        name(x) +
        '</h2><p>This action is irreversible in your campaign. Type LAUNCH to confirm.</p><input aria-label="Confirmation phrase" id="phrase" autocomplete="off">' +
        group(btn('strike:' + x, 'Launch', 'danger'), btn('dismiss', 'Abort')),
    );
  }
  if (a === 'strike') {
    if ($('#phrase').value !== 'LAUNCH') return toast('Confirmation does not match.');
    return launch(k);
  }
  if (a === 'afterStrike') {
    closeModal();
    return render();
  }
  if (a === 'decree') return decree(i);
  if (a === 'restore') {
    if (!spend()) return;
    S.gov = 0;
    S.decrees = [];
    S.policy.media = 85;
    change({ power: -25, rep: 9, approval: 7 });
    return finish('Democratic safeguards restored', [h], true);
  }
  if (a === 'campaign' || a === 'debate') {
    if (!spend(a === 'campaign' ? 8 : 0, a)) return;
    let v = a === 'campaign' ? 1 : dice(100) > s.rival ? 2 : -2;
    S.poll = clamp(S.poll + v, -5, 5);
    change({ approval: v, rival: -v });
    return finish(
      a === 'campaign'
        ? 'Regional campaign launched'
        : v > 0
          ? 'Debate win goes viral'
          : 'Opposition dominates the debate',
    );
  }
  if (a === 'probe' || a === 'surveil') {
    if (!spend(5, 'probe')) return;
    let ok = dice(100) < S.ministers[3].skill;
    change(
      ok
        ? a === 'probe'
          ? { corrupt: -5, loyalty: -2 }
          : { rival: -6, power: 3 }
        : { approval: -6, rep: -4 },
    );
    return finish(ok ? 'Intelligence operation succeeds' : 'Domestic operation exposed');
  }
  if (Object.hasOwn(departments, a)) {
    panel(a, k || '');
    if (a === 'find') $('#search').focus();
  }
}
document.addEventListener('click', (e) => {
  if (svg.contains(e.target)) return;
  let b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  beep();
  act(b.dataset.a);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'layer') {
    layer = +e.target.value;
    paint();
  }
});
document.addEventListener('input', (e) => {
  let el = e.target;
  if (el.id === 'search') $('#results').innerHTML = searchList(el.value);
  if (el.dataset.p) {
    let k = el.dataset.p;
    el.nextElementSibling.textContent =
      el.value + ([24, 36].includes(+el.max) ? 'B' : k === 'trade' ? '' : '%');
    $('#projection').textContent = 'Monthly balance · ' + signed(ledger(staged()).net) + 'B';
  }
});
$('#legend').onpointerover = (e) => {
  let b = e.target.closest('[data-b]');
  if (b) {
    hoverBloc = +b.dataset.b;
    colors();
  }
};
$('#legend').onpointerleave = () => {
  if (hoverBloc !== -1) {
    hoverBloc = -1;
    colors();
  }
};
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'customFollowup') { const order=$('#customFollowupText').value; closeModal(); return issue(order); }
  if (e.target.id === 'reply') issue($('#message').value, talk);
  else issue($('#order').value);
});
document.addEventListener('keydown', (e) => {
  if(document.querySelector('#campaignLobby[open]'))return;
  if (e.key === 'F8') {
    e.preventDefault();
    return debugPanel();
  }
  if (modal.open) return;
  if (!e.target.matches('input,select,textarea,button') && ['o', 't', 'p', '?', ' '].includes(e.key)) {
    e.preventDefault();
    return act({ o: 'office', t: 'tv', p: 'clock:0', '?': 'help', ' ': 'turn' }[e.key]);
  }
  if (e.key === 'Escape'&&document.body.classList.contains('map-expanded'))return act('mapFocus');
  if (e.key === 'Escape') closePanel();
  if (e.key === '/' && !e.target.matches('input,textarea,select')) {
    e.preventDefault();
    $('#order').focus();
  }
});
modal.oncancel = (e) => {
  if (busy) e.preventDefault();
  else stopAudio();
};
try {
  Object.assign(settingsState, JSON.parse(localStorage.getItem('sov.settings')));
} catch {}
sound = !!settingsState.sound;
applySettings();
initMap();
try {
  endpoint = localStorage.getItem('sovereign.endpoint') || '';
  loadSave(localStorage.getItem(saveKey));
} catch {
  firstRun = true;
  newGame();
}
if (innerWidth < 600) {
  cx = geo(S.home)[0];
  $('#order').placeholder = 'Issue a command…';
}
render();
clockSet(0);
