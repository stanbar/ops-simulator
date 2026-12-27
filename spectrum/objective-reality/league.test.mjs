import test from 'node:test';
import assert from 'node:assert/strict';
import {
  squad,
  beats,
  level,
  draft,
  newSeason,
  fixture,
  career,
  train,
  participants,
  active,
  ready,
  assign,
  scout,
  push,
  duel,
  resolve,
  table,
  advance,
  nextMatch,
  rematch,
  winsNeeded,
} from './league.mjs';
import { fixtures } from './stories.mjs';

function pick(season, ids) {
  return { ...season, match: ids.reduce((m, id, i) => assign(m, i, id), season.match) };
}

test('counter cycle has no dominant observer and no Se in the player pool', () => {
  for (const [a, b] of [
    ['Ne', 'Ni'],
    ['Si', 'Ne'],
    ['Ni', 'Si'],
  ]) {
    assert.equal(duel(a, b), 4);
    assert.equal(duel(b, a), -1);
    assert.equal(duel(a, a), 1);
  }
  for (const p of squad) assert.ok(beats[p.o]);
});

test('one scout, unique positions, locked starters and one replaceable halftime decision', () => {
  const season = newSeason();
  assert.equal(advance(season), season);
  assert.throws(() => resolve(season), /Incomplete/);
  const m = scout(draft(), 2);
  assert.equal(scout(m, 0), m);
  assert.equal(m.scout, 2);
  assert.deepEqual([...participants(m)], []);
  assert.equal(assign(m, 1, 42), m);
  const filled = pick({ ...season, match: m }, [0, 7, 5]);
  assert.ok(ready(filled.match));
  assert.deepEqual(assign(filled.match, 2, 0).lineup, [5, 7, 0]);
  assert.deepEqual(assign(filled.match, 2, 5).lineup, [0, 7, null]);
  assert.equal(push(m, 0), m);
  const half = advance(filled);
  assert.equal(scout(half.match, 0), half.match);
  assert.equal(assign(half.match, 1, 5), half.match);
  const sub = assign(push(half.match, 1), 2, 3);
  assert.deepEqual(active(sub), [0, 7, 3]);
  assert.deepEqual(active(push(sub, 2)), [0, 7, 5]);
  assert.deepEqual(active(assign(sub, 0, 6)), [6, 7, 5]);
  const result = advance({ ...half, match: sub });
  assert.equal(advance(result), result);
  assert.equal(ready(result.match), false);
  assert.deepEqual(result.history[0].lineup, [0, 7, 5]);
  assert.deepEqual([...participants(result.history[0])], [0, 7, 5, 3]);
  assert.equal(career(result, 3).xp, 1);
  assert.equal(career(result, 5).xp, 1);
});

test('a De pulse reaches all three and Di can deepen the wrong void', () => {
  const s = pick(newSeason(), [0, 7, 5]);
  const r = resolve(s);
  assert.deepEqual(
    r.rows.map((row) => row.total),
    [10, 10, 7],
  );
  assert.deepEqual(
    r.rows.map((row) => row.pulse),
    [1, 1, 1],
  );
  assert.equal(r.won, true);
  const wrong = resolve(pick(newSeason(), [1, 6, 2])).rows;
  assert.deepEqual(
    wrong.map((row) => row.strike),
    [-2, -2, 0],
  );
  assert.deepEqual(
    wrong.map((row) => row.pulse),
    [1, 1, 1],
  );
  assert.equal(wrong[1].need, 'F');
  assert.equal(wrong[1].player.d, 'Ti');
});

test('a substitute changes only the action and team pulse, leaving the observer duel intact', () => {
  const s = advance(pick(newSeason(), [0, 6, 5]));
  const sub = { ...s, match: assign(s.match, 1, 1) };
  const before = resolve(s),
    after = resolve(sub);
  assert.equal(before.rows[1].read, 4);
  assert.equal(after.rows[1].starter.o, 'Si');
  assert.equal(after.rows[1].player.o, 'Ne');
  assert.equal(after.rows[1].read, 4);
  assert.equal(after.rows[1].strike, 5);
  assert.equal(before.won, false);
  assert.equal(after.won, true);
});

test('All in follows the T/F of the action, can hurt a neighbor and wraps to the first position', () => {
  const s = advance(pick(newSeason(), [0, 7, 5]));
  const all = (i) => resolve({ ...s, match: push(s.match, i) });
  assert.deepEqual(
    all(0).rows.map((r) => r.total),
    [12, 9, 7],
  );
  assert.deepEqual(
    all(2).rows.map((r) => r.total),
    [11, 10, 9],
  );
  const wrong = advance(pick(newSeason(), [1, 7, 5]));
  const { rows } = resolve({ ...wrong, match: push(wrong.match, 0) });
  assert.equal(rows[0].boost, -2);
  assert.equal(rows[1].spill, 1);
});

