'use strict';
const perks = [
  ['Portfolio investment', 3, 0],
  ['Publish memoir', 6, 0],
  ['Acquire a company', -15, 0],
  ['Speaking deal', 1, 0],
  ['Kickbacks', 14, 12],
  ['Insider trade', 24, 21],
  ['Rigged contract', 30, 27],
  ['Shell company', 18, 16],
  ['Sell pardons', 35, 30],
  ['Skim treasury', 20, 19],
  ['Crony deal', 15, 16],
];
const giftNames = ['Supercar', 'Art', 'Jet', 'Resources', 'Ice cream truck'];
function visits(k) {
  popup(
    'Meet ' + esc(S.world[k].leader),
    hall(k, 1) +
      '<p>State hospitality improves relations. Private settings reduce public scrutiny. A dinner costs $5B, a visit $3B.</p>' +
      group(btn('host:' + k, host ? 'Hosting · switch to visit' : 'Visiting · switch to host')) +
      group(
        ...venues.map((v, j) =>
          btn('venue:' + k + ':' + j, v, '', j === 2 || j === 1 ? reason(j === 2 ? 5 : 3) : ''),
        ),
      ),
    'full',
  );
}
function meeting(who, failed = false, gift = -1) {
  if (who !== talk) venue = 0;
  talk = who;
  let leader = ids.includes(who),
    speech = ['address', 'speech', 'press'].includes(who),
    t = npcName(who),
    history = S.threads[who] || [],
    cap = who === 'speech' ? 6 : venue;
  let replies = leader
    ? ['What terms would you accept?', 'I propose a trade agreement.', 'Let us de-escalate.']
    : speech
      ? [
          'We will publish the accounts and protect essential services.',
          'Our first priority is restoring public safety.',
          'We are ready to work with the opposition.',
        ]
      : ['What is your assessment?', 'How can we reach agreement?', 'What do you recommend?'];
  popup(
    esc(t) + (leader ? ' · ' + name(who) : ''),
    hall(who, cap, gift) +
      '<div id="chat"><blockquote><b>' +
      esc(t) +
      '</b><p>' +
      esc(npcLine(who)) +
      '</p></blockquote>' +
      history
        .map(
          ([n, s]) =>
            '<blockquote class="' +
            (n === 'You' ? 'mine' : '') +
            '"><b>' +
            esc(n) +
            '</b><p>' +
            esc(s) +
            '</p></blockquote>',
        )
        .join('') +
      '</div>' +
      (failed ? '<small>Proxy unavailable · local reply</small>' : '') +
      '<form id="reply"><input id="message" required maxlength="600" aria-label="Your response" placeholder="Your response…"><button class="gold">Send</button></form>' +
      group(...replies.map((r, i) => btn('say:' + i, esc(r), 'chip'))) +
      (leader
        ? group(
            btn('visit:' + who, 'Change venue'),
            btn('gifts:' + who, 'Offer gift'),
            btn('note:' + who, 'Pass note'),
            btn('deal:' + who, 'Offer terms'),
            btn('insult:' + who, 'Public insult'),
            btn('leave:' + who, 'Walk out'),
          )
        : '') +
      (S.summit >= 0 ? btn('summit', 'Return to summit') : '') +
      (S.suggest.length ? label('Next orders') + followups() : ''),
    'full',
  );
  $('#chat').scrollTop = $('#chat').scrollHeight;
  $('#message').focus({ preventScroll: true });
  atmosphere('meeting', history.at(-1)?.[1] || npcLine(who));
}
function luxArt(i) {
  let x =
    path('M3 90L103 39L196 91L96 142Z', '#235569') + path('M3 90L96 142L196 91V99L96 150L3 99Z', '#15283e');
  if ([0, 5, 6, 8].includes(i))
    x +=
      path('M19 89L104 48L180 90L97 130Z', '#4c9073') +
      groupAt(53, 30, 1, building(88, 42, i === 8 ? '#f2c568' : '#b5cde5')) +
      circle(48, 89, 13, '#286648') +
      circle(147, 94, 10, '#6fb377');
  if (i === 1)
    x +=
      path('M11 80L119 56L184 85L87 110L34 106Z', '#d7ecff') +
      path('M26 88L88 99L173 81L140 110L67 117Z', '#678eaa') +
      rect(60, 56, 69, 26, '#fbfbff', 5) +
      rect(77, 47, 42, 21, '#9ccfee') +
      rect(93, 22, 4, 33, 'white');
  if (i === 2)
    x +=
      path(
        'M5 94L79 68L54 19L75 18L122 54L166 44L157 25L175 22L191 58L140 75L112 133L86 136L97 83L21 106Z',
        '#f2f3ff',
      ) + rect(33, 84, 21, 5, '#4270a0');
  if (i === 3)
    x +=
      path('M17 90L57 70L85 44L126 44L153 68L183 76V100H16Z', '#e75a47') +
      path('M70 68L91 49H121L144 68Z', '#1f3749') +
      [55, 146].map((n) => circle(n, 97, 17, '#0d1727') + circle(n, 97, 8, '#99b2c7')).join('');
  if (i === 4)
    x +=
      rect(45, 13, 110, 96, '#e8b667') +
      rect(54, 21, 92, 80, '#427c89') +
      circle(89, 56, 26, '#eb9646') +
      path('M54 85L99 54L111 77L146 47V101H54Z', '#2d444a');
  if (i === 7)
    x += rect(59, 92, 82, 20, '#f2bc57') + rect(76, 53, 48, 39, '#cf903b') + circle(99, 36, 24, '#ffe09b');
  return artboard(x, 200, 154);
}
function fortune() {
  let p = S.player,
    ranking = Array.from({ length: 9 }, (_, i) => [person(885 + i), int(11 * Math.pow(2, i)), i]);
  ranking.push([p.n, S.s.wealth, -1]);
  ranking.sort((a, b) => b[1] - a[1]);
  return (
    tabs('fortune', ['Assets', 'Income', 'Luxury', 'Rich list']) +
    cards({
      'Net worth': '$' + S.s.wealth + 'M',
      Liquid: '$' + p.liquid + 'M',
      Offshore: '$' + p.hidden + 'M',
      Exposure: p.exposure + '%',
    }) +
    (tab === 'Income'
      ? '<p>Two income actions per month at most in standard play. Exposure can lead to seizure, impeachment or exile.</p>' +
        perks
          .map(([n, v, e], i) =>
            btn(
              'perk:' + i,
              n + ' · ' + signed(v) + 'M<small>' + (e ? 'Exposure +' + e : 'Public income') + '</small>',
              'choice',
              p.liquid + v < 0
                ? 'Insufficient personal funds'
                : reason(i === 9 ? 2 : 0, 'perk' + (e ? 'risk' : 'legal')),
            ),
          )
          .join('')
      : tab === 'Luxury'
        ? '<div class="collection">' +
          luxury
            .map(([n, v], i) =>
              btn(
                'lux:' + i,
                luxArt(i) + n + ' · $' + v + 'M',
                '',
                p.assets.includes(i)
                  ? 'Owned'
                  : p.liquid < v && !unlocked()
                    ? 'Insufficient personal funds'
                    : reason(),
              ),
            )
            .join('') +
          '</div>'
        : tab === 'Rich list'
          ? ranking
              .map(([n, v, i], j) =>
                row(
                  j + 1 + '. ' + esc(n),
                  i === -1
                    ? 'You'
                    : btn(
                        'rich:' + i,
                        '$' +
                          v +
                          'M ' +
                          (p.friends.includes(i) ? '· Ally' : p.enemies.includes(i) ? '· Rival' : '· Meet'),
                      ),
                ),
              )
              .join('')
          : row('Wealth history', spark('wealth')) +
            row('Companies', p.business) +
            group(
              btn('stash', 'Transfer $5M offshore'),
              btn('reclaim', 'Return funds'),
              btn('fortune:Income', 'Earn money'),
            ) +
            label('Private collection') +
            (p.assets.length
              ? '<div class="collection">' +
                p.assets.map((i) => btn('show:' + i, luxArt(i) + luxury[i][0])).join('') +
                '</div>'
              : btn('fortune:Luxury', 'Browse luxury assets')))
  );
}
function building(w, h, c) {
  let d = w / 4;
  return (
    path('M0 21L' + w / 2 + ' 42V' + (42 + h) + 'L0 ' + (21 + h) + 'Z', c) +
    path('M' + w / 2 + ' 42L' + w + ' 21V' + (21 + h) + 'L' + w / 2 + ' ' + (42 + h) + 'Z', '#254560') +
    path('M0 21L' + w / 2 + ' 0L' + w + ' 21L' + w / 2 + ' 42Z', '#d2dce2') +
    repeat(
      Math.floor(h / 12),
      (i) =>
        rect(d - 10, 40 + i * 11, 7, 5, '#2f566a') +
        rect(w - d, 40 + i * 11, 6, 5, i % 3 ? '#7db7c9' : '#ffdc88'),
    )
  );
}
function crowds(n, angry) {
  return (
    '<div class="crowd">' +
    repeat(
      n,
      (i) =>
        '<i style="left:' +
        seed(i) * 99 +
        '%;bottom:' +
        int(seed(i + 2) * 35) +
        '%;background:' +
        ['#313d5a', '#594337', '#1f3550', '#704b54'][i % 4] +
        ';animation-delay:-' +
        seed(i) +
        's">' +
        (angry && i % 5 === 0 ? '<b>!</b>' : '') +
        '</i>',
    ) +
    '</div>'
  );
}
function tour(i = 0, fest = '') {
  const r = S.regions[i],
    angry = r.unrest > 42,
    fire = r.damage > 12 || r.problem === 'Wildfires',
    cap = atlas[S.home].cap;
  let view =
    rect(0, 0, 800, 400, '#294552') +
    path('M0 110L615 400H755L0 47Z M20 400L800 12V76L150 400Z', '#526072') +
    repeat(20, (n) => {
      let x = (n % 5) * 174 - 8 + (Math.floor(n / 5) % 2) * 56,
        y = Math.floor(n / 5) * 83 + 32,
        h = 22 + int(seed(n + atlas[S.home].i + i) * 80);
      if (n === 12 || n === 7 || n === 6) return '';
      return groupAt(
        x,
        y - h / 2,
        0.9,
        building(
          106,
          r.damage > 12 && n % 4 === 0 ? 10 : h,
          ['#6d92a2', '#84acc0', '#caac81', '#819398'][n % 4],
        ),
      );
    }) +
    '<g class="traffic">' +
    rect(110, 119, 35, 15, '#e7b154', 6) +
    rect(272, 195, 30, 16, '#cf6557', 5) +
    rect(410, 261, 32, 15, '#98dac1', 7) +
    '</g>' +
    (fire
      ? '<g class="smoke">' +
        repeat(12, (n) =>
          circle(255 + seed(n) * 60, 190 - n * 11, n * 2.4 + 9, n < 4 ? '#ff8233' : '#55606bce'),
        ) +
        '</g>'
      : '') +
    (r.sites.length ? path('M640 220V57H763M615 78L640 57L745 78Z M730 80V138', 'none', '#fcba4d', 6) : '') +
    (angry ? repeat(12, (n) => rect(300 + n * 15, 280, 10, 23, '#141a27', 5)) : '');
  let head = fest || r.cap + ' · ' + r.n;
  popup(
    esc(head),
    stage(
      artboard(view, 800, 400) +
        crowds(angry ? 120 : 54, angry) +
        (fest ? '<div class="fireworks"></div><div class="cinTitle">' + esc(fest) + '</div>' : '') +
        '<div class="stamp">' +
        esc(r.problem || 'City center') +
        '</div>',
      'city',
    ) +
      cards({
        Approval: r.app + '%',
        Unrest: r.unrest + '%',
        Damage: r.damage + '%',
        Projects: r.sites.length,
      }) +
      '<label>City tour<select id="city">' +
      opt(
        S.regions.map((a, j) => [j, a.cap + ' · ' + a.n]),
        i,
      ) +
      '</select></label>' +
      group(
        btn('goCity', 'Travel'),
        btn('region:' + S.home + ':' + i, 'Region'),
        btn('buildHere:' + i, 'Construction'),
        ...['Parade', 'Rally', 'Concert', 'Holiday'].map((n, j) =>
          btn('festival:' + i + ':' + j, n + ' $4B', '', reason(4, 'festival')),
        ),
      ),
    'full',
  );
  atmosphere('city');
}
function office() {
  let p = S.player,
    level = S.s.power > 76 ? 2 : p.assets.includes(8) || S.s.wealth > 80 ? 1 : 0;
  let title = ['Presidential office', 'State palace', 'Golden hall'][level],
    hour = Math.floor(almanac().hour%24),
    night = hour < 7 || hour > 18;
  let room =
    rect(0, 0, 800, 410, level ? '#502f2a' : '#21374a') +
    rect(0, 278, 800, 132, '#261e26') +
    repeat(7, (i) => rect(i * 135, 0, 9, 280, '#d3a55755')) +
    rect(182, 13, 436, 236, '#bc9359') +
    rect(190, 20, 420, 220, night ? '#17294e' : '#84aec8') +
    circle(453, 80, 33, night ? '#d8e7f6' : '#ffe7ab') +
    groupAt(190, 40, 0.75, skyline(S.m, '#264960', 260)) +
    repeat(4, (i) => rect(190 + i * 139, 20, 6, 220, '#795139')) +
    rect(188, 122, 422, 6, '#795139') +
    rect(34, 54, 104, 227, '#392729') +
    rect(42, 62, 88, 211, '#634438') +
    circle(113, 178, 6, '#edba6a') +
    rect(650, 80, 128, 108, '#131927') +
    rect(660, 91, 106, 84, '#356491') +
    rect(667, 151, 90, 12, '#ce4e48') +
    rect(635, 221, 127, 94, '#142638', 8) +
    circle(701, 261, 25, '#526377') +
    rect(329, 142, 142, 148, level === 2 ? '#e0b048' : '#182938', 24) +
    path('M153 235H627L720 310H65Z', '#895033') +
    rect(65, 310, 655, 94, '#593225') +
    rect(76, 317, 633, 9, '#b8834d') +
    rect(180, 250, 95, 45, '#132335', 7) +
    rect(178, 244, 100, 19, '#1d2e3d', 9) +
    rect(302, 248, 82, 47, '#fff2d3') +
    rect(311, 254, 59, 3, '#294052') +
    rect(432, 247, 94, 51, '#204663') +
    circle(578, 273, 24, '#4d1d22') +
    circle(578, 266, 20, '#db4541') +
    repeat(Math.min(10, S.medals.length), (i) => circle(300 + i * 22, 349, 7, '#efc074'));
  let spots = [
    ['tour:0', 'Door', 10, 48],
    ['tv', 'Watch TV', 89, 33],
    ['fortune', 'Safe', 88, 64],
    ['find', 'Phone', 28, 67],
    ['intel', 'Folder', 43, 67],
    ['world', 'Map', 59, 67],
    ['launch', 'Red button', 73, 67],
  ];
  popup(
    title,
    stage(
      artboard(room, 800, 410) +
        '<div class="officePhoto">' +
        portrait('family') +
        '</div>' +
        (level ? '<div class="self">' + portrait(S.home) + '</div>' : '') +
        (S.m % 3 === 2 ? '<div class="rain"></div>' : '') +
        spots
          .map(
            ([a, n, x, y]) =>
              '<button class="hotspot" data-a="' +
              a +
              '" style="left:' +
              x +
              '%;top:' +
              y +
              '%">' +
              n +
              '</button>',
          )
          .join(''),
      'office',
    ) +
      group(
        btn('floor','Legislative floor'),btn('phoneDesk','Phone'),btn('outlook','Advisor forecast'),btn('calendar','Daily schedule','gold'),btn('fronts','Conflict tracker'),btn('presBrief','Presidential briefing'),btn('address','Address the nation'),btn('newspaper','Read newspaper'),btn('legacyDashboard','Legacy & ambitions'),
        btn('people', 'President & family'),
        btn('room:cabinet', 'Cabinet room'),
        btn('room:war', 'War room'),
        btn('media', 'Press room'),
        btn('library', 'Library'),
        btn('hub', 'All departments'),
      ),
    'full',
  );
  atmosphere('office');
}
function recordCard(i) {
  let d = S.decisions[i];
  return d
    ? photo(/war|battle|mobiliz/i.test(d[1]) ? 1 : /agreement|summit|pact/i.test(d[1]) ? 3 : 2, 'wide') +
        '<small>' +
        esc(date(d[0])) +
        '</small><h2>' +
        esc(d[1]) +
        '</h2>'
    : 'No decisions yet';
}
function libraryPanel() {
  return (
    '<div id="record">' +
    recordCard(0) +
    '</div><input type="range" aria-label="Decision timeline" min="0" max="' +
    Math.max(0, S.decisions.length - 1) +
    '" value="0">' +
    (S.career?.phase==='president'?btn('careerAgenda','Campaign record & promises','gold'):'')+group(btn('legacyDashboard','Legacy dashboard','gold'),btn('documentary','Documentary'),btn('rewind', 'Alternate history'), btn('card', 'Score card'), btn('report', 'Reports')) +
    label('Treaty album') +
    (S.photos.map(([m, k, t]) => hall(k, 5) + '<p>' + date(m) + ' · ' + esc(t) + '</p>').join('') ||
      'Sign a treaty to add a photograph.') +
    label('Timeline') +
    S.decisions.map(([m, t]) => row(date(m), esc(t))).join('')
  );
}
function legacyExtras() {
  return (
    '<h2>Grade ' +
    grade() +
    ' · ' +
    score() +
    ' / 100</h2>' +
    (compared != null ? '<p>Previous path · ' + compared + ' points</p>' : '') +
    '<p>' +
    esc(
      S.storyEnd ||
        S.player.n +
          ' governed for ' +
          S.m +
          ' months. ' +
          S.decisions.length +
          ' decisions shaped the administration. Its last major decision was ' +
          (S.decisions[0]?.[1] || 'the transition of power') +
          '.',
    ) +
    '</p>' +
    group(
      btn('montage', 'Watch documentary', 'gold'),
      btn('rewind', 'Alternate history'),
      btn('card', 'Share score card'),
      btn('farewell', 'Final address'),
    )
  );
}
function montage() {
  let items = [...S.decisions]
    .reverse()
    .filter((x, i, a) => i % Math.max(1, Math.floor(a.length / 5)) === 0)
    .slice(0, 6);
  items.push([S.m, S.ending]);
  popup(
    'The presidency of ' + esc(S.player.n),
    '<div id="film"></div>' + btn('legacy', 'Return to legacy'),
    'full',
  );
  let n = 0;
  function play() {
    if (!modal.open || !$('#film') || n >= items.length) {
      clearInterval(sceneTimer);
      return;
    }
    let [m, t] = items[n++];
    $('#film').innerHTML =
      stage(
        photo(/war|invaded/i.test(t) ? 1 : /coup|impeach|exile/i.test(t) ? 4 : n % 4, 'wide') +
          '<div class="cinTitle">' +
          date(m) +
          '</div>',
        'montage',
      ) +
      '<h2>' +
      esc(t) +
      '</h2>';
    atmosphere('office', t);
  }
  play();
  sceneTimer = setInterval(play, 4200);
}
