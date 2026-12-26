// ─────────────────────────────────────────────────────────────
// game.js : 입력 · 카메라 · 전투 · 임무 · HUD · 메인 루프
// ─────────────────────────────────────────────────────────────
const $ = i => document.getElementById(i), KEY = 'mars01.save.v2';
const G = window.G = {
  state: 'load', scene: null, name: '', step: 0, energy: 1, enLock: 0, boosting: false, shake: 0, fight: 0, kills: 0, shots: [], tgt: null, tgtT: 0, time: 0, camMode: 0, got: [], logs: [], backs: [], fit: 0, eden: 0, arc: 0, jet: 0, wp: null, beat: 0, cine: null, fireT: 0, parts: 0, spawnT: 4, idle: 0,
  dustC() { return ['#c99a86', '#dcb497', '#bd8f84', '#c1805f', '#b5ad86', '#d3bda6', '#e6ebf0', '#b98a80', '#cfa78c'][World.bio]; }
};
const PN = () => G.name || '대원';
// ── 입력 ──
const K = {}, I = { mx: 0, my: 0, fire: false, alt: false, guard: false, lx: 0, ly: 0, touch: false, stick: null, look: null };
const cam = { yaw: Math.PI, pitch: -.08, d: 5, p: new V3(), idle: 9, fov: 62, sh: .55, init: false };
function press(c) {
  if (G.state === 'play') {
    if (G.cine) { if (['Enter', 'Space', 'KeyF', 'Escape'].includes(c)) G.cine.skip = true; return; }
    if (G.talk) return c === 'Escape' && !G.talk.esc || c === 'KeyP' ? pause(true) : Talk.key(c); if (c === 'Enter') { subT = 0; return; }
    if (G.pic) { if (c === 'KeyT' || c === 'Escape') Photo.toggle(false); else if (c === 'KeyF' || c === 'Space') I.fire = true; else if (c === 'KeyP') pause(true); return; }
    if (Net.on && Net.key(c)) return; if (c === 'KeyF') interact(); else if (c === 'KeyJ') Note.toggle(); else if (c === 'KeyG') rattyAct(); else if (c === 'KeyC' || c === 'KeyV') setCam((G.camMode + 1) % 5); else if (c === 'KeyM') toggleMap();
    else if (/^Digit[1-7]$/.test(c)) callVehicle(c === 'Digit6' && Vs.walker.own && (P.v === Vs.robot || !Vs.robot.own) ? 'walker' : VK[+c[5] - 1]); else if (c === 'Escape' || c === 'KeyP') pause(true);
  } else if (G.state === 'pause' && (c === 'Escape' || c === 'KeyP')) pause(false); else if (G.state === 'map' && (c === 'KeyM' || c === 'Escape')) toggleMap(); else if (G.state === 'net' && (c === 'KeyJ' || c === 'Escape')) Net.panel(false); else if (G.state === 'note' && (c === 'KeyJ' || c === 'Escape')) Note.toggle(false); else if (G.state === 'story' && ['Enter', 'Space', 'KeyF'].includes(c)) nextStory();
}
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && !e.isComposing) $('lob').classList.contains('on') ? Net.enter() : G.state === 'title' && startGame(); return; } if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!K[e.code] && !e.repeat) press(e.code); K[e.code] = true; });
addEventListener('keyup', e => K[e.code] = false); addEventListener('blur', () => { for (const k in K) K[k] = false; I.fire = I.alt = I.guard = false; });
const cv = $('c'); let drag = null;
const locked = () => document.pointerLockElement === cv;
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') return; if (G.state === 'story') return nextStory(); if (G.state !== 'play') return; if (G.cine) { G.cine.skip = true; return; } if (G.talk) { if (!(G.talk.w > 0)) Talk.next(); return; }
  if (!locked()) { try { const r = cv.requestPointerLock(); r && r.catch && r.catch(() => { if (!G.ever) G.noLock = 1; }); } catch { if (!G.ever) G.noLock = 1; } drag = e.button === 2 ? 1 : drag; }
  if (e.button === 0 && G.pic) G.pic.want = 1;
  if (e.button === 0 && (locked() || G.noLock || G.started)) I.fire = true; if (e.button === 2) drag = 1; G.started = 1;
});
addEventListener('pointerup', e => { if (e.pointerType === 'touch') return; I.fire = false; drag = null; });
// 두 단추를 함께 눌러도 따로 알아듣게
cv.addEventListener('mousedown', e => { if (e.button === 2 && G.state === 'play' && !I.touch) I.alt = true; }); addEventListener('mouseup', e => { if (e.button === 2) I.alt = false; else if (e.button === 0) I.fire = false; });
addEventListener('mousemove', e => { if (G.state !== 'play' || I.touch || G.talk) return; if (locked() || G.noLock || drag) { I.lx += clamp(e.movementX, -160, 160); I.ly += clamp(e.movementY, -160, 160); } });
addEventListener('mousemove', e => { G.mx = e.clientX / innerWidth * 2 - 1; });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (G.pic) G.pic.fov = clamp(G.pic.fov + Math.sign(e.deltaY) * 4, 12, 60); else if (G.state === 'play') cam.zoom = clamp((cam.zoom || 1) + Math.sign(e.deltaY) * .08, .7, 1.5); }, { passive: true });
document.addEventListener('pointerlockchange', () => { if (locked()) { G.ever = 1; G.noLock = 0; } if (!locked() && G.state === 'play' && !I.touch && !G.noLock && !G.cine && !G.talk) pause(true); });
// 터치
function enableTouch() { if (I.touch) return; I.touch = true; document.body.classList.add('touch'); }
addEventListener('touchstart', enableTouch, { passive: true });
cv.addEventListener('touchstart', e => { e.preventDefault(); if (G.state === 'story') return nextStory(); if (G.cine) { G.cine.skip = true; return; } if (G.talk) { if (!(G.talk.w > 0)) Talk.next(); return; } for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && !I.stick) { I.stick = { id: t.identifier, x: t.clientX, y: t.clientY }; $('stick').style.cssText = `display:block;left:${t.clientX}px;top:${t.clientY}px`; } else if (!I.look) I.look = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: false });
cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (I.stick?.id === t.identifier) { const dx = t.clientX - I.stick.x, dy = t.clientY - I.stick.y, l = Math.hypot(dx, dy) || 1, k = Math.min(l, 52); I.mx = dx / l * k / 52; I.my = -dy / l * k / 52; $('knob').style.transform = `translate(${dx / l * k}px,${dy / l * k}px)`; } else if (I.look?.id === t.identifier) { I.lx += (t.clientX - I.look.x) * 2.4; I.ly += (t.clientY - I.look.y) * 2.4; I.look.x = t.clientX; I.look.y = t.clientY; } } }, { passive: false });
const tend = e => { for (const t of e.changedTouches) { if (I.stick?.id === t.identifier) { I.stick = null; I.mx = I.my = 0; $('stick').style.display = 'none'; $('knob').style.transform = ''; } if (I.look?.id === t.identifier) I.look = null; } }; cv.addEventListener('touchend', tend); cv.addEventListener('touchcancel', tend);
for (const [id, on, off] of [['bFire', () => I.fire = true, () => I.fire = false], ['bJump', () => K.Space = true, () => K.Space = false], ['bBoost', () => K.ShiftLeft = true, () => K.ShiftLeft = false], ['bGrab', () => I.alt = true, () => I.alt = false], ['bGuard', () => I.guard = true, () => I.guard = false]]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); on(); }); for (const q of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(q, off); }
$('prompt').addEventListener('click', () => press('KeyF')); $('prompt2').addEventListener('click', e => { e.stopPropagation(); press('KeyG'); }); $('bCam').onclick = () => press('KeyC'); $('bMenu').onclick = () => pause(true); $('bPic').onclick = () => Net.strip(); $('bShot').onclick = () => { if (G.pic) I.fire = true; }; $('bPicX').onclick = () => Photo.toggle(false); $('noteX').onclick = () => Note.toggle(false); $('bNote').onclick = () => { pause(false); Net.on ? Net.panel(true) : Note.toggle(true); };
$('bRide').onclick = () => { const o = VK.filter(k => Vs[k].own); if (!o.length) return toast('아직 등록된 탈것이 없습니다'); if (P.v) return interact(); callVehicle(o[((o.indexOf(G.lastV) < 0 ? -1 : o.indexOf(G.lastV)) + 1) % o.length]); };

