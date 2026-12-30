// duel.js : 일대일 결투 규칙 (모든 보스). 회피와 반격, 자세 막대와 마무리 일격, 체력 절반에서 바뀌는 모습·기술·음악
LOOK.lava = ['{ float a_=vn(vO.xy*1.5+vO.z*1.1),b_=vn(vO.zy*1.7-vO.x*.9+7.),k_=1.-smoothstep(.02,.1,abs(a_-b_)); float p_=.72+.28*sin(uTime*2.6+vO.y*.8); col=mix(col*vec3(.62,.55,.58),vec3(.98,.47,.2),k_*p_); col=mix(col,vec3(1.,.83,.5),smoothstep(.75,1.,k_)*p_*.8); }', ''];
LOOK.blaze = ['{ float n_=vn(vec2(vO.x*2.+vO.z*2.,vO.y*1.6-uTime*2.4)); col=mix(vec3(.86,.33,.16),vec3(1.,.72,.34),smoothstep(.3,.62,n_)); col=mix(col,vec3(1.,.94,.76),smoothstep(.66,.84,n_)); }', ''];
// 보스마다 달아오르는 빛깔: 금이 가는 색, 가장 밝은 색, 바탕을 누르는 정도
const VEIN = (a, b, k) => [LOOK.lava[0].replace('vec3(.98,.47,.2)', `vec3(${a})`).replace('vec3(1.,.83,.5)', `vec3(${b})`).replace('vec3(.62,.55,.58)', `vec3(${k})`), ''];
LOOK.v_skole = VEIN('.86,.62,.24', '1.,.9,.58', '.6,.5,.52'); LOOK.v_drag = VEIN('.95,.44,.2', '1.,.82,.46', '.56,.56,.5'); LOOK.v_tex = VEIN('.62,.42,.86', '.93,.8,1.', '.6,.5,.52'); LOOK.v_snoex = VEIN('.36,.68,.92', '.86,.97,1.', '.6,.64,.76'); LOOK.v_burst = LOOK.lava; LOOK.v_terr = VEIN('.93,.32,.38', '1.,.76,.66', '.5,.44,.54'); LOOK.v_memo = VEIN('.9,.36,.36', '1.,.8,.72', '.6,.55,.62');
LOOK.v_manta = [LOOK.chrome[0] + VEIN('.9,.5,.3', '1.,.88,.62', '.7,.62,.66')[0], '']; LOOK.holoR = [LOOK.holo[0].replace('vec3(.27,.45,.72)', 'vec3(.62,.2,.26)').replace('vec3(.74,.9,.98)', 'vec3(1.,.74,.62)'), ''];
const heatMat = lookMat;
// 보스마다: 변신 이름, 새 기술, Ratty-11의 귀띔, 떨어져 나가는 조각, 마무리 때 뛰어오르는 부위(-1이면 가장 가까운 곳), 음악(낮은음 두 벌, 한 마디 길이 두 벌, 가락 모양)
const DUELS = {
  cret: { t: '달아오른 고철', mv: 'flame', say: '장갑을 벗어 던졌어요! 칼에 불이 붙었어요, 불길 사이로 피하세요!', shed: ['wreck.body', 'barrier.body', 'scrap.body'], hz: 2 },
  skole: { t: '깨어난 뼈', mv: 'bones', say: '뼈가 달아올랐어요! 발밑에서 가시가 쫓아와요, 멈추지 마세요!', shed: ['spire.body'], hz: -1, R: [[40, 40, 41, 35], [40, 41, 38, 35]], b: [2.7, 1.95], w: 0 },
  memo: { t: '뒤틀린 기억', mv: 'echo', say: '기억이 붉게 물들었어요! 고리가 바깥에서 안쪽으로 터져요!', shed: ['crystal.body'], hz: 0, R: [[45, 41, 43, 40], [45, 44, 41, 40]], b: [2.6, 1.9], w: 1 },
  drag: { t: '타오르는 숲', mv: 'wildfire', say: '숲이 불타요! 떨어진 자리에 불이 남으니 밟지 마세요!', shed: ['shroom.body'], hz: -1, R: [[36, 39, 34, 31], [36, 39, 41, 31]], b: [2.4, 1.8], w: 2 },
  tex: { t: '갈라지는 돌산', mv: 'quake', say: '돌산이 갈라져요! 땅에 금이 세 번 가요, 번쩍일 때마다 피하세요!', shed: ['crystal.body'], hz: 5, R: [[33, 33, 36, 32], [33, 36, 38, 32]], b: [2.8, 2], w: 0 },
  burst: { t: '불붙은 질주', mv: 'oil', say: '트럭에 불이 붙었어요! 불붙은 기름통을 던져요, 불길을 밟지 마세요!', shed: ['barrier.body'], hz: 2, R: [[40, 43, 45, 38], [40, 46, 45, 43]], b: [1.9, 1.6], w: 2 },
  snoex: { t: '얼어붙은 분노', mv: 'icewave', say: '얼음이 물결처럼 밀려와요! 닿기 직전에 피하면 돼요!', shed: ['ice.body'], hz: 2, R: [[37, 36, 33, 32], [37, 40, 33, 36]], b: [2.7, 1.95], w: 1 },
  manta: { t: '깨진 거울', mv: 'mirror', say: '날개가 깨졌어요! 반사된 빛이 세 갈래로 모여들어요!', shed: ['ice.body'], hz: 0, R: [[42, 38, 40, 37], [42, 45, 38, 37]], b: [2.5, 1.85], w: 1 },
  terr: { t: '한계를 넘은 코어', mv: 'tcross', say: '코어가 폭주해요! 빛줄기가 네 번 돌아요, 하나씩 피하세요!', shed: ['crystal.body'], hz: 4, R: [[38, 34, 36, 33], [38, 41, 36, 33]], b: [2.4, 1.7], w: 2 },
};
// 이 보스의 결투 이름. 폭주족 졸개와 Terr-0의 첫 모습은 빠진다
const duelK = e => e ? e.f2 ? 'terr' : e.k === 'giant' && !GANG[e.n] && DUELS[e.n] ? e.n : null : null;
// 돌진하며 부딪히는 공격: [출발까지, 빠르기, 앞머리 길이, 반폭]
const MOVER = { surf: [1.5, 52, 10, 8.5], dive: [1.5, 58, 11, 8.5], charge: [1.35, 64, 24, 14], swoop: [2.1, 66, 18, 17] }, TALL = { slam: 26, stomp: 26, leap: 26, rear: 26, palm: 26, tpalm: 26, laser: 40, tlaser: 40, sweep: 13, spin: 11, grid: 9 };
// 변신 전(배우는 구간)과 변신 뒤(제대로 겨루는 구간). iv: 무적 시간, cue: 맞기 몇 초 전에 번쩍이나, gap: 공격 사이 쉬는 시간, trk: 치켜든 칼이 따라오는 빠르기, stop: 따라오기를 멈추는 때
const DUEL = [{ iv: .6, cue: .52, hurt: .8, gap: 1.35, trk: .55, stop: .85 }, { iv: .5, cue: .42, hurt: 1.3, gap: .5, trk: 1.5, stop: .55 }];
const Duel = {
  rt: 9, cd: 0, cnt: 0, slow: 0, pf: 0, fin: null, re: 0, d: new V3(), p0: new V3(), T: .5,
  on() { const e = G.boss; return !!(e && !e.die && !e.calm && (Boss.on || e.f2) && duelK(e)); },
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
  // 처음 두 번만 알려 준다
  hint() { if ((this.hn = (this.hn || 0) + 1) < 3) G.say('RATTY-11', I.touch ? '고리가 닫히고 번쩍일 때 회피 버튼! 그다음 한 발이 훨씬 세져요.' : '고리가 닫히고 번쩍일 때 E로 피하세요! 그다음 한 발이 훨씬 세져요.', 5); },
  say(t, T) { $('ctr').textContent = t; this.ct = T; },
  // 걷는 중 구르기: 속도를 잡고, 몸을 한 바퀴 굴린다
  push() { const u = this.rt / this.T; if (u >= 1) return; const s = 19 * (1 - u * .62); P.vel.x = this.d.x * s; P.vel.z = this.d.z * s; P.yaw = Math.atan2(this.d.x, this.d.z); },
  pose(u0) { const u = u0 ?? this.rt / this.T; if (u >= 1 || u < 0) return; const g = P.g, a = sstep(0, 1, u) * TAU, h = .85, s = Math.sin(a), c = Math.cos(a), k = Math.sin(u * Math.PI); g.rotation.order = 'YXZ'; g.rotation.x = a; g.position.set(P.pos.x - Math.sin(P.yaw) * s * h, P.pos.y + h - c * h - k * .25 + .12 * k, P.pos.z - Math.cos(P.yaw) * s * h); },
  // 탈것 옆으로 밀기
  dash(v, dt) { const T = .36, u = this.rt / T; if (u >= 1) return; const x = v.vel.x, y = v.vel.y, z = v.vel.z, s = 46 * (1 - u * .7); v.vel.set(this.d.x * s, 0, this.d.z * s); moveSolid(v, dt); v.vel.set(x, y, z); const r = Math.sin(v.yaw) * this.d.z - Math.cos(v.yaw) * this.d.x; v.bank = damp(v.bank, clamp(-r, -1, 1) * -.55, 12, dt); if (Math.random() < dt * 60) FX.add('b', v.pos.x, v.pos.y + .5, v.pos.z, -this.d.x * 12, rand(0, 2), -this.d.z * 12, .3, .25, '#bfe5dc', { grow: .3 }); },

  // ══ 자세 막대 ══
  struck(e, at, dmg, m, core) { if (this.cnt > 0) { this.cnt = 0; m *= 2.5; const p = at || e.c; FX.star(p, 7, '#ffd98a'); FX.boom(p, 2.6); Snd.boom(.9); Snd.punch(2); G.hs = .09; G.shake = Math.max(G.shake, .6); this.say('반격!', .9); Boss.sag(e, e.max * .24); } Boss.sag(e, dmg * m * (core ? 3 : 1.3)); return m; },
  // 이야기의 Terr-0은 체력 절반에서 이미 두 번째 모습이 되므로 넷째 토막에서 한 번 더 바뀐다
  half: e => e.f2 && !e.co ? .27 : .5,
  boss(e, dt) {
    if (e.car && e.act && (e.act.n === 'rage' || e.act.n === 'stun')) for (const c of Boss.cars) { c.gc = Math.max(c.gc, 1); c.sb = 0; } // 변신하거나 무너진 동안에는 졸개도 쏘지 않는다
    if (!BNet.fol()) { e.pot = (e.pot || 0) + dt; if (e.pot > 2.5 && !(e.stg > 0)) e.po = Math.max(0, (e.po || 0) - dt * (.02 + .045 * e.hp / e.max)); if (!e.p2 && e.hp < e.max * this.half(e) && !e.act && !(e.wake > 0)) { e.core = null; e.act = { n: 'rage', t: 0, k: 0, ...Boss.a_rage(e) }; } }
    else if (!e.p2 && e.hp < e.max * (this.half(e) - .01) && !(e.act && e.act.n === 'rage') && (e.pw = (e.pw || 0) + dt) > 4) this.ignite(e);
    this.track(e, dt);
    if (e.p2) { const w = e.n === 'cret' && e.g.p.weapon, t = w && this.tip(e); if (w && Math.random() < dt * 40) { w.localToWorld(_k0.copy(t).multiplyScalar(rand(.3, 1))); FX.add('b', _k0.x, _k0.y, _k0.z, rand(-1, 1), rand(3, 7), rand(-1, 1), rand(.5, 1.1), rand(.3, .6), pick(['#f0a050', '#e87a3a', '#ffd48a']), { grow: .3 }); } if (e.hs.length && Math.random() < dt * 12) { const h = pick(e.hs); FX.add('b', h.p.x + rand(-h.r, h.r), h.p.y, h.p.z + rand(-h.r, h.r), rand(-1, 1), rand(4, 8), rand(-1, 1), rand(.15, .35), rand(.8, 1.5), '#ffb765', { grow: .4 }); } }
  },
  // 칼을 치켜든 동안 상대를 따라 돈다. 마지막 순간에는 멈추므로, 일찍 걷기보다 번쩍일 때 피해야 한다
  track(e, dt) {
    const b = this.bp ||= new V3().copy(BT.pos), bv = this.bv ||= new V3(); if (dt > 0) { _k0.copy(BT.pos).sub(b).divideScalar(dt); if (_k0.lengthSq() < 6400) bv.lerp(_k0, Math.min(1, dt * 6)); else bv.set(0, 0, 0); b.copy(BT.pos); }
    const a = e.act; if (!a || !a.m || a.n !== 'slam' && a.n !== 'flame') return; const cl = e.n === 'snoex', L = Boss.mk.filter(q => q.k === (cl ? 0 : 1) && q.fn && !q.fire), c = L[a.n === 'flame' ? 2 : 0]; if (!c || a.n === 'flame' && L.length < 5 || c.t > c.T - this.lv.stop) return; const o = cl ? e.pos : c, y0 = cl ? Math.atan2(c.x - o.x, c.z - o.z) : c.yaw;
    const k_ = e.p2 ? (c.T - c.t) * .85 : 0, d = clamp(angDiff(Math.atan2(BT.pos.x + bv.x * k_ - o.x, BT.pos.z + bv.z * k_ - o.z), y0), -this.lv.trk * dt, this.lv.trk * dt), s = Math.sin(d), k = Math.cos(d); e.yaw += d; for (const q of L) { const x = q.x - e.pos.x, z = q.z - e.pos.z; q.x = e.pos.x + x * k + z * s; q.z = e.pos.z + z * k - x * s; q.yaw += d; if (cl) { q.m.position.x = q.x; q.m.position.z = q.z; continue; } q.m.position.x = q.x + Math.sin(q.yaw) * q.l / 2; q.m.position.z = q.z + Math.cos(q.yaw) * q.l / 2; q.m.rotation.y = q.yaw; }
  },
  // 칼끝 자리 (모델 좌표)
  tip(e) { return e.tipV ||= (() => { const g = e.g.p.weapon.geometry; g.computeBoundingBox(); const b = g.boundingBox, o = new V3(); for (const k of 'xyz') o[k] = (b.min[k] + b.max[k]) / 2; const k = ['x', 'y', 'z'].reduce((a, c) => b.max[c] - b.min[c] > b.max[a] - b.min[a] ? c : a); o[k] = Math.abs(b.max[k]) > Math.abs(b.min[k]) ? b.max[k] : b.min[k]; return o; })(); },
  // 이대로 움직이면 몇 초 뒤에 맞는가 (안 맞으면 9). 휘두르기, 퍼지는 고리, 돌진, 큰 탄은 내 자리에 닿는 순간으로 잰다
  soon(e) {
    let m = 9; this.sq = null; const a = e.act, V = (P.v || P).vel, sz = P.v ? P.v.d.r * .5 : .3, set = (t, q) => { if (t > -.02 && t < m) { m = t; this.sq = q; } };
    const arc = (q, left) => { const sp = a.n === 'spin', full = sp || q.a > 3.1, st = sp ? (a.g ? a.y : e.yaw) + Math.PI : q.yaw - (full ? 1.2 : 1.35), hw = sp ? .5 : .45, an = Math.atan2(P.pos.x - e.pos.x, P.pos.z - e.pos.z), d = angDiff(an, st), u = Math.abs(d) < hw ? 0 : full ? (((d - hw) % TAU + TAU) % TAU) / TAU : Math.max(0, d - hw) / 2.7; set(left + u * (sp ? .95 : full ? .85 : .45), q); };
    if (a) { if (a.t < a.mt) a.mq = null; a.mt = a.t; }
    for (const q of Boss.mk) {
      if (q.k === 3) { const v = q.r / q.T, d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z) - 1.6 - sz; if (!q.h && d < q.r && P.pos.y - q.y < 1.1) set(d / v - q.t, q); continue; }
      const sw = a && q.k === 2 && (a.n === 'sweep' || a.n === 'spin'); if (a && a.mq !== q && (sw || q.k === 1 && MOVER[a.n])) { a.mq = q; a.m0 = a.t - q.t; } if (!q.fn || q.fire) continue;
      const left = q.T - q.t, k = Math.min(left, 1.2), x = P.pos.x, z = P.pos.z; P.pos.x += V.x * k; P.pos.z += V.z * k; const h = Boss.hit0(q, a && TALL[a.n] || 7); P.pos.x = x; P.pos.z = z; if (h) sw ? arc(q, left) : set(left, q);
    }
    const M = a && a.mq && MOVER[a.n]; if (a && a.mq && !a.h && !M) { const g = a.go || a.g; if (g && Boss.hit0(a.mq, TALL[a.n])) arc(a.mq, g - a.t); }
    if (M && !a.st) { const q = a.mq, s = Math.sin(q.yaw), c = Math.cos(q.yaw), u = a.t - a.m0, w = Math.max(0, M[0] - u); const f = P.pos.x - q.x, g = P.pos.z - q.z, al = f * s + g * c + (V.x * s + V.z * c) * Math.min(w, 1), sd = Math.abs((f + V.x * .3) * c - (g + V.z * .3) * s), cu = (e.pos.x - q.x) * s + (e.pos.z - q.z) * c, d = al - cu - M[2]; if (sd < M[3] + sz && d > -M[2] && P.pos.y - q.y < 14) { let t = 0, sp = a.n === 'dive' ? w > 0 ? 10 : e.sp_ || 10 : M[1], l = d; while (l > 0 && t < 3) { t += .03; l -= sp * .03; sp += (M[1] - sp) * .075; } if (!(e.bt > w + t)) set(w + t, q); } }
    for (const s of G.shots) { if (!s.big) continue; _k0.set(P.pos.x - s.p.x, P.pos.y + 1 - s.p.y, P.pos.z - s.p.z); _k1.set(s.v.x - V.x, s.v.y, s.v.z - V.z); const t = _k0.dot(_k1) / _k1.lengthSq(); if (t > 0 && t < 1.4 && _k0.addScaledVector(_k1, -t).length() < s.r + .9 + sz * 1.6) set(t, s); }
    return m;
  },
  // 지금 피하라는 신호: 줄어드는 고리가 닫히는 순간 칼끝이 번쩍이고 소리가 난다
  cue(e, dt) {
    const L = this.lv, t = this.tth = this.fin || P.dead ? 9 : this.soon(e), el = $('dge'), show = t < L.cue + .75 && !(this.rt < L.iv); if (t > L.cue + .1) this.cu = 0;
    if (t <= L.cue && !this.cu) { this.cu = 1; const a = e.act && e.act.n; if (!(this.gt > 0)) { this.gt = .3; const q = this.sq, hm = e.n === 'cret' || e.n === 'snoex'; if (q && q.k !== undefined && (q.k || q.r >= 12) && e.hs.length) { const cp = R.cam.position, p = _k0; if (e.holo) e.holo.p.head.getWorldPosition(p); else if (hm && a !== 'stomp' && a !== 'leap') { e.g.p.weapon.localToWorld(p.copy(this.tip(e))); if (e.hs[8].p.distanceTo(cp) < p.distanceTo(cp)) p.copy(e.hs[8].p); } else p.copy(hm ? e.hs[11].p : e.f2 ? e.hs[4].p : e.n === 'tex' ? e.hs[a === 'spin' ? 9 : 5].p : e.hs[0].p); p.lerp(cp, .12); const z = clamp(p.distanceTo(cp) / 5, 5, 16); FX.star(p, z, '#fff1c4'); FX.star(p, z * .55, '#ffb765'); } Snd.tone(1760, .3, 'triangle', .13, 0, 1.35, true); Snd.tone(2640, .18, 'sine', .07); } }
    if (show) { const [x, y] = proj(_k0.set(P.pos.x, P.pos.y + (P.v ? .8 : 1), P.pos.z)), k = Math.max(0, (t - L.cue) / .75); el.style.transform = `translate(${x}px,${y}px)`; el.firstElementChild.style.transform = `scale(${1 + k * 1.5})`; el.classList.toggle('now', t <= L.cue); } el.classList.toggle('on', show); if (I.touch) $('bRoll').classList.toggle('now', show && t <= L.cue);
  },

  // ══ 마무리 일격 ══
  // 뛰어오를 부위: 긴 몸은 가장 가까운 마디
  spot(e) { const i = DUELS[duelK(e)].hz; if (i >= 0) return e.hs[i]; let b = null, bd = 1e9; for (const h of e.hs) { const d = h.p.distanceTo(P.pos) - h.r; if (d < bd) { bd = d; b = h; } } return b; },
  // 발밑에서 잰 거리: 높이 뜬 몸에도 뛰어오를 수 있다
  reach(e) { let b = 1e9; for (const h of e.hs) if (h.p.y - h.r < P.pos.y + 42) b = Math.min(b, Math.hypot(h.p.x - P.pos.x, h.p.z - P.pos.z) - h.r); return b; },
  cand() {
    if (this.fin) return null; const e = G.boss; if (this.on() && e.fin && e.act && e.act.n === 'stun' && e.act.t < 5.9 && e.hs.length && this.reach(e) < (e.car ? 34 : 18) + (P.v ? P.v.d.r + (P.v.d.fly ? 16 : 0) : 0)) return [new V3(P.pos.x, P.pos.y + 2.4, P.pos.z).lerp(_v.copy(e.pos).setY(P.pos.y + 6), e.car ? .15 : .4), '마무리 일격', () => this.finish(), ''];
    if (!P.dead) for (const n in this.RL) { const s = this.RL[n]; if (s.visible && Math.hypot(P.pos.x - s.position.x, P.pos.z - s.position.z) < s.R + 6.5 + (P.v ? P.v.d.r : 0)) return [_v.copy(s.position).setY(s.position.y + 4).clone(), '다시 싸우기', () => { this.re = n; Snd.lever(); G.shake = .5; toast(n === 'burst' ? '폭주족이 다시 고속도로를 달립니다' : `${Boss.def(n).no} 다시 나타납니다`, 3); }, Boss.def(n).no]; } return null;
  },
  finish() { const e = G.boss, v = P.v, a = P.pos.clone(); e.fin = 0; if (v) { if (v.d.bot) Fight.stop(); dismount(true); P.pos.copy(a); } const h = this.spot(e), d = new V3(P.pos.x - h.p.x, 0, P.pos.z - h.p.z).normalize(); this.rt = 9; e.act.t = Math.min(e.act.t, 2.5); this.fin = { t: 0, e, v, a, sp: h, d, to: new V3(), va: v && v.pos.clone(), y: Math.atan2(-d.x, -d.z), h: 0 }; cam.idle = 0; Snd.jet(); Snd.noise(.6, 400, .3, 0, 'bandpass', 1800); },
  fly(dt) {
    const f = this.fin, e = f.e; f.t += dt; const t = f.t, A = .5, B = .95, C = 1.65; P.yaw = f.y; P.vel.set(0, 0, 0); P.ground = false; let fl = -1; f.to.copy(f.sp.p).addScaledVector(f.d, f.sp.r + 2.4).y += 1; if (e.car) for (const p of [f.a, f.va]) if (p) { p.x += e.vel.x * dt; p.z += e.vel.z * dt; p.y = Math.max(p.y, gY(p.x, p.z)); } if (f.v) { f.v.pos.copy(f.va); if (e.car) f.v.vel.copy(e.vel); else f.v.vel.set(0, 0, 0); } cam.yaw += angDiff(f.y + .5, cam.yaw) * (1 - Math.exp(-5 * dt)); cam.pitch = damp(cam.pitch, .06, 4, dt);
    if (t < A) { const u = sstep(0, 1, t / A); P.pos.lerpVectors(f.a, f.to, u); P.pos.y += Math.sin(u * Math.PI) * 5; for (let i = 0; i < 2; i++) FX.add('b', P.pos.x, P.pos.y + .6, P.pos.z, rand(-1, 1), -7, rand(-1, 1), .25, .3, '#f3c283', { grow: .3 }); }
    else if (t < B) { P.pos.copy(f.to); P.pos.y += Math.sin((t - A) * 5) * .2; const a = rand(TAU), r = 3; FX.add('b', P.pos.x + Math.sin(f.y) * 1.2 + Math.cos(a) * r, P.pos.y + 1.2 + Math.sin(a) * r, P.pos.z + Math.cos(f.y) * 1.2, -Math.cos(a) * 11, -Math.sin(a) * 11, 0, .16, .26, '#ffe2a0', { grow: .2, drag: 0 }); if (!f.c) { f.c = 1; Snd.tone(220, .45, 'sawtooth', .07, 0, 4); } }
    else { if (!f.h) { f.h = 1; this.blow(e); } const u = Math.min(1, (t - B) / (C - B)); P.pos.lerpVectors(f.to, f.a, u); P.pos.y += Math.sin(u * Math.PI) * 4; fl = 1 - u; }
    P.aimT = 0; P.g.position.copy(P.pos); P.g.rotation.set(0, P.yaw, 0); posePlayer(dt, 'foot', 0); if (fl > 0) this.pose(fl);
    if (t >= C) { this.fin = null; P.pos.copy(f.a); P.pos.y = Math.max(P.pos.y, fY(P.pos.x, P.pos.z)); P.hurtT = Math.max(P.hurtT, 0); if (f.v && !P.dead && (f.v.own || Net.on)) { mount(f.v); if (e.car) f.v.vel.copy(e.vel); } this.rt = .12; this.pf = 1; }
  },
  blow(e) {
    if (e.dead || e.die) return; const p = this.spot(e).p.clone(), d = e.max * (e.f2 && !e.co ? .06 : .12) / (Net.on ? Math.max(1, BNet.n) : 1); FX.boom(p, 4.6, true); FX.star(p, 14, '#fff1c4'); FX.spark(p, 40, '#ffd592', 22); Snd.boom(1.6); Snd.punch(2); G.shake = 1.3; G.hs = .2; const w = $('flash'); w.classList.remove('on'); void w.offsetWidth; w.classList.add('on'); this.say('마무리 일격', 1.4);
    if (e.act && e.act.n === 'stun') { e.act.end = e.act.t + 1.5; e.act.o = { ...e.act.o, bx: 1, hx: -.5, y: -4 }; e.act.r = 14; } G.tgt = e; G.tgtT = 2.5; e.fl = 1; if (Net.on && BNet.fol()) return BNet.hurt(e, d); if (e.k === 'boss' && !e.co && e.hp - d < e.max * .06) { e.hp = e.max * .06; return void Story.yield_(e); } if (e.hp - d <= 0) return Boss.fall(e); e.hp -= d;
  },

  // ══ 달아오른 고철: 체력 절반 ══
  warm(e) {
    if (e.pm) return; const k = duelK(e); e.pm = k === 'cret' ? [heatMat('lava'), heatMat('blaze')] : k === 'memo' ? [heatMat('v_memo'), heatMat('holoR')] : [heatMat('v_' + k)]; let g; (e.t2 || e.g).traverse(o => { if (o.isMesh && !g) g = o.geometry; });
    e.hw = e.pm.map(m => { const q = new THREE.Mesh(g, m); q.scale.setScalar(.002); q.frustumCulled = false; e.g.add(q); return q; });
  },
  ignite(e) {
    if (e.p2) return; e.p2 = 1; if (!e.pm) this.warm(e); for (const q of e.hw) q.removeFromParent(); const [a, b] = e.pm, w = e.n === 'cret' && e.g.p.weapon, old = e.mat, F = o => { if (o.isMesh && o.material === old) o.material = o === w ? b : a; }; e.g.traverse(F); if (e.t2) e.t2.traverse(F); if (w) b.uniforms.uFlash = a.uniforms.uFlash; for (const m of e.segs_ || []) { F(m); for (const q of m.kids || []) F(q); }
    if (e.holo) { const h = e.hm; e.holo.traverse(o => { if (o.isMesh && o.material === h) o.material = b; }); e.hm = b; h.dispose(); } old.dispose(); e.mat = a; if (Snd.c) Snd.nt = Snd.c.currentTime + .1;
  },
  // 떨어져 나가는 장갑
  shed(e) { for (let i = 0; i < 12; i++) { const h = e.hs[i % e.hs.length], a = rand(TAU), r = rand(18, 40), m = mesh(GEO[pick(DUELS[duelK(e)].shed)] || GEO['scrap.body'], MAT.std), x = e.pos.x + Math.sin(a) * r, z = e.pos.z + Math.cos(a) * r; m.scale.setScalar(rand(.8, 1.5)); m.position.copy(h.p); G.scene.add(m); Boss.fall_.push({ m, t: 0, T: rand(.8, 1.3), a: h.p.clone(), b: new V3(x, Boss.floor(e), z), up: rand(8, 16), spin: rand(4, 9), stay: 2.5 }); } },

  // ══ 매 장면 ══
  tick(dt) {
    this.rt += dt; this.cd -= dt; this.ht = (this.ht ?? 9) + dt; if (this.buf > 0 && (this.buf -= dt, this.cd <= 0)) this.roll(); this.gt = (this.gt || 0) - dt; if (this.cnt > 0) this.cnt -= dt; this.ct = (this.ct || 0) - dt; const on = this.on(), e = G.boss; if (on !== this.o_) { this.o_ = on; document.body.classList.toggle('duel', on); $('boss').classList.toggle('pos', on); if (!on) { this.cnt = this.slow = 0; } }
    $('ctr').classList.toggle('on', this.ct > 0); $('ret').classList.toggle('ctr', this.cnt > 0);
    if (!on) $('dge').classList.remove('on'); if (on) { this.cue(e, dt); const br = e.stg > 0 && e.act && e.act.n === 'stun'; $('bossP').style.transform = `scaleX(${br ? 1 : clamp(e.po || 0, 0, 1)})`; $('boss').classList.toggle('brk', !!br || e.po > .8); }
    // 이긴 자리에 남은 조각: 혼자 할 때 다시 싸울 수 있다
    if (this.re) { const s = this.RL[this.re]; if (Net.on || !s || Math.hypot(s.position.x - P.pos.x, s.position.z - P.pos.z) > 1100 && !Boss.on) this.re = 0; }
    for (const b of GB) {
      const c = b.n === 'burst' ? this.bp0 ||= (() => { const o = Boss.lp(Boss.lane(1290, 0), {}); return { x: o.x + Math.cos(o.ry) * 14, z: o.z - Math.sin(o.ry) * 14 - 46 }; })() : BARS[b.n]; if (!c) continue; const D = Math.hypot(c.x - P.pos.x, c.z - P.pos.z), v = !Net.on && !IN && D < 600 && !Boss.on && this.re !== b.n && (G.bs || []).includes(b.n); let s = this.RL[b.n]; if (v && !s) s = this.relic(b.n, c); if (!s) continue;
      s.visible = v; if (v) { const x = P.pos.x - s.position.x, z = P.pos.z - s.position.z, d = Math.hypot(x, z) || .01, q = s.R + (P.v ? P.v.d.r * .8 : .4); if (d < q && !P.dead && P.pos.y - s.position.y < 14) Boss.move(s.position.x + x / d * q, s.position.z + z / d * q, x / d, z / d); }
    }
  },

  RL: {},
  relic(n, c) {
    const s = this.RL[n] = new THREE.Group(), k = { cret: 'weapon', snoex: 'weapon', skole: 'jaw', drag: 'jaw', tex: 'tail2', manta: 'tipL', memo: 'body', burst: 'gun' }[n], m = mesh(GEO[(n === 'memo' ? 'moni' : n) + '.' + k], MAT.std), sc = EDEF[n].sc[0]; s.add(m);
    if (k === 'weapon') { const t = this.tip({ g: { p: { weapon: m } } }); m.quaternion.setFromUnitVectors(t.clone().normalize(), new V3(.14, -.98, .1).normalize()); m.scale.setScalar(sc); m.position.y = t.length() * sc * .72; s.R = n === 'snoex' ? 8.5 : 2.2; }
    else { const g = m.geometry; g.computeBoundingBox(); const b = g.boundingBox, z = b.getSize(new V3()), q = Math.min(sc, 9 / Math.max(z.x, z.y, z.z)); m.scale.setScalar(q); m.position.set(-(b.min.x + b.max.x) / 2 * q, -b.min.y * q - z.y * q * .12, -(b.min.z + b.max.z) / 2 * q); s.R = Math.min(5, Math.max(z.x, z.z) * q * .5); s.rotation.set(0, .6, n === 'memo' ? .12 : 0); if (n === 'manta') { m.position.set(0, 0, 0); m.rotation.z = Math.PI / 2 - .2; m.position.y = -b.min.x * q - 1.2; s.R = 1.8; } }
    s.position.set(c.x, gY(c.x, c.z + 46), c.z + 46); G.scene.add(s); return s;
  },

  // ══ 음악: 무거운 북에서, 달아오르면 빠른 박자로 ══
  // 보스마다 다른 낮은음과 가락. 변신하면 빨라지고 북이 촘촘해진다
  score(S, Q) {
    const p = G.boss.p2 ? 1 : 0, b = Q.b[p], s = b / 16, t = S.nt, n = this.br = (this.br || 0) + 1, hz = k => 440 * 2 ** ((k - 69) / 12), r = Q.R[p][n & 3], W = [['triangle', 'sawtooth'], ['sine', 'triangle'], ['triangle', 'square']][Q.w]; S.nt += b;
    for (const i of [[[0, 3, 8, 11], [0, 3, 4, 8, 11, 12]], [[0, 8], [0, 4, 8, 12, 14]], [[0, 6, 8], [0, 2, 6, 8, 10, 14]]][Q.w][p]) { S.tone(i ? 74 : 88, .25, 'sine', i ? .2 : .3, t + i * s, .42); S.noise(.07, 210, .1, t + i * s); } for (const i of [4, 12]) S.noise(.17, p ? 2000 : 1300, .1, t + i * s, 'bandpass'); if (p) for (let i = 1; i < 16; i += 2) S.noise(.04, 6500, .022, t + i * s, 'highpass');
    for (let i = 0; i < 16; i += p ? 1 : 2) { if (i % 4 === 3 - Q.w) continue; S.tone(hz(r + (i % 8 === 6 ? 12 : i % 8 === 4 && Q.w === 2 ? 7 : 0)), s * 1.6, 'triangle', .11, t + i * s); S.tone(hz(r + 12), s * .9, 'sawtooth', .012, t + i * s); } for (const q of [24, 27, 31]) S.tone(hz(r + q), b * .85, 'sawtooth', .011, t, 0, true);
    if (p || n & 1) [[[24, 27, 31, 27], [31, 34, 36, 31], [36, 34, 31, 27]], [[36, 31, 34, 27], [31, 36, 39, 34], [34, 31, 36, 27]], [[24, 24, 31, 34], [36, 34, 36, 39], [31, 27, 24, 31]]][Q.w][n % 3].forEach((k, i) => { S.tone(hz(r + k), s * 3.2, W[0], .052, t + i * 4 * s, 0, true); if (p) S.tone(hz(r + k + 12), s * 1.4, W[1], .012, t + (i * 4 + 2) * s, 0, true); });
  },
  music(S) {
    const Q = DUELS[duelK(G.boss)]; if (Q.R) return this.score(S, Q);
    const p2 = G.boss.p2, b = p2 ? 1.82 : 2.5, s = b / 16, t = S.nt, n = this.br = (this.br || 0) + 1, hz = k => 440 * 2 ** ((k - 69) / 12), R_ = (p2 ? [38, 41, 34, 33] : [38, 38, 34, 33])[n & 3], th = R_ === 38 || R_ === 41 && 0 ? 15 : 16; S.nt += b;
    for (const i of p2 ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 3, 6, 10]) { S.tone(i ? 78 : 92, .24, 'sine', i ? .2 : .3, t + i * s, .42); S.noise(.07, 220, .1, t + i * s); } for (const i of [4, 12]) S.noise(.17, p2 ? 2100 : 1500, .11, t + i * s, 'bandpass'); if (p2) for (let i = 1; i < 16; i += 2) S.noise(.04, 6500, .025, t + i * s, 'highpass');
    for (let i = 0; i < 16; i += p2 ? 1 : 2) { if (i % 4 === 3) continue; S.tone(hz(R_ + (i % 8 === 6 ? 12 : 0)), s * 1.6, 'triangle', .11, t + i * s); S.tone(hz(R_ + 12), s * .9, 'sawtooth', .014, t + i * s); }
    for (const i of p2 ? [0, 6, 12] : [0]) for (const q of [12, 12 + th - 12 + 12, 19]) S.tone(hz(R_ + q), p2 ? .4 : b * .85, 'sawtooth', .013, t + i * s, 0, true);
    if (p2 || n & 1) (p2 ? [[74, 77, 76, 74], [72, 77, 81, 77], [74, 70, 74, 77], [73, 76, 79, 76]] : [[62, 65, 69, 65], [62, 60, 57, 60], [58, 62, 65, 62], [57, 61, 64, 61]])[n & 3].forEach((k, i) => S.tone(hz(k), s * 3.4, 'triangle', .055, t + i * 4 * s, 0, true)); if (!p2 && (n & 1) === 0) S.tone(610, .9, 'square', .012, t + 8 * s, .97, true);
  },
};
// ── 보스 쪽에 끼워 넣기 ──
{
  const o = { mod: Boss.mod, sag: Boss.sag, stagger: Boss.stagger, tick: Boss.tick, go: Boss.go, hurt: Boss.hurt, hit: Boss.hit, begin: Boss.begin, end: Boss.end, won: Boss.won, push: Boss.push, has: Boss.has, terr: Boss.terr, shot: Boss.shot, form2: Boss.form2 }, C = e => duelK(e), W = e => { const c = C(e) || e.lead && C(e.lead); return !c ? 1 : Duel.lv.hurt * (c === 'burst' ? (e.lead || e).p2 ? .8 : .6 : 1); }; Boss.hit0 = o.hit;
  Boss.mod = function (e, at, dmg) { if (!C(e) || !Duel.on() || e !== G.boss) return o.mod.call(this, e, at, dmg); Duel.mute = 1; Duel.ch = 0; const m = o.mod.call(this, e, at, dmg); Duel.mute = 0; return Duel.struck(e, at, dmg, m, Duel.ch); };
  Boss.sag = function (e, v) { if (!C(e) || !Duel.on()) return o.sag.call(this, e, v); if (Duel.mute) return void (Duel.ch = 1); if (BNet.fol()) return void (BNet.sg += v); if (e.stg > 0 || e.shield || e.die) return; e.po = (e.po || 0) + v / e.max; e.pot = 0; if (e.po >= 1) this.stagger(e); };
  Boss.stagger = function (e) { o.stagger.call(this, e); if (!C(e)) return; e.po = 0; e.fin = 1; e.stg = 6.6; const a = e.act; a.cd = 1.3; const f0 = a.f; const far = Math.hypot(BT.pos.x - e.pos.x, BT.pos.z - e.pos.z); if (e.n === 'memo' && far > 30 && !BNet.fol()) { const w = Math.atan2(e.pos.x - BT.pos.x, e.pos.z - BT.pos.z), A = this.A; let x = BT.pos.x + Math.sin(w) * 20, z = BT.pos.z + Math.cos(w) * 20; const d = Math.hypot(x - A.x, z - A.z); if (d > 95) { x = A.x + (x - A.x) / d * 95; z = A.z + (z - A.z) / d * 95; } this.hop(e, [x, z]); }
    a.f = (a, dt) => { f0(a, dt); if ((e.segs_ || e.n === 'manta') && a.t < 2.2) { const x = BT.pos.x - e.pos.x, z = BT.pos.z - e.pos.z, d = Math.hypot(x, z); if (d > 22) { const v = Math.min(38, (d - 22) * 3) * dt; e.pos.x += x / d * v; e.pos.z += z / d * v; if (e.segs_) e.yaw += clamp(angDiff(Math.atan2(x, z), e.yaw), -2 * dt, 2 * dt); } } e.jy = damp(e.jy || 0, 0, 9, dt); if (a.t < (a.end || 6.4)) return 0; e.fin = 0; e.stg = 0; e.jy = 0; return 1; }; toast(I.touch ? '자세가 무너졌습니다!' : '자세가 무너졌습니다! 가까이 가서 F', 3); Snd.tone(196, .9, 'triangle', .2, 0, .5, true); Snd.tone(1480, .6, 'triangle', .1, 0, .6, true); };
  Boss.tick = function (e, dt) { const r = o.tick.call(this, e, dt); if (C(e) && Boss.on && !e.die) Duel.boss(e, dt); return r; };
  Boss.go = function (e, L) { return o.go.call(this, e, C(e) && e.p2 ? [...L, DUELS[C(e)].mv, DUELS[C(e)].mv] : L); };
  Boss.terr = function (e, ...a) { const w = e.act, r = o.terr.call(this, e, ...a); if (w && !e.act) e.cdA *= this.pace(e); if (r && G.boss === e && Duel.on()) Duel.boss(e, a[0]); return r; };
  // 큰 탄에는 피하라는 신호가 붙는다
  Boss.shot = function (e, f, t, sp, dmg, ...a) { const c = C(e), s = o.shot.call(this, e, f, t, sp, dmg * W(e), ...a); if (c && dmg >= 9) s.big = 1; return s; };
  Boss.form2 = function (e, q) { const n = !e.f2; o.form2.call(this, e, q); if (n) { e.po = 0; Duel.warm(e); if (!q) Duel.hint(); } };
  Boss.pace = e => C(e) ? Duel.lv.gap : 1;
  Boss.hurt = function (e, d, ...a) { if (C(e) && !P.dead && Duel.evade()) { if (e.bt > 0) e.bt = 2.2; return; } return o.hurt.call(this, e, d * W(e), ...a); };
  // 표시 안에서 굴러 나온 것도 완벽한 회피로 친다
  Boss.hit = function (q, h) { const r = o.hit.call(this, q, h); if (!r && q.k !== 2 && !q.fire && !P.dead && !Duel.pf && Duel.rt < .5 && Duel.on()) { _k1.copy(P.pos); P.pos.copy(Duel.p0); const w = o.hit.call(this, q, h); P.pos.copy(_k1); if (w) Duel.perfect(); } return r; };
  Boss.begin = function (e, b, fol) { o.begin.call(this, e, b, fol); if (!C(e)) return; Duel.reset(); e.po = 0; Duel.warm(e); if (Snd.c) Snd.nt = Math.min(Snd.nt, Snd.c.currentTime + .3); if (b.n !== 'terr') Duel.hint(); };
  Boss.end = function () { Duel.reset(); return o.end.call(this); };
  Boss.won = function (e) { const b = this.on || this.def(e.n), again = b && Duel.re === b.n; Duel.re = 0; o.won.call(this, e); if (again) { G.scrap = Math.max(0, (G.scrap || 0) - 60); banner(`${b.no} 격파`, '다시 이겼습니다 · 고철 20'); save(); } };
  Boss.push = function (e) { if (!Duel.fin) return o.push.call(this, e); };
  Boss.has = n => !(Duel.re === n && !Net.on) && o.has(n);
  BACT.push('rage', 'flame', 'bones', 'echo', 'wildfire', 'quake', 'oil', 'icewave', 'mirror', 'tcross');
}
Boss.a_rage = function (e) {
  const D_ = DUELS[duelK(e)], no = e.f2 ? 'Terr-0' : Boss.def(e.n).no;
  return { cd: 1.1, o: { y: -3, bx: .75, hx: .6, tL: -1.3, sL: 1.4, tR: -.2, sR: 1.4, aLx: -.9, aRx: -.8, fR: -.3, w: 1.2 }, r: 4, f: (a, dt) => {
    e.shield = 1; e.core = null; const A = this.A || e.home, y0 = this.floor(e);
    if (e.n === 'skole') { e.pos.y = damp(e.pos.y, y0 + (a.t < 2.9 ? 24 : -20), 2.2, dt); e.jw = a.k ? .9 : .3; e.look = BT.pos.clone(); if (a.t > 3.3) e.look = null; e.bt = 1; } else if (e.n === 'drag') { const w = Math.atan2(e.pos.x - A.x, e.pos.z - A.z) + .9; this.fly(e, A.x + Math.sin(w) * 34, y0 + 26, A.z + Math.cos(w) * 34, 26, 2, dt); e.bt = 1; } else if (e.n === 'manta') { this.fly(e, A.x, y0 + 24, A.z, 14, 1.4, dt); a.lift = a.k ? .7 : -.4; a.fl = a.k ? .5 : .05; a.fr = 7; } else if (e.n === 'tex') { a.rx = a.k ? -.3 : .04; a.hd = a.k ? -.4 : .4; }
    if (e.hs.length && a.t < 1.5) { if (Math.random() < dt * 70) { const h = pick(e.hs), q = rand(TAU), r = rand(10, 20); FX.add('b', h.p.x + Math.cos(q) * r, h.p.y + rand(-3, 6), h.p.z + Math.sin(q) * r, -Math.cos(q) * r * 2, 0, -Math.sin(q) * r * 2, rand(.2, .5), .45, '#f0a050', { grow: .3, drag: 0 }); } G.shake = Math.max(G.shake, .15 + a.t * .12); return 0; }
    if (!a.k) { a.k = 1; Duel.ignite(e); Duel.shed(e); a.o = { bx: -.4, hx: -.55, aLx: -.9, aLz: 1.1, aRx: -1.7, aRz: -.8, w: -.3, y: -.5 }; a.r = 13; this.roar(e, 1.4); Snd.boom(1.6); G.hs = .14; G.shake = 1.4; const hp = e.hs[0] ? e.hs[0].p : e.pos; bfx(hp, 6, true); FX.spark(hp, 46, '#ffb765', 26); banner(D_.t, no); G.say('RATTY-11', D_.say, 4); if (!e.car) this.ring(e, e.pos.x, e.pos.z, 90, 36, 8, '#d8743c'); }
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
  const q = this.mark(o.k, o.x, o.z, o.k ? { yaw: o.yaw, w: o.w * .85, l: o.l, c: '#c85a2c' } : { r: o.r * .85, c: '#c85a2c' }, 3, null); q.fire = 1; q.ht = 0; const s = Math.sin(o.yaw), c = Math.cos(o.yaw);
  q.tick = (q, dt) => { const k = 1 - q.t / q.T; q.m.material.uniforms.uT.value = 1; q.ht -= dt; for (let i = 0; i < 2; i++) if (Math.random() < dt * 38 * k) { let l, w; if (q.k) { l = rand(4, q.l) * Math.min(1, q.t * 4 + .2); w = rand(-q.w, q.w) * .8; } else { const g = rand(TAU), n = q.r * Math.sqrt(Math.random()) * .9; l = Math.cos(g) * n; w = Math.sin(g) * n; } FX.add('b', q.x + s * l + c * w, q.y + .3, q.z + c * l - s * w, rand(-1, 1), rand(5, 11) * (.4 + k * .6), rand(-1, 1), rand(.7, 1.6) * (.4 + k * .6), rand(.3, .55), pick(['#f0a050', '#e87a3a', '#ffd48a']), { grow: .3 }); } if (q.ht <= 0 && q.t > .35 && q.t < q.T - .3 && Boss.hit0(q, 3)) { q.ht = .6; if (!Duel.evade(1)) { Duel.nb = 1; hurtP(7 * BNet.pow(), _b3.set(q.x, P.pos.y, q.z), e); Duel.nb = 0; } } };
};

// ══ 변신한 뒤에 쓰는 새 기술 ══
// 땅에서 솟는 가시 하나 (피해는 부르는 쪽에서 준다)
Boss.thorn = function (e, x, y, z, sc, geo, mat) { const m = mesh(GEO[geo], mat || e.mat); m.scale.setScalar(sc); m.rotation.y = rand(TAU); G.scene.add(m); this.fall_.push({ m, t: 0, T: .13, a: new V3(x, y - 16, z), b: new V3(x, y - 1.5, z), up: 0, spin: 0, stay: 1.1 }); };
// 한곳에서 여러 갈래로 뻗는 줄. 첫 줄이 늘 노리는 사람을 향한다
Boss.spokes = function (e, x, z, n, yaw, w, l, T, dmg, c, fx) { let h = 0; for (let i = 0; i < n; i++) this.mark(1, x, z, { yaw: yaw + i / n * TAU, w, l, c }, T, q => { if (!h && this.hit(q, 9)) { h = 1; this.hurt(e, dmg, q.x, q.z, 8); } fx(q, i); if (!i) { Snd.boom(.8); Snd.noise(.4, 1600, .2, 0, 'bandpass', 400); G.shake = Math.max(G.shake, .5); } }); };
// 고리 모양으로 터지는 자리
Boss.annulus = function (e, x, z, r0, r, T, dmg, c, fx) { return this.mark(2, x, z, { r0, r, a: Math.PI, c }, T, q => { if (this.hit(q, 7)) this.hurt(e, dmg, q.x, q.z, 10); const n = Math.round(6 + r * .22); for (let i = 0; i < n; i++) { const a = (i + rand(.7)) / n * TAU, d = (r0 + r) / 2 + rand(-.3, .3) * (r - r0); fx(q.x + Math.sin(a) * d, q.y, q.z + Math.cos(a) * d); } Snd.boom(.7); G.shake = Math.max(G.shake, .45); }); };
const jet3 = c => (x, y, z) => { for (let j = 0; j < 2; j++) FX.add('b', x + rand(-1, 1), y, z + rand(-1, 1), 0, rand(12, 24), 0, rand(.8, 1.5), .5, c, { grow: .2 }); };
// 쫓아오는 뼈 가시: 발밑을 따라 하나씩 솟고, 마지막에 셋이 한꺼번에 솟는다
Boss.a_bones = function (e) { const N = 8; return { cd: 1.3, f: (a, dt) => { const y0 = this.floor(e); this.turn(e, dt, 1.2); const d = Math.hypot(BT.pos.x - e.pos.x, BT.pos.z - e.pos.z); if (d > 40) { e.pos.x += Math.sin(e.yaw) * 20 * dt; e.pos.z += Math.cos(e.yaw) * 20 * dt; } e.pos.y = damp(e.pos.y, y0 - 22, 2, dt); this.mound(e, dt, y0, 1.4); e.bt = .5;
  const put = (x, z) => this.mark(0, x, z, { r: 6.2 }, .95, q => { if (this.hit(q)) this.hurt(e, 18, q.x, q.z, 8); for (let i = 0; i < 3; i++) this.thorn(e, q.x + rand(-3, 3), q.y, q.z + rand(-3, 3), rand(.6, .9), 'spire.body'); bdu(q.x, q.y, q.z, G.dustC(), 8, 9, 1.1); Snd.boom(.45); });
  if (a.k < N && a.t > .3 + a.k * .5) { const p = this.pl(a.k > N - 2 ? .8 : 0), x = p.x, z = p.z; put(x, z); if (a.k > N - 2) { const w = rand(TAU); put(x + Math.sin(w) * 17, z + Math.cos(w) * 17); put(x - Math.sin(w) * 17, z - Math.cos(w) * 17); } a.k++; } return a.t > .3 + N * .5 + 1.5 ? 1 : 0; } }; };
// 기억의 고리: 서 있던 자리로 바깥에서 안쪽으로 조여 든다
Boss.a_echo = function (e) { return { cd: 1.3, f: (a, dt) => { if (a.k < 2 && a.t > a.k * 2.6) { const p = this.pl(.5), x = p.x, z = p.z; [[25, 37], [12.5, 24], [0, 11.5]].forEach(([r0, r], i) => this.annulus(e, x, z, r0, r, 1.35 + i * .62, 20, '#b0505a', jet3('#f2b0a0'))); Snd.tone(260, 1.2, 'triangle', .08, 0, 2.4); a.k++; } return a.t > 5.9 ? 1 : 0; } }; };
// 번지는 불: 떨어진 자리가 한동안 탄다
Boss.ember = function (e, x, z, r, T, from, dmg) { this.drop(e, x, z, r, T, from, 'rockC.body', 1.5, { dmg, up: 6, mat: this.emb ||= heatMat('blaze') }); const q = this.mk[this.mk.length - 1], f = q.fn; q.fn = q => { f(q); this.burn(e, q); }; };
Boss.a_wildfire = function (e) { const N = 9; return { cd: 1.3, f: (a, dt) => { const A = this.A, w = Math.atan2(e.pos.x - A.x, e.pos.z - A.z) + .7; this.fly(e, A.x + Math.sin(w) * 52, A.y + 24, A.z + Math.cos(w) * 52, 34, 1.7, dt); e.look = BT.pos.clone(); e.g.p.jaw.rotation.x = damp(e.g.p.jaw.rotation.x, .6, 6, dt); if (a.k < N && a.t > .5 + a.k * .42) { const p = this.pl(a.k % 3 ? .5 : 1.3), j = a.k % 3 ? 11 : 1; this.ember(e, p.x + rand(-j, j), p.z + rand(-j, j), 8.5, 1.4, e.head.position, 16); a.k++; Snd.noise(.3, 800, .16, 0, 'bandpass', 250); } if (a.t > .5 + N * .42 + 1.4) { e.look = null; return 1; } return 0; } }; };
Boss.a_oil = function (e) { const N = 5; return { cd: 1.6, f: (a, dt) => { if (a.k < N && a.t > .3 + a.k * .55) { const V_ = BT.v || BT, T = 1.3, j = a.k % 2 ? 7 : 1; this.ember(e, BT.pos.x + V_.vel.x * T + rand(-j, j), BT.pos.z + V_.vel.z * T + rand(-j, j), 5.4, T, _b1.copy(e.hs[4].p).clone(), 9); a.k++; Snd.door(); } return a.t > .3 + N * .55 + .8 ? 1 : 0; } }; };
// 땅 가르기: 앞발을 세 번 내리찍고, 그때마다 금 여덟 줄이 뻗는다
Boss.a_quake = function (e) { return { cd: 1.4, f: (a, dt) => { const c = 1.5, i = Math.floor(a.t / c), u = a.t - i * c; if (i < 3) { a.rx = u < 1.2 ? -.3 : .06; if (a.k <= i) { a.k = i + 1; const p = this.pl(.6), yw = Math.atan2(p.x - e.pos.x, p.z - e.pos.z); this.spokes(e, e.pos.x, e.pos.z, 8, yw, 4.2, 92, 1.25, 22, '#8a62b0', q => { for (let j = 0; j < 4; j++) { const l = 20 + j * 19 + rand(-4, 4); this.thorn(e, q.x + Math.sin(q.yaw) * l, q.y, q.z + Math.cos(q.yaw) * l, rand(1.4, 2.2), 'crystal.body', MAT.std); } bdu(q.x + Math.sin(q.yaw) * 30, q.y, q.z + Math.cos(q.yaw) * 30, G.dustC(), 6, 9, 1.3); }); } } else a.rx = 0; return a.t > c * 3 + 1.2 ? 1 : 0; } }; };
// 얼음 물결: 곤봉을 내리찍으면 얼음 고리가 안쪽부터 차례로 솟는다
Boss.a_icewave = function (e) { const wind = { aRx: -2.95, aRz: -.05, fR: -.35, w: -.25, bx: -.38, hx: -.2, aLx: -2.5, tL: -.4, sL: .35, y: -.4 }, blow = { aRx: -.9, fR: -.1, w: 1.04, bx: .5, y: -1, aLx: .5, tL: -.6, sL: .6, tR: .35 }; return { cd: 1.5, o: wind, r: 4, f: (a, dt) => { if (!a.m) { a.m = 1; for (let i = 0; i < 5; i++) this.annulus(e, e.pos.x, e.pos.z, 12 + i * 15, 26 + i * 15, 1.4 + i * .4, 22, '#6d8fb8', (x, y, z) => this.thorn(e, x, y, z, rand(1.8, 2.8), 'ice.body', MAT.std)); } if (a.t < 1.1) this.turn(e, dt, .8); if (a.t > 1.2 && a.o === wind) { a.o = blow; a.r = 17; Snd.swing(); Boss.later(() => { Snd.boom(1.2); G.shake = 1; }, 180); } return a.t > 4.2 ? 1 : 0; } }; };
// 거울 빛: 세 줄기 빛이 노리는 사람에게 모인다
Boss.cross = function (e, x, z, n, y, w, T, dmg, c, from) { const L = 230; let h = 0; for (let i = 0; i < n; i++) { const yw = y + i / n * Math.PI; this.mark(1, x - Math.sin(yw) * L / 2, z - Math.cos(yw) * L / 2, { yaw: yw, w, l: L, c }, T, q => { if (!h && this.hit(q, 40)) { h = 1; this.hurt(e, dmg, x, z, 6); } const s = new V3(q.x, q.y + 2, q.z), t = s.clone().add(_b0.set(Math.sin(yw) * L, 0, Math.cos(yw) * L)); this.beam(s, t, .9, .4, c); if (!i) { this.beam(from(), new V3(x, q.y, z), 1.2, .4, c); Snd.noise(.4, 3000, .2, 0, 'bandpass', 700); Snd.tone(620, .4, 'sawtooth', .05, 0, .4); G.shake = Math.max(G.shake, .4); } }); } };
Boss.a_mirror = function (e) { const N = 4; return { cd: 1.3, fl: .08, lift: .35, f: (a, dt) => { const A = this.A; this.fly(e, A.x + Math.sin(e.t * .4) * 26, A.y + 30, A.z + Math.cos(e.t * .4) * 26, 13, 1, dt); if (a.k < N && a.t > .4 + a.k * 1.05) { const p = this.pl(.6); this.cross(e, p.x, p.z, 3, rand(TAU), 3.8, 1.3, 19, '#e0a05c', () => e.pos.clone()); a.k++; Snd.tone(900 + a.k * 120, .3, 'triangle', .07, 0, 1.6); } return a.t > .4 + N * 1.05 + 1.2 ? 1 : 0; } }; };
// 도는 빛줄기: 코어에서 여섯 갈래로 뻗고, 네 번 자리를 바꾼다
Boss.a_tcross = function (e) { const N = 4; return { cd: 1.2, f: (a, dt) => { if (a.k < N && a.t > .2 + a.k * 1.05) { const p = this.pl(.5), x = e.pos.x, z = e.pos.z; this.spokes(e, x, z, 6, Math.atan2(p.x - x, p.z - z), 4.2, 86, 1.3, 20, '#c8485a', q => { const s = new V3(q.x, q.y + 2, q.z); this.beam(s, s.clone().add(_b0.set(Math.sin(q.yaw) * q.l, 0, Math.cos(q.yaw) * q.l)), 2.2, .5, '#e0705c'); }); a.k++; Snd.tone(420 + a.k * 60, .3, 'sawtooth', .05, 0, 1.7); } return a.t > .2 + N * 1.05 + 1.4 ? 1 : 0; } }; };
document.getElementById('bRoll').addEventListener('pointerdown', e => { e.preventDefault(); Duel.roll(); });
