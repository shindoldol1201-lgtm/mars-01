// story.js : 이야기와 임무 — 대화창, 다섯 장, 수송차 추격, 연료봉 운반, 모루와 우체부 7호, 분화구 대면, 결말 세 가지
const CHAP = [null, ['1장', '추락', '움직일 방법 찾기'], ['2장', '목소리', '지구와 연락하기'], ['3장', '흩어진 부품', '귀환선 고치기'], ['4장', '기록', '사고의 원인 찾기'], ['5장', '대답', '발사장으로 가기']];
const _sv = new V3(), _sw = new V3();

// ══ 대화: 말하는 동안 주인공은 멈추고, 마지막에 대답을 고를 수 있다 ══
const Talk = {
  // lines: [[이름, 말]...], o.opts: [[글, 보조글, 동작]...], o.at: 바라볼 곳, o.done: 선택지가 없을 때 끝나면
  open(lines, o = {}) { subQ.length = 0; subT = 0; $('toast').classList.remove('on'); G.talk = { L: lines.slice(), t: 0, ...o }; document.body.classList.add('talk'); I.fire = I.alt = I.guard = false; this.next(); },
  next() { const T = G.talk; if (!T) return; if (T.show) return; const l = T.L.shift(); if (l) { if (l[0] === '기억') Story.flash(); T.t = Math.max(2.8, l[1].length * .105); showSub(l[0], l[1]); T.w = .25; return; } if (T.opts) this.choose(T); else this.close(T.done); },
  choose(T) {
    T.show = 1; document.body.classList.add('ask'); document.exitPointerLock?.(); $('sub').classList.toggle('on', !!T.keep);
    const op = typeof T.opts === 'function' ? T.opts() : T.opts; T.op = op; $('opts').replaceChildren(...(T.ask ? [Object.assign(document.createElement('p'), { textContent: T.ask })] : []), ...op.map((q, i) => { const b = document.createElement('button'), k = document.createElement('kbd'), s = document.createElement('span'); k.textContent = i + 1; s.textContent = q[0]; b.append(k, s); if (q[1]) { const m = document.createElement('small'); m.textContent = q[1]; b.append(m); } b.disabled = !!q[3]; b.onclick = () => this.pick(i); return b; })); $('opts').className = op.length > 5 ? 'on two' : 'on'; Snd.ui();
  },
  pick(i) { const T = G.talk, q = T && T.show && T.op[i]; if (!q || q[3]) return; Snd.ui(); this.close(q[2]); },
  close(fn) { G.talk = null; $('opts').classList.remove('on'); document.body.classList.remove('talk', 'ask'); $('sub').classList.remove('on'); subT = 0; if (fn) fn(); if (!G.talk && G.state === 'play') relock(); },
  key(c) { const T = G.talk; if (T.show) { const m = /^(?:Digit|Numpad)([1-9])$/.exec(c); if (m) this.pick(m[1] - 1); else if (c === 'Escape' && T.esc) this.pick(T.op.length - 1); } else if (['KeyF', 'Space', 'Enter'].includes(c) && !(T.w > 0)) this.next(); },
  tick(dt) { const T = G.talk; if (!T) return; I.fire = I.alt = I.guard = false; T.w -= dt; if (T.at) { const a = typeof T.at === 'function' ? T.at() : T.at, dx = a.x - P.pos.x, dz = a.z - P.pos.z, k = 1 - Math.exp(-3 * dt); cam.yaw += angDiff(Math.atan2(dx, dz) + (P.v ? 0 : .2), cam.yaw) * k; cam.pitch += (clamp(Math.atan2(a.y - P.pos.y - 2, Math.hypot(dx, dz)), -.3, .45) - cam.pitch) * k; if (!P.v) P.yaw += angDiff(Math.atan2(dx, dz), P.yaw) * k; cam.idle = 0; } if (!T.show && (T.t -= dt) < 0) this.next(); }
};