// ── 자막 / 토스트 / 이야기 ──
const subQ = []; let subT = 0, toastT = 0;
G.say = (who, txt, d) => subQ.push([who, txt, d || Math.max(2.6, txt.length * .095)]);
function showSub(w, t) { $('sub').innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = w; b.className = w === 'RATTY-11' ? 'r' : w === '지구 관제' ? 'e' : w === 'TERRA-0' ? 'x' : w === '기억' ? 'm' : w === PN() ? '' : 'n'; s.textContent = t; $('sub').append(b, s); $('sub').classList.add('on'); if (w === 'RATTY-11') Snd.chirp(); else if (w === 'TERRA-0') Snd.tone(95, 1.1, 'sine', .12, 0, 1.3, true); }
function subs(dt) { if (!G.talk && (subT -= dt) <= 0) { const n = subQ.shift(); if (n) { if (n[0] === '기억') Story.flash(); showSub(n[0], n[1]); subT = n[2]; } else $('sub').classList.remove('on'); } if ((toastT -= dt) < 0) $('toast').classList.remove('on'); }
function toast(t, d = 2.2) { $('toast').textContent = t; $('toast').classList.add('on'); toastT = d; }
function banner(a, b) { $('banner').classList.remove('ar'); $('bnA').textContent = a; $('bnB').textContent = b; const e = $('banner'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
const STORY = ['지구는 마침내 테라포밍 기술을 손에 넣었다.', '첫 번째 대상은 화성. 관측 코드 “Planet-ver.34”.', '하지만 원인을 알 수 없는 사고로 화성의 테라포밍 기지는 전부 파괴됐다.', '생태계는 뒤틀렸고, 폐허 위로 낯선 것들이 태어났다.', '생존자는 단 한 명. 유일한 귀환선은 개척 구역의 정반대편, 북동쪽 끝 발사장에 있다.'];
let stI = 0; function showStory() { $('story').classList.remove('on'); setTimeout(() => { if (G.state !== 'story') return; $('stT').textContent = STORY[stI]; $('story').classList.add('on'); }, 260); clearTimeout(G.stTm); G.stTm = setTimeout(nextStory, 4600); }
function nextStory() { if (G.state !== 'story') return; Snd.ui(); if (++stI >= STORY.length) return beginPlay(true); showStory(); }

// ── 임무 ──
// 단계: 0 보드, 1 첫 부품, 2 흩어진 부품 여섯 개(순서 자유), 3 기록 보관소, 4 조립동, 5 분화구, 6 탑승, 7 자유 탐험
const Q = [
  { t: '호버 보드 Hover-01에 타기', at: () => Vs.board.pos, on() { G.say('RATTY-11', `${PN()}! 살아 있었군요. 저도 금이 좀 갔지만 작동은 합니다.`); G.say(PN(), '……여기가 어디지. 아무것도 기억이 안 나.'); G.say('RATTY-11', '화성이에요. 머리를 세게 부딪혔나 봐요. 우주선 옆에 비행 기록 장치가 떨어져 있네요. 들어 볼까요?'); } },
  { t: '관제동에서 비상 전원 셀 찾기', on() { G.say('RATTY-11', '귀환선은 개척 구역 정반대편, 북동쪽 끝 아틀라스 발사장에 있어요. 띄우려면 부품 일곱 개가 필요합니다.'); G.say('RATTY-11', '첫 번째는 비상 전원 셀. 동쪽에 보이는 큰 관제동 안에 있어요. 지도에 위치를 표시해 뒀습니다.'); toast(I.touch ? '메뉴에서 지도를 열 수 있습니다' : 'M 지도', 6); } },
  { t: '흩어진 부품 찾기', on() { G.say('RATTY-11', '남은 부품은 여섯 개. 사방에 흩어져 있어요. 어디부터 갈지는 대원님이 정하세요.'); G.say('RATTY-11', '지도에서 가고 싶은 곳을 누르면 제가 방향을 잡아 드릴게요.'); } },
  { t: '기록 보관소에서 사고의 원인 찾기', on() { } },
  { t: '발사장 조립동에서 귀환선 고치기', on() { G.say('RATTY-11', '조립동은 북동쪽 발사장에 있어요. 부품을 끼우고 발사 승인을 받으면 됩니다.'); } },
  { t: '분화구에서 TERRA-0 만나기', on() { } },
  { t: '귀환선에 탑승', at: () => G.gate, on() { } },
  { t: '화성을 자유롭게 탐험', on() { } },
];
// 장소별 임무. on: 처음 다가갔을 때, done: 부품을 손에 넣었을 때
const SQ = [
  { name: '비상 전원 셀', on() { }, done() { } },
  { name: '장거리 안테나', on() { G.say('RATTY-11', '저 기울어진 탑이 대기 생성탑이에요. 꼭대기라면 신호가 지구까지 닿을 겁니다.'); }, done() { } },
  { name: '암호화 통신 칩', on() { G.say('RATTY-11', '화물 터미널입니다. 통신 회선을 지켜 줄 암호화 칩이 저 안 어딘가에 있어요.'); }, done() { G.say('RATTY-11', '통신 칩 확보! 배달은 우리가 대신 할게요.'); } },
  { name: '로켓 연료봉', on() { G.say('RATTY-11', '연료 정제소예요. 아직 압력이 남아 있어요. 조심해서 들어가요.'); }, done() { G.say('RATTY-11', '연료 확보. 살살 다뤄 주세요. 저 말고 연료봉을요.'); } },
  { name: '생체 산소 필터', on() { G.say('RATTY-11', '저 유리 돔이 온실이에요. 거의 성공할 뻔했던 구역이죠.'); }, done() { G.say('RATTY-11', '산소 필터 확보. 이 숲이 아직 숨을 쉬고 있다는 뜻이에요.'); } },
  { name: '항법 코어', on() { G.say('RATTY-11', '호수 한가운데 연구소가 있어요. 호버 장치는 물 위도 달립니다!'); }, done() { G.say('RATTY-11', '항법 코어 온라인. 지구까지의 경로가 계산됩니다. 2억 2,500만 킬로미터.'); } },
  { name: '점화 장치', on() { G.say('RATTY-11', '기온 급강하. 냉각탑 안에 아주 큰 게 자고 있어요. 자는 척하는 것 같기도 하고요.'); }, done() { G.say('RATTY-11', '점화 장치 확보. 얼음은 털어 내고 실을게요.'); } },
  { on() { }, done() { } },
];
const ST = [];
function buildSites(sc) {
  const ship = M('ship'), f = NOFLAT[0]; delete ship.p; ship.position.set(f.x, f.y - .5, f.z); ship.rotation.y = 2.5; sc.add(ship); G.ship = ship; for (const [a, b, r] of [[0, 0, 3.6], [0, 5, 2.6], [0, -5, 3]]) World.statics.push({ x: f.x + Math.sin(2.5) * b, z: f.z + Math.cos(2.5) * b, r, y: f.y + 4 });
  buildFacs(sc);
  SITES.forEach((t, i) => {
    const g = i < 7 ? new THREE.Group() : M(t.geo); g.position.set(t.x, t.y, t.z); g.rotation.y = t.yaw; sc.add(g); const w = (x, z) => [t.x + Math.cos(t.yaw) * x + Math.sin(t.yaw) * z, t.z - Math.sin(t.yaw) * x + Math.cos(t.yaw) * z]; const o = { t, g, w, st: 0 };
    if (i === 7) for (const [x, z, r] of t.col) { const q = w(x, z); World.statics.push({ x: q[0], z: q[1], r, y: t.y + 9 }); }
    if (i < 7) o.p = FACS[i].door; else if (0) { const q = w(0, t.ped), pd = M('pedestal'); pd.position.set(q[0], t.y + .35, q[1]); sc.add(pd); World.statics.push({ x: q[0], z: q[1], r: 1.1, y: t.y + 1.6 }); o.item = M(t.item); o.item.position.set(q[0], t.y + 2.5, q[1]); o.item.scale.setScalar(1.25); sc.add(o.item); o.p = new V3(q[0], t.y + 1.4, q[1]); }
    else { o.p = null; G.rocket = M('rocket'); G.rocket.position.set(t.x, t.y + 1.2, t.z); sc.add(G.rocket); World.statics.push({ x: t.x, z: t.z, r: 6.5, y: t.y + 40 }); const q = w(0, 10); G.gate = new V3(q[0], t.y + 1, q[1]); o.p = new V3(t.x, t.y + 9, t.z); }
    ST.push(o);
  });
}
// 지금 할 수 있는 장소 번호들
const active = () => G.step === 1 ? [0] : G.step === 2 ? [1, 2, 3, 4, 5, 6].filter(i => !G.got.includes(i)) : [];
// 화면 표시: 직접 찍은 목적지 > 첫 탈것·귀환선 > 가까이 온 부품. 멀리 있는 부품은 지도에만 나온다
function target() { if (!IN && Side.busy()) return Side.mark(); if (Net.on) return Net.mark(); if (!IN && Ev.mark) return Ev.mark; if (IN) { let b = null, bd = 1e9; for (const p of IN.targets) { const d = p.distanceTo(P.pos); if (d < bd) { bd = d; b = p; } } return b; } if (G.wp) return G.wp; const sm = Story.mark(); if (sm) return sm; const q = Q[G.step]; if (q.at) return q.at(); let b = null, bd = 170; for (const i of active()) { const d = Math.hypot(ST[i].t.x - P.pos.x, ST[i].t.z - P.pos.z); if (d < bd) { bd = d; b = ST[i].p; } } return b; }
function objText() { $('obj').textContent = IN && IN.gt || Side.obj() || Story.obj() || Q[G.step].t; G.obT = 7; $('obj').classList.remove('new'); void $('obj').offsetWidth; $('obj').classList.add('new'); }
function setStep(n, quiet) { G.step = n; objText(); if (!quiet) { Q[n].on(); save(); Story.card(); } }
function finish(i) {
  const q = SQ[i], s = ST[i]; if (G.wp && Math.hypot(G.wp.x - s.t.x, G.wp.z - s.t.z) < 60) G.wp = null; P.hp = 100;
  if (G.got.includes(i)) return; G.got.push(i); s.st = 9; gainScrap(10, 1); FX.spark(_v.copy(P.pos).setY(P.pos.y + 1.6), 26, '#ffe2ae', 9); if (IN) IN.go(); banner(q.name, `귀환 부품 ${G.got.length} / 7`); Snd.get(); q.done();
  Story.part(i);
}
function quests(dt) {
  if (IN) return IN.update(dt);
  ST.forEach(o => { if (o.item && o.item.visible) { o.item.rotation.y += dt * 1.1; o.item.position.y = o.t.y + 2.55 + Math.sin(U.uTime.value * 1.8) * .14; } });
  if (G.wp && Math.hypot(G.wp.x - P.pos.x, G.wp.z - P.pos.z) < (G.wp.r || (P.v ? 18 : 12))) { G.wp = null; toast('목적지 도착'); Snd.get(); }
  for (const i of active()) {
    const q = SQ[i], s = ST[i], d = Math.hypot(P.pos.x - s.t.x, P.pos.z - s.t.z); if (!s.met && d < 150) { s.met = 1; q.on(); }
    if (!s.st && d < 75) { s.st = 1;
      if (0) { for (const [x, z] of [[-15, 9], [14, 11], [0, -17]]) { const p = s.w(x, z); spawn('node', p[0], p[1], { tag: 'node', sc: 1.35 }); } spawnAt(s, 'crab', 2); }
      else if (0) { const p = s.w(0, 12); const e = spawn('golem', p[0], p[1], { tag: 'guard', sc: 1.35, hp: 1.5 }); e.aggro = 0; s.mob = e; }
      else if (q.kind === 'boss') { const p = s.w(0, 22); G.boss = spawn('boss', p[0], p[1], { tag: 'boss' }); G.boss.aggro = 999; G.say('TERRA-0', '……외부…… 개입…… 감지……'); banner('TERRA-0', '폭주한 테라포밍 코어'); }
      else spawnAt(s, pick(BIOMES[World.bio].mob.filter(k => k !== 'worm' && k !== 'golem')), 2);
    }
    if (q.kind === 'boss' && s.st === 1 && G.boss) { if (d > 170) { killE(G.boss, E.indexOf(G.boss)); G.boss = null; s.st = 0; } else G.boss.aggro = 999; }
    if (q.kind === 'defend' && s.st === 2) {
      if (d > 160) { s.st = 1; $('ring').classList.remove('on'); toast('신호 송출이 끊겼습니다'); }
      else if (d < 48 && !P.dead) { const a = Math.floor(s.up * 5); s.up += dt / 26; $('ring').style.setProperty('--p', s.up); if (Math.floor(s.up * 5) > a) spawnAt(s, pick(['blob', 'crab', 'blob', 'worm']), 2, 45); }
      if (s.up >= 1) { s.st = 3; $('ring').classList.remove('on'); finish(i); }
    }
  }
}
function spawnAt(s, k, n, r = 44) { for (let i = 0; i < n; i++) { const a = rand(TAU); spawn(k, s.t.x + Math.sin(a) * r, s.t.z + Math.cos(a) * r, { aggro: r > 30 ? 40 : 0 }); } }
G.onKill = e => { if (Net.on) return Net.killed(e); if (IN && e.mi !== undefined) IN.f.dead.add(e.mi); if (Side.kill(e)) return; if (0) { const n = E.filter(q => q.tag === 'node' && q.hp > 0).length; toast(n ? `남은 노드 ${n}` : '저장소 봉인 해제'); if (!n) { ST[3].st = 5; Snd.get(); } } if (e.k === 'mule') Story.won(e); else gainScrap(SCRAP[e.k]); };
// 상호작용 후보: [화면 위치, 글자, 동작, 보조글자]
function candidate() {
  if (P.dead || G.cine || G.tr || G.talk) return null; const p = P.pos; const fc = Fight.cand(); if (fc) return fc; if (G.pic) return null; if (IN && IN.duel && !P.v && !G.drop && myBot().own && IN.cur && IN.cur.id === 'hall') return [_v.copy(p).setY(p.y + 2.2).clone(), `${myBot().d.name} 부르기`, () => dropRobot(), '열린 천장으로 투하']; const ic = IN ? IN.cand() : Net.on ? null : facCand(); if (ic) return ic; if (!IN) { const dc = Side.cand(); if (dc) return dc; if (!Side.busy()) { const lc = Fauna.cand(); if (lc) return lc; } }
  if (0) for (const i of active()) { const q = SQ[i], s = ST[i]; if (i < 7 && s.p.distanceTo(p) < 5 + (P.v ? P.v.d.r : 0) && s.st !== 2) { if (q.kind === 'nodes' && s.st < 5) return [s.p, '봉인됨', () => toast('오염 노드를 먼저 파괴하세요'), null]; if (q.kind === 'guard' && s.mob && !s.mob.dead) return [s.p, '얼어붙음', () => { toast('서리 거인을 먼저 쓰러뜨리세요'); s.mob.aggro = 60; }, null]; if (q.kind === 'defend') return [s.p, '신호 송출', () => { s.st = 2; s.up = 0; $('ring').classList.add('on'); G.say('RATTY-11', '송출 시작! 소리를 듣고 몰려와요. 끝날 때까지 이 근처를 지켜요!'); Snd.ride(); }, '중계소를 지키기']; return [s.p, '가져가기', () => finish(i), q.name]; } }
  if (!IN && !Net.on && !Side.busy()) { const sc = Story.cand(); if (sc) return sc; }
  if (P.v) return null; let b = null, bd = 4.5; for (const k of VK) { const v = Vs[k], d = Math.hypot(v.pos.x - p.x, v.pos.z - p.z) - v.d.r; if (d < bd && Math.abs(v.pos.y - p.y) < 6) { bd = d; b = v; } }
  return b && [_v.set(b.pos.x, b.pos.y + (b.d.bot ? 3.1 : 1.1), b.pos.z).clone(), '타기', () => mount(b), '살펴보기', b];
}
// 결투장: 열린 천장으로 로봇이 떨어지고, 착지하면 바로 올라탄다
const myBot = () => P.v && P.v.d.bot ? P.v : Vs[Vs[G.lastV]?.d.bot && Vs[G.lastV].own ? G.lastV : Vs.robot.own || !Vs.walker.own ? 'robot' : 'walker'];
function dropRobot(k) { const v = Vs[k] || myBot(); if (G.drop || P.dead) return; if (P.v) dismount(true); const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); v.pos.set(P.pos.x + s * 3.5, 0, P.pos.z + c * 3.5); World.collide(v.pos, 1.7); v.yaw = cam.yaw; v.pos.y = gY(v.pos.x, v.pos.z) + 26; v.vel.set(0, -14, 0); v.air = 26; G.drop = v; Snd.jet(); G.say('RATTY-11', '천장 열린 곳으로 떨어뜨릴게요. 물러서요!'); }
function dropTick() { const v = G.drop; if (!v) return; if (!IN || P.dead) { G.drop = null; return; } if (v.pos.y > gY(v.pos.x, v.pos.z) + .4) return; G.drop = null; Fight.quake(v.pos, 8, 40, 30); Snd.boom(1.1); mount(v); }
function interact() { if (Fight.on() && Fight.a || Net.on && Net.held()) return; const c = G.cand; if (c) { c[2](); return; } if (P.v) dismount(); }
function rattyAct(fix) { const c = G.cand; if (c && c[4] && fix !== true) { G.say('RATTY-11', `${c[4].d.name}, ${c[4].d.kr}. ${c[4].d.lore}`); return; } if (G.rcd > 0) return toast(`Ratty-11 충전 중 ${Math.ceil(G.rcd)}초`); G.rcd = 22; P.hp = Math.min(100, P.hp + 45); Snd.get(); FX.add('r', P.pos.x, P.pos.y + .6, P.pos.z, 0, 0, 0, 1, .8, '#a8d8cc', { grow: 16 }); for (const e of E) if (e.k !== 'boss' && e.pos.distanceTo(P.pos) < 16) hurtE(e, 18, e.c); toast('Ratty-11 긴급 수리'); }
function mount(v) { if (P.v) dismount(true); P.v = v; v.on = true; G.lastV = v.k; const g = P.g, s = v.d.seat; if (v.k === 'tank') { const u = v.g.p.turret; u.add(g); g.position.set(s[0], s[1], s[2]).sub(u.rest); } else if (v.d.bot) { const u = v.g.p.body; u.add(g); g.position.set(s[0], s[1], s[2]).sub(u.rest); } else { v.g.add(g); g.position.set(s[0], s[1], s[2]); } g.rotation.set(0, s[3], 0); g.scale.setScalar(v.d.bot ? .82 : v.k === 'car' ? .9 : 1); P.vel.set(0, 0, 0); if (!v.own) { v.own = true; banner(v.d.name, v.d.kr); toast(I.touch ? '탈것 버튼으로 언제든 호출' : `${VK.indexOf(v.k) + 1}번 키로 언제든 호출`, 4); save(); } Snd.ride(); cam.idle = 0; if (v.d.bot) Fight.hint(); if (G.step === 0) setStep(1); }
function dismount(q) { const v = P.v; if (!v) return; if (v.d.bot) Fight.stop(); P.v = null; v.on = false; const g = P.g; G.scene.add(g); g.scale.setScalar(1); g.rotation.set(0, v.yaw, 0); P.yaw = v.yaw; P.pos.set(v.pos.x - Math.cos(v.yaw) * (v.d.r + .9), 0, v.pos.z + Math.sin(v.yaw) * (v.d.r + .9)); P.pos.y = Math.max(fY(P.pos.x, P.pos.z), v.pos.y); P.vel.set(v.vel.x * .3, q ? 0 : 2.5, v.vel.z * .3); P.ground = false; if (IN) { P.pos.set(v.pos.x, v.pos.y + .1, v.pos.z); World.collide(P.pos, .4); } if (!q) Snd.jump(); }
function callVehicle(k) { const v = Vs[k]; if (!v.own) return toast('아직 찾지 못한 탈것입니다'); if (P.dead || P.v === v || G.tr || G.drop || Net.on && Net.held(k)) return; if (Colos.on) return toast('등 위에서는 탈것을 부를 수 없습니다'); if (IN && IN.i === 6 && IN.cur && IN.cur.id === 'hall' && v.d.bot) return dropRobot(k); if (IN && !(IN.f.gate && IN.cur && IN.cur.id[0] === 'h' && IN.cur.H > 1)) return toast('여기서는 탈것을 부를 수 없습니다'); const sw = P.v; if (sw) { v.pos.copy(sw.pos); v.vel.copy(sw.vel); v.yaw = sw.yaw; dismount(true); sw.pos.y = -400; sw.vel.set(0, 0, 0); } else { v.yaw = cam.yaw; v.pos.set(P.pos.x + Math.sin(cam.yaw) * 4, 0, P.pos.z + Math.cos(cam.yaw) * 4); v.vel.set(0, 0, 0); } v.pos.y = Math.max(v.pos.y, gY(v.pos.x, v.pos.z) + v.d.hover); FX.add('r', v.pos.x, v.pos.y + .4, v.pos.z, 0, 0, 0, 1, .5, '#a8d8cc', { grow: v.d.r * 3 }); FX.dust(v.pos.x, v.pos.y, v.pos.z, G.dustC(), 12, 5, .5); Snd.ride(); if (sw) mount(v); else 0; }

// ── 전투 ──
function hurtP(d, from, by) { if (Net.on) { if (Net.pup || G.away) return; if (Net.tg) return Net.hurtR(d, from, by); } if (P.dead || G.cine || G.talk || G.state !== 'play') return; const gk = Fight.guard(d, from, by); if (!gk) return; d *= gk * df('hurt'); d *= P.v ? P.v.d.armor : .8; P.hp -= d; P.hurtT = 0; R.hurt = Math.min(1, R.hurt + .35 + d * .02); G.shake = Math.max(G.shake, .22); Snd.hurt(); if (!P.v && from) { const a = Math.atan2(P.pos.x - from.x, P.pos.z - from.z); P.vel.x += Math.sin(a) * 5; P.vel.z += Math.cos(a) * 5; } if (P.hp <= 0) { P.hp = 0; if (Net.on && Net.ko()) return; P.dead = 2.6; fell(); if (G.tr) G.tr = null; Snd.boom(.7); FX.boom(P.pos, 1.2); G.say('RATTY-11', `${PN()}! 정신 차려요. 안전한 곳으로 옮길게요.`); } }
function respawn() { if (P.v) dismount(true); Ev.reset(); Side.reset(); if (IN) { const o = IN; o.reset && o.reset(); P.pos.copy(o.spot); P.yaw = cam.yaw = o.spY; P.vel.set(0, 0, 0); P.hp = 100; P.dead = 0; for (const e of E) { e.aggro = 0; } G.shots.length = 0; cam.init = false; Rt.p.copy(P.pos).y += 2; return; } const cd = Math.hypot(P.pos.x - CR.x, P.pos.z - CR.z), rp = Net.on && Net.back() || G.step === 5 && cd < 250 ? { x: CR.x + (P.pos.x - CR.x) / (cd || 1) * 84, z: CR.z + (P.pos.z - CR.z) / (cd || 1) * 84 } : nearRoad(P.pos.x, P.pos.z, 110); P.pos.set(rp.x, fY(rp.x, rp.z), rp.z); P.vel.set(0, 0, 0); P.hp = 100; P.dead = 0; for (let i = E.length - 1; i >= 0; i--) if (!E[i].tag) killE(E[i], i); else if (E[i].k !== 'boss') E[i].aggro = 0; if (G.boss) { Story.bh = G.boss.hp; killE(G.boss, E.indexOf(G.boss)); G.boss = null; ST[7].st = 0; } const q = ST[1]; if (q.st === 2) { q.st = 1; $('ring').classList.remove('on'); } G.shots.length = 0; World.update(P.pos, 0, true); cam.init = false; if (G.lastV && Vs[G.lastV].own) callVehicle(G.lastV); }
const _aim = new V3(), _dir = new V3(), _o = new V3();
function aim() { // 화면 중앙으로 레이를 쏴서 조준점 계산 + 약한 조준 보정
  R.cam.getWorldDirection(_dir); _o.copy(R.cam.position); let best = null, ba = I.touch ? .42 : .06, bd = 240; const pd = _o.distanceTo(P.pos);
  for (const e of E) { if (e.hp <= 0) continue; _to.copy(e.c).sub(_o); const l = _to.length(); if (l > 230 || l < pd * .8 || IN && !e.eye) continue; const a = Math.acos(clamp(_to.dot(_dir) / l, -1, 1)) - Math.atan(e.d.r * e.s / l); if (a < ba && e.c.y > gY(e.c.x, e.c.z) - .6) { ba = Math.max(a, .004); best = e; bd = l; } }
  if (best) { _aim.copy(best.c); if (best.vel) _aim.addScaledVector(best.vel, bd / 110); return best; }
  if (IN) { _aim.copy(P.pos).y += 1.4; let t = pd * .9; for (; t < 90; t += .25) { _aim.copy(_o).addScaledVector(_dir, t); if (!IN.free(_aim.x, _aim.y, _aim.z, .03, true)) break; } return null; }
  let t = pd + 2; for (; t < 200; t += 1 + t * .02) { const y = _o.y + _dir.y * t; if (y < gY(_o.x + _dir.x * t, _o.z + _dir.z * t)) break; } _aim.copy(_o).addScaledVector(_dir, t); return null;
}
function combat(dt) {
  G.fireT -= dt; P.aimT -= dt; P.cd -= dt; const tg = aim(); $('ret').classList.toggle('hot', !!tg); const d = P.v ? P.v.d : { gun: 'rocket', cd: .55, dmg: 34, spl: 3.8 };
  const ft = G.melee; if (ft) { P.aimT = 0; P.aw = 0; }
  const v = P.v, by = v ? (v.d.bot ? v.d.by : v.k === 'tank' ? 1.9 : v.k === 'car' ? 1.9 : 1.4) : 1.2; if (I.fire && !G.cine && !P.dead) { if (!ft) P.aimT = 1; cam.idle = 0; }
  // 조준점이 몸보다 뒤이거나 너무 가까우면 시선 방향 먼 곳을 겨눈다
  _o.copy(P.pos).y += by; _to.copy(_aim).sub(_o); if (_to.dot(_dir) < (v ? v.d.r + 3 : 2.5)) { _aim.copy(_o).addScaledVector(_dir, 40); _to.copy(_aim).sub(_o); }
  P.aimP = clamp(Math.atan2(_to.y, Math.hypot(_to.x, _to.z)), -1.2, 1.2); P.aimYaw = Math.atan2(_to.x, _to.z); const ready = aimWeapon(dt, _aim);
  if (!I.fire || ft || G.away || P.cd > 0 || G.talk || G.cine || P.dead || !ready) return; P.cd = d.cd; G.fireT = .5; P.recoil = 1; if (v && v.k === 'car') G.pod = 1 - (G.pod || 0);
  const m = _mz.clone(), vv = _aim.clone().sub(m).normalize(), sx = vv.x, cz = vv.z; let sp = { rocket: 85, blast: 130, homing: 60, cannon: 140, heavy: 105 }[d.gun]; if (v) sp += Math.max(0, v.vel.dot(vv)); vv.multiplyScalar(sp);
  const s = mkShot(m, vv, { dmg: d.dmg * (G.buff > 0 ? 1.5 : 1), spl: d.spl, col: { rocket: '#efb06a', blast: '#a5e0d2', homing: '#efb06a', cannon: '#f7d79a', heavy: '#c3b2ee' }[d.gun], r: { rocket: .2, blast: .11, homing: .19, cannon: .32, heavy: .2 }[d.gun], g: 0 }); if (d.gun === 'homing') { s.home = 4; s.tg = tg; }
  G.shots.push(s); Snd.shot(d.gun); FX.add('b', m.x, m.y, m.z, sx * 3, 0, cz * 3, d.gun === 'cannon' ? .7 : .17, .08, '#fff0cc', { grow: 1.6 }); if (d.gun !== 'blast' && !P.fp) FX.dust(m.x, m.y, m.z, '#d9c9b8', d.gun === 'cannon' ? 8 : 2, 2, d.gun === 'cannon' ? .5 : .2); if (d.gun === 'cannon') { v.rec = .55; v.vel.x -= sx * 4; v.vel.z -= cz * 4; G.shake = Math.max(G.shake, .4); } else G.shake = Math.max(G.shake, .06);
}
function spawner(dt) { if ((G.spawnT -= dt) > 0 || G.boss || Race.on || Arena.on || G.pic || Bounty.big || Net.on && Net.busy() || Story.h && !P.v || IN || G.hush || G.talk || Math.hypot(P.pos.x - CR.x, P.pos.z - CR.z) < 230) return; const fast = clamp((P.v ? P.v.sp : 0) / 40, 0, 1); G.spawnT = rand(3.5, 7) - fast * 1.8 - World.night * 1.2; if (Math.hypot(P.pos.x - S0.x, P.pos.z - S0.z) < 190 || E.filter(e => !e.tag).length >= Math.round((Net.on ? Net.share() : 1) * df('num') * ((P.v ? 9 : 7) + (P.v ? 6 : 4) * World.night) * (Fauna.q < 1 ? .7 : 1))) return; const B = BIOMES[World.bio], k = pick(B.mob); if (k === 'golem' && E.some(e => e.k === 'golem')) return; const mv = P.v ? Math.atan2(P.v.vel.x, P.v.vel.z) : cam.yaw, a = mv + rand(-1, 1) * (1 - fast * .72), r = rand(80, 125) + fast * 45, x = clamp(P.pos.x + Math.sin(a) * r, -1900, 1900), z = clamp(P.pos.z + Math.cos(a) * r, -1900, 1900); if (Math.hypot(x - S0.x, z - S0.z) < 150 || Math.hypot(x - P.pos.x, z - P.pos.z) < 60) return; if (H(x, z) < (k === 'lurk' ? .4 : 0) && k !== 'ray' || !siteOK(x, z, 6)) return; const n = k === 'golem' || k === 'worm' || k === 'shell' ? 1 : k === 'pip' ? 4 + (Math.random() * 3 | 0) : 1 + (Math.random() * 2.4 | 0), w = k === 'lurk' ? 14 : 6, ag = fast > .3 && k !== 'lurk' && Math.random() < .4 ? 14 : 0; for (let i = 0; i < n; i++) spawn(k, x + rand(-w, w), z + rand(-w, w), { aggro: ag }); }

// ── 주인공 이동 ──
const inp = { x: 0, z: 0, mag: 0, boost: false, jump: false };
function readInput() { let x = I.mx, y = I.my; if (K.KeyW || K.ArrowUp) y += 1; if (K.KeyS || K.ArrowDown) y -= 1; if (K.KeyA || K.ArrowLeft) x -= 1; if (K.KeyD || K.ArrowRight) x += 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), en = !P.dead && !G.cine && !G.tr && !G.talk && !G.away; inp.rx = x; inp.x = en ? s * y - c * x : 0; inp.z = en ? c * y + s * x : 0; inp.mag = en ? Math.min(1, l) : 0; inp.boost = !!(K.ShiftLeft || K.ShiftRight); inp.jump = en && !!K.Space; if (l > .1 || I.fire) G.idle = 0; }
function walk(dt) {
  Colos.carry();
  const ox = P.pos.x, oz = P.pos.z, wet = IN ? IN.wy - H(ox, oz) > .35 : !Colos.on && H(ox, oz) < -.4, run = inp.boost && G.energy > .02, sp = (run ? 10.5 : 6.6) * (wet ? .55 : 1) * inp.mag; G.energy = clamp(G.energy + (run && inp.mag ? -dt * .1 : dt * .16), 0, 1); const k = 1 - Math.exp(-(P.ground ? 11 : 2.5) * dt), l = Math.hypot(inp.x, inp.z) || 1;
  P.vel.x = lerp(P.vel.x, inp.x / l * sp, k); P.vel.z = lerp(P.vel.z, inp.z / l * sp, k); if (P.aimT > 0) P.yaw += angDiff(P.aimYaw, P.yaw) * (1 - Math.exp(-16 * dt)); else if (inp.mag > .1) P.yaw += angDiff(Math.atan2(inp.x, inp.z), P.yaw) * (1 - Math.exp(-11 * dt));
  if (inp.jump && P.ground && !P.jl) { P.vel.y = 5; P.ground = false; Snd.jump(); FX.dust(P.pos.x, P.pos.y, P.pos.z, G.dustC(), 4, 2, .22); } else if (inp.jump && !P.ground && P.fuel > 0 && P.vel.y < 3.2) { P.vel.y += 21 * dt; P.fuel -= dt * 1.1; const s = Math.sin(P.yaw), c = Math.cos(P.yaw); if (Math.random() < dt * 60) FX.add('b', P.pos.x - s * .35 + rand(-.2, .2), P.pos.y + .85, P.pos.z - c * .35 + rand(-.2, .2), P.vel.x * .4, -5, P.vel.z * .4, .11, .25, pick(['#f3c283', '#bfe5dc']), { grow: .3 }); } P.jl = inp.jump;
  P.vel.y -= G9 * dt; P.pos.addScaledVector(P.vel, dt); World.collide(P.pos, .38); if (IN) { const q = IN.cell(P.pos.x, P.pos.z), c = q ? IN.ceil(q) - 1.95 : 0; if (!q) { P.pos.x = ox; P.pos.z = oz; } else if (P.pos.y > c) { P.pos.y = c; P.vel.y = Math.min(P.vel.y, 0); } const dp = IN.wy - H(P.pos.x, P.pos.z); if (dp > 1.3 && dp > IN.wy - H(ox, oz)) { P.pos.x = ox; P.pos.z = oz; P.vel.x = P.vel.z = 0; if (!(toastT > 0)) toast('물이 너무 깊습니다'); } } const gy = Math.max(fY(P.pos.x, P.pos.z), Colos.top()), slope = P.ground && P.vel.y <= 0; if (P.pos.y <= gy || slope && P.pos.y < gy + .35) { if (P.vel.y < -7) FX.dust(P.pos.x, gy, P.pos.z, G.dustC(), 6, 3, .3); P.pos.y = gy; P.vel.y = 0; P.ground = true; P.fuel = Math.min(G.jet ? 2 : 1, P.fuel + dt * 2); } else P.ground = false;
  const s = Math.hypot(P.vel.x, P.vel.z); if (P.ground && s > 2) { const a = Math.sin(P.ph); if (a * (P.la || 1) < 0) { Snd.step(); FX.dust(P.pos.x, gy, P.pos.z, wet ? '#e9f1ec' : G.dustC(), 1, .7, .16); } P.la = a; }
  P.g.position.copy(P.pos); P.g.rotation.set(0, P.yaw, 0); posePlayer(dt, 'foot', s);
}
// ── Ratty ──
const Rt = { p: new V3(), v: new V3() };
function ratty(dt) { const g = G.rat, t = U.uTime.value, c = P.v ? P.v.d : null, sc = c ? 1 + c.r * .28 : 1, b = cam.yaw; const tx = P.pos.x + Math.cos(b) * 1.5 * sc + Math.sin(b) * 1.5 * sc, ty = P.pos.y + (c ? c.seat[1] : 0) + 2.2 * Math.sqrt(sc) + Math.sin(t * 2.1) * .12, tz = P.pos.z - Math.sin(b) * 1.5 * sc + Math.cos(b) * 1.5 * sc; const k = 1 - Math.exp(-(P.v ? 9 : 5) * dt); if (Rt.p.distanceTo(P.pos) > 60) Rt.p.set(tx, ty, tz); Rt.p.x = lerp(Rt.p.x, tx, k); Rt.p.y = lerp(Rt.p.y, ty, k); Rt.p.z = lerp(Rt.p.z, tz, k); g.position.copy(Rt.p); const tg = G.tgtT > 0 && G.tgt && !G.tgt.dead ? G.tgt.c : target(); const ya = tg ? Math.atan2(tg.x - Rt.p.x, tg.z - Rt.p.z) : b; g.rotation.y += angDiff(ya, g.rotation.y) * (1 - Math.exp(-4 * dt)); g.rotation.z = Math.sin(t * 1.3) * .1; g.rotation.x = Math.sin(t * .9) * .08; if (Math.random() < dt * .5) FX.spark(_v.set(Rt.p.x + .15, Rt.p.y + .1, Rt.p.z), 3, '#ffd592', 2); }

