// side.js : 부가 활동 — 통신탑 복구와 빠른 이동, 야외 음성 기록, 호버 경주, 현상 수배, 둥지, 고철 투기장, 촬영 도감, 탈것 강화, 수첩
const _k0 = new V3(), _k1 = new V3(), _k2 = new V3();
const has = (a, i) => (a || []).includes(i), put_ = (k, i) => { (G[k] ||= []).includes(i) || G[k].push(i); };
const cellOf = (x, z) => clamp(Math.floor((x + HALF) / CELL), 0, 2) + clamp(Math.floor((z + HALF) / CELL), 0, 2) * 3;
const TCELL = {}; TOWERS.forEach((t, i) => TCELL[cellOf(t[0], t[1])] = i);
const TNAME = i => BIOMES[GRID[Math.floor(cellOf(TOWERS[i][0], TOWERS[i][1]) / 3)][cellOf(TOWERS[i][0], TOWERS[i][1]) % 3]].name;
// 모델 + 거리에 따른 가벼운 판
const S_ = (n, mat) => { const g = M(n, mat); g.nm = n; g.lo = 0; return g; };
const lookers = (g, d, far) => { g.visible = !IN && d < far; if (!g.visible || !g.nm) return; const lo = d > 52 ? 1 : 0; if (lo !== g.lo) { g.lo = lo; for (const k in g.p) { const q = GEO[g.nm + '.' + k + (lo ? '@1' : '')]; if (q) g.p[k].geometry = q; } } };
const faceXZ = (g, x, z) => { g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z); };
// 고철을 받는 곳은 모두 여기로: 얼마를 왜 받았는지 알려 준다
function reward(n, why) { G.scrap = (G.scrap || 0) + n; toast(`${why} · 고철 +${n}`, 3.4); save(); }

// ══ 통신탑: 탑 밑의 중계기를 살리면 그 지역 지도가 밝혀지고 빠른 이동이 열린다 ══
// k: 0 차단기 세 개를 시간 안에 올리기, 1 신호가 이어질 때까지 지키기, 2 주파수 맞추기
const RELAY = [
  { p: [-1023, 1585], k: 0, b: [[-1034, 1620], [-1012, 1636], [-986, 1601]] }, { p: [354, 986], k: 1 }, { p: [946, 302], k: 0, b: [[942, 352], [972, 356], [987, 320]] },
  { p: [-302, 330], k: 2 }, { p: [-986, -327], k: 1 }, { p: [458, -1017], k: 2 }, { p: [-996, -1573], k: 2 }, { p: [1075, -1579], k: 0, b: [[1092, -1606], [1047, -1639], [1033, -1592]] }, { p: [1637, 1021], k: 1 }];
const Relay = {
  on: null, init(sc) {
    // 탑의 버팀 다리에 가리지 않게 조금 더 바깥으로
    const out = (q, t, d) => { const a = Math.atan2(q[0] - t[0], q[1] - t[1]), h = H(q[0], q[1]); for (let k = d; k > 0; k--) { const x = q[0] + Math.sin(a) * k, z = q[1] + Math.cos(a) * k; if (Math.abs(H(x, z) - h) < k * .4 && H(x, z) > .5) return [x, z]; } return q; };
    RELAY.forEach((r, i) => {
      r.p = out(r.p, TOWERS[i], 9); if (r.b) r.b = r.b.map(q => out(q, TOWERS[i], 6)); const [x, z] = r.p, y = gY(x, z), g = r.g = S_('relay'), t = TOWERS[i]; g.position.set(x, y, z); g.rotation.y = Math.atan2(x - t[0], z - t[1]); sc.add(g); r.pos = new V3(x + Math.sin(g.rotation.y) * 1.5, y + 1.9, z + Math.cos(g.rotation.y) * 1.5); World.statics.push({ x, z, r: 1.7, y: y + 5 }); g.p.dish.rotation.x = .75;
      r.B = (r.b || []).map(([bx, bz]) => { const m = S_('breaker'), by = gY(bx, bz); m.position.set(bx, by, bz); faceXZ(m, bx * 2 - t[0], bz * 2 - t[1]); sc.add(m); World.statics.push({ x: bx, z: bz, r: .45, y: by + 2.4 }); return { g: m, p: new V3(bx, by + 1.8, bz), on: 0 }; });
    });
  },
  ring(t, p) { const r = $('ring'); r.classList.toggle('on', !!t); if (t) { r.querySelector('span').textContent = t; r.style.setProperty('--p', p); } else r.querySelector('span').textContent = '송출 중'; },
  start(i) {
    const r = RELAY[i]; this.on = { i, r, t: 0, k: r.k, up: 0, n: 0, w: 1.2, z: rand(.3, .7), wd: .13 }; Snd.lever(); if (r.k === 0) { r.B.forEach(b => b.on = 0); G.say('RATTY-11', '탑을 둘러싼 차단기 세 개를 올려야 해요. 전기가 새고 있으니 45초 안에요!'); } else if (r.k === 1) G.say('RATTY-11', '신호를 찾는 중이에요. 소리를 듣고 몰려올 거예요. 이어질 때까지 곁을 지켜요!'); else { $('tune').classList.add('on'); toast(I.touch ? '바늘이 밝은 칸에 올 때 글자를 누르세요' : '바늘이 밝은 칸에 올 때 F', 5); }
  },
  stop(t) { this.on = null; this.ring(); $('tune').classList.remove('on'); if (t) { toast(t, 3); Snd.alarm(); } },
  tap() { const o = this.on, v = .5 + .5 * Math.sin(o.t * (2.1 + o.n * .5)); if (Math.abs(v - o.z) < o.wd + .02) { o.n++; Snd.tone(520 + o.n * 160, .3, 'triangle', .14); FX.star(o.r.pos, 1.4, '#a8e6d4'); if (o.n >= 3) return this.done(o.i); o.z = rand(.15, .85); o.wd -= .025; } else { Snd.tone(160, .25, 'square', .1); o.n = Math.max(0, o.n - 1); toast('빗나갔습니다', 1); } },
  done(i) {
    const r = RELAY[i]; this.stop(); put_('tw', i); const n = G.tw.length; P.hp = 100; Snd.get(); [0, 4, 7, 12].forEach((q, j) => Snd.tone(330 * 2 ** (q / 12), 1.1, 'triangle', .1, Snd.c && Snd.c.currentTime + j * .13, 0, true)); FX.add('r', r.pos.x, r.pos.y + 3, r.pos.z, 0, 0, 0, 1, 1.4, '#a8e6d4', { grow: 45 }); banner('통신탑 복구', `${TNAME(i)} · ${n} / 9`); reward(n === 9 ? 60 : 10, '중계기 수리');
    if (n === 1) { G.say('RATTY-11', '탑이 살아났어요! 이 지역에 뭐가 있는지 지도에 전부 나와요.'); G.say('RATTY-11', '지도에서 살아난 탑을 누르면 그곳으로 바로 갈 수 있어요. 원리는…… 묻지 마세요.'); } else if (n === 9) G.say('RATTY-11', '아홉 개 전부 켜졌어요. 화성에서 화성으로 하는 통화라면 이제 어디서든 터져요. 받을 사람이…… 우리뿐이지만요.');
  },
  update(dt) {
    const p = P.pos, t = U.uTime.value, o = this.on; RELAY.forEach((r, i) => {
      const d = Math.hypot(r.p[0] - p.x, r.p[1] - p.z), g = r.g, ok = has(G.tw, i); r.d = d; lookers(g, d, 620); for (const b of r.B) { lookers(b.g, d, 240); b.g.p.lev.rotation.x = damp(b.g.p.lev.rotation.x, b.on || ok ? -1.1 : 1.4, 9, dt); } if (!g.visible) return; const q = g.p.dish; q.rotation.x = damp(q.rotation.x, ok ? 0 : .75, 1.2, dt); if (ok) q.rotation.y += dt * .3;
      if (ok && Math.random() < dt * 2.4) FX.add('r', r.p[0], g.position.y + 7.2, r.p[1], 0, 3.5, 0, .5, 1.5, '#a8e6d4', { grow: 5 }); else if (!ok && d < 90 && Math.random() < dt * 1.2) FX.spark(_k0.copy(r.pos).setY(r.pos.y + 1.6), 5, '#ffd592', 4);
      if (!ok && d < 85 && !this.hi && G.step > 1 && Story.quiet()) { this.hi = 1; G.say('RATTY-11', '저 탑 밑에 통신 중계기가 있어요. 고치면 이 지역 지도가 환해질 거예요.'); }
    });
    if (!o) return; o.t += dt; const r = o.r; if (P.dead) return this.stop(); if (o.k === 0) { const L = 1 - o.t / 45; this.ring(`차단기 ${r.B.filter(b => b.on).length} / 3`, L); if (L <= 0) return this.stop('전력이 끊겼습니다. 중계기에서 다시 시작하세요'); }
    if (o.k === 1) { if (r.d > 70) return this.stop('중계기에서 너무 멀어졌습니다'); if (r.d < 42) o.up += dt / 26; this.ring(r.d < 42 ? '신호 연결 중' : '중계기로 돌아가기', o.up); if ((o.w -= dt) < 0 && o.up < .85) { o.w = 7.5; const m = BIOMES[bioAt(...r.p)].mob.filter(k => k !== 'golem' && k !== 'worm' && k !== 'lurk'), k = pick(m), n = k === 'pip' ? 5 : k === 'shell' ? 1 : 2; let a = rand(TAU); for (let i = 0; i < n; i++) for (let q = 0; q < 8; q++, a += .8) { const x = r.p[0] + Math.sin(a) * 40, z = r.p[1] + Math.cos(a) * 40; if (H(x, z) > .3 || k === 'ray') { spawn(k, x, z, { aggro: 40 }); a += .5; break; } } } if (o.up >= 1) this.done(o.i); }
    if (o.k === 2) { if (r.d > 9) return this.stop('중계기에서 멀어졌습니다'); const e = $('tune'); e.style.setProperty('--v', .5 + .5 * Math.sin(o.t * (2.1 + o.n * .5))); e.style.setProperty('--z', o.z); e.style.setProperty('--w', o.wd); $('tuneT').textContent = `주파수 맞추기 ${o.n} / 3`; }
  },
  mark() { const o = this.on; if (!o) return null; if (o.k) return o.r.pos; let b = null, bd = 1e9; for (const q of o.r.B) if (!q.on) { const d = q.p.distanceTo(P.pos); if (d < bd) { bd = d; b = q.p; } } return b; },
  cand(near) {
    const o = this.on; if (o && o.k === 0) for (const b of o.r.B) if (!b.on && near(b.p, 3.4)) return [b.p, '차단기 올리기', () => { b.on = 1; Snd.lever(); FX.spark(b.p, 14, '#ffd592', 5); if (o.r.B.every(q => q.on)) this.done(o.i); }, null]; if (o) return o.k === 2 ? [o.r.pos, '맞추기', () => this.tap(), null] : null;
    for (let i = 0; i < 9; i++) if (!has(G.tw, i) && near(RELAY[i].pos, 4)) return [RELAY[i].pos, '중계기 고치기', () => G.fight > 0 && RELAY[i].k === 2 ? toast('먼저 주변의 몬스터를 처리하세요') : this.start(i), ['차단기 세 개 올리기', '신호가 이어질 때까지 지키기', '주파수 맞추기'][RELAY[i].k]]; return null;
  },
  // 빠른 이동
  no() { return IN ? '건물 안에서는 이동할 수 없습니다' : G.step < 1 ? '아직 이동할 수 없습니다' : Story.h ? '연료봉을 옮기는 중입니다' : Story.mule && Story.mule.go ? '수송차를 쫓는 중입니다' : G.boss || Side.busy() ? '지금 하는 일을 먼저 끝내세요' : G.fight > 0 ? '싸우는 중에는 이동할 수 없습니다' : P.dead || G.tr || G.drop ? '지금은 이동할 수 없습니다' : null; },
  go(i) {
    const w = this.no(); if (w) return toast(w, 3); const r = RELAY[i], v = P.v; Snd.jet(); G.tr = { t: 0, fn: () => { const a = r.g.rotation.y, x = r.p[0] + Math.sin(a) * 6.5, z = r.p[1] + Math.cos(a) * 6.5; if (P.v) dismount(true); P.pos.set(x, fY(x, z), z); P.vel.set(0, 0, 0); Colos.on = 0; Colos.dl = null; for (let j = E.length - 1; j >= 0; j--) if (!E[j].tag) killE(E[j], j); G.shots.length = 0; World.update(P.pos, 0, true); World.mood(P.pos, 1); World.collide(P.pos, .5); P.yaw = cam.yaw = a; cam.pitch = -.06; cam.init = false; Rt.p.copy(P.pos).y += 2; if (v) { v.pos.set(x, gY(x, z) + v.d.hover, z); v.vel.set(0, 0, 0); v.sp = 0; v.yaw = a; mount(v); } FX.add('r', x, P.pos.y + 1, z, 0, 0, 0, 1, .9, '#a8e6d4', { grow: 14 }); banner(TNAME(i), '통신탑'); } };
  }
};

