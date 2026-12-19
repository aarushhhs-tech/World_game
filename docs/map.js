'use strict';
// Geographic paths stay mounted. Camera motion changes only a transform and screen-space annotations.
const mapEl = $('#map'),
  cam = $('#camera'),
  svg = $('#earth'),
  tip = $('#tip'),
  int = Math.round,
  reduced = () => settingsState.calm || matchMedia('(prefers-reduced-motion: reduce)').matches,
  layers = [
    'Relations',
    'Alliances',
    'Military power',
    'Economy',
    'Unrest',
    'Conflicts',
    'Trade routes',
    'Satellite',
  ],
  palette = {
    'Your nation': '#21928b',
    Allied: '#346cae',
    Friendly: '#386e67',
    Neutral: '#354b60',
    Tense: '#916239',
    Hostile: '#963f4c',
    'At war': '#cf3346',
  };
let layer = 0,
  z = 1,
  cx = 18800,
  cy = 10500,
  scale = 1,
  W,
  H,
  frame = 0,
  anim = 0,
  hoverBloc = -1,
  voteMap = false,
  lastDetail = '';
const landEls = {},
  geo = (k) => atlas[k].x,
  point = ([x, y]) => [(x - cx) * scale + W / 2, (y - cy) * scale + H / 2];
function landColor(k) {
  const a = S.world[k],
    heat = (v, h) => 'hsl(' + h + ' 43% ' + (18 + v * 36) + '%)';
  if (hoverBloc >= 0) return hoverBloc === a.bloc ? blocs[a.bloc][1] : '#233244';
  if (layer === 7) return '#244d49';
  if (layer === 6)
    return S.trade.includes(k)
      ? '#308b79'
      : S.sanctions.includes(k)
        ? '#9e4133'
        : ['#364459', '#685733', '#396447', '#24577a', '#693f5b', '#676577', '#427584'][atlas[k].i % 7];
  if (settingsState.contrast && layer === 0)
    return ['#fbda4f', '#367fe1', '#70c6ec', '#536274', '#9766b6', '#e75b28', '#a81814'][
      Object.keys(palette).indexOf(status(k))
    ];
  switch (layer) {
    case 1:
      return blocs[a.bloc][1];
    case 2:
      return heat(clamp(Math.log10(sum(a.force)) / 2.8, 0, 1), 351);
    case 3:
      return heat(clamp(Math.log10(a.gdp + 1) / 4.6, 0, 1), 39);
    case 4:
      return heat((100 - a.stab) / 100, 22);
    case 5:
      return S.wars.some((w) => w.p.includes(k)) ? '#c14c53' : '#2e4356';
    default:
      return palette[status(k)];
  }
}
function initMap() {
  $('#lands').innerHTML = ids
    .map((k) => '<path id="land' + k + '" data-k="' + k + '" d="' + atlas[k].p + '"/>')
    .join('');
  for (const k of ids) landEls[k] = $('#land' + k);
  $('#zoom').innerHTML =
    ib('zoom:1', 'plus', 'Zoom in') +
    ib('zoom:-1', 'minus', 'Zoom out') +
    ib('reset', 'expand', 'Reset view') +
    ib('focus', 'target', 'Focus on your country');
  new ResizeObserver(queueMap).observe(mapEl);
}
function paint() {
  colors();
  $('#mapTools').innerHTML =
    btn('fronts','<span class="tw-dot"></span>'+S.wars.length+(S.wars.length===1?' war':' wars'),'tw-wars')+
    '<label class="layer">' +
    icon('layers', 18) +
    '<select id="layer" aria-label="Map overlay">' +
    opt(
      layers.map((n, i) => [i, n]),
      layer,
    ) +
    '</select>' +
    icon('down', 15) +
    '</label>' +
    ib('find', 'search', 'Find a country or province')+ib('mapFocus','expand',document.body?.classList?.contains('map-expanded')?'Exit full map':'Full map');
  $('#legend').innerHTML =
    layer === 0
      ? Object.entries(palette)
          .filter(([n]) => n !== 'At war' || S.wars.some((w) => w.p.includes(S.home)))
          .map(([n, c]) => '<span><i style="background:' + c + '"></i>' + n + '</span>')
          .join('')
      : layer === 1
        ? blocs
            .map(
              ([n, c], i) =>
                '<button data-b="' +
                i +
                '" data-a="bloc:' +
                i +
                '"><i style="background:' +
                c +
                '"></i>' +
                n +
                '</button>',
            )
            .join('')
        : layer === 7
          ? 'Satellite · local time'
          : layer === 6
            ? 'Resources · select a crossing to control trade'
            : layer === 5
              ? 'Red · belligerents &nbsp; / &nbsp; Slate · at peace'
              : 'Low <b style="background:linear-gradient(90deg,#253549,' +
                ['', '', '#ca535f', '#edbb62', '#e7793b'][layer] +
                ')"></b> High';
}
function colors() {
  for (const k of ids) {
    let el = landEls[k];
    el.style.fill = landColor(k);
    el.classList.toggle('home', S.home === k);
    el.classList.toggle('chosen', selected === k);
  }
  lastDetail = '';
  queueMap();
}
function queueMap() {
  if (!frame) frame = requestAnimationFrame(drawMap);
}
function safeCam() {
  W = mapEl.clientWidth;
  H = mapEl.clientHeight;
  scale = Math.min(Math.max(W, Math.min(780, H * 1.6)) / 34800, H / 18300) * z;
  cx = clamp(cx, 0, 36000);
  cy = clamp(cy, 0, 24300);
}
function drawMap() {
  frame = 0;
  safeCam();
  if (!W || !H) return;
  cam.setAttribute(
    'transform',
    'translate(' + (W / 2 - cx * scale) + ' ' + (H / 2 - cy * scale) + ') scale(' + scale + ')',
  );
  let detail = ids.filter((k) => {
    let [x, y] = point(geo(k)),
      w = atlas[k].w * scale;
    return (
      z >= 1.55 &&
      (w > 230 || z > 6 || k === selected || (k === S.home && z > 2)) &&
      x > -w &&
      x < W + w &&
      y > -w * 2 &&
      y < H + w * 2
    );
  });
  if (z >= 1.55)
    for (const k of ['USA', 'RUS', 'CAN', 'FRA', 'IDN', 'GBR']) if (!detail.includes(k)) detail.push(k);
  const owners=S.threads.territoryOwners||{}, occupied=executiveState().occupations;
  for(const id of [...Object.keys(owners),...Object.keys(occupied)]){const k=id.split(':')[0];if(!detail.includes(k))detail.push(k);}
  let key = detail.join() + ':' + region + selected + layer + JSON.stringify(owners)+JSON.stringify(occupied);
  if (key !== lastDetail) {
    $('#states').innerHTML = detail
      .map((k) =>
        atlas[k].a
          .map((a, i) => {
            let r = province(k, i);
            let c =
              selected === k && region === i
                ? '#dab065'
                : layer === 4
                  ? 'hsl(' + (154 - r.unrest * 1.5) + ' 50% 40%)'
                  : landColor(owners[k+':'+i]||k);
            return '<path data-k="' + k + '" data-i="' + i + '" fill="' + (occupied[k+':'+i]?'#bd7e43':c) + '" '+(occupied[k+':'+i]?'style="stroke:#ffe0a1;stroke-width:2;stroke-dasharray:4 4;vector-effect:non-scaling-stroke"':'')+' d="' + a[4] + '"/>';
          })
          .join(''),
      )
      .join('');
    lastDetail = key;
  }
  let lines = '',
    symbols = '',
    words = '',
    used = [],
    pathsDrawn = new Set();
  const visible = (x, y, d = 12) => x > d && x < W - d && y > d && y < H - d;
  function textAt(t, x, y, sz, cls = '', priority = false) {
    const w = (t.length * (sz * 0.65 + 1.6)) / 2;
    if (
      !visible(x, y, 6) ||
      x < w ||
      x > W - w ||
      (!priority && used.some(([a, b, c]) => Math.abs(y - b) < sz + 6 && Math.abs(x - a) < w + c + 5))
    )
      return;
    used.push([x, y, w]);
    words +=
      '<text class="' +
      cls +
      '" x="' +
      int(x) +
      '" y="' +
      int(y) +
      '" font-size="' +
      sz +
      '">' +
      esc(t) +
      '</text>';
  }
  function arc(p, q, col, dash = '5 5', thick = 1.4) {
    let [x, y] = point(p),
      [u, v] = point(q);
    if (Math.abs(x - u) > 19000 * scale) return;
    let d =
      'M' +
      x +
      ' ' +
      y +
      'Q' +
      (x + u) / 2 +
      ' ' +
      ((y + v) / 2 - Math.min(Math.abs(u - x) * 0.29 + 10, 120)) +
      ' ' +
      u +
      ' ' +
      v;
    lines +=
      '<path class="route" fill="none" stroke="' +
      col +
      '" stroke-width="' +
      thick +
      '" stroke-dasharray="' +
      dash +
      '" d="' +
      d +
      '"/>';
    return d;
  }
  function marker(xy, ico, color, act, title, r = 12, pulse = false, move = '') {
    let [x, y] = point(xy);
    if (!visible(x, y, 0) && !move) return;
    if (!move) used.push([x, y, r]);
    symbols +=
      '<g class="marker" data-a="' +
      act +
      '" ' +
      (move ? '' : 'transform="translate(' + x + ',' + y + ')"') +
      ' style="color:' +
      color +
      '"><title>' +
      esc(title) +
      '</title>' +
      (move ? '<animateMotion path="' + move + '" dur="18s" repeatCount="indefinite"/>' : '') +
      (pulse ? '<circle class="pulse" r="' + r + '"/>' : '') +
      '<circle r="' +
      r +
      '" stroke="currentColor" fill="#0b1726" stroke-width="1.4"/><g transform="translate(-8 -8)">' +
      icon(ico, 16) +
      '</g></g>';
  }
  if (layer === 6) {
    for (let [i, [n, a, b, g, x, y]] of routes.entries()) {
      arc(geo(a), [x, y], '#f8ce80');
      arc([x, y], geo(b), '#f8ce80');
      marker([x, y], 'ship', S.blocks.includes(i) ? '#fb6b78' : '#f6c574', 'route:' + i, n, 14, true);
    }
    for (let k of S.trade) arc(geo(S.home), geo(k), '#62fdda');
  }
  if (layer === 7) {
    lines += satelliteView();
  }
  if (layer === 6 || z > 2)
    S.regions.forEach((r, i) => {
      if (r.sites.length)
        marker(
          atlas[S.home].a[i].slice(2, 4),
          'bank',
          '#7effca',
          'region:' + S.home + ':' + i,
          buildings[r.sites[0]],
        );
    });
  if (S.alert) {
    let d = arc(geo(S.alert), geo(S.home), '#ff5144', '9 3', 3);
    marker(geo(S.alert), 'jet', '#ff7766', 'attack', 'Incoming threat', 13, true, reduced() ? '' : d);
  }
  let h = S.home,
    src = selected || h,
    cap = h === 'USA' ? [10300, 6900] : geo(h);
  if ((selected || layer === 1) && layer !== 6 && layer !== 7) {
    for (let b of allies(src)) arc(geo(src), geo(b), '#8bdaff');
  } else if (layer === 0 && z < 2)
    for (let k of h === 'USA' ? ['GBR', 'FRA', 'CAN'] : allies(h).slice(0, 3))
      if (ally(h, k)) arc(cap, geo(k), '#7ebefa');
  for (let w of S.wars) {
    let [a, b] = w.p,
      p = geo(a),
      q = geo(b);
    const route=arc(p,q,'#ff7975','5 5',2.5);
    if(route&&!reduced()){
      const progress=clamp(.5+w.score/250,.1,.9);
      for(const side of [0,1])lines+='<g pointer-events="none"><animateMotion path="'+route+'" dur="'+(side?4.4:3.7)+'s" repeatCount="indefinite" keyPoints="'+side+';'+progress+'" keyTimes="0;1" calcMode="linear" rotate="auto"/><path fill="'+(side?'#ff8275':'#ffe4a7')+'" stroke="#142033" d="M8 0L-5 -5L-2 0L-5 5Z"/></g>';
    }
    const center=[(p[0]+q[0])/2,(p[1]+q[1])/2];
    if(layer===5||w.p.includes(S.home)){
      const [cx,cy]=point(center);
      textAt(a+' / '+b+'  '+(w.score===0?'EVEN':(w.score>0?a:b)+' +'+Math.abs(w.score)),cx,cy-22,11,'',true);
    }
    marker(
      center,
      'bolt',
      '#ff776b',
      'conflict:' + a + ':' + b,
      'Conflict · ' + raw(a) + ' / ' + raw(b),
      13,
      true,
    );
  }
  S.regions.forEach((r, i) => {
    if (r.problem && (z >= 2 || r.unrest > 44))
      marker(atlas[h].a[i].slice(2, 4), 'alert', '#ff994e', 'region:' + h + ':' + i, r.problem, 11, true);
  });
  // Abstract game deployment indicators; no real-world operational routing.
  const stationed = new Map();
  for (const unit of S.units) {
    if (unit.loc === 'base' || unit.transit) continue;
    const key = unit.loc + ':' + unit.b;
    const entry = stationed.get(key) || {loc:unit.loc,b:unit.b,q:0};
    entry.q += unit.q;
    stationed.set(key,entry);
  }
  for (const unit of stationed.values()) {
    const [k,i] = unit.loc.split('.');
    if (!atlas[k]) continue;
    const p = i == null ? geo(k) : atlas[k].a[+i]?.slice(2,4);
    if (!p) continue;
    const color = ['#eac58a','#75cfff','#b8aaff','#ff9d85'][unit.b] || '#eac58a';
    const ico = ['shield','ship','jet','atom'][unit.b] || 'shield';
    const label = unit.q + ' formations · ' + locName(unit.loc);
    const offset = [(unit.b-1)*19/scale, 18/scale];
    const dest = [p[0]+offset[0],p[1]+offset[1]];
    marker(dest,ico,color,'military:Fleet',label,11,false);
    if (z < 4) textAt(String(unit.q),...point([dest[0],dest[1]+17/scale]),10,'',true);
  }
  for(const u of S.units.filter(u=>u.transit)){
    const pos=l=>l==='base'?cap:l.includes('.')?atlas[S.home].a[+l.split('.')[1]]?.slice(2,4):atlas[l]?geo(l):null;
    const from=pos(u.transit.from),to=pos(u.transit.to);if(!from||!to)continue;
    const color=['#eac58a','#75cfff','#b8aaff'][u.b]||'#eac58a',ico=['shield','ship','jet'][u.b]||'shield';
    const d=arc(from,to,color,'7 6',2.5);
    marker(to,ico,color,'military:Fleet',u.q+' formation(s) · arriving '+date(u.transit.arrive),11,true);
    if(d&&!reduced())marker(to,ico,color,'military:Fleet','Fictional formation movement in progress',12,false,d);
  }
  for(const [key,owner] of Object.entries(owners)){
    const [k,i]=key.split(':'),p=atlas[k]?.a[+i]?.slice(2,4);if(p)marker(p,'flag','#eac58a','region:'+k+':'+i,atlas[k].a[+i][0]+' · Sovereignty transferred to '+raw(owner),12);
  }
  for(const [key,o] of Object.entries(occupied)){
    const [k,i]=key.split(':'),p=atlas[k]?.a[+i]?.slice(2,4);if(p)marker(p,'alert','#ffae60','region:'+k+':'+i,'Temporary simulated occupation · '+raw(o.owner),10,true);
  }
  if (z < 2.2) {
    marker(cap, 'star', '#ffda83', 'country:' + h, raw(h) + ' • Seat of government', 13, true);
    if (h === 'USA' && S.m < 3) {
      marker([13800, 7900], 'ship', '#72d3ff', 'intel:1', 'Atlantic fleet report', 12);
      marker([30300, 9300], 'ship', '#ff8d85', 'intel:1', 'Naval activity', 12, true);
    }
  }
  for (let k of S.flashes)
    marker(geo(k), 'radio', '#ffa259', 'country:' + k, raw(k) + ' • Latest bulletin', 11, true);
  if (z < 2.6)
    for (let [t, x, y] of [
      ['NORTH ATLANTIC', -39, 19],
      ['SOUTH ATLANTIC', -20, -28],
      ['INDIAN OCEAN', 78, -28],
      ['PACIFIC', -148, -7],
      ['PACIFIC', 159, 9],
    ])
      textAt(t, ...point([(x + 180) * 100, (90 - y) * 135]), 10, 'sea');
  for (let k of [h, ...ids.filter((k) => k !== h).sort((a, b) => atlas[b].w - atlas[a].w)]) {
    let d = atlas[k],
      [x, y] = point(d.x),
      w = d.w * scale;
    if (detail.includes(k) && (w > 230 || k === selected || z >= 6)) {
      for (let [n, , a, b] of d.a) textAt(n, ...point([a, b]), z > 6 ? 13 : 11, 'stateName');
    } else if (w > 58 || k === h || selected === k || (z > 3 && w > 24)) {
      let t = raw(k).toUpperCase(),
        sz = clamp(w / 13, 10, 14);
      if (t.length > 13 && t.length * 8 > w) t = k;
      if (k === h && z < 2.2) {
        if (k !== 'USA') y += 25;
        else {
          x -= 3;
          sz = 10;
          if (w < 172) t = 'USA';
        }
      }
      textAt(t, x, y, sz, k === h ? 'own' : '', k === h);
    }
  }
  $('#graphics').innerHTML = lines + words;
  $('#markers').innerHTML = symbols;
}
let drag = false,
  origin;