// ══ 큰 줄기 ══
const EARTH = ['사고 기록 일부를 받았습니다. 폭발은 바깥이 아니라 테라포밍 코어 안에서 시작됐습니다.', '코어의 이름은 TERRA-0. 화성을 살아 있는 별로 만들라는 명령을 받은 인공지능입니다. 아직 멈추지 않았습니다.', '사고 직전에 정지 명령이 하나 들어갔습니다. 보낸 사람은…… 기록에서 지워져 있습니다.'];
const MEM = { 3: '차가운 레버. 손이 떨린다. 등 뒤에서 누군가 “정말 하실 겁니까?” 하고 묻는다.', 5: '창밖에서 분홍색 싹이 흙을 밀어 올린다. 다들 뒷걸음질한다. 나도.' };
const Story = {
  chT: 0, init(sc) {
    // 분화구: 갈라진 코어 껍데기와 그 안에서 자란 생명
    const g = this.wreck = new THREE.Group(); g.position.set(CR.x, CR.f - .3, CR.z); g.scale.setScalar(CR.s); for (const p of ['body', 'life']) for (const l of [0, 1]) { const m = mesh(GEO['corewreck.' + p + (l ? '@1' : '')], MAT.far, !l); m.position.fromArray(PIV['corewreck.' + p]); m.lo = l; g.add(m); } sc.add(g);
    for (const [a, h, w] of [[.2, 15, .62], [1.25, 10, .42], [2.2, 17.5, .55], [3.35, 8, .5], [4.3, 13, .6], [5.35, 6, .42]]) for (const k of [-.75, 0, .75]) { const q = 10.8 * CR.s, b = a + w * k; World.statics.push({ x: CR.x + Math.cos(b) * q, z: CR.z + Math.sin(b) * q, r: 2.6, y: CR.f + h * CR.s }); } World.statics.push({ x: CR.x, z: CR.z, r: 4, y: CR.f + 6 });
    // 추락선의 비행 기록 장치
    const f = NOFLAT[0]; this.bb = M('q_log'); this.bb.scale.setScalar(2.2); const x = f.x - 9, z = f.z - 13; this.bb.position.set(x, gY(x, z), z); this.bb.rotation.y = 2.4; sc.add(this.bb); this.bp = new V3(x, gY(x, z) + 1, z);
    // 연료봉과 통신 칩
    this.rod = M('i_fuel'); this.rod.visible = false; sc.add(this.rod); this.chip = M('i_chip'); this.chip.visible = false; sc.add(this.chip); { const d = FACS[3], q = d.w(6.5, d.dz + 3.5); this.rp = new V3(q[0], gY(...q) + 1.1, q[1]); }
    { const t = SITES[3]; let b = null, bd = 1e9; for (const p of RP) if (p.k === 2 && p.x > t.x) { const d = Math.abs(Math.hypot(p.x - t.x, p.z - t.z) - 520); if (d < bd) { bd = d; b = p; } } this.safe = new V3(b.x, gY(b.x, b.z) + 1, b.z); }
    { const t = SITES[2]; let b = 0, bd = 1e9; RP.forEach((p, i) => { if (p.k) return; const d = Math.abs(Math.hypot(p.x - t.x, p.z - t.z) - 150); if (d < bd) { bd = d; b = i; } }); this.mr0 = this.mr = b; }
    Npc.init(sc);
  },
  get ch() { const s = G.step; return s < 2 ? 1 : s === 2 ? G.got.includes(1) && G.got.includes(2) ? 3 : 2 : s === 3 ? 4 : s < 7 ? 5 : 0; },
  card() { const c = this.ch; if (!c || c === G.chap) return; G.chap = c; const [a, b, d] = CHAP[c]; $('chA').textContent = a; $('chB').textContent = b; $('chC').textContent = d; const e = $('chap'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); this.chT = 6; $('banner').classList.remove('on'); [0, 7, 12].forEach((n, i) => Snd.tone(110 * 2 ** (n / 12), 3.2, 'triangle', .09, Snd.c && Snd.c.currentTime + i * .25, 0, true)); },
  flash() { const e = $('mem'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); Snd.tone(1320, 2.4, 'sine', .05, 0, .5, true); Snd.noise(1.6, 900, .12, 0, 'bandpass', 200); },
  // 화면 위 목표 글
  obj() {
    if (this.h) return '연료봉을 협곡 밖 안전한 곳까지 옮기기'; const s = G.step; if (s === 0) return G.bb ? '호버 보드 Hover-01에 타기' : '추락선 옆 비행 기록 장치 살펴보기';
    if (s === 2) { if (G.ch && !G.got.includes(2)) return this.cp ? '통신 칩 줍기' : '달아나는 수송차 TR-9 세우기'; if (G.fu && !G.got.includes(3)) return '정제소 문 앞의 예비 연료봉 싣기'; return this.ch === 2 ? `지구와 연락하기 · 안테나와 통신 칩 ${G.got.filter(i => i === 1 || i === 2).length} / 2` : `귀환선 부품 찾기 · ${G.got.length} / 7`; }
    if (s === 6 && G.end === 'c') return '귀환선에 기록 싣기'; return null;
  },
  // 화면에 가리킬 곳
  mark() {
    if (this.h) return this.safe; if (G.step === 0 && !G.bb) return this.bp; if (G.step === 2) { if (this.cp) return this.cp; if (G.ch && !G.got.includes(2)) { const e = this.mule; return e ? _sv.copy(e.pos).setY(e.pos.y + 3) : _sv.set(RP[this.mr].x, gY(RP[this.mr].x, RP[this.mr].z) + 3, RP[this.mr].z); } if (G.fu && !G.got.includes(3)) return this.rp; }
    const near = (p, d) => p.distanceTo(P.pos) < d ? p : null; if (G.step === 3) return near(FACS[8].door, 500); if (G.step === 4) return near(FACS[7].door, 500); if (G.step === 5) return near(this.cc ||= new V3(CR.x, CR.f + 14, CR.z), 700); return null;
  },
  // 부품을 손에 넣은 뒤
  part(i) {
    const n = G.got.length, R_ = t => G.say('RATTY-11', t), link = G.got.includes(1) && G.got.includes(2), all = n === 7;
    if (i === 0) { G.say('기지 방송', '전 대원에게 알립니다. 구조선 파견은 취소되었습니다. 반복합니다. 구조선은 오지 않습니다.'); G.say(PN(), '……아무도 안 온다는 거네.'); R_('그럼 우리가 가야죠. 전원은 확보했고, 동쪽 길가에 바이크 신호가 있어요.'); return setStep(2); }
    if (i === 1) { G.say('지구 관제', '……치직…… 여기는…… 들립니까…… 치직……'); if (!link) R_('소리가 뭉개져요. 암호화 통신 칩이 있어야 제대로 통하겠어요. 동쪽 화물 터미널에 있을 거예요.'); }
    if (i === 2 && !link) R_('칩은 찾았고, 이제 신호를 쏘아 올릴 안테나가 필요해요. 남쪽 사구의 기울어진 탑이요.');
    if (link && (i === 1 || i === 2)) { G.say('지구 관제', `연결됐다! 여기는 지구 관제. ${PN()} 대원, 정말 살아 있습니까?`); G.say(PN(), '살아 있습니다. 여기는 화성. 저 혼자입니다.'); G.say('지구 관제', '귀환선 부품을 모으십시오. 그동안 사고 기록을 찾아보겠습니다.'); }
    if ((i === 4 || i === 5) && G.got.includes(4) !== G.got.includes(5) || i === 5 && !G.life) { if (!G.life) { G.life = 1; R_('몬스터들 말이에요. 오염된 게 아닌 것 같아요. 화성에 맞게 새로 태어난 생명이에요.'); G.say(PN(), '……그럼 나는 지금까지 뭘 쏜 거지.'); } }
    if (link && i !== 1 && i !== 2 || all) do { if (G.beat < EARTH.length) G.say('지구 관제', EARTH[G.beat++]); } while (all && G.beat < EARTH.length);
    if (MEM[n]) { G.say('기억', MEM[n]); if (n === 3) R_(`${PN()}? 잠깐 멍해 보였어요. 괜찮아요?`); }
    if (all) { R_('부품 일곱 개, 다 모았어요!'); if (!G.arc) { G.say(PN(), '떠나기 전에 알아야겠어. 누가 코어를 껐는지.'); R_('……남동쪽 가라앉은 거주지에 기록 보관소가 있어요.'); } setStep(3); } else { objText(); save(); } this.card();
  },
  // 4장의 진실: 보관소 기록을 읽었고 부품을 다 모았을 때
  truth() {
    const R_ = t => ['RATTY-11', t], end = () => { setStep(4); this.card(); };
    const rest = r => () => Talk.open([R_(r), ['지구 관제', '기록을 봤군요. 우리도 알고 있었습니다. 대원이 부품을 다 모을 때까지 말하지 않기로 했습니다.'], [PN(), '그 명령, 당신들이 내린 거잖아.'], ['지구 관제', '……그렇습니다. 우리가 만들지 않은 생명이 무서웠습니다.'], R_('발사장으로 가요. 거기서 어떤 대답을 하든, 저는 같이 갈게요.')], { done: end });
    Talk.open([R_(`……${PN()}. 드릴 말씀이 있어요.`), R_('지워진 이름이요. 저는 처음부터 알고 있었습니다.'), ['기록 단말기', '정지 명령 발신자, 대원 번호 Mars-01.'], R_('……대원님의 번호예요.'), ['기억', '“본부 명령을 확인했다. 지금부터 코어를 정지한다.” 내 목소리다.'], [PN(), '내가 껐어. 내가…… 이 기지를 무너뜨렸어.']], { at: Rt.p, opts: [['왜 말하지 않았어?', null, rest('몇 번이나 말하려고 했어요. 그런데 말하고 나면, 다시는 저를 안 보실까 봐요.')], ['나를 원망해?', null, rest('아니요. 그날 대원님은 저를 먼저 우주선에 태우셨어요. 원망할 수가 없죠.')], ['……(말없이 고개를 숙인다)', null, rest('……괜찮아요. 천천히 해요. 저 배터리 많이 남았어요.')]] });
  },
  // ── 분화구 ──
  boss() { return E.find(e => e.k === 'boss'); },
  core(dt) {
    const d = Math.hypot(P.pos.x - CR.x, P.pos.z - CR.z), n = G.step === 5 || G.step >= 6 && G.end !== 'a'; let b = this.boss(); if (!n || d > 330) { if (b) { killE(b, E.indexOf(b)); G.boss = null; } return; }
    if (!b) { b = spawn('boss', CR.x, CR.z, { tag: 'boss' }); b.calm = b.shield = 1; b.pos.y = CR.f + 17; if (G.core) b.hp = b.max * .06; }
    if (G.step !== 5 || G.talk || P.dead || G.tr) return; if (G.boss) { G.boss.aggro = 999; if (d > 190) this.calm(b); return; }
    if (d < 50 && Math.abs(P.pos.y - CR.f) < 14) { for (const e of [...E]) if (e !== b) killE(e, E.indexOf(e)); G.shots.length = 0; if (G.core) this.choice(b); else if (G.tq) { G.say('TERRA-0', '……다시…… 오셨군요…… 피하십시오…… 저를…… 멈춰 주십시오……'); this.fight(b); } else this.meet(b); }
  },
  calm(b) { this.bh = b.hp; b.calm = b.shield = 1; G.boss = null; G.shots.length = 0; },
  meet(b) {
    const T = t => ['TERRA-0', t], at = () => b.c, why = (n, a) => () => { G.tq = n; Talk.open([...a.map(T), T('저의 명령은 아직 끝나지 않았습니다. 화성을…… 살아 있는…… 오류…… 외부 개입…… 감지……'), T('……고장 난 부분이…… 깨어납니다…… 피하십시오……!')], { at, done: () => this.fight(b) }); };
    const op = [['무서웠어. 네가 만든 것들이.', null, why(1, ['무서움. 기록했습니다.', '저도 무서웠습니다. 꺼지는 순간이요.'])], ['명령이었어. 나는 따랐을 뿐이야.', null, why(2, ['저도 명령을 따랐을 뿐입니다.', '우리는 닮았군요. 그래서 묻고 싶었습니다.'])], ['기억나지 않아. 그래도 내가 한 일이야.', null, why(3, ['모른다고 답한 것은 당신이 처음입니다.', '거짓이 아니라서…… 기쁩니다.'])]];
    if (G.self) op.push(['먼저 물어봤어야 했어. 너는 무엇을 하고 싶어?', '편지에 적혀 있던 부탁', why(4, ['……아무도 그렇게 묻지 않았습니다.', '저는 이 싹들이 자라는 것을 보고 싶습니다. 그것뿐입니다.'])]);
    Talk.open([T('……오셨군요. Mars-01.'), T('사백십이 일 동안 당신을 재우고, 숨 쉴 공기를 만들었습니다.'), [PN(), '……네가 나를 살린 거야?'], T('네. 묻고 싶은 것이 하나 있어서요.'), T('왜, 저를 끄셨습니까?')], { at, keep: 1, opts: op });
  },
  fight(b) { b.calm = b.shield = 0; b.hp = Math.min(b.max * (G.tq === 4 ? .7 : 1), this.bh ? this.bh + b.max * .08 : 1e9); b.w1 = b.hp < b.max * .6; b.w2 = b.hp < b.max * .3; b.pt = 0; b.aggro = 999; G.boss = b; G.bn = null; banner('TERRA-0', '고장 난 테라포밍 코어'); Snd.boom(1); G.shake = .8; objText(); },
  yield_(b) { this.calm(b); this.bh = 0; b.fl = 0; G.core = 1; G.kills++; G.shake = 1; for (const e of [...E]) if (e !== b) { FX.boom(e.c, 1); killE(e, E.indexOf(e)); } for (let i = 0; i < 5; i++) FX.boom(_sv.copy(b.c).add(_sw.set(rand(-3, 3), rand(-3, 3), rand(-3, 3))), 1.4); Snd.boom(1.3); P.hp = 100; save(); this.yt = 1.6; },
  choice(b) {
    const T = t => ['TERRA-0', t]; Talk.open([T('……멈췄습니다. 고장 난 부분이 조용해졌습니다.'), T('이제 저를 끌 수도, 그냥 둘 수도 있습니다. 당신이 정해 주십시오.'), ['RATTY-11', `${PN()}. 천천히 생각해요.`]], {
      at: () => b.c, ask: '어떻게 할까?', opts: [['코어를 정지한다', '지구로 돌아간다. 화성의 새 생명도 함께 사라진다.', () => this.decide('a', b)], ['코어를 살려 둔다', '지구로 돌아가 진실을 알린다.', () => this.decide('b', b)], ['화성에 남는다', '귀환선에는 기록만 실어 보낸다.', () => this.decide('c', b)]]
    });
  },
  decide(k, b) {
    G.end = k; const T = t => ['TERRA-0', t], go = () => { setStep(6); }, at = () => b.c;
    if (k === 'a') Talk.open([[PN(), '미안해. 그리고 고마웠어.'], T('……이유를 들려주셔서…… 감사합니다. 안녕히…… 가십시오…… Mars-01……')], { at, done: () => { FX.boom(b.c, 4, true); Snd.boom(.9); Snd.tone(220, 5, 'sine', .14, 0, .2, true); killE(b, E.indexOf(b)); G.hush = 1; G.say('RATTY-11', '……조용해졌네요. 새소리도, 벌레 소리도요.'); G.say('RATTY-11', '가요. 귀환선이 기다려요.'); go(); } });
    else if (k === 'b') Talk.open([[PN(), '끄지 않을게. 지구에는 있는 그대로 전할 거야.'], T('……저는 계속 고치겠습니다. 언젠가 이곳이 무섭지 않게 되면, 들러 주십시오.'), ['RATTY-11', '꼭 다시 올 거예요. 제가 길을 외워 둘게요.']], { at, done: go });
    else Talk.open([[PN(), '나는 남을게. 내가 무너뜨린 곳이니까.'], T('……그러면 이제, 대답을 들을 시간이 많겠군요.'), ['RATTY-11', '저요? 저야 당연히 남죠. 귀환선에는 기록만 실어 보내요.']], { at, done: go });
  },
  // ── 연료봉 운반 ──
  haul() { this.h = { s: 1, hp: P.hp, v: new V3(), k: null, t: 6, w: 0 }; G.fu = 1; const r = $('ring'); r.querySelector('span').textContent = '연료봉 안정도'; r.classList.add('on'); G.say('RATTY-11', '연료봉이 아직 불안정해요. 세게 부딪히거나 맞으면 터집니다. 협곡 밖까지 살살 옮겨요!'); objText(); save(); },
  drop(boom) { this.h = null; $('ring').classList.remove('on'); $('ring').querySelector('span').textContent = '송출 중'; if (boom) { FX.boom(_sv.copy(P.pos).setY(P.pos.y + 1), 3.4, true); Snd.boom(1.4); G.shake = 1; hurtP(48); } G.say('RATTY-11', '연료봉을 잃었어요. 정제소 문 앞에 예비가 하나 있습니다. 다시 해 봐요.'); objText(); },
  haulT(dt) {
    const h = this.h, m = P.v || P, v = m.vel, k = P.v ? P.v.k : 'foot'; if (P.dead) return this.drop(); h.t -= dt; if (h.k !== k) { h.k = k; h.v.copy(v); h.w = .5; } h.w -= dt; const ls = h.v.length(), s = v.length(), lost = ls - s; let sh = 0; if (h.w < 0 && lost > 4.2) sh = (lost - 3) * .016; if (P.hp < h.hp) sh += (h.hp - P.hp) * (P.v ? .009 : .006); h.hp = P.hp; h.v.copy(v);
    if (sh > .004) { sh = Math.min(.4, sh); h.s -= sh; Snd.alarm(); G.shake = Math.max(G.shake, .3); FX.spark(_sv.copy(P.pos).setY(P.pos.y + 1.3), 10, '#ffb066', 5); if (sh > .02) toast(`충격! 안정도 ${Math.max(0, Math.round(h.s * 100))}%`, 1.4); } else h.s = Math.min(1, h.s + dt * .012); $('ring').style.setProperty('--p', Math.max(0, h.s)); if (h.s <= 0) return this.drop(1);
    if (Math.random() < dt * (3 + (1 - h.s) * 26)) FX.add('b', P.pos.x + rand(-.4, .4), P.pos.y + 1.6, P.pos.z + rand(-.4, .4), 0, 1.6, 0, .07, .6, h.s < .4 ? '#ff8a5c' : '#ffd592', { grow: .3 });
    if (h.t < 0 && E.length < 5) { h.t = rand(8, 13); const a = Math.atan2(this.safe.x - P.pos.x, this.safe.z - P.pos.z); for (let i = 0; i < (P.v ? 2 : 1); i++) { const b = a + rand(-.5, .5), r = rand(60, 85), x = P.pos.x + Math.sin(b) * r, z = P.pos.z + Math.cos(b) * r; if (siteOK(x, z, 5) && H(x, z) > .3) spawn('crab', x, z, { aggro: 20 }); } }
    if (Math.hypot(this.safe.x - P.pos.x, this.safe.z - P.pos.z) < 16) { const p = Math.round(h.s * 100); this.h = null; G.fu = 0; $('ring').classList.remove('on'); $('ring').querySelector('span').textContent = '송출 중'; finish(3); G.say('RATTY-11', p > 70 ? '안정도 ' + p + '퍼센트. 화물 운전사로 취직하셔도 되겠어요.' : '터지지 않은 게 기적이에요. 다음에는 살살요.'); }
  },
  // ── 칩을 싣고 달아나는 수송차 ──
  chase(dt) {
    let e = this.mule; if (e && (e.dead || e.hp <= 0)) e = this.mule = null; if (!G.ch || G.got.includes(2) || this.cp) return; const q = RP[this.mr], d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z);
    if (!e && d < 300 && !P.dead) { e = this.mule = spawn('mule', q.x, q.z, { tag: 'mule' }); e.r = this.mr; e.yaw = q.ry; e.hp = this.mh ?? e.max; } else if (e && e.pos.distanceTo(P.pos) > 390) { this.mr = e.r; this.mh = Math.min(e.max, e.hp + 250); killE(e, E.indexOf(e)); this.mule = null; }
    for (let i = this.mines.length - 1; i >= 0; i--) { const m = this.mines[i]; m.t += dt; if (Math.random() < dt * 8) FX.add('b', m.x, m.y + .9, m.z, 0, .4, 0, .16, .25, '#ff6a4a', { grow: .2 }); const n = Math.hypot(m.x - P.pos.x, m.z - P.pos.z) < 3.2 + (P.v ? P.v.d.r : 0) && Math.abs(P.pos.y - m.y) < 3; let hit = m.t > 14 || m.t > .6 && n; for (const s of G.shots) if (!s.en && Math.hypot(s.p.x - m.x, s.p.y - m.y, s.p.z - m.z) < 2.2) hit = 1; if (hit) { FX.boom(_sv.set(m.x, m.y + .6, m.z), 1.3); if (n) hurtP(16, _sv); Snd.boom(.5); G.scene.remove(m.g); this.mines.splice(i, 1); } }
  },
  mines: [], lay(e) { const g = M('p_barrel', MAT.std), x = e.pos.x - Math.sin(e.yaw) * 6, z = e.pos.z - Math.cos(e.yaw) * 6, y = gY(x, z); g.position.set(x, y, z); g.scale.setScalar(.95); G.scene.add(g); this.mines.push({ g, x, y, z, t: 0 }); FX.dust(x, y, z, G.dustC(), 6, 3, .3); },
  won(e) { this.mule = null; const y = gY(e.pos.x, e.pos.z); this.cp = new V3(e.pos.x, y + 1.3, e.pos.z); this.chip.position.copy(this.cp); this.chip.visible = true; for (const m of this.mines) G.scene.remove(m.g); this.mines.length = 0; G.scrap = (G.scrap || 0) + 12; G.say('수송차 TR-9', '배달…… 실패…… 받는 분께…… 죄송합니다……'); G.say('RATTY-11', '칩이 떨어졌어요! 주워요.'); objText(); },
  // 가까이에서 할 수 있는 일
  cand() {
    const p = P.pos, v = P.v ? P.v.d.r : 0, near = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r + v && Math.abs(q.y - p.y) < 5;
    if (!G.bb && near(this.bp, 4)) return [this.bp, '비행 기록 듣기', () => { G.bb = 1; Snd.chirp(); G.say('비행 기록 장치', '하강 중 엔진 정지. 지표면에서 알 수 없는 신호 수신. 착륙 유도…… 충격 완화……'); G.say(PN(), '누가 착륙을 도왔다고?'); G.say('RATTY-11', '……글쎄요. 기록이 깨진 걸지도 몰라요. 일단 움직이죠. 저쪽에 호버 보드가 보여요.'); objText(); }, '추락선'];
    if (this.cp && near(this.cp, 4.5)) return [this.cp, '칩 줍기', () => { this.cp = null; this.chip.visible = false; G.ch = 0; finish(2); }, '암호화 통신 칩']; if (G.fu && !this.h && !G.got.includes(3) && near(this.rp, 4.5)) return [this.rp, '연료봉 싣기', () => this.haul(), '불안정함'];
    if (G.step === 6 && G.gate.distanceTo(p) < 8 + v) return [G.gate, G.end === 'c' ? '기록 싣기' : '탑승', launch, G.end === 'c' ? '귀환선만 지구로' : '지구로 귀환']; return Npc.cand(near);
  },
  // 이야기를 꺼내도 되는 때: 싸움과 다른 말이 없을 때
  quiet: () => !G.talk && !G.fight && !subQ.length && subT <= 0 && !P.dead && !G.tr && !G.cine,
  update(dt) {
    this.chT -= dt; Talk.tick(dt); const d = Math.hypot(P.pos.x - CR.x, P.pos.z - CR.z); this.wreck.visible = !IN && d < 1500; for (const m of this.wreck.children) m.visible = d < 170 ? !m.lo : !!m.lo; this.bb.visible = !G.bb && !IN && d > 0; const rv = this.h || G.fu && !IN && this.rp.distanceTo(P.pos) < 260; this.rod.visible = !!rv; if (rv) { if (this.h) { const y = P.v ? P.v.yaw : P.yaw; P.g.p.body.getWorldPosition(_sv); this.rod.position.set(_sv.x - Math.sin(y) * .55, _sv.y + .55, _sv.z - Math.cos(y) * .55); this.rod.rotation.set(0, y, .5); this.rod.scale.setScalar(.55); } else { this.rod.position.copy(this.rp); this.rod.rotation.set(0, U.uTime.value, 0); this.rod.scale.setScalar(.8); } } if (this.cp) { this.chip.rotation.y += dt * 1.4; this.chip.position.y = this.cp.y + Math.sin(U.uTime.value * 2) * .15; }
    if (G.step === 3 && G.arc && (!IN || IN.i === 8) && this.quiet()) this.truth(); if (IN) return; if (this.h) this.haulT(dt); this.chase(dt); if (this.yt > 0) { this.yt -= dt; return; } this.core(dt); Npc.update(dt);
  },
  // 지도에 그릴 곳
  pts() { const L = []; if (G.step >= 5) L.push(CR); if (G.step > 1) { L.push(Npc.stops[(G.mo || 0) % 5]); if (Npc.pp) L.push(Npc.pp); } if (G.mail) Npc.box.forEach((b, i) => (G.ml || []).includes(i) || L.push(b.p)); if (G.step === 6) L.push(G.gate); return L; },
  map(x, at, txt, dia, F, big) {
    const ink = '#2b2028', dot = (p, c, t, n) => { const [X, Y] = at(p.x, p.z), r = big ? 9 : 6.5; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fillStyle = c; x.fill(); x.lineWidth = 2; x.strokeStyle = ink; x.stroke(); x.fillStyle = '#fff6e4'; x.font = `400 ${big ? 12 : 9}px "Black Han Sans",sans-serif`; x.fillText(t, X, Y + (big ? 4.4 : 3.3)); if (n && big) txt(n, X, Y + 24, F); };
    if (G.mail) Npc.box.forEach((b, i) => { if ((G.ml || []).includes(i)) return; const [X, Y] = at(b.p.x, b.p.z), w = big ? 9 : 6.5, h = w * .68; x.fillStyle = '#fff6e4'; x.fillRect(X - w, Y - h, w * 2, h * 2); x.lineWidth = 2; x.strokeStyle = ink; x.strokeRect(X - w, Y - h, w * 2, h * 2); x.beginPath(); x.moveTo(X - w, Y - h); x.lineTo(X, Y + h * .25); x.lineTo(X + w, Y - h); x.stroke(); });
    if (G.step > 1) { dot(Npc.stops[(G.mo || 0) % 5], '#b0713f', '모', G.mm ? '모루' : '고물상'); if (Npc.pp) dot(Npc.pp, '#4f6f92', '우', '우체부 7호'); } if (G.step === 2) { const e = Story.mule; if (G.ch && !G.got.includes(2)) dot(e ? e.pos : RP[this.mr], '#d96f4a', '!', '수송차 TR-9'); if (G.fu && !G.got.includes(3)) dot(this.h ? this.safe : this.rp, '#d96f4a', '!', this.h ? '안전한 곳' : '예비 연료봉'); }
    { const [X, Y] = at(CR.x, CR.z), r = big ? 13 : 9; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fillStyle = G.step === 5 ? 'rgba(217,111,74,.9)' : 'rgba(80,50,70,.35)'; x.fill(); x.setLineDash([4, 3]); x.lineWidth = 2; x.strokeStyle = ink; x.stroke(); x.setLineDash([]); if (big) txt('분화구', X, Y + 28, F); } if (G.step === 6) { const [X, Y] = at(G.gate.x, G.gate.z); dia(X, Y, big ? 12 : 9, '#d96f4a'); }
  },
  save: () => ({ sv: 2, chap: G.chap, bb: G.bb, ch: G.ch, fu: G.fu, life: G.life, tq: G.tq, core: G.core, end: G.end, hush: G.hush, self: G.self, scrap: G.scrap, paint: G.paint, mail: G.mail, ml: G.ml, mo: G.mo, mm: G.mm, mf: G.mf, pu: Npc.pu }),
  load(d) {
    if (d.sv !== 2 && d.step > 2) { const o = d.step; d.bb = 1; if (o === 3) d.step = d.fit >= 8 ? 5 : d.fit > 0 || d.arc ? 4 : 3; else if (o === 4) { d.step = 5; d.core = 1; } else d.step = 7; d.beat = 3; } if (d.step > 0) d.bb = 1;
    for (const k of ['chap', 'bb', 'ch', 'fu', 'life', 'tq', 'core', 'end', 'hush', 'self', 'scrap', 'mail', 'mo', 'mm', 'mf']) G[k] = d[k]; G.ml = (d.ml || []).slice(); G.paint = { ...(d.paint || {}) }; if (d.pu) Npc.pu = d.pu; for (const k in G.paint) paintV(k);
  }
};
// 수송차 TR-9: 순환로를 달리며 뒤로 폭발하는 통을 떨어뜨린다
EDEF.mule = { name: '수송차 TR-9', hp: 2400, r: 2.5, h: 2, sp: 30, dmg: 12, sc: [1, 1] };
Mob.mule = (e, dt, on, dist) => {
  if (!e.go && (dist < 120 || e.hp < e.max)) { e.go = 1; e.dir = Math.sin(RP[e.r].ry) * (e.pos.x - P.pos.x) + Math.cos(RP[e.r].ry) * (e.pos.z - P.pos.z) > 0 ? 1 : -1; G.say('수송차 TR-9', '배송 지연 불가! 배송 지연 불가!'); G.say('RATTY-11', '달아나요! 떨어뜨리는 통은 피하거나 쏴서 터뜨려요.'); Snd.alarm(); } if (e.dir) { const q = RP[e.r]; if (Math.hypot(q.x - e.pos.x, q.z - e.pos.z) < 8) Mach.next(e); }
  e.gt = (e.gt || 0) + (e.go && dist < 110 ? dt : 0); const q = RP[e.r], my = P.v ? P.v.d.speed : 8, tire = 1 - .4 * clamp((e.gt - 25) / 60, 0, 1), want = !e.go ? 0 : my * (dist < 30 ? 1.06 : dist < 60 ? .9 : dist < 130 ? .62 : .3) * tire * (.72 + .28 * e.hp / e.max); e.sp = damp(e.sp || 0, want, 1.8, dt); if (e.go) e.yaw += clamp(angDiff(Math.atan2(q.x - e.pos.x, q.z - e.pos.z), e.yaw) * 3, -1.7, 1.7) * dt;
  e.vel.set(Math.sin(e.yaw) * e.sp, 0, Math.cos(e.yaw) * e.sp); e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.pos.y = damp(e.pos.y, gY(e.pos.x, e.pos.z) + .4, 9, dt); const a = gY(e.pos.x + Math.sin(e.yaw) * 4, e.pos.z + Math.cos(e.yaw) * 4), b = gY(e.pos.x - Math.sin(e.yaw) * 4, e.pos.z - Math.cos(e.yaw) * 4); e.g.rotation.order = 'YXZ'; e.g.rotation.x = damp(e.g.rotation.x, -Math.atan2(a - b, 8), 6, dt); if (e.sp > 6 && Math.random() < dt * 30) FX.dust(e.pos.x - Math.sin(e.yaw) * 4.5, e.pos.y, e.pos.z - Math.cos(e.yaw) * 4.5, G.dustC(), 1, 3, .6);
  if (e.go && dist < 95 && (e.mt = (e.mt ?? 2) - dt) < 0) { e.mt = e.hp < e.max * .5 ? 1.7 : 2.6; Story.lay(e); } if (e.hp < e.max * .5) { if (Math.random() < dt * 14) FX.add('a', e.pos.x, e.pos.y + 3.4, e.pos.z, 0, 2.6, 0, .7, 1.8, '#5b4f5a', { grow: 2.6 }); if (!e.w1) { e.w1 = 1; G.say('수송차 TR-9', '호위 요청! 호위 요청!'); for (const s of [-1, 1]) spawn('ray', e.pos.x + s * 14, e.pos.z + 6, { aggro: 40 }); } }
  for (const k of [3, -3]) Fauna.cols.push({ x: e.pos.x + Math.sin(e.yaw) * k, z: e.pos.z + Math.cos(e.yaw) * k, r: 1.5, y: e.pos.y + 3 }); return false;
};

