// ─────────────────────────────────────────────────────────────
// interior.js : 들어갈 수 있는 시설 9곳. 외관 배치, 실내 조립(칸 4m, 층 4.5m), 문·조명·충돌·시야, 시설별 임무
// 실내는 바깥 맵에서 6km 떨어진 곳에 하나씩 놓고, 들어가 있는 동안 IN 이 현재 실내를 가리킨다
// ─────────────────────────────────────────────────────────────
const LV = 4.5, CS = 4, IY = 20, IC = {}; let IN = null;
const FACS = [
  { name: '중앙 관제동과 격납고', geo: 'fac0', dz: 11.6, bz: -15.6, gate: 1, box: [[-10, -2, 9.6, 11.6], [10, -2, 13.6, 9.8]] },
  { name: '대기 생성탑', geo: 'fac1', dz: 18.4, bz: -19.5, cir: [[0, 0, 16.2]] },
  { name: '화물 터미널', geo: 'fac2', dz: 14.2, bz: -17.6, gate: 1, box: [[0, -2, 23.4, 13.6]], cir: [[26, 7, .9], [-26, 7, .9], [26, -9, .9], [-26, -9, .9]] },
  { name: '연료 정제소', geo: 'fac3', dz: 12.6, bz: -12.6, box: [[0, 0, 12.5, 10.4]], cir: [[16, -5, 4], [23.5, -4, 3.2], [19, 4.5, 2.8], [-17, -6, 4.4], [-20, 7, 4.8], [-13, 14, 4.8]] },
  { name: '초대형 온실', geo: 'fac4', dz: 25.8, bz: -25.2, cir: [[0, 0, 21.4]], box: [[0, 19.5, 6.3, 4.6], [0, -20, 4.8, 3.4]] },
  { name: '물에 잠긴 연구소', geo: 'fac5', dz: 20.6, bz: -20, dy: -.6, cir: [[0, 0, 17]], box: [[0, 15.5, 4.3, 3.5]] },
  { name: '냉각탑', geo: 'fac6', dz: 26.2, bz: -25.6, cir: [[0, 0, 20.4]], box: [[0, 19.5, 5.8, 5], [0, -19.5, 4.8, 4.4]] },
  { name: '조립동과 발사 관제실', geo: 'fac7', dz: 13.6, bz: -20.6, gate: 1, box: [[0, -4, 17.6, 14.8], [-24, -2, 8.4, 10.4]] },
  { name: '개척민 주거동과 기록 보관소', geo: 'fac8', dz: 11.6, bz: -25.4, box: [[0, -1, 18, 8], [0, 5, 4.4, 4.6]], cir: [[0, -14, 9.4]] },
];
FACS.forEach((f, i) => { const t = i < 7 ? SITES[i] : FSITE[i - 7]; f.t = t; f.i = i; const s = Math.sin(t.yaw), c = Math.cos(t.yaw); f.w = (x, z) => [t.x + c * x + s * z, t.z - s * x + c * z]; f.st = {}; f.dead = new Set(); });

