import './play.mjs';
import './close-up.mjs';
import { specialty, response } from './needs.mjs';
import { Arena, even, names, opposite, HZ, BEAT, WAVE, STACK, CAPACITY } from './combat.mjs';
import { Field, colors } from './field.mjs';

const $ = (id) => document.getElementById(id);
const canvas = document.querySelector('canvas');
const field = new Field(canvas);
field.labels = !matchMedia('(max-width: 760px)').matches;
$('labels').setAttribute('aria-pressed', field.labels);
const dialog = document.querySelector('dialog');
const pauseIcon = $('pause').innerHTML;
const playIcon = '<svg viewBox="0 0 24 24"><path d="M6 4v16l13-8Z" fill="currentColor"/></svg>';
let arena = new Arena();
let selected = null,
  speed = 1,
  paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let elapsed = 0,
  last = performance.now(),
  dirty = true;
const count = arena.agents.length;
const pairs = [
  ['T', 'F', 'Thinking', 'Feeling'],
  ['S', 'N', 'Sensing', 'Intuition'],
  ['Di', 'De', 'Di · Critical', 'De · Pulse'],
  ['Oi', 'Oe', 'Oi · Reuse', 'Oe · Explore'],
  ['OO', 'O', 'Double Observer', 'Single Observer'],
  ['allIn', 'flex', 'All in', 'Flexible'],
];

function clock(tick) {
  const secs = Math.floor(tick / HZ);
  return [Math.floor(secs / 60), secs % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
function colored(letter, value) {
  return '<span style="color:' + colors[letter] + '">' + value + '</span>';
}

const presets = { mixed: even, Ti: { ...even, T: count, Di: count, OO: count, allIn: count } };
for (const [coin, side] of pairs.slice(0, 4)) {
  presets[coin] = { ...presets.mixed, [coin]: count };
  presets[side] = { ...presets.mixed, [coin]: 0 };
}

$('population').textContent = count + ' agents';
for (const [coin, side, left, right] of pairs) {
  const label = document.createElement('label');
  label.style.setProperty('--left', coin === 'allIn' ? 'var(--amber)' : colors[coin] || '#9cadc8');
  label.style.setProperty('--right', colors[side] || '#52607a');
  const dot = (color) => (color ? '<i style="--color:' + color + '"></i>' : '');
  label.innerHTML =
    '<span class="ends"><span>' +
    dot(colors[coin]) +
    left +
    ' <b></b></span><span><b></b> ' +
    right +
    dot(colors[side]) +
    '</span></span>' +
    '<input type="range" min="0" max="' +
    count +
    '" id="' +
    coin +
    '" aria-label="' +
    left +
    ' or ' +
    right +
    ' agents">';
  $('coins').append(label);
  $(coin).oninput = () => setMix({ ...arena.mix, [coin]: count - Number($(coin).value) });
}
function syncMix() {
  const mix = arena.mix;
  for (const [coin, side, left, right] of pairs) {
    const input = $(coin),
      label = input.parentElement;
    input.value = count - mix[coin];
    const [a, b] = label.querySelectorAll('b');
    a.textContent = mix[coin];
    b.textContent = count - mix[coin];
    input.setAttribute('aria-valuetext', a.textContent + ' ' + left + ', ' + b.textContent + ' ' + right);
  }
  $('preset').value =
    Object.keys(presets).find((p) => pairs.every(([k]) => presets[p][k] === mix[k])) || 'custom';
  dirty = true;
}
function setMix(mix) {
  arena.setMix(mix);
  syncMix();
}
for (const button of $('switches').children) {
  button.onclick = () => {
    if (!selected?.functions) return;
    arena.flip(selected.id, button.dataset.coin);
    syncMix();
  };
}
$('preset').onchange = (e) => setMix(presets[e.target.value]);

function reading(name, value) {
  return '<div class="reading"><strong>' + name + '</strong><b>' + value + '</b></div>';
}
function bar(color, ratio) {
  return '<div class="bar"><i style="background:' + color + ';width:' + ratio * 100 + '%"></i></div>';
}
function focusItem() {
  if (selected) return selected;
  const oldest = arena.sites.filter((s) => s.void).sort((a, b) => a.void.born - b.void.born)[0];
  return (
    oldest ||
    arena.sites.filter((s) => s.balance).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))[0]
  );
}
function origin(v) {
  return v.cause.agent
    ? 'from #' + v.cause.agent + ' at void #' + v.cause.void
    : 'over task #' + v.cause.void;
}

