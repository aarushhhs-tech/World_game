// Country and regional inspector views.
function countryPanel(k) {
  let a = estimate(k),
    h = k === S.home,
    all = allies(k),
    rivals = ids.filter(
      (b) =>
        enemies(k, b) ||
        (b !== k && (h ? rel(b) <= -45 : bloc(k) + bloc(b) === 4 && bloc(k) !== bloc(b) && bloc(b))),
    ),
    w = war(k);
  return (
    dossier(k) +
    '<p>' +
    esc(a.leader) +
    ' · ' +
    a.trait +
    '<br>' +
    a.gov +
    ' · <strong>' +
    status(k) +
    (h ? '' : ' ' + signed(a.rel)) +
    '</strong></p>' +
    group(
      btn('focus:' + k, icon('target', 16) + ' Provinces (' + atlas[k].a.length + ')'),
      btn('custom:' + k, 'Custom command'),
    ) +
    cards({
      GDP: money(a.gdp),
      Growth: signed(a.growth) + '%',
      Population: fmt(a.pop),
      Inflation: round(a.infl) + '%',
      Stability: int(a.stab) + '%',
      Technology: a.tech + '/10',
      Army: a.force[0],
      Navy: a.force[1],
      'Air force': a.force[2],
      Nuclear: a.nukes ? 'Armed · ' + a.nukes : 'None',
    }) +
    (h
      ? group(btn('domestic', 'Domestic policy'), btn('military', 'Armed forces'))
      : label('Foreign policy') +
        group(
          ...[
            'Alliance proposal',
            'Trade deal',
            'Sanctions',
            'Send aid',
            'Call leader',
            'Spy operation',
            'Threaten',
            w ? 'War room' : 'Declare war',
            'Deploy military',
            'Break alliance',
          ].map((n, i) => btn('dip:' + k + ':' + i, n, i === 7 ? 'danger' : '', dipReason(k, i))),
        )) +
    (h
      ? ''
      : group(
          btn('visit:' + k, 'Invite / visit'),
          btn('interfere:' + k + ':0', 'Fund rebels $9B', '', reason(9)),
          btn('interfere:' + k + ':1', 'Back opposition $6B', '', reason(6)),
          btn('interfere:' + k + ':2', 'Stage coup $18B', '', reason(18)),
        )) +
    label('Treaties') +
    btn('bloc:' + a.bloc, blocs[a.bloc][0], 'chip') +
    (S.trade.includes(k) ? ' Trade partner' : '') +
    (S.sanctions.includes(k) ? ' Sanctioned' : '') +
    label('Allies') +
    (all.map(chip).join('') || 'None') +
    label('Rivals') +
    (rivals.map(chip).join('') || 'None') +
    label('History with you') +
    (a.memory.map((x) => '<p>' + esc(x) + '</p>').join('') || 'No previous exchanges') +
    label('Latest intelligence') +
    newsFor(k) +
    (h?'':(label('Foreign government outlook')+'<p>'+esc(executiveCountry(k).stance)+' · '+esc(executiveCountry(k).last)+'<br>Estimated reserves '+money(executiveCountry(k).cash)+' · debt '+money(executiveCountry(k).debt)+'</p>')) +
    label('Regions') +
    atlas[k].a.map(([n], i) => btn('region:' + k + ':' + i, esc(n)+(regionOwner(k,i)!==k?' → '+name(regionOwner(k,i)):''), 'chip')).join('') +
    Object.entries(S.threads.territoryOwners||{}).filter(([key,owner])=>owner===k&&!key.startsWith(k+':')).map(([key])=>{let [origin,i]=key.split(':');return btn('region:'+origin+':'+i,esc(atlas[origin].a[+i][0])+' · acquired','chip')}).join('')
  );
}
const localActs = [
  ['Federal grant', 5, -13, 6, 0],
  ['Build infrastructure', 9, -6, 5, 0],
  ['Deploy police', 2, -9, -2, 2],
  ['Deploy military', 3, -20, -7, 7],
  ['Declare emergency', 1, -7, -1, 4],
  ['Negotiate', 1, -6, 3, -2],
  ['Replace governor', 2, 6, -2, 3],
  ['Arrest governor', 1, 13, -6, 9],
  ['Grant autonomy', 0, -22, 6, -9],
  ['Martial law', 4, -24, -12, 12],
  ['State visit', 1, -4, 4, 0],
];
function regionPanel(k, i) {
  let r = province(k, i),
    own = k === S.home && regionOwner(k,i)===S.home,
    a = S.world[k];
  const owner=regionOwner(k,i),occupied=executiveState().occupations[k+':'+i],transfer=executiveState().territory[k+':'+i];
  if(owner!==k)return '<article><b>'+esc(r.n)+'</b><p>Original atlas: '+name(k)+' · Current sovereignty: '+name(owner)+'. '+(occupied?'Temporary occupation: '+name(occupied.owner):'')+'</p>'+cards({GDP:transfer?money(transfer.gdp):'Estimated',Population:transfer?fmt(transfer.pop):'Estimated'})+group(btn('country:'+owner,'Current government'),btn('executiveLedger','Transfer history'),btn('focus:'+k+':'+i,'Locate'))+'</article>';
  return (
    (occupied?'<p class="red">Temporary occupation by '+name(occupied.owner)+'</p>':'') +
    (own
      ? group(
          btn('tour:' + i, 'Tour city'),
          btn('buildHere:' + i, 'Build here'),
          btn('meet:gov' + i, 'Call governor'),
          btn('meet:rebel' + i, 'Call opposition'),
        ) + (r.occupied ? '<p class="red">Occupied by ' + name(r.occupied) + '</p>' : '')
      : '') +
    '<p>' +
    name(k) +
    ' · ' +
    esc(r.cap) +
    '</p>' +
    group(
      btn('country:' + k, flag(k) + name(k)),
      btn('focus:' + k + ':' + i, 'Locate'),
      btn('custom:' + k + ':' + i, 'Custom command'),
    ) +
    (r.problem
      ? '<div class="warn"><b>' +
        esc(r.problem) +
        '</b><p>' +
        (!own
          ? 'Foreign observers report disruption.'
          : r.age +
            1 +
            ' month(s) unresolved · ' +
            (r.unrest >= 85
              ? 'Civil war'
              : r.unrest >= 70
                ? 'Secession attempt'
                : r.unrest >= 55
                  ? 'Riots'
                  : r.unrest >= 38
                    ? 'Protests'
                    : 'Local disruption') +
            '. Reduce unrest below 26 to resolve.') +
        '</p></div>'
      : '<p>No active crisis</p>') +
    cards({
      Population: fmt(a.pop * r.share),
      GDP: money(a.gdp * r.share),
      Stability: 100 - r.unrest + '%',
      Unrest: r.unrest + '%',
      ...(own
        ? {
            Approval: r.app + '%',
            Separatism: r.sep + '%',
            Unemployment: r.job + '%',
            Crime: r.crime + '/100',
            Infrastructure: r.infra + '/100',
            Education: r.edu + '/100',
          }
        : {}),
    }) +
    (own
      ? '<p>' +
        r.industry +
        '<br>Governor ' +
        esc(r.gov) +
        ' · ' +
        r.party +
        ' · ' +
        r.loy +
        '% loyal</p>' +
        label('State allocation') +
        budgetField(i) +
        label('Intervene') +
        group(
          ...localActs.map(([n, c], j) =>
            btn('local:' + i + ':' + j, n + ' · $' + c + 'B', '', localReason(i, j)),
          ),
        )
      : group(
          btn('dip:' + k + ':3', 'Send aid'),
          btn('dip:' + k + ':5', 'Spy operation'),
          btn('dip:' + k + ':4', 'Contact leader'),
        ))
  );
}
