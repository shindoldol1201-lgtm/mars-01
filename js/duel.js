// duel.js : 일대일 결투 규칙 (시험: Cret-01 만). 회피와 반격, 자세 막대와 마무리 일격, 체력 절반에서 바뀌는 모습·기술·음악
LOOK.lava = ['{ float a_=vn(vO.xy*1.5+vO.z*1.1),b_=vn(vO.zy*1.7-vO.x*.9+7.),k_=1.-smoothstep(.02,.1,abs(a_-b_)); float p_=.72+.28*sin(uTime*2.6+vO.y*.8); col=mix(col*vec3(.62,.55,.58),vec3(.98,.47,.2),k_*p_); col=mix(col,vec3(1.,.83,.5),smoothstep(.75,1.,k_)*p_*.8); }', ''];
LOOK.blaze = ['{ float n_=vn(vec2(vO.x*2.+vO.z*2.,vO.y*1.6-uTime*2.4)); col=mix(vec3(.86,.33,.16),vec3(1.,.72,.34),smoothstep(.3,.62,n_)); col=mix(col,vec3(1.,.94,.76),smoothstep(.66,.84,n_)); }', ''];
const heatMat = lookMat;
// 변신 전(배우는 구간)과 변신 뒤(제대로 겨루는 구간). iv: 무적 시간, cue: 맞기 몇 초 전에 번쩍이나, gap: 공격 사이 쉬는 시간, trk: 치켜든 칼이 따라오는 빠르기, stop: 따라오기를 멈추는 때
const DUEL = [{ iv: .6, cue: .52, hurt: .8, gap: 1.35, trk: .55, stop: .85 }, { iv: .5, cue: .42, hurt: 1.3, gap: .5, trk: 1.5, stop: .55 }];
const Duel = {
  rt: 9, cd: 0, cnt: 0, slow: 0, pf: 0, fin: null, re: 0, d: new V3(), p0: new V3(), T: .5,
  on() { const e = G.boss; return !!(e && e.n === 'cret' && Boss.on && !e.die); },
  reset() { this.rt = 9; this.cnt = this.slow = this.pf = 0; if (this.fin) { this.fin = null; P.vel.set(0, 0, 0); } },

  // ══ 회피 ══
  get lv() { return DUEL[G.boss && G.boss.p2 ? 1 : 0]; },
  roll() {
    if (this.on() && this.cd > 0 && this.cd < .3) { this.buf = this.cd + .05; return; } if (!this.on() || G.state !== 'play' || P.dead || G.tr || G.talk || G.cine || this.fin || Ride.on || this.cd > 0) return; if (G.energy < .06) return void Snd.tone(150, .08, 'square', .04);
    if (inp.mag > .1) this.d.set(inp.x, 0, inp.z).normalize(); else this.d.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)); this.rt = 0; this.pf = 0; this.cd = .85; this.buf = 0; if (this.ht < .35 && !G.boss.p2) this.say('조금 늦었어요', .8); this.p0.copy(P.pos); G.energy = Math.max(0, G.energy - .15); Snd.noise(.28, 500, .22, 0, 'bandpass', 2200); FX.dust(P.pos.x, P.pos.y + .1, P.pos.z, G.dustC(), 9, 5, P.v ? .6 : .32);
  },
  safe() { return this.rt < this.lv.iv; },
  // 맞는 순간 불린다. 피하고 있었으면 참
  evade(plain) { if (this.fin) return true; if (!this.on()) return false; if (!this.safe()) { this.ht = 0; if (this.rt < 1.1 && !plain && !this.nb && !G.boss.p2) this.say('조금 빨랐어요', .8); return false; } if (!plain && !this.nb) this.perfect(); return true; },
  perfect() {
    if (this.pf) return; this.pf = 1; this.cnt = 3; this.slow = Net.on ? 0 : .7; Boss.sag(G.boss, G.boss.max * .1); const y = P.pos.y + 1.2; FX.add('r', P.pos.x, y, P.pos.z, 0, 0, 0, 1.2, .45, '#ffe2a0', { grow: 2.6 }); FX.spark(_k0.set(P.pos.x, y, P.pos.z), 22, '#ffe2a0', 12);
    Snd.tone(1320, .5, 'triangle', .13, 0, 1.5, true); Snd.tone(660, .7, 'sine', .12, 0, .5, true); this.say('완벽한 회피! 지금 쏘세요', 1.6);
  },
  say(t, T) { $('ctr').textContent = t; this.ct = T; },
  // 걷는 중 구르기: 속도를 잡고, 몸을 한 바퀴 굴린다
  push() { const u = this.rt / this.T; if (u >= 1) return; const s = 19 * (1 - u * .62); P.vel.x = this.d.x * s; P.vel.z = this.d.z * s; P.yaw = Math.atan2(this.d.x, this.d.z); },
  pose(u0) { const u = u0 ?? this.rt / this.T; if (u >= 1 || u < 0) return; const g = P.g, a = sstep(0, 1, u) * TAU, h = .85, s = Math.sin(a), c = Math.cos(a), k = Math.sin(u * Math.PI); g.rotation.order = 'YXZ'; g.rotation.x = a; g.position.set(P.pos.x - Math.sin(P.yaw) * s * h, P.pos.y + h - c * h - k * .25 + .12 * k, P.pos.z - Math.cos(P.yaw) * s * h); },
  // 탈것 옆으로 밀기
  dash(v, dt) { const T = .36, u = this.rt / T; if (u >= 1) return; const x = v.vel.x, y = v.vel.y, z = v.vel.z, s = 46 * (1 - u * .7); v.vel.set(this.d.x * s, 0, this.d.z * s); moveSolid(v, dt); v.vel.set(x, y, z); const r = Math.sin(v.yaw) * this.d.z - Math.cos(v.yaw) * this.d.x; v.bank = damp(v.bank, clamp(-r, -1, 1) * -.55, 12, dt); if (Math.random() < dt * 60) FX.add('b', v.pos.x, v.pos.y + .5, v.pos.z, -this.d.x * 12, rand(0, 2), -this.d.z * 12, .3, .25, '#bfe5dc', { grow: .3 }); },

  // ══ 자세 막대 ══
  struck(e, at, dmg, m, core) { if (this.cnt > 0) { this.cnt = 0; m *= 2.5; const p = at || e.c; FX.star(p, 7, '#ffd98a'); FX.boom(p, 2.6); Snd.boom(.9); Snd.punch(2); G.hs = .09; G.shake = Math.max(G.shake, .6); this.say('반격!', .9); Boss.sag(e, e.max * .24); } Boss.sag(e, dmg * m * (core ? 3 : 1.3)); return m; },
  boss(e, dt) {
    if (!BNet.fol()) { e.pt = (e.pt || 0) + dt; if (e.pt > 2.5 && !(e.stg > 0)) e.po = Math.max(0, (e.po || 0) - dt * (.02 + .045 * e.hp / e.max)); if (!e.p2 && e.hp < e.max * .5 && !e.act && !(e.wake > 0)) { e.core = null; e.act = { n: 'rage', t: 0, k: 0, ...Boss.a_rage(e) }; } }
    else if (!e.p2 && e.hp < e.max * .49 && !(e.act && e.act.n === 'rage') && (e.pw = (e.pw || 0) + dt) > 4) this.ignite(e);
    this.track(e, dt);
    if (e.p2) { const w = e.g.p.weapon, t = this.tip(e); if (Math.random() < dt * 40) { w.localToWorld(_k0.copy(t).multiplyScalar(rand(.3, 1))); FX.add('b', _k0.x, _k0.y, _k0.z, rand(-1, 1), rand(3, 7), rand(-1, 1), rand(.5, 1.1), rand(.3, .6), pick(['#f0a050', '#e87a3a', '#ffd48a']), { grow: .3 }); } if (Math.random() < dt * 12) { const h = pick(e.hs); FX.add('b', h.p.x + rand(-h.r, h.r), h.p.y, h.p.z + rand(-h.r, h.r), rand(-1, 1), rand(4, 8), rand(-1, 1), rand(.15, .35), rand(.8, 1.5), '#ffb765', { grow: .4 }); } }
  },
  // 칼을 치켜든 동안 상대를 따라 돈다. 마지막 순간에는 멈추므로, 일찍 걷기보다 번쩍일 때 피해야 한다
  track(e, dt) {
    const b = this.bp ||= new V3().copy(BT.pos), bv = this.bv ||= new V3(); if (dt > 0) { _k0.copy(BT.pos).sub(b).divideScalar(dt); if (_k0.lengthSq() < 6400) bv.lerp(_k0, Math.min(1, dt * 6)); else bv.set(0, 0, 0); b.copy(BT.pos); }
    const a = e.act; if (!a || !a.m || a.n !== 'slam' && a.n !== 'flame') return; const L = Boss.mk.filter(q => q.k === 1 && q.fn && !q.fire), c = L[a.n === 'flame' ? 2 : 0]; if (!c || a.n === 'flame' && L.length < 5 || c.t > c.T - this.lv.stop) return;
    const k_ = e.p2 ? (c.T - c.t) * .85 : 0, d = clamp(angDiff(Math.atan2(BT.pos.x + bv.x * k_ - c.x, BT.pos.z + bv.z * k_ - c.z), c.yaw), -this.lv.trk * dt, this.lv.trk * dt), s = Math.sin(d), k = Math.cos(d); e.yaw += d; for (const q of L) { const x = q.x - e.pos.x, z = q.z - e.pos.z; q.x = e.pos.x + x * k + z * s; q.z = e.pos.z + z * k - x * s; q.yaw += d; q.m.position.x = q.x + Math.sin(q.yaw) * q.l / 2; q.m.position.z = q.z + Math.cos(q.yaw) * q.l / 2; q.m.rotation.y = q.yaw; }
  },
  // 칼끝 자리 (모델 좌표)
  tip(e) { return e.tip ||= (() => { const g = e.g.p.weapon.geometry; g.computeBoundingBox(); const b = g.boundingBox, o = new V3(); for (const k of 'xyz') o[k] = (b.min[k] + b.max[k]) / 2; const k = ['x', 'y', 'z'].reduce((a, c) => b.max[c] - b.min[c] > b.max[a] - b.min[a] ? c : a); o[k] = Math.abs(b.max[k]) > Math.abs(b.min[k]) ? b.max[k] : b.min[k]; return o; })(); },
  // 가만히 있으면 몇 초 뒤에 맞는가 (안 맞으면 9). 휘두르기와 퍼지는 고리는 내 자리에 닿는 순간으로 잰다
  soon(e) {
    let m = 9; const a = e.act, arc = (q, left) => { const full = q.a > 3.1, an = angDiff(Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z), q.yaw), u = full ? (((an + .75) % TAU + TAU) % TAU) / TAU : Math.max(0, an + .9) / 2.7, t = left + u * (full ? .85 : .45); if (t > -.02) m = Math.min(m, t); };
    for (const q of Boss.mk) {
      if (q.k === 3) { const v = q.r / q.T, d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z) - 1.6 - (P.v ? P.v.d.r * .5 : 0), t = d / v - q.t; if (!q.h && d < q.r && t > -.02 && P.pos.y - q.y < 1.1) m = Math.min(m, t); continue; }
      if (!q.fn || q.fire) continue; if (q.k === 2) { if (a) a.mq = q; if (Boss.hit0(q, 13)) arc(q, q.T - q.t); } else if (Boss.hit0(q, 26)) m = Math.min(m, q.T - q.t);
    }
    if (a && a.n === 'sweep' && a.go && !a.h && a.mq && Boss.hit0(a.mq, 13)) arc(a.mq, a.go - a.t); return m;
  },
  // 지금 피하라는 신호: 줄어드는 고리가 닫히는 순간 칼끝이 번쩍이고 소리가 난다
  cue(e, dt) {
    const L = this.lv, t = this.tth = this.fin || P.dead ? 9 : this.soon(e), el = $('dge'), show = t < L.cue + .75 && !(this.rt < L.iv); if (t > L.cue + .1) this.cu = 0;
    if (t <= L.cue && !this.cu) { this.cu = 1; const a = e.act && e.act.n; if (!(this.gt > 0)) { this.gt = .3; if (a === 'slam' || a === 'sweep' || a === 'flame' || a === 'stomp') { const p = a === 'stomp' ? _k0.copy(e.hs[11].p) : e.g.p.weapon.localToWorld(_k0.copy(this.tip(e))), cp = R.cam.position; if (a !== 'stomp' && e.hs[8].p.distanceTo(cp) < p.distanceTo(cp)) p.copy(e.hs[8].p); p.lerp(cp, .12); const z = clamp(p.distanceTo(cp) / 5, 5, 16); FX.star(p, z, '#fff1c4'); FX.star(p, z * .55, '#ffb765'); } Snd.tone(1760, .3, 'triangle', .13, 0, 1.35, true); Snd.tone(2640, .18, 'sine', .07); } }
    if (show) { const [x, y] = proj(_k0.set(P.pos.x, P.pos.y + (P.v ? .8 : 1), P.pos.z)), k = Math.max(0, (t - L.cue) / .75); el.style.transform = `translate(${x}px,${y}px)`; el.firstElementChild.style.transform = `scale(${1 + k * 1.5})`; el.classList.toggle('now', t <= L.cue); } el.classList.toggle('on', show); if (I.touch) $('bRoll').classList.toggle('now', show && t <= L.cue);
  },

  // ══ 마무리 일격 ══
  cand() {
    if (this.fin) return null; const e = G.boss; if (this.on() && e.fin && e.act && e.act.n === 'stun' && e.act.t < 5.9 && !(P.v && P.v.d.fly && P.v.air > 6) && Boss.gap(e, P.pos) < 17 + (P.v ? P.v.d.r : 0)) return [new V3(P.pos.x, P.pos.y + 2.4, P.pos.z).lerp(_v.copy(e.pos).setY(P.pos.y + 6), .4), '마무리 일격', () => this.finish(), ''];
    const s = this.sw; if (s && s.visible && !P.dead && Math.hypot(P.pos.x - s.position.x, P.pos.z - s.position.z) < 9) return [_v.copy(s.position).setY(s.position.y + 4).clone(), '다시 싸우기', () => { this.re = 'cret'; Snd.lever(); G.shake = .5; toast('고철 더미가 다시 움직입니다', 3); }, 'Cret-01']; return null;
  },
  finish() { const e = G.boss; e.fin = 0; const v = P.v; if (v) { if (v.d.bot) Fight.stop(); dismount(true); } const h = e.hs[2], d = _k0.set(P.pos.x - h.p.x, 0, P.pos.z - h.p.z).normalize(), to = new V3(h.p.x + d.x * (h.r + 2.4), h.p.y + 1, h.p.z + d.z * (h.r + 2.4)); this.rt = 9; e.act.t = Math.min(e.act.t, 2.5); this.fin = { t: 0, e, v, a: P.pos.clone(), to, y: Math.atan2(-d.x, -d.z), h: 0 }; cam.idle = 0; Snd.jet(); Snd.noise(.6, 400, .3, 0, 'bandpass', 1800); },
  fly(dt) {
    const f = this.fin, e = f.e; f.t += dt; const t = f.t, A = .5, B = .95, C = 1.65; P.yaw = f.y; P.vel.set(0, 0, 0); P.ground = false; let fl = -1; cam.yaw += angDiff(f.y + .5, cam.yaw) * (1 - Math.exp(-5 * dt)); cam.pitch = damp(cam.pitch, .06, 4, dt);
    if (t < A) { const u = sstep(0, 1, t / A); P.pos.lerpVectors(f.a, f.to, u); P.pos.y += Math.sin(u * Math.PI) * 5; for (let i = 0; i < 2; i++) FX.add('b', P.pos.x, P.pos.y + .6, P.pos.z, rand(-1, 1), -7, rand(-1, 1), .25, .3, '#f3c283', { grow: .3 }); }
    else if (t < B) { P.pos.copy(f.to); P.pos.y += Math.sin((t - A) * 5) * .2; const a = rand(TAU), r = 3; FX.add('b', P.pos.x + Math.sin(f.y) * 1.2 + Math.cos(a) * r, P.pos.y + 1.2 + Math.sin(a) * r, P.pos.z + Math.cos(f.y) * 1.2, -Math.cos(a) * 11, -Math.sin(a) * 11, 0, .16, .26, '#ffe2a0', { grow: .2, drag: 0 }); if (!f.c) { f.c = 1; Snd.tone(220, .45, 'sawtooth', .07, 0, 4); } }
    else { if (!f.h) { f.h = 1; this.blow(e); } const u = Math.min(1, (t - B) / (C - B)); P.pos.lerpVectors(f.to, f.a, u); P.pos.y += Math.sin(u * Math.PI) * 4; fl = 1 - u; }
    P.aimT = 0; P.g.position.copy(P.pos); P.g.rotation.set(0, P.yaw, 0); posePlayer(dt, 'foot', 0); if (fl > 0) this.pose(fl);
    if (t >= C) { this.fin = null; P.pos.copy(f.a); P.pos.y = Math.max(P.pos.y, fY(P.pos.x, P.pos.z)); P.hurtT = Math.max(P.hurtT, 0); if (f.v && !P.dead && f.v.own) mount(f.v); this.rt = .12; this.pf = 1; }
  },
  blow(e) {
    if (e.dead || e.die) return; const p = e.hs[2].p.clone(), d = e.max * .12 / (Net.on ? Math.max(1, BNet.n) : 1); FX.boom(p, 4.6, true); FX.star(p, 14, '#fff1c4'); FX.spark(p, 40, '#ffd592', 22); Snd.boom(1.6); Snd.punch(2); G.shake = 1.3; G.hs = .2; const w = $('flash'); w.classList.remove('on'); void w.offsetWidth; w.classList.add('on'); this.say('마무리 일격', 1.4);
    if (e.act && e.act.n === 'stun') { e.act.end = e.act.t + 1.5; e.act.o = { ...e.act.o, bx: 1, hx: -.5, y: -4 }; e.act.r = 14; } G.tgt = e; G.tgtT = 2.5; e.fl = 1; if (Net.on && BNet.fol()) return BNet.hurt(e, d); if (e.hp - d <= 0) return Boss.fall(e); e.hp -= d;
  },

  // ══ 달아오른 고철: 체력 절반 ══
  warm(e) { e.hm = [heatMat('lava'), heatMat('blaze')]; e.hm[1].uniforms.uFlash = e.hm[0].uniforms.uFlash; e.hw = e.hm.map(m => { const q = new THREE.Mesh(e.g.p.weapon.geometry, m); q.scale.setScalar(.002); q.frustumCulled = false; e.g.add(q); return q; }); },
  ignite(e) { if (e.p2) return; e.p2 = 1; if (!e.hm) this.warm(e); for (const q of e.hw) q.removeFromParent(); const [a, b] = e.hm; e.g.traverse(o => { if (o.isMesh && o.material === e.mat) o.material = o === e.g.p.weapon ? b : a; }); e.mat.dispose(); e.mat = a; if (Snd.c) Snd.nt = Snd.c.currentTime + .1; },
  // 떨어져 나가는 장갑
  shed(e) { for (let i = 0; i < 12; i++) { const h = e.hs[i % e.hs.length], a = rand(TAU), r = rand(18, 40), m = mesh(GEO[pick(['wreck.body', 'barrier.body', 'scrap.body'])], MAT.std), x = e.pos.x + Math.sin(a) * r, z = e.pos.z + Math.cos(a) * r; m.scale.setScalar(rand(.8, 1.5)); m.position.copy(h.p); G.scene.add(m); Boss.fall_.push({ m, t: 0, T: rand(.8, 1.3), a: h.p.clone(), b: new V3(x, Boss.floor(e), z), up: rand(8, 16), spin: rand(4, 9), stay: 2.5 }); } },

  // ══ 매 장면 ══
  tick(dt) {
    this.rt += dt; this.cd -= dt; this.ht = (this.ht ?? 9) + dt; if (this.buf > 0 && (this.buf -= dt, this.cd <= 0)) this.roll(); this.gt = (this.gt || 0) - dt; if (this.cnt > 0) this.cnt -= dt; this.ct = (this.ct || 0) - dt; const on = this.on(), e = G.boss; if (on !== this.o_) { this.o_ = on; document.body.classList.toggle('duel', on); $('boss').classList.toggle('pos', on); if (!on) { this.cnt = this.slow = 0; } }
    $('ctr').classList.toggle('on', this.ct > 0); $('ret').classList.toggle('ctr', this.cnt > 0);
    if (!on) $('dge').classList.remove('on'); if (on) { this.cue(e, dt); const br = e.stg > 0 && e.act && e.act.n === 'stun'; $('bossP').style.transform = `scaleX(${br ? 1 : clamp(e.po || 0, 0, 1)})`; $('boss').classList.toggle('brk', !!br || e.po > .8); }
    // 이긴 자리에 꽂힌 칼: 다시 싸울 수 있다
    const c = BARS.cret, D = Math.hypot(c.x - P.pos.x, c.z - P.pos.z), v = !Net.on && !IN && D < 600 && !Boss.on && this.re !== 'cret' && (G.bs || []).includes('cret'); if (this.re && (D > 900 || Net.on)) this.re = 0;
    if (v && !this.sw) { const s = this.sw = new THREE.Group(), m = mesh(GEO['cret.weapon'], MAT.std), t = this.tip({ g: { p: { weapon: m } } }), q = new THREE.Quaternion().setFromUnitVectors(t.clone().normalize(), new V3(.14, -.98, .1).normalize()); m.quaternion.copy(q); m.scale.setScalar(3.1); m.position.y = t.length() * 3.1 * .72; s.add(m); s.position.set(c.x, gY(c.x, c.z + 46), c.z + 46); G.scene.add(s); }
    if (this.sw) { this.sw.visible = v; if (v) { const s = this.sw.position, x = P.pos.x - s.x, z = P.pos.z - s.z, d = Math.hypot(x, z) || .01, r = 2.2 + (P.v ? P.v.d.r * .8 : .4); if (d < r && !P.dead) Boss.move(s.x + x / d * r, s.z + z / d * r, x / d, z / d); } }
  },

  // ══ 음악: 무거운 북에서, 달아오르면 빠른 박자로 ══
  music(S) {
    const p2 = G.boss.p2, b = p2 ? 1.82 : 2.5, s = b / 16, t = S.nt, n = this.br = (this.br || 0) + 1, hz = k => 440 * 2 ** ((k - 69) / 12), R_ = (p2 ? [38, 41, 34, 33] : [38, 38, 34, 33])[n & 3], th = R_ === 38 || R_ === 41 && 0 ? 15 : 16; S.nt += b;
    for (const i of p2 ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 3, 6, 10]) { S.tone(i ? 78 : 92, .24, 'sine', i ? .2 : .3, t + i * s, .42); S.noise(.07, 220, .1, t + i * s); } for (const i of [4, 12]) S.noise(.17, p2 ? 2100 : 1500, .11, t + i * s, 'bandpass'); if (p2) for (let i = 1; i < 16; i += 2) S.noise(.04, 6500, .025, t + i * s, 'highpass');
    for (let i = 0; i < 16; i += p2 ? 1 : 2) { if (i % 4 === 3) continue; S.tone(hz(R_ + (i % 8 === 6 ? 12 : 0)), s * 1.6, 'triangle', .11, t + i * s); S.tone(hz(R_ + 12), s * .9, 'sawtooth', .014, t + i * s); }
    for (const i of p2 ? [0, 6, 12] : [0]) for (const q of [12, 12 + th - 12 + 12, 19]) S.tone(hz(R_ + q), p2 ? .4 : b * .85, 'sawtooth', .013, t + i * s, 0, true);
    if (p2 || n & 1) (p2 ? [[74, 77, 76, 74], [72, 77, 81, 77], [74, 70, 74, 77], [73, 76, 79, 76]] : [[62, 65, 69, 65], [62, 60, 57, 60], [58, 62, 65, 62], [57, 61, 64, 61]])[n & 3].forEach((k, i) => S.tone(hz(k), s * 3.4, 'triangle', .055, t + i * 4 * s, 0, true)); if (!p2 && (n & 1) === 0) S.tone(610, .9, 'square', .012, t + 8 * s, .97, true);
  },
};
// ── 보스 쪽에 끼워 넣기: Cret-01 이 아니면 원래대로 ──
{
  const o = { mod: Boss.mod, sag: Boss.sag, stagger: Boss.stagger, tick: Boss.tick, go: Boss.go, hurt: Boss.hurt, hit: Boss.hit, begin: Boss.begin, end: Boss.end, won: Boss.won, push: Boss.push, has: Boss.has }, C = e => e && e.n === 'cret'; Boss.hit0 = o.hit;
  Boss.mod = function (e, at, dmg) { if (!C(e) || !Boss.on) return o.mod.call(this, e, at, dmg); Duel.mute = 1; Duel.ch = 0; const m = o.mod.call(this, e, at, dmg); Duel.mute = 0; return Duel.struck(e, at, dmg, m, Duel.ch); };
  Boss.sag = function (e, v) { if (!C(e)) return o.sag.call(this, e, v); if (Duel.mute) return void (Duel.ch = 1); if (BNet.fol()) return void (BNet.sg += v); if (e.stg > 0 || e.shield || e.die) return; e.po = (e.po || 0) + v / e.max; e.pt = 0; if (e.po >= 1) this.stagger(e); };
  Boss.stagger = function (e) { o.stagger.call(this, e); if (!C(e)) return; e.po = 0; e.fin = 1; e.stg = 6.6; const a = e.act; a.cd = 1.3; a.f = (a, dt) => { e.jy = damp(e.jy || 0, 0, 9, dt); if (a.t < (a.end || 6.4)) return 0; e.fin = 0; e.stg = 0; e.jy = 0; return 1; }; toast(I.touch ? '자세가 무너졌습니다!' : '자세가 무너졌습니다! 가까이 가서 F', 3); Snd.tone(196, .9, 'triangle', .2, 0, .5, true); Snd.tone(1480, .6, 'triangle', .1, 0, .6, true); };
  Boss.tick = function (e, dt) { const r = o.tick.call(this, e, dt); if (C(e) && Boss.on && !e.die) Duel.boss(e, dt); return r; };
  Boss.go = function (e, L) { return o.go.call(this, e, C(e) && e.p2 ? [...L, 'flame', 'flame'] : L); };
  Boss.pace = e => C(e) ? Duel.lv.gap : 1;
  Boss.hurt = function (e, d, ...a) { if (C(e) && !P.dead && Duel.evade()) return; return o.hurt.call(this, e, C(e) ? d * Duel.lv.hurt : d, ...a); };
  // 표시 안에서 굴러 나온 것도 완벽한 회피로 친다
  Boss.hit = function (q, h) { const r = o.hit.call(this, q, h); if (!r && q.k !== 2 && !q.fire && !P.dead && !Duel.pf && Duel.rt < .5 && Duel.on()) { _k1.copy(P.pos); P.pos.copy(Duel.p0); const w = o.hit.call(this, q, h); P.pos.copy(_k1); if (w) Duel.perfect(); } return r; };
  Boss.begin = function (e, b, fol) { o.begin.call(this, e, b, fol); if (!C(e)) return; Duel.reset(); e.po = 0; Duel.warm(e); if (Snd.c) Snd.nt = Math.min(Snd.nt, Snd.c.currentTime + .3); G.say('RATTY-11', I.touch ? '고리가 닫히고 번쩍일 때 회피 버튼! 그다음 한 발이 훨씬 세져요.' : '고리가 닫히고 번쩍일 때 E로 피하세요! 그다음 한 발이 훨씬 세져요.', 5); };
  Boss.end = function () { Duel.reset(); return o.end.call(this); };
  Boss.won = function (e) { const again = C(e) && Duel.re; Duel.re = 0; o.won.call(this, e); if (again) { G.scrap = Math.max(0, (G.scrap || 0) - 60); banner('Cret-01 격파', '다시 이겼습니다 · 고철 20'); save(); } };
  Boss.push = function (e) { if (!Duel.fin) return o.push.call(this, e); };
  Boss.has = n => !(Duel.re === n && !Net.on) && o.has(n);
  BACT.push('rage', 'flame');
}
Boss.a_rage = function (e) {
  return { cd: 1.1, o: { y: -3, bx: .75, hx: .6, tL: -1.3, sL: 1.4, tR: -.2, sR: 1.4, aLx: -.9, aRx: -.8, fR: -.3, w: 1.2 }, r: 4, f: (a, dt) => {
    e.shield = 1; e.core = null; if (a.t < 1.5) { if (Math.random() < dt * 70) { const h = pick(e.hs), q = rand(TAU), r = rand(10, 20); FX.add('b', h.p.x + Math.cos(q) * r, h.p.y + rand(-3, 6), h.p.z + Math.sin(q) * r, -Math.cos(q) * r * 2, 0, -Math.sin(q) * r * 2, rand(.2, .5), .45, '#f0a050', { grow: .3, drag: 0 }); } G.shake = Math.max(G.shake, .15 + a.t * .12); return 0; }
    if (!a.k) { a.k = 1; Duel.ignite(e); Duel.shed(e); a.o = { bx: -.4, hx: -.55, aLx: -.9, aLz: 1.1, aRx: -1.7, aRz: -.8, w: -.3, y: -.5 }; a.r = 13; this.roar(e, 1.4); Snd.boom(1.6); G.hs = .14; G.shake = 1.4; bfx(e.hs[0].p, 6, true); FX.spark(e.hs[0].p, 46, '#ffb765', 26); banner('달아오른 고철', 'Cret-01'); G.say('RATTY-11', '장갑을 벗어 던졌어요! 칼에 불이 붙었어요, 불길 사이로 피하세요!', 4); this.ring(e, e.pos.x, e.pos.z, 90, 36, 8, '#d8743c'); }
    if (a.t > 3.4) { e.shield = 0; return 1; } return 0;
  } };
};
// 불꽃 가르기: 내려친 자리에서 불길 다섯 줄이 뻗어 나가 한동안 탄다. 줄 사이가 안전하다
Boss.a_flame = function (e) {
  const T = 1.45, wind = { aRx: -2.95, aRz: -.05, fR: -.35, w: -.25, bx: -.38, hx: -.2, aLx: -2.5, tL: -.4, sL: .35, y: -.4 }, blow = { aRx: -.9, fR: -.1, w: .93, bx: .5, y: -1, aLx: .5, tL: -.6, sL: .6, tR: .35 };
  return { cd: 1.5, o: wind, r: 4, f: (a, dt) => {
    if (!a.m) { const pa = Math.atan2(BT.pos.x - e.pos.x, BT.pos.z - e.pos.z) + .31; if (this.turn(e, dt, 1.6, e.pos.x + Math.sin(pa) * 9, e.pos.z + Math.cos(pa) * 9) < .08 || a.t > 1.1) { a.m = 1; a.t0 = a.t; const s = Math.sin(e.yaw), c = Math.cos(e.yaw), x = e.pos.x + s * 9 - c * 12, z = e.pos.z + c * 9 + s * 12; for (let j = -2; j <= 2; j++) this.mark(1, x, z, { yaw: e.yaw - .13 + j * .4, w: j ? 3.6 : 6, l: j ? 88 : 60, c: '#d8743c' }, T + Math.abs(j) * .16, q => { if (!j) this.land(e, q, 30); else { if (this.hit(q)) this.hurt(e, 20, q.x, q.z, 9); Snd.noise(.5, 700, .25, 0, 'bandpass', 200); G.shake = Math.max(G.shake, .5); } this.burn(e, q); }); } return 0; }
    const u = a.t - a.t0; if (Math.random() < dt * 60) { e.g.p.weapon.localToWorld(_k0.copy(Duel.tip(e)).multiplyScalar(rand(.4, 1))); FX.add('b', _k0.x, _k0.y, _k0.z, 0, rand(2, 6), 0, rand(.8, 1.6), .4, '#ffc070', { grow: .4 }); } if (u > T - .2 && a.o === wind) { a.o = blow; a.r = 17; Snd.swing(); } return u > T + 1.7 ? 1 : 0;
  } };
};
Boss.burn = function (e, o) {
  const q = this.mark(1, o.x, o.z, { yaw: o.yaw, w: o.w * .85, l: o.l, c: '#c85a2c' }, 3, null); q.fire = 1; q.ht = 0; const s = Math.sin(o.yaw), c = Math.cos(o.yaw);
  q.tick = (q, dt) => { const k = 1 - q.t / q.T; q.m.material.uniforms.uT.value = 1; q.ht -= dt; for (let i = 0; i < 2; i++) if (Math.random() < dt * 38 * k) { const l = rand(4, q.l) * Math.min(1, q.t * 4 + .2), w = rand(-q.w, q.w) * .8; FX.add('b', q.x + s * l + c * w, q.y + .3, q.z + c * l - s * w, rand(-1, 1), rand(5, 11) * (.4 + k * .6), rand(-1, 1), rand(.7, 1.6) * (.4 + k * .6), rand(.3, .55), pick(['#f0a050', '#e87a3a', '#ffd48a']), { grow: .3 }); } if (q.ht <= 0 && q.t > .35 && q.t < q.T - .3 && Boss.hit0(q, 3)) { q.ht = .6; if (!Duel.evade(1)) { Duel.nb = 1; hurtP(7 * BNet.pow(), _b3.set(q.x, P.pos.y, q.z), e); Duel.nb = 0; } } };
};
document.getElementById('bRoll').addEventListener('pointerdown', e => { e.preventDefault(); Duel.roll(); });
