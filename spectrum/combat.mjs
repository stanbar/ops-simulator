import { native, topic, response } from './needs.mjs';
export { native };

// Fixed simulation clock. All positions, targeting and pressure are independent of the display.
export const WIDTH = 1000,
  HEIGHT = 760,
  HZ = 30,
  BEAT = 21;
export const CAPACITY = 36,
  WAVE = 14 * HZ,
  STACK = 4;
export const POPULATION = 32,
  WAVE_RADIUS = 170;
export const even = { T: 16, S: 16, Di: 16, Oi: 16, OO: 16, allIn: 8 };
export const names = { T: 'Thinking', F: 'Feeling', S: 'Sensing', N: 'Intuition' };
export const opposite = { T: 'F', F: 'T', S: 'N', N: 'S' };
const SIGHT = 320;
export const reachOf = (a) => (a.decider === 'De' ? 190 : 154);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function profile(d, o, di, oi) {
  const decider = di ? 'Di' : 'De',
    observer = oi ? 'Oi' : 'Oe';
  const animal = di ? (oi ? 'Sleep' : 'Consume') : oi ? 'Blast' : 'Play';
  return { d, o, decider, observer, animal, functions: d + decider[1] + '/' + o + observer[1] };
}

// Each location tracks one signed balance until it condenses. The same
// units become HP. Once open, only an explicit attack can settle the debt.
export function deposit(site, amounts, tick, nextId) {
  const [a, b] = site.axis;
  const delta = amounts[a] - amounts[b];
  if (site.void) {
    const v = site.void;
    v.hp += Math.max(0, v.source === a ? delta : -delta);
    v.peak = Math.max(v.hp, v.peak);
    return;
  }
  site.balance += delta;
  if (Math.abs(site.balance) < CAPACITY) return;
  const source = site.balance > 0 ? a : b;
  const hp = Math.abs(site.balance);
  site.balance = 0;
  const id = nextId();
  // Cycle through the eight contexts at each TF site. The signed balance picks T or F.
  let context;
  if (site.axis === 'TF') {
    const index = (site.id + (site.occurrences || 0)) % 8;
    site.occurrences = (site.occurrences || 0) + 1;
    context = topic((index < 4 ? 'S' : 'N') + opposite[source], index % 4);
  }
  return createVoid(site, id, tick, opposite[source], hp, context, source);
}

function createVoid(site, id, tick, need, hp, context, source) {
  site.void = {
    id,
    ...context,
    site: site.id,
    x: site.x,
    y: site.y,
    source,
    need,
    hp,
    peak: hp,
    initial: hp,
    born: tick,
    waves: 0,
    hits: 0,
    damage: 0,
    contributors: {},
    addedBy: {},
  };
  return site.void;
}

export function eligible(a, v) {
  // A rigid agent sees even the opposite problem as a job for its own tool.
  return (
    a.decider === 'De' ||
    native(a, v.need) ||
    v.waves > 0 ||
    (a.allIn && 'TF'.includes(v.need)) ||
    v.owner === a.id ||
    v.requester === a.id
  );
}

export function volley(a, primary, nearby) {
  const critical = a.decider === 'Di';
  if (critical) {
    if (a.key && a.key !== primary.need) a.stacks = 0;
    a.key = primary.need;
    if (++a.stacks < STACK) return [];
    a.stacks = 0;
    a.key = null;
  }
  const targets = critical ? [primary] : nearby;
  return targets.map((v) => response(a, v));
}

// Everyone can report one private assessment. De listens to the original
// assessments, never other polls, so a signal can't amplify itself.
export function privateChoice(a, voids) {
  let best = null,
    highest = 0;
  for (const v of voids) {
    // Fi gives its own emotional processing the first turn.
    if (v.owner === a.id && a.d === 'F' && a.decider === 'Di') return v;
    const d = distance(a, v);
    if (!eligible(a, v) || (d > SIGHT && !v.waves)) continue;
    const value = ((native(a, v.need) ? 2 : 1) * (1 + v.waves) * v.hp) / (reachOf(a) + d);
    if (value > highest) {
      best = v;
      highest = value;
    }
  }
  return best;
}

export function judgment(a, agents) {
  if (a.decider === 'Di') return { target: a.vote, voters: [] };
  const votes = new Map();
  for (const peer of agents) {
    if (peer === a || !peer.vote || distance(a, peer) > SIGHT) continue;
    if (!votes.has(peer.vote)) votes.set(peer.vote, []);
    votes.get(peer.vote).push(peer.id);
  }
  let target = null,
    voters = [];
  for (const [v, ids] of votes) {
    if (
      ids.length > voters.length ||
      (ids.length === voters.length && distance(a, v) < distance(a, target))
    ) {
      target = v;
      voters = ids;
    }
  }
  return { target, voters };
}

