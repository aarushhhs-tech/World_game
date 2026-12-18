'use strict';
function sceneAction(a, k, b, i, j) {
  let p = S.player,
    h = S.home;
  if (a === 'legacy') {
    legacy();
    return true;
  }
  if (a === 'montage') {
    montage();
    return true;
  }
  if (a === 'farewell') {
    cutscene(
      'Final address',
      S.ending + ' · ' + p.n + ' thanks the nation for ' + S.m + ' months in office.',
      3,
      btn('legacy', 'Review legacy'),
    );
    return true;
  }
  if (S.ending) return false;
  switch (a) {
    case 'office':
      office();
      break;
    case 'room':
      showRoom(k);
      break;
    case 'tv':
      tv(i || 0);
      break;
    case 'segment': {
      let el = $('#screen .studio');
      if (el) {
        sceneStep = (sceneStep + 1) % 3;
        el.innerHTML = stage(
          art(sceneStep === 1 ? 3 : 1) +
            '<div class="hosts">' +
            portrait('anchor' + channel, 8, true) +
            (sceneStep === 1 ? portrait('guest', -9) : '') +
            '</div><div class="tvlogo">' +
            (sceneStep === 1 ? 'Roundtable' : 'Live report') +
            '</div>',
          'city',
        );
      }
      break;
    }
    case 'narrate':
      settingsState.speech = !(settingsState.speech && sound);
      sound = true;
      settingsState.sound = true;
      applySettings();
      render();
      tv(channel);
      break;
    case 'tour':
      focusMap(h, i);
      tour(i);
      break;
    case 'goCity':
      tour(+$('#city').value);
      break;
    case 'festival':
      if (spend(4, 'festival')) {
        let r = S.regions[i];
        r.app = clamp(r.app + 7);
        r.unrest = clamp(r.unrest - 4);
        change({ approval: 3, loyalty: !j ? 4 : 0 });
        let n = ['Military parade', 'National rally', 'Concert', 'National holiday'][j];
        finish(n + ' in ' + r.cap, [h], true);
        tour(i, n);
      }
      break;
    case 'visit':
      visits(k);
      break;
    case 'host':
      host = !host;
      visits(k);
      break;
    case 'venue': {
      let cost = j === 2 ? 5 : j === 1 ? 3 : 0;
      if (cost && !spend(cost)) break;
      if (cost) {
        relations(k, j === 2 ? 9 : 5);
        change({ rep: 2 });
        notice('State visit · ' + raw(k), [k, h], true);
      }
      talk = k;
      venue = j;
      meeting(k);
      if (cost)
        $('#modal .stage').insertAdjacentHTML(
          'beforeend',
          '<div class="arrival">' + icon(host ? 'jet' : 'case', 58) + '</div>',
        );
      save();
      break;
    }
    case 'say': {
      let el = all('#modal [data-a^="say:"]')[i];
      $('#message').value = el.textContent;
      $('#message').focus();
      break;
    }
    case 'note':
      $('#message').value = 'Private note · ';
      $('#message').focus();
      break;
    case 'leave':
    case 'insult':
      if (spend()) {
        relations(k, a === 'leave' ? -9 : -24);
        S.world[k].grudge = clamp(S.world[k].grudge + 8);
        closeModal();
        finish((a === 'leave' ? 'Walkout during talks with ' : 'Public insult to ') + raw(k), [k, h], true);
      }
      break;
    case 'deal':
      popup(
        'Offer terms',
        hall(k, 5) +
          group(
            ...[0, 1, 3].map((v) =>
              btn('dip:' + k + ':' + v, ['Alliance', 'Trade agreement', '', 'Aid'][v], '', dipReason(k, v)),
            ),
            war(k) ? btn('peace:' + k, 'Ceasefire') : '',
            btn('favor:' + k, 'Promise a favor', '', S.favors.includes(k) ? 'Already promised' : ''),
            btn('meet:' + k, 'Return to talks'),
          ),
      );
      break;
    case 'peace':
      closeModal();
      battle(k, 5);
      break;
    case 'favor':
      if (spend()) {
        relations(k, 6);
        S.favors.push(k);
        S.delay.push({
          m: S.m + 3,
          title: raw(k) + ' calls in a favor',
          summary: 'Honor your promise or face a loss of trust.',
          choices: ['Fund assistance', 'Refuse the request'],
        });
        closeModal();
        finish('Favor owed to ' + raw(k), [h, k], true);
      }
      break;
    case 'gifts':
      popup(
        'Diplomatic gifts',
        giftNames
          .map((x, n) =>
            btn(
              'gift:' + k + ':' + n,
              x + ' · $' + [2, 1, 6, 1, 1][n] + 'B',
              'choice',
              n === 3 && S.stock[2] < 5 ? 'Need food supplies' : reason([2, 1, 6, 1, 1][n], 'gift' + k),
            ),
          )
          .join(''),
      );
      break;
    case 'gift':
      if (spend([2, 1, 6, 1, 1][j], 'gift' + k)) {
        if (j === 3) S.stock[2] -= 5;
        let d = j === 4 && S.world[k].trait === 'Hawk' ? -3 : j === 2 ? 10 : 5;
        relations(k, d);
        (S.threads[k] ??= []).push([
          npcName(k),
          d > 0 ? 'Thank you for the ' + giftNames[j].toLowerCase() + '.' : 'This is a serious negotiation.',
        ]);
        finish('Gift delivered · ' + giftNames[j], [k, h]);
        meeting(k, false, j);
      }
      break;
    case 'perk': {
      let [n, v, e] = perks[i];
      if (p.liquid + v < 0 || !spend(i === 9 ? 2 : 0, 'perk' + (e ? 'risk' : 'legal'))) break;
      p.liquid = round(p.liquid + (i === 0 ? pick([-2, 1, 3, 5]) : v));
      if (i === 2) p.business++;
      p.exposure = clamp(p.exposure + e);
      if (e) change({ corrupt: int(e / 3), trust: -2 });
      finish(n + ' · personal ledger updated', [h], true);
      break;
    }
    case 'lux':
      if (!p.assets.includes(i) && (unlocked() || p.liquid >= luxury[i][1]) && spend()) {
        if (!unlocked()) p.liquid = round(p.liquid - luxury[i][1]);
        p.assets.push(i);
        S.factions[7].app = clamp(S.factions[7].app + 5);
        change({ approval: -2 });
        finish('Purchased ' + luxury[i][0]);
        if (!S.ending) act('show:' + i);
      }
      break;
    case 'show':
      popup(
        luxury[i][0],
        stage(luxArt(i), 'property') + group(...p.assets.map((n) => btn('show:' + n, luxury[n][0]))),
      );
      break;
    case 'stash':
    case 'reclaim': {
      let v = a === 'stash' ? 5 : -p.hidden;
      if (p.liquid < v || !v) {
        toast('Insufficient funds');
        break;
      }
      if (!spend()) break;
      p.hidden = round(p.hidden + v);
      p.liquid = round(p.liquid - v);
      p.exposure = clamp(p.exposure + Math.sign(v) * 4);
      finish('Private transfer recorded');
      break;
    }
    case 'rich':
      if (!p.friends.includes(i) && !p.enemies.includes(i) && spend()) {
        let ok = p.assets.length > 0 || dice(2);
        p[ok ? 'friends' : 'enemies'].push(i);
        change(ok ? { power: 3, corrupt: 1 } : { rival: 4 });
        finish(person(885 + i) + (ok ? ' joins your circle' : ' backs your rival'));
      }
      break;
    case 'spin':
      if (spend(4, 'spin')) {
        change(
          [
            { approval: 5, trust: -5 },
            { rep: 4, corrupt: 2 },
            { trust: 5, power: -2 },
          ][i],
        );
        finish('Public information campaign launched');
      }
      break;
    default:
      return false;
  }
  return true;
}