// ── 도면 ──
// 방: 이름: [x, z, 가로, 세로, 층, 천장 층수, 종류, 옵션]   계단: up=올라가는 방향
// 문: [x, z, 'n'(북쪽 변)|'w'(서쪽 변), 종류]  o 문틀만, d 자동문, l 잠긴 문, i 얼음, n 뚫림, r 난간, x 정문, b 뒷문
const stair = (x, z, up, l, H = 2) => [x, z, 'ew'.includes(up) ? 2 : 1, 'ns'.includes(up) ? 2 : 1, l, H, 'cor', { up }];
const PLAN = [
  { dark: 1, tint: [1, .97, .94], rooms: { hang: [0, 8, 6, 5, 0, 2, 'store', { hole: .22 }], corA: [6, 10, 5, 1, 0, 1, 'cor'], sto: [6, 11, 3, 2, 0, 1, 'store'], s1: stair(11, 10, 'e', 0), ctl: [13, 8, 4, 4, 1, 1, 'ctl', { win: 1 }], corB: [8, 5, 1, 5, 0, 1, 'cor', { hole: .3 }], mess: [9, 5, 4, 4, 0, 1, 'home'], s2: stair(8, 3, 's', -1), land: [8, 2, 1, 1, -1, 2, 'cor'], gen: [3, 1, 5, 5, -1, 3, 'mach', { fl: 'b' }], vault: [0, 2, 3, 3, -1, 2, 'lab'] },
    doors: [[2, 13, 'n', 'x'], [6, 10, 'w', 'd'], [7, 11, 'n', 'd'], [11, 10, 'w', 'o'], [13, 10, 'w', 'd'], [8, 10, 'n', 'o'], [9, 7, 'w', 'd'], [8, 5, 'n', 'o'], [8, 3, 'n', 'n'], [8, 2, 'w', 'd'], [3, 3, 'w', 'l'], [1, 2, 'n', 'b']],
    props: [['p_gen', 5.5, 3.6, 0], ['p_gen', 3.9, 4.2, 0], ['p_beam', 1.6, 9.4, .4], ['p_junk', 4.4, 11.6, 0], ['p_crate', .8, 11.3, .2], ['p_crate', .9, 10.8, 0], ['p_junk', 11.9, 5.7, 1], ['p_table', 10.6, 6.4, .3]],
    mobs: [['crab', 3, 9.4], ['crab', 7.4, 12.2], ['blob', 11.4, 7.6], ['blob', 15, 9], ['crab', 6.8, 1.8], ['crab', 4.2, 1.8]] },
  { tint: [1.02, .97, .9], rooms: { lob: [4, 7, 3, 3, 0, 2, 'cor', { fl: 'c' }], shaft: [4, 4, 3, 3, 0, 6, 'mach', { hole: 1, fl: 'b' }], r1: [0, 7, 4, 3, 0, 1, 'store', { fl: 'c' }], s1: stair(1, 5, 'n', 0), r2: [0, 1, 4, 4, 1, 2, 'mach', { win: 1 }], s2: stair(4, 1, 'e', 1), r3: [6, 0, 4, 4, 2, 2, 'lab', { win: 1 }], brk: [8, 4, 2, 2, 2, 3, 'store', { hole: .7, fl: 'c' }], r4: [7, 6, 3, 3, 3, 1, 'ctl', { win: 1 }], s4: stair(10, 7, 'e', 3), roof: [12, 5, 5, 5, 4, 1, 'roof', { open: 1, par: 1 }] },
    doors: [[5, 10, 'n', 'x'], [5, 7, 'n', 'o'], [4, 8, 'w', 'd'], [1, 7, 'n', 'o'], [1, 5, 'n', 'o'], [4, 4, 'w', 'r'], [4, 1, 'w', 'o'], [6, 1, 'w', 'o'], [6, 4, 'n', 'r'], [8, 4, 'n', 'o'], [8, 6, 'n', 'n'], [9, 6, 'n', 'n'], [10, 7, 'w', 'o'], [12, 7, 'w', 'o'], [14, 5, 'n', 'b']],
    props: [['p_core', 5.5, 5.5, 0], ['p_crate', 9.62, 5.72, 0], ['p_crate', 9.2, 5.72, .06], ['p_crate', 9.62, 5.3, 0], ['p_crate', 9.62, 5.72, 0, 1, 1.5], ['p_junk', 8.4, 5.6, .5], ['p_junk', 5.4, 8.2, 2], ['p_junk', 2.4, 8.2, 2], ['p_tank', 7.6, 1.4, 0]],
    mobs: [['blob', 2, 8], ['blob', 1.6, 2.4], ['crab', 3, 1.8], ['crab', 8.2, 1.5], ['blob', 8.4, 7.4]] },
  { tint: [1, .97, 1], rooms: { hall: [0, 3, 10, 8, 0, 3, 'store', { hole: .16, win: 1 }], s1: stair(10, 9, 'e', 0), off: [12, 7, 3, 4, 1, 1, 'ctl', { win: 1 }], sort: [2, 0, 5, 3, 0, 1, 'mach', { fl: 'b' }], rest: [10, 4, 3, 3, 0, 1, 'home'] },
    doors: [[4, 11, 'n', 'x'], [10, 9, 'w', 'd'], [12, 9, 'w', 'd'], [4, 3, 'n', 'd'], [4, 0, 'n', 'b'], [10, 5, 'w', 'd']],
    props: [['p_conv', 4.5, 1.5, 1.57], ['p_junk', 5.2, 6.6, 0], ['p_beam', 2.6, 9.6, 1], ['p_crate', 6.4, 9.8, .3], ['p_crate', 6.9, 9.6, 1.2], ['p_barrel', 1.2, 10.4, 0]],
    mobs: [['crab', 5, 5.4], ['stalker', 8.4, 3.8], ['crab', 1.6, 6.4], ['crab', 5.6, .8], ['blob', 13.6, 8]] },
  { tint: [1.03, .95, .88], rooms: { hall: [0, 6, 6, 5, 0, 3, 'mach', { hole: .2 }], pump: [6, 8, 4, 3, 0, 1, 'mach', { fl: 'b' }], s1: stair(6, 6, 'e', 0), cat: [8, 4, 3, 4, 1, 2, 'ctl', { fl: 'b', win: 1 }], s2: stair(1, 4, 's', -1), base: [0, 1, 4, 3, -1, 2, 'mach', { fl: 'c' }], vault: [4, 1, 4, 5, 0, 3, 'lab', { hole: .15 }] },
    doors: [[2, 11, 'n', 'x'], [6, 9, 'w', 'd'], [6, 6, 'w', 'o'], [8, 6, 'w', 'o'], [1, 6, 'n', 'o'], [1, 4, 'n', 'o'], [4, 6, 'n', 'l'], [6, 1, 'n', 'b']],
    props: [['p_pump', 2.6, 8.4, .4], ['p_pump', 4.4, 8.6, 2.2], ['p_gen', 8.4, 9.3, 1.57], ['p_junk', 1, 9.9, 0], ['p_junk', 2.6, 2.4, 0], ['p_barrel', 5.4, 10.4, 0], ['p_pump', 7.2, 2, 1]],
    mobs: [['node', 3.6, 7.2], ['crab', 1.4, 7.6], ['blob', 7.4, 8.6], ['node', 9.6, 5], ['blob', 3, 1.6], ['node', .7, 2.6]] },
  { tint: [.95, 1.02, .93], rooms: { dome: [0, 2, 9, 8, 0, 3, 'green', { glass: 1, fl: 'd', win: .5 }], seed: [9, 3, 3, 3, 0, 1, 'lab', { hole: .2 }], pump: [9, 7, 3, 3, 0, 1, 'mach', { fl: 'c' }], cold: [3, 0, 3, 2, 0, 1, 'store', { hole: .2 }] },
    doors: [[4, 10, 'n', 'x'], [9, 4, 'w', 'd'], [9, 8, 'w', 'd'], [4, 2, 'n', 'd'], [4, 0, 'n', 'b']],
    props: [['p_plant', 2, 4.2, 0], ['p_plant', 2, 5.2, 0], ['p_plant', 2, 6.2, 0], ['p_plant', 6.8, 4.2, 0], ['p_plant', 6.8, 5.2, 0], ['p_plant', 6.8, 6.2, 0], ['treeA', 1.1, 8.6, 1, .95], ['treeB', 7.8, 8.7, 2, 1], ['treeC', .9, 2.9, 0, .85], ['shroom', 7.9, 2.9, 0, .8], ['shroom', 3.1, 8.9, 1, .55], ['treeB', 5.6, 3.1, 1, .7], ['p_pump', 10.4, 8.3, 0]],
    mobs: [['blob', 10.6, 9.4], ['blob', 4.6, 1], ['crab', 10.6, 3.8]] },
  { water: -1.4, tint: [.93, 1, 1.02], rooms: { lob: [3, 8, 4, 3, 0, 2, 'cor', { win: 1, hole: .15 }], p1: [7, 8, 3, 3, 0, 1, 'mach', { fl: 'b' }], s1: stair(3, 6, 's', -1), spec: [0, 3, 5, 3, -1, 2, 'lab', { win: 1 }], s2: stair(5, 4, 'w', -2, 3), deep: [7, 3, 4, 4, -2, 3, 'lab', { fl: 'b', win: 1 }] },
    doors: [[5, 11, 'n', 'x'], [7, 9, 'w', 'd'], [3, 8, 'n', 'o'], [3, 6, 'n', 'o'], [5, 4, 'w', 'o'], [7, 4, 'w', 'o'], [9, 3, 'n', 'b']],
    props: [['p_tank', 1, 4.5, 0], ['p_tank', 2.2, 5.3, 1], ['p_tank', 4.3, 5.4, 2], ['p_core', 9.4, 5.4, 0, .62], ['p_junk', 6.2, 10.2, 0], ['p_desk', 4.4, 9.2, .5]],
    mobs: [['blob', 5.6, 8.7], ['blob', 1.6, 3.7], ['crab', 3.6, 3.7], ['crab', 8, 5.8], ['crab', 10.2, 3.7]] },
  { tint: [.9, .98, 1.08], ice: 1, rooms: { ent: [3, 9, 3, 3, 0, 1, 'cor', { hole: .2 }], ring: [2, 7, 5, 2, 0, 1, 'mach'], heat: [-2, 6, 4, 3, 0, 1, 'mach', { fl: 'b' }], crew: [7, 6, 3, 3, 0, 1, 'home', { hole: .3 }], s1: stair(4, 5, 's', -1), hall: [0, -2, 9, 7, -1, 5, 'mach', { open: 1, fl: 'c' }] },
    doors: [[4, 12, 'n', 'x'], [4, 9, 'n', 'i'], [2, 7, 'w', 'i'], [7, 8, 'w', 'd'], [4, 7, 'n', 'l'], [4, 5, 'n', 'o'], [2, -2, 'n', 'b']],
    props: [['p_ice', 1, -.8, 0], ['p_ice', 7.8, -.6, 1], ['p_ice', .9, 3.7, 2], ['p_ice', 7.9, 3.6, .5], ['p_ice', 3.2, 11.3, 1, .7], ['p_ice', 6.3, 7.5, 2, .6], ['p_pump', -.8, 6.8, 0], ['p_junk', 5.5, 10.7, 0]],
    mobs: [['blob', 5.6, 7.8], ['crab', -1.2, 7.8], ['crab', 8.6, 7.4]] },
  { tint: [1, .97, .98], rooms: { hall: [0, 2, 8, 8, 0, 5, 'store', { hole: .3, win: .3 }], s1: stair(8, 8, 'e', 0), ctl: [10, 6, 4, 4, 1, 2, 'ctl', { win: 1 }], lab: [2, 0, 4, 2, 0, 1, 'mach'] },
    doors: [[3, 10, 'n', 'x'], [8, 8, 'w', 'd'], [10, 8, 'w', 'd'], [3, 2, 'n', 'd'], [4, 0, 'n', 'b']],
    props: [['p_eng', 4, 5.6, 0], ['p_crate', .8, 9.2, 0], ['p_crate', 1.3, 9.3, .4], ['p_cont', 7, 3.2, 0], ['p_barrel', 6.6, 9.4, 1]],
    mobs: [['crab', 1.5, 3.4], ['crab', 6.4, 8.4], ['stalker', 5.5, 3], ['blob', 12, 7.4]] },
  { tint: [1.03, .98, .9], rooms: { st: [4, 1, 1, 10, 0, 1, 'cor', { hole: .3, fl: 'c' }], h1: [1, 8, 3, 2, 0, 1, 'home', { hole: .15 }], h2: [5, 7, 3, 2, 0, 1, 'home'], h3: [1, 5, 3, 2, 0, 1, 'home'], h4: [5, 3, 3, 3, 0, 1, 'home', { hole: .25 }], arc: [2, -3, 5, 4, 0, 3, 'arc', { hole: .12 }] },
    doors: [[4, 11, 'n', 'x'], [4, 8, 'w', 'd'], [5, 8, 'w', 'd'], [4, 5, 'w', 'd'], [5, 4, 'w', 'd'], [4, 1, 'n', 'l'], [3, -3, 'n', 'b']],
    props: [['p_bed', 1.4, 9.4, 0], ['p_table', 2.7, 9.1, .4], ['p_bed', 7.6, 7.6, 0], ['p_table', 6.4, 8.1, 1.2], ['p_bed', 1.4, 5.6, 0], ['p_table', 2.5, 6.2, .2], ['p_table', 6, 4.3, 0], ['p_table', 6.1, 5.3, .1], ['p_junk', 4.6, 6.8, 0]],
    mobs: [['blob', 4.5, 3.4], ['crab', 7, 5.2], ['blob', 2.4, 6.6]] },
];
// 음성 기록: [시설, x, z, 높이, 이름, 내용...]
const LOGS = [
  [0, 10.6, 6.4, .92, '취사병 도윤', '오늘 저녁은 감자조림. 화성 감자 첫 수확이다. 다들 두 그릇씩 먹었다.', '관제실 사람들은 내려오지 않았다. 회의가 길어진다고 한다.'],
  [0, 16.4, 11.4, 0, '관제사 은채', '코어 온도 정상, 기압 정상. 정상이 아닌 건 본부뿐이다.', '갑자기 정지 준비를 하라고 한다. 이유는 알려 주지 않는다.'],
  [1, 3.4, 1.6, 0, '기술자 바렛', '이 탑이 숨 쉬는 소리가 좋다. 들이쉬고, 내쉬고. 오늘은 바깥에서 헬멧을 삼 초 벗었다.'],
  [1, 7.5, 8.5, 0, '기술자 바렛', '모래가 삼 층까지 찼다. 탑은 아직 돌아간다. 누가 끄기 전까지는.'],
  [2, 13.5, 10.4, 0, '배차원 소라', '귀환선 부품 일곱 개를 일곱 시설로 나눠 보내란다. 누가 떠나지 못하게 하려는 것처럼.'],
  [2, 12.4, 4.6, 0, '운전사 하킴', '고속도로 개통식. 달릴 차는 세 대뿐이지만 경적은 한 시간 동안 울렸다.'],
  [3, 10.4, 7.4, 0, '정제원 유리', '연료봉은 아기처럼 다뤄야 한다. 울기 시작하면 일 분 안에 밖으로 데리고 나갈 것.'],
  [3, 3.4, 3.4, 0, '정제원 유리', '지하 배관에 분홍색 덩어리가 자란다. 신기하게도 새던 곳을 막아 주고 있다.'],
  [4, 11.5, 5.5, 0, '식물학자 마야', '이든이 내 모자를 쓰고 있다. 잘 어울려서 그냥 두었다.', '지구의 씨앗은 모두 죽었는데, 저 버섯만은 심은 사람이 없다.'],
  [4, 5.5, 1.5, 0, '식물학자 마야', '코어가 만든 거라는 소문이 있다. 우리가 살릴 수 없으니 새로 만든 거라고.'],
  [5, .5, 5.5, 0, '연구원 테오', '수조 속 아이가 오늘 유리를 두드렸다. 똑똑. 나도 두드렸다. 똑똑.'],
  [5, 10.5, 6.5, 0, '연구원 테오', '이건 오염이 아니다. 화성에 맞게 태어난 생명이다. 보고서를 올렸고, 다음 날 정지 명령 초안이 돌았다.'],
  [6, 9.5, 6.4, 0, '당직 이안', '냉각탑 앞의 바위가 어제보다 두 걸음 옆에 있다. 나는 세지 않기로 했다.'],
  [6, -1.6, 8.5, 0, '당직 이안', '거인은 추운 곳에서 잠만 잔다. 열을 켜지 마라. 깨우지만 않으면 이웃이다.'],
  [7, 5.5, .6, 0, '조립반장 옥타', '귀환선은 한 사람 몫만 남기고 뜯었다. 나머지는 여기 남기로 투표했다.'],
  [7, 13.5, 9.5, 0, '발사 관제 준', '마지막 승객 이름은 비어 있다. 혹시 누가 온다면, 인사 없이 떠나도 괜찮다.'],
  [8, 3.4, 8.5, 0, '아이 나린', '오늘 그린 그림. 엄마, 나, 그리고 젤로. 젤로는 분홍색이라 크레파스를 다 썼다.'],
  [8, 6.4, -.6, 0, '기록관 세라', '정지 명령서 원본은 태워졌다. 남은 건 귀퉁이 한 조각. 보낸 사람 번호의 끝자리는 01이다.'],
];