// A pathway is the same road in either direction. A trip earns only
// the HP this ship actually removed while traversing it.
export const roadId = (from, to) => Math.min(from, to) + '-' + Math.max(from, to);

export function chooseRoad(a, nodes) {
  const from = nodes[a.node];
  const options = from.links.map((to) => {
    const road = a.roads[roadId(a.node, to)];
    const trips = road?.trips || 0;
    const payoff = trips ? road.damage / trips : 0;
    return { to, trips, payoff, remaining: a.target ? distance(nodes[to], a.target) : 0 };
  });
  // Interleave both operations across each five choices.
  // Single observers pick the preferred one four times, doubles three.
  const preferred = (a.legs + a.id * 2) % 5 < (a.doubleObserver ? 3 : 4);
  const explore = (a.observer === 'Oe') === preferred;
  const order = (x, y) =>
    explore ? x.trips - y.trips : y.payoff - x.payoff || Number(y.trips > 0) - Number(x.trips > 0);
  // Rotate equal alternatives, avoiding a shared north-west bias.
  const start = (a.id + a.legs) % options.length;
  const ranked = options.slice(start).concat(options.slice(0, start));
  ranked.sort((x, y) => order(x, y) || x.remaining - y.remaining);
  return { ...ranked[0], explore };
}

function junctions() {
  return Array.from({ length: 35 }, (_, id) => {
    const col = id % 7,
      row = Math.floor(id / 7);
    const links = [];
    if (col > 0) links.push(id - 1);
    if (col < 6) links.push(id + 1);
    if (row > 0) links.push(id - 7);
    if (row < 4) links.push(id + 7);
    return { id, x: 60 + (col * (WIDTH - 120)) / 6, y: 65 + (row * (HEIGHT - 130)) / 4, links };
  });
}

