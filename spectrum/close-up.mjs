import { Encounter, cases } from './encounter.mjs';
import { specialty } from './needs.mjs';

const $ = (id) => document.getElementById(id);
const points = [
  [50, 20],
  [16, 62],
  [50, 62],
  [84, 62],
];
function locationOf(i) {
  const [x, y] = points[i];
  return [x, cases[game.key].task ? y : 48];
}
const icons = {
  car: '<path d="M5 18l4-9h22l4 9 2 3v10h-5v-4H8v4H3V21zM5 18h30M9 23h3m16 0h3"/>',
  pipe: '<path d="M3 9h15a11 11 0 0 1 11 11v3h-9v-3a2 2 0 0 0-2-2H3zM8 7v13m10 3h13m-7 4q-7 9 0 9t0-9z"/>',
  Di: '<path d="M33 20 7 8l5 12-5 12z"/>',
  De: '<path d="m32 20-9-10L7 7l7 13-7 13 16-3z"/>',
};

let game, focus;
const active = (i) => game.sites[i]?.void;
const person = (i) => game.agents[i - 1];
function name(i) {
  return i ? person(i).name : game.key === 'pipe' ? 'Pipe' : 'Car';
}
const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
function changes(turn) {
  return turn.deltas
    .map((n, i) => (n ? name(i) + ' ' + signed(n) : ''))
    .filter(Boolean)
    .join(' · ');
}

function start(key) {
  game = new Encounter(key);
  focus = game.adaTarget.site;
  $('quote').textContent = cases[key].quote;
  for (const b of $('cases').children) b.setAttribute('aria-pressed', b.dataset.key === key);
  render();
}

function build() {
  for (const [key, scenario] of Object.entries(cases)) {
    const b = document.createElement('button');
    b.dataset.key = key;
    b.textContent = scenario.label;
    b.onclick = () => {
      if (game.key !== key) start(key);
    };
    $('cases').append(b);
  }
  for (const i of points.keys()) {
    const b = document.createElement('button');
    b.id = 'node' + i;
    b.className = 'actor';
    b.onclick = () => {
      focus = i;
      render();
    };
    $('scene').append(b);
  }
  for (const b of $('actions').children)
    b.onclick = () => {
      const turn = game.respond(b.dataset.act, focus);
      render(turn);
    };
  $('undo').onclick = () => {
    focus = game.actions.at(-1).site;
    game = game.undo();
    render();
  };
  $('restart').onclick = () => start(game.key);
  start('stranded');
}

function drawNode(i, turn) {
  const b = $('node' + i);
  const a = person(i);
  b.hidden = !i && !cases[game.key].task;
  if (b.hidden) return;
  const [x, y] = locationOf(i);
  b.style.left = x + '%';
  b.style.top = y + '%';
  const s = game.sites[i],
    v = s.void;
  const symbol = a ? a.decider : game.key === 'pipe' ? 'pipe' : 'car';
  const label = a ? a.functions : 'ST';
  const done = !v && s.lastResolved;
  const caption = v ? v.skill : done ? 'Resolved' : i === 1 ? 'Mechanic' : i === 2 ? 'Driver' : 'Friend';
  const delta = turn?.deltas[i];
  b.style.setProperty('--tone', a?.d === 'F' ? 'var(--rose)' : 'var(--blue)');
  b.style.setProperty('--fill', (v ? v.hp / Math.max(48, v.peak) : 0) * 360 + 'deg');
  b.style.setProperty('--halo', (v ? Math.sqrt(v.hp) * 9 : 0) + 'px');
  b.disabled = !v;
  b.setAttribute('aria-pressed', focus === i);
  b.setAttribute('aria-label', [name(i), label, caption, v && v.hp + ' HP'].filter(Boolean).join(', '));
  b.innerHTML = `<span class="orb">
  <svg viewBox="0 0 40 40" class="${a ? 'vessel' : 'object'}" aria-hidden="true">${icons[symbol]}</svg>
  ${v ? '<b>' + v.hp + ' HP</b>' : ''}
  </span>
  <span class="who">${name(i)} <em>${label}</em><small>${caption}</small></span>
  ${delta ? '<span class="delta ' + (delta > 0 ? 'plus' : '') + '">' + signed(delta) + '</span>' : ''}`;
}

