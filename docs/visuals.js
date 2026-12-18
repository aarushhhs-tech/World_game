'use strict';
// Regional GDP mosaic, alliance graph and viewpoint-specific scene backgrounds.
function econTree() {
  let ks = ids
    .slice()
    .sort((a, b) => S.world[b].gdp - S.world[a].gdp)
    .slice(0, 10);
  function split(list, x, y, w, h) {
    let k = list[0];
    if (list.length === 1)
      return (
        rect(x + 1, y + 1, w - 2, h - 2, blocs[bloc(k)][1], 5) +
        '<text x="' +
        (x + w / 2) +
        '" y="' +
        (y + h / 2 + 5) +
        '" text-anchor="middle" fill="white" font-size="17">' +
        k +
        '</text>'
      );
    const size = (l) => sum(l.map((k) => S.world[k].gdp));
    let n = 1;
    while (size(list.slice(0, n)) < size(list) * 0.4 && n < list.length - 1) n++;
    let l = list.slice(0, n),
      r = list.slice(n),
      f = size(l) / size(list);
    return w > h
      ? split(l, x, y, w * f, h) + split(r, x + w * f, y, w * (1 - f), h)
      : split(l, x, y, w, h * f) + split(r, x, y + h * f, w, h * (1 - f));
  }
  return artboard(split(ks, 0, 0, 560, 275), 560, 275);
}
function alliancesGraphic() {
  let ks = [S.home, ...S.agents],
    places = ks.map((k, i) => [
      280 + 215 * Math.sin((i * 6.283) / ks.length),
      167 + 139 * Math.cos((i * 6.283) / ks.length),
    ]);
  return artboard(
    circle(280, 165, 156, '#162b43') +
      repeat(7, (n) => path('M280 10Q' + (280 + (n - 3) * 100) + ' 165 280 320', 'none', '#395573', 1)) +
      ks
        .map((k, i) =>
          ks
            .slice(i + 1)
            .map((b, j) =>
              ally(k, b)
                ? path(
                    'M' + places[i].join(' ') + 'Q280 165 ' + places[i + j + 1].join(' '),
                    'none',
                    '#7cbde9',
                    2,
                  )
                : '',
            )
            .join(''),
        )
        .join('') +
      places
        .map(
          ([x, y], i) =>
            circle(x, y, 25, blocs[bloc(ks[i])][1]) +
            '<text x="' +
            x +
            '" y="' +
            (y + 5) +
            '" text-anchor="middle" fill="white" font-size="16">' +
            ks[i] +
            '</text>',
        )
        .join(''),
    560,
    336,
  );
}
function warBar(a, b) {
  let x = sum(estimate(a).force),
    y = sum(estimate(b).force);
  return (
    row(a + ' ' + x, b + ' ' + y) +
    '<div class="strength"><i style="width:' +
    (100 * x) / (x + y) +
    '%"></i></div>'
  );
}
function crisisBoard() {
  return (
    '<div class="controlroom">' +
    worldGraphic() +
    '<div>' +
    S.why
      .slice(0, 3)
      .map((t) => '<small>' + esc(t) + '</small>')
      .join('') +
    '</div></div>'
  );
}
function strategicSequence() {
  return '<div class="silo">' + rectSVG() + '</div><div class="shock"></div>';
}
function rectSVG() {
  return artboard(
    rect(0, 0, 560, 320, '#182433') +
      rect(142, 20, 276, 286, '#081322') +
      circle(280, 160, 114, '#354153') +
      circle(280, 160, 95, '#0b1421') +
      circle(280, 160, 52, '#ea9d52') +
      '<g class="hatch">' +
      rect(145, 20, 270, 286, '#384355') +
      repeat(7, (n) => rect(150, 24 + n * 40, 260, 9, '#5f738a')) +
      '</g>',
  );
}
function introScenes(t) {
  if (S.ending || modal.open) return;
  if (t.startsWith('Trade agreement signed')) {
    let k = S.photos[0]?.[1];
    if (k)
      popup(
        'Treaty signing',
        hall(k, 5) + '<p>' + esc(t) + '</p>' + btn('library', 'View in the library'),
        'full',
      );
    atmosphere('meeting', t);
  } else if (t.startsWith('Mobilization ordered'))
    cutscene('War declared', t, 1, btn('military:Wars', 'War room'));
  else if (/(Assassination attempt|Generals challenge|leak|Investigators seize)/i.test(t))
    cutscene('Breaking news', t, 4, btn('tv:1', 'Watch live'));
}
function exits() {
  let votes = sum(S.voted.map((v, i) => S.regions[i].share * (v >= 50 ? 1 : 0)));
  return (
    '<div class="returns"><b>Election night</b>' +
    row('Population in winning regions', round(votes * 100) + '%') +
    '<div class="strength"><i style="width:' +
    votes * 100 +
    '%"></i></div>' +
    row('National approval', S.s.approval + '%') +
    '</div>'
  );
}