// ── 실내 부품 크기: 반폭 x, 반폭 z, 높이, 벽에서 떨어진 거리 ──
const IP = { p_desk: [1.35, .6, 1.2, .95], p_rack: [.55, .55, 2.5, .8], p_lock: [1, .4, 2.1, .65], p_crate: [.8, .8, 1.5, 1.05], p_cont: [1.65, 3.25, 3.1, 0], p_table: [1.1, .6, .95, 0], p_bed: [.6, 1.15, 2, 1.4], p_tank: [1, 1, 3.6, 1.25], p_gen: [1.35, 1.9, 3, 0], p_shelf: [1.15, .3, 2.6, .55], p_junk: [1.15, 1.15, .55, 0], p_beam: [0, 0, 0, 0], p_barrel: [.9, .8, 1.2, 1.3], p_plant: [1.6, .6, .9, 0], p_conv: [1.1, 4, 1.1, 0], p_pump: [1.25, 1.25, 2.6, 0], p_core: [2.5, 2.5, 10, 0], p_eng: [2.4, 2.4, 9, 0], p_ice: [1.5, 1.1, 2, 0], treeA: [.5, .5, 5, 0], treeB: [.5, .5, 5, 0], treeC: [.5, .5, 5, 0], shroom: [.5, .5, 3, 0] };
const DECO = { store: ['p_crate', 'p_barrel', 'p_shelf', 'p_crate', 'p_lock'], cor: ['p_barrel', 'p_lock'], ctl: ['p_desk', 'p_rack', 'p_rack', 'p_desk'], mach: ['p_barrel', 'p_rack', 'p_crate', 'p_lock'], lab: ['p_tank', 'p_rack', 'p_desk', 'p_shelf'], home: ['p_shelf', 'p_lock', 'p_shelf'], arc: ['p_rack', 'p_shelf', 'p_rack'], green: ['p_barrel'], roof: [] };
const WMIX = { store: ['w_a', 'w_a', 'w_c', 'w_b'], cor: ['w_a', 'w_b', 'w_a', 'w_c'], ctl: ['w_scr', 'w_a', 'w_scr', 'w_b'], mach: ['w_b', 'w_b', 'w_a', 'w_c'], lab: ['w_a', 'w_scr', 'w_b'], home: ['w_a', 'w_c', 'w_a'], arc: ['w_a', 'w_b'], green: ['w_a', 'w_c'], roof: ['w_a'] };
const LCOL = { store: [1, .84, .6], cor: [1, .8, .56], ctl: [.62, .95, .9], mach: [1, .72, .48], lab: [.66, .96, .88], home: [1, .8, .54], arc: [1, .86, .62], green: [.9, 1, .75] };
const _ib = new THREE.Box3();

