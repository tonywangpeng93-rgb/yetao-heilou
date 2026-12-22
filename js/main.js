// 界面、绘制、输入、主循环
(function () {
  const G = (typeof GameGlobal !== 'undefined' ? GameGlobal : window).G, { D, P, World: W, Art, Map: M } = G;
  const cv = P.canvas, g = cv.getContext('2d'), T = 16;
  const F = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const C = { bg: '#2a1527', panel: '#3b2036', panel2: '#542c47', ink: '#fff3df', dim: '#d3b5b4', hot: '#f0613c', gold: '#ffcf6a', mint: '#8fe0b0', line: '#7c4560' };
  let meta = P.get('yt_meta') || { ev: 0, up: {}, wins: 0, best: 0, seenM: {}, seenB: {}, seenI: {} };
  let scr = 'title', btns = [], perks = [], ground = null, msg = '', tut = 0, book = { tab: 0, L: 0, y: 0, max: 0 }, tNow = 0, endInfo = null;
  const save = () => P.set('yt_meta', meta);

  // ---------- 输入 ----------
  const inp = { x: 0, y: 0, atk: false, dash: false, sneak: false }, keys = {}, touches = {};
  let joy = null;
  const playing = () => scr === 'play' && !G.w.panel;
  P.touch((k, id, x, y) => {
    if (k === 'wheel') { if (scr === 'book') book.y = Math.max(0, Math.min(book.max, book.y + y)); return; }
    if (k === 'down') {
      const b = btns.slice().reverse().find(b => x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h);
      touches[id] = { b, x, y, sy: y, by: book.y };
      if (b && b.now) { b.fn(); b.hot = 1; }
      else if (!b && playing() && x < P.W * .62 && y > P.H * .3) { joy = { id, x, y, cx: x, cy: y }; }
    } else if (k === 'move') {
      const t = touches[id]; if (!t) return;
      if (joy && joy.id === id) { joy.cx = x; joy.cy = y; const dx = x - joy.x, dy = y - joy.y, d = Math.hypot(dx, dy), m = 46; const s = Math.min(1, d / m); inp.x = d ? dx / d * s : 0; inp.y = d ? dy / d * s : 0; if (d > m * 1.5) { joy.x = x - dx / d * m * 1.5; joy.y = y - dy / d * m * 1.5; } }
      if (scr === 'book' && Math.abs(y - t.sy) > 6) { t.drag = 1; book.y = Math.max(0, Math.min(book.max, t.by + t.sy - y)); }
    } else {
      const t = touches[id]; delete touches[id]; if (!t) return;
      if (joy && joy.id === id) { joy = null; inp.x = inp.y = 0; }
      if (t.b && !t.b.now && !t.drag && x >= t.b.x - 8 && y >= t.b.y - 8 && x <= t.b.x + t.b.w + 8 && y <= t.b.y + t.b.h + 8) { P.sfx('ui'); t.b.fn(); }
    }
  });
  P.keys((c, d) => {
    keys[c] = d; if (!d) return;
    if (scr === 'play') {
      if (G.w.panel === 'code') { const n = /(\d)$/.exec(c); if (n && /Digit|Numpad/.test(c)) return press(n[1]); if (c === 'Backspace') return press('退'); if (c === 'Escape') G.w.panel = null; return; }
      if (c === 'KeyJ' || c === 'Space') inp.atk = true; if (c === 'KeyK') inp.dash = true; if (c === 'KeyE') W.interact();
      if (/^Digit[123]$/.test(c)) W.use(+c[5] - 1); if (c === 'KeyP' || c === 'Escape') { if (G.w.panel) G.w.panel = null; else scr = 'pause'; }
    } else if (scr === 'pause' && (c === 'KeyP' || c === 'Escape')) scr = 'play';
    else if (scr === 'title' && c === 'Enter') start(false);
    else if (scr === 'perk' && /^Digit[123]$/.test(c)) takePerk(+c[5] - 1);
  });
  P.onHide(() => { if (scr === 'play') scr = 'pause'; });

  // ---------- 流程 ----------
  function start(cont) {
    const s = cont && P.get('yt_run');
    if (s) W.setRun(s); else { W.newRun(meta); if (!meta.played) tut = 1; meta.played = 1; save(); }
    enter();
  }
  function enter(force) {
    P.set('yt_run', G.run); const w = W.loadStage(force); G.run.used.pop(); P.set('yt_run', G.run); G.run.used.push(w.def.id);
    ground = Art.ground(w.m); scr = 'play'; inp.x = inp.y = 0; joy = null; w.card = 2.2; mini = null;
    w.mobs.forEach(e => { (e.kind === 'boss' ? meta.seenB : meta.seenM)[e.o.id] = 1; }); save();
    if (tut) { w.tips = ['左下拖动走路：推一点是蹑手蹑脚，推到底会有脚步声', '黄色扇形是他们的视线，站进去就会被盯上', '从背后打一下伤害是 3 倍', '查岗倒计时归零前，躲进柜子或遮蔽处']; w.tipT = 0; tut = 0; }
  }
  function finish(win) {
    const r = G.run; meta.ev += r.ev; if (win) meta.wins++; meta.best = Math.max(meta.best, win ? 12 : r.stage); save(); P.set('yt_run', null);
    endInfo = { win, tip: D.TIPS[Math.floor(Math.random() * D.TIPS.length)] }; scr = 'end'; P.sfx(win ? 'win' : 'bad');
  }
  function cleared() {
    const r = G.run; r.stage++; if (r.stage >= W.STAGES) return finish(true);
    const a = D.PERKS.slice(); perks = []; while (perks.length < 3) perks.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); scr = 'perk';
  }
  function takePerk(i) { const p = perks[i], r = G.run; r.perks[p.id] = (r.perks[p.id] || 0) + 1; if (p.id === 'hp') { r.max += 20; r.hp += 20; } P.sfx('pick'); enter(); }
  function press(k) {
    const z = G.w.pz; P.sfx('ui'); if (k === '退') z.entry = z.entry.slice(0, -1); else if (z.entry.length < 3) z.entry += k;
    if (z.entry.length === 3) { if (z.entry === z.code) { G.w.panel = null; W.solve('密码正确，出口开了'); } else { z.entry = ''; z.wrong = 1; P.sfx('bad'); G.w.toast.push({ s: '密码不对', c: '#ff8a7a', t: 2 }); } }
  }

  // ---------- 画图工具 ----------
  function text(s, x, y, size, col, al, bold) { g.font = (bold === false ? '' : '600 ') + size + 'px ' + F; g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillStyle = col || C.ink; g.fillText(s, x, y); }
  function otext(s, x, y, size, col, al) { g.font = '700 ' + size + 'px ' + F; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = 'rgba(25,10,24,.85)'; g.strokeText(s, x, y); g.fillStyle = col || C.ink; g.fillText(s, x, y); }
  function wrap(s, x, y, size, maxW, col, al, lh) { g.font = '600 ' + size + 'px ' + F; let l = '', n = 0; for (const c of s) { if (g.measureText(l + c).width > maxW && !/[，。！？、”）]/.test(c)) { text(l, x, y + n++ * (lh || size * 1.5), size, col, al); l = c; } else l += c; } text(l, x, y + n++ * (lh || size * 1.5), size, col, al); return n * (lh || size * 1.5); }
  // 像素风切角方框
  function box(x, y, w, h, fill, edge) { const n = 4; x = Math.round(x); y = Math.round(y); g.fillStyle = edge || '#170a16'; g.fillRect(x + n, y, w - n * 2, h); g.fillRect(x, y + n, w, h - n * 2); g.fillStyle = fill; g.fillRect(x + n, y + 2, w - n * 2, h - 4); g.fillRect(x + 2, y + n, w - 4, h - n * 2); }
  function btn(x, y, w, h, label, fn, o) {
    o = o || {}; const down = Object.keys(touches).some(k => { const b = touches[k].b; return b && b.x === x && b.y === y; });
    const f = o.off ? '#4a3345' : o.fill || C.panel2; box(x, y + (down ? 2 : 0), w, h, f, o.edge); if (!o.off && !down) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 4, y + h - 6, w - 8, 4); }
    text(label, x + w / 2, y + h / 2 + (down ? 1 : -1), o.size || 16, o.off ? '#a58a9c' : o.ink || C.ink, 'center'); btns.push({ x, y, w, h, fn, now: o.now });
  }
  const spr = (c, x, y, k) => g.drawImage(c, Math.round(x), Math.round(y), c.width * (k || 1), c.height * (k || 1));

  // ---------- 游戏画面 ----------
  let cam = { x: 0, y: 0 }, mini = null;
  function drawWorld() {
    const w = G.w, p = w.p, m = w.m, Z = Math.max(1, Math.round(P.W * P.dpr / 190)) / P.dpr, vw = P.W / Z, vh = P.H / Z;
    let cx = Math.max(-10, Math.min(m.w * T - vw + 10, p.x - vw / 2)), cy = Math.max(-46, Math.min(m.h * T - vh + 80, p.y - vh * .47));
    if (m.w * T < vw) cx = (m.w * T - vw) / 2; if (w.shake > 0) { cx += (Math.random() - .5) * 5; cy += (Math.random() - .5) * 5; }
    cam.x = Math.round(cx * Z * P.dpr) / (Z * P.dpr); cam.y = Math.round(cy * Z * P.dpr) / (Z * P.dpr); cam.Z = Z;
    g.fillStyle = D.LAYERS[w.layer].top; g.fillRect(0, 0, P.W, P.H);
    g.save(); g.scale(Z, Z); g.translate(-cam.x, -cam.y); g.imageSmoothingEnabled = false; g.drawImage(ground, 0, 0);
    // 视线
    w.mobs.forEach(e => {
      if (e.x < cam.x - 130 || e.x > cam.x + vw + 130 || e.y < cam.y - 130 || e.y > cam.y + vh + 130 || e.stun > 0 || (e.o.machine && w.emp > 0)) return;
      const r = W.range(e), hot = e.st === 'chase', col = hot ? '255,86,64' : e.st === 'alert' ? '255,160,60' : '255,226,120';
      if (e.o.fov > 6) { g.fillStyle = 'rgba(' + col + ',' + (e.kind === 'light' ? .34 : .13) + ')'; g.beginPath(); g.arc(e.x, e.y, r, 0, 7); g.fill(); if (e.kind === 'light') { g.fillStyle = 'rgba(255,250,215,.2)'; g.beginPath(); g.arc(e.x, e.y, r * .7, 0, 7); g.fill(); } return; }
      const f = hot ? 1.3 : e.o.fov; g.fillStyle = 'rgba(' + col + ',.24)'; g.beginPath(); g.moveTo(e.x, e.y);
      for (let i = 0; i <= 12; i++) { const a = e.a - f / 2 + f * i / 12, c = Math.cos(a), s = Math.sin(a); let q = 6; while (q < r && !M.opaque(W.tileAt(e.x + c * q, e.y + s * q))) q += 5; q = Math.min(q, r); g.lineTo(e.x + c * q, e.y + s * q); }
      g.closePath(); g.fill();
    });
    const list = [];
    const bob = Math.sin(tNow * 4) * 1.2;
    w.traps.forEach(t => spr(Art.obj('trap'), t.x - 8, t.y - 10));
    list.push({ y: w.exit.y - 6, f: () => { spr(Art.obj(w.open ? 'dooropen' : 'door'), w.exit.x - 8, w.exit.y - 25); if (w.open) { g.fillStyle = 'rgba(143,224,176,' + (.22 + Math.sin(tNow * 5) * .1) + ')'; g.fillRect(w.exit.x - 8, w.exit.y - 8, 16, 16); } } });
    w.objs.forEach(o => list.push({ y: o.y, f: () => {
      if (o.k === 'locker') spr(Art.obj(p.hide === o ? 'lockerin' : 'locker'), o.x - 8, o.y - 12);
      else if (o.k === 'sw') { spr(Art.obj(o.on ? 'sw1' : 'sw0'), o.x - 8, o.y - 12); }
      else { g.fillStyle = 'rgba(20,8,20,.3)'; g.fillRect(o.x - 4, o.y + 5, 8, 2); spr(Art.obj(o.k), o.x - 8, o.y - 10 + bob); }
    } }));
    w.items.forEach(i => list.push({ y: i.y, f: () => { g.fillStyle = D.Q[i.it.q][2]; g.globalAlpha = .28; g.fillRect(i.x - 7, i.y + 3, 14, 4); g.globalAlpha = 1; spr(Art.icon(i.it.type, i.it.q), i.x - 7, i.y - 9 + bob); } }));
    w.mobs.forEach(e => list.push({ y: e.y + (e.kind === 'drone' ? 40 : 0), f: () => {
      const s = e.kind === 'boss' ? Art.boss(e.o) : Art.monster(e.o), fr = e.mv ? [1, 0, 2, 0][Math.floor(e.fr) % 4] : 0, c = s[e.dir][fr], fly = e.kind === 'drone' ? 9 + Math.sin(tNow * 6) * 1.5 : 0;
      g.fillStyle = 'rgba(20,8,20,.32)'; g.beginPath(); g.ellipse(e.x, e.y + 6, c.width * .36, 3, 0, 0, 7); g.fill();
      if (e.hurt > 0) g.globalAlpha = .45; const lean = e.wind > 0 || e.cast > 0 ? Math.sin(tNow * 60) : 0;
      if (e.kind !== 'light' || tileOpen(e)) spr(c, e.x - c.width / 2 + lean, e.y + 8 - c.height - fly); g.globalAlpha = 1;
      if (e.shield > 0) { g.strokeStyle = '#cfe6ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(e.x, e.y - 6, 19, 0, 7); g.stroke(); }
      const top = e.y + 5 - c.height - fly;
      if (e.stun > 0) for (let i = 0; i < 3; i++) { g.fillStyle = '#ffe28a'; g.fillRect(Math.round(e.x + Math.cos(tNow * 5 + i * 2.1) * 7), Math.round(top + Math.sin(tNow * 5 + i * 2.1) * 2), 2, 2); }
      else if (e.det > .02 && e.st !== 'chase') { g.fillStyle = '#1a1020'; g.fillRect(Math.round(e.x - 8), Math.round(top - 3), 16, 4); g.fillStyle = e.det > .6 ? '#ff6a4a' : '#ffd15a'; g.fillRect(Math.round(e.x - 7), Math.round(top - 2), Math.round(14 * e.det), 2); }
      if (e.kind !== 'boss' && e.hp < e.max) { g.fillStyle = '#1a1020'; g.fillRect(Math.round(e.x - 7), Math.round(top + 1), 14, 3); g.fillStyle = '#e0484a'; g.fillRect(Math.round(e.x - 6), Math.round(top + 2), Math.round(12 * Math.max(0, e.hp / e.max)), 1); }
    } }));
    if (!p.hide) list.push({ y: p.y, f: () => {
      const s = p.guise > 0 ? Art.guise() : Art.player(), c = s[p.dir][p.mv ? [1, 0, 2, 0][Math.floor(p.fr) % 4] : 0];
      g.fillStyle = 'rgba(20,8,20,.35)'; g.beginPath(); g.ellipse(p.x, p.y + 6, 6, 2.5, 0, 0, 7); g.fill();
      if (p.inv > 0 && w.t > 1.5 && Math.floor(tNow * 14) % 2) return; const gr = W.tileAt(p.x, p.y) === 3; g.globalAlpha = gr ? .55 : p.dash > 0 ? .6 : 1; spr(c, p.x - 9, p.y + 8 - c.height + (p.sneak && p.mv ? 1 : 0)); g.globalAlpha = 1;
      if (p.atk > 0) { const a = Math.atan2(p.dy, p.dx), q = 1 - p.atk / .18; g.strokeStyle = '#fff3c8'; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y - 2, 19, a - 1.1, a - 1.1 + 2.2 * q); g.stroke(); }
    } });
    list.sort((a, b) => a.y - b.y).forEach(i => i.f());
    w.shots.forEach(s => { g.fillStyle = '#1a1020'; g.fillRect(Math.round(s.x - 3), Math.round(s.y - 3), 7, 7); g.fillStyle = s.home ? '#ff8a5a' : '#d9f0ff'; g.fillRect(Math.round(s.x - 2), Math.round(s.y - 2), 5, 5); });
    w.smokes.forEach(s => { for (let i = 0; i < 12; i++) { const a = i * 2.4 + tNow * .3, r = 6 + (i * 7) % 24; g.fillStyle = 'rgba(214,220,220,' + Math.min(.6, s.t * .4) + ')'; g.fillRect(Math.round(s.x + Math.cos(a) * r - 7), Math.round(s.y + Math.sin(a) * r - 7), 14, 14); } });
    w.fx.forEach(f => { if (f.ring) { const q = 1 - f.t / (f.thin ? .3 : .5); g.strokeStyle = f.c || '#ffcf6a'; g.lineWidth = f.thin ? .6 : 2; g.beginPath(); g.arc(f.x, f.y, Math.max(1, f.r * Math.min(1, q + .15)), 0, 7); g.stroke(); } if (f.puff) for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#fff3df' : '#d3b5b4'; const q = 16 * (1 - f.t * 1.6); g.fillRect(Math.round(f.x + Math.cos(i) * q), Math.round(f.y + Math.sin(i) * q), 3, 3); } });
    // boss 预警圈
    w.mobs.forEach(e => { if (e.cast > 0) { g.strokeStyle = 'rgba(255,90,60,.8)'; g.lineWidth = 1.5; g.beginPath(); if (e.casting === 'wave') g.arc(e.x, e.y, 58, 0, 7); else if (e.casting === 'charge') { g.moveTo(e.x, e.y); g.lineTo(e.x + Math.cos(e.a) * 110, e.y + Math.sin(e.a) * 110); } g.stroke(); } });
    g.restore();
    // 黑暗
    const px = (p.x - cam.x) * Z, py = (p.y - cam.y) * Z, dk = Math.min(.9, w.def.dark + (w.dark > 0 ? .35 : 0)), gr = g.createRadialGradient(px, py, 40 * Z, px, py, 150 * Z);
    gr.addColorStop(0, 'rgba(22,8,26,0)'); gr.addColorStop(1, 'rgba(22,8,26,' + dk + ')'); g.fillStyle = gr; g.fillRect(0, 0, P.W, P.H);
    const sx = x => (x - cam.x) * Z, sy = y => (y - cam.y) * Z;
    w.objs.forEach(o => { if (o.k === 'sw') otext(o.lab, sx(o.x), sy(o.y - 17), 14, o.on ? C.mint : '#fff'); });
    w.fx.forEach(f => { if (f.s) otext(f.s, sx(f.x), sy(f.y) - (0.8 - f.t) * 24, f.s.length === 1 ? 22 : 14, f.c); });
    if (w.flash > 0) { g.fillStyle = 'rgba(240,60,40,' + w.flash * .22 + ')'; g.fillRect(0, 0, P.W, P.H); }
    if (w.inspOn > 0) { g.fillStyle = 'rgba(255,240,190,' + (.1 + .07 * Math.sin(tNow * 14)) + ')'; g.fillRect(0, 0, P.W, P.H); }
    // 目标箭头
    const ob = W.objective(); let best = null, bd = 1e9; ob.list.forEach(o => { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; best = o; } });
    if (best && bd > 40) { const a = Math.atan2(best.y - p.y, best.x - p.x), x = px + Math.cos(a) * 34 * Z, y = py + Math.sin(a) * 34 * Z; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#1a1020'; g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, -11); g.lineTo(-9, 11); g.fill(); g.fillStyle = C.mint; g.beginPath(); g.moveTo(8, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.fill(); g.restore(); }
    return ob;
  }
  function hud(ob) {
    const w = G.w, r = G.run, p = w.p, X = 10, Y = P.top, bw = Math.min(170, P.W * .42);
    box(X, Y, bw, 20, '#1d0f1c'); g.fillStyle = r.hp / r.max < .3 ? '#ff6a4a' : C.hot; g.fillRect(X + 3, Y + 3, Math.max(0, (bw - 6) * r.hp / r.max), 14); otext('体力 ' + Math.ceil(r.hp) + '/' + r.max, X + bw / 2, Y + 11, 13);
    otext(D.LAYERS[w.layer].sub + '，' + w.def.name, X, Y + 34, 14, C.ink, 'left'); otext(ob.text, X, Y + 54, 14, C.mint, 'left');
    otext('证据 ' + r.ev, X, Y + 74, 14, C.gold, 'left'); if (w.alert) otext('警戒 ' + '▮'.repeat(w.alert), X + 66, Y + 74, 14, '#ff8a7a', 'left');
    const ins = w.inspOn > 0 ? '正在查岗，别动！' : w.inspWarned ? '查岗倒计时 ' + Math.ceil(w.insp) : '';
    // 小地图
    const m = w.m, k = 2, mw = m.w * k, mx = P.W - mw - 12, my = Y;
    g.globalAlpha = .82; g.fillStyle = '#1d0f1c'; g.fillRect(mx - 3, my - 3, mw + 6, m.h * k + 6); g.globalAlpha = 1;
    if (!mini || w.t - mini.t > .4) { const c = mini ? mini.c : P.mk(m.w, m.h), q = c.getContext('2d'); q.clearRect(0, 0, m.w, m.h); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const i = y * m.w + x; if (w.seen[i]) { const t = m.g[i]; q.fillStyle = t === 1 ? '#8a5a72' : t === 3 ? '#6b7f52' : t === 4 ? '#3f7f90' : t === 0 ? '#46293f' : '#6b4a52'; q.fillRect(x, y, 1, 1); } } mini = { c, t: w.t }; }
    g.imageSmoothingEnabled = false; g.drawImage(mini.c, mx, my, mw, m.h * k);
    const dot = (o, c, s) => { g.fillStyle = c; g.fillRect(mx + o.x / T * k - s / 2, my + o.y / T * k - s / 2, s, s); };
    w.objs.forEach(o => { if (o.k === 'locker' && w.seen[Math.floor(o.y / T) * m.w + Math.floor(o.x / T)]) dot(o, '#9fc4d4', 3); }); ob.list.forEach(o => dot(o, C.mint, 4)); w.mobs.forEach(e => { if (e.st === 'chase') dot(e, '#ff6a4a', 4); }); dot(p, '#fff', 4);
    btn(P.W - 46, my + m.h * k + 10, 34, 34, 'II', () => (scr = 'pause'), { size: 14 });
    let cy = Y + 98;
    if (w.boss && w.boss.st === 'chase') { const b = w.boss, q = Math.min(P.W - 24, 300), x0 = (P.W - q) / 2, y0 = Math.max(cy, my + m.h * k + 54); box(x0, y0, q, 16, '#1d0f1c'); g.fillStyle = '#c9358a'; g.fillRect(x0 + 3, y0 + 3, (q - 6) * Math.max(0, b.hp / b.max), 10); otext(b.o.name, P.W / 2, y0 - 9, 14, C.gold); }
    if (ins) { const y = P.H * .3; box(P.W / 2 - 92, y - 17, 184, 34, w.inspOn > 0 ? '#a8321f' : '#7a4a10'); text(ins, P.W / 2, y, 16, '#fff', 'center'); }
    w.toast.forEach((t, i) => { g.globalAlpha = Math.min(1, t.t * 2); otext(t.s, P.W / 2, P.H * .3 + 34 + i * 22, Math.min(15, (P.W - 24) / t.s.length), t.c || C.ink); g.globalAlpha = 1; });
    if (p.guise > 0) otext('伪装 ' + Math.ceil(p.guise), P.W / 2, P.H * .62, 14, '#9fc4f4');
    if (w.tips) { w.tipT += .016; const i = Math.floor(w.tipT / 6); if (i < w.tips.length) { const bw2 = Math.min(P.W - 24, 340); box((P.W - bw2) / 2, P.H * .6, bw2, 56, C.panel, C.gold); wrap(w.tips[i], P.W / 2, P.H * .6 + 18, 14, bw2 - 24, C.ink, 'center', 20); } else w.tips = null; }
    // 操作区
    const B = P.H - P.bottom, jx = joy ? joy.x : 78, jy = joy ? joy.y : B - 86;
    g.globalAlpha = joy ? .55 : .32; g.strokeStyle = '#fff3df'; g.lineWidth = 3; g.beginPath(); g.arc(jx, jy, 46, 0, 7); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(jx, jy, 27, 0, 7); g.stroke(); g.fillStyle = Math.hypot(inp.x, inp.y) < .6 ? '#8fe0b0' : '#f0613c'; g.beginPath(); g.arc(jx + inp.x * 46, jy + inp.y * 46, 17, 0, 7); g.fill(); g.globalAlpha = 1;
    round(P.W - 58, B - 62, 40, '打', C.hot, () => W.attack(), 24, p.cd / .42); round(P.W - 134, B - 42, 28, '翻滚', C.panel2, () => (inp.dash = true), 14, p.dcd / W.stat.dashCd());
    const n = W.near(); if (n) { btn(P.W - 142, B - 152, 128, 42, n.label.length > 7 ? n.label.slice(0, 7) : n.label, () => W.interact(), { fill: '#2f7a66', now: true }); }
    for (let i = 0; i < 3; i++) { const x = P.W - 154 + i * 48, y = B - 202, it = r.bag[i] != null && D.ITEMS[r.bag[i]]; g.globalAlpha = it ? 1 : .45; box(x, y, 44, 44, '#2a1527', it ? D.Q[it.q][2] : C.line); if (it) { spr(Art.icon(it.type, it.q), x + 8, y + 2, 2); btns.push({ x, y, w: 44, h: 44, now: true, fn: () => W.use(i) }); otext(D.TYPES[it.type][0], x + 22, y + 37, 12); } g.globalAlpha = 1; }
    if (w.card > 0) { w.card -= .016; g.globalAlpha = Math.min(1, w.card); g.fillStyle = 'rgba(30,12,30,.78)'; g.fillRect(0, P.H * .4, P.W, 96); text(w.def.name, P.W / 2, P.H * .4 + 36, 28, C.ink, 'center'); text(w.boss ? '小心 ' + w.boss.o.name + '：' + w.boss.o.skills.map(s => D.SK[s]).join('、') : '第 ' + (r.stage + 1) + ' 关，共 ' + W.STAGES + ' 关', P.W / 2, P.H * .4 + 70, 15, C.gold, 'center'); g.globalAlpha = 1; }
  }
  function round(x, y, r, s, c, fn, size, cd) { g.globalAlpha = .88; g.fillStyle = '#170a16'; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (cd > 0) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, -1.57, -1.57 + 6.283 * Math.min(1, cd)); g.fill(); } g.globalAlpha = 1; text(s, x, y, size, '#fff', 'center'); btns.push({ x: x - r - 4, y: y - r - 4, w: r * 2 + 8, h: r * 2 + 8, fn, now: true }); }

  // ---------- 解谜面板 ----------
  function panel() {
    const w = G.w, z = w.pz, pw = Math.min(P.W - 24, 340), x = (P.W - pw) / 2; g.fillStyle = 'rgba(20,8,22,.72)'; g.fillRect(0, 0, P.W, P.H); btns = [];
    if (w.panel === 'code') {
      const h = 470, y = (P.H - h) / 2; box(x, y, pw, h, C.panel, C.gold); text('出口密码锁', P.W / 2, y + 28, 20, C.ink, 'center');
      z.notes.forEach((n, i) => text(n || '第 ' + (i + 1) + ' 张纸条还没找到', x + 20, y + 60 + i * 24, 15, n ? '#f5e7b8' : '#a58a9c'));
      for (let i = 0; i < 3; i++) { box(P.W / 2 - 84 + i * 58, y + 138, 50, 54, '#170a16', C.line); text(z.entry[i] || '', P.W / 2 - 59 + i * 58, y + 166, 28, C.mint, 'center'); }
      const ks = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '关闭', '0', '退'], bw = (pw - 56) / 3;
      ks.forEach((k, i) => btn(x + 20 + (i % 3) * (bw + 8), y + 208 + Math.floor(i / 3) * 60, bw, 52, k, () => (k === '关闭' ? (w.panel = null) : press(k)), { size: 20 }));
    } else {
      const h = 420, y = (P.H - h) / 2, s = 76; box(x, y, pw, h, C.panel, C.gold); text('配电盘', P.W / 2, y + 28, 20, C.ink, 'center'); text('点一格会同时切换上下左右', P.W / 2, y + 56, 14, C.dim, 'center'); text('九格全亮就通电', P.W / 2, y + 76, 14, C.dim, 'center');
      z.cells.forEach((c, i) => { const bx = P.W / 2 - s * 1.5 - 6 + (i % 3) * (s + 6), by = y + 98 + Math.floor(i / 3) * (s + 6); btn(bx, by, s, s, c ? '亮' : '灭', () => { W.flip(z.cells, i); if (z.cells.every(v => v)) { w.panel = null; W.solve('通电了，出口打开'); } }, { fill: c ? '#e0a83a' : '#2a1a2a', ink: c ? '#2a1527' : '#a58a9c', size: 18 }); });
      btn(P.W / 2 - 60, y + h - 58, 120, 44, '关闭', () => (w.panel = null));
    }
  }

  // ---------- 其他页面 ----------
  let sky = null;
  function backdrop(dim) {
    const px = Math.max(3, Math.round(P.W / 110)), W0 = Math.ceil(P.W / px), H0 = Math.ceil(P.H / px);
    if (!sky || sky.w !== W0 || sky.h !== H0) {
      const c = P.mk(W0, H0), q = c.getContext('2d'), r = M.rng(42), R = (x, y, w, h, col) => { q.fillStyle = col; q.fillRect(Math.round(x), Math.round(y), w, h); };
      const bands = ['#2b1430', '#411a3c', '#5e2244', '#862f48', '#b2473f', '#d9673a', '#efa056'], hz = Math.round(H0 * .66);
      bands.forEach((b, i) => { R(0, hz * i / 7, W0, hz / 7 + 1, b); if (i) for (let x = 0; x < W0; x += 2) R(x + (i % 2), hz * i / 7 - 1, 1, 1, b); });
      for (let i = 0; i < 26; i++) R(r() * W0, r() * hz * .35, 1, 1, '#f7d9c4');
      const mx = W0 * .72, my = H0 * .3, mr = 11; for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y < mr * mr) R(mx + x, my + y, 1, 1, (x + 4) * (x + 4) + (y - 3) * (y - 3) < 9 || (x - 4) * (x - 4) + (y + 4) * (y + 4) < 5 ? '#f3c99a' : '#ffe9c2');
      R(0, hz - 10, W0, 12, '#6d2b46'); for (let x = 0; x < W0; x += 7) R(x, hz - 10 - r.i(0, 7), 8, 10, '#6d2b46');
      // 黑楼
      const bx = Math.round(W0 * .1), bw = Math.round(W0 * .5), bt = Math.round(H0 * .4); R(bx, bt, bw, hz - bt + 6, '#1d0f22'); R(bx + 4, bt - 4, bw - 8, 4, '#1d0f22'); R(bx + bw - 12, bt - 14, 2, 12, '#1d0f22'); R(bx + bw - 13, bt - 15, 4, 2, '#ff5a3c');
      for (let y = bt + 4; y < hz - 5; y += 7) for (let x = bx + 4; x < bx + bw - 5; x += 7) { const l = r(); R(x, y, 4, 4, l < .3 ? '#ffc65a' : l < .42 ? '#5fc0b8' : '#3a2038'); R(x + 1, y, 1, 4, '#1d0f22'); R(x + 3, y, 1, 4, '#1d0f22'); }
      R(W0 * .66, hz - 17, W0 * .4, 24, '#2b1430'); for (let x = W0 * .7; x < W0; x += 8) R(x, hz - 12, 4, 3, r() < .4 ? '#ffc65a' : '#4a2442');
      // 围墙、铁丝网
      R(0, hz + 2, W0, 13, '#7a3a42'); R(0, hz + 2, W0, 1, '#c56a4c'); for (let y = 0; y < 3; y++) for (let x = -y * 3 % 8; x < W0; x += 8) R(x, hz + 5 + y * 4, 1, 3, '#5c2a38'); for (let x = 0; x < W0; x += 4) { R(x, hz - 1 - (x % 8 ? 1 : 0), 3, 1, '#1d0f22'); R(x + 1, hz - 2, 1, 4, '#1d0f22'); }
      R(0, hz + 15, W0, H0, '#241a2c'); for (let i = 0; i < W0 * 5; i++) { const y = hz + 13 + r() * (H0 - hz - 10); R(r() * W0, y, 1, r.i(2, 5), r() < .5 ? '#33354a' : '#3d4a4a'); }
      sky = { c, w: W0, h: H0, hz, px };
    }
    g.imageSmoothingEnabled = false; g.drawImage(sky.c, 0, 0, W0 * px, H0 * px);
    if (!dim) { const f = [1, 0, 2, 0][Math.floor(tNow * 9) % 4], yy = (sky.hz + 16) * px, gx = Math.round(P.W * .56), k = Math.max(3, px);
      // 探照灯
      const a = Math.sin(tNow * .6) * .5 + 1.9; g.fillStyle = 'rgba(255,240,180,.16)'; g.beginPath(); const lx = P.W * .14, ly = P.H * .4; g.moveTo(lx, ly); g.lineTo(lx + Math.cos(a - 1.2) * P.H * .8, ly + Math.sin(a - 1.2) * P.H * .8); g.lineTo(lx + Math.cos(a - 1.02) * P.H * .8, ly + Math.sin(a - 1.02) * P.H * .8); g.fill();
      spr(Art.player()[2][f], gx, yy, k); spr(Art.monster(D.MONSTERS[0])[2][f], gx - 34 * k / 1.2, yy, k); spr(Art.monster(D.MONSTERS[5])[2][f % 2], gx - 56 * k / 1.2, yy + 7 * k, k);
    } else { g.fillStyle = 'rgba(32,14,32,' + dim + ')'; g.fillRect(0, 0, P.W, P.H); }
  }
  function title() {
    backdrop(); const y = P.top + P.H * .05, sz = Math.min(64, P.W * .165);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + sz + 'px ' + F; [[5, 5, '#1d0f22'], [0, 0, '#fff3df']].forEach(s => { g.fillStyle = s[2]; g.fillText('夜逃黑楼', P.W / 2 + s[0], y + sz * .6 + s[1]); });
    text('六层楼，一堵墙，天亮前出去', P.W / 2, y + sz * 1.45, 16, '#ffe2c0', 'center');
    const has = P.get('yt_run'), bw = Math.min(240, P.W - 80), x = (P.W - bw) / 2; let b = P.H - P.bottom - (has ? 184 : 128);
    if (has) { btn(x, b, bw, 50, '继续，第 ' + (has.stage + 1) + ' 关', () => start(true), { fill: '#2f7a66', size: 18 }); b += 56; }
    btn(x, b, bw, 50, has ? '重新开始' : '开始逃跑', () => start(false), { fill: C.hot, size: 18 }); b += 58; const h = (bw - 16) / 3;
    btn(x, b, h, 44, '准备', () => (scr = 'prep'), { size: 15 }); btn(x + h + 8, b, h, 44, '图鉴', () => (scr = 'book'), { size: 15 }); btn(x + h * 2 + 16, b, h, 44, P.mute ? '静音' : '有声', () => { P.mute = !P.mute; P.set('yt_mute', P.mute); }, { size: 15 });
    text('地点与人物均为虚构', P.W / 2, P.H - 10, 12, '#c9a8b0', 'center');
  }
  const UPS = [['hp', '锻炼身体', '开局体力 +10', 5, l => 8 + l * 8], ['bag', '藏点东西', '开局多带 1 件消耗品', 3, l => 12 + l * 14], ['shoe', '缝好鞋底', '开局自带更好的鞋', 3, l => 15 + l * 18]];
  function prep() {
    backdrop(.72); const x = 20, w = P.W - 40; let y = P.top + 20; text('行前准备', P.W / 2, y, 28, C.ink, 'center'); text('手上有 ' + meta.ev + ' 份证据，逃跑失败也会保留', P.W / 2, y + 36, 15, C.gold, 'center'); y += 66;
    UPS.forEach(u => { const l = meta.up[u[0]] || 0, c = u[4](l), full = l >= u[3]; box(x, y, w, 92, C.panel, C.line); text(u[1] + '  ' + l + '/' + u[3], x + 16, y + 28, 18); text(u[2], x + 16, y + 58, 15, C.dim); btn(x + w - 100, y + 22, 84, 46, full ? '满了' : c + ' 证据', () => { if (!full && meta.ev >= c) { meta.ev -= c; meta.up[u[0]] = l + 1; save(); P.sfx('pick'); } }, { off: full || meta.ev < c, fill: '#2f7a66', size: 15 }); y += 102; });
    text('逃出 ' + meta.wins + ' 次，最远到第 ' + Math.min(12, meta.best + 1) + ' 关', P.W / 2, y + 14, 15, C.dim, 'center'); btn(P.W / 2 - 80, P.H - P.bottom - 60, 160, 48, '返回', () => (scr = 'title'));
  }
  function bookScreen() {
    backdrop(.82); const tabs = ['地图', '敌人', '首领', '道具'], tw = (P.W - 24 - 18) / 4, y0 = P.top + 4, list = [D.MAPS, D.MONSTERS, D.BOSSES, D.ITEMS][book.tab].filter(i => i.layer === book.L), rh = 66, top = y0 + 108, bot = P.H - P.bottom - 64;
    book.max = Math.max(0, list.length * rh - (bot - top)); book.y = Math.min(book.y, book.max);
    g.save(); g.beginPath(); g.rect(0, top, P.W, bot - top); g.clip();
    list.forEach((o, i) => {
      const y = top + i * rh - book.y; if (y < top - rh || y > bot) return; box(12, y, P.W - 24, rh - 6, C.panel, C.line); let a = o.name, b = '', c = C.ink;
      if (book.tab === 0) { b = { rooms: '房间', hall: '大厅', crates: '货堆', maze: '迷道', yard: '空场', canal: '水道' }[o.style] + ' ' + o.w + '×' + o.h + '，' + { key: '找门禁卡', code: '解密码', seq: '按顺序合闸', lights: '修配电盘' }[o.puzzle]; g.fillStyle = D.LAYERS[o.layer].floor; g.fillRect(24, y + 12, 36, 36); g.fillStyle = D.LAYERS[o.layer].face; g.fillRect(24, y + 12, 36, 12); g.fillStyle = D.LAYERS[o.layer].cover; g.fillRect(42, y + 32, 12, 10); }
      if (book.tab === 1) { b = D.KINDS[o.kind].d; const s = Art.monster(o)[0][0]; spr(s, 42 - s.width, y + 30 - s.height, 2); if (o.elite) c = C.gold; }
      if (book.tab === 2) { b = '体力 ' + o.hp + '，' + o.skills.map(s => D.SK[s]).join('、'); const s = Art.boss(o)[0][0]; spr(s, 42 - s.width * .8, y + 30 - s.height * .8, 1.6); }
      if (book.tab === 3) { b = D.TYPES[o.type][0] + '，' + o.text; c = D.Q[o.q][2]; a = o.name + '（' + D.Q[o.q][0] + '）'; spr(Art.icon(o.type, o.q), 22, y + 10, 3); }
      text(a, 76, y + 20, 16, c); text(b, 76, y + 42, 14, C.dim);
    });
    g.restore();
    tabs.forEach((t, i) => btn(12 + i * (tw + 6), y0, tw, 44, t, () => { book.tab = i; book.y = 0; }, { fill: book.tab === i ? C.hot : C.panel2, size: 15 }));
    const lw = (P.W - 24 - 20) / 6; for (let i = 0; i < 6; i++) btn(12 + i * (lw + 4), y0 + 52, lw, 40, i + 1 + '层', () => { book.L = i; book.y = 0; }, { fill: book.L === i ? '#2f7a66' : C.panel2, size: 14 });
    text('本层 ' + list.length + ' 项', 16, P.H - P.bottom - 32, 14, C.dim); btn(P.W / 2 - 60, P.H - P.bottom - 56, 120, 46, '返回', () => { scr = 'title'; });
  }
  function perkScreen() {
    backdrop(.76); const r = G.run, y0 = Math.max(P.top + 20, P.H * .12); text('又过了一关', P.W / 2, y0, 28, C.ink, 'center'); text('下一关：' + D.LAYERS[Math.floor(r.stage / 2)].name + (r.stage % 2 ? '，有首领' : ''), P.W / 2, y0 + 36, 16, C.gold, 'center');
    const w = Math.min(P.W - 40, 360), x = (P.W - w) / 2; perks.forEach((p, i) => { const y = y0 + 70 + i * 100; btn(x, y, w, 88, '', () => takePerk(i), { edge: C.gold }); text(p.name + (r.perks[p.id] ? '  已有 ' + r.perks[p.id] : ''), P.W / 2, y + 28, 19, C.ink, 'center'); text(p.text, P.W / 2, y + 58, 15, C.dim, 'center'); });
    text('体力 ' + Math.ceil(r.hp) + '/' + r.max + '，证据 ' + r.ev, P.W / 2, y0 + 388, 15, C.dim, 'center');
  }
  function pause() {
    g.fillStyle = 'rgba(28,12,30,.84)'; g.fillRect(0, 0, P.W, P.H); btns = []; const r = G.run; let y = P.top + 26; text('暂停', P.W / 2, y, 28, C.ink, 'center'); y += 40;
    ['weapon', 'shoes', 'coat', 'armor', 'tool'].forEach(t => { const it = r.eq[t] != null && D.ITEMS[r.eq[t]]; box(20, y, P.W - 40, 42, C.panel, C.line); text(D.TYPES[t][0], 34, y + 21, 14, C.dim); text(it ? it.name : '空', 84, y + 21, 15, it ? D.Q[it.q][2] : '#a58a9c'); if (it) text(it.text, P.W - 34, y + 21, 14, C.ink, 'right'); y += 48; });
    const ps = D.PERKS.filter(p => r.perks[p.id]).map(p => p.name + (r.perks[p.id] > 1 ? '×' + r.perks[p.id] : '')).join('、'); if (ps) y += wrap('强化：' + ps, 24, y + 14, 14, P.W - 48, C.gold) + 10;
    if (!P.isWx && P.W > 440) wrap('键盘：WASD 走，Shift 轻步，J 打，K 翻滚，E 互动，1 2 3 用道具', 24, y + 14, 14, P.W - 48, C.dim);
    const b = P.H - P.bottom; btn(P.W / 2 - 100, b - 124, 200, 52, '继续', () => (scr = 'play'), { fill: C.hot, size: 18 }); btn(P.W / 2 - 100, b - 62, 200, 48, '回标题（本关重来）', () => { scr = 'title'; }, { size: 15 });
  }
  function end() {
    backdrop(.7); const r = G.run, e = endInfo; let y = Math.max(P.top + 30, P.H * .12); text(e.win ? '你翻过了最后一道墙' : '这次没跑掉', P.W / 2, y, Math.min(30, P.W / 11), e.win ? C.mint : C.ink, 'center');
    y += 40; if (!e.win) text('在第 ' + (r.stage + 1) + ' 关被' + (r.by || '守卫') + '拦下', P.W / 2, y, 16, C.dim, 'center'); else text('你带着证据到了警察局', P.W / 2, y, 16, C.dim, 'center');
    y += 34; const cells = [['证据', r.ev], ['放倒敌人', r.ko], ['放倒首领', r.bossKo], ['用时', Math.floor(r.time / 60) + '分' + Math.floor(r.time % 60) + '秒']], cw = (P.W - 50) / 2;
    cells.forEach((c, i) => { const x = 20 + (i % 2) * (cw + 10), yy = y + Math.floor(i / 2) * 74; box(x, yy, cw, 66, C.panel, C.line); text('' + c[1], x + cw / 2, yy + 26, 24, C.gold, 'center'); text(c[0], x + cw / 2, yy + 50, 14, C.dim, 'center'); }); y += 164;
    box(20, y, P.W - 40, 112, '#5a2a28', C.hot); wrap(e.tip, 36, y + 24, 16, P.W - 72, C.ink); text('境外求助：外交部领保热线', 36, y + 72, 14, '#ffd9b8'); text('+86-10-12308（24 小时）', 36, y + 92, 14, '#ffd9b8');
    const b = P.H - P.bottom; btn(P.W / 2 - 110, b - 118, 220, 52, '再跑一次', () => start(false), { fill: C.hot, size: 18 }); btn(P.W / 2 - 110, b - 58, 220, 46, '回标题', () => (scr = 'title'));
  }

  // ---------- 主循环 ----------
  const tileOpen = e => W.tileAt(e.x, e.y) !== 1;
  function step(dt) {
    if (scr !== 'play') return; const w = G.w; if (w.panel) return;
    const kx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), ky = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (!joy && !G.bot) { inp.x = kx; inp.y = ky; } inp.sneak = !!(keys.ShiftLeft || keys.ShiftRight);
    W.update(dt, inp); inp.atk = inp.dash = false;
    if (w.ended === 'dead') finish(false); else if (w.ended === 'next') cleared();
  }
  function draw() {
    btns = []; g.setTransform(P.dpr, 0, 0, P.dpr, 0, 0);
    if (scr === 'title') title(); else if (scr === 'prep') prep(); else if (scr === 'book') bookScreen(); else if (scr === 'perk') perkScreen(); else if (scr === 'end') end();
    else { hud(drawWorld()); if (scr === 'pause') pause(); else if (G.w.panel) panel(); }
  }
  let last = 0;
  function loop(ts) { const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; tNow += dt; if (!G.manual) step(dt); draw(); P.raf(loop); }
  G.dbg = { step, draw, start, enter, inp, scr: v => (v ? (scr = v) : scr), book, takePerk, meta };
  P.raf(loop);
})();
