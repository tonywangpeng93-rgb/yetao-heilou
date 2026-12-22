// 地图随机生成。格子：0 地面 1 墙 2 高障碍（挡路挡视线） 3 遮蔽（站进去不易被发现） 4 浅水（减速） 5 矮障碍（挡路不挡视线）
(function () {
  const G = (typeof GameGlobal !== 'undefined' ? GameGlobal : window).G;
  function rng(seed) {
    let a = seed >>> 0;
    const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.i = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    return f;
  }
  const solid = t => t === 1 || t === 2 || t === 5;
  const opaque = t => t === 1 || t === 2;

  function bfs(m, sx, sy, out) {
    const d = out || new Int16Array(m.w * m.h); d.fill(-1);
    const q = [sy * m.w + sx]; d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) {
      const c = q[i];
      for (const o of [1, -1, m.w, -m.w]) { const n = c + o; if (d[n] < 0 && !solid(m.g[n])) { d[n] = d[c] + 1; q.push(n); } }
    }
    return d;
  }
  function divide(m, r, x, y, w, h, min) {
    if (w < min * 2 + 1 && h < min * 2 + 1) return;
    const vert = w >= min * 2 + 1 && (h < min * 2 + 1 || w > h || (w === h && r() < .5));
    if (vert) {
      const c = x + min + Math.floor(r() * (w - min * 2));
      for (let j = y; j < y + h; j++) m.g[j * m.w + c] = 1;
      gaps(r, h).forEach(k => { for (const e of [0, 1]) if (k + e < h) m.g[(y + k + e) * m.w + c] = 0; });
      divide(m, r, x, y, c - x, h, min); divide(m, r, c + 1, y, x + w - c - 1, h, min);
    } else {
      const c = y + min + Math.floor(r() * (h - min * 2));
      for (let i = x; i < x + w; i++) m.g[c * m.w + i] = 1;
      gaps(r, w).forEach(k => { for (const e of [0, 1]) if (k + e < w) m.g[c * m.w + x + k + e] = 0; });
      divide(m, r, x, y, w, c - y, min); divide(m, r, x, c + 1, w, y + h - c - 1, min);
    }
  }
  function gaps(r, len) {
    const a = Math.floor(r() * Math.max(1, len - 1)), o = [a];
    if (len > 7) o.push((a + Math.floor(len / 2)) % (len - 1));
    return o;
  }
  function rect(m, x, y, w, h, t) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i > 0 && j > 0 && i < m.w - 1 && j < m.h - 1) m.g[j * m.w + i] = t; }
  function blob(m, r, t, n) {
    let x = r.i(2, m.w - 3), y = r.i(2, m.h - 3);
    for (let i = 0; i < n; i++) { const c = y * m.w + x; if (m.g[c] === 0) m.g[c] = t; const o = r.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); x = Math.max(1, Math.min(m.w - 2, x + o[0])); y = Math.max(1, Math.min(m.h - 2, y + o[1])); }
  }
  const STYLE = {
    rooms(m, r) { divide(m, r, 1, 1, m.w - 2, m.h - 2, 5); for (let i = 0; i < 9; i++) rect(m, r.i(2, m.w - 4), r.i(2, m.h - 3), r.i(1, 2), 1, r() < .5 ? 5 : 2); for (let i = 0; i < 7; i++) blob(m, r, 3, 4); },
    maze(m, r) { divide(m, r, 1, 1, m.w - 2, m.h - 2, 3); for (let i = 0; i < 10; i++) blob(m, r, 3, 3); },
    hall(m, r) {
      const gap = r.i(3, 4);
      for (let y = 4; y < m.h - 4; y += gap) for (let x = 2 + r.i(0, 1); x < m.w - 3;) { const l = r.i(2, 4); if (r() < .82) rect(m, x, y, Math.min(l, m.w - 2 - x), 1, r() < .3 ? 2 : 5); x += l + r.i(1, 2); }
      for (let i = 0; i < 3; i++) { const y = r.i(6, m.h - 7), a = r.i(1, m.w - 9); rect(m, a, y, r.i(4, 7), 1, 1); }
      for (let i = 0; i < 9; i++) blob(m, r, 3, 4);
    },
    crates(m, r) { for (let i = 0; i < m.w * m.h / 13; i++) { const w = r.i(1, 3), h = w > 1 ? r.i(1, 2) : r.i(1, 3); rect(m, r.i(1, m.w - 4), r.i(2, m.h - 4), w, h, r() < .75 ? 2 : 5); } for (let i = 0; i < 8; i++) blob(m, r, 3, 3); },
    yard(m, r) { for (let i = 0; i < 9; i++) { const v = r() < .5, l = r.i(3, 7); rect(m, r.i(2, m.w - 5), r.i(3, m.h - 6), v ? 1 : l, v ? l : 1, 1); } for (let i = 0; i < 10; i++) rect(m, r.i(2, m.w - 3), r.i(2, m.h - 3), r.i(1, 2), 1, 2); for (let i = 0; i < 16; i++) blob(m, r, 3, 9); },
    canal(m, r) {
      divide(m, r, 1, 1, m.w - 2, m.h - 2, 6);
      const y = r.i(6, m.h - 9), x = r.i(5, m.w - 7);
      for (let i = 1; i < m.w - 1; i++) for (let k = 0; k < 3; k++) if (r() < .93) m.g[(y + k) * m.w + i] = 4;
      for (let j = 1; j < m.h - 1; j++) for (let k = 0; k < 2; k++) if (r() < .93) m.g[j * m.w + x + k] = 4;
      for (let i = 0; i < 8; i++) blob(m, r, 3, 4);
    }
  };
  function generate(def, seed) {
    for (let t = 0; t < 60; t++) {
      const r = rng(seed + t * 7919), m = { w: def.w, h: def.h, g: new Uint8Array(def.w * def.h), def, seed };
      STYLE[def.style](m, r);
      for (let x = 0; x < m.w; x++) { m.g[x] = m.g[(m.h - 1) * m.w + x] = 1; }
      for (let y = 0; y < m.h; y++) { m.g[y * m.w] = m.g[y * m.w + m.w - 1] = 1; }
      const sx = r.i(2, m.w - 3), sy = m.h - 3;
      rect(m, sx - 1, sy, 3, 2, 0);
      const d = bfs(m, sx, sy);
      let open = 0, reach = 0;
      for (let i = 0; i < m.g.length; i++) if (!solid(m.g[i])) { open++; if (d[i] >= 0) reach++; else m.g[i] = 1; }
      if (reach < open * .8 || reach < m.w * m.h * .4) continue;
      // 出口：离起点远、背靠墙的地面
      const ex = [];
      for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { const c = y * m.w + x; if (m.g[c] === 0 && d[c] > 0 && m.g[c - m.w] === 1) ex.push(c); }
      ex.sort((a, b) => d[b] - d[a]);
      if (!ex.length || d[ex[0]] < 14) continue;
      const e = ex[r.i(0, Math.min(5, ex.length - 1))];
      m.start = { x: sx, y: sy }; m.exit = { x: e % m.w, y: Math.floor(e / m.w) }; m.dist = d; m.r = r;
      const used = [[sx, sy], [m.exit.x, m.exit.y]];
      // 取 n 个可达、彼此分散的点
      m.spots = (n, fromStart, apart) => {
        const out = []; let a = apart;
        for (let k = 0; out.length < n && k < 4000; k++) {
          if (k % 400 === 399) { a = Math.max(1, a - 1); fromStart = Math.max(2, fromStart - 2); }
          const x = r.i(1, m.w - 2), y = r.i(1, m.h - 2), c = y * m.w + x;
          if (m.g[c] !== 0 || d[c] < fromStart || used.some(u => Math.abs(u[0] - x) + Math.abs(u[1] - y) < a)) continue;
          used.push([x, y]); out.push({ x, y });
        }
        return out;
      };
      return m;
    }
    throw new Error('map gen failed: ' + def.name);
  }
  G.Map = { generate, bfs, rng, solid, opaque };
})();