// ── 카메라: 5가지 시점 ──
const CAMS = ['3인칭', '숄더 뷰', '1인칭', '쿼터뷰', '시네마틱'];
function setCam(m) { G.camMode = m; Opt.put('cam', m); cam.zoom = 1; toast(CAMS[m]); Snd.ui(); }
// 카메라 자리에서 대상까지 소품에 가리지 않는지 확인
const _sg = new V3(); function sightOK(a, b) { for (let i = 0; i < 8; i++) { const k = i / 8; _sg.set(lerp(a.x, b.x, k), 0, lerp(a.z, b.z, k)); if (World.collide(_sg, i ? 1.2 : 3.2) > 0) return false; } return true; }
const _ct = new V3(), _cp = new V3(), _cl = new V3();
function camera(dt) {
  if (G.noLock && !G.talk && Math.abs(G.mx || 0) > .78) I.lx += Math.sign(G.mx) * (Math.abs(G.mx) - .78) * 4200 * dt; const c = R.cam, S = .0021 * (G.sens || 1) * (G.pic ? G.pic.fov / 62 : 1); if (Math.abs(I.lx) + Math.abs(I.ly) > .5) cam.idle = 0; else cam.idle += dt; cam.yaw -= I.lx * S; cam.pitch = clamp(cam.pitch - I.ly * S, -1.15, .75); I.lx = I.ly = 0;
  const v = P.v, sp = v ? v.sp : Math.hypot(P.vel.x, P.vel.z); if (v && sp > 5 && cam.idle > (I.touch ? .5 : 1.1) && G.camMode !== 4) { cam.yaw += angDiff(v.yaw, cam.yaw) * (1 - Math.exp(-1.7 * dt)); cam.pitch = damp(cam.pitch, -.1, .8, dt); }
  if (IN) return camIn(c, dt, v, sp);
  if (G.pic) { cam.fov = G.pic.fov; } const [D0, H0_] = v ? v.d.cam : [4.3, 1.75], z = cam.zoom || 1, dy = Math.sin(cam.pitch), cp = Math.cos(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), hy = v ? v.d.seat[1] + 1 : 1.55; let m = G.pic ? 2 : G.camMode, D = D0 * z, hh = H0_, side = v ? 0 : .85, fov = 62; let hide = false;
  if (m === 1) { D = D0 * .55 * z; hh = H0_ * .82; side = v ? v.d.r * .9 : .62; fov = 56; } if (m === 3) { D = 21 * z; fov = 46; } const por = clamp((1 - c.aspect) * 2, 0, 1); if (por && m !== 2) { side *= 1 - por * .6; D *= 1 + por * .4; fov += por * 9; } // 세로 화면
  cam.sh = damp(cam.sh, side, 6, dt); fov += clamp(sp - 12, 0, 60) * .22 + (G.boosting ? 7 : 0); if (!G.pic) cam.fov = damp(cam.fov, m === 4 ? 48 : fov, 4, dt); if (Math.abs(c.fov - cam.fov) > .05) { c.fov = cam.fov; c.updateProjectionMatrix(); }
  cam.d = cam.init ? damp(cam.d, D, 6, dt) : D; D = cam.d; _ct.set(P.pos.x, P.pos.y, P.pos.z);
  if (m === 2) { const h = v ? { board: 2.05, kick: 2.05, bike: 1.85, car: 1.98, tank: 2.75, robot: v.d.fh, walker: v.d.fh }[v.k] : 1.78, f = v ? { bike: .15, robot: 1.05, walker: 1.05, car: -.2 }[v.k] || .1 : .12; const yw = v ? v.yaw : cam.yaw; _cp.set(_ct.x + Math.sin(yw) * f + (v && v.k === 'car' ? Math.cos(yw) * -.32 : 0), _ct.y + h, _ct.z + Math.cos(yw) * f - (v && v.k === 'car' ? Math.sin(yw) * -.32 : 0)); c.position.copy(_cp); _cl.set(_cp.x + sy * cp, _cp.y + dy, _cp.z + cy * cp); hide = true; }
  else if (m === 3) { const pt = clamp(-.95 + cam.pitch * .3, -1.25, -.5); _cp.set(_ct.x - sy * Math.cos(pt) * D, _ct.y + 1 - Math.sin(pt) * D, _ct.z - cy * Math.cos(pt) * D); c.position.copy(_cp); _cl.set(_ct.x + sy * 2, _ct.y + 1, _ct.z + cy * 2); }
  else if (m === 4) { cam.ct = (cam.ct || 0) - dt; if (cam.ct < 0 || !cam.cp || cam.cp.distanceTo(_ct) > 75) { cam.ct = 7; const yw = v ? v.yaw : P.yaw, a = yw + 0, r = (v ? 10 + sp * .9 : 7); for (let i = 0; i < 10; i++) { const a2 = yw + pick([-1, 1]) * rand(.25, 1 + i * .15); cam.cp = new V3(_ct.x + Math.sin(a2) * r, 0, _ct.z + Math.cos(a2) * r); cam.cp.y = gY(cam.cp.x, cam.cp.z) + rand(.8, 4.5) + i * .35; if (sightOK(cam.cp, _ct)) break; } cam.yaw = damp(cam.yaw, yw, 0, dt); } c.position.copy(cam.cp); _cl.set(_ct.x, _ct.y + hy, _ct.z); cam.yaw = Math.atan2(_ct.x - cam.cp.x, _ct.z - cam.cp.z); if (v && sp > 3) cam.yaw = v.yaw; }
  else { const px = _ct.x - cy * cam.sh, pz = _ct.z + sy * cam.sh, py = _ct.y + hh; let d = D; _cp.set(px - sy * cp * d, py - dy * d, pz - cy * cp * d); for (let i = 1; i <= 6; i++) { const t = d * i / 6, y = py - dy * t, gx = px - sy * cp * t, gz = pz - cy * cp * t, g = gY(gx, gz) + .35; if (y < g) { _cp.y = Math.max(_cp.y, g + (g - y) * .4); } } const g = gY(_cp.x, _cp.z) + .45; if (_cp.y < g) _cp.y = g; cam.p.y = cam.init ? damp(cam.p.y, _cp.y, 14, dt) : _cp.y; _cp.y = Math.max(cam.p.y, g); c.position.copy(_cp); _cl.set(px + sy * cp * 20, py + dy * 20, pz + cy * cp * 20); }
  cam.init = true; if (G.shake > 0) { const s = G.shake * .35; c.position.x += rand(-s, s); c.position.y += rand(-s, s); c.position.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 1.7); } c.up.set(0, 1, 0); c.lookAt(_cl); if (v && m < 3) c.rotateZ(-v.bank * .16); const gunFP = hide && HOLD(v); firstPerson(gunFP); P.g.visible = !hide || gunFP; if (v && hide) v.g.visible = !G.pic; if (G.pic) P.g.visible = false;
}
// 실내 카메라: 벽에 닿으면 주인공 쪽으로 당겨진다
const _ca = new V3(), _cb = new V3();
function camIn(c, dt, v, sp) {
  const m = G.camMode === 1 ? 1 : G.camMode === 2 ? 2 : 0, z = clamp(cam.zoom || 1, .7, 1.2), cp = Math.cos(cam.pitch), dy = Math.sin(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), rb = v && v.d.bot, h = v ? v.d.seat[1] + (rb ? v.d.ch : 1.7) : 1.62; let hide = false; cam.fov = damp(cam.fov, m === 1 ? 58 : 66, 4, dt); if (Math.abs(c.fov - cam.fov) > .05) { c.fov = cam.fov; c.updateProjectionMatrix(); }
  if (m === 2) { c.position.set(P.pos.x + sy * .12, P.pos.y + (v ? h + .1 : 1.78), P.pos.z + cy * .12); hide = true; }
  else { const D = v ? Math.min(v.d.cam[0], v.d.bot ? 9 : 7) * z : (m === 1 ? 2.1 : 3.5) * z; cam.sh = damp(cam.sh, rb ? 2.1 : v ? 0 : m === 1 ? .6 : .55, 6, dt); _ca.set(P.pos.x, P.pos.y + h, P.pos.z); _cb.set(_ca.x - cy * cam.sh, _ca.y + .12, _ca.z + sy * cam.sh); _ca.lerp(_cb, Math.max(0, IN.clip(_ca, _cb, .16, false, .08))); _cb.set(_ca.x - sy * cp * D, _ca.y - dy * D + .25, _ca.z - cy * cp * D); const k = IN.clip(_ca, _cb, .2) * D; cam.di = cam.init ? (k < cam.di ? k : damp(cam.di, k, 5, dt)) : k; c.position.lerpVectors(_ca, _cb, clamp(cam.di / D, 0, 1)); hide = cam.di < .95; }
  cam.init = true; cam.d = 4.3; if (G.shake > 0) { const s = G.shake * .16; c.position.x += rand(-s, s); c.position.y += rand(-s, s); c.position.z += rand(-s, s); G.shake = Math.max(0, G.shake - dt * 1.7); } _cl.set(c.position.x + sy * cp * 20, c.position.y + dy * 20, c.position.z + cy * cp * 20); c.up.set(0, 1, 0); c.lookAt(_cl); const gun = m === 2 && HOLD(v); firstPerson(gun); P.g.visible = !hide || gun;
}
// ── HUD ──
const AREA = (x, z) => { const i = x < -CELL / 2 ? 0 : x < CELL / 2 ? 1 : 2, j = z < -CELL / 2 ? 0 : z < CELL / 2 ? 1 : 2; return ['북서부', '북부', '북동부', '서부', '중앙', '동부', '남서부', '남부', '남동부'][j * 3 + i]; };
const proj = (p, o = _v) => { o.copy(p).project(R.cam); return [(o.x * .5 + .5) * innerWidth, (-o.y * .5 + .5) * innerHeight, o.z < 1 && o.z > -1]; };
function hud(dt) {
  const t = target(), mk = $('mark'); G.idle += dt; { const m = P.v ? P.v.sp > 1.5 : Math.hypot(P.vel.x, P.vel.z) > .5; G.stl = m || G.fight > 0 ? 0 : (G.stl || 0) + dt; G.obT = Math.max(0, (G.obT || 0) - dt); $('obj').classList.toggle('on', G.obT > 0 || G.stl > 2.5 || !!(Net.on && Net.act) || Side.busy() || !!IN); } if (t && !G.cine) { const D = Math.hypot(t.x - P.pos.x, t.z - P.pos.z); let [x, y, ok] = proj(_o.set(t.x, t.y + 3.4, t.z)); const mx = 54, my = 84; if (!ok) { x = innerWidth - x; y = innerHeight - my; } const off = !ok || x < mx || x > innerWidth - mx || y < my || y > innerHeight - 130; x = clamp(x, mx, innerWidth - mx); y = clamp(y, my, innerHeight - 130); if (!IN) { if (I.touch) { if (x < 150 && y < 195) y = 195; } else if (x < 215 && y > innerHeight - 235) y = innerHeight - 235; } mk.style.transform = `translate(${x}px,${y}px)`; mk.classList.toggle('off', off); mk.style.opacity = D < 9 ? 0 : 1; $('dist').textContent = D > 999 ? (D / 1000).toFixed(1) + ' km' : Math.round(D) + ' m'; } else mk.style.opacity = 0;
  G.cand = candidate(); const c = G.cand, pr = $('prompt'); if (c) { const [x, y] = proj(_o.copy(c[0])); pr.style.transform = `translate(${clamp(x + 46, 20, innerWidth - (I.touch && innerWidth > innerHeight ? 400 : 230))}px,${clamp(y - 10, I.touch ? 112 : 80, innerHeight - (I.touch && innerWidth < innerHeight ? 330 : 170))}px)`; $('pT').textContent = c[1]; $('prompt2').textContent = c[3] && (c[3] !== '살펴보기' || I.touch || (G.lk || 0) < 12) ? (c[4] && !I.touch ? 'G ' : '') + c[3] : ''; } pr.classList.toggle('on', !!c); if (c && c[3] === '살펴보기') G.lk = (G.lk || 0) + dt;
  const hp = P.hp / 100; $('hp').style.setProperty('--v', hp); $('en').style.setProperty('--v', G.energy); $('hp').classList.toggle('on', hp < .995); $('en').classList.toggle('on', G.energy < .9); $('hp').classList.toggle('low', hp < .35);
  G.tgtT -= dt; const e = G.tgtT > 0 && G.tgt && !G.tgt.dead ? G.tgt : null; $('ret').style.setProperty('--h', e ? clamp(e.hp / e.max, 0, 1) : 0); $('ret').classList.toggle('show', !!e); $('ret').style.opacity = G.cine || P.dead ? 0 : 1; $('ret').classList.toggle('sm', !(P.aimT > 0 || I.fire || e)); const b = G.boss || (IN && IN.duel) || Side.big || null; $('boss').classList.toggle('on', !!b); if (!b) G.bn = null; if (b && G.bn !== b.d.name) { G.bn = b.d.name; $('bossN').textContent = b.d.name; $('boss').classList.toggle('duel', b.k === 'golem'); } if (b && b.k === 'golem') $('bossP').style.transform = `scaleX(${b.fz && b.fz.m === 'stag' ? 1 : clamp((b.po || 0) / 100, 0, 1)})`; if (b) $('bossV').style.transform = `scaleX(${clamp(b.hp / b.max, 0, 1)})`;
  const v = P.v; $('spd').classList.toggle('on', !!v && !G.cine && !G.talk && !P.dead); if (v) $('spdV').textContent = Math.round(v.sp * 3.6); G.rcd = Math.max(0, (G.rcd || 0) - dt); if (I.touch) touchHud(dt); if (World.bio !== G.lb && !G.cine && !(Story.chT > 0)) { G.lb = World.bio; if (!(G.seenB ||= {})[World.bio]) { G.seenB[World.bio] = 1; banner(BIOMES[World.bio].name, ''); $('banner').classList.add('ar'); } } subs(dt);
}
// ── 지도 ──
function toggleMap() { Side.sel = -1; const on = G.state !== 'map'; if (on && G.state !== 'play') return; G.state = on ? 'map' : 'play'; $('map').classList.toggle('on', on); if (on) { document.exitPointerLock?.(); drawMap(); } else relock(); Snd.ui(); }
// 실내 평면도
function drawPlan() {
  G.mp = null; $('gar').replaceChildren(); const o = IN, c = $('mapC'), w = c.clientWidth, h = c.clientHeight, q = Math.min(devicePixelRatio || 1, 2), x = c.getContext('2d'), ink = '#2b2028'; c.width = w * q; c.height = h * q; x.scale(q, q); let a = 99, b = 99, e = -99, f = -99; for (const r of o.R) { a = Math.min(a, r.x); b = Math.min(b, r.z); e = Math.max(e, r.x + r.w); f = Math.max(f, r.z + r.d); }
  const k = Math.min((w - 40) / (e - a), (h - 40) / (f - b)), ox = (w - k * (e - a)) / 2 - a * k, oy = (h - k * (f - b)) / 2 - b * k, at = p => [ox + (p.x - o.ox) / CS * k, oy + (p.z - o.oz) / CS * k], C = { '-2': '#8fa6b5', '-1': '#b3bdb9', 0: '#ecdcc0', 1: '#e8c79f', 2: '#dfb083', 3: '#d39a72', 4: '#c98a68' }; x.lineJoin = 'round';
  for (const r of o.R) { const s = o.seen.has(r.id); x.globalAlpha = s ? 1 : .38; x.fillStyle = C[r.l]; x.fillRect(ox + r.x * k, oy + r.z * k, r.w * k, r.d * k); if (r.o.up) { x.strokeStyle = 'rgba(43,32,40,.55)'; x.lineWidth = 1.5; for (let i = 1; i < 8; i++) { x.beginPath(); const v = 'ew'.includes(r.o.up); if (v) { x.moveTo(ox + (r.x + i / 4) * k, oy + r.z * k); x.lineTo(ox + (r.x + i / 4) * k, oy + (r.z + 1) * k); } else { x.moveTo(ox + r.x * k, oy + (r.z + i / 4) * k); x.lineTo(ox + (r.x + 1) * k, oy + (r.z + i / 4) * k); } x.stroke(); } } x.strokeStyle = ink; x.lineWidth = 3; x.strokeRect(ox + r.x * k, oy + r.z * k, r.w * k, r.d * k); } x.globalAlpha = 1;
  for (const d of o.edges.values()) { const n = d.dir === 'n', X = ox + d.x * k, Y = oy + d.z * k; x.strokeStyle = 'xb'.includes(d.t) ? '#5f9b8d' : d.lock ? '#c2553c' : '#f6e7cd'; x.lineWidth = 5; x.beginPath(); if (n) { x.moveTo(X + k * .2, Y); x.lineTo(X + k * .8, Y); } else { x.moveTo(X, Y + k * .2); x.lineTo(X, Y + k * .8); } x.stroke(); }
  for (const p of o.targets) { const [X, Y] = at(p); x.beginPath(); x.moveTo(X, Y - 9); x.lineTo(X + 8, Y); x.lineTo(X, Y + 9); x.lineTo(X - 8, Y); x.closePath(); x.fillStyle = '#d96f4a'; x.fill(); x.lineWidth = 2; x.strokeStyle = ink; x.stroke(); }
  const [X, Y] = at(P.pos), s = Math.sin(P.yaw), t = Math.cos(P.yaw), pt = (u, v) => [X + s * u - t * v, Y + t * u + s * v]; x.beginPath(); x.moveTo(...pt(12, 0)); x.lineTo(...pt(-9, 8)); x.lineTo(...pt(-4, 0)); x.lineTo(...pt(-9, -8)); x.closePath(); x.fillStyle = '#fbe9c4'; x.fill(); x.lineWidth = 2.6; x.strokeStyle = ink; x.stroke();
}
let mapBg = null;
function mapBase() { // 위에서 본 지형: 지역 색 + 음영 + 등고선
  const N = 400, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), h = new Float32Array(N * N), st = 4000 / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = H(-2000 + (i + .5) * st, -2000 + (j + .5) * st);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, y = h[k], r = h[i < N - 1 ? k + 1 : k], d = h[j < N - 1 ? k + N : k], b = biomeAt(-2000 + (i + .5) * st, -2000 + (j + .5) * st), wt = y < 0; let sh = wt ? (y < -2 ? .93 : 1) : clamp(1 + ((y - r) + (y - d)) * -.035, .8, 1.12); if (!wt && (Math.floor(y / 7) !== Math.floor(r / 7) || Math.floor(y / 7) !== Math.floor(d / 7))) sh *= .84; if (wt !== r < 0 || wt !== d < 0) sh = .5; for (let q = 0; q < 3; q++) { let v = 0; for (let e = 0; e < b.n; e++) { const B = BIOMES[b.i[e]]; v += (wt ? B.waterc : B.gc)[q] * b.w[e]; } im.data[k * 4 + q] = 255 * clamp(v * sh, 0, 1); } im.data[k * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}