test('each participant levels once at 2 and 4 XP and later training cannot rewrite the league record', () => {
  let s = newSeason();
  const play = () => advance(advance(pick(s, [0, 7, 3])));
  assert.equal(train(s, 0, 'read'), s);
  s = nextMatch(play());
  s = play();
  const first = table(s);
  assert.equal(career(s, 0).points, 1);
  assert.equal(train(s, 0, 'read'), s);
  s = nextMatch(s);
  s = train(s, 0, 'read');
  assert.equal(train(s, 0, 'craft'), s);
  assert.deepEqual(career(s, 0), {
    xp: 2,
    level: 2,
    promoted: true,
    progress: 0,
    read: 1,
    craft: 0,
    points: 0,
  });
  assert.deepEqual(table(s), first);
  s = nextMatch(play());
  s = nextMatch(play());
  assert.equal(career(s, 0).points, 1);
  s = train(s, 0, 'craft');
  assert.deepEqual(career(s, 0), {
    xp: 4,
    level: 3,
    promoted: true,
    progress: 1,
    read: 1,
    craft: 1,
    points: 0,
  });
  const [loss, win, tie] = resolve(pick(s, [0, 7, 3])).rows;
  assert.equal(loss.read, -1);
  assert.equal(loss.craft, 1);
  assert.equal(tie.read, 1);
  assert.equal(win.read, 4);
  const max = resolve(pick(s, [3, 7, 0])).rows[2];
  assert.equal(max.read, 5);
  assert.equal(resolve(pick(s, [3, 0, 7])).rows[1].read, 2);
  assert.equal(max.craft, 1);
  assert.equal(level(7), 3);
});

test('a friendly starts at the same week and has no path to change the official XP or score', () => {
  const official = advance(advance(pick(newSeason(), [0, 7, 5])));
  const saved = JSON.stringify(official);
  const practice = rematch(official);
  assert.deepEqual(practice.match.lineup, [0, 7, 5]);
  assert.equal(career(practice, 0).xp, 0);
  const half = advance(practice);
  const newResult = advance({ ...half, match: push(half.match, 2) });
  assert.equal(resolve(newResult).score, 3);
  assert.equal(JSON.stringify(official), saved);
  assert.equal(resolve(official).score, 2);
  assert.equal(career(official, 0).xp, 1);
  assert.equal(rematch(half), half);
});

test('both rival plans and all three rotations are playable with a changing squad, even before training', () => {
  const lineups = [];
  for (const a of squad)
    for (const b of squad)
      for (const c of squad) {
        const trio = [a.id, b.id, c.id];
        if (new Set(trio).size === 3) lineups.push(trio);
      }
  assert.equal(lineups.length, 504);
  for (let number = 1; number <= 6; number++) {
    let season = newSeason(number);
    const upperBounds = lineups.map(() => 0);
    for (let week = 0; week < fixtures.length; week++) {
      const { lanes } = fixture(week, number);
      assert.equal(lanes.length, 3);
      for (const lane of lanes) {
        for (const locale of ['pl', 'en'])
          for (const field of ['title', 'clue', 'quote', 'success']) assert.ok(lane[field][locale]);
        assert.ok(beats[lane.o]);
        assert.ok(['T', 'F'].includes(lane.need));
      }
      let best;
      for (const [i, lineup] of lineups.entries()) {
        const half = advance(pick(season, lineup));
        let possible = false;
        for (const match of [half.match, ...[0, 1, 2].map((j) => push(half.match, j))]) {
          const attempt = { ...half, match };
          const r = resolve(attempt);
          if (r.won) best = attempt;
          // An optimistic bound for a fixed lineup. Even if every earned
          // point could be reassigned to the more useful skill each week.
          const maybe = r.rows.filter(
            (row) => row.total + (row.edge > 0 || row.fit ? level(week) - 1 : 0) >= row.pressure,
          );
          if (maybe.length >= 2) possible = true;
        }
        if (possible) upperBounds[i]++;
      }
      assert.ok(best, 'no winning formation for season ' + number + ', match ' + (week + 1));
      season = nextMatch(advance(best));
    }
    assert.ok(Math.max(...upperBounds) < winsNeeded);
    assert.equal(table(season).champion, true);
    assert.equal(table(season).wins, 7);
    assert.equal(nextMatch(season), season);
  }
});
