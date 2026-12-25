// ─────────────────────────────────────────────────────────────
// keep.js : 설정 · 난이도 · 화면 속도 자동 조절 · 저장 · 휴대폰 단추
// ─────────────────────────────────────────────────────────────
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, lsPut = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// ── 설정: 기기마다 기억한다 ──
const Opt = {
  d: { df: 1, q: 0, sens: 1, snd: 1, cam: 0, lv: null },
  load() { const o = lsGet('mars01.opt') || {}, d = this.d, n = (k, a, b, i) => { const v = o[k]; if (typeof v === 'number' && isFinite(v)) d[k] = i ? Math.round(clamp(v, a, b)) : clamp(v, a, b); }; n('df', 0, 2, 1); n('q', 0, 3, 1); n('sens', .3, 2.2); n('snd', 0, 1, 1); n('cam', 0, 4, 1); n('lv', 0, 4, 1); G.sens = d.sens; $('sens').value = d.sens; Snd.on = !!d.snd; G.camMode = d.cam; Perf.pick(d.q, true); this.show(); },
  put(k, v) { this.d[k] = v; lsPut('mars01.opt', this.d); },
  show() { const d = this.d; $('bQ').textContent = '화질 ' + ['자동', '낮음', '보통', '높음'][d.q]; $('bDf').textContent = '난이도 ' + DFN[Net.on ? 1 : d.df]; $('bDf').disabled = !!Net.on; $('bPh').hidden = !!Net.on || !!IN; $('bSnd').textContent = '소리 ' + (Snd.on ? '켜짐' : '꺼짐'); $('bView').textContent = '시점 ' + CAMS[G.camMode]; for (const b of $('dfs').children) { const on = +b.dataset.d === d.df; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); } },
  diff(i) { this.put('df', i); this.show(); Snd.ui(); }
};
// ── 난이도: 받는 피해, 몬스터 체력, 나타나는 수, 경주 상대의 속도. 함께하기에서는 모두 보통 ──
const DFN = ['쉬움', '보통', '어려움'], DFV = { hurt: [.5, 1, 1.4], hp: [.75, 1, 1.25], num: [.7, 1, 1.25], race: [.92, 1, 1.05], heal: [15, 9, 6] };
const df = k => DFV[k][Net.on ? 1 : Opt.d.df];
// 짧은 사이에 거듭 쓰러지면 난이도를 낮출 수 있다고 한 번 알려 준다
function fell() { if (Net.on || Opt.d.df === 0 || Opt.told) return; const L = Opt.falls = (Opt.falls || []).filter(t => G.time - t < 300 && t <= G.time); L.push(G.time); if (L.length > 2) { Opt.told = 1; G.say('RATTY-11', `힘들면 메뉴에서 난이도를 ${DFN[Opt.d.df - 1]}으로 낮춰도 돼요. 이야기는 똑같이 이어져요.`); } }

// ── 화면 속도: 느리면 한 단계씩 가볍게, 여유가 있으면 다시 또렷하게 ──
// s 해상도, lm 자세한 모델을 쓰는 거리, fm 작은 소품이 보이는 거리, sh 그림자를 몇 장면마다 그리는지
const QLV = [{ s: 1, lm: 1, fm: 1, sh: 1 }, { s: .86, lm: .8, fm: .9, sh: 1 }, { s: .72, lm: .62, fm: .78, sh: 2 }, { s: .6, lm: .48, fm: .66, sh: 2 }, { s: .5, lm: .36, fm: .55, sh: 3 }];
const Perf = {
  lv: 0, auto: true, acc: 0, n: 0, good: 0, ceil: 0, floor: 0, t: 0, trial: null,
  set(o) { R.scale = o.s; R.lm = o.lm; R.fm = o.fm; R.sh = o.sh; if (R.renderReady) { R.resize(); World.last && World.last.set(1e9, 0, 0); } },
  pick(q, boot) { this.auto = q === 0; if (q) this.set([null, QLV[3], { s: 1, lm: 1, fm: 1, sh: 1 }, { s: 1.33, lm: 1.35, fm: 1.2, sh: 1 }][q]); else { this.lv = Opt.d.lv ?? (matchMedia('(pointer:coarse)').matches ? 1 : 0); this.reset(); this.set(QLV[this.lv]); } },
  reset() { this.acc = this.n = this.good = 0; this.trial = null; }, to(l) { this.lv = l; this.set(QLV[l]); this.acc = this.n = 0; Opt.put('lv', l); },
  // 2초마다 평균을 본다. 낮춰도 빨라지지 않으면 화면 탓이 아니므로 (절전 모드의 30장면 등) 되돌린다
  tick(raw) {
    if (!this.auto || raw > .3) return; this.t += raw; this.acc += raw; if (++this.n < 20 || this.acc < 2) return; const a = this.acc / this.n, T = this.trial; this.acc = this.n = 0;
    if (T && T.up) { this.trial = null; if (a > .0225) { this.ceil = this.t + 240; return this.to(this.lv + 1); } }
    else if (T) { if (a > T.a * .93 && a > .0225) { if (this.lv - T.l >= 2 || this.lv === 4) { this.floor = this.t + 180; this.trial = null; return this.to(T.l); } } else if (a < T.a * .93) this.trial = null; }
    if (a > .0245 && this.t > this.floor) { this.good = 0; if (this.lv < 4) { this.trial ||= { l: this.lv, a }; this.to(this.lv + 1); } }
    else if (a < .0185) { if (++this.good >= 8 && this.lv > 0 && this.t > this.ceil) { this.good = 0; this.trial = { up: 1 }; this.to(this.lv - 1); } } else this.good = 0;
  }
};