// ══ 야외 음성 기록: 건물 밖에 남은 여섯 개 (안의 18개와 합쳐 24개) ══
LOGS.push(
  [-1, 146, 1758, 0, '기상관측원 하루', '사구 꼭대기에서 본 일몰은 파란색이다. 지구에 두고 온 색이 여기 다 있었다.', '내일 해가 어떻게 질지 아무도 묻지 않아서, 혼자 적어 둔다. 맑음.'],
  [-1, 1385, 484, 0, '도로공 파울', '다리 이름은 아내 이름으로 지었다. 무너지지 않게 짓겠다고 약속했다.', '폭발이 있던 밤, 다리는 마지막 차가 건넌 다음에야 무너졌다. 약속은 지킨 셈이다.'],
  [-1, 508, -106, 0, '지질학자 누르', '협곡 벽에 줄무늬가 하나 늘었다. 만 년에 한 줄 생기는 줄무늬가, 올해만 세 줄.', '별이 서두르고 있다. 누가 재촉하는지는 알 것 같다.'],
  [-1, 427, -1698, 0, '연구원 테오', '배가 고장 나서 섬에서 하룻밤을 잤다. 물속의 빛들이 밤새 나를 지켜봤다.', '해치려는 게 아니었다. 추울까 봐 가까이 온 거였다.'],
  [-1, -1238, -861, 0, '당직 이안', '정상에서 신호탄을 쏘았다. 아무도 대답하지 않았는데, 거인 하나가 손을 들었다.', '나도 손을 들었다. 보고서에는 쓰지 않았다.'],
  [-2, .12, .62, 0, '관측원 솔', '스트라이더 등에서 산 지 이백 일째. 땅이 걷는다고 하면 본부는 웃는다.', '코어가 멈추면 이 친구도 멈출 거라고 한다. 그래서 정지 투표에서 나는 반대했다.', '혼자였다. 하지만 이 친구의 한 표까지 세면 둘이다.']);
const Logs = {
  l: [], init(sc) { LOGS.forEach((l, n) => { if (l[0] > -1) return; const g = M('q_log'); g.scale.setScalar(1.5); sc.add(g); const o = { n, l, g, p: new V3(l[1], 0, l[2]) }; if (l[0] === -1) { o.p.y = gY(l[1], l[2]); g.position.copy(o.p); g.rotation.y = n; o.p.y += .8; } this.l.push(o); }); },
  hear(n) {
    const l = LOGS[n]; put_('logs', n); Snd.chirp(); for (const t of l.slice(5)) G.say(l[4], t); const c = G.logs.length; if (c === 8 || c === 16 || c === 24) { reward(c === 24 ? 80 : 25, `음성 기록 ${c} / 24`); G.say('RATTY-11', { 8: '목소리가 여덟 개 모였어요. 수첩에 적어 뒀으니 언제든 다시 들어요.', 16: '열여섯 명…… 아니, 열여섯 번의 하루네요. 다들 여기서 정말 살았었나 봐요.', 24: '스물네 개, 전부예요. 이제 이 별에서 아무도 잊히지 않았어요.' }[c]); if (c === 24) G.say(PN(), '이름을 전부 외웠어. 돌아가든 남든, 내가 기억할게.'); } else { toast(`음성 기록 ${c} / ${LOGS.length}`); save(); }
  },
  update(dt) { for (const o of this.l) { const h = has(G.logs, o.n); if (o.l[0] === -2) { Colos.wor(o.l[1], o.l[2], o.p); o.g.position.copy(o.p); o.p.y += .8; } o.d = Math.hypot(o.p.x - P.pos.x, o.p.z - P.pos.z); o.g.visible = !h && !IN && o.d < 160 && !G.hush; if (o.g.visible && Math.random() < dt * 5) FX.add('b', o.p.x + rand(-.3, .3), o.p.y + .3, o.p.z + rand(-.3, .3), 0, 1.6, 0, .07, 1.2, '#ffe2ae', { grow: .3 }); } },
  cand(near) { for (const o of this.l) if (!has(G.logs, o.n) && near(o.p, 3.6)) return [o.p, '음성 기록 듣기', () => { this.hear(o.n); }, o.l[4]]; return null; }
};