function drawMap() {
  const inn = !!IN; $('map').classList.toggle('inn', inn); $('map').querySelector('h2').textContent = inn ? IN.f.name : '개척 구역 지도'; $('mapH').textContent = inn ? '밝은 곳은 가 본 방, 주황색 표시는 지금 할 일입니다.' : G.wp ? '붉은 선을 따라 안내합니다. 같은 곳을 다시 누르면 지워집니다.' : '가고 싶은 곳을 누르면 길을 안내합니다.'; if (inn) return drawPlan();
  const c = $('mapC'), w = c.clientWidth, h = c.clientHeight, q = Math.min(devicePixelRatio || 1, 2), x = c.getContext('2d'); c.width = w * q; c.height = h * q; x.scale(q, q); x.clearRect(0, 0, w, h);
  const S = Math.min(w, h) - 4, ox = (w - S) / 2, oy = (h - S) / 2, k = S / 4000, at = (X, Z) => [ox + (X + 2000) * k, oy + (Z + 2000) * k], ink = '#2b2028', big = S > 430; G.mp = { ox, oy, k, S };
  x.imageSmoothingQuality = 'high'; x.drawImage(mapBg ||= mapBase(), ox, oy, S, S); x.strokeStyle = ink; x.lineWidth = 2.5; x.strokeRect(ox, oy, S, S); x.lineJoin = x.lineCap = 'round'; Side.fog(x, at, k);
  for (const [col, lw] of [[ink, big ? 5 : 3.6], ['#f3e3c8', big ? 2.6 : 1.8]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); let pk = -1; for (const p of RP) { x[p.k === pk ? 'lineTo' : 'moveTo'](...at(p.x, p.z)); pk = p.k; if (p.k === 0 && RP[p.i + 1]?.k !== 0) x.lineTo(...at(RP[0].x, RP[0].z)); } x.stroke(); }
  const txt = (t, X, Y, f, col = ink) => { x.font = f; x.lineWidth = 3.5; x.strokeStyle = 'rgba(247,232,208,.85)'; x.strokeText(t, X, Y); x.fillStyle = col; x.fillText(t, X, Y); }; x.textAlign = 'center';
  GRID.forEach((r, j) => r.forEach((b, i) => { const [X, Y] = at(-2000 + CELL * (i + .5), -2000 + CELL * j); txt(BIOMES[b].name, X, Y + (big ? 24 : 15), `400 ${big ? 17 : 10}px "Black Han Sans",sans-serif`); }));
  const dia = (X, Y, r, f) => { x.beginPath(); x.moveTo(X, Y - r); x.lineTo(X + r * .85, Y); x.lineTo(X, Y + r); x.lineTo(X - r * .85, Y); x.closePath(); x.fillStyle = f; x.fill(); x.lineWidth = 2; x.strokeStyle = ink; x.stroke(); }, act = active(), F = `600 ${big ? 13 : 10}px "IBM Plex Sans KR",sans-serif`;
  SITES.forEach((t, i) => { const got = G.got.includes(i); if (!got && !act.includes(i) && i !== 7 && G.step !== 0) return; if (!got && (i === 2 && G.ch || i === 3 && G.fu)) return; const [X, Y] = at(t.x, t.z); dia(X, Y, big ? 10 : 7, got ? '#5f9b8d' : act.includes(i) ? '#d96f4a' : '#efe2cb'); if (big || act.length < 3) txt(i < 7 ? SQ[i].name : '귀환선', X, Y + (big ? 26 : 19), F); });
  for (const [i, n] of [[7, '조립동'], [8, '기록 보관소']]) { const t = FACS[i].t, [X, Y] = at(t.x, t.z), r = big ? 7 : 5; x.fillStyle = i === 8 && G.arc ? '#5f9b8d' : i === 7 && G.step === 4 || i === 8 && G.step === 3 ? '#d96f4a' : '#efe2cb'; x.fillRect(X - r, Y - r, r * 2, r * 2); x.lineWidth = 2; x.strokeStyle = ink; x.strokeRect(X - r, Y - r, r * 2, r * 2); if (big) txt(n, X, Y + 24, F); }
  if (G.step > 0) for (const v of VK) if (!Vs[v].own) { const [X, Y] = at(Vs[v].pos.x, Vs[v].pos.z); x.beginPath(); x.arc(X, Y, big ? 8 : 6, 0, TAU); x.fillStyle = '#7d95ab'; x.fill(); x.lineWidth = 2; x.strokeStyle = ink; x.stroke(); x.fillStyle = '#fff6e4'; x.font = `600 ${big ? 12 : 9}px "IBM Plex Sans KR",sans-serif`; x.fillText('?', X, Y + (big ? 4.5 : 3.4)); }
  { const [X, Y] = at(Colos.x, Colos.z), r = big ? 1.5 : 1.05; x.save(); x.translate(X, Y); x.scale(r, r); x.beginPath(); x.moveTo(-8, 7); x.lineTo(-8, -1); x.quadraticCurveTo(-7, -5, -2, -4.5); x.lineTo(3, -4.5); x.lineTo(7, -10); x.lineTo(12, -9); x.lineTo(11, -6.5); x.lineTo(8.5, -6); x.lineTo(6, 0); x.lineTo(6, 7); x.lineTo(3, 7); x.lineTo(3, 1.5); x.lineTo(-5, 1.5); x.lineTo(-5, 7); x.closePath(); x.fillStyle = '#b9b48c'; x.fill(); x.lineWidth = 1.7; x.strokeStyle = ink; x.stroke(); x.restore(); if (big) txt('거대 스트라이더', X, Y + 26, F); }
  if (Net.on) Net.map(x, at, txt, F, big); else Story.map(x, at, txt, dia, F, big); Side.map(x, at, txt, F, big);
  Nav.draw(x, at, big); if (G.wp) { const [X, Y] = at(G.wp.x, G.wp.z); x.strokeStyle = ink; x.lineWidth = 2.4; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y - 24); x.stroke(); x.beginPath(); x.moveTo(X, Y - 25); x.lineTo(X + 16, Y - 19); x.lineTo(X, Y - 13); x.closePath(); x.fillStyle = '#e0503a'; x.fill(); x.stroke(); }
  { const [X, Y] = at(P.pos.x, P.pos.z), a = P.v ? P.v.yaw : P.yaw, s = Math.sin(a), o = Math.cos(a), r = big ? 13 : 10, pt = (f, g) => [X + s * f - o * g, Y + o * f + s * g]; x.beginPath(); x.moveTo(...pt(r, 0)); x.lineTo(...pt(-r * .75, r * .7)); x.lineTo(...pt(-r * .35, 0)); x.lineTo(...pt(-r * .75, -r * .7)); x.closePath(); x.fillStyle = '#fbe9c4'; x.fill(); x.lineWidth = 2.6; x.strokeStyle = ink; x.stroke(); txt(PN(), X, Y - (big ? 18 : 14), F); }
  $('gar').replaceChildren(...VK.map((k, i) => { const b = document.createElement('button'), v = Vs[k]; b.disabled = !v.own; const n = document.createElement('i'); n.textContent = i + 1; b.append(n, v.own ? `${v.d.name} ${v.d.kr}` : '미발견'); b.onclick = () => { toggleMap(); callVehicle(k); }; return b; })); Side.bar($('gar')); Nav.bar($('gar'));
}
// 지도를 누르면 목적지 표시. 같은 자리를 다시 누르면 지운다
$('mapC').addEventListener('click', e => { const m = G.mp, r = $('mapC').getBoundingClientRect(); if (!m || G.state !== 'map') return; let x = (e.clientX - r.left - m.ox) / m.k - 2000, z = (e.clientY - r.top - m.oy) / m.k - 2000; if (Math.max(Math.abs(x), Math.abs(z)) > 2000) return; const near = 16 / m.k; const tw = Side.click(x, z, near);
  if (G.wp && Math.hypot(G.wp.x - x, G.wp.z - z) < near) { G.wp = null; Side.sel = -1; } else { let bd = near, best = null; for (const t of [...SITES, ...FACS.slice(7).map(f => f.t), ...VK.filter(k => !Vs[k].own).map(k => Vs[k].pos), ...Story.pts(), ...Side.pts(), ...(tw ? [RELAY[Side.sel].pos] : [])]) { const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } } if (best) { x = best.x; z = best.z; } x = clamp(x, -1960, 1960); z = clamp(z, -1960, 1960); G.wp = new V3(x, gY(x, z) + 1, z); if (best && best.r) G.wp.r = Math.min(best.r, 36); } Nav.plan(true); Snd.ui(); drawMap(); });
