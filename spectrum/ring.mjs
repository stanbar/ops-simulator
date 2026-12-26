// Positive balances need Thinking. Negative balances need Feeling.
// Index zero is north, and work always passes clockwise.
export const pilots = ['Ti', 'Fi', 'De'];
export const levels = [
  [
    'First contact',
    [4, 1, 0, 0, -1, -1, 0, 0],
    'Clear all eight positions. Try a Ti strike on the blue T 4 void.',
  ],
  ['The gap', [0, -1, 0, 0, 0, 1, 0, 1], 'A De pulse can start in an empty space between two voids.'],
  [
    'Aftershock',
    [4, -2, 0, 0, -4, 0, 0, 1],
    'Check the next void clockwise. An opposite neighbor grows when you strike.',
  ],
  ['Second wind', [4, 1, 0, 3, 1, 0, -3, -1], 'Give a striker two other moves to fully recharge.'],
  ['Crossfire', [2, -3, 1, 0, 4, -1, 1, -1], 'Which problems can one pulse reach together?'],
  [
    'Undertow',
    [-4, 2, 1, -1, 3, 0, -2, -1],
    'Try a different opening if the last two voids end up far apart.',
  ],
  ['Eclipse', [4, -2, 2, -3, -1, 3, 1, 0], 'Can you make the final strike cancel its own spillover?'],
  ['Last light', [3, 2, -4, -1, 3, -2, 1, -1], 'Use what you learned. Every move counts.'],
];
export const initial = (cells) => ({ cells: cells.slice(), charge: [4, 4] });
export const clear = (state) => state.cells.every((n) => n === 0);

export function play(state, pilot, i) {
  const { cells, charge } = state;
  if (!pilots.includes(pilot) || !Number.isInteger(i) || i < 0 || i >= 8) return null;
  const next = cells.slice();
  const power = charge.map((n) => Math.min(4, n + 2));
  if (pilot === 'De') {
    for (const j of [(i + 7) % 8, i, (i + 1) % 8]) next[j] -= Math.sign(cells[j]);
    if (next.every((n, j) => n === cells[j])) return null;
  } else {
    const k = pilot === 'Ti' ? 0 : 1,
      sign = k === 0 ? 1 : -1;
    if (!charge[k] || !cells[i]) return null;
    const match = Math.sign(cells[i]) === sign;
    next[i] -= sign * (match ? Math.min(charge[k], Math.abs(cells[i])) : 1);
    next[(i + 1) % 8] -= sign;
    power[k] = 0;
  }
  return { cells: next, charge: power };
}

// Exact iterative deepening. Even a fully charged strike can remove at
// most five units including cancellation at its neighbor.
export function solve(start, limit) {
  const failed = new Map();
  const cost = (s) => s.cells.reduce((sum, n) => sum + Math.abs(n), 0);
  function visit(state, left) {
    if (clear(state)) return [];
    const key = state.cells.join(',') + ':' + state.charge;
    if ((failed.get(key) ?? -1) >= left) return null;

    if (cost(state) > left * 5) return null;
    const options = [];
    for (const pilot of pilots)
      for (let i = 0; i < 8; i++) {
        const after = play(state, pilot, i);
        if (after) options.push({ pilot, i, after, cost: cost(after) });
      }
    options.sort((a, b) => a.cost - b.cost);
    for (const { pilot, i, after } of options) {
      const path = visit(after, left - 1);
      if (path) return [{ pilot, i }, ...path];
    }
    failed.set(key, left);
    return null;
  }
  for (let n = 0; n <= limit; n++) {
    const path = visit(start, n);
    if (path) return path;
  }
  return null;
}

// Remixes have a verified solution. Limit the total mass so even a
// failed candidate stays cheap to search on a phone.
export function remix(random = Math.random) {
  const cells = [4, 3, 2, 2, 1, 1, 0, 0].map((n) => (random() < 0.5 ? -n : n));
  for (let i = 7; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const route = solve(initial(cells), 6);
  if (route) return cells;
  // Rotating a solved board preserves clockwise adjacency and charge costs.
  const base = levels[5][1],
    offset = Math.floor(random() * 8);
  return base.slice(offset).concat(base.slice(0, offset));
}