function inspect() {
  $('follow').textContent = selected ? 'Clear ×' : 'Auto · tap to inspect';
  $('follow').disabled = !selected;
  $('switches').hidden = !selected?.functions;
  if (selected?.functions) {
    const a = selected;
    const [observer, decider, balanceButton, commitment] = $('switches').children;
    observer.textContent = a.observer === 'Oi' ? 'Try Oe' : 'Try Oi';
    decider.textContent = a.decider === 'Di' ? 'Try De' : 'Try Di';
    balanceButton.textContent = a.doubleObserver ? 'Try single' : 'Try double';
    commitment.textContent = a.allIn ? 'Try flexible' : 'Go all in';
    const personal = arena.personalSite(a).void;
    const mode = a.allIn ? 'All in · ' + a.functions.slice(0, 2) + ' only' : 'Flexible';
    const skill = a.decider === 'Di' && a.allIn ? ' · ' + specialty(a).skill : '';
    const style =
      a.decider === 'Di'
        ? 'Narrow · ' + a.stacks + '/' + STACK + ' stacks' + (a.key ? ' (' + a.key + ')' : '')
        : 'Wide · universal pulse';
    const goal = a.target
      ? colored(a.target.need, (a.target.skill || names[a.target.need]) + ' #' + a.target.id)
      : 'No target';
    const forecast = a.target && a.decider === 'Di' ? response(a, a.target) : null;
    const reason = a.decider === 'Di' ? 'Own judgment' : a.voters.length + ' peer votes';
    const route =
      a.node === null
        ? 'Joining a path'
        : (a.route.explore ? 'Search' : 'Reuse') +
          ' · ' +
          (a.node + 1) +
          ' → ' +
          (a.route.to + 1) +
          ' · ' +
          (a.route.trips
            ? a.route.trips + ' trips · ' + a.route.payoff.toFixed(1) + ' dmg/trip'
            : 'New path');
    const history = Object.keys(a.roads).length + ' paths in ' + a.legs + ' trips';
    const balance = a.doubleObserver ? 'Double Observer' : 'Single Observer';
    return (
      reading(
        'Agent #' + a.id + ' · ' + a.animal,
        colored(a.d, a.functions.slice(0, 2)) + ' / ' + colored(a.o, a.functions.slice(3)),
      ) +
      '<p>' +
      mode +
      skill +
      '<br>' +
      style +
      '<br>' +
      (a.stunned ? 'Stunned' : reason + ' → ' + goal) +
      '<br>' +
      (forecast
        ? 'On contact · ' +
          (forecast.change > 0 ? 'backfires +' : 'removes ') +
          Math.abs(forecast.change) +
          ' HP<br>'
        : '') +
      a.hits +
      ' hits · ' +
      a.damage +
      ' removed<br>' +
      a.harm +
      ' added · ' +
      a.spread +
      ' spread' +
      (personal
        ? '<br>' + colored('F', personal.skill + ' · ' + personal.hp + ' HP') + ' ' + origin(personal)
        : '') +
      '</p>' +
      '<div class="route">' +
      balance +
      ' · ' +
      a.observer +
      '<p>' +
      route +
      '<br>' +
      history +
      ' · ' +
      a.explorations +
      ' searches</p></div>'
    );
  }
  const site = focusItem();
  if (!site) return '<p>Select a ship, a swirl of particles or a void to follow it here.</p>';
  const v = site.void;
  if (v) {
    const untilWave = Math.ceil((WAVE - ((arena.tick - v.born) % WAVE)) / HZ);
    const backfires = Object.entries(v.addedBy).sort((a, b) => b[1] - a[1]);
    const top = Object.entries(v.contributors)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    const leaders = top.map(([id, n]) => '#' + id + ' (−' + n + ')').join(' · ');
    return (
      reading(colored(v.need, names[v.need] + ' void #' + v.id), v.hp + ' HP') +
      bar(colors[v.need], v.hp / v.peak) +
      '<p>' +
      (v.skill ? v.domain + ' · ' + v.skill + '<br>' : '') +
      (v.owner
        ? 'Agent #' + v.owner + ' · ' + origin(v) + '.'
        : colored(v.source, names[v.source]) + ' left ' + v.initial + ' unmatched units.') +
      (v.requester ? '<br>Agent #' + v.requester + ' needs the repair.' : '') +
      (backfires.length
        ? '<br>Backfires · ' +
          backfires
            .slice(0, 3)
            .map(([id, n]) => '#' + id + ' (+' + n + ')')
            .join(' · ')
        : '') +
      '<br>' +
      (v.hp + v.damage - v.initial) +
      ' added · ' +
      v.damage +
      ' removed · Wave in ' +
      untilWave +
      's' +
      (selected && leaders ? '<br>Most damage by agent<br>' + leaders : '') +
      '</p>'
    );
  }
  if (site.balance) {
    const excess = site.axis[site.balance > 0 ? 0 : 1];
    return (
      reading(colored(excess, names[excess] + ' buildup'), Math.abs(site.balance) + ' / ' + CAPACITY) +
      bar(colors[excess], Math.abs(site.balance) / CAPACITY) +
      '<p>More ' +
      names[excess] +
      ' than ' +
      names[opposite[excess]] +
      ' here. At ' +
      CAPACITY +
      ', a ' +
      colored(opposite[excess], names[opposite[excess]] + ' void') +
      ' opens.</p>'
    );
  }
  const previous = site.lastResolved;
  return previous
    ? reading(names[previous.need] + ' #' + previous.id, 'Resolved') +
        '<p>' +
        previous.damage +
        ' damage from ' +
        Object.keys(previous.contributors).length +
        ' agents. This site is now balanced.</p>'
    : '<p>This site is balanced.</p>';
}