// ══ 호버 경주 6코스 ══
const RPATH = {"a":[-1346,1179,-1336,1159,-1320,1147,-1302,1137,-1284,1127,-1266,1116,-1248,1104,-1230,1090,-1212,1073,-1194,1056,-1177,1040,-1161,1029,-1143,1028,-1122,1031,-1098,1033,-1080,1035,-1062,1043,-1044,1054,-1026,1063,-1008,1067,-990,1068,-972,1068,-948,1067,-925,1069,-908,1082,-900,1104,-895,1122,-888,1140,-881,1158,-877,1176,-874,1194,-868,1212,-856,1228,-843,1242,-835,1258,-848,1279,-864,1296,-882,1314,-900,1332,-916,1350,-930,1368,-941,1386,-953,1402,-968,1413,-990,1413,-1008,1404,-1026,1390,-1044,1375,-1062,1361,-1080,1352,-1098,1345,-1116,1339,-1134,1334,-1152,1330,-1170,1324,-1188,1316,-1206,1308,-1222,1299,-1237,1287,-1250,1272,-1263,1254,-1276,1238,-1290,1225,-1308,1218,-1325,1208,-1340,1194],"b":[-316,1152,-309,1134,-294,1117,-276,1102,-259,1089,-243,1077,-230,1061,-217,1044,-207,1026,-205,1008,-210,990,-219,972,-231,956,-246,942,-264,930,-278,918,-281,899,-263,889,-246,884,-228,883,-210,869,-192,855,-174,845,-156,840,-138,837,-120,835,-102,832,-84,830,-66,829,-48,828,-30,828,-12,828,6,831,24,837,42,845,60,853,78,864,96,874,114,880,132,883,154,890,167,906,169,925,177,942,189,960,203,978,217,996,234,1014,251,1032,266,1050,279,1068,292,1086,305,1104,317,1122,325,1140,326,1158,322,1176,315,1194,309,1212,300,1230,288,1248,274,1266,263,1284,252,1302,239,1320,225,1338,215,1356,210,1374,214,1393,202,1403,180,1404,156,1403,138,1400,120,1395,102,1394,84,1400,66,1412,48,1423,30,1432,12,1439,-6,1449,-24,1461,-42,1471,-60,1474,-78,1471,-96,1465,-114,1460,-132,1455,-150,1451,-167,1444,-183,1433,-199,1420,-216,1411,-234,1406,-252,1404,-276,1403,-299,1399,-313,1384,-308,1362,-294,1344,-277,1326,-263,1308,-255,1290,-254,1272,-256,1254,-262,1236,-273,1219,-288,1203,-303,1187,-314,1170],"c":[1381,1293,1356,1240,1329,1187,1304,1134,1282,1079,1270,1022,1275,964,1292,908,1314,854,1339,801,1363,747,1382,691,1390,634,1382,576,1361,522,1335,469,1310,416,1293,360,1292,302,1309,246,1334,193,1359,140,1381,86,1390,28,1382,-30,1362,-85,1337,-138,1311,-190,1288,-244,1273,-301,1271,-359,1283,-416,1303,-471,1326,-525,1348,-580,1364,-636,1370,-694,1358,-751,1334,-804,1306,-856,1278,-907,1257,-962,1250,-1019,1263,-1076],"d":[-426,-48,-444,-47,-462,-43,-480,-33,-498,-19,-515,-3,-532,12,-548,26,-565,36,-582,44,-599,51,-613,63,-622,84,-625,108,-629,126,-637,144,-645,162,-648,180,-642,198,-632,216,-619,232,-605,244,-582,252,-562,258,-548,271,-535,289,-515,298,-492,296,-474,291,-456,291,-438,302,-420,318,-402,336,-384,353,-366,370,-348,386,-330,402,-312,417,-294,427,-276,431,-258,433,-240,436,-222,440,-204,445,-187,450,-165,455,-143,448,-126,439,-108,434,-90,433,-72,435,-55,443,-41,457,-29,474,-17,492,-5,510,7,528,20,546,35,564,48,582,58,598,73,608,89,593,109,586,132,588,150,594,168,602,186,613,204,626,221,640,237,651,257,649,272,630,275,612,274,590],"e":[251,-1271,261,-1286,271,-1308,284,-1326,300,-1344,318,-1362,335,-1380,351,-1398,364,-1416,376,-1434,389,-1452,401,-1470,413,-1488,419,-1506,423,-1524,425,-1544,412,-1559,396,-1569,378,-1584,360,-1600,342,-1612,324,-1618,306,-1621,288,-1625,270,-1635,252,-1649,234,-1665,217,-1680,201,-1696,185,-1708,168,-1718,150,-1728,132,-1736,114,-1741,96,-1746,78,-1752,60,-1756,42,-1758,24,-1758,6,-1758,-12,-1758,-30,-1758,-48,-1758,-66,-1758,-84,-1758,-102,-1758,-120,-1758,-138,-1758,-156,-1758,-174,-1758,-192,-1758,-210,-1758,-228,-1758,-246,-1758,-264,-1758,-282,-1758,-300,-1758,-318,-1758,-336,-1757,-354,-1753,-372,-1748,-389,-1742,-405,-1732,-421,-1719,-438,-1703,-456,-1686,-474,-1668,-491,-1650,-507,-1632,-517,-1614,-522,-1596,-525,-1578,-529,-1560,-533,-1542,-534,-1524,-534,-1506,-534,-1488,-534,-1470,-535,-1452,-537,-1434,-536,-1416,-532,-1398,-525,-1380,-519,-1362,-512,-1344,-504,-1326,-490,-1308,-474,-1290,-456,-1272,-438,-1254,-421,-1236,-406,-1218,-395,-1200,-386,-1182,-381,-1164,-376,-1141,-367,-1124,-347,-1122,-330,-1130,-312,-1141,-294,-1149,-276,-1151,-258,-1152,-240,-1154,-222,-1160,-204,-1171,-186,-1185,-168,-1198,-150,-1211,-132,-1221,-114,-1228,-96,-1230,-78,-1230,-60,-1230,-42,-1230,-24,-1230,-6,-1230,12,-1230,30,-1230,48,-1230,66,-1230,84,-1230,102,-1230,120,-1231,138,-1235,156,-1244,174,-1255,192,-1263,210,-1265,233,-1266],"f":[-1212,-954,-1210,-935,-1231,-931,-1254,-927,-1272,-919,-1290,-905,-1308,-889,-1326,-876,-1344,-871,-1368,-870,-1390,-871,-1409,-866,-1425,-850,-1440,-839,-1458,-832,-1476,-827,-1494,-824,-1512,-822,-1530,-823,-1548,-825,-1566,-831,-1583,-843,-1596,-859,-1604,-876,-1607,-894,-1610,-912,-1613,-930,-1616,-948,-1621,-966,-1631,-982,-1645,-993,-1662,-1000,-1680,-1005,-1698,-1013,-1716,-1027,-1732,-1044,-1744,-1062,-1750,-1080,-1753,-1098,-1756,-1116,-1759,-1134,-1762,-1152,-1765,-1170,-1769,-1188,-1775,-1206,-1782,-1224]};
const RACES = [
  { n: '아레스 출근길', p: 'a', loop: 1, v: 'board', d: '무너진 기지를 한 바퀴. 지각한 사람이 여기서 제일 빨랐다고 한다.', f: [.98, 1.05, 1.12] }, { n: '장밋빛 물결', p: 'b', loop: 1, v: 'bike', d: '사구 등줄기를 타고 넘는다. 물결의 꼭대기를 노릴 것.', f: [1.0, 1.08, 1.15] },
  { n: '마지막 고속도로', p: 'c', loop: 0, v: 'car', d: '끊긴 다리를 끼고 북쪽으로 곧장. 경적은 마음껏.', f: [.88, .94, 1.01] }, { n: '붉은 틈', p: 'd', loop: 0, v: 'kick', d: '돌산 사이의 좁은 틈. 어깨를 조심할 것.', f: [.97, 1.04, 1.11] },
  { n: '물 위의 길', p: 'e', loop: 1, v: null, d: '거울 호수를 한 바퀴. 뜨는 것이라면 무엇이든 참가할 수 있다.', f: [.96, 1.04, 1.12] }, { n: '사냥개 돌격', p: 'f', loop: 0, v: 'tank', d: '탱크 경주. 짧고, 무겁고, 시끄럽다.', f: [.95, 1.02, 1.09] }];
