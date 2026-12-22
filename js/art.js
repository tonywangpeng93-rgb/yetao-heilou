// 全部像素美术都由代码画出，不需要图片文件
(function () {
  const G = (typeof GameGlobal !== 'undefined' ? GameGlobal : window).G, P = G.P, D = G.D;
  function buf(w, h) {
    const a = new Array(w * h).fill(null);
    return {
      a, w, h,
      r(x, y, rw, rh, c) { for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) if (i >= 0 && j >= 0 && i < w && j < h) a[j * w + i] = c; return this; },
      out(col, outline) {
        const c = P.mk(w, h), g = c.getContext('2d'), has = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[y * w + x];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let v = a[y * w + x];
          if (!v && outline !== false && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1))) v = col || '#1a1020';
          if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); }
        }
        return c;
      }
    };
  }
  const SKIN = ['#f0c29a', '#d99e72', '#b97a50', '#e6b088'], HAIR = ['#2a1b22', '#4b2f26', '#1e2430', '#6b6b70'];
  const SHIRT = ['#3f5f8a', '#7a3b3b', '#4b6b46', '#6a4a7c', '#8a6a35', '#38706e', '#5a5a66', '#a2543a', '#2f3f5f', '#7c7f56'];
  const dark = (c, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(c.substr(i, 2), 16) * k))).toString(16).padStart(2, '0')).join('');

  // 方向 0 下 1 左 2 右 3 上；帧 0-2
  function human(o, dir, f) {
    const b = buf(18, 21), s = o.shirt, sd = dark(s, .72), sk = o.skin, h = o.hair, wide = o.wide ? 1 : 0;
    const l = f === 1 ? -1 : 0, r = f === 2 ? -1 : 0;
    b.r(5, 15, 3, 4 + l, o.pants).r(10, 15, 3, 4 + r, o.pants).r(5, 18 + l, 3, 1, '#1d1a20').r(10, 18 + r, 3, 1, '#1d1a20');
    b.r(4 - wide, 9, 10 + wide * 2, 6, s).r(4 - wide, 13, 10 + wide * 2, 2, sd);
    const ay = f === 1 ? 1 : 0, by = f === 2 ? 1 : 0;
    if (dir === 0 || dir === 3) b.r(2 - wide, 9 + ay, 2, 5, sd).r(14 + wide, 9 + by, 2, 5, sd).r(2 - wide, 13 + ay, 2, 1, sk).r(14 + wide, 13 + by, 2, 1, sk);
    else b.r(8, 10 + ay, 3, 4, sd).r(8, 13 + ay, 3, 1, sk);
    b.r(4, 2, 10, 7, sk);
    if (dir === 0) { b.r(4, 1, 10, 3, h).r(4, 4, 1, 2, h).r(13, 4, 1, 2, h).r(6, 5, 2, 2, '#20151c').r(10, 5, 2, 2, '#20151c').r(6, 5, 1, 1, '#fff').r(10, 5, 1, 1, '#fff'); }
    if (dir === 3) b.r(4, 1, 10, 7, h);
    if (dir === 1) b.r(4, 1, 10, 3, h).r(9, 4, 5, 4, h).r(5, 5, 2, 2, '#20151c');
    if (dir === 2) b.r(4, 1, 10, 3, h).r(4, 4, 5, 4, h).r(11, 5, 2, 2, '#20151c');
    if (o.hat === 1) { b.r(4, 0, 10, 3, o.hc).r(4, 2, 10, 1, dark(o.hc, .6)); if (dir === 0) b.r(3, 3, 12, 1, dark(o.hc, .5)); if (dir === 1) b.r(1, 3, 6, 1, dark(o.hc, .5)); if (dir === 2) b.r(11, 3, 6, 1, dark(o.hc, .5)); }
    if (o.hat === 2) { b.r(3, 0, 12, 4, o.hc).r(3, 3, 12, 1, dark(o.hc, .7)); if (dir === 0) b.r(8, 1, 2, 2, '#ffe28a'); }
    if (o.hat === 3) { b.r(3, 4, 1, 4, '#22252c').r(14, 4, 1, 4, '#22252c').r(4, 0, 10, 1, '#22252c'); }
    if (o.hat === 4 && dir === 0) b.r(5, 5, 8, 2, '#16131a').r(6, 5, 1, 1, '#8fd0d8').r(10, 5, 1, 1, '#8fd0d8');
    if (o.tie && dir === 0) b.r(8, 9, 2, 5, o.tie).r(7, 9, 1, 1, '#fff').r(10, 9, 1, 1, '#fff');
    if (o.badge && dir === 0) b.r(11, 10, 2, 2, '#ffd86b');
    if (o.pack && dir !== 0) b.r(dir === 3 ? 5 : dir === 1 ? 11 : 4, 9, dir === 3 ? 8 : 3, 5, o.pack);
    if (o.stick) { const x = dir === 1 ? 6 : dir === 3 ? 2 : 15; b.r(x, 8 + by, 1, 7, o.stick); }
    return b.out();
  }
  function boss(o, dir, f) {
    const b = buf(28, 32), s = o.shirt, sd = dark(s, .7), sl = dark(s, 1.3), sk = o.skin;
    const l = f === 1 ? -2 : 0, r = f === 2 ? -2 : 0;
    b.r(7, 24, 5, 6 + l, o.pants).r(16, 24, 5, 6 + r, o.pants).r(6, 28 + l, 6, 2, '#17141a').r(16, 28 + r, 6, 2, '#17141a');
    b.r(5, 12, 18, 13, s).r(5, 21, 18, 4, sd).r(4, 12, 4, 3, o.trim).r(20, 12, 4, 3, o.trim);
    const ay = f === 1 ? 1 : 0, by = f === 2 ? 1 : 0;
    b.r(2, 13 + ay, 4, 9, sl).r(22, 13 + by, 4, 9, sd).r(2, 21 + ay, 4, 3, sk).r(22, 21 + by, 4, 3, sk);
    if (dir === 0) { b.r(11, 12, 6, 9, '#ece4d4').r(13, 13, 2, 7, o.trim).r(5, 20, 18, 2, '#1d181c').r(12, 20, 4, 2, '#ffd35c'); }
    b.r(7, 2, 14, 11, sk);
    if (dir === 3) b.r(7, 1, 14, 10, o.hair); else {
      b.r(7, 1, 14, 4, o.hair);
      const e = dir === 1 ? -3 : dir === 2 ? 3 : 0;
      if (o.face % 3 === 0) b.r(8 + e, 6, 5, 3, '#141018').r(15 + e, 6, 5, 3, '#141018').r(13 + e, 7, 2, 1, '#141018').r(9 + e, 6, 1, 1, '#9ad');
      else b.r(9 + e, 7, 3, 2, '#fff').r(16 + e, 7, 3, 2, '#fff').r(10 + e, 7, 2, 2, '#c3262e').r(16 + e, 7, 2, 2, '#c3262e').r(9 + e, 5, 4, 1, o.hair).r(15 + e, 5, 4, 1, o.hair);
      if (o.face % 4 === 1) b.r(10 + e, 10, 8, 2, o.hair);
      if (o.face % 4 === 2) b.r(17 + e, 5, 1, 6, '#a8433e');
      if (o.face % 4 === 3) b.r(8, 10, 12, 3, o.trim);
    }
    if (o.hat === 1) b.r(5, 0, 18, 3, s).r(4, 3, 20, 1, sd).r(12, 0, 4, 2, '#ffd35c');
    if (o.hat === 2) b.r(6, 0, 16, 5, o.trim).r(6, 4, 16, 1, dark(o.trim, .6));
    if (o.hat === 3) b.r(12, 0, 4, 3, o.trim).r(11, 1, 6, 1, o.trim);
    if (o.hat === 4) b.r(6, 0, 16, 2, '#22252c').r(5, 4, 2, 6, '#22252c').r(21, 4, 2, 6, '#22252c');
    return b.out('#120a14');
  }
  function dog(c, dir, f) {
    const b = buf(18, 14), d = dark(c, .7), l = f === 1 ? 1 : 0;
    if (dir === 0 || dir === 3) { b.r(6, 5, 6, 6, c).r(6, 10 + l, 2, 2, d).r(10, 11 - l, 2, 2, d).r(5, 1, 8, 6, c).r(4, 1, 2, 3, d).r(12, 1, 2, 3, d); if (dir === 0) b.r(6, 3, 1, 1, '#111').r(11, 3, 1, 1, '#111').r(8, 5, 2, 1, '#111'); }
    else { b.r(4, 5, 10, 4, c).r(4 + l, 9, 2, 3, d).r(11 - l, 9, 2, 3, d).r(1, 2, 6, 5, c).r(4, 1, 2, 2, d).r(2, 4, 1, 1, '#111').r(1, 5, 1, 1, '#111').r(14, 3, 1, 3, c); }
    let cv = b.out(); if (dir === 2) cv = flip(cv); return cv;
  }
  function flip(c) { const o = P.mk(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; }
  const cam = c => buf(14, 14).r(5, 0, 4, 3, '#4a4d57').r(2, 3, 10, 6, c).r(2, 7, 10, 2, dark(c, .7)).r(5, 5, 4, 3, '#141018').r(6, 6, 2, 1, '#ff4b4b').out();
  const drone = f => buf(18, 12).r(6, 4, 6, 5, '#d5d9da').r(7, 6, 4, 2, '#22252c').r(8, 6, 1, 1, '#ff4b4b').r(3, 4, 12, 1, '#767c84').r(f ? 0 : 2, 2, f ? 6 : 3, 1, '#aab').r(f ? 12 : 13, 2, f ? 6 : 3, 1, '#aab').out();
  const lamp = buf(14, 16).r(3, 1, 8, 6, '#e8e3d0').r(4, 2, 6, 4, '#fff6b8').r(6, 7, 2, 6, '#555a60').r(3, 13, 8, 2, '#3b3e44').out();

  const cache = {};
  function sheet(key, make) {
    if (cache[key]) return cache[key];
    const s = []; for (let d = 0; d < 4; d++) { s.push([0, 1, 2].map(f => make(d, f))); } return (cache[key] = s);
  }
  const PLAYER = { shirt: '#e2683c', pants: '#34506b', skin: '#f0c29a', hair: '#2a1b22', pack: '#f2c14e' };
  const A = (G.Art = {
    dark, human,
    player: () => sheet('p', (d, f) => human(PLAYER, d, f)),
    guise: () => sheet('pg', (d, f) => human({ shirt: '#3f5f8a', pants: '#22252c', skin: '#f0c29a', hair: '#2a1b22', hat: 1, hc: '#2b3f63', badge: 1 }, d, f)),
    monster(m) {
      const k = m.kind, l = m.look;
      if (k === 'dog') return sheet('d' + l % 5, (d, f) => dog(['#8a5a36', '#4a4048', '#c08a4e', '#6b6b70', '#33262a'][l % 5], d, f));
      if (k === 'camera') return sheet('c' + l % 3, () => cam(['#e4e2da', '#9aa3a8', '#d7b65a'][l % 3]));
      if (k === 'drone') return sheet('dr', (d, f) => drone(f));
      if (k === 'light') return sheet('l', () => lamp);
      const hat = { guard: 1, sentry: 1, runner: 0, heavy: 2, shooter: 4, caller: 3 }[k], sh = SHIRT[(l + m.layer * 3) % 10];
      return sheet('m' + m.id, (d, f) => human({
        shirt: k === 'heavy' ? '#4a4f58' : sh, pants: ['#25222b', '#3b3f33', '#2e3a4a'][l % 3], skin: SKIN[l % 4], hair: HAIR[(l >> 2) % 4], hat, hc: k === 'heavy' ? '#6d747e' : dark(sh, .75),
        badge: k === 'guard', wide: k === 'heavy', tie: m.layer === 2 ? '#a2262e' : null, stick: k === 'heavy' || k === 'guard' ? '#2b2126' : k === 'shooter' ? '#c9ccd2' : null
      }, d, f));
    },
    boss: b => sheet('b' + b.id, (d, f) => boss({
      shirt: SHIRT[(b.id * 3 + b.layer) % 10], pants: ['#1f1c26', '#33302a', '#26323f'][b.id % 3], skin: SKIN[b.id % 4], hair: HAIR[(b.id >> 1) % 4],
      trim: ['#ffcf4a', '#e0484a', '#5fd0c0', '#f2efe6', '#e58b2e', '#9c6be0'][(b.id * 5 + b.layer) % 6], hat: b.id % 5, face: (b.id * 7) % 12
    }, d, f)),
    icon(type, q) {
      const k = 'i' + type + q; if (cache[k]) return cache[k];
      const c = D.Q[q][2], d = dark(c, .6), b = buf(14, 14);
      ({
        weapon: () => { for (let i = 0; i < 8; i++) b.r(3 + i, 9 - i, 2, 2, c); b.r(2, 10, 3, 2, d); },
        shoes: () => b.r(3, 3, 4, 7, c).r(3, 8, 9, 3, c).r(3, 11, 9, 1, d), coat: () => b.r(3, 2, 8, 10, c).r(1, 3, 2, 6, d).r(11, 3, 2, 6, d).r(6, 2, 2, 10, d),
        armor: () => b.r(2, 2, 10, 6, c).r(3, 8, 8, 2, c).r(5, 10, 4, 2, d).r(6, 3, 2, 6, d), tool: () => b.r(5, 2, 4, 4, c).r(6, 5, 2, 7, d).r(4, 2, 1, 3, c).r(9, 2, 1, 3, c),
        heal: () => b.r(2, 3, 10, 9, '#f3ede0').r(6, 4, 2, 7, '#d8403f').r(4, 6, 6, 2, '#d8403f').r(2, 11, 10, 1, c), decoy: () => b.r(5, 1, 4, 3, d).r(3, 4, 8, 8, c).r(4, 5, 1, 4, '#fff'),
        smoke: () => b.r(4, 4, 6, 8, d).r(4, 6, 6, 2, c).r(3, 1, 4, 2, '#cfd3d4').r(7, 2, 4, 2, '#eef0ee'), emp: () => b.r(6, 1, 4, 5, c).r(4, 5, 5, 2, c).r(5, 7, 3, 5, c),
        guise: () => b.r(2, 3, 10, 8, c).r(3, 5, 3, 3, d).r(7, 5, 4, 1, d).r(7, 7, 4, 1, d), stun: () => b.r(6, 1, 2, 12, c).r(1, 6, 12, 2, c).r(4, 4, 6, 6, '#fff7c8')
      })[type]();
      return (cache[k] = b.out());
    },
    obj(name) {
      const k = 'o' + name; if (cache[k]) return cache[k];
      const b = buf(16, 18);
      ({
        card: () => b.r(3, 6, 10, 7, '#f2efe6').r(3, 7, 10, 2, '#e0484a').r(4, 10, 3, 2, '#5fd0c0'), note: () => b.r(4, 4, 8, 10, '#f5e7b8').r(5, 6, 6, 1, '#9a7b4a').r(5, 8, 6, 1, '#9a7b4a').r(5, 10, 4, 1, '#9a7b4a'),
        fuse: () => b.r(5, 4, 6, 9, '#8fd0d8').r(5, 3, 6, 2, '#caa24a').r(5, 12, 6, 2, '#caa24a').r(7, 6, 2, 5, '#fff'), ev: () => b.r(3, 5, 10, 9, '#caa06a').r(3, 4, 5, 2, '#caa06a').r(4, 7, 8, 5, '#f7f1e0').r(5, 8, 4, 1, '#d8403f').r(5, 10, 6, 1, '#777'),
        locker: () => b.r(2, 0, 12, 16, '#7e95a0').r(3, 1, 10, 14, '#97adb5').r(5, 3, 6, 1, '#4d616b').r(5, 5, 6, 1, '#4d616b').r(10, 8, 2, 3, '#ffd35c').r(3, 16, 2, 1, '#333').r(11, 16, 2, 1, '#333'),
        lockerin: () => b.r(2, 0, 12, 16, '#7e95a0').r(3, 1, 10, 14, '#97adb5').r(5, 3, 6, 3, '#17121a').r(6, 4, 1, 1, '#fff').r(9, 4, 1, 1, '#fff').r(10, 8, 2, 3, '#ffd35c'),
        door: () => b.r(1, 0, 14, 17, '#5a3430').r(2, 1, 12, 15, '#8c4a3c').r(4, 3, 8, 5, '#5a3430').r(11, 9, 2, 3, '#e0484a'), dooropen: () => b.r(1, 0, 14, 17, '#8fe0b0').r(3, 2, 10, 15, '#10382c').r(5, 4, 6, 13, '#d9ffe6'),
        sw0: () => b.r(3, 2, 10, 13, '#565b64').r(6, 8, 4, 5, '#e0484a').r(5, 13, 6, 1, '#2a2c31'), sw1: () => b.r(3, 2, 10, 13, '#565b64').r(6, 4, 4, 5, '#7fe08a').r(5, 13, 6, 1, '#2a2c31'),
        trap: () => b.r(2, 9, 12, 2, '#8a8f96').r(3, 7, 1, 2, '#c9ccd2').r(6, 7, 1, 2, '#c9ccd2').r(9, 7, 1, 2, '#c9ccd2').r(12, 7, 1, 2, '#c9ccd2')
      })[name]();
      return (cache[k] = b.out());
    },
    // 整张地图预渲染成一张画布
    ground(m) {
      const T = D.LAYERS[m.def.layer], c = P.mk(m.w * 16, m.h * 16), g = c.getContext('2d'), r = G.Map.rng(m.seed + 5);
      const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, at = (x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? 1 : m.g[y * m.w + x]);
      const out = m.def.layer === 5 || m.def.style === 'yard';
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const t = at(x, y), X = x * 16, Y = y * 16;
        if (t !== 1) {
          R(X, Y, 16, 16, (x + y) % 2 ? T.floor : T.floor2);
          if (out) for (let i = 0; i < 3; i++) R(X + r.i(0, 13), Y + r.i(0, 14), 2, 1, dark(T.floor, r() < .5 ? 1.15 : .85));
          else { R(X, Y + 15, 16, 1, dark(T.floor2, .9)); R(X + 15, Y, 1, 16, dark(T.floor2, .9)); if (r() < .12) R(X + r.i(2, 10), Y + r.i(2, 10), 3, 2, dark(T.floor, .8)); }
          if (at(x, y - 1) === 1) R(X, Y, 16, 4, 'rgba(20,8,20,.32)');
          if (at(x - 1, y) === 1) R(X, Y, 2, 16, 'rgba(20,8,20,.2)');
        }
        if (t === 1) {
          if (at(x, y + 1) !== 1) { // 露出正面的墙
            R(X, Y, 16, 16, T.face); R(X, Y, 16, 5, T.top); R(X, Y + 5, 16, 1, T.wall); R(X, Y + 14, 16, 2, dark(T.face, .65));
            for (let i = 0; i < 2; i++) { R(X, Y + 8 + i * 3, 16, 1, dark(T.face, .85)); R(X + (i ? 4 : 10), Y + 6 + i * 3, 1, 3, dark(T.face, .85)); }
            if (r() < .09) { R(X + 4, Y + 6, 8, 6, '#2a1d2a'); R(X + 5, Y + 7, 6, 4, r() < .5 ? '#ffd98a' : '#7fb6c0'); R(X + 7, Y + 7, 1, 4, '#2a1d2a'); }
          } else { R(X, Y, 16, 16, T.top); if (r() < .2) R(X + r.i(1, 12), Y + r.i(1, 12), 3, 1, dark(T.top, 1.3)); }
          for (const [dx, dy, a] of [[-1, 0, [X, Y, 1, 16]], [1, 0, [X + 15, Y, 1, 16]], [0, -1, [X, Y, 16, 1]]]) if (at(x + dx, y + dy) !== 1) R(a[0], a[1], a[2], a[3], T.wall);
        }
        if (t === 2) { const w = '#9a6a3e'; R(X, Y + 1, 16, 15, '#4a2e22'); R(X + 1, Y + 1, 14, 6, dark(w, 1.25)); R(X + 1, Y + 7, 14, 8, w); R(X + 1, Y + 10, 14, 1, dark(w, .7)); R(X + 4, Y + 7, 1, 8, dark(w, .7)); R(X + 11, Y + 7, 1, 8, dark(w, .7)); R(X + 6, Y + 3, 4, 2, '#e9d9b4'); }
        if (t === 5) { R(X, Y + 13, 16, 3, 'rgba(20,8,20,.35)'); R(X, Y + 4, 16, 8, '#caa57a'); R(X, Y + 4, 16, 1, '#e8cfa6'); R(X, Y + 11, 16, 3, '#7c5a44'); if ((x * 7 + y) % 3) { R(X + 4, Y + 1, 8, 6, '#22252c'); R(X + 5, Y + 2, 6, 4, ['#5fd0c0', '#7fa8e0', '#e59a5a'][(x + y) % 3]); } else R(X + 4, Y + 6, 5, 4, '#f2efe6'); }
        if (t === 4) { R(X, Y, 16, 16, '#2f7486'); R(X, Y, 16, 16, (x + y) % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.05)'); R(X + r.i(1, 9), Y + r.i(2, 6), 5, 1, '#63aebb'); R(X + r.i(1, 9), Y + r.i(9, 13), 4, 1, '#4b94a4'); }
        if (t === 3) {
          if (out) { for (let i = 0; i < 9; i++) { const a = r.i(0, 14), b = r.i(2, 9); R(X + a, Y + b, 2, 7, i % 3 ? T.cover : dark(T.cover, 1.35)); R(X + a, Y + b + 5, 2, 2, dark(T.cover, .6)); } }
          else { R(X + 1, Y + 1, 14, 14, dark(T.cover, .55)); R(X + 1, Y + 1, 14, 9, T.cover); for (let i = 0; i < 4; i++) R(X + 2 + i * 4, Y + 1, 1, 12, dark(T.cover, .75)); R(X + 1, Y, 14, 1, '#e9e2d0'); }
        }
      }
      return c;
    }
  });
})();
