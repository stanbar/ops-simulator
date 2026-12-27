import {
  squad,
  beats,
  winsNeeded,
  career,
  train,
  currentWeek,
  rematch,
  newSeason,
  fixture,
  assign,
  active,
  participants,
  ready,
  scout,
  push,
  pushEffect,
  advance,
  nextMatch,
  resolve,
  table,
} from './league.mjs';
import { fixtures } from './stories.mjs';
import { portrait, panorama, suits, trophy } from './art.mjs';

const key = 'spectrum.objective-reality.v1';
const main = document.querySelector('main');
const dialog = document.querySelector('dialog');
const message = document.querySelector('#message');
let leagueRecord = null;
let season = newSeason(),
  lang = 'pl',
  focus = 0,
  saved = true;
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (data) {
    season = data.season;
    lang = data.lang;
    focus = data.focus;
  }
} catch {
  saved = false;
}
const l = (pl, en) => (lang === 'en' ? en : pl);
const t = (obj) => obj[lang];
const sign = (n) => (n > 0 ? '+' + n : String(n).replace('-', '−'));
const mark = (n) => '<b class="' + (n < 0 ? 'negative' : n > 0 ? 'positive' : '') + '">' + sign(n) + '</b>';
const tag = (k) => '<b class="tag ' + k[0] + ' ' + k + '">' + k + '</b>';
const tags = (p) => tag(p.o) + tag(p.d);
const actions = {
  scout: '<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M10 7v6M7 10h6"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  roster: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 5 0 0 1 14 0v2M16 5a4 4 0 0 1 0 7m2 3q4 1 4 5"/>',
  cup: '<path d="M6 3h12v6a6 6 0 0 1-12 0zm0 2H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v6m-5 0h10"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="m12 12 9-9"/>',
  bolt: '<path d="M14 2 4 14h7l-1 8 10-13h-7Z"/>',
  shirt: '<path d="M8 3a4 4 0 0 0 8 0l6 4-2 5-3-1v10H7V11l-3 1-2-5z"/>',
};
const icon = (name) =>
  '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true">' +
  actions[name] +
  '</svg>';
const btn = (action, body, id = '', attr = '') =>
  `<button data-act="${action}" data-id="${id}" ${attr}>${body}</button>`;
const position = (i) => l('Pozycja ', 'Position ') + (i + 1);
const resultText = (r) => r.score + '–' + (3 - r.score);
const needText = (need) => (need === 'T' ? l('naprawa', 'fix') : l('emocje', 'feelings'));
const styleText = (o) =>
  ({ Ne: l('opcje', 'options'), Ni: l('jedna wizja', 'one vision'), Si: l('procedury', 'procedures') })[o];
const isFinal = () => season.history.length === fixtures.length;

function seasonBar(week, stats) {
  const calendar = fixtures
    .map(({ club }, i) => {
      const r = stats.results[i];
      return `<span class="${r ? (r.won ? 'win' : 'loss') : i === week ? 'now' : ''}" title="${club}">${r ? resultText(r) : i + 1}</span>`;
    })
    .join('');
  return `<div class="season"><strong>${l('Sezon', 'Season')} ${String(season.number).padStart(2, '0')}</strong>
  <div class="calendar">${calendar}</div>
  <div class="record">${icon('cup')} <strong>${stats.wins >= winsNeeded ? '✓ ' : ''}${stats.wins}${stats.wins >= winsNeeded ? '' : '/' + winsNeeded}</strong> ${l('zwycięstw', 'wins')}</div></div>`;
}