const RIVAL = [['깜빡이', '#5fa39a'], ['덜컹이', '#d9a24a'], ['번개 9호', '#c9563f']];
const Race = {
  on: null, init(sc) {
    this.gt = [0, 1, 2].map(() => { const g = S_('gate', cloneMat()); g.visible = false; sc.add(g); return g; }); this.rv = RIVAL.map(([n, c]) => { const m = cloneMat(), g = M('racer', m), h = hx(c); m.uniforms.uPaint.value.set(h[0], h[1], h[2], 1); g.visible = false; g.rotation.order = 'YXZ'; sc.add(g); return { n, g, s: 0, p: new V3(), yaw: 0 }; });
    RACES.forEach(r => {
      const a = RPATH[r.p], Q = []; for (let i = 0; i < a.length; i += 2) Q.push(new V3(a[i], 0, a[i + 1])); r.c = new THREE.CatmullRomCurve3(Q, !!r.loop); r.c.arcLengthDivisions = 900; r.L = r.c.getLength(); r.ng = Math.max(6, Math.round(r.L / 125)); r.G = []; for (let i = 1; i <= r.ng; i++) { const u = r.loop ? (i / r.ng) % 1 : Math.min(1, i / r.ng), q = r.c.getPointAt(u), t = r.c.getTangentAt(u); r.G.push({ x: q.x, z: q.z, y: gY(q.x, q.z), yaw: Math.atan2(t.x, t.z), s: i / r.ng * r.L }); }
      const q = r.c.getPointAt(0), t = r.c.getTangentAt(0), yw = r.yaw = Math.atan2(t.x, t.z); r.x = q.x; r.z = q.z; let b = null; for (const sd of [7, -7, 10, -10, 13, -13]) { const x = q.x + Math.cos(yw) * sd, z = q.z - Math.sin(yw) * sd; if (H(x, z) > .5 && (!b || Math.abs(H(x, z) - H(q.x, q.z)) < b[2] - 1)) b = [x, z, Math.abs(H(x, z) - H(q.x, q.z))]; } b ||= [q.x + Math.cos(yw) * 8, q.z - Math.sin(yw) * 8];
      const g = r.g = S_('starter'), y = gY(b[0], b[1]); g.position.set(b[0], y, b[1]); faceXZ(g, q.x - Math.sin(yw) * 8, q.z - Math.cos(yw) * 8); sc.add(g); r.pos = new V3(b[0] + Math.sin(g.rotation.y) * .6, y + 1.6, b[1] + Math.cos(g.rotation.y) * .6); World.statics.push({ x: b[0], z: b[1], r: 1.2, y: y + 4 });
    });
  },
  open(i) {
    const r = RACES[i], b = G.rc?.[i], vk = r.v || (P.v && P.v.d.hover ? P.v.k : G.lastV && Vs[G.lastV].d.hover ? G.lastV : VK.find(k => Vs[k].own && Vs[k].d.hover)), v = vk && Vs[vk], S_ = t => ['출발판', t]; if (!v || !v.own) return Talk.open([S_(`${r.n}. ${r.d}`), S_(r.v ? `참가하려면 ${VDEF[r.v].name} ${VDEF[r.v].kr}가 필요합니다. 지도의 물음표를 찾아보세요.` : '참가하려면 호버 탈것이 필요합니다.')], { at: r.pos });
    Talk.open([S_(`${r.n}. ${r.d}`)], { at: r.pos, keep: 1, esc: 1, opts: [[`${v.d.name}${v.k === 'tank' ? '으로' : '로'} 출발`, `${(r.L / 1000).toFixed(1)} km · 관문 ${r.ng}개 · ${b ? `최고 ${b[0]}위 ${tm(b[1])}` : '첫 1위 고철 30'}`, () => this.start(i, vk)], ['다음에', null, null]] });
  },
  start(i, k, net) {
    const w = !net && Relay.no(); if (w) return toast(w, 3); G.tr = { t: 0, fn: () => {
      const r = RACES[i], v = Vs[k], y0 = r.yaw, c = Math.cos(y0), s = Math.sin(y0); if (P.v && P.v !== v) dismount(true); for (const e of [...E]) if (!e.tag) killE(e, E.indexOf(e)); G.shots.length = 0; const gx = net ? Net.lane() : 0, x = r.x - s * 3 + c * gx, z = r.z - c * 3 - s * gx; P.pos.set(x, gY(x, z), z); World.update(P.pos, 0, true); if (P.v !== v) mount(v); v.pos.set(x, gY(x, z) + v.d.hover, z); v.vel.set(0, 0, 0); v.sp = 0; v.yaw = cam.yaw = y0; cam.pitch = -.12; cam.init = false; cam.idle = 9; Rt.p.copy(v.pos).y += 2; P.hp = 100; G.energy = 1; G.wp = null;
      this.on = { i, r, v, k, net, rv: net && net.who.length > 1 ? [] : this.rv, t: -3.6, n: 0, out: 0, cd: 4, sb: Math.min(v.d.sp0, 46) }; this.on.rv.forEach((q, j) => { q.s = [2, 5, 8][j]; q.ln = [3.6, -3.6, 0][j]; q.sp = 0; q.done = 0; q.g.visible = true; q.f = r.f[j]; q.y = null; q.w = rand(9); }); $('race').classList.add('on'); if (!net) G.say('RATTY-11', pick(['상대는 34년 동안 연습한 드론들이에요. 만만하게 보지 마요!', '가속은 직선에서, 기력은 아껴서요!', '저는 심판 안 봐요. 응원만 할 거예요.']));
    } };
  },
  end(t) { const o = this.on; if (!o) return; this.on = null; for (const g of this.gt) g.visible = false; for (const q of this.rv) q.g.visible = false; $('race').classList.remove('on'); if (o.net) Net.raceEnd(o); if (t) { toast(t, 3.5); Snd.alarm(); } },
  finish() {
    if (this.on.net) { this.on.fin = this.on.t; return this.end(); } const o = this.on, r = o.r, rank = 1 + this.rv.filter(q => q.done).length, b = G.rc?.[o.i], first = !b || b[0] > rank, best = !b || o.t < b[1]; (G.rc ||= {})[o.i] = [b ? Math.min(b[0], rank) : rank, b ? Math.min(b[1], o.t) : o.t]; const T = tm(o.t); this.end(); banner(rank === 1 ? '1위!' : `${rank}위`, `${r.n} · ${T}${best && b ? ' · 최고 기록' : ''}`); Snd.get(); FX.spark(_k0.copy(P.pos).setY(P.pos.y + 2), 40, '#ffe2ae', 12); const pay = first ? (rank === 1 ? 30 : rank === 2 ? 15 : rank === 3 ? 8 : 0) - (b ? { 2: 15, 3: 8 }[b[0]] || 0 : 0) : rank === 1 ? 5 : 0; if (pay > 0) reward(pay, `${rank}위 상금`); else save();
    const w = Object.values(G.rc).filter(q => q[0] === 1).length; if (rank === 1 && first) G.say(w === 6 ? 'RATTY-11' : '번개 9호', w === 6 ? '여섯 코스 전부 1위예요! 이제 화성에서 제일 빠른 사람이에요. 사람이 한 명뿐이긴 하지만요.' : pick(['인간에게 졌다. 34년 만에 심장이 뛴다. 심장은 없지만.', '다시 하자. 지금 말고, 충전하고 나서.', '축하한다. 다음에는 바람을 읽겠다.'])); else if (rank > 1) G.say('RATTY-11', pick(['아깝다! 출발판에서 다시 도전할 수 있어요.', '모루한테 가서 속도를 올려 달라고 해 볼까요?']));
  },
  update(dt) {
    for (const r of RACES) lookers(r.g, Math.hypot(r.g.position.x - P.pos.x, r.g.position.z - P.pos.z), 380); const o = this.on; if (!o || G.tr) return; const r = o.r, v = P.v, a = Math.ceil(-o.t); if (o.net) o.t = Net.since(); else o.t += dt; if (P.dead) return this.end('경주에서 탈락했습니다'); if (o.t < 0) { if (a !== o.a && a <= 3) { o.a = a; banner(String(a), r.n); Snd.tone(440, .22, 'square', .1); } } else if (o.a !== 0) { o.a = 0; banner('출발!', r.n); Snd.tone(880, .5, 'square', .12); }
    if (v !== o.v) { o.out += dt; if (o.out > 6) return this.end('탈것에서 내려 경주를 그만두었습니다'); if (!(toastT > 0)) toast(`${Math.ceil(6 - o.out)}초 안에 다시 타세요`, .9); } else o.out = 0;
    // 관문
    const q = r.G[o.n], dx = P.pos.x - q.x, dz = P.pos.z - q.z, D = Math.hypot(dx, dz), al = dx * Math.sin(q.yaw) + dz * Math.cos(q.yaw), sd = Math.abs(dx * Math.cos(q.yaw) - dz * Math.sin(q.yaw)); if (D > 420) return this.end('코스를 너무 벗어났습니다'); if (o.t > 0 && sd < 9 && Math.abs(al) < 9 && Math.abs(P.pos.y - q.y) < 16) { o.n++; Snd.tone(660 + (o.n % 5) * 70, .16, 'triangle', .12); FX.add('r', q.x, q.y + 4, q.z, 0, 0, 0, 2, .5, '#ffe2ae', { grow: 4 }); G.energy = Math.min(1, G.energy + .22); if (o.n >= r.ng) return this.finish(); }
    this.gt.forEach((g, j) => { const e = r.G[o.n + j]; g.visible = !!e; if (!e) return; g.position.set(e.x, e.y - .1, e.z); g.rotation.y = e.yaw; const c = g.p.body.material.uniforms.uPaint.value; j ? c.set(.62, .56, .55, 2) : c.set(0, 0, 0, 0); g.p.ring.visible = true; g.p.ring.scale.setScalar(j ? .96 : 1 + Math.sin(U.uTime.value * 6) * .02); });
    // 상대: 코스를 따라가며, 너무 앞서거나 처지면 조금씩 맞춘다
    const nx = r.G[o.n], me = o.s = Math.max(0, nx.s - Math.hypot(P.pos.x - nx.x, P.pos.z - nx.z)); let rk = 1; if (o.net) rk = Net.rank(me); o.rv.forEach((e, j) => {
      if (o.t > 0 && !e.done) { const gap = e.s - me, u0 = Math.min(1, e.s / r.L), u1 = Math.min(1, (e.s + 26) / r.L), t0 = r.c.getTangentAt(r.loop ? u0 % 1 : u0), t1 = r.c.getTangentAt(r.loop ? u1 % 1 : u1), bend = t0.angleTo(t1), want = o.sb * e.f * df('race') * (1 - clamp(bend * .42, 0, .42)) * (gap > 70 ? .86 : gap < -70 ? 1.12 : 1) * (1 + Math.sin(o.t * .5 + e.w) * .05); e.sp = damp(e.sp, want, 1.1, dt); e.s += e.sp * dt; if (e.s >= r.L) { e.s = r.L; e.done = 1; } } if (e.s > me) rk++;
      const u = Math.min(1, e.s / r.L), c = r.c.getPointAt(r.loop ? u % 1 : u), t = r.c.getTangentAt(r.loop ? u % 1 : u), yw = Math.atan2(t.x, t.z), x = c.x + Math.cos(yw) * e.ln * .7, z = c.z - Math.sin(yw) * e.ln * .7, gy = gY(x, z) + 1.1; e.y = e.y === null ? gy : Math.max(gy - .4, damp(e.y, gy, 6, dt)); const da = angDiff(yw, e.yaw); e.yaw += da * (1 - Math.exp(-6 * dt)); e.p.set(x, e.y, z); e.g.position.set(x, e.y - .4 + Math.sin(U.uTime.value * 3 + j) * .1, z); e.g.rotation.set(clamp(-(gY(x + t.x * 5, z + t.z * 5) - gY(x, z)) * .12, -.4, .4), e.yaw, clamp(-da * 2.4, -.6, .6)); e.g.visible = !e.done || o.t < 4;
      if (e.sp > 8 && Math.random() < dt * 34) for (const k of [1, -1]) FX.add('b', x - t.x * 2 + t.z * 1.5 * k, e.y + .3, z - t.z * 2 - t.x * 1.5 * k, -t.x * 6, 0, -t.z * 6, .2, .22, '#bfe5dc', { grow: .3 });
      if (v && Math.hypot(x - v.pos.x, z - v.pos.z) < 1.9 + v.d.r && Math.abs(e.y - v.pos.y) < 3) { const l = Math.hypot(x - v.pos.x, z - v.pos.z) || 1; v.vel.x -= (x - v.pos.x) / l * 26 * dt; v.vel.z -= (z - v.pos.z) / l * 26 * dt; }
    });
    o.rk = rk; $('raceR').textContent = rk; $('raceI').textContent = `관문 ${o.n} / ${r.ng}  ${tm(Math.max(0, o.t))}`;
  },
  mark() { const o = this.on; if (!o) return null; const q = o.r.G[o.n]; return q && _k1.set(q.x, q.y + 4, q.z); },
  cand(near) { if (this.on || P.v && P.v.sp > 6) return null; for (let i = 0; i < 6; i++) if (near(RACES[i].pos, 4.4)) return [RACES[i].pos, '경주 참가', () => this.open(i), RACES[i].n]; return null; }
};
const tm = t => `${t / 60 | 0}:${(t % 60).toFixed(1).padStart(4, '0')}`;

// ══ 현상 수배: 대형 몬스터 5마리 ══
const WANTED = [
  { k: 'crab', n: '집게 두목', x: 1183, z: 889, hp: 2900, sc: 3.1, dmg: 20, pay: 40, by: '고속도로 관리소', t: '다리 밑에서 통행료를 걷는다. 낼 돈이 없으면 차를 가져간다.', done: '통행료 상자에서 볼트가 삼백 개나 나왔어요. 다들 성실하게 냈네요.' },
  { k: 'worm', n: '사구의 왕', x: 28, z: 1584, hp: 1300, sc: 2.1, dmg: 28, pay: 45, by: '사구 관측소', t: '지진계가 매일 같은 시각에 흔들린다. 지진이 아니라 산책이었다.', done: '모래가 조용해졌어요. 지진계가 심심해하겠는데요.' },
  { k: 'stalker', n: '그믐', x: -866, z: -63, hp: 2500, sc: 2.3, dmg: 25, pay: 45, by: '숲 순찰대', t: '달이 없는 밤에만 울었다. 요즘은 낮에도 운다. 혼자 보지 말 것.', done: '숲이 한숨을 쉰 것 같아요. 바람 소리겠지만요.' },
  { k: 'ray', n: '거울 날개', x: 351, z: -1545, hp: 2300, sc: 3.4, dmg: 18, pay: 50, by: '호수 연구소', t: '날개에 호수가 비친다. 아름답다고 다가간 배가 세 척 돌아오지 않았다.', done: '물결이 잔잔해졌어요. 이제 진짜 하늘만 비치네요.' },
  { k: 'shell', n: '돌문', x: 304, z: -421, hp: 2100, sc: 2.2, dmg: 28, pay: 50, by: '협곡 굴착반', t: '굴착기로도 뚫지 못한 바위가 있었다. 다음 날 그 바위가 자리를 옮겼다.', done: '껍데기가 정말 단단했네요. 모루가 보면 울 거예요. 좋아서요.' }];