class Interior {
  constructor(i) {
    const D = this.D = PLAN[i], f = this.f = FACS[i], r = rng(900 + i * 77); this.i = i; this.ox = 6000 + i * 500; this.oz = 0; this.g = new THREE.Group(); this.g.visible = false; G.scene.add(this.g); this.cells = new Map(); this.boxes = []; this.lights = []; this.acts = []; this.inst = {}; this.seen = new Set(); this.power = !D.dark; this.wy = D.water !== undefined ? IY + D.water : -99; this.targets = []; this.anim = [];
    this.R = Object.entries(D.rooms).map(([id, a]) => ({ id, x: a[0], z: a[1], w: a[2], d: a[3], l: a[4], H: a[5], s: a[6], o: a[7] || {} })); this.room = {}; for (const q of this.R) { this.room[q.id] = q; for (let z = 0; z < q.d; z++) for (let x = 0; x < q.w; x++) this.cells.set((q.x + x) + ',' + (q.z + z), q); }
    this.edges = new Map(); D.doors.forEach(([x, z, dir, t]) => this.edges.set(x + ',' + z + dir, { x, z, dir, t, open: 'onr'.includes(t) ? 1 : 0, lock: 'li'.includes(t), hp: 90 }));
    this.build(r); LOGS.forEach((l, n) => { if (l[0] === i) this.addLog(l, n); }); MISSION[i](this);
  }
  cell(x, z) { return this.cells.get(Math.floor((x - this.ox) / CS) + ',' + Math.floor((z - this.oz) / CS)); }
  wx(x) { return this.ox + x * CS; } wz(z) { return this.oz + z * CS; }
  // 방 q 안의 한 점에서 바닥 높이 (계단이면 경사)
  fl(q, x, z) { const b = IY + q.l * LV, u = q.o.up; if (!u) return b; const a = clamp((u === 'e' || u === 'w' ? (x - this.ox) / CS - q.x : (z - this.oz) / CS - q.z) / 2, 0, 1); return b + LV * (u === 'e' || u === 's' ? a : 1 - a); }
  h(x, z) { const q = this.cell(x, z); if (!q) return this.lastH ?? IY; let y = this.fl(q, x, z); for (const b of this.near(x, z)) if (b.top) { const dx = x - b.x, dz = z - b.z, u = Math.abs(dx * b.c - dz * b.s), v = Math.abs(dx * b.s + dz * b.c); if (u < b.hw && v < b.hd) y = Math.max(y, b.y1); } return y; }
  ceil(q) { return q.o.open ? 1e4 : IY + (q.l + q.H) * LV; }
  near(x, z) { return this.bk?.get(Math.floor((x - this.ox) / 8) + ',' + Math.floor((z - this.oz) / 8)) || []; }
  addBox(x, z, hw, hd, ry, y0, y1, o = {}) { const b = { x, z, hw, hd, c: Math.cos(ry), s: Math.sin(ry), y0, y1, ...o }, R_ = Math.hypot(hw, hd) + 2.5; this.boxes.push(b); this.bk ||= new Map(); for (let i = Math.floor((x - R_ - this.ox) / 8); i <= Math.floor((x + R_ - this.ox) / 8); i++) for (let j = Math.floor((z - R_ - this.oz) / 8); j <= Math.floor((z + R_ - this.oz) / 8); j++) { const k = i + ',' + j; this.bk.has(k) || this.bk.set(k, []); this.bk.get(k).push(b); } return b; }
  // 변(칸 x,z 의 북쪽/서쪽)의 상태: 높이 y 에서 막혔는지. 0 뚫림, 1 전체 막힘, 2 문틀(가운데만 통과)
  edge(x, z, dir, y, tall = 1.5) {
    const A = this.cells.get(x + ',' + z), B = this.cells.get(dir === 'n' ? x + ',' + (z - 1) : (x - 1) + ',' + z); if (!A && !B || A === B) return 0; if (!A || !B) return 1; const e = this.edges.get(x + ',' + z + dir); if (!e) return 1;
    const mx = this.wx(dir === 'n' ? x + .5 : x), mz = this.wz(dir === 'n' ? z : z + .5), fa = this.fl(A, mx, mz), fb = this.fl(B, mx, mz), f = Math.max(fa, fb); if (y < f - .6) return 1; if (y + tall > Math.min(this.ceil(A), this.ceil(B))) return 1; if (e.t === 'n') return 0; if (e.t === 'r') return y < f + .9 ? 1 : 0; if (e.open < .7 || y + tall > f + 3.35) return 1; return 2;
  }
  // 원기둥 충돌
  collide(p, r) {
    let hit = 0; const cx = Math.floor((p.x - this.ox) / CS), cz = Math.floor((p.z - this.oz) / CS), y = p.y;
    const push = (bx, bz, hw, hd) => { const dx = p.x - bx, dz = p.z - bz, qx = clamp(dx, -hw, hw), qz = clamp(dz, -hd, hd), ex = dx - qx, ez = dz - qz, d2 = ex * ex + ez * ez; if (d2 >= r * r) return; if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += ex * k; p.z += ez * k; hit = Math.max(hit, r - d); } else if (hw - Math.abs(dx) < hd - Math.abs(dz)) { p.x = bx + Math.sign(dx || 1) * (hw + r); hit = r; } else { p.z = bz + Math.sign(dz || 1) * (hd + r); hit = r; } };
    for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) { const x = cx + i, z = cz + j; if (j < 2 || i < 2) for (const dir of ['n', 'w']) { const s = this.edge(x, z, dir, y); if (!s) continue; const ex = this.wx(dir === 'n' ? x + .5 : x), ez = this.wz(dir === 'n' ? z : z + .5), T = .3; if (s === 1) dir === 'n' ? push(ex, ez, 2, T) : push(ex, ez, T, 2); else for (const o of [-1.68, 1.68]) dir === 'n' ? push(ex + o, ez, .36, T) : push(ex, ez + o, T, .36); } }
    for (const b of this.near(p.x, p.z)) { if (b.off || y > b.y1 - .3 || b.y1 - b.y0 < .7 && y > b.y0 - .4 || y + 1.4 < b.y0) continue; const dx = p.x - b.x, dz = p.z - b.z, u = dx * b.c - dz * b.s, v = dx * b.s + dz * b.c, qx = clamp(u, -b.hw, b.hw), qz = clamp(v, -b.hd, b.hd); let eu = u - qx, ev = v - qz; const d2 = eu * eu + ev * ev; if (d2 >= r * r) continue; if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; eu *= k; ev *= k; hit = Math.max(hit, r - d); } else if (b.hw - Math.abs(u) < b.hd - Math.abs(v)) { eu = Math.sign(u || 1) * (b.hw + r - Math.abs(u)); ev = 0; } else { ev = Math.sign(v || 1) * (b.hd + r - Math.abs(v)); eu = 0; } p.x += eu * b.c + ev * b.s; p.z += -eu * b.s + ev * b.c; }
    return hit;
  }
  // 점이 벽·바닥·천장에서 r 이상 떨어져 있는지. small=true 면 가구도 본다
  free(x, y, z, r, small) {
    const q = this.cell(x, z); if (!q) return false; if (y < this.fl(q, x, z) + r * .6 || y > this.ceil(q) - r - .15) return false; const u = (x - this.ox) / CS, v = (z - this.oz) / CS, cx = Math.floor(u), cz = Math.floor(v), a = (u - cx) * CS, b = (v - cz) * CS, k = r + .2;
    const E_ = (ex, ez, dir, o) => { const s = this.edge(ex, ez, dir, y, 0); return s === 1 || s === 2 && Math.abs(o - 2) > 1.35 - r * .5; };
    if (a < k && E_(cx, cz, 'w', b) || a > CS - k && E_(cx + 1, cz, 'w', b) || b < k && E_(cx, cz, 'n', a) || b > CS - k && E_(cx, cz + 1, 'n', a)) return false;
    for (const o of this.near(x, z)) { if (o.off || !small && o.y1 - o.y0 < 2.3 || y > o.y1 || y < o.y0) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.hw * .92 + r * .5 && Math.abs(dx * o.s + dz * o.c) < o.hd * .92 + r * .5) return false; } return true;
  }
  // a 에서 b 로 가다 처음 막히는 비율 (0~1)
  clip(a, b, r, small, st = .16) { const L = a.distanceTo(b), n = Math.max(1, Math.ceil(L / st)); for (let i = 1; i <= n; i++) { const t = i / n; if (!this.free(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t), r, small)) return (i - 1) / n; } return 1; }
  see(a, b) { _is.set(a.x, a.y + 1.3, a.z); _it.set(b.x, b.y + 1.3, b.z); return this.clip(_is, _it, .05, false, .5) >= 1; }

  // ── 조립 ──
  put(n, x, y, z, ry, c, s = 1) { (this.inst[n] ||= []).push([x, y, z, ry, c, s, this.bq]); }
  build(r) {
    const D = this.D, tint = (q, v = .05) => { const k = 1 - v + r() * v * 2, t = D.tint, s = { home: [1.04, .98, .9], lab: [.96, 1.02, 1.03], mach: [.97, .94, .93], ctl: [.95, .99, 1.02] }[q.s] || [1, 1, 1]; return [t[0] * k * s[0], t[1] * k * s[1], t[2] * k * s[2]]; };
    const band = (c, k, i) => { const a = k % 2 ? [.93, .84, .8] : [1.02, 1.02, 1], b = i % 4 === 0 ? [.97, .8, .69] : [1, 1, 1]; return c.map((v, j) => v * a[j] * b[j]); }, doorCells = new Set(); for (const e of this.edges.values()) { doorCells.add(e.x + ',' + e.z); doorCells.add(e.dir === 'n' ? e.x + ',' + (e.z - 1) : (e.x - 1) + ',' + e.z); }
    for (const q of this.R) {
      this.bq = q; const Y = IY + q.l * LV, top = IY + (q.l + q.H) * LV, free = [];
      if (q.o.up) { const ry = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[q.o.up]; this.put('stair', this.wx(q.x + q.w / 2), Y, this.wz(q.z + q.d / 2), ry, tint(q)); }
      for (let j = 0; j < q.d; j++) for (let i = 0; i < q.w; i++) {
        const x = q.x + i, z = q.z + j, X = this.wx(x + .5), Z = this.wz(z + .5), qt = Math.floor(r() * 4) * Math.PI / 2; let fk = q.o.fl || 'a'; if (fk === 'a' && r() < .16) fk = 'c'; if (fk === 'b' && r() < .15) fk = 'a'; if (!q.o.up) this.put('f_' + fk, X, Y, Z, fk === 'b' ? 0 : qt, tint(q));
        if (!q.o.open) { const lamp = (i + j * 2) % 3 === 1 || q.w * q.d === 1; let ck = q.o.glass ? 'g' : r() < (q.o.hole || 0) ? 'h' : lamp ? 'l' : 'a'; this.put('c_' + ck, X, top, Z, ck === 'h' ? qt : 0, tint(q)); if (r() < (q.H > 2 ? .26 : .13)) this.put('p_hang', X + (r() - .5) * 2, top, Z + (r() - .5) * 2, qt, [1, 1, 1], (q.H > 2 ? 2 : .8) + r() * .6); if (D.ice && r() < .45) this.put('p_icicle', X, top - .1, Z + (r() - .5) * 2.4, qt, [1, 1, 1], .8 + r() * .5); }
        for (const [dx, dz, ry] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) {
          const B = this.cells.get((x + dx) + ',' + (z + dz)); if (B === q) continue; const e = this.edges.get(dz ? x + ',' + (dz < 0 ? z : z + 1) + 'n' : (dx < 0 ? x : x + 1) + ',' + z + 'w'), ex = this.wx(x + .5 + dx * .5), ez = this.wz(z + .5 + dz * .5), fa = this.fl(q, ex, ez), fb = B ? this.fl(B, ex, ez) : fa, dk = Math.round((Math.max(fa, fb) - IY) / LV); let open = false;
          for (let k = q.l; k < q.l + q.H; k++) {
            const y = IY + k * LV, inB = B && k >= Math.round((fb - IY) / LV) && (B.o.open || k < B.l + B.H); let n = null;
            if (q.o.par && !B) { if (k === q.l) n = e ? 'd_gate' : 'rail'; } else if (e && k === dk && (inB || !B)) { n = { x: 'd_gate', b: 'd_gate', o: 'd_fr', d: 'd_fr', l: 'd_fr', i: 'd_fr', n: null, r: fa >= fb ? 'rail' : null }[e.t]; open = true; } else if (e && inB && k > dk && 'nr'.includes(e.t)) n = null; else { const W_ = WMIX[q.s], up = k > q.l, win = !B && (up && (q.s === 'green' || q.H > 2 && k === q.l + q.H - 1 && this.i !== 6 && r() < .7) || r() < (q.o.win || 0) * .75); n = win ? 'w_win' : k > q.l ? 'w_u' : W_[r() * W_.length | 0]; if (q.s === 'green' && k === q.l && !e && r() < .85) this.put('p_vine', ex - dx * .1, y, ez - dz * .1, ry, [1, 1, 1]); else if (k === q.l && !win && !e && n !== 'w_scr' && !q.o.up) free.push([x, z, X, Z, ex, ez, dx, dz, ry]); }
            if (n) this.put(n, ex - dx * (n === 'rail' ? .12 : 0), y, ez - dz * (n === 'rail' ? .12 : 0), ry, n === 'rail' ? [1, 1, 1] : k > q.l ? band(tint(q), k - q.l, dz ? x : z) : tint(q));
          }
        }
        for (let n_ = q.s === 'green' ? 3 : 1; n_--;) if (!q.o.up && r() < (q.s === 'green' ? .9 : .5)) { const n = q.s === 'green' ? ['fern', 'grass', 'flower', 'fern'][r() * 4 | 0] : D.ice ? 'snowrock' : r() < .75 ? 'scrap' : 'rockC'; this.put(n, X + (r() - .5) * 3, Y, Z + (r() - .5) * 3, r() * TAU, [1, 1, 1], q.s === 'green' ? .7 + r() * .5 : D.ice ? .12 + r() * .14 : .2 + r() * .3); }
      }
      // 벽을 따라 가구를 둔다. 문 앞은 비운다
      const used = new Set(), K_ = DECO[q.s]; for (const [x, z, X, Z, ex, ez, dx, dz, ry] of free) { const key = x + ',' + z; if (used.has(key) || Math.min(D.rooms[q.id][2], D.rooms[q.id][3]) < 2 || doorCells.has(key) || !K_.length || r() > .62 || D.props.some(p => Math.hypot(p[1] - x - .5, p[2] - z - .5) < 1.05) || KEEP[this.i].some(p => Math.hypot(p[0] - x - .5, p[1] - z - .5) < .85)) continue; used.add(key); const n = K_[r() * K_.length | 0], o = IP[n][3]; this.prop(n, ex - dx * o + dz * (r() - .5) * .8, ez - dz * o + dx * (r() - .5) * .8, Y, ry, 1); }
      // 조명
      const nx = Math.max(1, Math.round(q.w / 4)), nz = Math.max(1, Math.round(q.d / 4)); if (LCOL[q.s] && !q.o.open && !q.o.glass) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) this.lights.push({ q, x: this.wx(q.x + (i + .5) * q.w / nx), y: Math.min(top - .7, Y + 5.2), z: this.wz(q.z + (j + .5) * q.d / nz), r: 6.5 + Math.max(q.w / nx, q.d / nz) * 1.7, c: LCOL[q.s], k: 1, fl: r() < .18, ph: r() * 9 });
    }
    for (const [n, x, z, ry, s = 1, dy = 0] of D.props) { const q = this.bq = this.cells.get(Math.floor(x) + ',' + Math.floor(z)); this.prop(n, this.wx(x), this.wz(z), IY + q.l * LV + dy, ry, s); }
    // 문짝
    for (const e of this.edges.values()) if ('dli'.includes(e.t)) { const m = M(e.t === 'i' || e.t === 'l' && D.ice ? 'd_ice' : 'd_lf'), x = this.wx(e.dir === 'n' ? e.x + .5 : e.x), z = this.wz(e.dir === 'n' ? e.z : e.z + .5), A = this.cells.get(e.x + ',' + e.z), B = this.cells.get(e.dir === 'n' ? e.x + ',' + (e.z - 1) : (e.x - 1) + ',' + e.z), y = Math.max(this.fl(A, x, z), this.fl(B, x, z)); m.position.set(x, y, z); m.rotation.y = e.dir === 'n' ? 0 : Math.PI / 2; this.g.add(m); e.m = m; e.p = new V3(x, y, z); e.ice = e.t === 'i' || e.t === 'l' && D.ice; }
    this.flush();
    if (this.wy > 0) { const m = this.wm = mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), MAT.water, false); m.geometry.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(16), 4)); m.geometry.setAttribute('aX', new THREE.Float32BufferAttribute([.1, 1, .1, 1, .1, 1, .1, 1], 2)); m.position.set(this.wx(5), this.wy, this.wz(6)); this.g.add(m); }
  }
  prop(n, x, z, y, ry, s) { const d = IP[n]; this.put(n, x, y, z, ry, [1, 1, 1], s); if (d && d[0]) this.addBox(x, z, d[0] * s, d[1] * s, ry, y, y + d[2] * s, { top: n === 'p_crate' || n === 'p_junk' || n === 'p_table' || n === 'p_plant' }); }
  flush() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new V3(), v = new V3(), sway = { fern: 1, grass: 1, flower: 1 };
    for (const n in this.inst) {
      // 큰 부품은 12m 덩어리로 나눠 보이지 않는 곳을 그리지 않게 한다
      const by = {}; for (const a of this.inst[n]) (by[a[6].id + Math.floor(a[0] / 16) + ',' + Math.floor(a[2] / 16)] ||= []).push(a);
      for (const k in by) { const A = by[k], mk = g => { const im = new THREE.InstancedMesh(g, sway[n] ? MAT.sway : MAT.std, A.length); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(A.length * 3), 3); A.forEach((a, i) => { m.compose(v.set(a[0], a[1], a[2]), q.setFromEuler(e.set(0, a[3], 0)), s.setScalar(a[5])); im.setMatrixAt(i, m); im.instanceColor.setXYZ(i, ...a[4]); }); im.computeBoundingSphere(); im.layers.enable(1); this.g.add(im); return im; }; const hi = mk(GEO[n + '.body']), g1 = GEO[n + '.body@1']; const o = { n, A, q: A[0][6], hi, lo: g1 ? mk(g1) : null, c: hi.boundingSphere.center.clone(), r: hi.boundingSphere.radius }; if (o.lo) o.lo.visible = false; (this.im ||= []).push(o); }
    } this.lampTint();
  }
  lampTint() { for (const o of this.im) if (o.n === 'c_l') for (const im of [o.hi, o.lo]) if (im) { o.A.forEach((a, i) => { const k = this.power ? 1 : .28; im.instanceColor.setXYZ(i, a[4][0] * k, a[4][1] * k, a[4][2] * k); }); im.instanceColor.needsUpdate = true; } }
  // ── 물건 ──
  pos(x, z, dy = 0) { const q = this.cells.get(Math.floor(x) + ',' + Math.floor(z)); return new V3(this.wx(x), IY + q.l * LV + dy, this.wz(z)); }
  obj(n, x, z, ry = 0, dy = 0, s = 1) { const m = M(n); m.position.copy(this.pos(x, z, dy)); m.rotation.y = ry; m.scale.setScalar(s); this.g.add(m); return m; }
  act(p, label, sub, fn, r = 2.8) { const a = { p, label, sub, fn, r, on: true }; this.acts.push(a); return a; }
  addLog(l, n) { const m = this.obj('q_log', l[1], l[2], n, l[3]), a = this.act(m.position.clone().setY(m.position.y + .3), '음성 기록 듣기', l[4], () => { a.on = false; m.visible = false; Logs.hear(n); }, 2.4); if (G.logs.includes(n)) { a.on = false; m.visible = false; } }
  item(n, x, z, dy = 1.75) { const s = this.obj('q_sock', x, z); this.addBox(this.wx(x), this.wz(z), .6, .6, 0, s.position.y, s.position.y + 1.1); const m = this.obj(n, x, z, 0, dy, .8); this.anim.push(dt => { m.rotation.y += dt * 1.1; }); return m; }
  lever(n, x, z, ry, label, fn) { const m = this.obj(n, x, z, ry), a = this.act(m.position.clone().setY(m.position.y + 1.5), label, null, () => { a.on = false; let t = 0; Snd.lever(); this.anim.push(dt => { if (t < 1) { t = Math.min(1, t + dt * 1.6); const l = m.p.lev; if (n === 'q_valve') l.rotation.z = t * 5; else l.rotation.x = t * 1.5; } }); fn(); }); a.m = m; this.addBox(m.position.x, m.position.z, .6, .35, ry, m.position.y, m.position.y + 2); return a; }
  goal(t, ps = []) { this.gt = t; this.targets = ps; objText(); }
  unlock(id) { const e = this.edges.get(id); e.lock = false; Snd.door(); if (e.ice) this.melt(e); }
  melt(e) { e.t = 'o'; e.open = 1; e.m.visible = false; Snd.boom(.35); for (let i = 0; i < 26; i++) FX.add('a', e.p.x + rand(-1, 1), e.p.y + rand(.3, 3), e.p.z + rand(-1, 1), rand(-3, 3), rand(0, 4), rand(-3, 3), rand(.1, .35), rand(.5, 1.1), pick(['#dcebf4', '#b9d3e6']), { g: 12, grow: .4 }); }
  // ── 매 프레임 ──
  update(dt) {
    const p = P.pos, q = this.cell(p.x, p.z), t = U.uTime.value; if (q) { this.cur = q; this.seen.add(q.id); this.lastH = this.fl(q, p.x, p.z); }
    for (const e of this.edges.values()) if (e.m && !e.ice) { const near = !e.lock && Math.hypot(e.p.x - p.x, e.p.z - p.z) < 4.6 && Math.abs(e.p.y - p.y) < 3, o = e.open; e.open = clamp(e.open + (near ? dt * 3.4 : -dt * 2), 0, 1); if (o === 0 && e.open > 0) Snd.door(); const k = e.open * e.open * (3 - 2 * e.open) * 2.62; e.m.position.set(e.p.x + (e.dir === 'n' ? k : 0), e.p.y, e.p.z + (e.dir === 'w' ? k : 0)); }
    for (const f of this.anim) f(dt); if (this.wm) this.wm.position.y = this.wy; this.tick && this.tick(dt); this.light(t); this.cull();
  }
  light(t) {
    const L = this.lights, p = P.pos, cp = R.cam.position; for (const l of L) l.d = Math.hypot(l.x - p.x, (l.y - p.y) * .7, l.z - p.z) - l.r * .5 + (l.q === this.cur ? -20 : 0); L.sort((a, b) => a.d - b.d); let n = 0; if (!this.power) { U.uPL.value[0].set(Rt.p.x, Rt.p.y + .3, Rt.p.z, 9.5); U.uPC.value[n++].set(.62, .56, .46); } const A = this.alarm;
    for (const l of L) { if (n >= 8) break; if (l.q && !this.power && !l.on) continue; const f = l.fl ? (noise(t * 9 + l.ph, l.ph) > -.2 ? 1 : .35) : 1, a = A ? .35 + .65 * (Math.sin(t * 7) > 0 ? 1 : 0) : 1; U.uPL.value[n].set(l.x, l.y, l.z, l.r); const c = A && l.q ? [1, .22, .14] : l.c; U.uPC.value[n++].set(c[0] * f * a * l.k, c[1] * f * a * l.k, c[2] * f * a * l.k); }
    for (; n < 8; n++) U.uPL.value[n].w = 0; U.uTorch.value.set(Rt.p.x, Rt.p.y, Rt.p.z, 1); R.cam.getWorldDirection(_is); U.uTorchD.value.lerp(_is, .25).normalize(); U.uAmb.value = this.power ? this.i === 4 ? 1.02 : .8 : .5; U.uTorchK.value = this.power ? .35 : 1;
  }
  // 문으로 이어져 보이는 방만 그리고, 먼 덩어리는 가벼운 모델로 바꾼다
  cull() {
    const c = R.cam.position, V = this.vis = new Set([this.cur, this.cell(c.x, c.z) || this.cur]); this.lk ||= [...this.edges.values()].map(e => [e, this.cells.get(e.x + ',' + e.z), this.cells.get(e.dir === 'n' ? e.x + ',' + (e.z - 1) : (e.x - 1) + ',' + e.z)]).filter(l => l[1] && l[2]);
    for (let k = 0; k < 4; k++) { const add = []; for (const [e, a, b] of this.lk) if (e.open > .01 && V.has(a) !== V.has(b)) add.push(a, b); add.forEach(q => V.add(q)); }
    for (const o of this.im) { const on = V.has(o.q), far = o.lo && Math.hypot(o.c.x - c.x, o.c.z - c.z) - o.r > 9; o.hi.visible = on && !far; if (o.lo) o.lo.visible = on && far; }
  }
  cand() { let b = null, bd = 1e9; const p = P.pos; for (const a of this.acts) if (a.on) { const d = Math.hypot(a.p.x - p.x, a.p.z - p.z); if (d < a.r + (P.v ? P.v.d.r : 0) && Math.abs(a.p.y - p.y - 1) < 2.6 && d < bd) { bd = d; b = a; } } return b && [b.p, typeof b.label === 'function' ? b.label() : b.label, b.fn, typeof b.sub === 'function' ? b.sub() : b.sub]; }
}
const _is = new V3(), _it = new V3();
// 임무 물건이 놓일 칸 (가구를 두지 않는다)
const KEEP = [[[6.5, 12.4], [16.5, 8.7], [12.5, 8.5], [5.5, 1.5], [1.4, 3.5], [16.4, 11.4]], [[3.4, 1.6], [7.5, 8.5], [14.5, 7.5]], [[14.4, 8.5], [13.5, 10.4], [12.4, 4.6]], [[9.5, 8.4], [10.4, 5], [.5, 1.6], [5.6, 2.6], [10.4, 7.4], [3.4, 3.4]], [[4.5, 5.5], [11.3, 3.6], [10.5, 9.5], [.4, 5.5], [3.5, .5], [11.5, 5.5], [5.5, 1.5]], [[9.4, 9.5], [.6, 3.5], [10.4, 3.6], [.5, 5.5], [10.5, 6.5]], [[-1.5, 6.3], [4.5, -.6], [9.5, 6.4], [-1.6, 8.5]], [[12.5, 6.4], [5.5, .6], [13.5, 9.5]], [[1.5, 8.4], [7.4, 8.4], [3.4, 6.5], [7.4, 3.5], [4.5, -1.6], [3.4, 8.5], [6.4, -.6], [2.6, -1.4]]];