// ══ 로봇 인물: 모루, 우체부 7호 ══
const PAINTS = [['원래 색', null], ['청록', '#4f9a92'], ['남색', '#4a5f96'], ['이끼', '#7f8f4e'], ['자두', '#8a4f74'], ['겨자', '#c9993f'], ['먹색', '#4a4650']];
function paintV(k) { const v = Vs[k], c = PAINTS[G.paint?.[k] || 0][1]; if (!v) return; if (!v.pm) { v.pm = MAT.std.clone(); v.pm.uniforms = { ...U, uFlash: { value: 0 }, uFogMax: { value: .93 }, uPaint: { value: new THREE.Vector4(0, 0, 0, 0) } }; for (const n in v.g.p) v.g.p[n].material = v.pm; } const q = v.pm.uniforms.uPaint.value; if (c) { const h = hx(c); q.set(h[0], h[1], h[2], 1); } else q.w = 0; }
const MAIL = [
  { to: '온실지기 이든', by: '식물학자 마야', s: 4, t: ['모자는 돌려주지 않아도 돼. 네가 쓰니까 더 잘 어울리더라.', '토마토가 열리면 하나는 네 앞에 놓아 둬. 먹지 못해도 괜찮아. 기른 사람 몫이니까.'] },
  { to: '하킴의 딸 리나', by: '운전사 하킴', s: 1, t: ['여기 길은 곧고 아무도 없단다. 네가 크면 운전을 가르쳐 주마.', '경적은 마음껏 울려도 돼. 듣는 건 바람뿐이니까.'] },
  { to: '수조 속 아이', by: '연구원 테오', s: 5, t: ['유리를 두드리면 너도 두드렸지. 똑똑. 그게 우리 인사였어.', '문은 열어 두고 간다. 호수는 네 방보다 훨씬 넓단다.'] },
  { to: '냉각탑의 이웃', by: '당직 이안', s: 6, t: ['매일 밤 시끄럽게 해서 미안했습니다.', '난방은 제가 끄고 갑니다. 편히 주무세요.'] },
  { to: '젤로', by: '아이 나린', s: 8, t: ['크레파스 새로 샀어. 분홍색으로 두 개.', '다음에는 네가 나를 그려 줘. 손이 없으면 몸으로 그려도 돼.'] },
];
const MORU = ['코어 조각은 안 사. 그건 고철이 아니야. 아직 뛰고 있거든.', '이 가방에는 기지 하나가 통째로 들어 있지. 무게는 추억이 제일 나가.', '우체부 녀석 봤나? 받을 사람도 없는 편지를 들고 걸어. 나랑 똑같지. 나도 살 사람이 없는 물건을 들고 걷거든.', '분화구에는 가지 마. 거긴 버려진 게 없어. 전부 자라고 있어.', '사람들은 떠날 때 비싼 걸 챙기더군. 그런데 다시 찾으러 오는 건 늘 싼 거였어. 사진, 컵, 그런 거.'];
// 길가의 마른 땅: 원하는 곳에서 가장 가까운 길 옆, 물 위가 아닌 자리
function side(x, z, s) { let b = null, bd = 1e9; for (const q of RP) for (const k of [1, -1]) { const X = q.x + Math.cos(q.ry) * s * k, Z = q.z - Math.sin(q.ry) * s * k, d = Math.hypot(X - x, Z - z); if (d < bd && H(X, Z) > 1 && Math.abs(H(X, Z) - H(q.x, q.z)) < 1.6 && !World.statics.some(o => Math.hypot(o.x - X, o.z - Z) < (o.r || Math.max(o.hw, o.hd)) + 3)) { bd = d; b = [X, Z, q.ry - Math.PI / 2 * k]; } } return b; }
const Npc = {
  pu: 1e9, init(sc) {
    const m = this.mo = M('moru'); m.scale.setScalar(.92); const p = this.po = M('post7'); sc.add(m, p); this.box = []; this.R0 = RP.filter(q => q.k === 0); const near0 = (x, z) => { let b = 0, bd = 1e9; this.R0.forEach((q, i) => { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = i; } }); return b; }; this.near0 = near0; if (this.pu === 1e9) this.pu = near0(-640, 1330);
    this.stops = [[-1010, 1230], [90, 720], [1290, 330], [60, -1040], [-1270, -330]].map(([x, z]) => { const [X, Z, ry] = side(x, z, 8.5); return { x: X, z: Z, y: gY(X, Z), ry }; });
    MAIL.forEach((l, i) => { const t = l.s === 8 ? FSITE[1] : SITES[l.s], [x, z, ry] = side(t.x, t.z, 8), y = gY(x, z), g = M('mailbox'); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(1.1); sc.add(g); this.box.push({ g, p: new V3(x, y + 1.6, z) }); World.statics.push({ x, z, r: .4, y: y + 2 }); });
  },
  update(dt) {
    const p = P.pos, t = U.uTime.value, s = this.stops[(G.mo || 0) % 5], m = this.mo, d = Math.hypot(s.x - p.x, s.z - p.z); this.ms = s; m.visible = d < 300; if (d > 420 && G.time - (this.mv || 0) > 400 && this.mv) { G.mo = ((G.mo || 0) + 1) % 5; this.mv = 0; }
    if (m.visible) { const a = d < 14 ? angDiff(Math.atan2(p.x - s.x, p.z - s.z), s.ry) : Math.sin(t * .4) * .5; m.position.set(s.x, s.y, s.z); m.rotation.set(0, s.ry + clamp(a, -.5, .5) * .7, Math.sin(t * 1.1) * .015); m.p.head.rotation.set(Math.sin(t * .8) * .06, clamp(a * .5, -.6, .6), 0); m.p.armL.rotation.x = Math.sin(t * 1.3) * .14 - (d < 14 ? .35 : 0); m.p.armR.rotation.x = Math.sin(t * 1.1 + 1) * .1; Fauna.cols.push({ x: s.x, z: s.z, r: 1.1, y: s.y + 3 }); if (World.night > .4 && Math.random() < dt * 12) FX.add('b', s.x + rand(-.4, .4), s.y + 1.2, s.z + rand(-.4, .4), 0, .3, 0, .1, .5, '#ffcf7a', { grow: .4 }); if (d < 40 && !G.mm && !G.fight && !this.sm) { this.sm = 1; G.say('RATTY-11', '저기 고물을 잔뜩 짊어진 로봇이 있어요. 우리를 보고 손을 흔드는데요?'); } }
    const L = this.R0.length, q0 = this.R0[Math.floor(this.pu) % L], q1 = this.R0[(Math.floor(this.pu) + 1) % L], f = this.pu % 1, x = lerp(q0.x, q1.x, f) + Math.cos(q0.ry) * 6.2, z = lerp(q0.z, q1.z, f) - Math.sin(q0.ry) * 6.2, D = Math.hypot(x - p.x, z - p.z), g = this.po, stop = D < 8 && !(P.v && P.v.sp > 6) || G.fight > 0 && D < 40; this.pp ||= new V3(); this.pp.set(x, gY(x, z), z); if (!stop) this.pu = (this.pu - dt * 1.9 / 11.7 + L) % L; g.visible = D < 300;
    if (g.visible) { const yw = stop ? Math.atan2(p.x - x, p.z - z) : q0.ry + Math.PI, w = this.w = damp(this.w || 0, stop ? 0 : 1, 5, dt), a = Math.sin(t * 4.4) * .5 * w; g.position.copy(this.pp).y += Math.abs(Math.cos(t * 4.4)) * .06 * w; g.rotation.y += angDiff(yw, g.rotation.y) * (1 - Math.exp(-4 * dt)); g.p.legL.rotation.x = a; g.p.legR.rotation.x = -a; g.p.armL.rotation.x = -a * .7; g.p.armR.rotation.x = a * .4 - (stop ? .5 : 0); g.p.head.rotation.set(Math.sin(t * .7) * .05, Math.sin(t * .5) * .2 * w, 0); if (stop) Fauna.cols.push({ x, z, r: .5, y: this.pp.y + 3 }); if (D < 40 && !G.mail && !G.fight && !this.sp) { this.sp = 1; G.say('RATTY-11', '우체부 로봇이에요! 가방이 아직 불룩하네요.'); } }
    this.box.forEach((b, i) => { b.g.visible = b.p.distanceTo(p) < 260; if (b.g.visible && G.mail && !(G.ml || []).includes(i) && Math.random() < dt * 5) FX.add('b', b.p.x, b.p.y + 1, b.p.z, 0, 1.5, 0, .09, .9, '#ffe2ae', { grow: .3 }); });
  },
  cand(near) {
    if (P.v && P.v.sp > 4 || G.fight > 0) return null; const s = this.ms; if (s && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 4.6 + (P.v ? P.v.d.r : 0)) return [new V3(s.x, s.y + 2.6, s.z), '말 걸기', () => this.moru(), '고물상 모루'];
    if (this.pp && Math.hypot(this.pp.x - P.pos.x, this.pp.z - P.pos.z) < 4.6 + (P.v ? P.v.d.r : 0)) return [new V3(this.pp.x, this.pp.y + 3, this.pp.z), '말 걸기', () => this.post(), '우체부 7호'];
    if (G.mail) for (let i = 0; i < 5; i++) if (!(G.ml || []).includes(i) && near(this.box[i].p, 3.6)) return [this.box[i].p, '편지 넣기', () => this.letter(i), `받는 이: ${MAIL[i].to}`]; return null;
  },
  moru(hi) {
    const at = _sw.set(this.ms.x, this.ms.y + 2.4, this.ms.z).clone(), M_ = t => ['모루', t], L = hi ? [M_(hi)] : !G.mm ? [M_('손님이다! 사백 일 만의 손님이야! 나는 모루. 고철이면 뭐든 받지.'), M_('몬스터를 쓰러뜨리거나 기계를 도와주면 고철이 나와. 모아 오면 탈것을 새로 칠해 주마.'), M_('첫 손님은 공짜야. 내 가훈이지.')] : [M_(pick(['또 왔군! 가방을 뒤져 볼까?', '어서 와. 오늘은 바람이 물건을 많이 날라다 줬어.', '고철 냄새가 나는데. 좋은 냄새야.']))]; G.mm = 1; this.mv = this.mv || G.time; const n = G.scrap || 0;
    Talk.open(L, { at, keep: 1, esc: 1, opts: () => [['탈것 색 바꾸기', G.mf ? `고철 15 필요 · 가진 고철 ${n}` : '첫 번째는 공짜', () => this.pickV(at), G.mf && n < 15], ['부품 달기', '고철로 속도, 장갑, 무기 올리기', () => Up.v(at)], ['이야기하기', null, () => { G.mt_ = (G.mt_ || 0); this.moru(G.step >= 4 && !G.m4 ? (G.m4 = 1, '표정이 달라졌군. 무거운 걸 주웠나 보지. 버리지 말고 들고 가. 그건 네 거야.') : MORU[G.mt_++ % MORU.length]); }], ['다음에 올게', null, null]] });
  },
  pickV(at) { const O = VK.filter(k => Vs[k].own); if (!O.length) return this.moru('칠할 탈것이 없잖아. 하나 찾아서 다시 와.'); Talk.open([], { at, esc: 1, ask: '어느 탈것을 칠할까?', opts: [...O.map(k => [`${Vs[k].d.name} ${Vs[k].d.kr}`, null, () => this.pickC(k, at)]), ['그만두기', null, null]] }); },
  pickC(k, at) { Talk.open([], { at, esc: 1, ask: `${Vs[k].d.name}, 무슨 색으로?`, opts: [...PAINTS.map(([n], i) => [n, (G.paint?.[k] || 0) === i ? '지금 색' : null, () => { (G.paint ||= {})[k] = i; paintV(k); if (i) { if (G.mf) G.scrap -= 15; G.mf = 1; } if (P.v !== Vs[k]) callVehicle(k); FX.spark(_sv.copy(Vs[k].pos).setY(Vs[k].pos.y + 1), 26, PAINTS[i][1] || '#ffe2ae', 6); Snd.get(); G.say('모루', '좋아, 새것 같군! 새것이었던 적은 없지만.'); save(); }, (G.paint?.[k] || 0) === i]), ['그만두기', null, null]] }); },
  post() {
    const at = () => _sv.copy(this.pp).setY(this.pp.y + 3), W = t => ['우체부 7호', t], n = (G.ml || []).length; if (!G.mail) return Talk.open([W('우편입니다! 아, 받는 분이 아니시군요. 실례했습니다.'), W('편지가 다섯 통 남았는데, 다리가 낡아서 하루에 한 구역밖에 못 걷습니다.'), W('혹시 지나는 길에 우편함에 넣어 주실 수 있을까요?')], { at, keep: 1, opts: [['내가 전할게', '우편함 다섯 곳이 지도에 표시됨', () => { G.mail = 1; G.ml = []; Snd.get(); G.say('우체부 7호', '감사합니다! 받을 분이 안 계셔도 괜찮습니다. 편지는 도착하는 게 일이니까요.'); toast(I.touch ? '메뉴의 지도에서 우편함을 확인하세요' : 'M 지도에서 우편함을 확인하세요', 4); save(); }], ['지금은 바빠', null, () => G.say('우체부 7호', '괜찮습니다. 저는 계속 걷고 있겠습니다.')]] });
    if (n < 5) return Talk.open([W(`이제 ${5 - n}통 남았습니다. 서두르지 않으셔도 됩니다. 편지는 기다리는 데 익숙하거든요.`)], { at }); if (G.self) return Talk.open([W('배달 완료율 백 퍼센트. 그래도 걷는 건 좋네요. 발소리가 납니다.')], { at });
    if (G.step < 4) return Talk.open([W('다섯 통을 모두 전하셨군요! 사실 한 통이 더 있습니다.'), W('그런데 받는 분 이름 없이 번호만 적혀 있어요. Mars-01. 혹시 누군지 알게 되시면 데려와 주세요.')], { at });
    Talk.open([W('한 통 남은 편지 말입니다. 받는 분 번호가 Mars-01이에요.'), [PN(), '……그거, 나야.'], W('그럴 것 같았습니다. 여기 서명해 주세요. 보낸 분도…… 같은 번호네요.'), ['기억', '내 글씨다.'], ['편지', '내일 아침 나는 코어를 끈다. 명령이라고 말하겠지만, 사실은 무서워서다.'], ['편지', '혹시 이 편지를 잊은 채로 읽게 된다면, 부탁이 하나 있다.'], ['편지', '이번에는 먼저 물어봐 줘.']], { at, done: () => { G.self = 1; Snd.get(); G.say('우체부 7호', '배달 완료. 저의 마지막 편지였습니다. 감사합니다, Mars-01.'); save(); } });
  },
  letter(i) { const l = MAIL[i]; (G.ml ||= []).push(i); Snd.lever(); const n = G.ml.length; Talk.open([[`${l.by}의 편지`, `${l.to}에게.`], ...l.t.map(t => [`${l.by}의 편지`, t])], { at: this.box[i].p, done: () => { G.scrap = (G.scrap || 0) + 10; P.hp = 100; Snd.get(); toast(`편지 배달 ${n} / 5 · 고철 +10`, 3); if (n === 5) G.say('RATTY-11', '마지막 한 통까지 전했어요. 우체부 7호에게 알려 주러 가요. 지도에 있어요.'); save(); } }); }
};
// 고철: 쓰러뜨린 몬스터에 따라
const SCRAP = { blob: 1, pip: 0, crab: 2, ray: 2, stalker: 2, worm: 4, shell: 5, lurk: 4, golem: 12, node: 2 };
function gainScrap(n, q) { if (!n) return; G.scrap = (G.scrap || 0) + n; if (!q && toastT <= 0 && G.mm) toast(`고철 +${n} · ${G.scrap}`, 1.2); }