const Bounty = {
  e: null, init(sc) { WANTED.forEach((w, i) => { const [x, z, ry] = side(w.x, w.z, 8), y = gY(x, z), g = w.g = S_('wanted'); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(1.15); sc.add(g); w.p = new V3(x, y + 1.9, z); World.statics.push({ x, z, r: .4, y: y + 3 }); }); },
  read(i) { const w = WANTED[i], W = t => [w.by, t]; Talk.open(has(G.wb, i) ? [W(`${w.n}. 수배 해제. 도와준 분께 감사드립니다.`)] : [W(`현상 수배. 이름은 “${w.n}”.`), W(w.t)], has(G.wb, i) ? { at: w.p } : { at: w.p, keep: 1, esc: 1, opts: [['사냥하러 가기', `현상금 고철 ${w.pay} · 지도에 표시됨`, () => { put_('ws', i); G.wp = { x: w.x, z: w.z }; Snd.ui(); toast(`${w.n}의 영역이 표시되었습니다`, 3); save(); }], ['그만두기', null, null]] }); },
  gone() { const e = this.e; this.e = null; if (e && !e.dead) killE(e, E.indexOf(e)); },
  update(dt) {
    const p = P.pos; WANTED.forEach((w, i) => { lookers(w.g, Math.hypot(w.p.x - p.x, w.p.z - p.z), 260); }); let e = this.e; if (e && e.dead) e = this.e = null;
    if (!e) { if (!Net.on && G.step > 0 && !G.hush && !Race.on && !G.boss) for (let i = 0; i < 5; i++) { const w = WANTED[i]; if (has(G.wb, i) || Math.hypot(w.x - p.x, w.z - p.z) > 210) continue; e = this.e = this.make(i, 1); break; } return; }
    const w = WANTED[e.w], D = Math.hypot(e.pos.x - p.x, e.pos.z - p.z), H_ = Math.hypot(w.x - p.x, w.z - p.z); if (Race.on || G.boss || H_ > 330 && D > 200) return this.gone(); if (P.dead) { e.aggro = 0; return; }
    if (e.aggro > 0 && D < 75 && !e.met) { e.met = 1; put_('ws', e.w); banner(w.n, '현상 수배'); Snd.tone(70, 1.4, 'sawtooth', .13, 0, .5); G.shake = Math.max(G.shake, .4); } if (e.met && D > 170) { e.met = 0; e.hp = Math.min(e.max, e.hp + e.max * .25); }
    if (!e.met || !(e.aggro > 0) || G.talk) return; this.rage(e, D, dt);
  },
  make(i, m) { const w = WANTED[i]; return this.dress(spawn(w.k, w.x, w.z, { tag: 'big', sc: w.sc, hp: w.hp * m / EDEF[w.k].hp }), i); },
  dress(e, i) { const w = WANTED[i]; e.d = { ...e.d, name: w.n, dmg: w.dmg, h: e.d.h }; e.w = i; e.ab = 5; e.mat.uniforms.uPaint?.value.set(...[[.62, .3, .24], [.55, .36, .3], [.24, .22, .34], [.72, .78, .84], [.5, .42, .5]][i], 1); if (e.segs) { e.head.scale.multiplyScalar(w.sc); e.segs.forEach(m => m.scale.multiplyScalar(w.sc)); } return e; },
  rage(e, D, dt) {
    e.aggro = Math.max(e.aggro, 6); if (e.k === 'worm' && e.st === 'dig') e.cd = Math.min(e.cd, .8); // 큰 녀석만의 기술: 몸을 웅크렸다가 사방으로 터뜨린다
    if ((e.ab -= dt) < 0 && !e.wn && D < 60 && !(e.k === 'worm' && e.st === 'dig')) { e.wn = .85; Snd.tone(180, .8, 'sawtooth', .1, 0, 2.4); } if (e.wn) { e.wn -= dt; e.fl = Math.max(e.fl, .5 + .5 * Math.sin(U.uTime.value * 40)); if (e.wn <= 0) { e.wn = 0; const rage = e.hp < e.max * .5; e.ab = rage ? 4.6 : 6.8; this.burst(e, rage); } }
    if (e.hp < e.max * .5 && !e.half) { e.half = 1; const k = { crab: 'crab', worm: 'pip', stalker: 'stalker', ray: 'ray', shell: 'crab' }[e.k], n = k === 'pip' ? 5 : 2; for (let j = 0; j < n; j++) { const a = j / n * TAU + 1; spawn(k, e.pos.x + Math.sin(a) * 9, e.pos.z + Math.cos(a) * 9, { aggro: 40 }); } G.say('RATTY-11', '화가 났어요! 부하들을 불러요!'); }
  },
  burst(e, rage) {
    const y = P.pos.y + 1, c = _k0.copy(e.c).clone(); FX.add('r', c.x, e.pos.y + .6, c.z, 0, 0, 0, 3, .6, '#f0c08a', { grow: 11 }); G.shake = Math.max(G.shake, .35); Snd.shot('cannon');
    if (e.k === 'ray') for (let j = 0; j < (rage ? 5 : 3); j++) { const q = eshot(c, 16, e.d.dmg, '#cfe0ea', .5); q.v.x += rand(-10, 10); q.v.y += rand(2, 8); q.v.z += rand(-10, 10); q.home = 1.3; q.life = 5; }
    else if (e.k === 'crab') for (let j = -2; j <= 2; j++) { const q = eshot(c, 27, e.d.dmg * .8, '#e0705c', .36), a = j * (rage ? .16 : .24), s = Math.sin(a), o = Math.cos(a), x = q.v.x; q.v.x = x * o + q.v.z * s; q.v.z = q.v.z * o - x * s; }
    else { const n = rage ? 16 : 11; for (let j = 0; j < n; j++) { const b = j / n * TAU + e.t; G.shots.push(mkShot(new V3(c.x, Math.max(c.y, y), c.z), new V3(Math.sin(b) * 17, -3, Math.cos(b) * 17), { en: 1, dmg: e.d.dmg * .7, col: '#d9a45c', r: .38, life: 2.6, flat: y })); } }
  },
  kill(e) { const w = WANTED[e.w]; this.e = null; put_('wb', e.w); G.hs = .3; P.hp = 100; FX.boom(e.c, 5, true); Snd.boom(1.5); Snd.get(); banner('현상금 획득', w.n); reward(w.pay, `${w.n} 현상금`); G.say('RATTY-11', w.done); if (G.wb.length === 5) G.say('RATTY-11', '수배지가 전부 떼어졌어요. 이제 화성에서 제일 무서운 건…… 대원님이네요.'); if (G.wp && Math.hypot(G.wp.x - w.x, G.wp.z - w.z) < 40) G.wp = null; },
  get big() { const e = this.e; return e && e.met && !e.dead && e.aggro > 0 ? e : null; },
  cand(near) { if (P.v && P.v.sp > 6 || G.fight > 0) return null; for (let i = 0; i < 5; i++) if (near(WANTED[i].p, 3.6)) return [WANTED[i].p, '수배지 읽기', () => this.read(i), has(G.wb, i) ? '해결됨' : WANTED[i].n]; return null; }
};

// ══ 몬스터 둥지 6곳 ══
EDEF.nest = { name: '둥지', hp: 900, r: 2.9, h: 2, sp: 0, dmg: 0, sc: [1, 1] };
const NESTS = [[-986, 1203, 'blob'], [424, 1291, 'pip'], [1635, 415, 'crab'], [-489, -491, 'shell'], [-1250, -1199, 'stalker'], [881, 1508, 'blob']];
const Nest = {
  l: [], init(sc) { NESTS.forEach(([x, z, k], i) => { const m = cloneMat(), g = S_('nest', m); m.uniforms.uPaint.value.set(.5, .42, .42, 2); g.position.set(x, gY(x, z) - .3, z); g.scale.set(1, .34, 1); g.visible = false; sc.add(g); this.l.push({ i, x, z, k, y: gY(x, z), g, e: null, t: 0 }); }); },
  update(dt) {
    const p = P.pos; for (const n of this.l) {
      const d = Math.hypot(n.x - p.x, n.z - p.z), ok = has(G.ns, n.i); if (ok) lookers(n.g, d, 220); else n.g.visible = false; if (ok) continue; if (n.e && n.e.dead) n.e = null; if (!n.e) { if (d < 230 && G.step > 0 && !Race.on && !G.hush) { n.e = spawn('nest', n.x, n.z, { tag: 'nest' }); n.e.n = n.i; n.e.pos.y = n.y - .3; n.e.yaw = n.i * 1.3; } continue; } if (d > 330) { killE(n.e, E.indexOf(n.e)); n.e = null; continue; }
      const e = n.e; e.g.scale.set(1 + Math.sin(e.t * 2.6) * .025, 1 - Math.sin(e.t * 2.6) * .03, 1 + Math.sin(e.t * 2.6) * .025); Fauna.cols.push({ x: n.x, z: n.z, r: 3.1, y: n.y + 4 }); if (d < 90 && Math.random() < dt * 5) FX.add('b', n.x + rand(-1, 1), n.y + 4.2, n.z + rand(-1, 1), 0, rand(1, 2.4), 0, .1, 1.3, '#ffce7a', { grow: .3 }); if (d < 85 && !n.met && Story.quiet()) { n.met = 1; if (!this.hi) { this.hi = 1; G.say('RATTY-11', '몬스터 둥지예요! 저걸 부수지 않으면 끝없이 기어 나와요.'); } else toast('몬스터 둥지 발견'); }
      if (d < 62 && !P.dead && (n.t -= dt) < 0) { const live = E.filter(q => q.nb === n.i).length, mx = n.k === 'pip' ? 7 : n.k === 'shell' ? 1 : n.k === 'stalker' ? 2 : 3; n.t = live < mx ? n.k === 'pip' ? 1.6 : n.k === 'shell' ? 7 : 4 : 1; if (live < mx) { const a = Math.atan2(p.x - n.x, p.z - n.z) + rand(-1, 1), q = spawn(n.k, n.x + Math.sin(a) * 5.4, n.z + Math.cos(a) * 5.4, { aggro: 30 }); q.nb = n.i; FX.dust(q.pos.x, q.pos.y + .5, q.pos.z, '#d98a72', 8, 4, .5); Snd.noise(.3, 240, .2); } }
    }
  },
  kill(e) { const n = this.l[e.n]; n.e = null; put_('ns', e.n); for (const q of [...E]) if (q.nb === e.n && q.hp > 0) hurtE(q, 9999, q.c); FX.boom(e.c, 4, true); Snd.get(); const c = G.ns.length; banner('둥지 소탕', `${c} / 6`); reward(c === 6 ? 50 : 15, '둥지에서 찾은 물건'); if (c === 6) G.say('RATTY-11', '둥지가 전부 사라졌어요. 뜀쥐들이 좋아하겠어요.'); }
};

