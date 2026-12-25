import test from 'node:test';
import assert from 'node:assert/strict';
import { Encounter } from './encounter.mjs';
import { response, specialty, topic } from './needs.mjs';
import {
  Arena,
  privateChoice,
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
    const arena = new Arena(42, { ...even, allIn: 0 });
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
  const arena = new Arena(42, { ...even, T: 32, Di: 32, allIn: 0 });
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

test('all-in Di matches just one of eight topics, independently of Oi/Oe, and stacks for every strike', () => {
  for (const oi of [true, false]) {
    const a = { ...profile('T', 'S', true, oi), allIn: true, knack: 0 };
    const topics = ['ST', 'NT'].flatMap((domain) => [0, 1, 2, 3].map((i) => topic(domain, i)));
    assert.equal(specialty(a).skill, 'Car repair');
    assert.deepEqual(
      topics.map((t) => response(a, { ...t, need: 'T', hp: 50 }).change),
      [-48, -8, -8, -8, -8, -8, -8, -8],
    );
    assert.equal(response(a, { ...topic('ST', 0), need: 'T', hp: 9 }).change, -9);
    assert.equal(response(a, { ...topic('SF', 0), need: 'F', hp: 50 }).change, 8);
    assert.equal(response(a, { need: 'S', hp: 50 }).change, -24);
  }
  for (const [key, turns] of [
    ['car', 1],
    ['pipe', 6],
  ]) {
    const battle = new Encounter(key);
    for (let i = 0; i < turns; i++) {
      assert.ok(battle.sites[0].void);
      battle.respond('locked', 0);
    }
    assert.equal(battle.tick, turns * STACK * BEAT);
    assert.equal(battle.voids.length, 0);
    assert.equal(battle.agents[0].damage, 48);
    assert.equal(battle.agents[0].hits, turns);
  }
});

test('wrong response adds work without damage credit and spreads personal tension only one hop', () => {
  const b = new Encounter('alone');
  const [max, ada, kai] = b.agents;
  const target = b.adaTarget;
  const turn = b.respond('locked', 2);
  assert.deepEqual(turn.deltas, [0, 0, 8, 2]);
  assert.equal(target.hp, 32);
  assert.equal(target.peak, 32);
  assert.equal(target.damage, 0);
  assert.deepEqual(target.addedBy, { 1: 8 });
  assert.equal(max.damage, 0);
  assert.equal(max.harm, 8);
  assert.equal(max.spread, 2);
  const event = b.events.find((e) => e.kind === 'backfire');
  assert.equal(event.used, 'T');
  assert.equal(event.need, 'F');
  const tension = b.personalSite(kai).void;
  assert.equal(tension.id, event.secondary);
  assert.deepEqual(tension.cause, { void: target.id, agent: max.id });
  b.respond('locked', 2);
  assert.equal(b.personalSite(kai).void, tension);
  assert.equal(tension.hp, 4);
  assert.deepEqual(b.respond('locked', 3).deltas, [0, 0, 0, 8]);
  assert.equal(b.opened, 2);
  assert.equal(b.personalSite(ada).void.hp, 40);
  assert.equal(b.undo().personalSite(kai).void.hp, 4);
  const alternate = b.undo().undo().undo();
  assert.deepEqual(alternate.respond('adapt', 2).deltas, [0, 0, -12, 0]);
});

test('frustration and the car resolve independently, Fi processes before repairing, De covers both', () => {
  const b = new Encounter();
  assert.deepEqual(b.respond('locked', 0).deltas, [-48, 0, 0, 0]);
  assert.equal(b.adaTarget.hp, 24);
  b.respond('process', 2);
  assert.equal(b.voids.length, 0);
  const self = new Encounter();
  assert.deepEqual(self.respond('process', 0).deltas, [0, 0, -24, 0]);
  assert.deepEqual(self.respond('process', 0).deltas, [-12, 0, 0, 0]);
  const group = new Encounter();
  group.respond('locked', 2);
  assert.deepEqual(group.respond('pulse', 2).deltas, [-4, 0, -8, -2]);
  assert.equal(group.agents[2].hits, 9);
  assert.equal(group.resolved, 1);
});

test('an ST imbalance assigns the nearest contributing agent, whose reaction moves with them', () => {
  const arena = new Arena(42, { ...even, T: 0, Di: 32, allIn: 0 });
  const site = arena.sites.find((s) => s.axis === 'TF' && s.id % 8 < 4);
  const a = arena.agents[6];
  for (const other of arena.agents) Object.assign(other, { x: site.x + 10, y: site.y });
  a.x = site.x;
  arena.work();
  const task = site.void;
  assert.equal(task.requester, a.id);
  const feeling = arena.personalSite(a).void;
  assert.equal(feeling.cause.void, task.id);
  assert.equal(privateChoice(a, arena.voids), feeling);
  a.x += 20;
  arena.followPeople();
  assert.equal(feeling.x, a.x);
  assert.equal(task.x, site.x);
  a.target = feeling;
  for (let i = 0; i < STACK; i++) arena.attack(a);
  assert.equal(arena.personalSite(a).void, null);
  assert.equal(privateChoice(a, arena.voids), task);
  assert.equal(task.hp, task.initial);
});

test('the arena itself can backfire before a wave, then replay and change one commitment independently', () => {
  const mix = { ...even, T: 32, Di: 32, OO: 32, allIn: 32 };
  const arena = new Arena(42, mix);
  run(arena, 10 * HZ);
  const misfire = arena.events.find((e) => e.kind === 'backfire' && e.peer);
  assert.ok(misfire);
  assert.equal(arena.waves, 0);
  const replay = arena.replay();
  run(replay, 10 * HZ);
  assert.deepEqual(arena, replay);
  const a = arena.agents[misfire.agent - 1];
  arena.flip(a.id, 'allIn');
  assert.equal(a.allIn, false);
  assert.equal(arena.mix.allIn, 31);
  assert.equal(arena.replay().agents[a.id - 1].allIn, false);
  assert.deepEqual(arena.sites, replay.sites);
});

test('all-in De keeps its wide pulse but uses the same letter on both needs', () => {
  const b = new Encounter();
  const kai = b.agents[2];
  kai.allIn = true;
  b.attack(kai);
  assert.equal(b.sites[0].void.hp, 49);
  assert.equal(b.personalSite(b.agents[1]).void.hp, 22);
  assert.equal(kai.damage, 2);
  assert.equal(kai.harm, 1);
  assert.equal(kai.spread, 1);
  assert.equal(b.personalSite(b.agents[0]).void.hp, 1);
});

test('a lone rigid agent cannot export extra tension to itself or a distant peer', () => {
  const b = new Encounter('alone');
  b.agents[2].x += 1000;
  b.followPeople();
  const turn = b.respond('locked', 2);
  assert.deepEqual(turn.deltas, [0, 0, 8, 0]);
  assert.equal(b.voids.length, 1);
  assert.equal(b.agents[0].spread, 0);
});
