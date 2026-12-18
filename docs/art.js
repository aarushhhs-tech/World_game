'use strict';
// SVG illustrations generated from primitives. The changing skyline is shared with TV.
let serial = 0;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join(''),
  rect = (x, y, w, h, c, r = 0) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '" fill="' +
    c +
    '"/>',
  circle = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>',
  path = (d, c, stroke = 'none', w = 1) =>
    '<path d="' + d + '" fill="' + c + '" stroke="' + stroke + '" stroke-width="' + w + '"/>',
  groupAt = (x, y, s, html) =>
    '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + html + '</g>',
  artboard = (body, w = 560, h = 320) =>
    '<svg viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" aria-hidden="true" preserveAspectRatio="xMidYMid slice">' +
    body +
    '</svg>';
function skyline(n = 0, c = '#172944', floor = 200) {
  return repeat(48, (i) => {
    let x = i * 12 - 6,
      h = 10 + seed(n + i) * 76,
      y = floor - h;
    return (
      rect(x, y, 16, h, c) +
      rect(x + 4, y - 5, 7, 6, c) +
      repeat(4, (j) =>
        rect(x + 2 + (j % 2) * 7, y + 4 + Math.floor(j / 2) * 7, 3, 2, seed(i + j) > 0.53 ? '#fecb72' : c),
      )
    );
  });
}
function art(i) {
  let id = 'shade' + ++serial,
    dark = '#111927',
    sun = i === 0 || i >= 4;
  let bg =
    '<defs><linearGradient id="' +
    id +
    '" x2="0" y2="1"><stop stop-color="' +
    (sun ? '#793741' : '#183651') +
    '"/><stop offset=".51" stop-color="' +
    (sun ? '#ff9551' : '#708d9f') +
    '"/><stop offset=".66" stop-color="' +
    (sun ? '#ffdb8b' : '#bedaec') +
    '"/><stop offset="1" stop-color="#253349"/></linearGradient></defs>' +
    rect(0, 0, 560, 320, 'url(#' + id + ')') +
    (sun
      ? circle(351, 137, 87, '#ffda7a22') +
        circle(351, 137, 52, '#ffdb7a66') +
        circle(351, 137, 39, '#ffefab')
      : '') +
    repeat(30, (n) =>
      rect(590 * seed(n) - 120, seed(n + 40) * 160, seed(n + 9) * 190, seed(n + 10) * 9, '#ffd98c17', 10),
    );
  let sea =
    rect(0, 213, 560, 107, '#203345') +
    repeat(190, (n) =>
      rect(
        seed(n) * 560,
        213 + seed(n + 61) * 108,
        seed(n + 72) * 49,
        seed(n + 10) * 3,
        sun ? '#ee976068' : '#d0ecff66',
      ),
    );
  let crane =
    path('M0 0L21 -147H32L58 0H47L27 -104L11 0Z M-20 -108H154V-98H-20Z M61 -109V-87H44V-109Z', dark) +
    path(
      'M-20 -107L25 -146L143 -106M25 -145L90 -107M17 -84H38M13 -52H43M67 -100V-42M74 -100V-42M67 -42H74',
      'none',
      dark,
      2.4,
    ) +
    circle(27, -147, 2.2, '#ffe4ab');
  if (i === 0)
    return artboard(
      bg +
        skyline(38, '#924c4377', 211) +
        skyline(4, '#543345aa', 229) +
        sea +
        groupAt(468, 214, 0.91, crane) +
        groupAt(127, 218, 0.74, crane) +
        groupAt(12, 220, 1.28, crane) +
        groupAt(408, 222, 0.57, crane) +
        '<g class="bob">' +
        rect(168, 140, 41, 72, dark) +
        rect(156, 146, 63, 13, '#23232a') +
        rect(186, 109, 4, 45, dark) +
        rect(177, 123, 25, 3, dark) +
        repeat(7, (n) => rect(160 + n * 8, 150, 5, 4, '#ffc879')) +
        repeat(28, (n) =>
          rect(
            219 + (n % 10) * 21,
            197 - Math.floor(n / 10) * 17,
            20,
            16,
            ['#68332e', '#312b34', '#272332', '#a24c32'][n % 4],
          ),
        ) +
        path('M106 188L309 204L472 181L426 246L166 246Z', '#111621') +
        path('M309 204L472 181L426 246L314 246Z', '#2b2531') +
        repeat(10, (n) => circle(167 + n * 21, 216, 2, '#ffdb8a')) +
        '</g>' +
        groupAt(528, 220, 0.66, crane),
    );
  if (i === 1)
    return artboard(
      bg +
        sea +
        path('M46 180L162 178L179 126H234V73H278L316 144L362 172H501L412 250H167Z', '#29384d') +
        path('M46 180L352 198L501 172L413 251H165Z', '#132134') +
        path('M256 98V13M218 51H299M256 17L168 172M256 17L356 172M187 122H323', 'none', '#152436', 6) +
        repeat(6, (n) => rect(199 + n * 16, 136, 11, 7, '#d4f2ff')) +
        path('M20 251L120 218L360 249L552 213L425 273Z', '#f6ffff99'),
    );
  if (i === 2)
    return artboard(
      rect(0, 0, 560, 320, '#082a32') +
        repeat(11, (n) => rect(n * 55, 0, 1, 320, '#8affeb30') + rect(0, n * 33, 560, 1, '#8affeb30')) +
        repeat(19, (n) => {
          let y = 241 - n * 10 + Math.cos(n * 1.8) * 26,
            c = n % 3 ? '#5dffb9' : '#ff7568';
          return rect(n * 32, y - 39, 4, 110, c) + rect(n * 32 - 9, y - 18, 21, 63, c);
        }),
    );
  if (i === 3)
    return artboard(
      bg +
        skyline(8, '#0e283f', 315) +
        repeat(6, (n) =>
          groupAt(
            5 + n * 95,
            40 + (n % 3) * 27,
            1,
            rect(0, 0, 4, 300, '#ddd') +
              repeat(3, (j) =>
                rect(
                  4,
                  6 + j * 19,
                  83,
                  20,
                  ['#ededde', '#eb5c59', '#166da0', '#ebac51', '#149675'][(j + 2 * n) % 5],
                ),
              ),
          ),
        ),
    );
  return artboard(
    bg +
      skyline(12, dark, 280) +
      repeat(48, (n) =>
        groupAt(
          n * 12,
          172 + seed(n) * 86,
          1,
          i === 4
            ? circle(0, 0, 12, '#0a1423') +
                rect(-16, 11, 32, 132, '#0a1423', 10) +
                rect(12, -33, 6, 64, '#0a1423') +
                rect(7, -62, 30, 32, '#1c2531')
            : path('M-40 190L0 -68L19 6L46 -27V190Z', n % 2 ? '#e84922' : '#ff9c3f'),
        ),
      ),
  );
}
