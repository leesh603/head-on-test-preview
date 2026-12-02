// Special operation "공중질주": an air race through flag gates against an enemy ace.
// Threading a gate through its centre stacks a speed boost; missing a gate costs the
// stack and the gate has to be flown again. Slipstream behind the rival adds speed.
// Gates use the painted mission signal banner (mission-exit-signal.webp).

export const RACE_BALANCE = Object.freeze({
 gates: 12,
 spacing: [560, 760],  // px between gates
 width: 190,           // gate opening between the poles
 centre: 48,           // px off the centre line that still counts as a centre pass
 boost: .12,           // extra speed per stack
 stacks: 3,
 boostSeconds: 3,      // a stack set lasts this long after the last centre pass
 slipstream: .15,      // extra speed tucked behind the rival
 slipRange: 190, slipCone: .45,
 rivalSpeed: 1.16,     // × the pilot's base speed when the race starts
 limit: 80,            // s
 overshoot: 420        // px past a gate's line without passing it counts as a miss
});

const R = RACE_BALANCE;
const TURNS = [0, .6, .6, -.85, -.85, 0, 1.2, 0, -.7, .7, -.7, 0]; // rad of course bend before each gate
const flying = p => p && p.hp > 0 && p.status !== 'downed';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function buildRaceCourse(x, y, heading, rng) {
 const flip = rng() < .5 ? -1 : 1, gates = [];
 let a = heading, px = x, py = y;
 for (let i = 0; i < R.gates; i++) {
  a += TURNS[i % TURNS.length] * flip * (.85 + rng() * .3);
  const d = R.spacing[0] + rng() * (R.spacing[1] - R.spacing[0]);
  px += Math.cos(a) * d; py += Math.sin(a) * d;
  gates.push({x: px, y: py, a});
 }
 return gates;
}

export function startRaceOperation(battle, player, rng, addRival) {
 const gates = buildRaceCourse(player.x, player.y, player.a || 0, rng);
 const base = player.baseSpeed || player.speed || 160;
 battle.race = {gates, next: 0, stacks: 0, boostUntil: 0, misses: 0, centres: 0, finishedAt: null,
  rivalNext: 0, rivalFinishedAt: null, rivalSpeed: base * R.rivalSpeed, slip: false, last: null, lastSide: null};
 battle.raceRival = addRival?.({x: player.x - Math.sin(player.a || 0) * 70, y: player.y + Math.cos(player.a || 0) * 70, a: player.a || 0}) || null;
 return battle.race;
}

// Signed distance past gate i's line and the offset along it.
function gateFrame(g, p) {
 const dx = p.x - g.x, dy = p.y - g.y;
 return {past: dx * Math.cos(g.a) + dy * Math.sin(g.a), side: -dx * Math.sin(g.a) + dy * Math.cos(g.a)};
}

function advanceRival(race, rival, dt, now) {
 if (!rival || race.rivalNext >= race.gates.length) return;
 const g = race.gates[race.rivalNext];
 const want = Math.atan2(g.y - rival.y, g.x - rival.x);
 rival.a += Math.max(-3.2 * dt, Math.min(3.2 * dt, wrap(want - rival.a)));
 rival.x += Math.cos(rival.a) * race.rivalSpeed * dt;
 rival.y += Math.sin(rival.a) * race.rivalSpeed * dt;
 if (Math.hypot(g.x - rival.x, g.y - rival.y) < 60) {
  race.rivalNext++;
  if (race.rivalNext >= race.gates.length) race.rivalFinishedAt = now;
 }
}

