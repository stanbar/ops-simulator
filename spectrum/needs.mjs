// Each column is one skill. Two ST situations can require entirely different skills.
const topics = {
  ST: ['Car repair', 'Plumbing', 'Wiring', 'First aid'],
  NT: ['Debugging', 'Planning', 'Modeling', 'Forecasting'],
  SF: ['Feeling alone', 'Frustration', 'Embarrassment', 'Tension'],
  NF: ['Loss of trust', 'Doubt', 'Belonging', 'Grief'],
};

export function topic(domain, index) {
  return { domain, skill: topics[domain][index], topicId: domain + index };
}

export function specialty(agent) {
  return topic(agent.o + agent.d, agent.knack);
}

export function native(a, need) {
  return a.d === need || a.o === need;
}

// An action and the need it addresses are separate facts. Positive change
// adds work. Timing, range and the number of targets stay with Di/De.
export function response(agent, v) {
  const critical = agent.decider === 'Di';
  const preferred = native(agent, v.need);
  const locked = agent.allIn && 'TF'.includes(v.need);
  const used = locked ? agent.d : v.need;
  let change, result;
  if (used !== v.need) {
    result = 'backfire';
    change = critical ? 8 : 1;
  } else if (locked && critical) {
    const exact = v.topicId === specialty(agent).topicId;
    result = exact ? 'specialty' : 'off-topic';
    change = exact ? -48 : -8;
  } else {
    result = preferred ? 'preferred' : 'adapted';
    change = -(critical ? 24 : 2) / (preferred ? 1 : 2);
  }
  return { v, critical, used, result, change: Math.max(-v.hp, change) };
}