function roster(match, stats) {
  const ids = active(match);
  const draft = match.phase === 'draft';
  const playing = participants(match);
  const result = match.phase === 'result';
  let points = 0;
  const cards = squad
    .map((p) => {
      const {
        level,
        xp,
        promoted,
        progress,
        points: free,
      } = career(season, p.id, leagueRecord ? currentWeek(season) : season.history.length);
      points += free;
      const pos = ids.indexOf(p.id);
      const gains = !leagueRecord && result && playing.has(p.id);
      const badge = gains ? (promoted ? 'LVL ↑' : '+1 XP') : pos >= 0 ? '#' + (pos + 1) : free ? '↑' : null;
      const unavailable = result || (!draft && match.lineup.includes(p.id));
      const label = [p.name, p.o, p.d, 'LVL ' + level, xp + ' XP', pos >= 0 ? position(pos) : ''].join(' ');
      return btn(
        'player',
        `
      <span class="portrait">${portrait(p.id)}${badge ? `<b class="badge ${gains || pos < 0 ? 'gain' : ''}">${badge}</b>` : ''}</span>
      <span class="name">${p.name}<small>LV${level}</small></span>
      <span class="skills">${tags(p)}</span>
      <span class="xp"><i style="width:${progress * 100}%"></i></span>`,
        p.id,
        `class="player ${pos >= 0 ? 'picked' : ''}" style="--suit:${suits[Math.floor(p.id / 3)]}" aria-label="${label}" title="${label}" ${unavailable ? 'disabled' : ''}`,
      );
    })
    .join('');
  return `<aside>
    <div class="row"><h2>${icon('roster')}${l('Twoja kadra', 'Your squad')}</h2>
      ${btn('training', l('Trening', 'Training') + (points && draft ? ` <b>+${points}</b>` : ' ↑'), '', `class="training ${points && draft && !leagueRecord ? 'available' : ''}" ${leagueRecord ? 'disabled' : ''}`)}</div>
    <div class="grid">${cards}</div>
    ${!leagueRecord && isFinal() ? seasonReport(stats) : legend()}
  </aside>`;
}

function seasonReport(stats) {
  const rows = stats.results.flatMap((r) => r.rows);
  const counters = rows.filter((r) => r.edge === 4).length;
  const fits = rows.filter((r) => r.fit).length;
  return `<div class="summary">
   <strong>${l('Bilans sezonu', 'Season review')}</strong>
   <div class="row"><span>${l('Udane kontry', 'Successful counters')}</span><b>${counters}/${rows.length}</b></div>
   <div class="row"><span>${l('Trafne akcje T/F', 'Matching T/F actions')}</span><b>${fits}/${rows.length}</b></div>
   <div class="row"><span>${l('Mecze wygrane 3–0', 'Clean sweeps')}</span><b>${stats.results.filter((r) => r.score === 3).length}/${stats.results.length}</b></div>
 </div>`;
}

function legend() {
  return `<div class="legend">
    <strong>${l('Kontra +4 · Remis +1 · Porażka −1', 'Counter +4 · Tie +1 · Loss −1')}</strong>
    <div class="wheel">${Object.keys(beats)
      .map((o) => `<span>${tag(o)} ${styleText(o)}</span> <i>›</i>`)
      .join('')}${tag('Ne')}</div>
    <p>${tag('T')} ${l('naprawa', 'fix')} &nbsp; ${tag('F')} ${l('emocje i relacje', 'feelings and trust')}</p>
    <p><b>Ti / Fi</b> ${l('celnie +5, pomyłka −2', 'match +5, miss −2')}<br/><b>Te / Fe</b> ${l('+1 dla wszystkich, celnie +2', '+1 to all, match +2')}</p>
  </div>`;
}

function slot(p, i, result) {
  const inside = p
    ? `${portrait(p.id)}<span>${p.name}<span class="skills">${tags(p)}</span></span>`
    : `${icon('plus')}${l('Wybierz z kadry', 'Pick a player')}`;
  if (result) return `<div class="slot">${inside}</div>`;
  return btn(
    'lane',
    inside,
    i,
    `class="slot ${p ? 'filled' : ''}" aria-pressed="${focus === i}" aria-label="${position(i)} · ${p ? p.name : l('wybierz', 'select')}"`,
  );
}

function breakdown(row) {
  const { pulse, strike, boost, spill, craft, fit, narrow, player, need } = row;
  const entries = [
    [l('Wsparcie De', 'De support'), pulse],
    [player.d, strike],
    [l('Trening', 'Training'), craft],
    ['All in', boost],
    [l('Wpływ obok', 'Spillover'), spill],
  ].filter(([, n], index) => n || index === 1);
  let reason;
  if (row.won) reason = t(row.success);
  else if (!fit && narrow)
    reason =
      need === 'F'
        ? l('Tłumaczenie pogłębia poczucie niezrozumienia.', 'Explaining leaves people feeling more alone.')
        : l('Pocieszanie opóźnia naprawę.', 'Comfort delays the fix.');
  else if (!fit)
    reason =
      l('Wsparcie dociera do zespołu. Tu brakuje ', 'The team gets support. This spot needs ') + need + '.';
  else if (row.edge !== 4) {
    const counter = Object.keys(beats).find((o) => beats[o] === row.o);
    reason =
      l('Trafna akcja. Kontrą na ', 'Right action. Counter ') + row.o + l(' jest ', ' with ') + counter + '.';
  } else
    reason =
      l('Dobry kierunek. Brakuje ', 'Good approach. Short by ') +
      (row.pressure - row.total) +
      l(' pkt.', ' pts.');
  return `<div class="breakdown">${entries.map(([text, n]) => `<span>${text} ${mark(n)}</span>`).join('')}</div><p class="reason">${reason}</p>`;
}