function randomStream(seed) {
  let n = seed;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

export function fighter(id, x, y) {
  return {
    id,
    x,
    y,
    vote: null,
    voters: [],
    target: null,
    stacks: 0,
    key: null,
    damage: 0,
    harm: 0,
    spread: 0,
    hits: 0,
    stunned: 0,
  };
}

export class Battle {
  constructor() {
    this.tick = 0;
    this.opened = 0;
    this.resolved = 0;
    this.waves = 0;
    this.events = [];
    this.sites = [];
    this.agents = [];
  }

  // A single personal slot per agent prevents a chain of interventions
  // from creating unbounded copies of the same person's distress.
  linkPeople() {
    this.locationCount = this.sites.length;
    for (const a of this.agents) {
      this.sites.push({ id: this.sites.length, owner: a.id, void: null });
    }
    this.followPeople();
  }

  personalSite(a) {
    return this.sites[this.locationCount + a.id - 1];
  }

  followPeople() {
    for (let i = this.locationCount; i < this.sites.length; i++) {
      const site = this.sites[i];
      const a = this.agents[site.owner - 1];
      site.x = a.x;
      site.y = a.y;
      if (site.void) Object.assign(site.void, { x: a.x, y: a.y });
    }
  }

  // A practical job stays put. Its owner's reaction can move away
  // with them or clear independently, even while the job remains open.
  reactToTask(v, person) {
    v.requester = person.id;
    this.distress(person, 24, topic('SF', 1), { void: v.id });
  }

  openTask(site, hp, context) {
    const v = createVoid(site, ++this.opened, this.tick, context.domain[1], hp, context);
    this.emit('open', v, { hp });
    return v;
  }

  distress(a, hp, context, cause) {
    const site = this.personalSite(a);
    if (!site.void) {
      this.openTask(site, hp, { ...context, owner: a.id, cause });
    } else {
      const v = site.void;
      v.hp += hp;
      v.peak = Math.max(v.hp, v.peak);
      this.emit('spread', v, { hp, cause });
    }
    return site.void;
  }

  spill(a, v, change) {
    // One hop per incident. A bystander's tension can grow, but it doesn't
    // recursively copy the original problem back to the group.
    if (v.cause?.agent) return {};
    let peer = null,
      nearest = WAVE_RADIUS;
    for (const b of this.agents) {
      if (b === a || b.id === v.owner || b.id === v.requester) continue;
      const d = distance(b, v);
      if (d < nearest) {
        peer = b;
        nearest = d;
      }
    }
    if (!peer) return {};
    const spill = Math.ceil(change / 4);
    a.spread += spill;
    const distress = this.distress(peer, spill, topic('SF', 3), { void: v.id, agent: a.id });
    return { peer: peer.id, spill, toX: peer.x, toY: peer.y, secondary: distress.id };
  }

  get voids() {
    return this.sites.map((s) => s.void).filter(Boolean);
  }

  emit(kind, v, extra = {}) {
    this.events.push({
      kind,
      tick: this.tick,
      site: v.site,
      id: v.id,
      need: v.need,
      source: v.source,
      owner: v.owner,
      cause: v.cause,
      skill: v.skill,
      x: v.x,
      y: v.y,
      ...extra,
    });
    if (this.events.length > 256) this.events.shift();
  }

  decide(voids) {
    for (const a of this.agents) a.vote = a.stunned ? null : privateChoice(a, voids);
    for (const a of this.agents)
      Object.assign(a, a.stunned ? { target: null, voters: [] } : judgment(a, this.agents));
  }

  inReach(a) {
    if (a.decider === 'Di') return a.target && distance(a, a.target) <= reachOf(a) ? [a.target] : [];
    return this.voids.filter((v) => distance(a, v) <= reachOf(a));
  }

  attack(a) {
    const target = a.target;
    if (a.stunned) return;
    const nearby = this.inReach(a);
    if (!nearby.length) {
      // Bank two uncommitted charges between fights. Finishing a stack
      // requires focusing on one letter in range.
      if (a.decider === 'Di' && a.stacks < STACK / 2) a.stacks++;
      return;
    }
    const strikes = volley(a, target, nearby);
    for (const shot of strikes) {
      const { v, change, critical, used, result } = shot;
      v.hp += change;
      v.peak = Math.max(v.hp, v.peak);
      const harm = change > 0;
      const amounts = harm ? v.addedBy : v.contributors;
      amounts[a.id] = (amounts[a.id] || 0) + Math.abs(change);
      if (harm) {
        a.harm += change;
      } else {
        v.hits++;
        v.damage -= change;
        a.damage -= change;
        a.hits++;
      }
      if (harm) shot.spread = this.spill(a, v, change);
      this.emit(harm ? 'backfire' : 'hit', v, {
        agent: a.id,
        functions: a.functions,
        animal: a.animal,
        critical,
        used,
        result,
        change,
        damage: harm ? 0 : -change,
        demon: !native(a, used),
        fromX: a.x,
        fromY: a.y,
        ...shot.spread,
      });
      if (!v.hp) {
        this.resolved++;
        this.emit('resolve', v, { agent: a.id });
        const site = this.sites[v.site];
        site.lastResolved = v;
        site.void = null;
        for (const other of this.agents) {
          if (other.target === v) {
            other.target = null;
            other.voters = [];
          }
          if (other.vote === v) other.vote = null;
        }
      }
    }
    return strikes;
  }
}

export class Arena extends Battle {
  constructor(seed = 42, mix = even) {
    super();
    this.seed = seed;
    this.nodes = junctions();
    const random = randomStream(seed);
    for (let i = 0; i < 24; i++) {
      const row = Math.floor(i / 6),
        col = i % 6;
      this.sites.push({
        id: i,
        x: 85 + col * 159 + (row % 2) * 35 + (random() - 0.5) * 46,
        y: 92 + row * 191 + (random() - 0.5) * 78,
        axis: (row + col) % 2 ? 'TF' : 'SN',
        balance: 0,
        void: null,
      });
    }
    this.agents = Array.from({ length: POPULATION }, (_, i) => ({
      ...fighter(i + 1, 50 + random() * (WIDTH - 100), 50 + random() * (HEIGHT - 100)),
      heading: random() * Math.PI * 2,
      phase: random() * Math.PI * 2,
      node: null,
      route: null,
      roads: {},
      legs: 0,
      explorations: 0,
    }));
    for (const a of this.agents) {
      a.laneX = Math.cos(a.phase) * 38;
      a.laneY = Math.sin(a.phase) * 38;
    }
    // A stable permutation per coin lets a one-step slider change flip
    // exactly one agent without resampling any other coin or position.
    this.order = {};
    for (const coin of Object.keys(even)) {
      const ids = this.agents.map((a) => a.id);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      this.order[coin] = ids;
    }
    for (const a of this.agents) a.knack = Math.floor(random() * 4);
    this.linkPeople();
    this.setMix(mix);
  }

  // Move only the selected ID across the cut in this coin's ordering.
  flip(id, coin) {
    const ids = this.order[coin];
    const index = ids.indexOf(id);
    const n = this.mix[coin];
    const adding = index >= n;
    const edge = adding ? n : n - 1;
    [ids[index], ids[edge]] = [ids[edge], ids[index]];
    this.setMix({ ...this.mix, [coin]: n + (adding ? 1 : -1) });
  }

  replay() {
    const fresh = new Arena(this.seed);
    fresh.order = structuredClone(this.order);
    fresh.setMix(this.mix);
    return fresh;
  }

  setMix(mix) {
    this.mix = { ...mix };
    for (const a of this.agents) {
      const has = (coin) => this.order[coin].indexOf(a.id) < mix[coin];
      const p = profile(has('T') ? 'T' : 'F', has('S') ? 'S' : 'N', has('Di'), has('Oi'));
      if (a.decider !== p.decider || a.d !== p.d || a.o !== p.o || a.allIn !== has('allIn')) {
        Object.assign(a, { stacks: 0, key: null, target: null });
      }
      Object.assign(a, p, { doubleObserver: has('OO'), allIn: has('allIn') });
    }
    this.decide(this.voids);
  }

  work() {
    const locations = this.sites.slice(0, this.locationCount);
    for (const s of locations) {
      s.workers = [];
      s.amounts = { T: 0, F: 0, S: 0, N: 0 };
    }
    for (const a of this.agents) {
      if (a.stunned || this.inReach(a).length) continue;
      for (const letter of [a.d, a.o]) {
        let nearest,
          best = Infinity;
        locations.forEach((s, i) => {
          if (!s.axis.includes(letter)) return;
          const d = distance(s, a);
          if (d < best) {
            best = d;
            nearest = i;
          }
        });
        const site = this.sites[nearest];
        site.amounts[letter] += 2;
        site.workers.push({ id: a.id, x: a.x, y: a.y, letter });
      }
    }
    locations.forEach((s) => {
      const v = deposit(s, s.amounts, this.tick, () => ++this.opened);
      if (!v) return;
      this.emit('open', v, { hp: v.hp });
      if (v.domain === 'ST') {
        // The F worker closest to this site on the triggering beat owns
        // the repair. No later arrivals can reassign it.
        const first = s.workers
          .filter((w) => w.letter === v.source)
          .sort((a, b) => distance(a, s) - distance(b, s))[0];
        this.reactToTask(v, this.agents[first.id - 1]);
      }
    });
  }

  move(a) {
    if (a.stunned) return;
    if (!a.route) {
      // The starting approach is not a completed road.
      const nearest = this.nodes.reduce((p, n) => (distance(a, n) < distance(a, p) ? n : p));
      a.route = { to: nearest.id };
    }
    const next = this.nodes[a.route.to];
    // Individual lanes keep ships following a shared pathway distinguishable.
    const x = next.x + a.laneX,
      y = next.y + a.laneY;
    const speed = 58 / HZ;
    a.heading = Math.atan2(y - a.y, x - a.x);
    if (Math.hypot(x - a.x, y - a.y) > speed) {
      a.x += Math.cos(a.heading) * speed;
      a.y += Math.sin(a.heading) * speed;
      return;
    }
    a.x = x;
    a.y = y;
    if (a.node !== null) {
      const key = roadId(a.node, next.id);
      const road = (a.roads[key] ??= { trips: 0, damage: 0 });
      road.trips++;
      road.damage += a.damage - a.route.startDamage;
      a.legs++;
      if (a.route.explore) a.explorations++;
    }
    a.node = next.id;
    a.route = { ...chooseRoad(a, this.nodes), startDamage: a.damage, goal: a.target?.id, voters: a.voters };
  }

  step() {
    this.tick++;
    for (const a of this.agents) if (a.stunned) a.stunned--;
    if (this.tick % BEAT === 0) this.work();
    const voids = this.voids;
    for (const v of voids) {
      if ((this.tick - v.born) % WAVE === 0 && this.tick > v.born) {
        v.waves++;
        this.waves++;
        this.emit('wave', v);
        for (const a of this.agents) {
          if (distance(a, v) < WAVE_RADIUS) {
            a.stunned = BEAT;
            a.target = null;
          }
        }
      }
    }
    this.decide(voids);
    for (const a of this.agents) this.move(a);
    this.followPeople();
    for (const a of this.agents) if ((this.tick + a.id * 8) % BEAT === 0) this.attack(a);
  }
}