// ── 저장: 이야기를 세 개까지 보관하고, 로그인했으면 내 계정에도 넣어 다른 기기에서 잇는다 ──
// KEY 에는 가장 최근 이야기, mars01.olds 에는 나머지. 계정에는 이야기마다 문서 하나
const OLDS = 'mars01.olds', okSave = d => d && typeof d === 'object' && Number.isFinite(d.step) && Number.isFinite(d.x) && Number.isFinite(d.z) && Array.isArray(d.got), newPid = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const Keep = {
  db: null, st: 'off', base: 0, sent: -1e9, at: 0, busy: 0, next: null,
  list() { const m = lsGet(KEY), o = lsGet(OLDS), L = []; for (const d of [m, ...(Array.isArray(o) ? o : [])]) if (okSave(d)) L.push(d); return L; },
  write(L) { L.sort((a, b) => (b.at || 0) - (a.at || 0)); const a = lsPut(KEY, L[0] || null), b = lsPut(OLDS, L.length > 1 ? L.slice(1) : null); return a && b; },
  adopt() { const L = this.list(); let c = 0; for (const d of L) if (typeof d.pid !== 'string') { d.pid = newPid(); d.at = d.at || 1; c = 1; } if (c) this.write(L); },
  put(d, force) { // 지금 이야기를 넣는다. 같은 이야기의 옛 기록만 바뀐다
    if (!okSave(d)) return; const m = lsGet(KEY); let ok; if (okSave(m) && m.pid !== d.pid && m.step > 0) { const L = this.list().filter(q => q.pid !== d.pid); L.push(d); ok = this.write(L); } else ok = lsPut(KEY, d); this.ok = ok; if (ok) this.at = Date.now(); else if (!this.db && !this.warn) { this.warn = 1; toast('이 브라우저에는 저장할 수 없습니다. 창을 닫으면 진행이 사라집니다', 6); } this.push(d, force);
  },
  async push(d, force) { if (!this.db || d.step < 1) return; const now = performance.now(); if (this.busy || now - this.sent < (force ? 4000 : 60000)) { if (force && this.busy) this.next = d; return; } this.busy = 1; this.sent = now; const j = JSON.stringify(d); try { await this.db.doc(`data/users/${this.uid}/${d.pid}`).set({ j, at: d.at }); this.st = 'on'; } catch (e) { this.st = 'err'; } this.busy = 0; const n = this.next; this.next = null; if (n) { this.sent = -1e9; this.push(n, true); } },
  async cloud() {
    this.adopt(); this.title(); if (!window.claude || !window.claude.use) return; try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (typeof id !== 'string' || !id) return; const s = await Promise.race([db.collection('data/users/' + id).get(), new Promise((_, n) => setTimeout(() => n(new Error('slow')), 12000))]); const L = []; for (const q of s.docs) { try { const d = JSON.parse(q.data().j); if (okSave(d) && typeof d.pid === 'string') L.push(d); } catch { } } this.uid = id; this.db = db; this.st = 'on'; this.merge(L); this.fill(L);
    } catch (e) { this.st = 'err'; }
  },
  async fill(L) { // 이 기기에만 있던 이야기를 계정에 올린다
    const C = new Map(L.map(d => [d.pid, d.at || 0])); for (const d of this.list()) if (d.step > 0 && d.pid !== G.pid && !(C.get(d.pid) >= (d.at || 0))) try { await this.db.doc(`data/users/${this.uid}/${d.pid}`).set({ j: JSON.stringify(d), at: d.at || 1 }); } catch { return; }
  },
  merge(L) { // 같은 이야기는 더 나중에 저장한 쪽을 쓴다. 이미 옛 기록으로 놀고 있으면 새 이야기로 갈라 둘 다 남긴다
    const playing = G.state !== 'title' && G.state !== 'load' && G.pid, H = new Map(); for (const d of this.list()) H.set(d.pid, d); for (const d of L) { const h = H.get(d.pid); if (playing && d.pid === G.pid && (d.at || 0) > this.base) { G.pid = newPid(); if (h) { h.pid = G.pid; H.set(G.pid, h); } H.set(d.pid, d); } else if (!h || (d.at || 0) > (h.at || 0)) H.set(d.pid, d); } this.write([...H.values()]); if (!playing) this.title();
  },
  drop(pid) { this.write(this.list().filter(d => d.pid !== pid)); if (this.db) try { this.db.doc(`data/users/${this.uid}/${pid}`).delete().catch(() => { }); } catch { } this.title(); this.draw(); },
  sum(d) { const m = Math.round((d.time || 0) / 60), n = d.step >= 7 ? '자유 탐험' : d.step === 6 ? '귀환 직전' : d.step === 5 ? '분화구 앞' : `부품 ${d.got.length} / 7`; return `${n} · ${m > 59 ? `${m / 60 | 0}시간 ` : ''}${m % 60}분 플레이`; },
  ago(t) { if (!(t > 1e6)) return ''; const s = (Date.now() - t) / 1000; return s < 90 ? '방금 저장' : s < 5400 ? `${Math.round(s / 60)}분 전 저장` : s < 129600 ? `${Math.round(s / 3600)}시간 전 저장` : `${Math.round(s / 86400)}일 전 저장`; },
  title() { const L = this.list().filter(d => d.step > 0), d = L[0]; $('bCont').hidden = !d; $('bCont').classList.toggle('p', !!d); $('bGo').classList.toggle('p', !d); $('bGo').textContent = d ? '새 여정' : '여정 시작'; if (d) { $('bCont').textContent = `이어하기 · ${String(d.name || '대원').slice(0, 12)}`; if (!$('name').value && document.activeElement !== $('name')) $('name').value = String(d.name || '').slice(0, 12); } $('bSl').hidden = L.length < 2; },
  slots(on, msg) { $('slots').classList.toggle('on', on); $('title').classList.toggle('on', !on); $('slM').textContent = msg || ''; this.del = null; if (on) this.draw(); Snd.ui(); },
  draw() { const B = $('slB'); B.replaceChildren(...this.list().filter(d => d.step > 0).map(d => { const r = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), g = document.createElement('button'), x = document.createElement('button'); r.className = 'aa sl'; b.textContent = String(d.name || '대원').slice(0, 12); s.textContent = [this.sum(d), this.ago(d.at)].filter(Boolean).join(' · '); const del = this.del === d.pid; g.textContent = del ? '그대로 두기' : '이어하기'; g.className = del ? '' : 'p'; x.textContent = del ? '정말 지우기' : '지우기'; g.onclick = () => { if (del) { this.del = null; return this.draw(); } $('slots').classList.remove('on'); contGame(d.pid); }; x.onclick = () => { if (!del) { this.del = d.pid; return this.draw(); } this.del = null; $('slM').textContent = ''; this.drop(d.pid); if (!this.list().length) this.slots(false); }; const w = document.createElement('span'); w.append(g, x); r.append(b, s, w); return r; })); },
  line() { $('svL').textContent = Net.on ? '함께하기의 진행은 저장하지 않습니다.' : IN ? '건물 밖에서 이어집니다. ' + this.where() : this.where(); }, where() { return this.ok === false && this.st !== 'on' ? '이 브라우저에는 저장할 수 없습니다.' : this.st === 'on' ? '자동 저장됨. 내 claude.ai 계정에도 보관되어 다른 기기에서 이어집니다.' : '이 기기에 자동 저장됨.'; }
};
function save(force) { if (Net.on) return; Keep.put(snap(), force === true); }
function load(pid) { const L = Keep.list(); return pid ? L.find(d => d.pid === pid) || null : L[0] || null; }
const canSave = () => !Net.on && ['play', 'pause'].includes(G.state) && G.pid && !P.dead && !G.cine && !G.talk && !G.boss && !Side.busy() && !G.tr;

