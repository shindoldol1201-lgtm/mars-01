// Mars-01 함께하기 중계 서버
// 같은 방에 있는 사람끼리 상태를 주고받게만 한다. 아무것도 저장하지 않고, 받은 내용을 해석하지도 않는다.
const http = require('http'), { createHash } = require('crypto'), { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 8787, ORIGINS = (process.env.ORIGINS || 'https://mars-01.onrender.com').split(',').map(s => s.trim());
const MAX_MSG = 8192, MAX_STATE = 8192, MAX_KEYS = 32, MAX_ROOM = 8, MAX_ALL = 240, MAX_IP = 12, RATE = 45, GRACE = 5000;
const rooms = new Map(), ips = new Map(); // 방 이름 -> Map(사람 -> {ws, st, tm})
let all = 0;
const server = http.createServer((q, r) => { r.writeHead(q.url.startsWith('/health') || q.url === '/' ? 200 : 404, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' }); r.end('ok'); });
const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MSG, perMessageDeflate: false });
const say = (ws, o) => { if (ws.readyState === 1 && ws.bufferedAmount < 1 << 20) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };
const tell = (room, me, o) => { const s = JSON.stringify(o); for (const [id, c] of room) if (id !== me && c.ws) say(c.ws, s); };
const deny = (sock, code, t) => { sock.end(`HTTP/1.1 ${code} ${t}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); };
server.on('upgrade', (q, sock, head) => {
  sock.on('error', () => { }); let u; try { u = new URL(q.url, 'http://x'); } catch { return deny(sock, 400, 'Bad Request'); }
  if (!ORIGINS.includes(q.headers.origin)) return deny(sock, 403, 'Forbidden'); const r = u.searchParams.get('r') || '', k = u.searchParams.get('k') || ''; if (!/^[\w-]{4,40}$/.test(r) || !/^[\w-]{16,64}$/.test(k)) return deny(sock, 400, 'Bad Request');
  const ip = String(q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',')[0].trim(); if (all >= MAX_ALL || (ips.get(ip) || 0) >= MAX_IP) return deny(sock, 503, 'Busy');
  wss.handleUpgrade(q, sock, head, ws => enter(ws, r, createHash('sha256').update(k).digest('hex').slice(0, 16), ip));
});
function enter(ws, name, id, ip) {
  let room = rooms.get(name); if (!room) rooms.set(name, room = new Map()); let c = room.get(id); if (!c && room.size >= MAX_ROOM) { ws.close(4001, 'full'); return; }
  all++; ips.set(ip, (ips.get(ip) || 0) + 1); ws.alive = true; let left = RATE * 2, at = Date.now();
  if (c) { clearTimeout(c.tm); const old = c.ws; c.ws = ws; if (old) old.close(4002, 'again'); } else { c = { ws, st: Object.create(null), tm: 0 }; room.set(id, c); }
  say(ws, { w: id, a: [...room].filter(([i]) => i !== id).map(([i, q]) => [i, q.st]) }); tell(room, id, { i: id, p: c.st });
  const drop = () => { if (room.get(id) !== c) return; clearTimeout(c.tm); room.delete(id); tell(room, id, { x: id }); if (!room.size && rooms.get(name) === room) rooms.delete(name); };
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (d, bin) => {
    ws.alive = true; if (bin || c.ws !== ws) return; const now = Date.now(); left = Math.min(RATE * 2, left + (now - at) * RATE / 1000); at = now; if (--left < 0) { if (left < -400) ws.close(4003, 'rate'); return; }
    let m; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return; if (m.q) { ws.close(1000); return drop(); } const p = m.p; if (!p || typeof p !== 'object' || Array.isArray(p)) return;
    const n = Object.assign(Object.create(null), c.st); for (const k of Object.keys(p)) if (/^\w{1,12}$/.test(k) && k !== '__proto__') { if (p[k] === null) delete n[k]; else n[k] = p[k]; } if (Object.keys(n).length > MAX_KEYS || JSON.stringify(n).length > MAX_STATE) return; c.st = n; tell(room, id, { i: id, p });
  });
  ws.on('error', () => { }); ws.on('close', () => { all--; const n = (ips.get(ip) || 1) - 1; n ? ips.set(ip, n) : ips.delete(ip); if (c.ws !== ws) return; c.ws = null; c.tm = setTimeout(drop, GRACE); }); // 잠깐 끊긴 사람은 자리를 남겨 둔다
}
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
server.listen(PORT, () => console.log('ready', PORT));