// ── 상태 전환 ──
function relock() { if (!G.talk?.show && !I.touch && !G.noLock) try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } }
function pause(on) { if (on && G.state !== 'play') return; G.state = on ? 'pause' : 'play'; $('pause').classList.toggle('on', on); document.body.classList.toggle('playing', !on); Opt.show(); if (on) { if (canSave()) save(true); Keep.line(); garage(false); } if (on) document.exitPointerLock?.(); else relock(); Snd.engine(false, 0); }
const snap = () => ({ pid: G.pid, at: Date.now(), es: endsSeen(), name: G.name, step: G.step, got: G.got, beat: G.beat, wp: G.wp && [G.wp.x, G.wp.z], x: IN ? G.outP[0] : P.pos.x, z: IN ? G.outP[1] : P.pos.z, logs: G.logs, backs: G.backs, fit: G.fit, eden: G.eden, arc: G.arc, jet: G.jet, fgt: G.fgt, cu: Colos.u, own: VK.filter(k => Vs[k].own), last: G.lastV, time: G.time, kills: G.kills, tod: World.tod, ...Story.save(), ...Side.save() });
function applySave(d) { G.pid = d.pid; Keep.base = d.at || 0; if (Array.isArray(d.es) && d.es.length) { const L = endsSeen(); for (const k of d.es) if ('abc'.includes(k) && !L.includes(k)) L.push(k); G.es = L; lsPut('mars01.ends', L); } Story.load(d); Side.load(d); G.name = d.name || ''; G.got = (d.got || []).slice(); G.beat = d.beat || 0; G.logs = (d.logs || []).slice(); G.backs = (d.backs || []).slice(); G.fit = d.fit || 0; G.eden = d.eden || 0; G.arc = d.arc || 0; G.jet = d.jet || 0; G.fgt = d.fgt || 0; if (d.cu) { Colos.u = d.cu; Colos.pos(); Colos.set(1); } if (d.step > 4) G.fit = 8; G.time = d.time || 0; G.kills = d.kills || 0; World.tod = d.tod ?? .27; for (const k of d.own || []) if (Vs[k]) Vs[k].own = true; G.lastV = d.last; P.pos.set(d.x, 0, d.z); P.pos.y = fY(d.x, d.z); if (d.wp) G.wp = new V3(d.wp[0], gY(...d.wp) + 1, d.wp[1]); for (const i of G.got) if (ST[i]) ST[i].st = 9; setStep(clamp(d.step || 0, 0, 7), true); World.update(P.pos, 0, true); }
function startGame() { if (G.state !== 'title') return; const L = Keep.list().filter(d => d.step > 0); if (L.length > 2) return Keep.slots(true, '이야기는 세 개까지 보관합니다. 새로 시작하려면 하나를 지우세요.'); Keep.write(L); G.pid = newPid(); Keep.base = Date.now(); G.name = $('name').value.trim().slice(0, 12) || '대원'; Snd.init(); Snd.ui(); $('title').classList.remove('on'); G.state = 'story'; stI = 0; showStory(); }
$('bCo').onclick = () => Net.lobby(true); $('lobGo').onclick = () => Net.enter(); $('lobX').onclick = () => { Net.lobby(false); Net.suit(1); }; $('coX').onclick = () => Net.panel(false); $('bLeave').onclick = () => { pause(false); Net.leave(); }; $('invY').onclick = () => Net.accept(true); $('invN').onclick = () => Net.accept(false);
function contGame(pid) { const d = load(typeof pid === 'string' ? pid : undefined); if (!d || G.state !== 'title') return; Snd.init(); Snd.ui(); $('title').classList.remove('on'); applySave(d); beginPlay(false); if (d.step > 0 && G.lastV && Vs[G.lastV].own && d.step !== 6) callVehicle(G.lastV); G.say('RATTY-11', `다시 만나서 반가워요, ${PN()}. 이어서 갈까요?`); }
function beginPlay(fresh) { clearTimeout(G.stTm); $('story').classList.remove('on'); G.state = 'play'; document.body.classList.add('playing'); cam.init = false; cam.idle = 0; cam.pitch = -.08; cam.yaw = Math.PI; if (fresh) { P.yaw = Math.PI; setStep(0); setTimeout(() => $('tips').classList.add('on'), 1500); Keep.at = 0; setTimeout(() => $('tips').classList.remove('on'), 16000); } relock(); }
$('bGo').onclick = startGame; $('bCont').onclick = contGame; $('bRes').onclick = () => pause(false); $('bSnd').onclick = () => { Opt.put('snd', Snd.toggle() ? 1 : 0); Opt.show(); }; $('bView').onclick = () => { G.camMode = (G.camMode + 1) % 5; Opt.put('cam', G.camMode); Opt.show(); }; $('bQ').onclick = () => { Opt.put('q', (Opt.d.q + 1) % 4); Perf.pick(Opt.d.q); Opt.show(); }; $('bMap').onclick = () => { pause(false); document.exitPointerLock?.(); toggleMap(); }; $('mapX').onclick = toggleMap; $('mini').onclick = () => { if (G.state === 'play') toggleMap(); }; $('sens').oninput = e => { G.sens = +e.target.value; Opt.put('sens', G.sens); }; $('bUn').onclick = () => { if (IN) { P.v && dismount(true); P.pos.copy(IN.spot); P.vel.set(0, 0, 0); cam.init = false; return pause(false); } if (P.v) dismount(true); const rp = nearRoad(P.pos.x, P.pos.z); P.pos.set(rp.x, fY(rp.x, rp.z) + .2, rp.z); P.vel.set(0, 0, 0); pause(false); if (G.lastV) callVehicle(G.lastV); };
$('bFree').onclick = () => afterEnd(0); $('bAgain').onclick = () => afterEnd(1); $('sub').addEventListener('click', () => { if (G.talk) Talk.next(); else subT = 0; });
addEventListener('resize', () => R.renderReady && R.resize());