// ══ 고철 투기장: Genev-07 로 싸우는 세 등급 ══
const RANKS = [
  { n: '고철급', pay: 20, w: [[['pip', 6], ['blob', 2]], [['crab', 3]], [['blob', 3], ['stalker', 1]]] },
  { n: '강철급', pay: 35, w: [[['crab', 3], ['blob', 3]], [['shell', 2]], [['golem', 1, 1.25, 2.6, '녹슨 이빨']]] },
  { n: '우주급', pay: 60, w: [[['stalker', 3], ['pip', 5]], [['shell', 1], ['golem', 1, 1.1, 1.8, '쌍둥이 동생']], [['golem', 1, 1.5, 5, '무쇠 어금니'], ['crab', 1]]] }];
const Arena = {
  on: null, R: 23.5, F: [], init(sc) {
    const A = AREN, y = this.y = gY(A.x, A.z), rd = nearRoad(A.x, A.z), ga = this.ga = Math.atan2(rd.x - A.x, rd.z - A.z); const put = (n, a, r, s = 1) => { const x = A.x + Math.sin(a) * r, z = A.z + Math.cos(a) * r, g = S_(n); g.position.set(x, gY(x, z) - .1, z); g.rotation.y = a; g.scale.setScalar(s); sc.add(g); this.F.push(g); return g; };
    this.g = put('agate', ga, 25); const st = TAU / 17; for (let i = 1; i < 17; i++) { if (i === 1 || i === 16) continue; const a = ga + i * st; put('fence', a, 25); for (const k of [-3.6, -1.8, 0, 1.8, 3.6]) World.statics.push({ x: A.x + Math.sin(a) * 25 + Math.cos(a) * k, z: A.z + Math.cos(a) * 25 - Math.sin(a) * k, r: 1, y: y + 4.4 }); }
    for (const s of [1, -1]) World.statics.push({ x: A.x + Math.sin(ga) * 25 + Math.cos(ga) * 5.6 * s, z: A.z + Math.cos(ga) * 25 - Math.sin(ga) * 5.6 * s, r: 1.2, y: y + 9 });
    this.cr = [1.3, 2.1, 2.9, 3.6, 4.4, 5.1].map((o, i) => { const g = put(i % 2 ? 'sweeper' : 'sentry', ga + o, 29.5, 1.35); g.rotation.y = ga + o + Math.PI; return { g, y: g.position.y, i }; }); const x = A.x + Math.sin(ga + .3) * 29, z = A.z + Math.cos(ga + .3) * 29, b = this.b = S_('breaker'); b.position.set(x, gY(x, z), z); b.rotation.y = ga; b.scale.setScalar(1.3); sc.add(b); this.F.push(b); this.p = new V3(x, gY(x, z) + 2.2, z); World.statics.push({ x, z, r: .6, y: y + 3 });
  },
  open() {
    const W = t => ['투기장 확성기', t], n = G.ar || 0; if (!myBot().own) return Talk.open([W('고철 투기장에 오신 것을 환영합니다! 출전하려면 두 다리로 걷는 중장비가 필요합니다.'), ['RATTY-11', '두 다리로 걷는 로봇 말이에요. 이 근처에 한 대 있었다고 들었는데요.']], { at: this.p });
    Talk.open([W(n > 2 ? '챔피언 입장! 관중이 회로를 흔들며 열광합니다!' : pick(['철컹, 철컹! 고철 투기장입니다! 오늘의 도전자는 누구십니까!', '관중 여섯 대가 기다리고 있습니다. 어느 등급에 나가시겠습니까?']))], { at: this.p, keep: 1, esc: 1, opts: [...RANKS.map((r, i) => [r.n, i > n ? '앞 등급에서 이기면 열림' : i < n ? '다시 이기면 고철 6' : `3라운드 · 상금 고철 ${r.pay}`, () => this.start(i), i > n]), ['구경만 할게', null, null]] });
  },
  start(i) { const w = Relay.no(); if (w) return toast(w, 3); G.tr = { t: 0, fn: () => { const v = myBot(), A = AREN, a = this.ga; if (P.v && P.v !== v) dismount(true); for (const e of [...E]) if (!e.tag) killE(e, E.indexOf(e)); G.shots.length = 0; const x = A.x + Math.sin(a) * 15, z = A.z + Math.cos(a) * 15; P.pos.set(x, gY(x, z), z); if (P.v !== v) mount(v); v.pos.set(x, gY(x, z), z); v.vel.set(0, 0, 0); v.sp = 0; v.yaw = cam.yaw = a + Math.PI; cam.pitch = -.12; cam.init = false; Rt.p.copy(P.pos).y += 3; P.hp = 100; G.energy = 1; this.on = { i, w: -1, t: 1.6 }; objText(); G.say('투기장 확성기', `${RANKS[i].n} 경기를 시작합니다! 도전자, ${v.d.name}과 ${PN()}!`); } }; },
  wave() { const o = this.on, r = RANKS[o.i], L = r.w[++o.w]; banner(`${o.w + 1}라운드`, r.n); Snd.alarm(); let n = 0, N = L.reduce((s, q) => s + q[1], 0); for (const [k, c, sc, hp, nm] of L) for (let j = 0; j < c; j++) { const a = this.ga + Math.PI + (n++ - (N - 1) / 2) * .32, x = AREN.x + Math.sin(a) * 16, z = AREN.z + Math.cos(a) * 16, e = spawn(k, x, z, { tag: 'arena', aggro: 99, ...(sc ? { sc, hp } : {}) }); if (nm) { e.d = { ...e.d, name: nm }; o.ch = e; G.bn = null; } FX.dust(x, e.pos.y + 1, z, '#d9c9b8', 10, 5, .6); } },
  end(win) {
    const o = this.on; this.on = null; for (const e of [...E]) if (e.tag === 'arena') killE(e, E.indexOf(e)); G.shots.length = 0; objText(); if (!win) return; const r = RANKS[o.i], first = (G.ar || 0) <= o.i; if (first) G.ar = o.i + 1; P.hp = 100; Snd.get(); banner('승리!', r.n); for (let i = 0; i < 5; i++) FX.spark(_k0.set(AREN.x + rand(-14, 14), this.y + rand(5, 9), AREN.z + rand(-14, 14)), 26, pick(['#ffe2ae', '#a8e6d4', '#f0a765']), 11);
    reward(first ? r.pay : 6, '투기장 상금'); G.say('투기장 확성기', [`승자, ${myBot().d.name}! 고철값은 하는 로봇이군요!`, '강철 같은 승리입니다! 관중석에서 나사가 날아옵니다!', '새로운 챔피언입니다! 화성에서, 아니 태양계에서 가장 센 고철입니다!'][o.i]);
  },
  update(dt) {
    const A = AREN, p = P.pos, d = Math.hypot(A.x - p.x, A.z - p.z), t = U.uTime.value; for (const g of this.F) lookers(g, Math.hypot(g.position.x - p.x, g.position.z - p.z), 420); for (const c of this.cr) if (c.g.visible) c.g.position.y = c.y + (c.i % 2 ? 0 : 1.2) + Math.abs(Math.sin(t * (this.on ? 6 : 1.4) + c.i)) * (this.on ? .8 : .12); this.b.p.lev.rotation.x = Math.sin(t * 1.5) * .3 + .5; const o = this.on; if (!o || G.tr) return; if (P.dead) return this.end();
    if (!(P.v && P.v.d.bot)) { o.off = (o.off || 0) + dt; if (o.off > 8) { this.end(); return toast('로봇에서 내려 기권했습니다', 3); } } else o.off = 0; const lim = (q, r) => { const x = q.x - A.x, z = q.z - A.z, l = Math.hypot(x, z); if (l > r) { q.x = A.x + x / l * r; q.z = A.z + z / l * r; return 1; } }; if (lim(P.v ? P.v.pos : p, this.R - 1.4) && P.v) P.pos.copy(P.v.pos); let n = 0; for (const e of E) if (e.tag === 'arena' && e.hp > 0) { n++; e.aggro = 99; lim(e.pos, this.R - 1); }
    if (!n && (o.t -= dt) < 0) { o.t = 2.2; o.ch = null; if (o.w >= 2) return this.end(1); if (o.w >= 0) P.hp = Math.min(100, P.hp + 45); this.wave(); }
  },
  get big() { const c = this.on && this.on.ch; return c && !c.dead ? c : null; },
  cand(near) { return !this.on && !(P.v && P.v.sp > 6) && near(this.p, 4) ? [this.p, '투기장 출전', () => this.open(), G.ar > 2 ? '챔피언' : '고철 투기장'] : null; }
};