// One tick. Returns 'succeeded', 'failed' or null.
export function tickRaceOperation(battle, pilots, dt, say = () => {}) {
 const race = battle.race;
 if (!race) return null;
 if (battle.downed) return 'failed';
 const flyers = pilots.filter(flying);
 if (!flyers.length) return null;
 const now = battle.elapsed, step = Math.max(0, Math.min(.1, dt));
 advanceRival(race, battle.raceRival, step, now);
 const lead = flyers[0];
 // Boost and slipstream: extra forward travel on top of the aircraft's own flight.
 const rival = battle.raceRival;
 race.slip = !!rival && race.rivalNext < race.gates.length && (() => {
  const dx = rival.x - lead.x, dy = rival.y - lead.y, d = Math.hypot(dx, dy);
  return d < R.slipRange && d > 40 && Math.abs(wrap(Math.atan2(dy, dx) - lead.a)) < R.slipCone && Math.abs(wrap(rival.a - lead.a)) < R.slipCone;
 })();
 if (now >= race.boostUntil) race.stacks = 0;
 const extra = (race.stacks * R.boost + (race.slip ? R.slipstream : 0)) * (lead.baseSpeed || lead.speed || 160);
 if (extra > 0) for (const p of flyers) {p.x += Math.cos(p.a) * extra * step; p.y += Math.sin(p.a) * extra * step;}
 // Gate crossing.
 const gate = race.gates[race.next];
 if (gate) {
  const f = gateFrame(gate, lead);
  const prev = race.lastFrame && race.lastFrame.gate === race.next ? race.lastFrame : null;
  race.lastFrame = {gate: race.next, ...f};
  if (prev && prev.past < 0 && f.past >= 0) {
   const off = Math.abs((prev.side + f.side) / 2);
   if (off <= R.width / 2) {
    race.next++;
    if (off <= R.centre) {race.centres++; race.stacks = Math.min(R.stacks, race.stacks + 1); race.boostUntil = now + R.boostSeconds; race.last = {kind: 'centre', at: now};}
    else race.last = {kind: 'pass', at: now};
    if (race.next >= race.gates.length) {race.finishedAt = now; return 'succeeded';}
   } else miss(race, now, say);
  } else if (f.past > R.overshoot && (!race.missAt || now - race.missAt > 3)) miss(race, now, say);
 }
 if (now >= R.limit) return 'failed';
 return null;
}

function miss(race, now, say) {
 race.misses++; race.stacks = 0; race.boostUntil = 0; race.missAt = now; race.last = {kind: 'miss', at: now};
 say('관문을 놓쳤습니다 · 돌아가서 통과하세요');
}

// Gold: ahead of the rival. Silver: within 15% of a par time (course length at the
// pilot's base speed). Bronze: finished.
export function raceGrade(race, baseSpeed = 160) {
 if (race.finishedAt == null) return 0;
 if (race.rivalFinishedAt == null || race.finishedAt < race.rivalFinishedAt) return 3;
 const length = race.gates.reduce((sum, g, i, all) => sum + (i ? Math.hypot(g.x - all[i - 1].x, g.y - all[i - 1].y) : 0), 0);
 return race.finishedAt <= 1.15 * length / Math.max(1, baseSpeed) ? 2 : 1;
}
export const RACE_SPEED_REWARD = Object.freeze({3: .08, 2: .06, 1: .04});

// Reward: a permanent max-speed increase for the run, outside the upgrade caps.
// Granted between frames: endRevisionFrame restores the frame's saved speeds, so a
// change made inside update() would be undone.
export function queueRaceSpeed(p, amount) {
 if (!p || !(amount > 0)) return 0;
 p.pendingRaceSpeed = (p.pendingRaceSpeed || 0) + amount;
 return amount;
}
export function installRaceSpeed(Game) {
 if (Game.prototype.__raceSpeed) return;
 Game.prototype.__raceSpeed = true;
 const end = Game.prototype.endRevisionFrame;
 Game.prototype.endRevisionFrame = function (...args) {
  const result = end.apply(this, args);
  if (this.pendingRaceSpeed > 0) {const amount = this.pendingRaceSpeed; delete this.pendingRaceSpeed; grantRaceSpeed(this, amount);}
  return result;
 };
}
export function grantRaceSpeed(p, amount) {
 if (!p || !(amount > 0)) return 0;
 p.enemyCruiseReference ??= p.baseSpeed ?? p.speed;
 p.speed *= 1 + amount;
 if (p.baseSpeed) p.baseSpeed *= 1 + amount;
 p.raceSpeedBonus = (p.raceSpeedBonus || 0) + amount;
 return amount;
}

