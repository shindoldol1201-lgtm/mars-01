// audio.js : WebAudio 로 합성하는 효과음 (로봇 발소리와 바이크·자동차 엔진은 녹음 파일: wav.js) + 앰비언트 음악
const Snd = {
  on: true, init() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.m = c.createGain(); this.m.gain.value = this.on ? .5 : 0; const cp = c.createDynamicsCompressor(); this.m.connect(cp).connect(c.destination);
    const L = c.sampleRate * 2, b = this.nb = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
    // 잔향
    const ir = c.createBuffer(2, c.sampleRate * 3, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3); } this.rv = c.createConvolver(); this.rv.buffer = ir; const rg = c.createGain(); rg.gain.value = .35; this.rv.connect(rg).connect(this.m);
    // 바람
    const w = c.createBufferSource(); w.buffer = b; w.loop = true; const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 380; wf.Q.value = .6; this.wg = c.createGain(); this.wg.gain.value = .05; w.connect(wf).connect(this.wg).connect(this.m); w.start(); this.wf = wf;
    // 호버 엔진
    this.eg = c.createGain(); this.eg.gain.value = 0; const ef = this.ef = c.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 400; this.eo = [1, 1.505, 2.01].map((r, i) => { const o = c.createOscillator(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = 60 * r; o._r = r; o.connect(ef); o.start(); return o; }); ef.connect(this.eg).connect(this.m);
    this.forge(c); this.nt = c.currentTime + .5; this.bar = 0; setInterval(() => this.music(), 400);
  },
  // 로봇 발소리: 녹음 파일. 다음 발을 디디면 앞 소리의 꼬리를 짧게 줄여 겹쳐 웅웅거리지 않게 한다
  forge(c) {
    const get = (k, f) => { const s = atob(WAV[k]), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); c.decodeAudioData(b.buffer, f, () => { }); }, B = this.bf = {}; this.lp = {};
    get('step', q => { this.sb = q; }); for (const k of ['rev', 'start', 'roar', 'fail', 'punch', 'voice']) get(k, q => { B[k] = q; });
    for (const k of ['loop', 'idle']) get(k, q => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = q; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.m); s.start(); this.lp[k] = { s, g }; });
    // 헬리콥터 날개: 낮은 바람 소리가 한 바퀴에 네 번 퍽퍽 끊긴다. 네 번이 조금씩 달라서 기계처럼 들리지 않는다
    { const R_ = c.sampleRate, n = Math.round(R_ * .36), b = c.createBuffer(1, n, R_), a = b.getChannelData(0); let l1 = 0, l2 = 0; for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { const u = i / n * 4, j = u | 0, f = u - j, e = Math.exp(-f * 5.5) * Math.min(1, f * 22) * [1, .86, .95, .8][j], w = Math.random() * 2 - 1; l1 += (w - l1) * .1; l2 += (l1 - l2) * .16; a[i] = (l2 * 5.5 + Math.sin(f * 2.9 * Math.PI * Math.exp(-f * .7)) * .4) * e + l1 * .16; }
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.m); s.start(); this.lp.chop = { s, g }; }
  },
  // 녹음 엔진: 탈것마다 [시동, 주행, 부스터, 음높이, 크기]. 시동과 부스터 소리가 나는 동안 주행음은 낮춘다
  EN: { bike: ['rev', 'loop', 'rev', 1, 1], car: ['start', 'idle', 'roar', 1.12, .9], pick: ['start', 'idle', 'roar', 1, 1], gex: ['start', 'idle', 'roar', .8, 1.15], tank: ['start', 'idle', 'roar', .7, 1.2], kope: ['start', 'chop', null, 1.3, 1.15] },
  once(k, r, v) { const c = this.c, b = this.bf[k]; if (!b) return 0; this.hush(.06); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(this.m); s.start(); this.ms = g; return b.duration / r; },
  // 로봇 음성: 녹음한 말을 음절로 잘라, 대사 길이만큼 다시 이어 말하는 것처럼 들려준다. 로봇마다 [높낮이, 크기]
  SY: [[.02, .28], [.3, .46], [.5, .66], [.7, .8], [.82, .95], [.97, 1.16], [1.19, 1.36], [1.38, 1.53], [1.58, 1.76], [1.78, 1.97], [2, 2.26], [2.3, 2.5], [2.5, 2.7]],
  VO: [[/^RATTY/, 1.5, .3], [/^TERRA/, .62, .55], [/^수송차/, .84, .42], [/PT-/, 1.2, .36], [/HL-/, .9, .4], [/CL-/, 1.32, .34], [/^모루/, .78, .42], [/^우체부/, 1.1, .38], [/^번개/, 1.26, .36], [/단말기|콘솔|방송|확성기|기록 장치/, 1, .36]],
  say(who, txt) {
    const c = this.c, b = this.bf && this.bf.voice, V = this.VO.find(q => q[0].test(who)); const wait = c && c.currentTime < this.vt; if (this.vg && !wait) this.vg.gain.setTargetAtTime(0, c.currentTime, .03); if (!V || !b) return false; if (wait) return true;
    const g = this.vg = c.createGain(), n = clamp(Math.round(txt.length / 3), 2, 10); g.gain.value = V[2]; g.connect(this.m); if (/^TERRA/.test(who)) g.connect(this.rv); let t = c.currentTime + .03, l = -1;
    for (let i = 0; i < n; i++) { let k; do k = Math.random() * this.SY.length | 0; while (k === l); l = k; const [a, z] = this.SY[k], r = V[1] * rand(.94, 1.06) * (i === n - 1 ? .92 : 1), d = (z - a) / r, s = c.createBufferSource(), e = c.createGain(); s.buffer = b; s.playbackRate.value = r; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .012); e.gain.setValueAtTime(1, t + d - .025); e.gain.linearRampToValueAtTime(0, t + d); s.connect(e).connect(g); s.start(t, a, z - a + .02); t += d + (Math.random() < .2 ? .07 : .01); } return true;
  },
  // 로봇에 올라타면 조종석에서 녹음 전체가 한 번 나온다
  board(big) { const c = this.c, b = this.bf && this.bf.voice; if (!b || c.currentTime < this.bw) return; this.bw = c.currentTime + 25; const s = c.createBufferSource(), g = c.createGain(), r = big ? .94 : 1.04; if (this.vg) this.vg.gain.setTargetAtTime(0, c.currentTime, .03); s.buffer = b; s.playbackRate.value = r; g.gain.value = .55; s.connect(g).connect(this.m); s.start(c.currentTime + .3); this.vg = g; this.vt = c.currentTime + .3 + b.duration / r; },
  hush(d) { if (this.ms) this.ms.gain.setTargetAtTime(0, this.c.currentTime, d); this.ms = null; },
  // 메뉴나 지도를 연 동안에는 엔진을 멈춘다
  still() { if (!this.c || !this.lp) return; this.hush(.05); for (const q in this.lp) this.lp[q].g.gain.setTargetAtTime(0, this.c.currentTime, .08); this.eg.gain.setTargetAtTime(0, this.c.currentTime, .1); },
  motor(k, sp, boost, dry) {
    const c = this.c, d = this.EN[k], t = c.currentTime; if (!d) k = null; if (k !== this.mk) { if (d) this.mw = t + this.once(d[0], d[3], .5 * d[4]) * .7; else this.hush(.08); this.mk = k; }
    else if (d) { if (dry && !this.md && k !== 'bike' && !(t < this.mf)) { this.mf = t + 6; this.mw = t + this.once('fail', d[3], .6) * .8; } else if (boost && !this.mb && G.energy > .3 && !(t < this.mw)) this.mw = t + this.once(d[2], d[3] * (k === 'bike' ? 1.12 : 1), .5 * d[4]) * .75; }
    this.mb = boost; this.md = dry; for (const q in this.lp) { const L = this.lp[q], on = d && d[1] === q; L.g.gain.setTargetAtTime(on ? (t < this.mw ? .07 : .13 + sp * .15) * d[4] : 0, t, on ? .25 : .12); if (on) L.s.playbackRate.setTargetAtTime((q === 'chop' ? (.62 + .3 * clamp(P.v?.rpm || 0, 0, 1) + sp * .1) / d[3] : q === 'loop' ? .55 + sp * .65 : .8 + sp * .7) * d[3] + (boost ? .14 : 0), t, .18); }
  },
  stomp(v = .8, r = 1, own) { const c = this.c; if (!c || !this.sb || v < .01) return; if (own && this.sg) this.sg.gain.setTargetAtTime(0, c.currentTime + .02, .09); const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.sb; s.playbackRate.value = r * rand(.97, 1.03); g.gain.value = v; s.connect(g).connect(this.m); s.start(); if (own) this.sg = g; },
  toggle() { this.on = !this.on; if (this.m) this.m.gain.value = this.on ? .5 : 0; return this.on; },
  music() { // 느린 패드 + 드문 아르페지오
    const c = this.c; if (!c || c.state !== 'running' || this.nt > c.currentTime + 2) return; const fight = window.G?.fight > 0; const P = [[45, 57, 60, 64, 71], [41, 53, 60, 64, 69], [48, 55, 59, 64, 67], [43, 55, 57, 62, 69]][this.bar++ % 4], D = fight ? 4 : 7, t = this.nt; this.nt += D;
    const hz = n => 440 * 2 ** ((n - 69) / 12);
    P.forEach((n, i) => { for (const dt of [-4, 5]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = hz(n); o.detune.value = dt; f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .022 : .05, t + D * .35); g.gain.linearRampToValueAtTime(0, t + D * 1.25); o.connect(f).connect(g); g.connect(this.m); g.connect(this.rv); o.start(t); o.stop(t + D * 1.3); } });
    const N = fight ? 16 : 6; for (let i = 0; i < N; i++) if (fight || Math.random() < .55) this.tone(hz(P[1 + (Math.random() * 4 | 0)] + 12), fight ? .18 : 1.4, 'sine', .035, t + i * D / N, 0, true);
    if (fight) for (let i = 0; i < 8; i++) this.noise(.12, i % 2 ? 1800 : 160, .12, t + i * D / 8);
  },
  tone(f, d, type = 'sine', v = .1, t, slide = 0, rv) { const c = this.c; if (!c) return; t = t || c.currentTime; const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.m); if (rv) g.connect(this.rv); o.start(t); o.stop(t + d); },
  noise(d, f, v, t, type = 'lowpass', to) { const c = this.c; if (!c) return; t = t || c.currentTime; const s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = this.nb; q.type = type; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q).connect(g); g.connect(this.m); g.connect(this.rv); s.start(t, Math.random()); s.stop(t + d); },
  shot(k) { if (k === 'blast') { this.tone(720, .12, 'square', .045, 0, .3); } else if (k === 'cannon') { this.noise(.5, 700, .5, 0, 'lowpass', 60); this.tone(120, .4, 'sine', .4, 0, .3); } else { this.noise(.3, 1600, .22, 0, 'lowpass', 200); this.tone(260, .18, 'triangle', .14, 0, .4); } },
  boom(v = 1) { this.noise(.9, 1100, .5 * v, 0, 'lowpass', 50); this.tone(95, .5, 'sine', .35 * v, 0, .3); },
  hit() { this.tone(180, .1, 'square', .06, 0, .5); }, hurt() { this.tone(140, .25, 'sawtooth', .12, 0, .5); this.noise(.15, 900, .2); },
  jump() { this.noise(.18, 700, .1, 0, 'bandpass', 1600); }, step() { this.noise(.07, 420, .05); },
  get() { [0, 4, 7, 12, 16].forEach((n, i) => this.tone(440 * 2 ** (n / 12), .7, 'triangle', .1, this.c && this.c.currentTime + i * .09, 0, true)); },
  ride() { [0, 7, 12].forEach((n, i) => this.tone(220 * 2 ** (n / 12), .3, 'triangle', .09, this.c && this.c.currentTime + i * .06, 0, true)); },
  chirp() { for (let i = 0; i < 4; i++) this.tone(rand(900, 2100), .07, 'sine', .035, this.c && this.c.currentTime + i * .07, rand(.7, 1.5)); },
  door() { this.noise(.45, 500, .22, 0, 'bandpass', 1500); this.tone(90, .3, 'triangle', .12, 0, 1.6); }, lever() { this.noise(.12, 1200, .3); this.tone(150, .18, 'square', .07, 0, .5); }, power() { this.tone(55, 1.8, 'sawtooth', .12, 0, 2); this.tone(110, 1.8, 'triangle', .12, 0, 2); this.noise(1.2, 300, .2); }, alarm() { for (let i = 0; i < 4; i++) this.tone(i % 2 ? 620 : 820, .35, 'square', .06, this.c && this.c.currentTime + i * .36); }, wind(v) { if (this.wg) this.wg.gain.setTargetAtTime(v, this.c.currentTime, .4); },
  ui() { this.tone(660, .08, 'triangle', .07); },
  engine(on, sp, boost, base = 60, k = null, dry) { if (!this.c) return; if (this.bf) this.motor(on ? k : null, Math.min(sp, 1.4), boost, dry); const t = this.c.currentTime; this.eg.gain.setTargetAtTime(on && !this.EN[k] ? .035 + sp * .05 : 0, t, .15); const f = base * (1 + sp * 1.1 + (boost ? .35 : 0)); this.eo.forEach(o => o.frequency.setTargetAtTime(f * o._r, t, .12)); this.ef.frequency.setTargetAtTime(260 + sp * 900, t, .15); this.wg.gain.setTargetAtTime(.04 + sp * .16, t, .3); this.wf.frequency.setTargetAtTime(340 + sp * 700, t, .3); }
};
