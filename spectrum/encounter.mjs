import { Battle, BEAT, STACK, fighter, profile } from './combat.mjs';
import { topic } from './needs.mjs';

export const cases = {
  stranded: {
    label: 'Stranded & upset',
    quote: '“The car won’t start. I’m scared I’ll miss the last ferry.”',
    task: topic('ST', 0),
    upset: true,
  },
  car: {
    label: 'Broken car',
    quote: '“The engine won’t turn over. Can you take a look?”',
    task: topic('ST', 0),
  },
  pipe: {
    label: 'Leaking pipe',
    quote: '“Water is dripping through the ceiling. Can you fix the leak?”',
    task: topic('ST', 1),
  },
  alone: {
    label: 'Feeling alone',
    quote: '“I’ve had a rough day. I just want someone to sit with me.”',
    feeling: topic('SF', 0),
  },
};

// A controlled encounter holds everyone within range and lets the player
// direct four beats at a time. No travel, ambient work or timed waves.
export class Encounter extends Battle {
  constructor(key = 'stranded') {
    super();
    this.key = key;
    this.agents = [
      { ...fighter(1, 0, 0), ...profile('T', 'S', true, true), doubleObserver: true, knack: 0, name: 'Max' },
      {
        ...fighter(2, 70, 0),
        ...profile('F', 'S', true, false),
        doubleObserver: true,
        knack: 1,
        name: 'Ada',
      },
      {
        ...fighter(3, 140, 0),
        ...profile('F', 'N', false, false),
        doubleObserver: true,
        knack: 2,
        name: 'Kai',
      },
    ];
    const { task, feeling, upset } = cases[key];
    this.sites.push({ id: 0, x: 70, y: 65, void: null });
    this.linkPeople();
    if (task) this.openTask(this.sites[0], 48, task);
    if (upset) this.reactToTask(this.sites[0].void, this.agents[1]);
    if (feeling) this.distress(this.agents[1], 24, feeling);
    this.actions = [];
  }

  // Ada works through her own reaction before she takes on the repair.
  get adaTarget() {
    return this.personalSite(this.agents[1]).void || this.sites[0].void || this.voids[0];
  }

  respond(action, site) {
    const [max, ada, kai] = this.agents;
    const a = { locked: max, adapt: max, process: ada, pulse: kai }[action];
    if (!a || !this.voids.length) return;
    const target = a === ada ? this.adaTarget : this.sites[site]?.void;
    if (a !== kai && !target) return;
    a.allIn = action === 'locked';
    const before = this.sites.map((s) => s.void?.hp || 0);
    let hit;
    for (let i = 0; i < STACK; i++) {
      this.tick += BEAT;
      if (a === kai) this.decide(this.voids);
      else a.target = target;
      const strikes = this.attack(a);
      hit ??= strikes?.[0];
    }
    const deltas = this.sites.map((s, i) => (s.void?.hp || 0) - before[i]);
    const turn = {
      action,
      site,
      agent: a.id,
      target: a === kai ? null : target.site,
      result: hit.result,
      peer: hit.spread?.peer,
      deltas,
    };
    this.actions.push(turn);
    return turn;
  }

  undo() {
    const fresh = new Encounter(this.key);
    for (const { action, site } of this.actions.slice(0, -1)) fresh.respond(action, site);
    return fresh;
  }
}