function pushControl(lanes, i, row, match) {
  if (match.tactic?.kind === 'sub')
    return `<div class="intel">${l('Zmiana na pozycji', 'Sub at')} #${match.tactic.lane + 1}</div>`;
  const { target, boost, spill } = pushEffect(lanes, i, row.player);
  return btn(
    'push',
    icon('bolt') + 'All in ' + sign(boost) + ' → #' + (target + 1) + ' ' + mark(spill),
    i,
    `class="push" aria-pressed="${!!row.boost}"`,
  );
}

function laneCard(lanes, i, match, row) {
  const lane = lanes[i];
  const draft = match.phase === 'draft',
    result = match.phase === 'result';
  const selected = focus === i;
  const known = !draft || i === match.scout;
  const p = squad[active(match)[i]];
  const intel = known
    ? `<div class="intel">${l('Rywal', 'Rival')} ${tag(lane.o)} · ${tag(lane.need)} ${needText(lane.need)}</div>`
    : match.scout === null
      ? btn('scout', icon('scout') + l('Zbadaj • Se', 'Scout • Se'), i, 'class="scan"')
      : `<div class="intel">${l('Brak zwiadu', 'Unscouted')}</div>`;
  const quote = `<div class="evidence"><small>${l('Rywal', 'Rival')}</small>
   <q>${t(lane.quote)}</q><small>${l('Na miejscu', 'On site')}</small><p>${t(lane.clue)}</p></div>`;
  let feedback = '';
  if (!draft) {
    const { starter, player, read, won, total, boost, spill } = row;
    const score = result ? total : read;
    const progress = Math.max(0, Math.min(100, (100 * score) / lane.pressure));
    feedback = `<div class="outcome ${result ? (won ? 'good' : 'bad') : ''}">
    <div class="row"><b>${result ? (won ? l('Sukces', 'Solved') : l('Porażka', 'Lost')) : l('Odczyt', 'Read')}</b>
     <strong>${result ? score : sign(score)} / ${lane.pressure}</strong></div>
     <div class="meter"><i style="width:${progress}%"></i></div></div>
     <div class="duel">${starter.name} ${tag(starter.o)} ${row.edge === 4 ? '›' : row.edge === 1 ? '=' : '‹'} ${tag(row.o)} ${mark(read)}</div>`;
    if (result) feedback += breakdown(row);
    else
      feedback += `<p class="impact">${player.d} ${mark(row.strike + row.craft)} · De ${mark(row.pulse)}${boost ? ' · All in ' + mark(boost) : ''}${spill ? ' · ' + l('obok ', 'spill ') + mark(spill) : ''}</p>`;
  }
  return `<article class="${selected ? 'selected' : ''}" data-lane="${i}" style="--delay:${i * 170}ms">
   <div class="row"><h3><span>0${i + 1}</span> ${t(lane.title)}</h3><b class="target">${icon('aim')}${lane.pressure}</b></div>
   ${draft ? quote : ''}${intel}${feedback}
   ${slot(p, i, result)}
   ${match.phase === 'half' ? pushControl(lanes, i, row, match) : ''}
   ${draft ? '' : `<details><summary>${l('Wskazówki', 'Evidence')}</summary>${quote}</details>`}
 </article>`;
}