// ══ 촬영 도감 ══
const DEX = [
  ['strider', '스트라이더', '동물', '긴 다리로 천천히 걷는 초식 동물. 물을 마실 때는 무릎을 꿇는다.'], ['hopper', '뜀쥐', '동물', '두 발로 서서 망을 본다. 겁이 많지만 궁금한 건 못 참는다.'], ['fish', '거울 물고기', '동물', '등지느러미만 내놓고 헤엄치다 가끔 하늘을 확인하러 뛰어오른다.'], ['bird', '붉은 새', '동물', '한 마리가 날면 모두 난다. 누가 먼저 놀랐는지는 아무도 모른다.'], ['ray', '스카이레이', '동물', '구름 사이를 헤엄친다. 화가 나면 낮게 내려온다.'], ['seed', '떠다니는 씨앗', '식물', '바람을 타고 천 킬로미터를 간다. 내리고 싶은 곳에서만 내린다.'], ['colos', '거대 스트라이더', '동물', '등에 숲을 지고 걷는다. 나이는 테라포밍보다 많을지도 모른다.'],
  ['pip', '꼬물이', '몬스터', '혼자서는 약하다. 그래서 혼자 다니지 않는다.'], ['blob', '젤로', '몬스터', '말랑한 몸으로 튀어 다닌다. 속에 든 것이 무엇인지는 묻지 말 것.'], ['crab', '크래블', '몬스터', '정비 드론과 게를 섞은 듯한 녀석. 거리를 두고 쏜다.'], ['stalker', '스토커', '몬스터', '빙빙 돌다가 덮친다. 등을 보이지 말 것.'], ['worm', '사구벌레', '몬스터', '모래 밑에서 발소리를 듣는다. 뛰어오를 때가 촬영할 때다.'], ['shell', '방패등', '몬스터', '앞은 단단하고 뒤는 무르다. 본인도 그 사실을 안다.'], ['lurk', '매복꾼', '몬스터', '바위인 척한다. 눈이 마주치면 이미 늦었다.'], ['golem', '서리 거인', '몬스터', '서리 평원에서 천천히 걷는다. 얼음 속에 오래된 기계가 보인다.'],
  ['sentry', '순찰기', '기계', '돌아갈 기지가 없어도 순찰을 돈다.'], ['hauler', '짐꾼', '기계', '무엇을 나르는지 잊었지만 아직 나르고 있다.'], ['sweeper', '청소기', '기계', '화성의 모래를 전부 쓸 생각이다. 삼십사 년째.']];
const Photo = {
  sub: null, toggle(on = !G.pic) {
    if (on === !!G.pic) return; if (on && (IN || P.dead || G.tr || G.cine || G.talk || Race.on || Fight.a || G.step < 1)) return toast(IN ? '건물 안에서는 도감을 채울 수 없습니다' : '지금은 사진을 찍을 수 없습니다'); G.pic = on ? { fov: 38, cd: .3 } : null; document.body.classList.toggle('pic', on); cam.init = false; I.fire = I.alt = false; Snd.ui(); if (!on) { P.g.visible = true; if (P.v) P.v.g.visible = true; cam.fov = 62; }
    else if (!G.ph?.length && !this.hi) { this.hi = 1; toast(I.touch ? '이름이 나타나면 찍기를 누르세요' : '이름이 나타나면 클릭해서 찍으세요', 4); }
  },
  // 화면 안에 충분히 크게 들어온 대상 가운데 가운데에 가장 가까운 것
  find() {
    const o = R.cam.position; R.cam.getWorldDirection(_k1); const hf = R.cam.fov * Math.PI / 360; let b = null, bs = 1; const t = (k, x, y, z, r, id) => { const dx = x - o.x, dy = y - o.y, dz = z - o.z, l = Math.hypot(dx, dy, dz); if (l > 420 || l < .5) return; const a = Math.acos(clamp((dx * _k1.x + dy * _k1.y + dz * _k1.z) / l, -1, 1)), big = r / l / hf; if (big < .055 || a > Math.max(hf * .8 + Math.min(.3, r / l * .5), r / l * .7)) return; const s = a / hf - Math.min(1.2, big * .5); if (s < bs) { for (let i = 1; i < 9; i++) { const q = i / 9; if (l > r * 2 && o.y + dy * q < gY(o.x + dx * q, o.z + dz * q) - .4) return; } bs = s; b = k; } };
    for (const h of Fauna.herds) if (!h.off) for (const m of h.a) t(h.k, m.x, m.y + (h.k === 'strider' ? 6 * m.s : .5) + (m.j > 0 && h.k === 'hopper' ? m.j : 0), m.z, h.k === 'strider' ? 5 * m.s : .8); for (const f of Fauna.flocks) for (let i = 0; i < f.n; i++) { const q = f.b[i]; t('bird', q.x, q.y, q.z, 1); } for (const r of Fauna.rays) t('ray', r.x, r.y, r.z, 3.5 * r.s); for (const s of Fauna.seeds) t('seed', s.x, s.y, s.z, .6 * s.s); t('colos', Colos.x, Colos.g.position.y + 26, Colos.z, 30);
    for (const e of E) if (e.hp > 0 && e.c.y > gY(e.c.x, e.c.z) - .3) t(e.k, e.c.x, e.c.y, e.c.z, e.d.r * e.s * 1.2); for (const m of Mach.l) if (m.g.visible) t(m.k, m.x, m.g.position.y + (m.k === 'hauler' ? 1.6 : .6), m.z, m.k === 'hauler' ? 2 : 1.1); return DEX.findIndex(d => d[0] === b);
  },
  pre(dt) { const o = G.pic; if (!o) return; if (IN || P.dead || G.cine || G.talk || G.tr || Race.on) return this.toggle(false); o.cd -= dt; if (I.fire || o.want) { I.fire = false; o.want = 0; if (o.cd < 0) { o.cd = .7; o.shot = 1; } } },
  tick() {
    const o = G.pic; if (!o) return; const i = this.find(), d = DEX[i]; if (i !== o.i) { o.i = i; $('picN').textContent = d ? d[1] : ''; $('picS').textContent = d ? has(G.ph, i) ? '도감에 있음' : '새로운 기록' : ''; } if (!o.shot) return; o.shot = 0; Snd.noise(.06, 3200, .3); Snd.noise(.09, 1400, .25, Snd.c && Snd.c.currentTime + .07); const e = $('flash'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); this.cap = i; if (i < 0) return; if (has(G.ph, i)) return; put_('ph', i); const c = G.ph.length; Snd.get(); if (c === DEX.length) { reward(60, '도감 완성'); G.say('RATTY-11', '도감이 다 찼어요! 지구 사람들은 이걸 실패라고 불렀죠. 한 장씩 보여 주고 싶네요.'); } else reward(4, `${d[1]} · 도감 ${c} / ${DEX.length}`); if (c === 1) G.say('RATTY-11', `잘 나왔어요! 수첩에 붙여 둘게요.${I.touch ? ' 메뉴에서' : ' J 키로'} 볼 수 있어요.`);
  },
  // 렌더 직후에 화면을 작게 떠서 수첩에 붙인다
  grab() { const i = this.cap; this.cap = undefined; if (!(i >= 0)) return; try { const c = document.createElement('canvas'), w = cv.width, h = cv.height, s = Math.min(w / 4, h / 3) * .92; c.width = 200; c.height = 150; c.getContext('2d').drawImage(cv, w / 2 - s * 2, h / 2 - s * 1.5, s * 4, s * 3, 0, 0, 200, 150); this.pics[i] = c.toDataURL('image/jpeg', .7); localStorage.setItem('mars01.pics', JSON.stringify(this.pics)); } catch { } },
  pics: (() => { try { return JSON.parse(localStorage.getItem('mars01.pics')) || {}; } catch { return {}; } })()
};

// ══ 탈것 강화 ══
const UPS = [['s', '속도', '더 빠르게'], ['a', '장갑', '덜 아프게'], ['w', '무기', '더 세게']], UCOST = [8, 18, 32];
function applyUp() { for (const k of VK) { const b = VDEF[k], u = G.up?.[k] || {}, s = u.s || 0; Vs[k].d = { ...b, sp0: b.speed, speed: b.speed * (1 + s * .08), acc: b.acc * (1 + s * .06), armor: b.armor * (1 - (u.a || 0) * .14), dmg: b.dmg * (1 + (u.w || 0) * .18), up: u.w || 0 }; } }
const Up = {
  v(at) { const O = VK.filter(k => Vs[k].own); if (!O.length) return Npc.moru('고칠 탈것이 없잖아. 하나 찾아서 다시 와.'); Talk.open([], { at, esc: 1, ask: `어느 탈것을 고칠까? 고철 ${G.scrap || 0}`, opts: [...O.map(k => [`${Vs[k].d.name} ${Vs[k].d.kr}`, UPS.map(([q, n]) => `${n} ${G.up?.[k]?.[q] || 0}`).join('  '), () => this.k(k, at)]), ['그만두기', null, null]] }); },
  k(k, at) { const n = G.scrap || 0; Talk.open([], { at, esc: 1, ask: `${Vs[k].d.name} · 고철 ${n}`, opts: [...UPS.map(([q, t, d]) => { const l = G.up?.[k]?.[q] || 0, c = UCOST[l]; return [`${t} ${l} / 3`, l > 2 ? '더 올릴 수 없음' : `${d} · 고철 ${c}`, () => this.buy(k, q, c, at), l > 2 || n < c]; }), ['다른 탈것', null, () => this.v(at)], ['그만두기', null, null]] }); },
  buy(k, q, c, at) { if ((G.scrap || 0) < c) return; G.scrap -= c; const u = (G.up ||= {})[k] ||= {}; u[q] = (u[q] || 0) + 1; applyUp(); Snd.lever(); Snd.get(); FX.spark(_k0.copy(at).setY(at.y - 1), 24, '#ffd592', 7); if (!G.ub) { G.ub = 1; G.say('모루', '잘 붙었군! 덜컹거리는 소리가 나면…… 음, 원래 그런 거야.'); } save(); this.k(k, at); }
};