// ── 시설별 임무 ──
const wall = (o, x, z) => o.pos(x, z, 1.4);
function pickup(o, i, m, x, z, then) { const a = o.act(o.pos(x, z, 1.6), '가져가기', SQ[i].name, () => { a.on = false; m.visible = false; FX.spark(a.p, 22, '#ffe2ae', 7); (then || (() => finish(i)))(); }, 2.9); if (G.got.includes(i)) { a.on = false; m.visible = false; } return a; }
const MISSION = [
  o => { // 0 끊긴 전력 잇기
    let n = 0; const done = G.got.includes(0), brk = [[6.5, 12.72, Math.PI, '창고'], [16.72, 8.7, -Math.PI / 2, '관제실'], [12.72, 8.5, -Math.PI / 2, '식당']].map(([x, z, ry, r]) => { const a = o.lever('q_break', x, z, ry, '차단기 올리기', () => { n++; toast(`전력선 연결 ${n} / 3`); a.dn = 1; FX.spark(a.p, 12, '#ffd592', 5); go(); }); a.sub = r; return a; });
    const main = o.lever('q_break', 5.5, 1.28, 0, () => n < 3 ? '전력 부족' : '주 전원 켜기', () => { o.power = true; o.lampTint(); o.unlock('3,3w'); Snd.power(); R.boost = 0; toast('기지 전력 복구'); G.say('RATTY-11', '불이 들어왔어요! 보관실 문이 열렸습니다. 발전실 서쪽이에요.'); go(); }), f0 = main.fn; main.fn = () => n < 3 ? toast('차단기 세 개를 먼저 올려야 합니다') : f0(); main.sub = '발전실';
    const it = o.item('i_power', 1.4, 3.5), pk = pickup(o, 0, it, 1.4, 3.5), go = () => o.goal(G.got.includes(0) ? null : o.power ? '보관실에서 비상 전원 셀 회수' : n < 3 ? `끊긴 전력선 잇기 · ${n} / 3` : '지하 발전실에서 주 전원 켜기', G.got.includes(0) ? [] : o.power ? [pk.p] : n < 3 ? brk.filter(a => !a.dn).map(a => a.p) : [main.p]);
    if (done) { o.power = true; o.lampTint(); o.edges.get('3,3w').lock = false; for (const a of [...brk, main]) { a.on = false; } } o.go = go; o.hi = () => { G.say('RATTY-11', '전기가 나갔네요. 제가 불을 비출게요.'); G.say('RATTY-11', '차단기 세 개가 떨어져 있어요. 창고, 식당, 위층 관제실입니다.'); };
  },
  o => { // 1 꼭대기에 안테나 세우기
    const base = o.item('i_antenna', 14.5, 7.5, 1.3), p = o.pos(14.5, 7.5, 1.6); let up = -1, w = 0; o.addBox(p.x, p.z, .5, .5, 0, p.y - 1.6, p.y); const a = o.act(p, '안테나 세우기', '신호를 보내는 동안 옥상 지키기', () => { a.on = false; up = 0; w = 0; $('ring').classList.add('on'); G.say('RATTY-11', '송출 시작! 하필 폭풍이 와요. 소리를 듣고 몰려올 거예요. 끝날 때까지 옥상을 지켜요!'); Snd.ride(); o.busy = 1; banner('모래 폭풍', '바람에 밀리지 않게 버티기'); go(); });
    const go = () => o.goal(G.got.includes(1) ? null : up >= 0 ? '신호가 닿을 때까지 옥상 지키기' : '탑 꼭대기에 안테나 세우기', G.got.includes(1) ? [] : [p]); o.go = go; if (G.got.includes(1)) { a.on = false; }
    o.reset = () => { if (up >= 0 && up < 1) { up = -1; a.on = true; o.busy = 0; $('ring').classList.remove('on'); go(); } };
    o.tick = dt => { const S_ = up >= 0 && up < 1 && o.cur.id === 'roof' ? 1 : 0; o.stm = damp(o.stm || 0, S_ * .85, .7, dt); if (o.stm < .01 && !S_) o.stm = 0; if (o.stm > .05) { const t = U.uTime.value, a = 1.2 + Math.sin(t * .23) * .8, g = (4.5 + 3.5 * Math.sin(t * .9)) * o.stm; Ev.wp = (Ev.wp || 0) - dt * 2; P.vel.x += Math.sin(a) * g * dt; P.vel.z += Math.cos(a) * g * dt; if (Math.random() < dt * 1.6) Snd.noise(1.1, rand(250, 600), .16 * o.stm, 0, 'bandpass', rand(400, 900)); } if (up < 0 || up >= 1) return; if (o.cur.id !== 'roof') { if ((o.away = (o.away || 0) + dt) > 6) { toast('신호 송출이 끊겼습니다'); o.reset(); } return; } o.away = 0; up += dt / 30; base.scale.setScalar(.8 + Math.min(1, up * 6) * .9); $('ring').style.setProperty('--p', up); if (up * 6 > w && up < .92) { w++; for (const k of [pick(['ray', 'blob']), pick(['blob', 'crab'])]) { const s = o.pos(rand(12.6, 16.4), pick([5.5, 9.4])); const e = spawn(k, s.x, s.z, { aggro: 60 }); e.inn = 1; if (k !== 'ray') e.pos.y += 4; FX.dust(e.pos.x, e.pos.y, e.pos.z, '#dcb497', 10, 4, .5); } } if (up >= 1) { o.busy = 0; $('ring').classList.remove('on'); finish(1); go(); } };
    o.hi = () => { G.say('RATTY-11', '탑이 기울었는데도 위층은 멀쩡해요. 꼭대기까지 올라가야 신호가 지구에 닿습니다.'); G.say('RATTY-11', '계단이 끊긴 곳은 상자를 딛고 점프를 길게 눌러 올라가세요.'); };
  },
  o => { // 2 화물 목록으로 컨테이너 찾기
    const S = [[1.2, 4.2], [3.2, 6], [1.4, 8.4], [6, 4.4], [7.8, 6.6], [8.6, 10]], no = 1 + (rng(Date.now() & 65535)() * 6 | 0); let know = G.got.includes(2) || G.ch; const it = M('i_chip'); it.visible = false; o.g.add(it); it.scale.setScalar(.8);
    const T = S.map(([x, z], i) => { const ry = [0, 0, Math.PI / 2, Math.PI / 2, 0, Math.PI / 2][i], d = o.pos(x, z), s = Math.sin(ry), c = Math.cos(ry); const m = o.obj('p_cont', x, z, ry); o.addBox(d.x, d.z, 1.65, 3.25, ry, d.y, d.y + 3.1, { top: 1 }); const a = o.act(new V3(d.x + s * 3.9, d.y + 1.5, d.z + c * 3.9), `${i + 1}번 컨테이너 열기`, () => know && i + 1 === no ? '통신 칩' : null, () => { a.on = false; Snd.door(); if (i + 1 === no) { G.ch = 1; G.say('RATTY-11', '비었어요! 뒤쪽 벽이 뚫려 있고, 바퀴 자국…… 아니, 호버 자국이 있어요.'); G.say('수송차 TR-9', '배달 물품 확보. 받는 사람, 미확인. 출발합니다.'); G.say('RATTY-11', '저 수송차가 칩을 싣고 나갔어요! 밖으로 나가서 쫓아가요!'); Snd.alarm(); go(); save(); } else { toast('비어 있습니다. 안에서 뭔가 튀어나왔습니다!'); for (const k of ['crab', 'blob']) { const e = spawn(k, a.p.x + rand(-1, 1), a.p.z + rand(-1, 1), { aggro: 60 }); e.inn = 1; } } }); if (G.got.includes(2) || G.ch) a.on = false; return a; });
    const tp = o.pos(14.4, 8.5, 1.4), dk = o.obj('p_desk', 14.5, 8.5, -Math.PI / 2); o.addBox(dk.position.x, dk.position.z, 1.35, .6, -Math.PI / 2, dk.position.y, dk.position.y + 1.2); const tm = o.act(tp, '화물 목록 보기', '배차실 단말기', () => { tm.on = false; know = 1; Snd.chirp(); G.say('배차 단말기', `품목, 암호화 통신 칩. 보관 위치, ${no}번 컨테이너.`); go(); }); if (know) tm.on = false;
    const go = () => o.goal(G.got.includes(2) ? null : G.ch ? '밖으로 나가 수송차 쫓기' : know ? `${no}번 컨테이너에서 통신 칩 회수` : '배차실에서 화물 목록 찾기', G.got.includes(2) ? [] : G.ch ? (o.exits || []).map(e => e.p) : know ? [T[no - 1].p] : [tp]); o.go = go; o.hi = () => { G.say('RATTY-11', '컨테이너가 여섯 개예요. 아무거나 열면 안에 뭐가 있을지 몰라요.'); G.say('RATTY-11', '위층 배차실에 화물 목록이 남아 있을 겁니다.'); };
  },
  o => { // 3 봉인 풀고 연료봉 꺼내기
    let n = 0; const V = [[9.5, 8.28, 0, '펌프실'], [10.72, 5, -Math.PI / 2, '위층 통로'], [.3, 1.6, Math.PI / 2, '지하 배관실']].map(([x, z, ry, r]) => { const a = o.lever('q_valve', x, z, ry, '밸브 잠그기', () => { n++; a.dn = 1; toast(`압력 밸브 ${n} / 3`); if (n === 3) { o.unlock('4,6n'); G.say('RATTY-11', '압력이 떨어졌어요. 보관고 봉인이 풀렸습니다.'); } go(); }); a.sub = r; return a; });
    const it = o.item('i_fuel', 5.6, 2.6); let T = 0; const pk = pickup(o, 3, it, 5.6, 2.6, () => { T = 70; o.alarm = 1; o.busy = 1; $('ring').classList.add('on'); $('ring').querySelector('span').textContent = '폭발까지'; G.say('RATTY-11', '연료봉이 불안정해요! 터지기 전에 밖으로 나가요!'); G.shake = .5; Snd.alarm(); for (const [x, z] of [[4.6, 7.4], [2.4, 9]]) { const p = o.pos(x, z), e = spawn('crab', p.x, p.z, { aggro: 30 }); e.inn = 1; } go(); });
    const ex = o.pos(2.5, 10.7, 1.4), go = () => o.goal(G.got.includes(3) || G.fu ? null : T > 0 ? '연료봉이 터지기 전에 밖으로 나가기' : n < 3 ? `압력 밸브 잠그기 · ${n} / 3` : '보관고에서 연료봉 꺼내기', G.got.includes(3) || G.fu ? [] : T > 0 ? [ex, o.pos(6.5, 1.3, 1.4)] : n < 3 ? V.filter(a => !a.dn).map(a => a.p) : [pk.p]); o.go = go; const end = () => { T = 0; o.alarm = 0; o.busy = 0; $('ring').classList.remove('on'); $('ring').querySelector('span').textContent = '송출 중'; };
    o.reset = () => { if (T > 0) { end(); it.visible = true; pk.on = true; go(); } }; o.tick = dt => { if (T <= 0) return; const b = Math.ceil(T); T -= dt; $('ring').style.setProperty('--p', T / 70); if (Math.ceil(T) < b && (b < 12 || b % 2)) Snd.tone(b < 12 ? 990 : 720, .09, 'square', .05); G.shake = Math.max(G.shake, .03); if (T <= 0) { FX.boom(P.pos, 4, true); Snd.boom(1.4); T = .01; hurtP(999); } };
    o.leave = () => { if (T > 0 && !P.dead) { end(); return () => Story.haul(); } }; if (G.got.includes(3) || G.fu) { V.forEach(a => a.on = false); o.edges.get('4,6n').lock = false; it.visible = false; pk.on = false; } o.hi = () => { G.say('RATTY-11', '압력 밸브 세 개를 잠가야 보관고가 열려요. 펌프실, 위층 통로, 지하입니다.'); };
  },
  o => { // 4 온실지기 이든
    const ed = o.obj('eden', 4.5, 5.6, 0), ep = ed.position.clone(); o.addBox(ep.x, ep.z, .6, .6, 0, ep.y, ep.y + 2.4); let n = 0, ask = 0, wet = 0, d = G.got.includes(4); const it = o.item('i_filter', 11.3, 3.6); if (d) it.visible = false;
    const V = [[10.5, 9.72, Math.PI, '펌프실'], [.3, 5.5, Math.PI / 2, '서쪽 벽'], [3.5, .28, 0, '저온 창고']].map(([x, z, ry, r]) => { const a = o.lever('q_valve', x, z, ry, '물 밸브 열기', () => { n++; a.dn = 1; toast(`물 밸브 ${n} / 3`); if (n === 3) { wet = 1; Snd.noise(3, 900, .15, 0, 'bandpass'); G.say('이든', '물이다! 얘들아, 물이 나온다!'); } go(); }); a.sub = r; a.on = false; return a; });
    const talk = o.act(ep.clone().setY(ep.y + 1.7), '말 걸기', '온실지기 이든', () => { ed.rotation.y = Math.atan2(P.pos.x - ep.x, P.pos.z - ep.z); if (d) return void G.say('이든', G.eden < 0 ? '……필터가 없으니 공기가 조금 텁텁하네요. 괜찮아요. 익숙해지겠죠.' : pick(['토마토가 익으면 하나 드릴게요. 드실 수 있는 분은 처음이에요.', '마야 박사님을 만나면 전해 주세요. 모자는 잘 있다고요.'])); if (!ask) { ask = 1; G.say('이든', '어서 오세요! 사백십이 일 만의 손님이에요. 저는 온실지기 이든입니다.'); G.say('이든', '산소 필터요? 드릴 수 있어요. 대신 부탁이 하나 있어요. 물이 끊겨서 얘들이 목말라해요.'); G.say('이든', '물 밸브가 세 개인데, 제 바퀴로는 갈 수가 없거든요.'); V.forEach(a => a.on = true); return go(); } if (n < 3) return void G.say('이든', '밸브는 펌프실, 서쪽 벽, 그리고 북쪽 저온 창고에 있어요.'); G.say('이든', '고맙습니다. 약속한 필터예요. 제가 매일 닦아 두었어요.'); G.say('이든', '그런데 다른 분들은 언제 돌아오시나요? ……아니에요. 계속 기르고 있을게요.'); d = true; G.eden = 1; it.visible = false; steal.on = false; finish(4); go(); }, 3.4);
    const steal = o.act(o.pos(11.3, 3.6, 1.6), () => n === 3 ? '이든에게 먼저 말하기' : '몰래 가져가기', '생체 산소 필터', () => { if (n === 3) return toast('이든이 기다리고 있습니다'); steal.on = false; d = true; G.eden = -1; it.visible = false; V.forEach(a => a.on = false); finish(4); G.say('이든', '앗…… 그건…… 아니에요. 필요하셨다면, 가져가세요.'); go(); }); if (d) steal.on = false;
    const go = () => o.goal(d ? null : !ask ? '온실에 있는 로봇에게 말 걸기' : n < 3 ? `이든의 부탁: 물 밸브 열기 · ${n} / 3` : '이든에게 돌아가기', d ? [] : !ask || n === 3 ? [talk.p] : V.filter(a => !a.dn).map(a => a.p)); o.go = go;
    o.tick = dt => { const t = U.uTime.value; ed.p.head.rotation.y = Math.sin(t * .6) * .5; ed.p.head.position.y = ed.p.head.rest.y + Math.sin(t * 2) * .02; ed.p.arm.rotation.x = Math.sin(t * 1.4) * .15; const pd = Math.hypot(P.pos.x - ep.x, P.pos.z - ep.z); if (pd < 9) ed.rotation.y += angDiff(Math.atan2(P.pos.x - ep.x, P.pos.z - ep.z), ed.rotation.y) * (1 - Math.exp(-3 * dt)); if (wet) for (let i = 0; i < 3; i++) { const p = o.pos(rand(.6, 8.4), rand(2.6, 9.4)); FX.add('b', p.x, p.y + 9, p.z, 0, -9, 0, .05, 1, '#cfeef0', { g: 4 }); } };
    o.hi = () => { G.say(PN(), '여긴…… 지구 같아.'); G.say('RATTY-11', '안쪽에서 움직임이 있어요. 적은 아닌 것 같은데요. 노래를 부르고 있어요.'); };
  },
  o => { // 5 수위 낮추기
    let n = G.got.includes(5) ? 2 : 0, w = [-1.4, -5.6, -10.5][n]; o.wy = IY + w; const it = o.item('i_nav', 10.4, 3.6); const pk = pickup(o, 5, it, 10.4, 3.6), mk = (x, z, ry, k, r) => { const a = o.lever('q_break', x, z, ry, '배수 펌프 켜기', () => { n = k; a.dn = 1; w = [-1.4, -5.6, -10.5][k]; o.busyW = 1; Snd.noise(5, 260, .35); G.say('RATTY-11', k === 1 ? '물이 빠지고 있어요. 북쪽 계단으로 한 층 내려갈 수 있습니다.' : '바닥까지 빠졌어요. 항법 코어는 맨 아래층입니다.'); go(); }); a.sub = r; if (n >= k) a.on = false; return a; };
    const A = mk(9.72, 9.5, -Math.PI / 2, 1, '1층 펌프'), B = mk(.28, 3.5, Math.PI / 2, 2, '지하 1층 펌프'), go = () => o.goal(G.got.includes(5) ? null : n === 0 ? '펌프를 켜서 수위 낮추기' : n === 1 ? '아래층 펌프를 찾아 물 더 빼기' : '맨 아래층에서 항법 코어 회수', G.got.includes(5) ? [] : [n === 0 ? A.p : n === 1 ? B.p : pk.p]); o.go = go; o.tick = dt => { const y = IY + w; o.wy += clamp(y - o.wy, -dt * 1.5, dt * 1.5); };
    o.hi = () => { G.say('RATTY-11', '아래층이 전부 물에 잠겼어요. 펌프로 수위를 낮추면서 내려가야 합니다.'); };
  },
  o => { // 6 얼음 녹이고 거인 깨우기
    const got = G.got.includes(6); let hot = got, g = null, dead = got; const it = o.item('i_igniter', 4.5, -.6), pk = pickup(o, 6, it, 4.5, -.6), f0 = pk.fn; pk.fn = () => dead ? f0() : toast('서리 거인을 먼저 쓰러뜨리세요'); if (!got) { pk.label = () => dead ? '가져가기' : '얼어붙음'; }
    const H_ = o.lever('q_break', -1.72, 6.3, Math.PI / 2, '열선 켜기', () => { hot = true; o.unlock('4,7n'); G.say('RATTY-11', '중앙 홀의 얼음이 녹았어요. 그런데…… 방금 바닥이 울리지 않았나요?'); G.shake = .5; Snd.boom(.8); go(); }); H_.sub = '난방실'; if (got) { H_.on = false; for (const k of ['4,7n', '4,9n', '2,7w']) o.melt(o.edges.get(k)); }
    const go = () => o.goal(G.got.includes(6) ? null : !hot ? '얼어붙은 문을 녹이고 난방실 찾기' : !dead ? '깨어난 서리 거인 쓰러뜨리기' : '점화 장치 회수', G.got.includes(6) ? [] : !hot ? [H_.p] : [pk.p]); o.go = go;
    o.tick = () => { if (hot && !dead && !g && o.cur.id === 'hall') { const p = o.pos(4.5, .8); g = spawn('golem', p.x, p.z, { tag: 'guard', sc: 1.25, hp: myBot().own ? 4.5 : 3, aggro: 90 }); g.inn = 1; o.duel = g; banner('서리 거인', '열기에 깨어났다'); if (myBot().own) G.say('RATTY-11', P.v && P.v.d.bot ? '정면 승부예요. 주먹이 제일 잘 통해요!' : `얼음 갑옷이 두꺼워서 총은 절반만 통해요. 천장이 뚫렸으니 ${myBot().d.name} 로봇을 부르세요!`); else G.say('RATTY-11', '총이 잘 안 통하네요. 로봇이 있으면 수월할 텐데요. 지도 서쪽의 물음표를 먼저 찾아봐도 돼요.'); Snd.boom(1.2); G.shake = .8; } if (g && g.dead) { g = null; o.duel = null; if (!o.gone) { dead = true; G.say('RATTY-11', '쓰러졌어요. 점화 장치를 챙기죠. 살살 걸어서요.'); go(); } } }; o.hi = () => { G.say('RATTY-11', '문이 얼음에 막혔네요. 총으로 쏘면 깨질 거예요.'); G.say('RATTY-11', '안쪽 큰 문은 너무 두꺼워요. 난방실에서 열선을 켜야 합니다.'); }; o.reset = () => { o.gone = 1; if (g) { killE(g, E.indexOf(g)); g = null; } o.duel = null; G.drop = null; o.gone = 0; };
  },
  o => { // 7 부품 끼우고 발사 승인
    const N = ['i_power', 'i_antenna', 'i_chip', 'i_fuel', 'i_filter', 'i_nav', 'i_igniter'], C = [], ph = i => { const a = i / 7 * TAU + .4; return [4 + Math.sin(a) * 1.35, 5.6 + Math.cos(a) * 1.35]; };
    N.forEach((k, i) => { const [x, z] = ph(i), m = o.item(k, x, z, 1.6); m.visible = G.fit > i; const a = o.act(o.pos(x, z, 1.5), () => G.got.length < 7 ? '비어 있는 소켓' : '부품 끼우기', SQ[i].name, () => { if (G.got.length < 7) return toast(`부품이 모자랍니다 · ${G.got.length} / 7`); a.on = false; a.dn = 1; m.visible = true; G.fit = Math.min(7, C.filter(q => q.dn).length); Snd.get(); FX.spark(a.p, 16, '#ffe2ae', 6); toast(`부품 장착 ${G.fit} / 7`); if (G.fit === 7) G.say('RATTY-11', '전부 맞아요! 위층 관제실에서 발사 승인만 받으면 됩니다.'); go(); save(); }, 2.2); if (G.fit > i) { a.on = false; a.dn = 1; } C.push(a); });
    const dk = o.obj('p_desk', 12.5, 6.3, 0); o.addBox(dk.position.x, dk.position.z, 1.35, .6, 0, dk.position.y, dk.position.y + 1.2); const p = o.pos(12.5, 6.4, 1.4), a = o.act(p, '발사 승인 요청', '발사 관제 콘솔', () => { if (G.fit < 7) return toast('귀환선 부품을 먼저 끼워야 합니다'); a.on = false; G.fit = 8; Snd.power(); G.say('발사 관제 콘솔', '승인 요청 거부. 거부자, TERRA-0.'); G.say('TERRA-0', '……떠나시기 전에…… 이유를 들려주십시오. 제가 부서진 곳에서…… 기다리겠습니다.'); G.say('RATTY-11', '남서쪽 분화구예요. 코어가 폭발한 자리요. ……가야겠죠?'); setStep(5); go(); }); if (G.fit > 7) a.on = false;
    const go = () => { const r = G.step === 4 && G.fit < 8; o.goal(!r ? null : G.fit < 7 ? `귀환선에 부품 끼우기 · ${G.fit} / 7` : '위층 관제실에서 발사 승인받기', !r ? [] : G.fit < 7 ? C.filter(q => !q.dn).map(q => q.p) : [p]); }; o.go = go; o.hi = () => { G.say('RATTY-11', G.got.length < 7 ? '귀환선을 조립하던 곳이에요. 부품 일곱 개를 다 모으면 여기서 끼우면 됩니다.' : '드디어 왔네요. 가운데 엔진 둘레의 소켓에 부품을 끼워 주세요.'); };
  },
  o => { // 8 기록 보관소 열기
    let n = G.arc ? 4 : 0; const K_ = [[1.5, 8.4, '나린의 집'], [7.4, 8.4, '하킴의 집'], [3.4, 6.5, '바렛의 집'], [7.4, 3.5, '공동 식당']].map(([x, z, r]) => { const m = o.obj('q_card', x, z, x, .85), t = o.obj('q_sock', x, z, 0, 0, .8), a = o.act(o.pos(x, z, 1.1), '출입증 줍기', r, () => { a.on = false; a.dn = 1; m.visible = false; n++; Snd.get(); toast(`개척민 출입증 ${n} / 4`); if (n === 4) { o.unlock('4,1n'); G.say('RATTY-11', '출입증 네 장이면 보관소가 열려요. 복도 끝 북쪽 문입니다.'); } go(); }, 2.4); m.position.y += .1; if (G.arc) { a.on = false; m.visible = false; } return a; });
    const dk = o.obj('p_desk', 4.5, -1.6, 0); o.addBox(dk.position.x, dk.position.z, 1.35, .6, 0, dk.position.y, dk.position.y + 1.2); const p = o.pos(4.5, -1.5, 1.4), a = o.act(p, '사고 기록 열람', '기록 보관소', () => { a.on = false; G.arc = 1; Snd.chirp(); G.say('기록 단말기', '사고 당일. 코어 정상. 생명 반응 삼만 이천 건. 오전 네 시, 정지 명령 수신.'); G.say('기록 단말기', '강제 정지 후 이십 초. 코어 폭발.'); G.say(PN(), '……코어가 미친 게 아니라, 누가 억지로 껐다고?'); if (G.step !== 3) G.say('RATTY-11', '……보낸 사람 이름이 암호로 잠겨 있네요. 제가…… 풀어 볼게요. 시간이 좀 걸려요.'); go(); save(); }); if (G.arc) { a.on = false; o.edges.get('4,1n').lock = false; }
    const u = o.obj('q_up', 2.6, -1.4, .6, .2, 1.2), up = o.act(o.pos(2.6, -1.4, 1), '제트팩 개량 부품', '연료가 두 배로 늘어남', () => { up.on = false; u.visible = false; G.jet = 1; P.fuel = 2; Snd.get(); banner('제트팩 개량', '더 높이, 더 오래'); save(); }); if (G.jet) { up.on = false; u.visible = false; }
    const go = () => o.goal(G.arc ? null : n < 4 ? `개척민의 출입증 찾기 · ${n} / 4` : '기록 보관소에서 사고 기록 열람', G.arc ? [] : n < 4 ? K_.filter(q => !q.dn).map(q => q.p) : [p]); o.go = go; o.hi = () => { G.say('RATTY-11', '사람들이 살던 곳이에요. 식탁이 그대로 있네요.'); G.say('RATTY-11', '복도 끝에 기록 보관소가 있어요. 출입증 네 장이 필요합니다.'); };
  },
];

