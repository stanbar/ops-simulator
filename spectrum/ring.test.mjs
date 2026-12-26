import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, levels, play, solve, clear, remix } from './ring.mjs';

test('a strike spends charge and the next neighbor can cancel, grow or inherit a void', () => {
  const s = initial([4, 1, -1, 0, 0, 0, 0, 0]);
  const before = structuredClone(s);
  const a = play(s, 'Ti', 0);
  assert.deepEqual(a.cells, [0, 0, -1, 0, 0, 0, 0, 0]);
  assert.deepEqual(a.charge, [0, 4]);
  assert.equal(play(a, 'Ti', 2), null);
  assert.deepEqual(play(s, 'Ti', 1).cells, [4, 0, -2, 0, 0, 0, 0, 0]);
  assert.deepEqual(play(s, 'Fi', 2).cells, [4, 1, 0, 1, 0, 0, 0, 0]);
  assert.deepEqual(play(s, 'Ti', 2).cells, [4, 1, -2, -1, 0, 0, 0, 0]);
  assert.deepEqual(s, before);
});

test('pulse bridges gaps and wraps around. Two other actions fully recharge Di', () => {
  const s = initial([0, 2, 0, 0, 4, 0, 0, -2]);
  const a = play(s, 'Ti', 4);
  const b = play(a, 'De', 0);
  assert.deepEqual(b.cells, [0, 1, 0, 0, 0, -1, 0, -1]);
  assert.deepEqual(b.charge, [2, 4]);
  assert.deepEqual(play(b, 'De', 0).charge, [4, 4]);
  assert.equal(play(b, 'De', 3), null);
  assert.equal(play(b, 'Ti', 0), null);
  assert.equal(play(s, 'Fi', 7).cells[0], 1);
});

function verify(cells) {
  let state = initial(cells);
  const path = solve(state, 6);
  assert.ok(path);
  for (const { pilot, i } of path) state = play(state, pilot, i);
  assert.ok(clear(state));
  return path.length;
}
test('campaign pars match legal solutions and no single pilot can sweep the campaign', () => {
  assert.deepEqual(
    levels.map(([, cells]) => verify(cells)),
    [2, 2, 5, 4, 6, 5, 6, 6],
  );
  const first = initial(levels[0][1]);
  assert.equal(solve(first, 1), null);
  for (const [pilot, i] of [
    ['Ti', 0],
    ['Fi', 4],
    ['De', 5],
  ])
    assert.ok(solve(play(first, pilot, i), 1));
  for (let i = 0; i < 8; i++) {
    const next = play(first, 'De', i);
    if (next) assert.equal(next.cells[0] >= 3, true);
  }
});
test('remixed boards always have a winning route and undo can reuse the original board', () => {
  let seed = 5;
  for (let i = 0; i < 12; i++) {
    const cells = remix(() => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const copy = cells.slice();
    verify(cells);
    assert.deepEqual(cells, copy);
  }
});