function thread(from, to, cls = '') {
  if (from === to) return '';
  const [x, y] = locationOf(from),
    [tx, ty] = locationOf(to);
  const arc = Math.abs(tx - x) > 40 ? 'Q50 9 ' : 'L';
  return `<path class="${cls}" d="M${x} ${y} ${arc}${tx} ${ty}" vector-effect="non-scaling-stroke"/>`;
}
function drawLinks(turn) {
  const links = [thread(1, 2), thread(2, 3)];
  if (cases[game.key].task) links.push(thread(0, 2));
  if (turn) {
    for (const [i, n] of turn.deltas.entries()) {
      if (n)
        links.push(thread(n > 0 && i !== turn.target ? turn.target : turn.agent, i, n > 0 ? 'bad' : 'good'));
    }
  } else if (active(focus)) links.push(thread(1, focus, 'aim'));
  $('threads').innerHTML = links.join('');
}
function outcome(last) {
  if (!last) {
    const instructions = {
      stranded:
        'Select the car or Ada. Fixing the engine leaves her frustration intact. What happens if Max tries logic on both?',
      alone: 'Try explaining why Ada shouldn’t feel lonely. Then undo and try listening.',
      car: 'Max specializes in car repair. Try his all-in strike, then give him the leaking pipe.',
      pipe: 'Both jobs need practical Thinking. How far does Max’s car expertise carry him here?',
    };
    return ['Max · Ti/Si · Single Decider, Double Observer', instructions[game.key]];
  }
  const task = active(0);
  const remaining = task ? ' The ' + name(0).toLowerCase() + ' still needs work.' : '';
  if (last.result === 'backfire')
    return [
      '“There’s no reason to feel that way.”',
      name(last.target) +
        ' feels dismissed.' +
        (last.peer ? ' Tension spreads to ' + name(last.peer) + '.' : '') +
        remaining,
    ];
  if (last.action === 'pulse')
    return [
      'Kai checks in with everyone.',
      'Four small Fe pulses reach each open need.' +
        (last.deltas[0] ? ' Practical work progresses at half strength.' : ''),
    ];
  if (last.result === 'specialty')
    return [
      'An exact match for Max.',
      'One charged strike can fix the entire car.' + (active(2) ? ' Ada still needs support.' : ''),
    ];
  if (last.result === 'off-topic')
    return [
      'The pipe is outside Max’s specialty.',
      'His Ti approach still helps. At 8 HP per turn, a full repair takes six strikes.',
    ];
  if (last.action === 'process' && last.target === 2)
    return [
      'Ada takes time to process her feelings.',
      (active(2) ? 'Some distress remains.' : 'She’s ready to move on.') + remaining,
    ];
  if (last.target)
    return [
      '“I’m here. Tell me what happened.”',
      person(last.agent).name + ' listens to ' + name(last.target) + '.' + remaining,
    ];
  return [
    name(last.agent) + ' works on the repair.',
    last.agent === 2
      ? 'Ada can use Thinking too. She takes smaller steps.'
      : 'Max trades his specialist advantage for a flexible approach.',
  ];
}

function render(turn) {
  if (!active(focus)) focus = game.adaTarget?.site;
  const v = active(focus),
    last = game.actions.at(-1);
  points.forEach((_, i) => drawNode(i, turn));
  drawLinks(turn);
  const [title, body] = outcome(last);
  $('outcome').textContent = title;
  $('explain').textContent = body;
  $('turn').textContent = 'Turn ' + game.actions.length;
  $('focusLabel').textContent = v
    ? 'Max → ' + name(focus) + ' · ' + v.domain + ' · ' + v.skill
    : 'All needs resolved in ' + game.actions.length + (game.actions.length === 1 ? ' turn.' : ' turns.');
  const [lock, adapt, process, pulse] = $('actions').children;
  for (const b of [lock, adapt, process, pulse]) b.disabled = !v;
  lock.querySelector('small').textContent =
    v?.need === 'F' ? 'Explain why it’s fine' : 'Specialty · ' + specialty(person(1)).skill;
  adapt.querySelector('small').textContent =
    v?.need === 'F' ? 'Listen to ' + name(focus) : 'Use general repair skills';
  process.querySelector('small').textContent = active(2)
    ? 'Process her own feelings'
    : active(0)
      ? 'Work on the repair'
      : 'Sit with Kai';
  pulse.querySelector('small').textContent = 'Four wide pulses';
  $('undo').disabled = !last;
  $('turns').innerHTML =
    game.actions
      .slice(-5)
      .reverse()
      .map(
        (t, index) =>
          `<div class="turn"><span>${game.actions.length - index} · ${person(t.agent).name}</span><b class="${t.result === 'backfire' ? 'plus' : ''}">${changes(t)}</b></div>`,
      )
      .join('') || '<p>Choose an action to see whose problem shrinks or grows.</p>';
}
build();
