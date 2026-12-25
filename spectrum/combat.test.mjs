import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Arena,
  judgment,
  roadId,
  chooseRoad,
  profile,
  even,
  HZ,
  BEAT,
  WAVE,
  STACK,
  CAPACITY,
  deposit,
  opposite,
  reachOf,
} from './combat.mjs';

function run(arena, ticks) {
  for (let i = 0; i < ticks; i++) arena.step();
}
function open(arena, site, source) {
  const values = Object.fromEntries(
    [...site.axis].map((letter) => [letter, letter === source ? CAPACITY : 0]),
  );
  return deposit(site, values, arena.tick, () => ++arena.opened);
}

test('counterwork cancels locally. Each excess opens the opposite void with its actual surplus', () => {
  for (const [letter, need] of Object.entries(opposite)) {
    const arena = new Arena();
    const site = arena.sites.find((s) => s.axis.includes(letter));
    const work = (n, m) => deposit(site, { [letter]: n, [need]: m }, 0, () => ++arena.opened);
    work(50, 50);
    work(CAPACITY - 1, 0);
    assert.equal(site.void, null);
    work(0, CAPACITY - 1);
    assert.equal(site.balance, 0);
    const v = work(CAPACITY + 7, 2);
    assert.equal(v.need, need);
    assert.equal(v.hp, CAPACITY + 5);
    work(5, 3);
    work(1, 100);
    assert.equal(site.void, v);
    assert.equal(v.hp, CAPACITY + 7);
    assert.equal(arena.opened, 1);
  }
});

test('same tribe cancels when colocated and creates two different voids when separated', () => {
  const arena = new Arena();
  const [left, right] = arena.sites.filter((s) => s.axis === 'TF');
  for (const a of arena.agents) {
    a.x = left.x;
    a.y = left.y;
  }
  for (let i = 0; i < 30; i++) arena.work();
  assert.equal(arena.opened, 0);
  for (const a of arena.agents.filter((a) => a.d === 'F')) {
    a.x = right.x;
    a.y = right.y;
  }
  arena.work();
  arena.work();
  assert.equal(left.void.need, 'F');
  assert.equal(right.void.need, 'T');
});

test('Oi/Oe do not change attack range, charge, power or targets', () => {
  for (const oi of [true, false]) {
    const arena = new Arena();
    const [a, b] = arena.agents;
    const [first, second] = arena.sites.filter((s) => s.axis === 'TF');
    const v = open(arena, first, 'T'),
      other = open(arena, second, 'F');
    for (const obj of [a, b, other]) {
      obj.x = v.x;
      obj.y = v.y;
    }
    Object.assign(a, profile('F', 'N', true, oi), { target: v });
    Object.assign(b, profile('F', 'N', false, oi), { target: v });
    assert.equal(reachOf(a), 154);
    assert.equal(reachOf(b), 190);
    for (let i = 0; i < STACK - 1; i++) arena.attack(a);
    assert.equal(v.hp, CAPACITY);
    arena.attack(a);
    assert.equal(v.hp, CAPACITY - 24);
    assert.equal(other.hp, CAPACITY);
    for (let i = 1; i <= 3; i++) {
      arena.attack(b);
      assert.equal(v.hp, CAPACITY - 24 - 2 * i);
      assert.equal(other.hp, CAPACITY - i);
    }
    assert.equal(a.hits, 1);
    assert.equal(b.hits, 6);
    assert.equal(a.stacks, 0);
    assert.equal(v.contributors[b.id], 6);
  }
});

test('Di banks two charges, commits to a letter, and loses the stack on a switch', () => {
  const arena = new Arena(42, { ...even, Di: 32 });
  const a = arena.agents[0];
  for (let i = 0; i < 10; i++) arena.attack(a);
  assert.equal(a.stacks, 2);
  for (const letter of [a.d, a.o]) {
    const s = arena.sites.find((s) => s.axis.includes(letter));
    a.target = open(arena, s, opposite[letter]);
    a.x = s.x;
    a.y = s.y;
    arena.attack(a);
    assert.equal(a.key, letter);
    assert.equal(a.stacks, letter === a.d ? 3 : 1);
  }
  arena.setMix({ ...arena.mix, Oi: 0 });
  assert.equal(a.stacks, 1);
  arena.setMix({ ...arena.mix, Di: 0 });
  assert.equal(a.stacks, 0);
  assert.equal(a.key, null);
});

test('a wave stuns, recruits a reluctant responder and never clears the debt itself', () => {
  const arena = new Arena(42, { ...even, T: 32, Di: 32 });
  const site = arena.sites.find((s) => s.axis === 'TF');
  const v = open(arena, site, 'T');
  const a = arena.agents[0];
  a.x = site.x;
  a.y = site.y;
  arena.decide([v]);
  assert.equal(a.target, null);
  arena.tick = WAVE - 1;
  arena.step();
  assert.equal(v.waves, 1);
  assert.equal(a.stunned, BEAT);
  assert.equal(site.void, v);
  run(arena, BEAT);
  assert.equal(a.target, v);
  run(arena, WAVE);
  assert.equal(v.hp, 0);
  assert.equal(arena.events.filter((e) => e.id === v.id && e.kind === 'resolve').length, 1);
});

