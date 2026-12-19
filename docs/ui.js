'use strict';
// Rendering is kept separate from policy mutations. A drawer preserves the map and command bar.
const navItems = [
  ['world', 'globe', 'World Map'],
  ['presBrief', 'sun', 'Briefing'],
  ['office', 'bank', 'Office'],
  ['economy', 'trend', 'Economy'],
  ['military', 'shield', 'Military'],
  ['diplomacy', 'flag', 'Diplomacy'],
  ['domestic', 'people', 'Domestic'],
  ['cabinet', 'case', 'Cabinet'],
  ['intel', 'eye', 'Intel'],
  ['overview', 'chart', 'Overview'],
  ['legacyDashboard','star','Legacy'],
  ['hub', 'menu', 'More'],
  ['save', 'save', 'Save'],
];
const titles = {
  fortune: 'My Fortune',
  resources: 'Resources & trade',
  science: 'Research & space',
  assembly: 'Legislature & courts',
  security: 'Security service',
  people: 'People & factions',
  media: 'Press room',
  library: 'Presidential Library',
  ...Object.fromEntries(navItems.map(([k, , n]) => [k, n])),
  log: 'Activity log',
  nation: 'National indicators',
  brief: 'Morning briefing',
  find: 'Explore the world',
};
const departments = {
  hub: () => hub(),
  fortune: () => fortune(),
  resources: () => resources(),
  science: () => science(),
  assembly: () => assembly(),
  security: () => security(),
  people: () => peoplePanel(),
  media: () => media(),
  library: () => libraryPanel(),
  economy,
  military,
  diplomacy: diplomacyPanel,
  domestic,
  cabinet,
  intel: intelPanel,
  overview,
  log: logHtml,
  nation: indicators,
  brief: briefBody,
  find: searchBody,
};
const metrics = [
  ['approval', 'people', '#53d6a7'],
  ['stability', 'scale', '#76adff'],
  ['gdp', 'trend', '#ecc16f'],
  ['cash', 'bank', '#eac477'],
  ['strength', 'shield', '#f27d7d'],
  ['rep', 'globe', '#a898fa'],
];
let toastTimer,
  firstRun = false,
  loading = false,
  lastStats = {},
  audio;
const modal = $('#modal'),
  sheet = $('#sheet');