function logLine(e) {
  const name = colored(e.need, names[e.need]);
  let label, value;
  switch (e.kind) {
    case 'open':
      label = e.owner
        ? '#' + e.owner + ' · ' + e.skill
        : colored(e.source, names[e.source]) + ' → ' + name + ' void';
      value = e.hp + ' HP';
      break;
    case 'spread':
      label = '#' + e.owner + ' · more ' + e.skill.toLowerCase();
      value = '+' + e.hp;
      break;
    case 'backfire':
      label = e.functions.slice(0, 2) + ' #' + e.agent + ' → ' + colored(e.need, e.skill) + ' #' + e.id;
      value = colored('F', '+' + e.change);
      break;
    case 'hit':
      label = e.functions.slice(0, 2) + ' #' + e.agent + ' → ' + name + ' #' + e.id;
      value = (e.result === 'specialty' ? 'Match ' : e.critical ? 'Crit ' : '') + '−' + e.damage;
      break;
    case 'resolve':
      label = name + ' #' + e.id + ' resolved';
      value = '✓';
      break;
    case 'wave':
      label = name + ' #' + e.id + ' tidal wave';
      value = '~';
      break;
  }
  return (
    '<div class="event"><time>' +
    clock(e.tick) +
    '</time><span>' +
    label +
    '</span><b>' +
    value +
    '</b></div>'
  );
}