function controls(match, stats) {
  let title,
    detail,
    action,
    extra = '';
  const { phase, lineup, tactic } = match;
  if (phase === 'draft') {
    const count = lineup.filter((id) => id !== null).length;
    title = ready(match)
      ? l('Skład gotowy', 'Lineup ready')
      : l('Obsadź pozycję', 'Fill spot') + ' #' + (focus + 1);
    detail = ready(match)
      ? l('W przerwie możesz zmienić jedną osobę.', 'One substitution is available at halftime.')
      : l('Wybierz osobę z kadry. Wygrana za 2 z 3 sytuacji.', 'Pick from the squad. Solve 2 of 3 to win.');
    action = l('Graj', 'Play') + ' · ' + count + '/3';
  } else if (phase === 'half') {
    title =
      tactic?.kind === 'sub'
        ? squad[lineup[tactic.lane]].name + ' → ' + squad[tactic.id].name
        : tactic
          ? 'All in · #' + (tactic.lane + 1)
          : l('Jedna decyzja', 'One decision');
    detail = tactic
      ? l(
          'Odczyt zostaje. Możesz jeszcze zmienić decyzję.',
          'The read stands. You can still change your call.',
        )
      : l(
          'Wprowadź zmiennika, zagraj All in lub utrzymaj skład.',
          'Use a sub, go All in or hold your lineup.',
        );
    if (tactic) extra = btn('clear', l('Cofnij', 'Undo'));
    action = l('Rozstrzygnij', 'Finish');
  } else {
    const r = stats.results.at(-1);
    title = (r.won ? l('Wygrana', 'Victory') : l('Przegrana', 'Defeat')) + ' ' + resultText(r);
    detail = l('Każdy uczestnik zdobywa 1 XP.', 'Everyone who played earns 1 XP.');
    if (isFinal()) {
      title =
        icon('cup') +
        (stats.champion ? l('Puchar jest Twój!', 'You won the cup!') : l('Koniec sezonu', 'Season over'));
      detail =
        l('Wygrane mecze ', 'Matches won ') +
        stats.wins +
        '/' +
        fixtures.length +
        l(' · Sytuacje ', ' · Solved ') +
        stats.points +
        '/' +
        fixtures.length * 3;
    }
    if (leagueRecord) {
      title = l('Sparing ', 'Friendly ') + resultText(r);
      detail =
        l('Oficjalny wynik ', 'Official score ') +
        resultText(resolve(leagueRecord)) +
        l(' · Bez XP', ' · No XP');
    }
    extra = btn('rematch', l('Sparing', 'Replay'));
    action = leagueRecord
      ? l('Wróć do ligi', 'Return')
      : isFinal()
        ? l('Nowy sezon', 'New season')
        : l('Następny mecz', 'Next match');
  }
  return `<div class="controls"><div><strong>${title}</strong><p>${detail}</p></div>${extra}
   ${btn('play', action + icon('arrow'), '', `class="primary" ${phase === 'draft' && !ready(match) ? 'disabled' : ''}`)}</div>`;
}