function toast(t) {
  (modal.open ? modal : document.body).append($('#toast'));
  $('#toast').textContent = t;
  $('#toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 3300);
}
function beep() {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    let o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.value = 570;
    o.connect(g);
    g.connect(audio.destination);
    g.gain.setValueAtTime(settingsState.volume * 0.065, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.09);
    o.start();
    o.stop(audio.currentTime + 0.1);
  } catch {}
}
function popup(t, html, cls = '') {
  stopAudio();
  document.body.append($('#toast'));
  modal.className = cls;
  modal.innerHTML =
    '<div class="top"><h2>' +
    t +
    '</h2>' +
    ib('dismiss', 'close', 'Close dialog') +
    '</div><div class="body">' +
    html +
    '</div>';
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function closeModal() {
  stopAudio();
  if (modal.open) modal.close();
}
function tabs(key, ts) {
  if (!ts.includes(tab)) tab = ts[0];
  return (
    '<div class="tabs">' + ts.map((n) => btn(key + ':' + n, n, n === tab ? 'active' : '')).join('') + '</div>'
  );
}
function panel(k, t = '') {
  closeModal();
  tab = t;
  view = k;
  if (!['country', 'region'].includes(k)) {
    selected = '';
    region = -1;
  }
  render();
  sheet.scrollTop = 0;
}
function closePanel(update = true) {
  view = selected = tab = '';
  region = -1;
  sheet.hidden = true;
  if (update) render();
}
function drawPanel() {
  sheet.hidden = !view;
  if (!view) {
    sheet.innerHTML = '';
    return;
  }
  let prev = sheet.scrollTop,
    t = titles[view],
    body = '';
  if (view === 'country') {
    t = flag(selected) + name(selected);
    body = countryPanel(selected);
  } else if (view === 'region') {
    t = esc(atlas[selected].a[region][0]);
    body = regionPanel(selected, region);
  } else body = departments[view]();
  sheet.dataset.view = view;
  sheet.innerHTML =
    '<div class="top"><h2>' +
    t +
    '</h2>' +
    ib('close', 'close', 'Close panel') +
    '</div><div class="body">' +
    body +
    '</div>';
  sheet.scrollTop = prev;
}
function statVal(k, v = S.s[k]) {
  if (k === 'wealth') return '$' + round(v) + 'M';
  if (k === 'cash' && unlocked()) return '∞';
  return ['cash', 'debt', 'gdp'].includes(k)
    ? money(v)
    : int(v) + (['strength', 'rep'].includes(k) ? '' : '%');
}
function spark(k) {
  let a = S.history[k].slice(-13).concat(S.s[k]),
    min = Math.min(...a),
    diff = Math.max(1, Math.max(...a) - min);
  let pts = a.map((v, i) => i * 5 + ',' + round(23 - ((v - min) * 20) / diff)).join(' ');
  return (
    '<svg class="spark" viewBox="0 0 65 27" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.7" points="' +
    pts +
    '"/><polygon fill="currentColor" opacity=".09" points="0,27 ' +
    pts +
    ' 65,27"/></svg>'
  );
}
function stats() {
  $('#stats').innerHTML = metrics
    .map(([k, ic, color]) =>
      btn(
        'nation',
        '<span style="--c:' +
          color +
          '"><small>' +
          icon(ic, 17) +
          statNames[k] +
          '</small><b data-stat="' +
          k +
          '">' +
          statVal(k) +
          '</b>' +
          spark(k) +
          '</span>',
      ),
    )
    .join('');
  if (!reduced())
    for (let el of all('[data-stat]')) {
      let k = el.dataset.stat,
        a = lastStats[k],
        b = S.s[k];
      if (a === b || a == null) continue;
      let start = performance.now();
      function f(time) {
        let x = clamp((time - start) / 400, 0, 1);
        el.textContent = statVal(k, a + (b - a) * x);
        if (x < 1 && el.isConnected) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    }
  lastStats = { ...S.s };
}
function indicators() {
  return (
    '<p>' +
    name(S.home) +
    ' · ' +
    date() +
    '</p>' +
    trends() +
    historyKeys.map((k) => row(statNames[k], statVal(k) + ' ' + spark(k))).join('') +
    '<p>Initial history is simulated. Charts then follow your last 12 months.</p>'
  );
}
function logHtml() {
  return S.log
    .map(
      (x) =>
        '<div class="entry"><small>' +
        date(x.m) +
        (x.major ? ' · Executive record' : '') +
        '</small><p>' +
        esc(x.t) +
        '</p></div>',
    )
    .join('');
}
function searchBody() {
  return (
    '<input type="search" id="search" aria-label="Search countries and regions" placeholder="Search countries and regions…"><div id="results">' +
    searchList('') +
    '</div>'
  );
}
function searchList(t) {
  t = t.toLowerCase();
  let a = ids.filter((k) => (raw(k) + ' ' + k).toLowerCase().includes(t)).map(chip);
  if (t)
    for (let k of ids)
      atlas[k].a.forEach(([n], i) => {
        if (n.toLowerCase().includes(t))
          a.push(btn('region:' + k + ':' + i, flag(k) + esc(n) + ' · ' + k, 'chip'));
      });
  return a.join('') || '<p>No matches. Try a shorter name.</p>';
}
function overview() {
  return (
    tabs('overview', ['World', 'Blocs', 'Conflicts', 'Timeline']) +
    (tab === 'Blocs'
      ? alliancesGraphic() +
        blocs
          .map(
            ([n, c], i) =>
              '<article><b style="color:' +
              c +
              '">◆</b> ' +
              n +
              '<p>' +
              ids
                .filter((k) => bloc(k) === i)
                .map(chip)
                .join('') +
              '</p></article>',
          )
          .join('')
      : tab === 'Conflicts'
        ? warsPanel()
        : tab === 'Timeline'
          ? logHtml()
          : econTree() +
            [true, false]
              .map((g) => {
                let stat = (k) => (g ? S.world[k].gdp : sum(S.world[k].force));
                return (
                  label(g ? 'Largest economies' : 'Strongest militaries') +
                  ids
                    .slice()
                    .sort((a, b) => stat(b) - stat(a))
                    .slice(0, 10)
                    .map((k) => row(chip(k), g ? money(stat(k)) : stat(k)))
                    .join('')
                );
              })
              .join(''))
  );
}
function priorityAction(){
 if(S.crisis)return 'crisis';
 if(S.dyn)return 'dynamic';
 if(S.almanac?.alert!=null)return 'calendar';
 if(S.events.length)return 'event';
 if(S.summit>=0)return 'summit';
 if(S.alert)return 'attack';
 return '';
}
function deskNext(){
 const recent=S.lastDecision?.month===S.m?S.lastDecision:null,war=S.wars.find(w=>w.p.includes(S.home));
 const regionIndex=S.regions.reduce((best,r,i)=>ownRegion(i)&&r.problem&&(best<0||r.unrest>S.regions[best].unrest)?i:best,-1);
 const idea=war?['conflict:'+war.p.join(':'),'Inspect the front',war.p.map(raw).join(' / ')+' · '+(war.fatigue||0)+'% exhaustion']:
  pendingTreaties().length?['treaties','Review offers','You have an open negotiation.']:
  regionIndex>=0?['region:'+S.home+':'+regionIndex,'Visit '+S.regions[regionIndex].n,S.regions[regionIndex].problem+' · '+round(S.regions[regionIndex].unrest)+' unrest']:
  S.s.cash<50||ledger().net<0?['forecast','Compare tax rates','The treasury is under pressure.']:
  S.almanac?.voteMonth===S.m?['phoneDesk','Call a leader','Build support for your next diplomatic move.']:
  ['floor','Count the votes','Can you secure 51 votes for a bill?'];
 const next=priorityAction();
 return '<section class="agenda-now">'+(recent?'<small>DECISION FILED</small><b>'+esc(recent.label)+'</b><p>'+esc(recent.impact)+'</p>'+(recent.follow?'<p>'+esc(recent.follow)+'</p>':''):'')+
  (next?btn(next,next==='event'?'Decide now · free action':next==='calendar'?'Answer urgent call':'Open urgent briefing','gold wide'):
  '<small>ADVISOR / '+(unlocked()?'UNLIMITED':S.ap+' ORDERS LEFT')+'</small><p>'+esc(idea[2])+'</p>'+btn(idea[0],esc(idea[1]),'wide')+btn('calendar','Choose how far to advance →','gold wide'))+'</section>';
}
function briefBody() {
  let ev = events[S.events[0]],
    r = S.regions.filter((r) => r.problem).sort((a, b) => b.unrest - a.unrest)[0],
    w = S.wars[0],
    stock = S.shares.map((q, i) => [q.delta, i]).sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))[0],
    due = S.summit >= 0;
  let title = priorityAction()==='calendar'?'Urgent call':ev ? ev[1] : due ? summitNames[S.summit] : 'Plan your next move',
    img = due ? 3 : ev ? families[ev[0]][2] : 3,
    action = priorityAction()||'calendar';
  let news =
    [
          [
            w ? 1 : 3,
            w ? 'Conflict' : 'Diplomacy',
            w
              ? w.p.map(raw).join(' / ') + ' · Month ' + (w.age + 1)
              : 'Diplomats prepare for the next summit',
            w ? 'conflict:'+w.p.join(':') : 'summitInfo',
          ],
          [2, 'Economy', sectors[stock[1]] + ' shares ' + signed(stock[0]) + '%', 'economy:Markets'],
          r
            ? [4, 'Domestic', r.n + ' · ' + r.problem, 'region:' + S.home + ':' + S.regions.indexOf(r)]
            : [3, 'Domestic', 'Regional tensions ease', 'domestic'],
        ];
  return (
    (priorityAction()?'<button class="hero" data-a="' +
    action +
    '">' +
    photo(img) +
    '<div class="shade"></div><span class="priority ' +
    (!ev && !due ? 'done' : '') +
    '">' +
    icon(ev || due ? 'alert' : 'check', 14) +
    (action==='summit' ? 'Summit live' : 'Decision required') +
    '</span><b>' +
    title +
    '</b></button>':'')+deskNext()+
    (govState().terms[0]?.end===S.m?btn('electionDesk','Election night · results','gold wide'):'') +
    '<div class="newshead"><h3>Intelligence feed</h3>' +
    btn('presBrief', 'Full briefing', 'link') +
    '</div>' +
    news
      .map(([im, c, t, a]) =>
        btn(
          a,
          photo(im) + '<span><small class="cat' + im + '">' + c + '</small><b>' + esc(t) + '</b></span>',
          'news',
        ),
      )
      .join('') +
    (S.career?.phase==='president'?btn('careerAgenda','Campaign promises','gold wide'):'') + (firstRun
      ? '<div class="onboard"><b>Your first turn</b><p>Review the decision, issue up to six orders, then end the month.</p>' +
        group(btn('help', 'Quick guide', 'link'), btn('setup', 'New game', 'link')) +
        '</div>'
      : '')
  );
}
function render() {
  syncWorld();
  save();
  stats();
  $('#nation').innerHTML =
    flag(S.home) +
    '<span><b>' +
    name(S.home) +
    '</b><small>' +
    govs[S.gov] +
    '</small></span>' +
    icon('down', 14);
  $('#tools').innerHTML =
    ib('help', 'help', 'How to play') +
    ib('sound', sound ? 'sound' : 'mute', sound ? 'Mute' : 'Enable sound') +
    ib('settings', 'settings', 'Game settings');
  $('#next').setAttribute('aria-label','Advance time · choose hour, day, week or month');
  $('#date').innerHTML =
    icon('calendar', 20) +
    '<span><b>' +
    gameTime() +
    '</b><small>' + ((S.calendarStart||2030)+Math.floor(S.m/12)) + ' · Turn ' +
    Math.min(S.m + 1, S.term) +
    ' / ' +
    S.term +
    '</small></span>';
  $('nav').innerHTML = navItems
    .map(([k, ic, n]) =>
      btn(k, icon(ic, 22) + '<span>' + n + '</span>', k === (view || 'world') ? 'active' : ''),
    )
    .join('');
  $('nav').querySelectorAll('button').forEach(b=>b.classList.toggle('mobile-primary',['world','presBrief','economy','military','hub'].includes(b.dataset.a)));
  $('#brief').innerHTML =
    '<div class="top">' +
    icon('sun', 22) +
    '<h2>Morning briefing</h2>' +
    ib('log', 'log', 'Activity log') +
    '</div>' +
    caseNotice()+briefBody();
  $('#ideas').innerHTML = icon('light', 17) + '<span>' + (unlocked() ? '∞' : S.ap + '/6') + ' orders</span>';
  $('#ideas').title = 'Suggested commands';
  $('#live').innerHTML = icon('radio', 17) + ' World news';
  let news = S.log
    .slice(0, 8)
    .map((x) => '<span>' + esc(x.t) + '</span>')
    .join('');
  $('#wire').innerHTML = '<div>' + news + news + '</div>';
  drawPanel();
  paint();
  if (S.ending) legacy();
  else decorate();
  if(typeof advisorQueue==='function')advisorQueue();
}
function setup(preset=0) {
  let select = (id, t, opts) => '<label>' + t + '<select id="' + id + '">' + opts + '</select></label>';
  popup(
    'New game',
    group(btn('quick', 'Quick Start', 'gold'), btn('daily', 'Daily challenge')) +
      charFields() +
      select('startGoal','Presidential ambition',opt(campaignGoals.map(x=>[x[0],x[1]]),'free')) +
      '<p>Customize your presidency. Your previous campaign is preserved as a recoverable local backup. Choose a scenario and ambition; you can change your ambition later.</p>' +
      select('home', 'Country or territory', countryOpts(S.home)) +
      '<label>Custom country name (optional)<input maxlength="35" id="rename" placeholder="Keep the geographic name"></label>' +
      select(
        'gov',
        'Government',
        opt(
          govs.map((v, i) => [i, v]),
          0,
        ),
      ) +
      select(
        'scenario',
        'Scenario',
        opt(
          scenarios.map((v,i)=>[i,v]),
          preset,
        ),
      ) +
      select(
        'difficulty',
        'Difficulty',
        opt(
          levels.map((v, i) => [i, v]),
          preset===11?2:0,
        ),
      ) +
      '<p>Sandbox grants unlimited funds and orders. Custom nations inherit the selected borders.</p>' +
      group(btn('start', 'Take office', 'gold'), btn('save', 'Save / load'), btn('dismiss', 'Resume')),
    'full',
  );
}
function help() {
  firstRun = false;
  popup(
    'Presidential field guide',
    '<h2>Welcome, President.</h2><p>1. Open the illustrated briefing. Choose a response to the crisis. The default scenario begins in the United States. Select the flag to begin a custom game.</p><p>2. You usually have six orders a month. Stress or poor health can reduce this. Type a command or use a department. Hover a disabled action for its requirement. The lightbulb offers example orders.</p><p>3. Select a country to negotiate. Zoom in or use search for provinces. Orange warnings mark unrest. Use grants, police or negotiations to bring it below 26.</p><p>4. End Turn advances one month. Resolve pending decisions and summits first. Sustain approval and general loyalty through the final month. Win the election or survive under executive rule.</p><p>Use + and − or pinch to zoom. Drag or use arrow keys to pan. Escape closes panels. Press / for the console. Select More for your fortune, research, reports and public events. Survive 12 months to unlock the Orbital race scenario. Campaigns autosave in this browser.</p><p>Fictional simulation. Try a compound order such as “Set income tax to 22% and fund healthcare with $12 billion.” The local planner applies supported operations; optional Claude proposals use the same validated operations. Unsupported orders can become explicit policy reviews.</p>' +
      group(btn('dismiss', 'Understood', 'gold'), btn('setup', 'New game')),
  );
}
function settings() {
  popup(
    'Game settings',
    config() +
      '<h2>Command intelligence</h2><p>' +
      (endpoint ? 'Proxy configured' : 'Local mode · no API key needed') +
      '. A configured proxy receives your orders, recent decisions and fictional game stats. Use only your own trusted endpoint.</p><label>Claude proxy URL<input id="url" type="url" placeholder="https://your-server.example/command" value="' +
      esc(endpoint) +
      '"></label><p>Leave blank for offline play. Never enter a key here.</p>' +
      group(
        btn('endpoint', 'Save endpoint', 'gold'),
        btn('sound', sound ? 'Mute sound' : 'Enable sound'),
        btn('setup', 'New game'),
        btn('save', 'Save / load'),
      ) +
      '<p>Geography and shaded relief by Natural Earth. Flags by flag-icons. Leaders, economic data and conflicts are simulated. Some regional seats are fictional.</p>',
  );
}
function saveDialog() {
  popup(
    'Save and restore',
    slots() +
      '<p>Autosave is ' +
      (save() ? 'active' : 'unavailable here') +
      '. Export a code before changing devices or starting over. Only load codes you created.</p><textarea id="code" rows="5" aria-label="Save code" placeholder="Paste an exported save code here"></textarea>' +
      group(btn('export', 'Export code', 'gold'), btn('import', 'Load code'), btn('downloadSave','Download JSON'),btn('uploadSave','Import JSON'),btn('setup', 'New game')) + '<input id="saveFile" type="file" accept="application/json,.json" hidden>',
  );
  const file=$('#saveFile');if(file)file.onchange=()=>importCampaignFile(file.files?.[0]);
}
function legacy() {
  const s = S.s,
    a = S.voted,
    d = atlas[S.home],
    win = a.filter((v) => v >= 50).length;
  let map = '';
  if (a.length) {
    let xx = d.a.map((r) => r[2]),
      yy = d.a.map((r) => r[3]),
      l = Math.min(...xx) - 420,
      t = Math.min(...yy) - 400;
    if (S.home === 'USA') {
      l = 5200;
      t = 5100;
    }
    map =
      exits() +
      '<h2>Results · ' +
      win +
      ' / ' +
      a.length +
      ' regions</h2><p>Teal · incumbent &nbsp; Coral · opposition</p><svg class="votes" viewBox="' +
      [
        l,
        t,
        S.home === 'USA' ? 6000 : Math.max(...xx) - l + 420,
        S.home === 'USA' ? 4000 : Math.max(...yy) - t + 500,
      ].join(' ') +
      '">' +
      d.a
        .map(
          ([n, , , , p], i) =>
            '<path style="animation-delay:' +
            Math.min(i * 0.1, 6) +
            's" d="' +
            p +
            '" fill="' +
            (a[i] >= 50 ? '#299c8c' : '#ab5159') +
            '"><title>' +
            esc(n) +
            ' ' +
            a[i] +
            '%</title></path>',
        )
        .join('') +
      '</svg><details><summary>All regional results</summary>' +
      S.regions.map((r, i) => row(esc(r.n), a[i] + '%')).join('') +
      '</details>';
  }
  popup(
    'Presidential legacy',
    '<div class="ending"><small>' +
      name(S.home) +
      ' / ' +
      date() +
      '</small><h1>' +
      esc(S.ending) +
      '</h1>' +
      legacyExtras() +
      '' +
      cards({
        Approval: s.approval + '%',
        GDP: money(s.gdp),
        Stability: s.stability + '%',
        Power: s.power + '%',
      }) +
      map +
      label('Achievements') +
      esc(S.medals.join(' · ') || 'No medals awarded') +
      label('What if?') +
      '<p>' +
      (S.decrees.includes(0)
        ? 'Keeping elections would have saved 12 approval points on the day of cancellation.'
        : S.wars.some((w) => w.p.includes(S.home))
          ? 'Peace would have saved $4B per active front each month.'
          : s.loyalty < 40
            ? 'Higher defense funding could have prevented losses in loyalty.'
            : 'Each one-point tax increase at current GDP would add $' +
              round(Math.max(800, s.gdp) / 1200) +
              'B monthly before growth effects.') +
      '</p>' +
      group(btn('setup', 'New game', 'gold'), btn('save', 'Save / load')) +
      label('Decision timeline') +
      S.decisions.map(([m, n]) => row(date(m), esc(n))).join('') +
      '</div>',
    'full',
  );
}
