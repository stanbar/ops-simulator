import { WIDTH, HEIGHT, HZ, BEAT, CAPACITY, WAVE, WAVE_RADIUS, reachOf, roadId } from './combat.mjs';

export const colors = { T: '#56baff', F: '#ff647c', S: '#ffd05c', N: '#b18aff' };
const tau = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const fraction = (x) => x - Math.floor(x);
const noise = (i) => fraction(Math.sin(i * 12.9898) * 43758.5453);

export class Field {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.labels = true;
    this.paths = new Map();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, 2);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
    this.scale = Math.min(1.3, Math.max(0.63, Math.min(w / WIDTH, h / HEIGHT)));
    this.sx = (w - 32 * this.scale) / WIDTH;
    this.sy = (h - 24 * this.scale) / HEIGHT;
    // Sparse background dust, cached so that it stays fixed as the agents move.
    this.sky = document.createElement('canvas');
    this.sky.width = this.canvas.width;
    this.sky.height = this.canvas.height;
    const c = this.sky.getContext('2d');
    c.scale(dpr, dpr);
    for (let i = 1; i < (w * h) / 450; i++) {
      c.fillStyle = 'rgba(185,215,255,' + (0.06 + 0.36 * noise(i + 2)) + ')';
      c.beginPath();
      c.arc(w * noise(i * 3), h * noise(i * 3 + 1), 0.2 + 0.95 * noise(i * 3 + 2) ** 4, 0, tau);
      c.fill();
    }
  }

  pos({ x, y }) {
    return [x * this.sx + 16 * this.scale, y * this.sy + 12 * this.scale];
  }

  track(agents) {
    for (const a of agents) {
      if (!this.paths.has(a.id)) this.paths.set(a.id, []);
      const path = this.paths.get(a.id);
      path.push({ x: a.x, y: a.y });
      if (path.length > 27) path.shift();
    }
  }

  pick(arena, event) {
    const bounds = this.canvas.getBoundingClientRect();
    let result = null,
      best = Infinity;
    for (const item of [...arena.agents, ...arena.sites.filter((s) => !s.owner && (s.void || s.balance))]) {
      const [x, y] = this.pos(item);
      const d = Math.hypot(x - event.clientX + bounds.left, y - event.clientY + bounds.top);
      if (d < best && d < Math.max(16, (item.void ? 39 : 23) * this.scale)) {
        best = d;
        result = item;
      }
    }
    return result;
  }

  circle(x, y, r, color, width = 0, start = 0, end = tau) {
    const c = this.ctx;
    c.beginPath();
    c.arc(x, y, r, start, end);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }

  glow(x, y, r, color, alpha) {
    const c = this.ctx;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    c.save();
    c.globalAlpha *= alpha;
    this.circle(x, y, r, g);
    c.restore();
  }

  text(x, y, value, color, size) {
    const c = this.ctx;
    c.font = '600 ' + size + 'px ui-monospace, Menlo, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 3;
    c.strokeStyle = '#090f1ded';
    c.strokeText(value, x, y);
    c.fillStyle = color;
    c.fillText(value, x, y);
  }

  buildup(site, t) {
    const [x, y] = this.pos(site);
    const color = colors[site.axis[site.balance > 0 ? 0 : 1]];
    const pressure = Math.abs(site.balance) / CAPACITY;
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.scale(this.scale, this.scale);
    this.glow(0, 0, 116, color, 0.13 * pressure);
    this.glow(0, 0, 38, color, 0.28 * pressure);
    c.globalAlpha = 0.35 + pressure * 0.65;
    for (let i = 0; i < pressure * 52; i++) {
      const seed = i + site.x;
      const phase = fraction(noise(seed) + t * 0.19);
      const r = 4 + (1 - phase) ** 2 * 52;
      const a = noise(seed * 11) * tau + t * 0.65 + r * 0.042;
      this.circle(Math.cos(a) * r, Math.sin(a) * r, noise(seed + 2) * 1.55 + 0.45, color);
    }
    this.circle(0, 0, 17, color + '39', 1);
    this.circle(0, 0, 17, color, 2, -tau / 4, tau * (pressure - 0.25));
    c.restore();
  }

  vortex(v, t) {
    const c = this.ctx;
    const [x, y] = this.pos(v),
      color = colors[v.need];
    const r = 23 + Math.min(14, Math.sqrt(v.hp));
    c.save();
    c.translate(x, y);
    c.scale(this.scale, this.scale);
    this.glow(0, 0, r * 5, color, 0.19);
    this.glow(0, 0, r * 2.35, color, 0.5);
    // Twisting filaments and their incoming dust follow the missing letter.
    for (let i = 0; i < 35; i++) {
      const angle = t * (0.35 + 0.3 * noise(i)) + tau * noise(i + 13);
      c.beginPath();
      for (let j = 0; j <= 32; j++) {
        const a = angle + j * 0.074;
        const radius = r * (0.86 + (1 - j / 32) ** 2 * (0.22 + noise(i) * 1.2));
        c.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
      }
      c.lineWidth = 0.5 + noise(i + 5) * 1.6;
      c.strokeStyle = i % 6 === 0 ? color + '76' : color + '38';
      c.stroke();
    }
    this.circle(0, 0, r, '#050813');
    this.circle(0, 0, r - 2, color + '61', 1);
    c.shadowColor = color;
    c.shadowBlur = 10;
    this.circle(0, 0, r, color, 3.8, -tau / 4, tau * (v.hp / v.peak - 0.25));
    c.shadowBlur = 0;
    const timeLeft = 1 - ((this.tick - v.born) % WAVE) / WAVE;
    if (timeLeft < 0.35) this.circle(0, 0, r + 6, '#ffb178', 2, 0, tau * (1 - timeLeft));
    this.text(0, -6, v.domain || v.need, color, 18);
    this.text(0, 11, v.hp, '#e9f2ff', 12);
    c.restore();
  }

  trail(a) {
    const c = this.ctx,
      path = this.paths.get(a.id);
    if (!path) return;
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = colors[a.o];
    for (let i = 1; i < path.length; i++) {
      const u = i / path.length;
      c.globalAlpha = 0.55 * u * u;
      c.lineWidth = (1 + u * 4) * this.scale;
      c.beginPath();
      c.moveTo(...this.pos(path[i - 1]));
      c.lineTo(...this.pos(path[i]));
      c.stroke();
    }
    c.restore();
  }

  ship(a, personal) {
    const c = this.ctx;
    const [x, y] = this.pos(a);
    const color = colors[a.d],
      di = a.decider === 'Di';
    c.save();
    c.translate(x, y);
    c.scale(this.scale, this.scale);
    if (a.stunned) c.globalAlpha = 0.4;
    this.glow(0, 0, 29, color, 0.3);
    if (personal) {
      this.glow(0, 0, 45, colors.F, 0.42);
      this.circle(0, 0, 22, '#ff647c4a', 2.5);
      this.circle(0, 0, 22, colors.F, 2.5, -tau / 4, tau * (personal.hp / personal.peak - 0.25));
    }
    if (a.allIn) {
      for (const dir of [-1, 1]) {
        this.circle(0, 0, 16, '#ffc680', 2.6, (dir * tau) / 4 + 0.9, (dir * tau) / 4 + 2.2);
      }
    }
    const [tx, ty] = this.pos(a.target || a);
    c.save();
    c.rotate(
      a.target
        ? Math.atan2(ty - y, tx - x)
        : Math.atan2(Math.sin(a.heading) * this.sy, Math.cos(a.heading) * this.sx),
    );
    c.shadowColor = color;
    c.shadowBlur = 7;
    c.fillStyle = color;
    c.lineJoin = 'round';
    c.strokeStyle = '#f3faffc0';
    c.lineWidth = 1;
    c.beginPath();
    if (di) {
      c.moveTo(13, 0);
      c.lineTo(-8, 7);
      c.lineTo(-4, 0);
      c.lineTo(-8, -7);
    } else {
      c.moveTo(9, 0);
      c.lineTo(1, 9);
      c.lineTo(-8, 10);
      c.lineTo(-3, 0);
      c.lineTo(-8, -10);
      c.lineTo(1, -9);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.shadowBlur = 0;
    this.circle(-6, 0, 4, '#080e18');
    this.circle(-6, 0, 2.8, colors[a.o]);
    c.restore();
    for (let i = 0; i < a.stacks; i++) {
      c.save();
      c.translate((i - (a.stacks - 1) / 2) * 7, -16);
      c.rotate(Math.PI / 4);
      c.fillStyle = colors[a.key] || '#e4edff';
      c.fillRect(-2, -2, 4, 4);
      c.restore();
    }
    c.restore();
    if (personal) {
      const offset = y < 40 ? 34 : -34;
      this.text(x, y + offset * this.scale, 'F ' + personal.hp, colors.F, Math.max(10, 12 * this.scale));
    }
    if (this.labels && !personal) {
      const offset = y > this.h - 28 ? -24 : 22;
      this.text(x, y + offset * this.scale, a.functions.slice(0, 2), color, Math.max(10, 12 * this.scale));
    }
  }

  effect(e) {
    const age = (this.tick - e.tick) / HZ,
      c = this.ctx;
    const [x, y] = this.pos(e);
    const color = colors[e.need],
      k = this.scale;
    c.save();
    if (e.kind === 'backfire' || e.kind === 'hit') {
      const beam = colors[e.used];
      if (e.peer) {
        const [px, py] = this.pos({ x: e.toX, y: e.toY });
        const u = Math.min(1, age * 1.6);
        c.save();
        c.globalAlpha = 1 - age;
        c.setLineDash([4, 3]);
        c.strokeStyle = colors.F;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(px, py);
        c.stroke();
        this.circle(mix(x, px, u), mix(y, py, u), 4 * k, colors.F);
        c.restore();
      }
      const [ax, ay] = this.pos({ x: e.fromX, y: e.fromY });
      const angle = Math.atan2(y - ay, x - ax);
      const r = Math.hypot(x - ax, y - ay);
      c.translate(ax, ay);
      c.rotate(angle);
      c.globalAlpha = Math.max(0, 1 - age / 0.48);
      c.shadowBlur = e.critical ? 16 : 6;
      c.shadowColor = beam;
      if (!e.critical) {
        const wave = r * (0.4 + age * 1.35);
        this.circle(0, 0, wave, beam + 'b5', 1.8 * k, -0.36, 0.36);
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, wave, -0.36, 0.36);
        c.fillStyle = beam + '28';
        c.fill();
      }
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.max(0, r - 25 * k), 0);
      c.strokeStyle = beam;
      c.lineWidth = (e.critical ? 8 : 2) * k;
      c.stroke();
      c.strokeStyle = '#fff';
      c.lineWidth = (e.critical ? 3 : 1) * k;
      c.stroke();
      c.restore();
    } else {
      const radius = e.kind === 'wave' ? WAVE_RADIUS : e.kind === 'resolve' ? 77 : 54;
      const progress = 1 - (1 - age) ** 3;
      c.globalAlpha = (1 - age) * 0.9;
      if (e.kind === 'wave') {
        c.beginPath();
        c.ellipse(x, y, radius * progress * this.sx, radius * progress * this.sy, 0, 0, tau);
        c.strokeStyle = '#ffab67';
        c.lineWidth = 5 * (1 - age);
        c.stroke();
      } else {
        this.circle(x, y, radius * k * progress, color, 3 * (1 - age));
        if (e.kind === 'resolve') {
          this.glow(x, y, 70 * k, color, 0.8);
          for (let i = 0; i < 32; i++) {
            const a = tau * noise(i),
              r = (0.4 + noise(i + 3)) * radius * k * progress;
            this.circle(x + r * Math.cos(a), y + r * Math.sin(a), 2 * k, color);
          }
        }
      }
      c.restore();
    }
  }

  routes(arena, agent) {
    const c = this.ctx;
    c.save();
    const nodes = arena.nodes;
    for (const node of nodes) {
      const [x, y] = this.pos({ x: node.x + agent.laneX, y: node.y + agent.laneY });
      for (const to of node.links) {
        if (node.id > to) continue;
        const memory = agent.roads[roadId(node.id, to)];
        const [tx, ty] = this.pos({ x: nodes[to].x + agent.laneX, y: nodes[to].y + agent.laneY });
        c.strokeStyle = memory ? (memory.damage ? '#76e3d3ad' : '#a2b9cd76') : '#a2b9cd22';
        c.lineWidth = memory ? Math.min(6, 1 + memory.trips) : 1;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(tx, ty);
        c.stroke();
      }
      this.circle(x, y, 3, '#a2b9cd66');
    }
    const [x, y] = this.pos(agent);
    c.setLineDash([4, 5]);
    c.lineWidth = 1.5;
    if (agent.target) {
      c.strokeStyle = colors[agent.target.need];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(...this.pos(agent.target));
      c.stroke();
    }
    for (const id of agent.voters) {
      const peer = arena.agents[id - 1];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(...this.pos(peer));
      c.strokeStyle = '#c9a1ffa8';
      c.stroke();
    }
    if (agent.route) {
      const next = nodes[agent.route.to];
      const [tx, ty] = this.pos({ x: next.x + agent.laneX, y: next.y + agent.laneY });
      c.strokeStyle = '#fff';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(tx, ty);
      c.stroke();
      c.setLineDash([]);
      this.circle(tx, ty, 7, '#fff', 1.5);
    }
    c.restore();
  }

  highlight(selected) {
    const [x, y] = this.pos(selected);
    const c = this.ctx;
    c.save();
    if (selected.functions) {
      const r = reachOf(selected);
      c.setLineDash([5, 5]);
      c.beginPath();
      c.ellipse(x, y, r * this.sx, r * this.sy, 0, 0, tau);
      c.fillStyle = '#84ddff0a';
      c.fill();
      c.strokeStyle = '#c2edff80';
      c.stroke();
    } else {
      const progress = (this.tick % BEAT) / BEAT;
      for (const agent of selected.workers || []) {
        const [ax, ay] = this.pos(agent);
        c.strokeStyle = colors[agent.letter] + '90';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(ax, ay);
        c.lineTo(x, y);
        c.stroke();
        this.circle(mix(ax, x, progress), mix(ay, y, progress), 3, colors[agent.letter]);
      }
    }
    c.restore();
  }

  draw(arena, selection, focus) {
    const c = this.ctx;
    this.tick = arena.tick;
    c.clearRect(0, 0, this.w, this.h);
    c.drawImage(this.sky, 0, 0, this.w, this.h);
    if (selection?.functions) this.routes(arena, selection);
    if (selection) this.highlight(selection);
    for (const s of arena.sites) {
      if (s.owner) continue;
      if (s.void) this.vortex(s.void, this.tick / HZ);
      else if (s.balance) this.buildup(s, this.tick / HZ);
    }
    for (const a of arena.agents) this.trail(a);
    const recent = arena.events.filter((e) => this.tick - e.tick < HZ);
    for (const e of recent) this.effect(e);
    for (const a of arena.agents) {
      c.globalAlpha = selection?.functions && a !== selection && !selection.voters.includes(a.id) ? 0.38 : 1;
      this.ship(a, arena.personalSite(a).void);
    }
    c.globalAlpha = 1;
    // One floating total per void prevents overlapping damage text in a swarm.
    const hits = new Map();
    for (const e of recent) {
      if (e.change && this.tick - e.tick < 0.7 * HZ) {
        const key = e.id + '-' + (e.change > 0 ? 'harm' : e.critical);
        const prior = hits.get(key);
        hits.set(key, { ...e, change: e.change + (prior?.change || 0) });
      }
    }
    for (const e of hits.values()) {
      const [x, y] = this.pos(e);
      const harm = e.change > 0;
      const label = harm
        ? '+' + e.change
        : (e.result === 'specialty' ? 'MATCH ' : e.critical ? 'CRIT ' : '') + '−' + Math.abs(e.change);
      this.text(
        harm ? x + (x > this.w - 52 ? -1 : 1) * 44 * this.scale : x,
        y - (harm ? 0.65 : e.critical ? -1 : 1) * (44 + (this.tick - e.tick) * 0.8) * this.scale,
        label,
        harm ? '#ff9b72' : e.critical ? '#fff' : colors[e.need],
        e.critical ? 14 : 12,
      );
    }
    if (focus) {
      const [x, y] = this.pos(focus);
      c.save();
      c.setLineDash([6, 5]);
      this.circle(
        x,
        y,
        (focus.void ? 44 : 23) * this.scale,
        selection ? '#e8ffff' : '#e8ffff77',
        selection ? 1.6 : 1,
      );
      c.restore();
    }
  }
}