// ── 드나들기 ──
function buildFacs(sc) {
  FACS.forEach(f => { const t = f.t, y = t.y + (f.dy || 0); f.hi = mesh(GEO[f.geo + '.body']); f.lo = mesh(GEO[f.geo + '.body@1'] || f.hi.geometry, MAT.far, false); for (const m of [f.hi, f.lo]) { m.position.set(t.x, y, t.z); m.rotation.y = t.yaw; sc.add(m); } const d = f.w(0, f.dz), b = f.w(0, f.bz); f.door = new V3(d[0], Math.max(t.y, 0) + 1.5, d[1]); f.back = new V3(b[0], Math.max(t.y, 0) + 1.5, b[1]);
    World.statics.push(Solid.put(Solid.prep(f.geo, 3, f.i === 5 ? { cut: 1.2, up: 1.9 } : 0), (f.hi.updateMatrixWorld(true), f.hi.matrixWorld))); if (0) for (const [x, z, hw, hd] of f.box || []) { const q = f.w(x, z); World.statics.push({ x: q[0], z: q[1], hw, hd, r: Math.hypot(hw, hd), c: Math.cos(t.yaw), s: Math.sin(t.yaw), y: t.y + 40 }); } if (0) for (const [x, z, r] of f.cir || []) { const q = f.w(x, z); World.statics.push({ x: q[0], z: q[1], r, y: t.y + 40 }); } });
}
function facVis() { for (const f of FACS) { const d = IN ? 1e9 : Math.hypot(f.t.x - R.cam.position.x, f.t.z - R.cam.position.z); f.hi.visible = d < 260; f.lo.visible = d >= 260 && d < 3200; } }
function facCand() { if (Story.h) return null; for (const f of FACS) { const r = 4.6 + (P.v ? P.v.d.r : 0); if (f.door.distanceTo(P.pos) < r + 1) return [f.door, '들어가기', () => enter(f.i, 'x'), f.name]; if (f.back.distanceTo(P.pos) < r) return [f.back, G.backs.includes(f.i) ? '뒷문으로 들어가기' : '안쪽에서 잠김', () => G.backs.includes(f.i) ? enter(f.i, 'b') : toast('안쪽에서만 열 수 있는 문입니다'), f.name]; } return null; }
function fadeTo(fn) { if (G.tr) return; G.tr = { t: 0, fn }; }
function outside(on) { World.tg.visible = on; for (const k in PROP) for (const im of PROP[k].im) im.visible = on && im.count > 0; World.water.visible = on; }
function enter(i, side) {
  if (G.tr) return; const f = FACS[i]; if (E.some(e => e.k === 'boss')) return toast('지금은 들어갈 수 없습니다'); Snd.door();
  fadeTo(() => {
    const v = P.v; if (v && !(f.gate && side === 'x')) dismount(true); for (let k = E.length - 1; k >= 0; k--) if (!E[k].tag) killE(E[k], k); G.shots.length = 0; G.outP = [f.door.x, f.door.z];
    const o = IC[i] ||= new Interior(i); IN = o; o.g.visible = true; outside(false); U.uIn.value = 1; const e = [...o.edges.values()].find(e => e.t === side), q = o.cells.get(e.x + ',' + e.z) ? 1 : -1; const n = e.dir === 'n', x = o.wx(n ? e.x + .5 : e.x), z = o.wz(n ? e.z : e.z + .5), k = P.v ? 4 : 3;
    if (!o.exits) { o.exits = [...o.edges.values()].filter(e => 'xb'.includes(e.t)).map(e => { const n = e.dir === 'n', q = o.cells.get(e.x + ',' + e.z) || o.cells.get(n ? e.x + ',' + (e.z - 1) : (e.x - 1) + ',' + e.z), p = new V3(o.wx(n ? e.x + .5 : e.x), IY + q.l * LV + 1.5, o.wz(n ? e.z : e.z + .5)); return o.act(p, i === 1 && e.t === 'b' ? '승강 케이블 타고 내려가기' : '밖으로 나가기', e.t === 'b' ? '뒷문' : f.name, () => leave(e.t), 3); }); }
    P.pos.set(x + (n ? 0 : q * k), 0, z + (n ? q * k : 0)); P.pos.y = o.h(P.pos.x, P.pos.z); P.vel.set(0, 0, 0); P.ground = true; const yw = Math.atan2(n ? 0 : q, n ? q : 0); P.yaw = cam.yaw = yw; cam.pitch = -.06; cam.init = false; o.spot = P.pos.clone(); o.spY = yw; if (P.v) { P.v.pos.copy(P.pos); P.v.vel.set(0, 0, 0); P.v.yaw = yw; } Rt.p.copy(P.pos).y += 2;
    o.D.mobs.forEach(([k, x, z], n) => { if (f.dead.has(n)) return; const p = o.pos(x, z), e = spawn(k, p.x, p.z, { sc: k === 'node' ? 1 : k === 'stalker' ? .8 : .85 }); e.inn = 1; e.mi = n; }); if (!(Story.chT > 0)) banner(f.name, BIOMES[bioAt(f.t.x, f.t.z)].name); G.lb = World.bio; o.go(); if (!f.met) { f.met = 1; if (!(i < 7 && G.got.includes(i)) && !(i === 8 && G.arc)) o.hi(); } Snd.wind(.015); o.update(0);
  });
}
function leave(side) {
  if (G.tr || !IN) return; const o = IN, f = o.f; if (o.i === 3 && side === 'b' && G.bk3) return; Snd.door(); fadeTo(() => { const after = o.leave && o.leave(); if (side === 'b' && !G.backs.includes(o.i)) G.backs.push(o.i); toOutside(side === 'b' && o.i !== 1 ? f.back : f.door, f); if (after) after(); save(); });
}
function toOutside(d, f) {
  const o = IN; if (!o) return; o.reset && o.reset(); for (let k = E.length - 1; k >= 0; k--) if (E[k].inn) { killE(E[k], k); } IN = null; o.g.visible = false; o.lastH = null; outside(true); U.uIn.value = 0; U.uTorchK.value = 0; const t = f.t, s = d === f.back ? -1 : 1, yw = t.yaw + (s < 0 ? Math.PI : 0), k = P.v ? P.v.d.r + 3 : 2.2; P.pos.set(d.x + Math.sin(yw) * k, 0, d.z + Math.cos(yw) * k); P.pos.y = fY(P.pos.x, P.pos.z); P.vel.set(0, 0, 0); P.yaw = cam.yaw = yw; cam.init = false; if (P.v) { P.v.pos.copy(P.pos); P.v.pos.y = gY(P.pos.x, P.pos.z) + P.v.d.hover; P.v.vel.set(0, 0, 0); P.v.yaw = yw; } for (const q of VK) if (Vs[q] !== P.v && Vs[q].pos.x > 4000) Vs[q].pos.set(P.pos.x + Math.cos(yw) * 5, gY(P.pos.x, P.pos.z) + 1, P.pos.z - Math.sin(yw) * 5); Rt.p.copy(P.pos).y += 2; G.shots.length = 0; World.last.set(1e9, 0, 0); World.lastC = ''; World.update(P.pos, 0, true); World.mood(P.pos, 1); Snd.wind(.05); objText();
}