const pointers = new Map();
function fly(x, y, target) {
  cancelAnimationFrame(anim);
  let t0 = performance.now(),
    a = cx,
    b = cy,
    v = z;
  target = clamp(target, 1, 180);
  function tick(t) {
    let r = reduced() ? 1 : 1 - Math.pow(1 - clamp((t - t0) / 370, 0, 1), 3);
    cx = a + (x - a) * r;
    cy = b + (y - b) * r;
    z = v + (target - v) * r;
    queueMap();
    if (r < 1) anim = requestAnimationFrame(tick);
  }
  anim = requestAnimationFrame(tick);
}
function focusMap(k, i = -1) {
  let p = i < 0 ? geo(k) : atlas[k].a[i].slice(2, 4),
    to = clamp(17500 / Math.max(atlas[k].w, 80), 2.3, 120) * (i < 0 ? 1 : 2);
  fly(p[0], p[1] + (innerWidth <= 950 ? 2000 / to : 0), to);
}
function zoomBy(f, x = W / 2, y = H / 2) {
  cancelAnimationFrame(anim);
  let n = clamp(z * f, 1, 180);
  cx += ((x - W / 2) / scale) * (1 - z / n);
  cy += ((y - H / 2) / scale) * (1 - z / n);
  z = n;
  safeCam();
  queueMap();
}
svg.onwheel = (e) => {
  e.preventDefault();
  let r = svg.getBoundingClientRect();
  zoomBy(Math.exp(-e.deltaY * 0.0018), e.clientX - r.x, e.clientY - r.y);
  tip.hidden = true;
};
svg.onpointerdown = (e) => {
  if (!pointers.size) {
    drag = false;
    origin = e;
  }
  pointers.set(e.pointerId, e);
  svg.setPointerCapture(e.pointerId);
  cancelAnimationFrame(anim);
};
svg.onpointermove = (e) => {
  const p = pointers.get(e.pointerId),
    r = svg.getBoundingClientRect();
  if (!p) {
    let t = e.target,
      k = t.dataset.k,
      i = t.dataset.i;
    if (!k) {
      tip.hidden = true;
      return;
    }
    tip.innerHTML =
      flag(k) +
      ' ' +
      (i == null ? name(k) : esc(atlas[k].a[i][0])) +
      ' · ' +
      status(k) +
      (k !== S.home ? ' ' + signed(rel(k)) : '');
    tip.hidden = false;
    tip.style.left = clamp(e.clientX - r.left + 14, 0, W - tip.offsetWidth - 6) + 'px';
    tip.style.top = clamp(e.clientY - r.top + 14, 0, H - tip.offsetHeight - 4) + 'px';
    return;
  }
  tip.hidden = true;
  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  if (dist(origin, e) > 4 || pointers.size > 1) drag = true;
  if (pointers.size === 2) {
    let q = [...pointers.values()].find((v) => v !== p);
    zoomBy(
      dist(e, q) / Math.max(1, dist(p, q)),
      (e.clientX + q.clientX) / 2 - r.x,
      (e.clientY + q.clientY) / 2 - r.y,
    );
  } else if (drag) {
    cx -= (e.clientX - p.clientX) / scale;
    cy -= (e.clientY - p.clientY) / scale;
    queueMap();
  }
  pointers.set(e.pointerId, e);
};
svg.onpointerleave = () => (tip.hidden = true);
svg.onpointercancel = (e) => pointers.delete(e.pointerId);
svg.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (drag || !origin) return;
  let t = origin.target,
    k = t.dataset.k,
    i = t.dataset.i,
    a = t.closest('[data-a]');
  tip.hidden = true;
  if (a) act(a.dataset.a);
  else if (k) act(i == null ? 'country:' + k : 'region:' + k + ':' + i);
  else closePanel();
};
mapEl.onkeydown = (e) => {
  if (e.target !== mapEl) return;
  let k = e.key;
  if (k === '+' || k === '-') zoomBy(k === '+' ? 1.5 : 1 / 1.5);
  if (k.startsWith('Arrow')) {
    e.preventDefault();
    cx += (((k === 'ArrowRight') - (k === 'ArrowLeft')) * 60) / scale;
    cy += (((k === 'ArrowDown') - (k === 'ArrowUp')) * 60) / scale;
    queueMap();
  }
};