export function raceSnapshot(battle) {
 const r = battle.race;
 if (!r) return null;
 return {gates: r.gates, next: r.next, stacks: r.stacks, slip: r.slip, misses: r.misses, last: r.last,
  rivalNext: r.rivalNext, finishedAt: r.finishedAt};
}

export function raceOperationCard(battle, en = false) {
 const r = battle.race;
 if (!r) return null;
 const recent = r.last && battle.elapsed - r.last.at < .8 ? r.last.kind : null;
 const dots = Array.from({length: R.stacks}, (_, i) => i < r.stacks ? '●' : '○').join('');
 const head = recent === 'centre' ? (en ? 'Centre! ' : '정중앙! ') : recent === 'miss' ? (en ? 'Missed! ' : '놓침! ') : r.slip ? (en ? 'Slipstream ' : '후류 ') : '';
 const objective = `${head}${en ? 'Gate' : '관문'} ${Math.min(r.next + 1, R.gates)}/${R.gates} · ${en ? 'Boost' : '가속'} ${dots}`;
 const lead = r.next - r.rivalNext;
 const left = Math.max(0, Math.ceil(R.limit - battle.elapsed));
 const meta = [`${(battle.elapsed).toFixed(1)}${en ? ' s' : '초'}`,
  lead > 0 ? (en ? `Ahead of rival by ${lead}` : `라이벌보다 ${lead}관문 앞`) : lead < 0 ? (en ? `Rival ahead by ${-lead}` : `라이벌이 ${-lead}관문 앞`) : (en ? 'Level with rival' : '라이벌과 나란히'),
  left <= 15 ? (en ? `${left} s left` : `${left}초 남음`) : null].filter(Boolean).join(' · ');
 return {title: en ? 'AIR RACE' : '공중질주', objective, meta, urgent: recent === 'miss'};
}

// Banners across the next three gates (the current one solid), plus a line to the next.
let banner;
function bannerImage() {
 if (!banner && typeof Image !== 'undefined') {banner = new Image(); banner.decoding = 'async'; banner.src = new URL('./mission-exit-signal.webp', import.meta.url).href;}
 return banner?.naturalWidth ? banner : null;
}
export function drawRaceOverlay(ctx, snapshot, toScreen, zoom, player) {
 if (!snapshot) return;
 const img = bannerImage();
 ctx.save();
 for (let i = snapshot.next; i < Math.min(snapshot.gates.length, snapshot.next + 3); i++) {
  const g = snapshot.gates[i], s = toScreen(g.x, g.y), w = R.width * zoom;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(g.a + Math.PI / 2);
  ctx.globalAlpha = i === snapshot.next ? 1 : .45;
  if (img) {const h = w * img.naturalHeight / img.naturalWidth * .42; ctx.drawImage(img, -w / 2, -h / 2, w, h);}
  if (i === snapshot.next) {ctx.strokeStyle = 'rgba(232,195,90,.9)'; ctx.lineWidth = 2 * zoom; ctx.setLineDash([6 * zoom, 6 * zoom]); ctx.beginPath(); ctx.moveTo(-R.centre * zoom, 0); ctx.lineTo(R.centre * zoom, 0); ctx.stroke();}
  ctx.restore();
 }
 const g = snapshot.gates[snapshot.next];
 if (g && player) {
  const a = toScreen(player.x, player.y), b = toScreen(g.x, g.y);
  ctx.globalAlpha = .35; ctx.strokeStyle = '#e8c35a'; ctx.lineWidth = 1.5 * zoom; ctx.setLineDash([4 * zoom, 10 * zoom]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
 }
 ctx.restore();
}