// ══ 수첩: 지금까지 모은 것 ══
const Note = {
  tab: 0, toggle(on = G.state !== 'note') { if (on && G.state !== 'play') return; if (on && (G.talk || G.cine || G.pic)) return; G.state = on ? 'note' : 'play'; $('note').classList.toggle('on', on); if (on) { document.exitPointerLock?.(); this.draw(); } else relock(); Snd.ui(); },
  draw() {
    const T = ['한눈에', '음성 기록', '도감', '경주', '수배'], el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }; $('noteT').replaceChildren(...T.map((t, i) => { const b = el('button', i === this.tab ? 'p' : '', t); b.onclick = () => { this.tab = i; Snd.ui(); this.draw(); }; return b; })); const B = $('noteB'); B.scrollTop = 0; B.className = 'n' + this.tab;
    if (this.tab === 0) { const w = Object.values(G.rc || {}).filter(r => r[0] === 1).length, L = [['통신탑 복구', G.tw?.length, 9, '탑 밑의 중계기를 고치면 지역이 밝혀지고 빠른 이동이 열린다'], ['음성 기록', G.logs.length, LOGS.length, '건물 안과 전망 좋은 곳에 남아 있다'], ['경주 1위', w, 6, '출발판을 찾아 참가한다'], ['현상 수배', G.wb?.length, 5, '길가의 수배지를 읽는다'], ['둥지 소탕', G.ns?.length, 6, '몬스터가 끝없이 나오는 언덕을 부순다'], ['촬영 도감', G.ph?.length, DEX.length, I.touch ? '사진 버튼으로 찍는다' : 'T 키로 사진기를 든다'], ['투기장 등급', G.ar, 3, '탑승 로봇으로 출전한다'], ['편지 배달', G.ml?.length, 5, '우체부 7호가 부탁한다']]; B.replaceChildren(el('p', 'sc', `가진 고철 ${G.scrap || 0}`), ...L.map(([n, a = 0, b, d]) => { const r = el('div', 'rw' + (a >= b ? ' ok' : '')); r.append(el('b', '', n), el('span', '', `${a} / ${b}`), el('small', '', d)); const i = el('i'); i.style.setProperty('--p', a / b); r.append(i); return r; })); }
    if (this.tab === 1) B.replaceChildren(...LOGS.map((l, n) => [l, n]).sort((a, b) => has(G.logs, b[1]) - has(G.logs, a[1])).map(([l, n]) => { const h = has(G.logs, n), r = el('div', 'lg' + (h ? '' : ' no')); r.append(el('b', '', h ? l[4] : '아직 못 들음'), el('small', '', l[0] >= 0 ? FACS[l[0]].name : l[0] === -2 ? '걸어 다니는 산' : BIOMES[bioAt(l[1], l[2])].name)); if (h) for (const t of l.slice(5)) r.append(el('p', '', t)); return r; }));
    if (this.tab === 2) B.replaceChildren(...DEX.map(([k, n, c, t], i) => { const h = has(G.ph, i), r = el('div', 'dx' + (h ? '' : ' no')); const f = el('div', 'ph'); if (h && Photo.pics[i]) { const m = el('img'); m.src = Photo.pics[i]; m.alt = n; f.append(m); } else f.textContent = h ? n : '?'; r.append(f, el('b', '', h ? n : c), el('small', '', h ? t : '아직 찍지 못함')); return r; }));
    if (this.tab === 3) B.replaceChildren(...RACES.map((r, i) => { const b = G.rc?.[i], d = el('div', 'rw' + (b?.[0] === 1 ? ' ok' : '')); d.append(el('b', '', r.n), el('span', '', b ? `${b[0]}위  ${tm(b[1])}` : '기록 없음'), el('small', '', `${BIOMES[bioAt(r.x, r.z)].name} · ${r.v ? VDEF[r.v].name : '호버 탈것 아무거나'} · ${(r.L / 1000).toFixed(1)} km`)); return d; }));
    if (this.tab === 4) B.replaceChildren(...WANTED.map((w, i) => { const h = has(G.wb, i), s = h || has(G.ws, i), d = el('div', 'rw' + (h ? ' ok' : '')); d.append(el('b', '', s ? w.n : '이름 모를 녀석'), el('span', '', h ? '해결' : `고철 ${w.pay}`), el('small', '', s ? w.t : `${BIOMES[bioAt(w.x, w.z)].name} 어딘가의 수배지에 적혀 있다`)); return d; }));
  }
};

// ══ 모두 묶기 ══
const Side = {
  sel: -1, KEYS: ['tw', 'rc', 'wb', 'ws', 'ns', 'ar', 'ph', 'up', 'ub'],
  init(sc) { Relay.init(sc); Logs.init(sc); Race.init(sc); Bounty.init(sc); Nest.init(sc); Arena.init(sc); applyUp(); },
  busy: () => !!(Relay.on || Race.on || Arena.on), quiet: () => !!(Race.on || Arena.on || Relay.on),
  update(dt) {
    if (IN || G.hush) { if (this.busy() || G.pic) this.reset(); if (IN) { for (const l of [RACES.map(r => r.g), WANTED.map(w => w.g), Arena.F, Logs.l.map(o => o.g), Nest.l.map(n => n.g), ...RELAY.map(r => [r.g, ...r.B.map(b => b.g)])]) for (const g of l) g.visible = false; return; } }
    const b = this.busy(); Relay.update(dt); Logs.update(dt); Race.update(dt); Bounty.update(dt); Nest.update(dt); Arena.update(dt); if (b !== this.pb) { this.pb = b; objText(); }
  },
  reset() { if (Relay.on) Relay.stop(); if (Race.on) Race.end(); if (Arena.on) Arena.end(); if (G.pic) Photo.toggle(false); },
  obj() { if (Net.on) return Net.obj(); const o = Relay.on; return o ? ['탑 둘레의 차단기 세 개 올리기', '중계기 곁을 지키기', '주파수 맞추기'][o.k] : Race.on ? ' ' : Arena.on ? `고철 투기장 · ${RANKS[Arena.on.i].n}` : null; },
  mark() { return Relay.mark() || Race.mark(); },
  get big() { return Net.on ? Net.big() : Bounty.big || Arena.big; },
  kill(e) { if (e.tag === 'big') { Bounty.kill(e); return 1; } if (e.k === 'nest') { Nest.kill(e); return 1; } return e.tag === 'arena'; },
  cand() { if (Net.on) return Net.cand(); if (IN || G.hush || G.pic) return null; const p = P.pos, v = P.v ? P.v.d.r : 0, near = (q, r) => Math.hypot(q.x - p.x, q.z - p.z) < r + v && Math.abs(q.y - p.y) < 6; return Relay.cand(near) || (this.busy() ? null : Logs.cand(near) || (Story.h ? null : Race.cand(near) || Bounty.cand(near) || Arena.cand(near))); },
  save: () => Object.fromEntries(Side.KEYS.map(k => [k, G[k]])), load(d) { for (const k of Side.KEYS) G[k] = d[k] ? JSON.parse(JSON.stringify(d[k])) : undefined; applyUp(); },
  // ── 지도 ──
  shown: (x, z) => has(G.tw, TCELL[cellOf(x, z)]),
  // 아직 탑을 고치지 않은 지역은 먼지 낀 듯 흐리게
  fog(x, at, k) { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { if (has(G.tw, TCELL[i + j * 3])) continue; const [X, Y] = at(-HALF + i * CELL, -HALF + j * CELL), s = CELL * k; x.save(); x.beginPath(); x.rect(X, Y, s, s); x.clip(); x.fillStyle = 'rgba(92,66,74,.46)'; x.fillRect(X, Y, s, s); x.strokeStyle = 'rgba(43,32,40,.2)'; x.lineWidth = 1.2; x.beginPath(); for (let q = -s; q < s; q += 9) { x.moveTo(X + q, Y); x.lineTo(X + q + s, Y + s); } x.stroke(); x.restore(); } },
  icons() { // [자리, 색, 글자, 이름, 끝남]
    const L = [], S = this.shown; RACES.forEach((r, i) => S(r.x, r.z) && L.push([r.pos, '#c08a3a', '경', r.n, G.rc?.[i]?.[0] === 1])); WANTED.forEach((w, i) => { if (S(w.p.x, w.p.z) && !has(G.wb, i) && !has(G.ws, i)) L.push([w.p, '#8a4a5a', '수', '수배지']); if (!has(G.wb, i) && has(G.ws, i)) L.push([w, '#a83c3c', '!', w.n]); }); Nest.l.forEach(n => S(n.x, n.z) && !has(G.ns, n.i) && L.push([n, '#7a4a6e', '둥', '둥지'])); if (S(AREN.x, AREN.z)) L.push([AREN, '#6b5a50', '투', '고철 투기장', G.ar > 2]); for (const o of Logs.l) if (!has(G.logs, o.n) && (o.l[0] === -2 ? S(Colos.x, Colos.z) : S(o.p.x, o.p.z))) L.push([o.p, '#4f7f86', '음', '음성 기록']); return L;
  },
  map(x, at, txt, F, big) {
    const ink = '#2b2028'; for (const [p, c, t, n, ok] of this.icons()) { const [X, Y] = at(p.x, p.z), r = big ? 8.5 : 6; x.beginPath(); x.roundRect(X - r, Y - r, r * 2, r * 2, 3.5); x.fillStyle = ok ? '#8fa79a' : c; x.fill(); x.lineWidth = 1.8; x.strokeStyle = ink; x.stroke(); x.fillStyle = '#fff6e4'; x.font = `400 ${big ? 11 : 8}px "Black Han Sans",sans-serif`; x.fillText(t, X, Y + (big ? 4 : 3)); if (big && t === '!') txt(n, X, Y + 21, F); }
    TOWERS.forEach((t, i) => { const [X, Y] = at(t[0], t[1]), ok = has(G.tw, i), r = big ? 1.7 : 1.25; x.save(); x.translate(X, Y); x.scale(r, r); if (i === this.sel) { x.beginPath(); x.arc(0, -1, 12, 0, TAU); x.fillStyle = 'rgba(246,234,212,.85)'; x.fill(); } x.beginPath(); x.moveTo(-4, 6); x.lineTo(-1.6, -4); x.lineTo(1.6, -4); x.lineTo(4, 6); x.closePath(); x.fillStyle = ok ? '#7fcbb8' : '#a5968f'; x.lineWidth = 1.4; x.strokeStyle = ink; x.fill(); x.stroke(); if (ok) { x.strokeStyle = ink; x.lineWidth = 1.5; for (const q of [4, 7]) for (const s of [0, Math.PI]) { x.beginPath(); x.arc(0, -6, q, s - .7, s + .7); x.stroke(); } } x.beginPath(); x.arc(0, -6, 2, 0, TAU); x.fillStyle = ok ? '#fff6e4' : '#6d5f63'; x.fill(); x.stroke(); x.restore(); });
  },
  bar(gar) { const i = this.sel; if (i < 0 || !has(G.tw, i)) return; const b = document.createElement('button'); b.className = 'p'; b.id = 'bTrav'; b.textContent = `${TNAME(i)} 통신탑으로 이동`; b.onclick = () => { this.sel = -1; toggleMap(); Relay.go(i); }; gar.prepend(b); },
  click(x, z, near) { let b = -1, bd = near; TOWERS.forEach((t, i) => { const d = Math.hypot(t[0] - x, t[1] - z); if (d < bd && has(G.tw, i)) { bd = d; b = i; } }); const o = this.sel; this.sel = b; return b >= 0 || o >= 0 && b !== o && false; },
  pts() { return [...this.icons().map(i => i[0]), ...RELAY.filter((r, i) => !has(G.tw, i)).map(r => r.pos)]; }
};