function render(reveal = false) {
  document.documentElement.lang = lang;
  document.querySelector('#language').textContent = l('EN', 'PL');
  document.querySelector('#help').textContent = l('Zasady', 'Rules');
  const week = currentWeek(season),
    stats = table(season);
  const { phase } = season.match;
  const result = phase === 'result',
    draft = phase === 'draft';
  const match = result ? season.history[week] : season.match;
  const { lanes, title, club, story } = fixture(week, season.number);
  const report = draft ? null : result ? stats.results[week] : resolve(season, week);
  const finished = isFinal() && !leagueRecord;
  const stage = draft
    ? l('Ustaw skład', 'Set your lineup')
    : result
      ? report.won
        ? l('Zwycięstwo', 'Victory')
        : l('Przegrana', 'Defeat')
      : l('Przerwa', 'Halftime');
  const info = draft
    ? l('Zwiad Se', 'Se scout') + ' ' + Number(match.scout === null) + '/1'
    : result
      ? resultText(report)
      : l('Zmiana lub All in', 'Sub or All in') + ' ' + Number(!match.tactic) + '/1';
  main.className = 'wrap ' + phase + (reveal ? ' reveal' : '');
  main.innerHTML = `
 ${saved ? '' : '<p class="negative">' + l('Zapis niedostępny. Gra działa w tej karcie.', 'Saving unavailable. This game lasts until reload.') + '</p>'}
 ${leagueRecord ? `<div class="season friendly"><strong>${l('Sparing', 'Friendly')}</strong><span>${l('Bez XP · W lidze ', 'No XP · League ')}${resultText(resolve(leagueRecord))}</span>${btn('return', l('Wróć do ligi', 'Return'))}</div>` : seasonBar(week, stats)}
 <div class="layout">
 <section class="pitch">
   <div class="hero">${panorama(week)}
   <div><small>${l('Mecz', 'Match')} ${week + 1}/${fixtures.length} &nbsp; / &nbsp; vs ${club}</small>
   <h1>${finished && stats.champion ? l('Puchar ligi!', 'League champions!') : t(title)}</h1>
   <p>${finished ? l('Nowy sezon zmieni taktykę rywali. Cała kadra zacznie od pierwszego poziomu.', 'New season, new rival strategies. Everyone starts at level one.') : t(story)}</p></div>
   ${finished && stats.champion ? trophy : ''}</div>
   <div class="row heading"><h2>${icon(draft ? 'shirt' : result ? 'cup' : 'bolt')}${stage}</h2><span>${info}</span></div>
   <div class="tabs">${lanes.map((lane, i) => btn('lane', `#${i + 1} ${t(lane.title)}<br/><strong>${squad[active(match)[i]]?.name ?? '+'} ${result ? (report.rows[i].won ? '✓' : '×') : ''}</strong>`, i, `aria-pressed="${focus === i}"`)).join('')}</div>
   <div class="lanes">${lanes.map((_, i) => laneCard(lanes, i, match, report?.rows[i])).join('')}</div>
   ${controls(match, stats)}
 </section>
 ${roster(match, stats)}
 </div>`;
  message.textContent = stage + ' · ' + main.querySelector('.controls').innerText;
}

function pop(title, body) {
  dialog.innerHTML = `<div class="row"><h2 id="modal-title">${title}</h2>${btn('close', '×', '', `aria-label="${l('Zamknij', 'Close')}"`)}</div>${body}`;
  if (!dialog.open) dialog.showModal();
}
function training() {
  const rows = squad
    .map((p) => {
      const c = career(season, p.id);
      const disabled = season.match.phase !== 'draft' || !c.points ? 'disabled' : '';
      const upgrade = (skill, label) =>
        btn(
          skill,
          label + ' +' + c[skill],
          p.id,
          `${disabled} aria-label="${p.name} · ${label} +${c[skill]}"`,
        );
      return `<div class="trainee">${portrait(p.id)}<div><strong>${p.name} · LV${c.level}</strong><p>${c.xp} XP ${c.points ? ' · ↑ ' + c.points : ''}</p></div>
     ${upgrade('read', l('Odczyt', 'Read'))}${upgrade('craft', l('Akcja', 'Action'))}</div>`;
    })
    .join('');
  pop(
    l('Trening', 'Training'),
    `<p>${l('Przy 2 i 4 XP gracz awansuje i zyskuje punkt. Przed meczem kliknij wybraną umiejętność, by ją ulepszyć do końca sezonu.', 'Players level up at 2 and 4 XP. Before a match, click a skill to spend a point for the rest of the season.')}</p>
  <p>${l('Odczyt dodaje 1 pkt przy kontrze lub remisie. Akcja dodaje 1 pkt za trafne T lub F.', 'Read adds 1 on a counter or tie. Action adds 1 on a T or F match.')}</p>${rows}`,
  );
}

function help() {
  pop(
    l('Jak zdobyć puchar', 'How to win the cup'),
    `
  <p>${l('Wygraj 5 z 7 meczów. W każdym rozwiąż przynajmniej dwie sytuacje. Cel przy tarczy to liczba potrzebnych punktów.', 'Win 5 of 7 matches. Solve at least two situations per match. The target shows the points you need.')}</p>
  <h3>${l('1. Rozpoznaj rywala', '1. Read the rival')}</h3>
  <p>${l('Cytat zdradza styl rywala. Wystaw kontrę (+4). Ten sam styl daje +1, przegrany pojedynek −1. Raz na mecz zwiad Se ujawni styl i potrzebę.', 'The quote gives away the rival’s style. Pick a counter (+4). Matching styles earn +1, losing costs 1. Se reveals one style and need per match.')}</p>
  ${legend()}
  <h3>${l('2. Dobierz działanie', '2. Match the action')}</h3>
  <p>${l('Wskazówka „Na miejscu” mówi, czy trzeba coś naprawić (T), czy kogoś wysłuchać (F). Di skupia się na własnej pozycji. Każdy De wspiera wszystkie trzy, również przy chybieniu. Punkty się sumują.', 'On-site evidence tells you whether to fix something (T) or hear someone out (F). Di focuses on one spot. Each De helps all three, even on a miss. Add the points together.')}</p>
  <h3>${l('3. Zareaguj w przerwie', '3. Make the halftime call')}</h3>
  <p>${l('Możesz zachować skład lub podmienić jedną osobę po odczycie. Zmiennik wnosi tylko działanie. Możesz też zagrać All in. Trafna akcja zyskuje 2, błędna traci 2. Kolejna pozycja (3 → 1) dostaje +1, gdy potrzebuje użytej funkcji T/F, albo −1 w przeciwnym razie.', 'Keep your squad or bring one substitute for the action only. Alternatively go All in. A correct action adds 2, a miss loses 2. The next spot (3 → 1) gets +1 if it needs the same T/F action or −1 otherwise.')}</p>
  <p>${l('Każdy występ daje 1 XP. Trenuj przed meczem po zdobyciu 2 i 4 XP. Nowy sezon zmienia plany rywali i zeruje poziomy.', 'Each appearance earns 1 XP. Train before a game at 2 and 4 XP. A new season changes rival plans and resets levels.')}</p>
  <p>${l('Po meczu rozegraj sparing, by przetestować inny skład. Wynik ligowy i XP zostaną bez zmian.', 'Replay the last match to test another lineup. Its league score and XP stay unchanged.')}</p>
  ${leagueRecord ? '' : btn('restart', l('Zacznij sezon od początku', 'Restart season'))}`,
  );
}

function update(reveal = false) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ season: leagueRecord ?? season, lang, focus: leagueRecord ? 0 : focus }),
    );
    saved = true;
  } catch {
    saved = false;
  }
  render(reveal);
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const { act } = button.dataset,
    id = Number(button.dataset.id);
  const m = season.match;
  let reveal = false;
  switch (act) {
    case 'close':
      return dialog.close();
    case 'help':
      return help();
    case 'training':
      return training();
    case 'restart':
      return pop(
        l('Powtórzyć sezon?', 'Restart season?'),
        `<p>${l('Utracisz wyniki i treningi tego sezonu.', 'You will lose this season’s results and upgrades.')}</p>${btn('reset', l('Powtórz sezon', 'Restart season'))}`,
      );
    case 'reset':
      season = newSeason(season.number);
      focus = 0;
      dialog.close();
      break;
    case 'language':
      lang = l('en', 'pl');
      break;
    case 'read':
    case 'craft':
      season = train(season, id, act);
      update();
      return training();
    case 'lane':
      focus = id;
      break;
    case 'scout':
      season.match = scout(m, id);
      focus = id;
      break;
    case 'push':
      season.match = m.tactic?.kind === 'push' && m.tactic.lane === id ? { ...m, tactic: null } : push(m, id);
      focus = id;
      break;
    case 'clear':
      season.match = { ...m, tactic: null };
      break;
    case 'player': {
      season.match = assign(m, focus, id);
      if (m.phase === 'draft' && season.match.lineup[focus] !== null) {
        const open = season.match.lineup.indexOf(null);
        if (open !== -1) focus = open;
      }
      break;
    }
    case 'rematch':
      leagueRecord ??= season;
      season = rematch(leagueRecord);
      focus = 0;
      break;
    case 'return':
    case 'play':
      if (leagueRecord && (act === 'return' || m.phase === 'result')) {
        season = leagueRecord;
        leagueRecord = null;
      } else if (m.phase === 'result') season = isFinal() ? newSeason(season.number + 1) : nextMatch(season);
      else {
        season = advance(season);
        reveal = true;
      }
      focus = 0;
      break;
    default:
      return;
  }
  update(reveal);
  if (['play', 'reset', 'return', 'rematch'].includes(act)) window.scrollTo(0, 0);
  if (event.detail && act === 'lane' && button.classList.contains('slot')) {
    main.querySelector('.grid').scrollIntoView({ block: 'nearest' });
  }
  if (event.detail && act === 'player') {
    main.querySelector('.lanes').scrollIntoView({ block: 'nearest' });
  }
  if (!event.detail) {
    const same = [...main.querySelectorAll('button:not(:disabled)')].find(
      (b) => b.dataset.act === act && b.dataset.id === button.dataset.id && b.offsetWidth,
    );
    const next = same ?? main.querySelector('button:not(:disabled)');
    if (!button.isConnected) next?.focus({ preventScroll: true });
  }
});
render();