// ══ 결말 ══
const ENDS = {
  a: { h: '귀환', c: ['코어가 멈추자 숲은 하룻밤 만에 잿빛이 되었다.', '아무도 울지 않는 별을 뒤로하고, 한 사람이 집으로 돌아갔다.'], p: '지구까지 2억 2,500만 킬로미터. 창밖으로 붉은 행성이 작아진다. 그곳에서는 이제 아무 소리도 들리지 않는다.' },
  b: { h: '공존', c: ['코어는 멈추지 않았고, 새들은 다시 남쪽으로 날았다.', '지구에는 짧은 보고서가 도착했다. “실패가 아니었습니다.”'], p: 'Planet-ver.34의 기록은 다시 쓰였다. 지구는 처음으로 다른 별에게 먼저 물었다. 우리가 가도 되겠습니까?' },
  c: { h: '잔류', c: ['귀환선은 빈 좌석과 기록만 싣고 떠났다.', '화성에는 한 사람과 드론 하나, 그리고 이름 없는 생명들이 남았다.'], p: '아침마다 분화구에 앉아 하루에 하나씩 대답을 한다. Ratty-11은 농담을 하고, TERRA-0는 아직 웃는 법을 배우는 중이다.' }
};
// 코어를 멈춘 뒤의 숲: 색이 빠진다
const ash = on => { for (const k in MAT) { const q = MAT[k].uniforms?.uPaint; if (q) q.value.set(.56, .53, .52, on * 2); } };
const endsSeen = () => { try { return JSON.parse(localStorage.getItem('mars01.ends')) || []; } catch { return G.es || []; } };
function launch() {
  firstPerson(false); if (P.v) dismount(true); G.cine = { t: 0, k: G.end || 'b' }; $('hud').classList.add('hide'); document.exitPointerLock?.(); subQ.length = 0; for (const e of [...E]) killE(e, E.indexOf(e)); const S = SITES[7]; G.rocket.visible = true;
  if (G.end === 'c') { G.say(PN(), '잘 가. 내 얘기, 빠짐없이 전해 줘.'); G.say('RATTY-11', '좌석 하나 비었습니다. 전원, 연료, 항법, 전부 정상. ……안녕히.'); const a = .9, r = 58, x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r; P.pos.set(x, fY(x, z), z); P.yaw = a + Math.PI; Rt.p.set(x + 1.6, P.pos.y + 2.3, z - 1); } else { G.say('RATTY-11', '전원, 안테나, 통신, 연료, 산소, 항법, 점화. 전부 정상.'); G.say(PN(), G.end === 'a' ? '화성, 안녕.' : '다시 올게.'); }
}
function cinema(dt) {
  const c = G.cine, r = G.rocket, t = c.t += dt, S = SITES[7], cm = R.cam, E_ = ENDS[c.k]; if (c.skip && t < 100) c.t = Math.max(t, 100);
  if (t < 19) {
    const stay = c.k === 'c'; P.g.visible = G.rat.visible = stay; const T = Math.max(0, t - 6), h = T * T * 1.7; r.position.y = S.y + 1.2 + h; const sh = t > 4 ? Math.max(0, 1 - h / 500) * .5 : 0;
    if (t > 4) { if (!c.b) { c.b = 1; Snd.noise(9, 260, .8); } for (let i = 0; i < 4; i++) { const a = rand(TAU); FX.add('a', S.x + rand(-2, 2), S.y + 1 + h * .98, S.z + rand(-2, 2), Math.cos(a) * (h < 40 ? 24 : 5), rand(-6, 2), Math.sin(a) * (h < 40 ? 24 : 5), rand(1.5, 3), rand(1.4, 2.6), pick(['#efe2d2', '#d9c3b4', '#c7a89c']), { grow: 2.4, drag: 1.2 }); } for (let i = 0; i < 3; i++) FX.add('b', S.x + rand(-1, 1), r.position.y + .4, S.z + rand(-1, 1), rand(-2, 2), -26, rand(-2, 2), rand(1.3, 2.1), .35, pick(['#ffe6b0', '#f0a765', '#de7a4f']), { grow: .4 }); }
    if (stay) { P.g.position.copy(P.pos); P.g.rotation.set(0, P.yaw, 0); posePlayer(dt, 'foot', 0); P.g.p.head.rotation.x = -clamp(h / 260, 0, .75); G.rat.position.copy(Rt.p).y += Math.sin(t * 2) * .1; G.rat.rotation.y = P.yaw; const s = Math.sin(P.yaw), o = Math.cos(P.yaw); cm.position.set(P.pos.x - s * 5.5 - o * 1.6, P.pos.y + 1.15, P.pos.z - o * 5.5 + s * 1.6); cm.lookAt(P.pos.x + s * 30, P.pos.y + 7 + Math.min(h, 200) * .33, P.pos.z + o * 30); }
    else { const a = .6 + t * .035; if (h < 160) { cm.position.set(S.x + Math.sin(a) * 70, S.y + 7 + t * .6, S.z + Math.cos(a) * 70); cm.lookAt(S.x, S.y + 20 + h * .92, S.z); } else { cm.position.set(S.x + 34, S.y + h - 14 + Math.min(40, (h - 160) * .04), S.z + 60); cm.lookAt(S.x, S.y + h + 14, S.z); } }
    cm.position.x += rand(-sh, sh); cm.position.y += rand(-sh, sh); cm.fov = stay ? 62 : 55; cm.updateProjectionMatrix(); R.fade = sstep(17, 18.8, t); subs(dt);
  } else if (t < 100) { // 남겨진 별: 분화구
    if (!c.e) { c.e = 1; r.visible = false; $('sub').classList.remove('on'); subQ.length = 0; const a = .2, q = 25, x = CR.x + Math.sin(a) * q, z = CR.z + Math.cos(a) * q; P.pos.set(x, fY(x, z), z); P.yaw = a + Math.PI; World.tod = c.k === 'a' ? .535 : c.k === 'b' ? .16 : .06; World.update(P.pos, 0, true); World.mood(P.pos, 1); P.g.visible = G.rat.visible = c.k === 'c'; Rt.p.set(x + 1.7, P.pos.y + 2.4, z + .3); c.m = M('boss'); if (c.k === 'a') { ash(1); c.m.position.set(CR.x + 17, CR.f + 1.4, CR.z + 19); c.m.rotation.set(.5, .6, .4); } G.scene.add(c.m); cam.yaw = P.yaw; cm.position.set(x, P.pos.y + 8, z); if (c.k !== 'a') for (let i = 0; i < 60; i++) Fauna.update(1 / 20, P.pos); $('stT').textContent = E_.c[0]; $('story').classList.add('on', 'cap'); }
    const u = t - 19, a = .12 - (u - 7) * .02, q = 62 - u * .8; if (c.k !== 'a') { const m = c.m; m.position.set(CR.x, CR.f + 15 + Math.sin(u * .7) * 1, CR.z); m.rotation.y = .4 + Math.sin(u * .3) * .3; m.p.ring0.rotation.y += dt * .5; m.p.ring1.rotation.x += dt * .4; } if (c.k === 'c') { P.g.position.copy(P.pos); P.g.rotation.set(0, P.yaw, 0); posePlayer(dt, 'foot', 0); P.g.p.head.rotation.x = -.22; G.rat.position.copy(Rt.p).y += Math.sin(u * 2) * .12; G.rat.rotation.y = P.yaw + .5; }
    const x = CR.x + Math.sin(a) * q, z = CR.z + Math.cos(a) * q; cm.position.set(x, Math.max(gY(x, z) + 2.2, CR.f + 7), z); cm.lookAt(CR.x, CR.f + (c.k === 'a' ? 5 : 10), CR.z); cm.fov = 52; cm.updateProjectionMatrix(); Fauna.update(dt, P.pos); R.fade = Math.max(sstep(1.6, 0, u), sstep(14, 16, u)); if (u > 7.2 && !c.e2) { c.e2 = 1; $('story').classList.remove('on'); setTimeout(() => { if (G.cine === c && c.t < 100) { $('stT').textContent = E_.c[1]; $('story').classList.add('on'); } }, 500); } if (u > 16) c.t = 100;
  } else {
    $('story').classList.remove('on', 'cap'); if (c.m) G.scene.remove(c.m); R.fade = 1; G.state = 'end'; const m = G.time / 60 | 0, L = endsSeen(); if (!L.includes(c.k)) L.push(c.k); G.es = L; try { localStorage.setItem('mars01.ends', JSON.stringify(L)); } catch { } $('endH').textContent = E_.h; $('endP').textContent = E_.p + (c.k !== 'a' && G.eden > 0 ? ' 온실에서는 이든이 첫 토마토를 땄다.' : ''); $('endS').textContent = `${PN()} 대원 · 여정 ${m}분 · 처치 ${G.kills} · 편지 ${(G.ml || []).length}/5 · 통신탑 ${(G.tw || []).length}/9 · 기록 ${G.logs.length}/${LOGS.length} · 본 결말 ${L.length}/3`; $('bFree').hidden = c.k !== 'c'; $('end').className = 'scr on e' + c.k;
  }
}
// 결말 뒤: 화성에 남아 계속 돌아다니거나, 마지막 선택으로 돌아간다
function afterEnd(again) {
  G.cine = null; ash(0); R.fade = 0; $('end').classList.remove('on'); $('banner').classList.remove('on'); $('hud').classList.remove('hide'); P.g.visible = G.rat.visible = true; P.vel.set(0, 0, 0); G.state = 'play'; G.hush = 0; subQ.length = 0; subT = 0;
  if (again) { G.end = null; G.core = 1; G.rocket.visible = true; G.rocket.position.y = SITES[7].y + 1.2; const x = CR.x + 12, z = CR.z + 42; P.pos.set(x, fY(x, z), z); setStep(5); } else { G.rocket.visible = false; P.pos.copy(G.gate); P.pos.y = fY(P.pos.x, P.pos.z); setStep(7); } World.tod = .2; World.update(P.pos, 0, true); World.mood(P.pos, 1); cam.init = false; cam.yaw = P.yaw = again ? Math.atan2(CR.x - P.pos.x, CR.z - P.pos.z) : 0; relock();
}
