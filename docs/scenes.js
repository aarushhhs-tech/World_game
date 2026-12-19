'use strict';
// Lazy SVG scene primitives: portrait rig, screen, stage lights and synthesized sound.
let sceneTimer,
  ambient = [],
  voiceIndex = 0,
  venue = 0,
  host = true,
  channel = 0,
  sceneStep = 0;
const venues = [
  'Private hotline',
  'Bilateral visit',
  'State dinner',
  'Secret meeting',
  'Border visit',
  'Treaty signing',
  'Summit hall',
];
function portrait(w, mood = null, speaking = false) {
  let n = ids.includes(w) ? atlas[w].i : [...w].reduce((n, c) => n + c.charCodeAt(0), 0);
  let skin = ['#945c46', '#c88c66', '#eab384', '#7a483a', '#e6ac93', '#c08b7d'][n % 6],
    hair = ['#342635', '#1d202b', '#775045', '#b0a8a0', '#503c33'][n % 5],
    jacket = ['#1d2b45', '#343545', '#23454f', '#412639'][n % 4],
    tie = ['#9e3953', '#46979c', '#525cbd'][n % 3],
    long = n % 4 === 0;
  let v = mood ?? (ids.includes(w) ? rel(w) : 10),
    b = v > 35 ? 4 : v < -25 ? -5 : 0,
    e = (n % 5) + 1,
    x = 22 + e;
  let face =
    rect(37, 21, 86, 105, hair, long ? 35 : 42) +
    (long ? rect(30, 59, 100, 77, hair, 22) : '') +
    circle(42, 86, 9, skin) +
    circle(118, 86, 9, skin) +
    rect(66, 110, 28, 36, skin, 5) +
    path('M42 55Q82 14 118 54L115 100Q110 122 84 128L75 128Q47 120 45 99Z', skin) +
    path('M81 45L118 56L115 100Q110 122 84 127L80 127Z', '#351d2d21') +
    [
      path('M36 71Q27 19 75 18Q124 10 124 64L104 41Q77 68 36 71Z', hair),
      path('M38 78Q27 32 60 22L50 15Q126 8 123 70L105 52L62 45L46 56Z', hair),
      path('M40 70L44 40Q80 5 114 38L121 72L105 50Q62 33 40 70Z', hair),
    ][n % 3] +
    [-1, 1]
      .map((q) => {
        let x = 80 + q * 17;
        return (
          path('M' + (x - q * 8) + ' ' + (70 - b / 2) + 'l' + q * 16 + ' ' + b, 'none', hair, 3) +
          rect(x - 7, 77, 14, 5, '#fff3db', 3) +
          circle(x, 79, 3.5, '#242133') +
          (n % 3 === 0 ? path('M' + (x - 13) + ' 73h26v10q-12 10-26 0Z', 'none', '#3e3343', 2) : '')
        );
      })
      .join('') +
    path('M80 76L75 95L82 96', 'none', '#60353977', 2) +
    '<g class="' +
    (speaking ? 'lips' : '') +
    '">' +
    path('M68 106Q80 ' + (106 + b * 1.7) + ' 92 106Q80 ' + (109 + b) + ' 68 106', '#713c43', '#723b39', 1.8) +
    '</g>' +
    path('M5 200L13 158Q15 138 62 128L80 139L97 128Q145 138 148 158L156 200Z', jacket) +
    path('M60 128L80 139L100 128L80 191Z', '#f1ebde') +
    path('M74 140H86L83 149L88 169L80 190L72 169L77 149Z', tie) +
    path('M56 130L43 151L57 155L49 161L80 197L110 161L103 155L118 151L102 131L80 189Z', '#ffffff18') +
    rect(111, 151, 13, 9, '#ece7dc') +
    rect(111, 151, 13, 4, tie) +
    circle(111, 151, 2, '#ffde90');
  return (
    '<svg class="portrait" viewBox="0 0 160 200" role="img" aria-label="Fictional portrait">' +
    face +
    '</svg>'
  );
}
function stopAudio() {
  clearInterval(sceneTimer);
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  for (let node of ambient)
    try {
      node.stop();
    } catch {}
  ambient = [];
}
function atmosphere(type = 'office', text = '', voice = 0) {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    let danger = /war|crisis|alarm/.test(type);
    let freqs = danger
      ? [49, 74, 98, 330]
      : type === 'city'
        ? [70, 105, 144, 360]
        : type === 'tv'
          ? [82, 123, 165, 490]
          : [55, 83, 110, 277];
    freqs.forEach((f, i) => {
      let o = audio.createOscillator(),
        g = audio.createGain(),
        t = audio.currentTime;
      o.frequency.value = f;
      o.type = i === 0 ? 'triangle' : 'sine';
      o.connect(g);
      g.connect(audio.destination);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(settingsState.volume * (i === 3 ? 0.085 : 0.014), t + 0.1 + i * 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 3 ? 1.4 : 23));
      o.start(t);
      o.stop(t + 24);
      ambient.push(o);
    });
    if (settingsState.speech && text && 'speechSynthesis' in window) {
      let msg = new SpeechSynthesisUtterance(text),
        vs = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
      if (vs.length) msg.voice = vs[voice % vs.length];
      msg.pitch = 0.88 + voice * 0.045;
      msg.volume = settingsState.volume;
      speechSynthesis.speak(msg);
    }
  } catch {}
}
function worldGraphic() {
  return (
    '<svg class="smallmap" viewBox="0 0 36000 20500" aria-label="Situation map">' +
    ids
      .filter((k) => atlas[k].w > 220)
      .map(
        (k) =>
          '<path d="' +
          atlas[k].p.split('Z')[0] +
          'Z" fill="' +
          (k === S.home ? '#44c9b4' : S.wars.some((w) => w.p.includes(k)) ? '#e7565c' : '#3b5b7d') +
          '"/>',
      )
      .join('') +
    S.wars
      .map((w) => {
        let [x, y] = geo(w.p[0]),
          [u, v] = geo(w.p[1]);
        return (
          path(
            'M' + x + ' ' + y + 'Q' + (x + u) / 2 + ' ' + (Math.min(v, y) - 2600) + ' ' + u + ' ' + v,
            'none',
            '#ffb284',
            98,
          ) + circle(u, v, 230, '#fff7db')
        );
      })
      .join('') +
    '</svg>'
  );
}
function satelliteView() {
  let dark = (new Date().getHours() + S.m) % 24 < 10;
  return (
    rect(0, 0, W, H, dark ? '#05092885' : '#0a174633') +
    ids
      .map((k) => {
        let [x, y] = point(geo(k));
        if (x < 0 || x > W || y < 0 || y > H) return '';
        return circle(x, y, 1.5, '#ffdf91') + circle(x, y, 5, '#f6c06944');
      })
      .join('') +
    '<g class="cloud">' +
    repeat(40, (i) => circle(seed(i) * W, seed(i + 100) * H, seed(i * 3) * 55, '#f2ffff12')) +
    '</g>'
  );
}
function stage(content, cls = '') {
  return '<div class="stage ' + cls + '"><div class="beams"></div>' + content + '</div>';
}
function hall(w, place = 0, gift = -1) {
  let dinner = place === 2,
    dim = place === 3,
    summit = place === 6;
  return stage(
    '<div class="backdrop">' +
      (place === 4
        ? art(1)
        : summit
          ? art(3)
          : artboard(
              rect(0, 0, 560, 320, dim ? '#121a22' : dinner ? '#553432' : '#2c445b') +
                repeat(8, (n) => rect(n * 78, 0, 11, 255, '#ffcb7c25')) +
                rect(143, 20, 272, 191, '#171d2e') +
                rect(151, 28, 256, 175, '#59798b') +
                skyline(0, '#1b364b', 204) +
                rect(278, 20, 6, 190, '#242a32') +
                circle(279, 60, 24, '#f8ce86'),
            )) +
      '</div>' +
      '<div class="hosts">' +
      flag(S.home) +
      portrait(S.home, 50) +
      portrait(w, null, true) +
      (ids.includes(w) ? flag(w) : '') +
      '</div><div class="desk"></div>' +
      (gift >= 0 ? '<div class="gift">' + luxArt([3, 4, 2, 6, 8][gift]) + '</div>' : '') +
      '<div class="stamp">' +
      esc(venues[place]) +
      ' / ' +
      (host ? name(S.home) : ids.includes(w) ? name(w) : 'Private room') +
      '</div>',
    place === 0 ? 'split' : '',
  );
}
function cutscene(title, body, img, extra = '') {
  popup(
    esc(title),
    stage(photo(img, 'wide') + '<div class="cinTitle">' + esc(title) + '</div>', 'montage') +
      '<p>' +
      esc(body) +
      '</p>' +
      group(btn('dismiss', 'Continue', 'gold'), extra),
    'full',
  );
  atmosphere(img === 1 ? 'war' : 'office', body);
}
function showRoom(which) {
  let cabinetRoom = which === 'cabinet';
  popup(
    cabinetRoom ? 'Cabinet room' : 'War room',
    cabinetRoom
      ? hall('cab0', 6) + cabinet()
      : worldGraphic() +
          warsPanel() +
          group(
            btn('military:Fleet', 'Manage forces'),
            btn('security', 'Intelligence'),
            btn('meet:general', 'Call general'),
          ),
    'full',
  );
  atmosphere(which);
}
const channels = ['Fox News','CNN','BBC News','Al Jazeera','CNBC','Sky News'];
let tvSegment=0;
function scripts(segment=0) {
  const entry=S.log.slice(0,8)[segment%Math.max(1,Math.min(8,S.log.length))]||{t:'No new campaign developments',ks:[]};
  const t=entry.t,a=S.s,w=S.wars.find(x=>x.p.every(k=>entry.ks?.includes(k)))||S.wars[0],e=executiveState(),record=e.ledger.find(x=>x.m===entry.m&&t.startsWith(x.title)),partner=entry.ks?.find(k=>k!==S.home);
  const isEconomy=/market|economic|tax|growth|fund|price|sale|trade|budget|transfer/i.test(t);
  const isConflict=/war|conflict|military|occupation|formation|front progress|mobilization|hostilities|armistice/i.test(t);
  const detail=record?record.detail:'The simulated administration continues to monitor developments.';
  const lenses=[
    isConflict?(w?w.p.map(raw).join(' / ')+' · '+w.terrain+'. '+(w.reports?.[0]||'Initial reports are coming in.')+' National stability is '+a.stability+'%.':'The cabinet faces questions about commitments and diplomatic alternatives.'):'Executive desk: The issue is whether the policy strengthens national institutions. Presidential support is '+a.approval+'%.',
    'Accountability desk: '+(record?'The order has been recorded in the public campaign ledger.':'Officials have not issued a detailed order report.')+' Legislative support is '+S.parliament+'% and media trust is '+a.trust+'%.',
    'World briefing: '+(partner?'The fictional government of '+raw(partner)+' is part of the development.':'The story concerns the simulated domestic administration.')+' International reputation is '+a.rep+'.',
    'Global affairs: '+(isConflict?'The report focuses on affected communities, negotiations and civilian protection.':'Observers are examining cross-border and community impacts.')+' Simulated displacement stands at '+S.refugees.toLocaleString()+'.',
    'Finance desk: '+(isEconomy?'The markets are evaluating the fiscal implications.':'Analysts are tracking the broader economy.')+' Treasury '+money(a.cash)+', GDP '+money(a.gdp)+', inflation '+a.inflation+'% and monthly balance '+signed(ledger().net)+'B.',
    'Evening world report: '+(w?'The simulation records '+S.wars.length+' active international conflicts, while policymakers debate peaceful settlement.':'There are no active recorded conflicts.')+' '+(partner?'Diplomatic attention turns to '+raw(partner)+'.':'The next cabinet briefing is expected soon.')
  ];
  const caseFile=e.offers.find(x=>x.stage&&t.startsWith(treatyName(x)+' · '));
  if(caseFile){
    const x=caseFile,price=money(x.operation.amount),subject=treatyName(x);
    return [subject+' talks · '+price+' at stake. '+x.reason,
      'Congress watch · '+(x.votes?x.votes+' voted in favor.':'A majority has yet to be recorded.')+' '+(x.protections?'Resident protections are attached.':'No rights charter is attached.'),
      raw(treatyPartner(x))+' and '+S.name+' · '+x.stage+'. '+x.reason,
      'Communities · '+subject+' residents face '+(x.status==='Ratified'?'a change in government.':'uncertainty over sovereignty.')+' Public approval is '+a.approval+'%.',
      'Markets · '+price+(x.status==='Ratified'?' settled.':' remains unspent.')+' Treasury '+money(a.cash)+'.',
      'Treaty timeline · '+x.history.map(h=>h.stage).join(' → ')+'. '+x.reason];
  }
  return lenses.map((line,i)=>t+'. '+line+' '+(i===1||i===2?detail:''));
}
function tv(i = 0, segment = 0) {
  tvSegment=segment;
  i = Math.max(0, Math.min(channels.length-1, Number(i)||0));
  channel = i;
  sceneStep = 0;
  let script = scripts(tvSegment)[i],
    breaking = !!S.urgent || !!S.crisis || !!S.log[tvSegment]?.major;
  popup(
    'Broadcast center',
    group(
      ...channels.map((t, j) =>
        btn(
          'tv:' + j,
          '<span class="outlet-mark outlet-'+['fox','cnn','bbc','aj','cnbc','sky'][j]+'">'+esc(t)+'</span>',
          i === j ? 'active' : '',
          '',
        ),
      ),
    ) +
      '<p style="color:#eac58a">FICTIONAL SIMULATION • Unaffiliated with the named broadcasters. Editorial lenses are game abstractions, not verified outlet positions.</p><div id="screen" class="channel-'+i+'"></div><div class="subtitles" aria-live="polite">' +
      esc(script) +
      '</div>' +
      group(
        btn('dismiss', 'Close TV'), btn('segment', 'Next segment'),
        btn('narrate', sound && settingsState.speech ? 'Mute anchor' : 'Listen to anchor'),
        btn('meet:press', 'Press conference'),
        btn('meet:address', 'Address the nation'),
        btn('media', 'Headlines & reactions'),
      ),
    'full',
  );
  function frameTV() {
    if (!modal.open || !$('#screen')) return stopAudio();
    let mode = sceneStep % 3;
    $('#screen').innerHTML = stage(
      '<div class="backdrop">' +
        (mode === 2
          ? art(i === 5 ? 1 : i === 4 ? 2 : 3)
          : artboard(
              rect(0, 0, 560, 320, ['#183d71','#542433','#431d25','#3d3022','#173b39','#283b58'][i]) +
                skyline(i, '#14273e', 265) +
                repeat(6, (n) => rect(n * 110, 0, 4, 300, '#62adff44')),
            )) +
        '</div>' +
        '<div class="tvlogo" style="background:'+['#173b70','#bd1826','#a71923','#916b24','#235c87','#273b59'][i]+';color:white;padding:8px 12px">' + esc(channels[i]) + ' • SIMULATION</div><div class="hosts">' +
        portrait('anchor' + i, 10, true) +
        (mode === 1 ? portrait('panelist' + i, -22) : '') +
        '</div>' +
        (mode === 0 ? '<div class="graphic">' + (i === 4 ? art(2) : i===0?art(1):i===3?art(4):worldGraphic()) + '</div>' : '') +
        (mode !== 2 ? '<div class="desk"></div>' : '') +
        '<div class="lower"><span>' +
        (breaking
          ? 'Breaking news'
          : mode === 2
            ? 'On location'
            : mode
              ? 'Panel discussion'
              : esc(person(i + 107))) +
        '</span><b>' +
        esc((breaking ? S.urgent || S.crisis : S.log[tvSegment%Math.max(1,Math.min(8,S.log.length))]?.t||script).slice(0, 92)) +
        '</b></div><div class="tape"><div class="crawl">' +
        repeat(
          2,
          () =>
            S.shares.map((q, j) => sectors[j] + '  ' + signed(q.delta) + '%  ◆  ').join('') +
            esc(
              S.log
                .slice(0, 5)
                .map((x) => x.t)
                .join('  ◆  '),
            ) +
            '   ',
        ) +
        '</div></div>',
      'studio mode' + mode,
    );
  }
  frameTV();
  sceneTimer = setInterval(() => {
    sceneStep++;
    frameTV();
  }, 10500);
  atmosphere(breaking ? 'alarm' : 'tv', script, i);
}
function media() {
  let t = S.log[0]?.t,
    s = S.s;
  let lines = [
    'Civic Daily · Government makes its case. ' + t,
    'The Ledger · Can a cabinet with ' + s.corrupt + '% corruption be trusted?',
    'Overseas · ' + S.name + ' has ' + s.rep + ' international standing.',
    'My factory needs orders, not speeches. Unemployment is ' + s.jobs + '%.',
    'My portfolio moved ' + signed(S.shares[1].delta) + '% in technology.',
    'We want a voice in our future. Approval now ' + s.approval + '%.',
  ];
  return (
    group(
      btn('tv', 'Watch TV'),
      btn('meet:press', 'Press conference'),
      btn('meet:address', 'National address'),
      btn('meet:speech', 'UN address'),
    ) +
    row('Media trust', s.trust + '%') +
    group(
      ...['State publicity', 'Overseas campaign', 'Counter disinformation'].map((v, i) =>
        btn('spin:' + i, v + ' $4B', '', reason(4, 'spin')),
      ),
    ) +
    label('Front pages & commentary') +
    lines
      .map(
        (n, i) =>
          (i === 3 ? label('Public square') : '') +
          '<article><small>' +
          ['Civic Daily', 'The Ledger', 'Foreign desk', '@NorthDock', '@CapitalTalk', '@CampusUnion'][i] +
          '</small><p>' +
          esc(S.editorials[i] || n) +
          '</p></article>',
      )
      .join('')
  );
}
function pressReaction(text) {
  popup(
    'Live audience reaction',
    stage(
      '<div class="hosts">' +
        portrait(S.home, 38, true) +
        '</div><div class="desk"></div>' +
        crowds(48, false),
      'speech',
    ) +
      row('Approval', S.s.approval + '%') +
      '<meter min="0" max="100" value="' +
      S.s.approval +
      '"></meter>' +
      scripts()
        .slice(0, 3)
        .map((t, i) => '<p><b>' + channels[i] + '</b> · ' + esc(t) + '</p>')
        .join('') +
      btn('tv', 'Watch coverage'),
    'full',
  );
  atmosphere('tv', text);
}
