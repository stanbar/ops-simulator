import { pilots, initial, play, clear, solve, levels, remix } from './ring.mjs';

const $ = (id) => document.getElementById(id);
const tones = ['#5fc4ff', '#ff7996', '#76e3d3'];
const names = ['Max', 'Ada', 'Kai'];
const key = 'spectrum-ring-best-v1';
let best = [];
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(saved)) best = saved;
} catch {}
let index, board, par, budget, history, pilot, note, mark;
const shots = [];
const state = () => history.at(-1);
const left = () => budget - history.length + 1;
const over = () => clear(state()) || !left();
const label = (n) => (n ? (n > 0 ? 'T ' : 'F ') + Math.abs(n) : 'Empty');
const clock = (i) => (i * Math.PI) / 4;
const position = (i, r = 198) => [250 + r * Math.sin(clock(i)), 250 - r * Math.cos(clock(i))];
const make = (id, click) => {
  const b = document.createElement('button');
  b.onclick = click;
  $(id).append(b);
  return b;
};
const arcs = $('arcs');
arcs.innerHTML =
  '<circle cx="250" cy="250" r="152"/><circle cx="250" cy="250" r="237"/>' +
  Array.from(
    { length: 96 },
    (_, i) => '<path d="M' + position(i / 12, 137) + ' L' + position(i / 12, i % 4 ? 140 : 145) + '"/>',
  ).join('') +
  Array.from(
    { length: 8 },
    (_, i) =>
      '<g transform="rotate(' +
      45 * i +
      ' 250 250)"><path d="M294 57 A198 198 0 0 1 355 82"/><path class="tip" d="M329 61l7 10-12 1"/></g>',
  ).join('') +
  '<g id="aim"></g><g id="effects"></g>';