function refresh() {
  $('time').textContent = clock(arena.tick);
  $('active').textContent = arena.voids.length;
  $('resolved').textContent = arena.resolved;
  $('waves').textContent = arena.waves;
  $('detail').innerHTML = inspect();
  const log = arena.events.filter((e) => {
    if (selected?.functions)
      return e.agent === selected.id || e.owner === selected.id || e.peer === selected.id;
    if (selected) return e.site === selected.id;
    return e.kind !== 'hit' || e.critical;
  });
  $('events').innerHTML =
    log.slice(-8).reverse().map(logLine).join('') || '<p class="empty">No combat yet</p>';
}
function advance(ticks) {
  for (let i = 0; i < ticks; i++) {
    arena.step();
    field.track(arena.agents);
  }
  dirty = true;
}
function reset(seed) {
  arena = seed === arena.seed ? arena.replay() : new Arena(seed, arena.mix);
  selected = null;
  field.paths.clear();
  elapsed = 0;
  dirty = true;
}
function setPaused(state) {
  paused = state;
  $('pause').innerHTML = paused ? playIcon : pauseIcon;
  $('pause').setAttribute('aria-label', paused ? 'Resume' : 'Pause');
  $('pause').title = (paused ? 'Resume' : 'Pause') + ' (Space)';
  document.body.classList.toggle('paused', paused);
  dirty = true;
}
$('pause').onclick = () => setPaused(!paused);
$('step').onclick = () => {
  setPaused(true);
  advance(BEAT);
};
$('reset').onclick = () => reset(arena.seed);
$('shuffle').onclick = () => reset(arena.seed + 1);
$('guide').onclick = () => dialog.showModal();
$('labels').onclick = () => {
  field.labels = !field.labels;
  $('labels').setAttribute('aria-pressed', field.labels);
  dirty = true;
};
$('follow').onclick = () => {
  selected = null;
  dirty = true;
};
canvas.onclick = (e) => {
  selected = field.pick(arena, e);
  dirty = true;
};
for (const button of $('speeds').children) {
  button.onclick = () => {
    speed = Number(button.dataset.speed);
    for (const child of $('speeds').children) child.setAttribute('aria-pressed', child === button);
  };
}
$('export').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(arena, null, 2)], { type: 'application/json' }));
  link.download = 'spectrum-' + arena.seed + '-' + arena.tick + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
document.addEventListener('keydown', (e) => {
  if ($('arenaView').hidden || dialog.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.key === 'Escape') {
    selected = null;
    dirty = true;
  }
  if (e.target.matches('select, input') && e.key === ' ') return;
  if (e.key === ' ' && e.target.matches('button, a')) return;
  if (e.key === ' ') {
    e.preventDefault();
    setPaused(!paused);
  }
  if (e.key.toLowerCase() === 'r') reset(arena.seed);
});

let lastUpdate = -Infinity;
function frame(now) {
  if (!$('arenaView').hidden && !paused && !dialog.open && !document.hidden) {
    elapsed += (Math.min(100, now - last) * speed * HZ) / 1000;
    const steps = Math.floor(elapsed);
    elapsed -= steps;
    if (steps > 0) advance(steps);
  }
  last = now;
  if (dirty && !$('arenaView').hidden) {
    field.draw(arena, selected, focusItem());
    if (paused || now - lastUpdate >= 140) {
      refresh();
      lastUpdate = now;
    }
    dirty = false;
  }
  requestAnimationFrame(frame);
}

function showView() {
  const current = location.hash === '#close-up' ? 'close' : location.hash === '#arena' ? 'arena' : 'play';
  for (const id of ['play', 'arena', 'close']) {
    $(id + 'View').hidden = current !== id;
    if (id === current) $(id + 'Link').setAttribute('aria-current', 'page');
    else $(id + 'Link').removeAttribute('aria-current');
  }
  if (current === 'arena') field.resize();
  dirty = true;
}
window.addEventListener('hashchange', showView);
showView();

new ResizeObserver(() => {
  dirty = true;
}).observe(canvas);
syncMix();
setPaused(paused);
// Start with a live example. Replay shows all the work that led here.
advance(10 * HZ);
requestAnimationFrame(frame);
