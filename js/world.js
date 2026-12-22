// 玩法核心：潜行、追捕、查岗、战斗、解谜、掉落。不含任何绘制代码。
(function () {
  const G = (typeof GameGlobal !== 'undefined' ? GameGlobal : window).G, D = G.D, M = G.Map, P = G.P;
  const T = 16, STAGES = 12; // 一局 12 关：每层 2 关，第 2 关有 boss
  const TAU = Math.PI * 2, hyp = Math.hypot;
  const angd = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const R = () => Math.random(), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  let run = null, w = null; // run 一局的进度；w 当前地图

  function newRun(meta) {
    run = { stage: 0, hp: 100, max: 100, eq: {}, bag: [], perks: {}, ev: 0, ko: 0, bossKo: 0, time: 0, used: [], life: 0 };
    const up = meta.up || {};
    run.max += (up.hp || 0) * 10; run.hp = run.max;
    for (let i = 0; i < (up.bag || 0); i++) if (run.bag.length < 3) run.bag.push(rollItem(0, t => !t.equip).id);
    if (up.shoe) run.eq.shoes = D.ITEMS.find(i => i.type === 'shoes' && i.q === Math.min(4, up.shoe - 1)).id;
    return (G.run = run);
  }
  const pk = k => run.perks[k] || 0;
  const eq = t => (run.eq[t] != null ? D.ITEMS[run.eq[t]].v : 0);
  const stat = {
    speed: () => 62 * (1 + eq('shoes') / 100 + pk('fast') * .07), atk: () => (10 + eq('weapon')) * (1 + pk('atk') * .18),
    sight: () => Math.max(.4, (1 - eq('coat') / 100) * Math.pow(.92, pk('dim'))), noise: () => 46 * (1 - eq('tool') / 100) * Math.pow(.8, pk('quiet')),
    armor: () => 1 - eq('armor') / 100, dashCd: () => 1.5 * Math.pow(.8, pk('dash'))
  };
  function rollItem(L, filt) {
    let r = R() * 100 - pk('luck') * 7, q = 0; const ws = D.Q.map(x => x[3]);
    r = Math.max(0, r); let acc = 0; for (q = 4; q > 0; q--) { acc += ws[q] * (1 + L * .12); if (r < acc) break; }
    const all = D.ITEMS.filter(i => i.layer === L && (!filt || filt(i))), pool = all.filter(i => i.q === q);
    return pick(pool.length ? pool : all.filter(i => i.q === Math.min.apply(null, all.map(x => x.q))));
  }

  function loadStage(force) {
    const layer = Math.floor(run.stage / 2), isBoss = run.stage % 2 === 1;
    let pool = D.MAPS.filter(m => m.layer === layer && run.used.indexOf(m.id) < 0);
    const def = force != null ? D.MAPS[force] : pick(pool.length ? pool : D.MAPS.filter(m => m.layer === layer));
    run.used.push(def.id);
    const seed = Math.floor(R() * 1e9), m = M.generate(def, seed);
    w = G.w = {
      m, def, layer: def.layer, isBoss, t: 0, mobs: [], shots: [], items: [], objs: [], fx: [], smokes: [], traps: [], toast: [], alert: 0, dark: 0, emp: 0,
      insp: ri(46, 60), inspOn: 0, open: false, flash: 0, shake: 0, ended: null, seen: new Uint8Array(m.w * m.h), solved: false, pz: null, boss: null, spawnPaused: 0
    };
    w.p = { x: m.start.x * T + 8, y: m.start.y * T + 8, dir: 3, fr: 0, mv: 0, atk: 0, cd: 0, dash: 0, dcd: 0, dx: 0, dy: -1, inv: 1.5, hide: null, guise: 0, noise: 0, stepT: 0 };
    if (pk('rest') && run.stage) run.hp = Math.min(run.max, run.hp + 15 * pk('rest'));
    w.exit = { k: 'exit', x: m.exit.x * T + 8, y: m.exit.y * T + 8 };
    setupPuzzle(def.puzzle);
    m.spots(ri(5, 7), 3, 4).forEach(s => w.objs.push({ k: 'locker', x: s.x * T + 8, y: s.y * T + 8 }));
    m.spots(3, 6, 4).forEach(s => w.objs.push({ k: 'ev', x: s.x * T + 8, y: s.y * T + 8 }));
    m.spots(4 + (isBoss ? 1 : 0), 4, 3).forEach(s => drop(s.x * T + 8, s.y * T + 8, rollItem(def.layer)));
    const pool2 = D.MONSTERS.filter(x => x.layer === def.layer), n = 4 + def.layer + (run.stage > 0 ? 1 : 0) - (isBoss ? 2 : 0);
    m.spots(n, 11, 4).forEach(s => { let o = pick(pool2); for (let k = 0; k < 3 && (o.elite && R() < .5 || o.machine && R() < .4); k++) o = pick(pool2); spawn(o, s); });
    if (isBoss) {
      const b = pick(D.BOSSES.filter(x => x.layer === def.layer)), s = m.spots(1, 15, 4)[0];
      w.boss = spawn(b, s, true);
    }
    M.bfs(m, m.start.x, m.start.y, m.dist);
    return w;
  }
  function spawn(o, s, boss) {
    const e = { o, kind: boss ? 'boss' : o.kind, x: s.x * T + 8, y: s.y * T + 8, hx: s.x * T + 8, hy: s.y * T + 8, hp: o.hp, max: o.hp, a: R() * TAU, dir: 0, fr: 0, st: 'patrol', det: 0, path: null, pi: 0, wait: R() * 2, think: 0, cd: 1, wind: 0, stun: 0, kx: 0, ky: 0, seenT: 0, lx: 0, ly: 0, sk: 3, shield: 0, dash: 0, rage: 1, hurt: 0 };
    w.mobs.push(e); return e;
  }
  const drop = (x, y, it) => w.items.push({ x, y, it, t: 0 });
  const toast = (s, c) => { w.toast.push({ s, c, t: 2.6 }); if (w.toast.length > 3) w.toast.shift(); };
  const fx = (s, x, y, c) => w.fx.push({ s, x, y, c, t: .8 });

  // ---------- 解谜 ----------
  const LAB = ['甲', '乙', '丙', '丁'];
  function setupPuzzle(kind) {
    const m = w.m, L = w.def.layer, pz = (w.pz = { kind });
    const put = (k, n, far, extra) => m.spots(n, far, 7).forEach((s, i) => w.objs.push(Object.assign({ k, x: s.x * T + 8, y: s.y * T + 8, i }, extra ? extra(i) : {})));
    if (kind === 'key') { pz.need = 1 + (L > 0) + (L > 3); pz.got = 0; put('card', pz.need, 12); }
    if (kind === 'code') {
      const a = ri(1, 9), b = ri(0, 9), c = ri(0, 9); pz.code = '' + a + b + c; pz.notes = [null, null, null]; pz.entry = '';
      const d = b - a, sum = (a + b) % 10, e = c - sum;
      const cl = ['第一位是 ' + a, d === 0 ? '第二位和第一位一样' : '第二位比第一位' + (d > 0 ? '大 ' : '小 ') + Math.abs(d), '前两位相加取个位' + (e === 0 ? '，就是第三位' : '，再' + (e > 0 ? '加 ' : '减 ') + Math.abs(e) + '，是第三位')];
      put('note', 3, 9, i => ({ clue: cl[i] }));
    }
    if (kind === 'seq') {
      const n = L < 2 ? 3 : 4, o = LAB.slice(0, n).map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = ri(0, i), t = o[i]; o[i] = o[j]; o[j] = t; }
      pz.order = o; pz.at = 0; pz.known = false; put('sw', n, 7, i => ({ lab: LAB[i], on: false })); put('note', 1, 8, () => ({ clue: '合闸顺序：' + o.map(i => LAB[i]).join(' → ') }));
    }
    if (kind === 'lights') {
      pz.need = 2; pz.got = 0; put('fuse', 2, 10); pz.cells = new Array(9).fill(1);
      for (let i = 0; i < 3 + Math.min(3, L); i++) flip(pz.cells, ri(0, 8)); if (pz.cells.every(c => c)) flip(pz.cells, 4);
    }
  }
  function flip(c, i) { const x = i % 3, y = (i / 3) | 0; [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(o => { const a = x + o[0], b = y + o[1]; if (a >= 0 && b >= 0 && a < 3 && b < 3) c[b * 3 + a] ^= 1; }); }
  function solve(msg) { if (w.open) return; w.open = true; w.solved = true; toast(msg || '出口打开了', '#8fe0b0'); P.sfx('open'); }
  function pzReady() { const z = w.pz; return z.kind === 'key' || z.kind === 'lights' ? z.got >= z.need : true; }
  // 当前目标，给箭头和目标栏用
  function objective() {
    const z = w.pz, left = k => w.objs.filter(o => o.k === k && !o.on);
    if (w.open) return { text: '去出口', list: [w.exit] };
    if (z.kind === 'key') return left('card').length ? { text: '找门禁卡 ' + z.got + '/' + z.need, list: left('card') } : { text: '去出口刷卡', list: [w.exit] };
    if (z.kind === 'code') return left('note').length ? { text: '找密码线索 ' + (3 - left('note').length) + '/3', list: left('note') } : { text: '去出口输密码', list: [w.exit] };
    if (z.kind === 'seq') return left('note').length ? { text: '找到合闸顺序', list: left('note') } : { text: '合闸 ' + z.order.map((o, i) => (i < z.at ? '✓' : LAB[o])).join(' '), list: w.objs.filter(o => o.k === 'sw' && o.i === z.order[z.at]) };
    return left('fuse').length ? { text: '找保险丝 ' + z.got + '/' + z.need, list: left('fuse') } : { text: '去出口接配电盘', list: [w.exit] };
  }

  // ---------- 感知 ----------
  const tileAt = (x, y) => { const m = w.m, a = Math.floor(x / T), b = Math.floor(y / T); return a < 0 || b < 0 || a >= m.w || b >= m.h ? 1 : m.g[b * m.w + a]; };
  function los(x0, y0, x1, y1) {
    const d = hyp(x1 - x0, y1 - y0), n = Math.ceil(d / 5);
    for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (M.opaque(tileAt(x, y))) return false; if (w.smokes.length && w.smokes.some(s => hyp(s.x - x, s.y - y) < 30)) return false; }
    return true;
  }
  const isGrass = () => tileAt(w.p.x, w.p.y) === 3;
  function range(e) { let r = e.o.range * stat.sight(); if (w.dark > 0) r *= .75; return r; }
  function sees(e) {
    const p = w.p; if (p.hide || p.guise > 0 || e.stun > 0) return false;
    const m = e.o.machine; if (m && w.emp > 0) return false;
    const d = hyp(p.x - e.x, p.y - e.y); let r = range(e);
    if (isGrass()) r = Math.min(r, e.st === 'chase' ? 60 : 22); else if (p.sneak) r *= .82;
    if (d > r) return false;
    if (e.kind === 'drone' || e.kind === 'light') return true;
    if (d > 14 && Math.abs(angd(Math.atan2(p.y - e.y, p.x - e.x), e.a)) > (e.st === 'chase' ? 1.6 : e.o.fov / 2)) return false;
    return los(e.x, e.y, p.x, p.y);
  }
  function noise(x, y, r, strong) {
    w.mobs.forEach(e => { if (e.o.machine || e.stun > 0 || e.st === 'chase') return; const d = hyp(e.x - x, e.y - y); if (d < r) { if (e.st !== 'alert' || strong) { e.st = 'alert'; e.lx = x; e.ly = y; e.path = null; e.wait = 3.5; fx('?', e.x, e.y - 14, '#ffe28a'); } } });
  }
  function alarm(x, y, msg) {
    if (w.alarmCd > 0) return; w.alarmCd = 6; w.alert = Math.min(5, w.alert + 1); w.flash = 1; P.sfx('alarm'); P.buzz(); toast(msg || '警报响了', '#ff8a7a');
    noise(x, y, 190, true);
    if (w.mobs.length < 7 + w.layer * 1.3) { // 增援从远处来
      const c = []; for (let k = 0; k < 60; k++) { const a = ri(1, w.m.w - 2), b = ri(1, w.m.h - 2); if (w.m.g[b * w.m.w + a] === 0 && w.m.dist[b * w.m.w + a] >= 0 && hyp(a * T - w.p.x, b * T - w.p.y) > 170) c.push({ x: a, y: b }); }
      if (c.length) { const e = spawn(pick(D.MONSTERS.filter(o => o.layer === w.layer && !o.machine && !o.elite && o.kind !== 'sentry')), pick(c)); e.st = 'alert'; e.lx = x; e.ly = y; e.wait = 4; }
    }
  }

  // ---------- 移动 ----------
  function blocked(x, y, r) { return M.solid(tileAt(x - r, y - r)) || M.solid(tileAt(x + r, y - r)) || M.solid(tileAt(x - r, y + r)) || M.solid(tileAt(x + r, y + r)); }
  function move(o, dx, dy, r) { let hit = false; if (!blocked(o.x + dx, o.y, r)) o.x += dx; else hit = true; if (!blocked(o.x, o.y + dy, r)) o.y += dy; else hit = true; return hit; }
  // 玩家贴角滑动，手指操作时不容易卡在门框上
  function slide(p, dx, dy, r) {
    const ox = p.x, oy = p.y; move(p, dx, dy, r);
    const s = hyp(dx, dy); if (hyp(p.x - ox, p.y - oy) > s * .3) return;
    if (Math.abs(dx) > Math.abs(dy)) { for (const k of [1, -1]) if (!blocked(ox + Math.sign(dx) * 3, oy + k * 7, r) && !blocked(ox, oy + k * s, r)) { p.y += k * s * .8; return; } }
    else for (const k of [1, -1]) if (!blocked(ox + k * 7, oy + Math.sign(dy) * 3, r) && !blocked(ox + k * s, oy, r)) { p.x += k * s * .8; return; }
  }
  const field = {};
  function pathTo(e, tx, ty) {
    const m = w.m, key = 'd', d = field[key] && field[key].length === m.g.length ? field[key] : (field[key] = new Int16Array(m.g.length));
    let gx = Math.floor(tx / T), gy = Math.floor(ty / T);
    if (gx < 1 || gy < 1 || gx > m.w - 2 || gy > m.h - 2 || M.solid(m.g[gy * m.w + gx])) return null;
    M.bfs(m, gx, gy, d);
    let c = Math.floor(e.y / T) * m.w + Math.floor(e.x / T); if (d[c] < 0) return null;
    const out = []; while (d[c] > 0 && out.length < 200) { for (const o of [1, -1, m.w, -m.w]) if (d[c + o] === d[c] - 1) { c += o; break; } out.push({ x: (c % m.w) * T + 8, y: Math.floor(c / m.w) * T + 8 }); }
    return out;
  }
  function follow(e, sp, dt) {
    if (!e.path || e.pi >= e.path.length) return true;
    const q = e.path[e.pi], dx = q.x - e.x, dy = q.y - e.y, d = hyp(dx, dy), s = sp * dt * (tileAt(e.x, e.y) === 4 ? .65 : 1);
    if (d <= s) { e.x = q.x; e.y = q.y; e.pi++; } else { e.x += dx / d * s; e.y += dy / d * s; }
    turn(e, Math.atan2(dy, dx), dt, 7); e.mv = 1; return false;
  }
  const turn = (e, a, dt, k) => { const d = angd(a, e.a); e.a += Math.max(-k * dt, Math.min(k * dt, d)); };
  const dirOf = a => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(c) > Math.abs(s) ? (c < 0 ? 1 : 2) : s < 0 ? 3 : 0; };

  // ---------- 敌人 ----------
  function updMob(e, dt) {
    const p = w.p, k = e.kind, o = e.o; e.mv = 0; e.hurt = Math.max(0, e.hurt - dt); e.cd -= dt;
    if (e.kx || e.ky) { move(e, e.kx * dt, e.ky * dt, 4); e.kx *= .82; e.ky *= .82; if (hyp(e.kx, e.ky) < 4) e.kx = e.ky = 0; if (!e.kx) e.path = null; }
    if (e.stun > 0) { e.stun -= dt; e.det = 0; return; }
    if (o.machine && w.emp > 0) { e.det = 0; return; }
    const s = sees(e), d = hyp(p.x - e.x, p.y - e.y);
    if (s) { e.det = Math.min(1, e.det + dt / (.28 + .75 * d / range(e)) * (e.st === 'alert' ? 1.5 : 1)); e.seenT = 0; } else { e.det = Math.max(0, e.det - dt * .5); e.seenT += dt; }
    if (k === 'camera') { e.base = e.base == null ? openDir(e) : e.base; if (!s) e.a = e.base + Math.sin(w.t * .7 + e.hx) * 1.1; else turn(e, Math.atan2(p.y - e.y, p.x - e.x), dt, 1.5); if (e.det >= 1) { alarm(p.x, p.y, o.name + '拍到你了'); e.det = 0; } return; }
    if (k === 'light' || (k === 'drone' && e.st !== 'chase')) {
      if (!e.tx || hyp(e.tx - e.x, e.ty - e.y) < 4) { for (let i = 0; i < 20; i++) { e.tx = e.hx + (R() - .5) * 170; e.ty = e.hy + (R() - .5) * 170; if (e.tx > 20 && e.ty > 20 && e.tx < w.m.w * T - 20 && e.ty < w.m.h * T - 20) break; } }
      if (e.st === 'alert') { e.tx = e.lx; e.ty = e.ly; e.wait -= dt; if (e.wait < 0) e.st = 'patrol'; }
      if (s) { e.tx = p.x; e.ty = p.y; }
      const a = Math.atan2(e.ty - e.y, e.tx - e.x); e.x += Math.cos(a) * o.sp * dt; e.y += Math.sin(a) * o.sp * dt; e.a = a; e.mv = 1;
      if (e.det >= 1) { if (k === 'light') { alarm(p.x, p.y, '被探照灯照到了'); e.det = 0; } else { e.st = 'chase'; alarm(p.x, p.y, '无人机锁定了你'); } }
      return;
    }
    if (e.st !== 'chase' && e.det >= 1) {
      e.st = 'chase'; e.path = null; e.think = 0; fx('!', e.x, e.y - 14, '#ff6a5a'); P.sfx('bad'); P.buzz();
      if (k === 'caller') { alarm(p.x, p.y, o.name + '在叫人'); } else noise(e.x, e.y, 46);
    } else if (e.st === 'patrol' && e.det > .5 && k !== 'boss') { turn(e, Math.atan2(p.y - e.y, p.x - e.x), dt, 4); return; }
    if (e.st === 'chase') {
      if (s) { e.lx = p.x; e.ly = p.y; }
      if (e.seenT > (k === 'dog' ? 4 : 2.6) || (p.hide && e.seenT > .6) || p.guise > 0) { e.st = 'alert'; e.wait = 4; e.path = null; e.det = 0; fx('?', e.x, e.y - 14, '#ffe28a'); return; }
      if (e.seenT < 1.2 && !p.hide) { e.lx = p.x; e.ly = p.y; }
      if (k === 'boss' && bossSkill(e, d, s, dt)) return;
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.cd = k === 'boss' ? .9 / e.rage : 1; if (d < (k === 'boss' ? 25 : 20) && !p.hide) hurt(o.dmg, e); } return; }
      if (k === 'shooter' && s && d < 96) { turn(e, Math.atan2(p.y - e.y, p.x - e.x), dt, 6); if (e.cd <= 0) { shoot(e, e.x, e.y, Math.atan2(p.y - e.y, p.x - e.x), 88, o.dmg); e.cd = 1.7; } if (d > 60) return; }
      if (d < (k === 'boss' ? 20 : 14)) { turn(e, Math.atan2(p.y - e.y, p.x - e.x), dt, 8); if (e.cd <= 0) e.wind = k === 'dog' ? .22 : .34; return; }
      const sp = o.ch * e.rage;
      if (k === 'drone') { const a = Math.atan2(e.ly - e.y, e.lx - e.x); e.x += Math.cos(a) * sp * dt; e.y += Math.sin(a) * sp * dt; e.a = a; e.mv = 1; return; }
      e.think -= dt; if (e.think <= 0 || !e.path) { e.path = pathTo(e, e.lx, e.ly); e.pi = 0; e.think = .35 + R() * .15; }
      if (s && d < 26 && !blocked(e.x + (p.x - e.x) / d * 3, e.y + (p.y - e.y) / d * 3, 4)) { const a = Math.atan2(p.y - e.y, p.x - e.x); move(e, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, 4); turn(e, a, dt, 8); e.mv = 1; e.path = null; }
      else follow(e, sp, dt);
      return;
    }
    if (e.st === 'alert') { // 去可疑位置看看，再四处张望
      if (!e.path) { e.path = pathTo(e, e.lx, e.ly) || []; e.pi = 0; }
      if (follow(e, Math.max(30, o.sp * 1.5), dt)) { e.wait -= dt; e.a += Math.sin(w.t * 2.2 + e.hx) * 2.4 * dt; if (e.wait <= 0) { e.st = 'patrol'; e.path = k === 'sentry' ? pathTo(e, e.hx, e.hy) : null; e.pi = 0; e.wait = .5; } }
      return;
    }
    if (k === 'sentry') { if (e.path && !follow(e, 28, dt)) return; e.base = e.base == null ? openDir(e) : e.base; turn(e, e.base + Math.sin(w.t * .55 + e.hy) * 1.5, dt, 1.6); return; }
    if (!e.path || e.pi >= e.path.length) {
      e.wait -= dt; e.a += Math.sin(w.t * 1.6 + e.hx) * 1.2 * dt;
      if (e.wait <= 0) { for (let i = 0; i < 12; i++) { const tx = e.hx + (R() - .5) * 230, ty = e.hy + (R() - .5) * 230; if (!M.solid(tileAt(tx, ty))) { e.path = pathTo(e, tx, ty); if (e.path) break; } } e.pi = 0; e.wait = 1 + R() * 2; }
    } else follow(e, o.sp, dt);
  }
  function openDir(e) { let b = 0, best = -1; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; let n = 0; while (n < 8 && !M.opaque(tileAt(e.x + Math.cos(a) * n * 12, e.y + Math.sin(a) * n * 12))) n++; if (n > best) { best = n; b = a; } } return b; }
  function shoot(e, x, y, a, sp, dmg, home) { w.shots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: home ? 4 : 2.2, dmg: Math.round(dmg), home }); }

  // ---------- Boss 技能 ----------
  function bossSkill(e, d, s, dt) {
    const p = w.p, sk = e.o.skills;
    if (sk.indexOf('rage') >= 0) e.rage = 1 + (1 - e.hp / e.max) * .35;
    e.shield = Math.max(0, e.shield - dt);
    if (e.dash > 0) { e.dash -= dt; const hit = move(e, e.vx * dt, e.vy * dt, 6); e.path = null; if (d < 18 && !e.dhit) { e.dhit = 1; hurt(e.o.dmg * 1.2, e); } if (hit) { e.dash = 0; e.stun = 1.1; w.shake = .3; P.sfx('hit'); fx('撞晕了', e.x, e.y - 20, '#ffe28a'); } return true; }
    if (e.cast > 0) {
      e.cast -= dt; if (e.cast > 0) return true; const c = e.casting;
      if (c === 'charge') { e.dash = .75; e.dhit = 0; e.vx = Math.cos(e.a) * 175; e.vy = Math.sin(e.a) * 175; }
      if (c === 'wave') { w.fx.push({ ring: 1, x: e.x, y: e.y, t: .45, r: 58 }); w.shake = .35; P.sfx('hit'); if (d < 58) hurt(e.o.dmg, e); }
      if (c === 'shots') for (let i = -2; i <= 2; i++) shoot(e, e.x, e.y, Math.atan2(p.y - e.y, p.x - e.x) + i * .24, 84, e.o.dmg * .6);
      if (c === 'homing') for (let i = 0; i < 2; i++) shoot(e, e.x, e.y, R() * TAU, 50, e.o.dmg * .6, true);
      return true;
    }
    e.sk -= dt * e.rage;
    if (e.sk <= 0 && s) {
      const c = pick(sk); e.sk = 3.6; e.casting = c;
      if (c === 'charge' || c === 'wave' || c === 'shots' || c === 'homing') { e.cast = .65; e.a = Math.atan2(p.y - e.y, p.x - e.x); fx(D.SK[c], e.x, e.y - 22, '#ffcf6a'); return true; }
      if (c === 'shield') { e.shield = 2.4; }
      if (c === 'dark') { w.dark = 6; }
      if (c === 'siren') { w.alarmCd = 0; alarm(p.x, p.y, e.o.name + '拉响全场警报'); }
      if (c === 'traps') for (let i = 0; i < 4; i++) { const x = p.x + (R() - .5) * 100, y = p.y + (R() - .5) * 100; if (!M.solid(tileAt(x, y)) && hyp(x - p.x, y - p.y) > 14) w.traps.push({ x, y, t: 12 }); }
      if (c === 'summon' && w.mobs.length < 9 + w.layer) { const q = e.path && e.path[0]; const m2 = spawn(pick(D.MONSTERS.filter(o => o.layer === w.layer && !o.elite && !o.machine && o.kind !== 'heavy')), { x: Math.floor(e.x / T), y: Math.floor(e.y / T) }); m2.st = 'chase'; m2.lx = p.x; m2.ly = p.y; m2.hp *= .6; }
      if (c === 'rage') { e.sk = 1; return false; }
      fx(D.SK[c], e.x, e.y - 22, '#ffcf6a');
    }
    return false;
  }

  // ---------- 伤害 ----------
  function hurt(dmg, e) {
    const p = w.p; if (p.inv > 0 || p.dash > 0 || w.ended) return;
    const v = Math.max(1, Math.round(dmg * stat.armor())); run.hp -= v; p.inv = .7; w.shake = .22; fx('-' + v, p.x, p.y - 14, '#ff8a7a'); P.sfx('hurt'); P.buzz();
    if (p.hide) p.hide = null;
    if (run.hp <= 0) { if (pk('life') > run.life) { run.life++; run.hp = Math.round(run.max * .4); p.inv = 2.5; toast('最后一口气：又站起来了', '#ffcf6a'); w.mobs.forEach(m => { if (hyp(m.x - p.x, m.y - p.y) < 60) m.stun = 2; }); } else { run.hp = 0; w.ended = 'dead'; run.by = e && e.o ? e.o.name : '陷阱'; } }
  }
  function attack() {
    const p = w.p; if (p.cd > 0 || p.hide) return; p.cd = .42; p.atk = .18; P.sfx('dash'); noise(p.x, p.y, 34);
    const a = Math.atan2(p.dy, p.dx);
    w.mobs.forEach(e => {
      if (e.kind === 'light') return; const d = hyp(e.x - p.x, e.y - p.y); if (d > (e.kind === 'boss' ? 34 : 27) || (d > 12 && Math.abs(angd(Math.atan2(e.y - p.y, e.x - p.x), a)) > 1.15) || (e.kind !== 'drone' && !los(p.x, p.y, e.x, e.y))) return;
      const sneak = e.st !== 'chase' && !e.o.machine && e.det < 1; let dmg = stat.atk() * (sneak ? (e.kind === 'boss' ? 2 : 3) * (1 + pk('back') * .4) : 1) * (.9 + R() * .2);
      if (e.shield > 0) { dmg *= .15; fx('挡住', e.x, e.y - 18, '#cfe6ff'); }
      dmg = Math.round(dmg); e.hp -= dmg; e.hurt = .15; const k = e.kind === 'boss' ? 30 : e.kind === 'heavy' ? 60 : 130; if (!e.o.machine) { e.kx = Math.cos(a) * k; e.ky = Math.sin(a) * k; } if (e.kind !== 'boss') e.wind = 0;
      fx((sneak ? '偷袭 ' : '') + dmg, e.x, e.y - 12, sneak ? '#ffcf6a' : '#fff'); P.sfx('hit'); p.guise = 0;
      if (e.hp > 0 && !e.o.machine) { e.st = 'chase'; e.seenT = 0; e.lx = p.x; e.ly = p.y; e.det = 1; e.path = null; if (sneak && e.kind !== 'boss') e.stun = .5; }
    });
    reap();
  }
  function reap() {
    w.mobs = w.mobs.filter(e => {
      if (e.hp > 0) return true;
      w.fx.push({ puff: 1, x: e.x, y: e.y, t: .5 });
      if (e.kind === 'boss') { run.bossKo++; run.ev += 5; w.boss = null; w.shake = .5; drop(e.x - 8, e.y, rollItem(w.layer, i => i.q >= 2)); drop(e.x + 8, e.y, rollItem(w.layer)); solve(e.o.name + '被放倒，搜到出口钥匙'); }
      else { run.ko++; if (R() < .3) drop(e.x, e.y, rollItem(w.layer)); }
      return false;
    });
  }

  // ---------- 道具 ----------
  function take(g, force) {
    const it = g.it;
    if (it.equip) {
      const cur = run.eq[it.type];
      if (cur == null || it.v > D.ITEMS[cur].v) { run.eq[it.type] = it.id; toast('装上 ' + it.name + '，' + it.text, D.Q[it.q][2]); } else { run.ev += 1; toast(it.name + ' 不如现有的，换成 1 证据', '#cfc4b4'); }
    } else {
      if (run.bag.length >= 3) { if (!force) return false; const lo = run.bag.reduce((b, id, i) => (D.ITEMS[id].q < D.ITEMS[run.bag[b]].q ? i : b), 0); const old = D.ITEMS[run.bag[lo]]; run.bag[lo] = it.id; w.items.splice(w.items.indexOf(g), 1); drop(w.p.x, w.p.y + 2, old); toast('换成 ' + it.name, D.Q[it.q][2]); P.sfx('pick'); return true; }
      run.bag.push(it.id); toast(it.name + '：' + it.text, D.Q[it.q][2]);
    }
    w.items.splice(w.items.indexOf(g), 1); P.sfx('pick'); return true;
  }
  function use(i) {
    if (run.bag[i] == null || w.ended) return; const it = D.ITEMS[run.bag[i]], p = w.p, v = it.v;
    if (it.type === 'heal') { if (run.hp >= run.max) { toast('体力是满的'); return; } run.hp = Math.min(run.max, run.hp + v); fx('+' + v, p.x, p.y - 14, '#8fe0a0'); }
    if (it.type === 'decoy') { const x = p.x + p.dx * 50, y = p.y + p.dy * 50, q = los(p.x, p.y, x, y) ? { x, y } : p; w.mobs.forEach(e => { if (e.st === 'chase' && e.seenT > .3) e.st = 'alert'; }); noise(q.x, q.y, v * 16, true); w.fx.push({ ring: 1, x: q.x, y: q.y, t: .5, r: v * 9, c: '#ffe28a' }); }
    if (it.type === 'smoke') w.smokes.push({ x: p.x, y: p.y, t: v });
    if (it.type === 'emp') { w.emp = v; w.fx.push({ ring: 1, x: p.x, y: p.y, t: .5, r: 120, c: '#8fd8ff' }); }
    if (it.type === 'guise') { p.guise = v; w.mobs.forEach(e => (e.det = 0)); }
    if (it.type === 'stun') { w.fx.push({ ring: 1, x: p.x, y: p.y, t: .4, r: 64, c: '#fff' }); w.mobs.forEach(e => { if (hyp(e.x - p.x, e.y - p.y) < 64) e.stun = e.kind === 'boss' ? v * .5 : v; }); }
    run.bag.splice(i, 1); P.sfx('pick');
  }

  // 最近的可交互物：柜子、出口、电闸、满包时地上的道具
  function near() {
    const p = w.p; if (p.hide) return { k: 'out', label: '出来' };
    let b = null, bd = 17;
    const t = (o, l) => { const d = hyp(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; b = { k: o.k || 'item', o, label: l }; } };
    w.objs.forEach(o => { if (o.k === 'locker') t(o, '躲进去'); if (o.k === 'sw' && !o.on) t(o, '合闸 ' + o.lab); });
    w.items.forEach(g => { if (!g.it.equip && run.bag.length >= 3) t(g, '换成 ' + g.it.name); });
    t(w.exit, w.open ? '离开' : { key: '刷卡', code: '输密码', seq: '锁着', lights: '配电盘' }[w.pz.kind]);
    return b;
  }
  function interact() {
    const p = w.p, n = near(); if (!n) return;
    if (n.k === 'out') { p.hide = null; P.sfx('step'); return; }
    if (n.k === 'locker') { if (w.mobs.some(e => e.st === 'chase' && e.stun <= 0 && e.seenT < .3)) { toast('正被盯着，躲不了', '#ff8a7a'); P.sfx('bad'); return; } p.hide = n.o; p.x = n.o.x; p.y = n.o.y; P.sfx('step'); return; }
    if (n.k === 'item') return take(n.o, true);
    if (n.k === 'sw') {
      const z = w.pz; if (z.order[z.at] === n.o.i) { n.o.on = true; z.at++; P.sfx('pick'); if (z.at === z.order.length) solve('电闸全部合上，出口开了'); else toast('合闸正确 ' + z.at + '/' + z.order.length, '#8fe0b0'); }
      else { z.at = 0; w.objs.forEach(o => { if (o.k === 'sw') o.on = false; }); toast('顺序错了，跳闸重来', '#ff8a7a'); P.sfx('bad'); noise(p.x, p.y, 130, true); } return;
    }
    if (n.k === 'exit') {
      if (w.open) { w.ended = 'next'; P.sfx('win'); return; }
      const z = w.pz;
      if (!pzReady()) { toast(z.kind === 'key' ? '还差 ' + (z.need - z.got) + ' 张门禁卡' : '还差 ' + (z.need - z.got) + ' 根保险丝', '#ffcf6a'); P.sfx('bad'); return; }
      if (z.kind === 'key') solve('门禁通过'); else if (z.kind === 'seq') { toast('先按顺序合上电闸', '#ffcf6a'); P.sfx('bad'); } else w.panel = z.kind;
    }
  }

  function update(dt, inp) {
    if (w.ended) return; const p = w.p, m = w.m; w.t += dt; run.time += dt;
    w.alarmCd = Math.max(0, (w.alarmCd || 0) - dt); w.dark = Math.max(0, w.dark - dt); w.emp = Math.max(0, w.emp - dt); w.flash = Math.max(0, w.flash - dt); w.shake = Math.max(0, w.shake - dt);
    ['cd', 'atk', 'dcd', 'inv', 'guise', 'dash'].forEach(k => (p[k] = Math.max(0, p[k] - dt)));
    // 移动
    let ix = inp.x, iy = inp.y; const mag = Math.min(1, hyp(ix, iy)); p.sneak = mag < .6 || inp.sneak; p.mv = 0;
    if (p.hide && mag > .5) { p.hideT = (p.hideT || 0) + dt; if (p.hideT > .35) { p.hide = null; p.hideT = 0; } } else p.hideT = 0;
    if (!p.hide) {
      if (mag > .12) { const l = hyp(ix, iy); ix /= l; iy /= l; if (!(p.dash > 0)) { p.dx = ix; p.dy = iy; } }
      if (inp.dash && p.dcd <= 0) { p.dash = .2; p.dcd = stat.dashCd(); P.sfx('dash'); }
      const wet = tileAt(p.x, p.y) === 4 ? .7 : 1;
      if (p.dash > 0) slide(p, p.dx * 185 * dt, p.dy * 185 * dt, 4.5);
      else if (mag > .12) {
        const sp = stat.speed() * (p.sneak ? .55 : 1) * wet; slide(p, ix * sp * dt, iy * sp * dt, 4.5); p.mv = 1; p.fr += dt * (p.sneak ? 5 : 9);
        p.stepT -= dt; if (!p.sneak && p.stepT <= 0) { p.stepT = .34; const n = stat.noise() * (wet < 1 ? 1.4 : 1); if (n > 4) { noise(p.x, p.y, n); w.fx.push({ ring: 1, x: p.x, y: p.y + 5, t: .3, r: n, c: 'rgba(255,255,255,.35)', thin: 1 }); } P.sfx('step'); }
      }
      if (mag > .12) p.dir = dirOf(Math.atan2(iy, ix));
      if (inp.atk) attack();
    }
    // 拾取
    w.items.slice().forEach(g => { g.t += dt; if (g.t > .4 && hyp(g.x - p.x, g.y - p.y) < 13) take(g); });
    w.objs = w.objs.filter(o => {
      if (hyp(o.x - p.x, o.y - p.y) > 13) return true;
      if (o.k === 'card' || o.k === 'fuse') { w.pz.got++; toast((o.k === 'card' ? '门禁卡 ' : '保险丝 ') + w.pz.got + '/' + w.pz.need, '#8fe0b0'); P.sfx('pick'); return false; }
      if (o.k === 'note') { if (w.pz.kind === 'code') w.pz.notes[o.i] = o.clue; else { w.pz.known = true; } toast('纸条：' + o.clue, '#f5e7b8'); w.toast[w.toast.length - 1].t = 5; P.sfx('pick'); return false; }
      if (o.k === 'ev') { const n = 1 + (R() < pk('ev') * .4 ? 1 : 0); run.ev += n; toast('留下证据 +' + n, '#ffd98a'); P.sfx('pick'); return false; }
      return true;
    });
    // 查岗
    const warn = 8 + pk('ear') * 3;
    if (w.inspOn > 0) {
      w.inspOn -= dt; if (!w.inspHit && !p.hide && !isGrass() && !(p.guise > 0) && w.inspOn < 3.6) { w.inspHit = true; w.alarmCd = 0; alarm(p.x, p.y, '查岗没找到人，开始搜人'); }
      if (w.inspOn <= 0) { if (!w.inspHit) { toast('躲过查岗，证据 +1', '#8fe0b0'); run.ev++; } w.insp = ri(48, 66) - w.layer * 2; w.inspWarned = false; }
    } else { w.insp -= dt; if (w.insp <= warn && !w.inspWarned) { w.inspWarned = true; toast('要查岗了，快躲进柜子或遮蔽处', '#ffcf6a'); P.sfx('alarm'); } if (w.insp <= 0) { w.inspOn = 4; w.inspHit = false; } }
    // 敌人
    w.mobs.slice().forEach(e => { updMob(e, dt); if (e.mv) e.fr += dt * (e.st === 'chase' ? 9 : 5); e.dir = dirOf(e.a); });
    w.shots = w.shots.filter(s => {
      s.t -= dt; if (s.home) { const a = Math.atan2(p.y - s.y, p.x - s.x); s.vx += Math.cos(a) * 95 * dt; s.vy += Math.sin(a) * 95 * dt; const v = hyp(s.vx, s.vy); if (v > 68) { s.vx *= 68 / v; s.vy *= 68 / v; } }
      s.x += s.vx * dt; s.y += s.vy * dt; if (s.t <= 0 || (!s.home && M.opaque(tileAt(s.x, s.y)))) return false;
      if (hyp(s.x - p.x, s.y - p.y) < 8 && !p.hide && !(p.dash > 0)) { hurt(s.dmg, null); run.by = run.by || '捕捉网'; return false; } return true;
    });
    w.traps = w.traps.filter(t => { t.t -= dt; if (hyp(t.x - p.x, t.y - p.y) < 8 && !(p.dash > 0)) { hurt(9 + w.layer * 2, null); return false; } return t.t > 0; });
    w.smokes = w.smokes.filter(s => (s.t -= dt) > 0); w.fx = w.fx.filter(f => (f.t -= dt) > 0); w.toast = w.toast.filter(t => (t.t -= dt) > 0);
    // 已探索区域
    const cx = Math.floor(p.x / T), cy = Math.floor(p.y / T);
    for (let y = Math.max(0, cy - 6); y <= Math.min(m.h - 1, cy + 6); y++) for (let x = Math.max(0, cx - 5); x <= Math.min(m.w - 1, cx + 5); x++) w.seen[y * m.w + x] = 1;
  }
  G.World = { newRun, loadStage, update, attack, interact, use, near, objective, solve, flip, stat, range, los, tileAt, pk, STAGES, setRun: r => (run = G.run = r), LAB };
})();