const nodes = Array.from({ length: 8 }, (_, i) => {
  const b = make('stations', () => fire(i));
  const [x, y] = position(i);
  b.style.left = x / 5 + '%';
  b.style.top = y / 5 + '%';
  b.onpointerenter = (e) => {
    if (e.pointerType === 'mouse') preview(i);
  };
  b.onpointerleave = () => preview(mark);
  b.onfocus = () => {
    if (b.matches(':focus-visible')) preview(i);
  };
  b.onblur = () => preview(mark);
  return b;
});
const tools = pilots.map((p, i) => {
  const b = make('pilots', () => select(p));
  b.style.setProperty('--ink', tones[i]);
  return b;
});
const choices = levels.map(([title], i) => {
  const b = make('missions', () => start(i));
  b.title = title;
  b.textContent = i + 1;
  return b;
});
function start(i) {
  index = i;
  board = initial(i === levels.length ? remix() : levels[i][1]);
  par = solve(board, 6).length;
  budget = par + (i < 3 ? 1 : 0);
  restart();
}
function restart() {
  history = [board];
  shots.length = 0;
  const first = board.cells.find((n) => Math.abs(n) > 1);
  pilot = !first ? 'De' : first > 0 ? 'Ti' : 'Fi';
  note = levels[index]?.[2] || 'A fresh arrangement. Clear the ring in ' + budget + ' moves.';
  mark = null;
  render();
}
function preview(i) {
  const after = i != null && !over() ? play(state(), pilot, i) : null;
  $('aim').innerHTML = '';
  nodes.forEach((b, j) => {
    b.classList.toggle('marked', j === mark && !over());
    const old = state().cells[j],
      value = after?.cells[j];
    const change = b.querySelector('small');
    change.textContent = '';
    if (!after || value === old) return;
    change.textContent = value ? label(value) : '✓';
    change.className = Math.abs(value) > Math.abs(old) ? 'grows' : 'shrinks';
    const from = pilot === 'De' ? i : j === i ? null : i;
    const line =
      from === null || from === j
        ? 'M' + position(j, 115) + ' L' + position(j)
        : 'M' + position(from) + ' L' + position(j);
    $('aim').innerHTML +=
      '<path d="' + line + '" stroke="' + (change.className === 'grows' ? '#ff996a' : '#76e3d3') + '"/>';
  });
}
function select(p) {
  if (over()) return;
  pilot = p;
  mark = null;
  render();
}
function fire(i) {
  if (over()) return;
  const prev = state(),
    after = play(prev, pilot, i);
  if (!after) {
    $('comment').textContent =
      pilot === 'De' ? 'No void in reach. Aim within one step of a void.' : 'Aim at a filled position.';
    return;
  }
  const changes = after.cells.map((n, j) => Math.abs(n) - Math.abs(prev.cells[j]));
  const j = (i + 1) % 8;
  note =
    pilot === 'De'
      ? 'Pulse hit ' + changes.filter(Boolean).length + ' of 3 positions.'
      : (changes[i] > 0 ? 'Wrong match. The void grew.' : pilot + ' removed ' + -changes[i] + '.') +
        (changes[j] < 0
          ? ' Spillover cancelled one more.'
          : prev.cells[j]
            ? ' The next void grew by one.'
            : ' A new ' + label(after.cells[j]) + ' opened clockwise.');
  shots.push(pilot);
  history.push(after);
  mark = null;
  if (pilot !== 'De') pilot = 'De';
  if (clear(after)) {
    note =
      history.length - 1 === par
        ? 'Perfect clear. You found a shortest route.'
        : 'Ring cleared. Can you save a move?';
    if (index < levels.length) {
      best[index] = Math.min(best[index] || Infinity, history.length - 1);
      try {
        localStorage.setItem(key, JSON.stringify(best));
      } catch {}
    }
  } else if (!left()) note = 'Out of moves. Undo a shot or restart to try another opening.';
  render();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    burst(i, changes, prev, clear(after));
    changes.forEach((d, k) => {
      if (d)
        nodes[k].animate(
          [{ scale: '1', filter: 'brightness(3)' }, { scale: d > 0 ? '1.22' : '.8' }, { scale: '1' }],
          { duration: 380, delay: k === i ? 0 : 100 },
        );
    });
    if (clear(after))
      $('dial').animate([{ scale: '.65' }, { scale: '1.1' }, { scale: '1' }], { duration: 500 });
  }
}
function burst(i, changes, prev, won) {
  const layer = $('effects');
  const wide = shots.at(-1) === 'De';
  const base = tones[pilots.indexOf(shots.at(-1))];
  changes.forEach((d, j) => {
    if (!d) return;
    const [x, y] = position(j);
    const from = position(i, i === j ? 115 : 198);
    const color = d > 0 ? '#ff9b72' : base;
    const delay = i === j ? 0 : 100;
    const line = document.createElementNS(arcs.namespaceURI, 'path');
    line.setAttribute('d', 'M' + from + ' L' + x + ',' + y);
    line.setAttribute('stroke', color);
    line.setAttribute('stroke-width', wide ? 4 : 8);
    layer.append(line);
    line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay, fill: 'both' }).onfinish = () =>
      line.remove();
    for (let k = 0; k < 12; k++) {
      const dot = document.createElementNS(arcs.namespaceURI, 'circle');
      dot.setAttribute('r', (k % 3) + 1);
      dot.setAttribute('fill', d > 0 ? color : prev.cells[j] > 0 ? tones[0] : tones[1]);
      layer.append(dot);
      const angle = (Math.PI * k) / 6;
      const frame = (r) => ({
        transform: 'translate(' + (x + Math.cos(angle) * r) + 'px,' + (y + Math.sin(angle) * r) + 'px)',
      });
      dot.animate([frame(30), { ...frame(won ? 125 : 65), opacity: 0 }], {
        duration: won ? 850 : 480,
        delay,
        fill: 'both',
        easing: 'ease-out',
      }).onfinish = () => dot.remove();
    }
  });
}
function undo() {
  if (history.length < 2) return;
  history.pop();
  mark = null;
  pilot = shots.pop();
  note = 'Move undone. Try a different target or pilot.';
  render();
}
function render() {
  const won = clear(state());
  $('round').textContent =
    index === levels.length ? 'FREE PLAY' : 'MISSION ' + String(index + 1).padStart(2, '0') + ' / 08';
  $('mission').textContent = levels[index]?.[0] || 'Remix';
  $('remaining').textContent = won ? '✓' : left();
  $('goal').textContent = won ? 'CLEARED' : left() ? 'MOVES LEFT' : 'OUT OF MOVES';
  $('par').textContent = 'Par ' + par + ' · ' + (history.length - 1) + ' used';
  $('dial').classList.toggle('won', won);
  $('comment').textContent = note;
  $('undoShot').disabled = history.length === 1;
  $('hint').disabled = over();
  $('continueGame').hidden = !over();
  $('playView').classList.toggle('finished', over());
  $('continueGame').textContent = won
    ? index >= levels.length - 1
      ? 'Play a remix →'
      : 'Next mission →'
    : 'Try again';
  $('record').textContent = best.filter(Boolean).length + ' / ' + levels.length + ' cleared';
  choices.forEach((b, i) => {
    b.classList.toggle('solved', !!best[i]);
    b.setAttribute('aria-pressed', i === index);
    b.setAttribute('aria-label', levels[i][0] + (best[i] ? ' · best ' + best[i] : ''));
  });
  nodes.forEach((b, i) => {
    const n = state().cells[i];
    b.disabled = over();
    b.style.setProperty('--strength', Math.min(4, Math.abs(n)));
    b.style.setProperty('--ink', n > 0 ? tones[0] : tones[1]);
    b.className = n ? 'occupied' : 'vacant';
    b.innerHTML =
      '<span>' + (n ? (n > 0 ? 'T' : 'F') + ' <b>' + Math.abs(n) + '</b>' : '') + '</span><small></small>';
    b.setAttribute('aria-label', 'Position ' + (i + 1) + ', ' + label(n));
  });
  tools.forEach((b, i) => {
    const power = state().charge[i];
    b.disabled = over() || power === 0;
    b.setAttribute('aria-pressed', pilot === pilots[i]);
    b.innerHTML =
      '<strong>' +
      pilots[i] +
      '</strong><span>' +
      names[i] +
      '<small>' +
      (i === 2 ? 'Pulse · 3 slots' : power ? 'Strike · ' + power + ' power' : 'Charging') +
      '</small></span><i>' +
      (i === 2 ? '∞' : '◆'.repeat(power) + '◇'.repeat(4 - power)) +
      '</i>';
  });
  $('rule').textContent =
    pilot === 'De'
      ? 'Remove 1 from a position and both neighbors. Both strikers regain 2 charge.'
      : 'Aim at ' +
        (pilot === 'Ti' ? 'blue T' : 'pink F') +
        '. The next slot clockwise loses 1 of the same color or gains 1 of the opposite color.';
  preview(mark);
}
$('hint').onclick = () => {
  const route = solve(state(), left());
  if (route) {
    pilot = route[0].pilot;
    mark = route[0].i;
    note =
      'Try ' +
      pilot +
      ' at the marked position. ' +
      route.length +
      (route.length === 1 ? ' move clears this board.' : ' moves can clear this board.');
  } else {
    mark = null;
    note = 'No solution within the remaining moves. Undo and try another route.';
  }
  render();
};
$('undoShot').onclick = undo;
$('retry').onclick = restart;
$('continueGame').onclick = () => (clear(state()) ? start(Math.min(index + 1, levels.length)) : restart());
$('remix').onclick = () => start(levels.length);
document.addEventListener('keydown', (e) => {
  if (
    $('playView').hidden ||
    document.querySelector('dialog').open ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.repeat
  )
    return;
  if (e.key === 'z') undo();
  if (pilots[e.key - 1] && !tools[e.key - 1].disabled) select(pilots[e.key - 1]);
});
start(0);