// ── 메인 루프 ──
let lastT = 0, frames = 0;
function step(dt) {
  U.uTime.value += dt; R.hurt = Math.max(0, R.hurt - dt * 1.4); R.boost = damp(R.boost, G.boosting && G.state === 'play' ? 1 : 0, 6, dt); G.boosting = false;
  if (G.state === 'play') {
    if (G.hs > 0) { G.hs -= dt; dt *= .06; } // 맞는 순간 아주 짧게 멈춘다
    G.time += dt; if (G.cine) { cinema(dt); FX.update(dt); World.update(P.pos, dt); return; }
    readInput(); Photo.pre(dt); P.hurtT += dt; if (P.hurtT > 6 && !P.dead) P.hp = Math.min(100, P.hp + (Net.on && Net.fighting() ? 0 : dt * df('heal'))); if (P.dead) { P.dead -= dt; R.fade = sstep(1.4, .5, P.dead); if (P.dead <= 0) { respawn(); R.fade = 0; } } else R.fade = Math.max(0, R.fade - dt);
    const rb = Fight.on(); if (rb !== G.rb) { G.rb = rb; document.body.classList.toggle('robo', !!rb); } G.melee = rb && Fight.update(dt); if (I.touch && rb) { const t = Fight.near || Fight.c ? '주먹' : '발사'; if ($('bFire').textContent !== t) $('bFire').textContent = t; } else if (!rb && $('bFire').textContent !== '발사') $('bFire').textContent = '발사';
    const v = P.v; if (v) { driveVehicle(v, dt, rb && Fight.lock() ? NOIN : inp); P.pos.copy(v.pos); posePlayer(dt, v.d.pose, v.sp); } else walk(dt); for (const k of VK) { const q = Vs[k]; if (q !== v) { const d = q.pos.distanceTo(P.pos); q.g.visible = d < 420 && q.pos.y > -100; if (d < 200 && q.pos.y > -100) { q.vel.x *= Math.exp(-2 * dt); q.vel.z *= Math.exp(-2 * dt); q.sp = 0; q.bank = damp(q.bank, 0, 3, dt); q.pitch = damp(q.pitch, 0, 3, dt); physVehicle(q, dt, false); } } else q.g.visible = true; if (q.g.visible) placeVehicle(q, dt); }
    if (G.tr) { const r = G.tr; r.t += dt; if (r.t > .32 && !r.d) { r.d = 1; r.fn(); } R.fade = r.t < .32 ? r.t / .32 : Math.max(0, 1 - (r.t - .36) / .4); if (r.t > .8) { G.tr = null; R.fade = 0; } } dropTick(); facVis(); if (Net.on) Net.sync(dt); camera(dt); Fight.camera(R.cam, dt); combat(dt); updateE(dt); Fight.tick(dt); if (Net.on) Net.shots(); updateShots(dt); spawner(dt); quests(dt); ratty(dt); if (!IN) Fauna.update(dt, P.pos); if (Net.on) Net.hush(dt); else Story.update(dt); Side.update(dt); if (Net.on) Net.late(dt); Photo.tick(); FX.update(dt); World.update(P.pos, dt); hud(dt); Nav.update(dt); Snd.engine(!!v, v ? v.sp / v.d.speed : 0, G.boosting, v ? v.d.base : 60); if ((G.svT = (G.svT || 0) + dt) > 12 && !P.dead && G.fight <= 0 && !G.talk && !G.boss && !Side.busy()) { G.svT = 0; save(); }
    ST.forEach((s, i) => { const d = Math.hypot(s.t.x - P.pos.x, s.t.z - P.pos.z); s.g.visible = d < 900; if (i === 7 && G.step < 7) G.rocket.visible = d < 1100; }); G.ship.visible = P.pos.distanceTo(G.ship.position) < 800;
  } else if (G.state === 'title' || G.state === 'story') {
    facVis();
    const t = U.uTime.value, a = 2.72 + Math.sin(t * .07) * .26 + (G.state === 'story' ? stI * .5 : 0), w = innerWidth > 760, r = G.state === 'story' ? 9 + stI * 2.4 : w ? 5.6 : 7.5, c = R.cam; cam.ta = damp(cam.ta ?? a, a, 1.6, dt); cam.tr = damp(cam.tr ?? r, r, 1.6, dt); const x = P.pos.x + Math.sin(cam.ta) * cam.tr, z = P.pos.z + Math.cos(cam.ta) * cam.tr; c.position.set(x, Math.max(gY(x, z) + .5, P.pos.y + 1.5 + (cam.tr - 5) * .35), z); const s = G.state === 'title' && w ? 1.7 : 0; c.lookAt(P.pos.x + Math.cos(cam.ta) * -s, P.pos.y + (w ? 1.35 : .4), P.pos.z + Math.sin(cam.ta) * s); c.fov = 52; c.updateProjectionMatrix();
    P.g.position.copy(P.pos); P.g.rotation.y = P.yaw; posePlayer(dt, 'foot', 0); P.g.p.head.rotation.y = Math.sin(t * .4) * .25; cam.yaw = P.yaw; ratty(dt); if (Math.random() < dt * 5) FX.add('a', G.ship.position.x + rand(-2, 2), G.ship.position.y + 4.5, G.ship.position.z + rand(-2, 2), 1, 2.6, .4, .5, 3.4, pick(['#6b5d68', '#8b7a80', '#a7938f']), { grow: 4, drag: .3 }); for (const k of VK) placeVehicle(Vs[k], dt); Fauna.update(dt, P.pos); FX.update(dt); World.update(P.pos, dt * .3);
  }
}
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - lastT) / 1000; lastT = now; if (window.__manual) return; const dt = clamp(raw, .001, .05); if (Net.on && Net.idle(dt)) return; if (['pause', 'map', 'note', 'end', 'load'].includes(G.state)) { if (G.state !== 'load' && (frames++ % 6 === 0)) R.render(P.pos); return; } step(dt); R.render(P.pos); if (Photo.cap !== undefined) Photo.grab();
  if (G.state === 'play' && !document.hidden) Perf.tick(raw);
}
async function boot() {
  keepInit();
  const bar = p => $('ldV').style.transform = `scaleX(${p})`; try {
    if (!window.MODELS || Object.keys(window.MODELS).length < 9) { $('ldT').textContent = '게임 파일을 다 받지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.'; return; } await loadModels(p => bar(.6 + p * .25)); R.init(cv); R.renderReady = true; const sc = G.scene = R.scene; World.init(sc); bar(.88); await new Promise(r => setTimeout(r, 20)); FX.init(sc); makePlayer(sc); makeVehicles(sc); G.rat = M('ratty'); G.rat.scale.setScalar(.82); sc.add(G.rat); buildSites(sc); Fauna.init(sc); Story.init(sc); Side.init(sc); P.pos.set(S0.x, fY(S0.x, S0.z - 14), S0.z - 14); P.yaw = Math.PI - .3; Rt.p.copy(P.pos); World.update(P.pos, 0, true); bar(.95); await new Promise(r => setTimeout(r, 20)); step(.016); R.render(P.pos); G.state = 'title'; bar(1);
    Opt.load(); Keep.cloud();
    const hot = window.claude?.hot; hot?.snapshot?.(() => Net.on || G.state === 'title' || G.state === 'load' ? null : snap()); const go = d => { if (okSave(d) && d.step > 0 && G.state === 'title') { d.pid ||= newPid(); Keep.merge([d]); } }; hot?.ready ? hot.ready(go) : go(hot?.data);
    $('load').classList.remove('on'); $('title').classList.add('on'); requestAnimationFrame(loop); window.ready = 1;
  } catch (e) { console.error(e); $('ldT').textContent = '이 브라우저에서 3D 화면을 열지 못했습니다. WebGL 2를 지원하는 최신 브라우저에서 다시 열어 주세요.'; }
}
boot();