test('Thinking overload creates Feeling voids, replay is deterministic, and mix changes preserve the field', () => {
  const a = new Arena(42, { ...even, T: 32 });
  const b = new Arena(42, { ...even, T: 32 });
  run(a, 6 * BEAT);
  run(b, 6 * BEAT);
  assert.deepEqual(a, b);
  assert.ok(a.voids.some((v) => v.need === 'F'));
  assert.ok(a.voids.every((v) => v.need !== 'T'));
  a.setMix({ ...a.mix, T: 31 });
  assert.deepEqual(a.sites, b.sites);
  assert.equal(a.agents.filter((agent) => agent.d === 'F').length, 1);
  for (const [i, agent] of a.agents.entries()) {
    for (const k of ['x', 'y', 'decider', 'observer', 'o']) assert.equal(agent[k], b.agents[i][k]);
  }
});

test('mixed tribes see fewer and stronger Di hits, all voids and damage accounted for', () => {
  for (const seed of [21, 42, 64]) {
    const a = new Arena(seed);
    run(a, 90 * HZ);
    const stats = (d) =>
      a.agents
        .filter((agent) => agent.decider === d)
        .reduce((sum, agent) => ({ n: sum.n + agent.hits, total: sum.total + agent.damage }), {
          n: 0,
          total: 0,
        });
    const di = stats('Di'),
      de = stats('De');
    assert.ok(di.n > 0 && di.n < de.n);
    assert.ok(di.total / di.n > de.total / de.n);
    assert.ok(a.resolved > 0);
    assert.equal(a.opened, a.resolved + a.voids.length);
    for (const v of a.voids) {
      assert.ok(v.hp > 0 && v.hp <= v.peak);
      assert.equal(
        v.damage,
        Object.values(v.contributors).reduce((n, d) => n + d, 0),
      );
    }
  }
});

test('Di keeps its own target. De excludes itself and follows nearby peers even against its own vote', () => {
  const arena = new Arena();
  const first = open(arena, arena.sites[0], 'N');
  const second = open(arena, arena.sites[1], 'T');
  const [a, b, c, far] = arena.agents;
  Object.assign(a, { x: 0, y: 0, vote: first, decider: 'Di' });
  Object.assign(b, { x: 1, y: 0, vote: second });
  Object.assign(c, { x: 2, y: 0, vote: second });
  Object.assign(far, { x: 900, y: 0, vote: first });
  assert.equal(judgment(a, arena.agents).target, first);
  a.decider = 'De';
  assert.deepEqual(judgment(a, arena.agents), { target: second, voters: [b.id, c.id] });
  assert.equal(judgment(a, [a, far]).target, null);
});

test('with identical history Oi exploits a local payoff and Oe explores an unknown path', () => {
  const arena = new Arena();
  const a = arena.agents[0];
  Object.assign(a, { node: 0, observer: 'Oi', legs: 0, doubleObserver: false });
  a.roads[roadId(1, 0)] = { trips: 3, damage: 12 };
  a.target = arena.nodes[7];
  assert.equal(chooseRoad(a, arena.nodes).to, 1);
  a.observer = 'Oe';
  assert.equal(chooseRoad(a, arena.nodes).to, 7);
  for (const [double, n] of [
    [false, 4],
    [true, 3],
  ]) {
    a.doubleObserver = double;
    let searches = 0;
    for (a.legs = 0; a.legs < 5; a.legs++) searches += Number(chooseRoad(a, arena.nodes).explore);
    assert.equal(searches, n);
  }
  a.roads[roadId(7, 0)] = { trips: 1, damage: 8 };
  a.observer = 'Oi';
  assert.equal(chooseRoad(a, arena.nodes).to, 7);
});

test('switching one ship keeps its map and replay retains the same assigned profiles', () => {
  const arena = new Arena();
  run(arena, 30 * HZ);
  const a = arena.agents[4];
  const before = structuredClone(arena.agents);
  assert.ok(a.legs > 0);
  assert.equal(
    Object.values(a.roads).reduce((n, r) => n + r.trips, 0),
    a.legs,
  );
  for (const coin of ['Oi', 'Di', 'OO']) arena.flip(a.id, coin);
  const replay = arena.replay();
  assert.equal(replay.tick, 0);
  for (const [i, agent] of arena.agents.entries()) {
    assert.deepEqual(agent.roads, before[i].roads);
    for (const key of ['observer', 'decider', 'doubleObserver']) {
      assert.equal(agent[key] !== before[i][key], agent === a);
      assert.equal(agent[key], replay.agents[i][key]);
    }
  }
});