// 화면 요소가 준비된 뒤 boot() 에서 한 번 부른다
function keepInit() {
  $('bPh').onclick = () => { pause(false); Photo.toggle(true); };
// ── 창을 떠날 때: 멈추고 저장하고 소리를 끈다 ──
function away() { if (canSave()) save(true); if (!Net.on && G.state === 'play' && !G.cine) pause(true); for (const k in K) K[k] = false; I.fire = I.alt = I.guard = false; I.stick = I.look = null; I.mx = I.my = 0; $('stick').style.display = 'none'; try { Snd.c && Snd.c.suspend(); } catch { } }
document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else { Perf.reset(); try { Snd.c && Snd.c.resume(); } catch { } } }); addEventListener('pagehide', () => { if (canSave()) save(true); });
addEventListener('pointerdown', () => { const c = Snd.c; if (c && c.state !== 'running' && c.state !== 'closed') try { c.resume(); } catch { } }, true);
// 그래픽 메모리를 빼앗기면 (휴대폰에서 앱을 오갈 때) 저장해 두고 돌아오면 이어 간다
$('c').addEventListener('webglcontextlost', e => { e.preventDefault(); R.lost = 1; if (canSave()) save(true); if (G.state === 'play' && !Net.on) pause(true); $('gl').classList.add('on'); }); $('c').addEventListener('webglcontextrestored', () => { R.lost = 0; $('gl').classList.remove('on'); setTimeout(() => R.resize(), 60); });

