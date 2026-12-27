import { fixtures } from './stories.mjs';

export const squad = [
  ['Max', 'Ne', 'Ti'],
  ['Luna', 'Ne', 'Fi'],
  ['Idris', 'Ne', 'Fe'],
  ['Noor', 'Ni', 'Ti'],
  ['Leo', 'Ni', 'Fi'],
  ['Kai', 'Ni', 'Te'],
  ['Olek', 'Si', 'Ti'],
  ['Ada', 'Si', 'Fi'],
  ['Mei', 'Si', 'Fe'],
].map(([name, o, d], id) => ({ id, name, o, d }));

export const beats = { Ne: 'Ni', Ni: 'Si', Si: 'Ne' };
export const winsNeeded = 5;
const thresholds = [2, 4];
export const level = (xp) => 1 + thresholds.filter((at) => xp >= at).length;
export const draft = () => ({ phase: 'draft', lineup: [null, null, null], scout: null, tactic: null });
export function newSeason(number = 1) {
  return { number, history: [], training: [], match: draft() };
}

// Return visits rotate the fixtures' lanes, and rival managers alternate
// between two plans. The same saved season always gives the same evidence.
export function fixture(week, number) {
  const story = fixtures[week];
  const lanes = story.lanes.map(({ plans, ...lane }) => {
    const [o, quote] = plans[(number - 1) % plans.length];
    return { ...lane, o, quote };
  });
  const shift = (number - 1) % lanes.length;
  return { ...story, lanes: [...lanes.slice(shift), ...lanes.slice(0, shift)] };
}

export function career(season, id, until = season.history.length) {
  const xp = season.history.slice(0, until).filter((m) => participants(m).has(id)).length;
  const spent = season.training.filter((t) => t.id === id && t.week <= until);
  const read = spent.filter((t) => t.skill === 'read').length;
  const earned = level(xp) - 1;
  const start = thresholds[earned - 1] ?? 0;
  const next = thresholds[earned];
  const progress = next ? (xp - start) / (next - start) : 1;
  return {
    xp,
    level: earned + 1,
    progress,
    promoted: thresholds.includes(xp),
    read,
    craft: spent.length - read,
    points: earned - spent.length,
  };
}
export function train(season, id, skill) {
  if (
    season.match.phase !== 'draft' ||
    !validPlayer(id) ||
    !['read', 'craft'].includes(skill) ||
    !career(season, id).points
  )
    return season;
  return { ...season, training: [...season.training, { week: season.history.length, id, skill }] };
}
export function participants(match) {
  const ids = new Set(match.lineup.filter((id) => id !== null));
  if (match.tactic?.kind === 'sub') ids.add(match.tactic.id);
  return ids;
}
export function active(match) {
  const ids = match.lineup.slice();
  if (match.tactic?.kind === 'sub') ids[match.tactic.lane] = match.tactic.id;
  return ids;
}
const validPlayer = (id) => Number.isInteger(id) && !!squad[id];
export const ready = (m) =>
  m.lineup?.length === 3 && m.lineup.every(validPlayer) && new Set(m.lineup).size === 3;
const validLane = (i) => Number.isInteger(i) && i >= 0 && i < 3;

export function assign(match, lane, id) {
  if (!validLane(lane) || !validPlayer(id)) return match;
  if (match.phase === 'half') {
    if (match.lineup.includes(id)) return match;
    return { ...match, tactic: { kind: 'sub', lane, id } };
  }
  if (match.phase !== 'draft') return match;
  const lineup = match.lineup.slice();
  const current = lineup.indexOf(id);
  if (current !== -1) lineup[current] = lineup[lane];
  lineup[lane] = current === lane ? null : id;
  return { ...match, lineup };
}

export function scout(match, lane) {
  if (match.phase !== 'draft' || match.scout !== null || !validLane(lane)) return match;
  return { ...match, scout: lane };
}
export function pushEffect(lanes, index, player) {
  const target = (index + 1) % lanes.length;
  const action = player.d[0];
  return {
    target,
    boost: lanes[index].need === action ? 2 : -2,
    spill: lanes[target].need === action ? 1 : -1,
  };
}
export function push(match, lane) {
  if (match.phase !== 'half' || !validLane(lane)) return match;
  return { ...match, tactic: { kind: 'push', lane } };
}

export function duel(o, rival) {
  return o === rival ? 1 : beats[o] === rival ? 4 : -1;
}

export const currentWeek = (season) => season.history.length - Number(season.match.phase === 'result');

// A rematch starts at the same week with the same available skills.
// The league record stays separate, even after the replay ends.
export function rematch(season) {
  if (season.match.phase !== 'result') return season;
  const previous = season.history.at(-1);
  return {
    ...season,
    history: season.history.slice(0, -1),
    match: { ...draft(), lineup: previous.lineup.slice() },
  };
}

// Resolve in phases. The read belongs to the starter even when a substitute
// enters. All wide pulses are committed before the narrow strikes land.
export function resolve(season, week = currentWeek(season)) {
  const match = season.history[week] ?? season.match;
  if (!ready(match)) throw new Error('Incomplete lineup');
  const { lanes } = fixture(week, season.number);
  const playing = active(match).map((id) => squad[id]);
  const pulse = playing.filter((p) => p.d[1] === 'e').length;
  const rows = lanes.map((lane, i) => {
    const starter = squad[match.lineup[i]],
      player = playing[i];
    const edge = duel(starter.o, lane.o);
    const read = edge + (edge > 0 ? career(season, starter.id, week).read : 0);
    const fit = player.d[0] === lane.need;
    const narrow = player.d[1] === 'i';
    const craft = fit ? career(season, player.id, week).craft : 0;
    const strike = narrow ? (fit ? 5 : -2) : fit ? 2 : 0;
    return { ...lane, starter, player, edge, read, pulse, fit, narrow, strike, craft, boost: 0, spill: 0 };
  });
  if (match.tactic?.kind === 'push') {
    const i = match.tactic.lane;
    const effect = pushEffect(lanes, i, playing[i]);
    rows[i].boost = effect.boost;
    rows[effect.target].spill = effect.spill;
  }
  for (const row of rows) {
    row.total = row.read + row.pulse + row.strike + row.craft + row.boost + row.spill;
    row.won = row.total >= row.pressure;
  }
  const score = rows.filter((r) => r.won).length;
  return { rows, score, won: score >= 2 };
}

export function table(season) {
  const results = season.history.map((_, i) => resolve(season, i));
  const wins = results.filter((m) => m.won).length;
  return { results, wins, points: results.reduce((n, r) => n + r.score, 0), champion: wins >= winsNeeded };
}

export function advance(season) {
  const { match, history } = season;
  if (history.length === fixtures.length || !ready(match)) return season;
  if (match.phase === 'draft') return { ...season, match: { ...match, phase: 'half' } };
  if (match.phase === 'half')
    return { ...season, history: [...history, { ...match, phase: 'result' }], match: { phase: 'result' } };
  return season;
}

export function nextMatch(season) {
  if (season.match.phase !== 'result' || season.history.length >= fixtures.length) return season;
  return { ...season, match: draft() };
}