// ── 단추 ──
for (const b of $('dfs').children) b.onclick = () => Opt.diff(+b.dataset.d); $('bDf').onclick = () => Opt.diff((Opt.d.df + 1) % 3);
$('bSl').onclick = () => Keep.slots(true); $('slX').onclick = () => Keep.slots(false);
const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); $('bFs').hidden = !fsOK; $('bFs').onclick = () => { try { const e = document.documentElement, r = document.fullscreenElement ? document.exitFullscreen() : (e.requestFullscreen || e.webkitRequestFullscreen).call(e); r && r.catch && r.catch(() => { $('bFs').hidden = true; }); } catch { $('bFs').hidden = true; } }; document.addEventListener('fullscreenchange', () => $('bFs').textContent = document.fullscreenElement ? '창으로 보기' : '전체 화면');
// 휴대폰: 발사를 누른 채 끌면 조준, 탈것을 길게 누르면 골라 부르기, 수리 단추
{
  const f = $('bFire'); let q = null; f.addEventListener('pointerdown', e => { q = [e.pointerId, e.clientX, e.clientY]; try { f.setPointerCapture(e.pointerId); } catch { } }); f.addEventListener('pointermove', e => { if (!q || q[0] !== e.pointerId) return; I.lx += (e.clientX - q[1]) * 2.4; I.ly += (e.clientY - q[2]) * 2.4; q[1] = e.clientX; q[2] = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) f.addEventListener(k, () => q = null);
  const r = $('bRide'); let tm = 0, held = false; r.addEventListener('pointerdown', () => { held = false; clearTimeout(tm); tm = setTimeout(() => { held = true; garage(true); }, 380); }); for (const k of ['pointerup', 'pointercancel']) r.addEventListener(k, () => clearTimeout(tm)); r.addEventListener('click', e => { if (held) { held = false; e.stopImmediatePropagation(); } }, true); r.addEventListener('contextmenu', e => e.preventDefault());
  $('bFix').onclick = () => { if (G.state === 'play' && !P.dead) rattyAct(true); };
}
}
function garage(on) { const g = $('gr'); if (on) g.replaceChildren(...VK.filter(k => Vs[k].own && P.v !== Vs[k]).map(k => { const b = document.createElement('button'); b.textContent = Vs[k].d.name; b.onclick = () => { garage(false); callVehicle(k); }; return b; })); g.classList.toggle('on', on && g.childElementCount > 0); if (on) G.grT = 6; }
function touchHud(dt) { const b = $('bFix'), s = P.hp < 75 && !P.dead && !G.pic, c = Math.ceil(G.rcd || 0); if (s !== this_.s) b.classList.toggle('on', this_.s = s); if (s && c !== this_.c) { this_.c = c; b.textContent = c > 0 ? c : '수리'; b.classList.toggle('wt', c > 0); } if (G.grT > 0 && (G.grT -= dt) <= 0) garage(false); if (!this_.r && G.time > 2 && innerHeight > innerWidth * 1.1) { this_.r = 1; toast('가로로 돌리면 더 넓게 보입니다', 4); } }
const this_ = {};
