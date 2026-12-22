// 平台适配：同一套代码跑在微信小游戏和浏览器里
(function () {
  const isWx = typeof wx !== 'undefined' && !!wx.createCanvas;
  const R = typeof GameGlobal !== 'undefined' ? GameGlobal : window;
  const G = (R.G = R.G || {});
  const P = (G.P = { isWx, W: 375, H: 667, dpr: 2, top: 8, bottom: 8 });
  if (isWx) {
    P.canvas = wx.createCanvas();
    const s = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    P.W = s.windowWidth; P.H = s.windowHeight; P.dpr = Math.min(3, s.pixelRatio);
    P.top = (s.statusBarHeight || 20) + 6;
    try { P.top = wx.getMenuButtonBoundingClientRect().bottom + 6; } catch (e) {}
    if (s.safeArea) P.bottom = Math.max(8, P.H - s.safeArea.bottom);
    P.canvas.width = P.W * P.dpr; P.canvas.height = P.H * P.dpr;
    P.mk = (w, h) => { const c = wx.createCanvas(); c.width = w; c.height = h; return c; };
    P.touch = cb => {
      const f = k => e => { for (const t of e.changedTouches) cb(k, t.identifier, t.clientX, t.clientY); };
      wx.onTouchStart(f('down')); wx.onTouchMove(f('move')); wx.onTouchEnd(f('up')); wx.onTouchCancel(f('up'));
    };
    P.keys = () => {};
    P.get = k => { try { return wx.getStorageSync(k) || null; } catch (e) { return null; } };
    P.set = (k, v) => { try { wx.setStorageSync(k, v); } catch (e) {} };
    P.buzz = () => { try { wx.vibrateShort({ type: 'light' }); } catch (e) {} };
    P.audio = () => (wx.createWebAudioContext ? wx.createWebAudioContext() : null);
    P.onHide = cb => wx.onHide(cb);
    P.raf = cb => requestAnimationFrame(cb);
  } else {
    P.canvas = document.getElementById('game');
    const fit = () => {
      const h = window.innerHeight, w = Math.min(window.innerWidth, Math.round(h * .62), 520);
      P.W = w; P.H = h; P.dpr = Math.min(3, window.devicePixelRatio || 1);
      P.canvas.width = Math.round(w * P.dpr); P.canvas.height = Math.round(h * P.dpr);
      P.canvas.style.width = w + 'px'; P.canvas.style.height = h + 'px';
      if (P.onResize) P.onResize();
    };
    fit(); window.addEventListener('resize', fit);
    P.mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    P.touch = cb => {
      const c = P.canvas, f = k => e => { e.preventDefault(); const b = c.getBoundingClientRect(); if (k === 'down' && c.setPointerCapture) try { c.setPointerCapture(e.pointerId); } catch (x) {} cb(k, e.pointerId, e.clientX - b.left, e.clientY - b.top); };
      c.addEventListener('pointerdown', f('down')); c.addEventListener('pointermove', f('move'));
      c.addEventListener('pointerup', f('up')); c.addEventListener('pointercancel', f('up'));
      c.addEventListener('wheel', e => { e.preventDefault(); cb('wheel', 0, 0, e.deltaY); }, { passive: false });
    };
    P.keys = cb => {
      window.addEventListener('keydown', e => { if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (!e.repeat) cb(e.code, true); });
      window.addEventListener('keyup', e => cb(e.code, false));
    };
    P.get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
    P.set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    P.buzz = () => { try { navigator.vibrate && navigator.vibrate(20); } catch (e) {} };
    P.audio = () => { const A = window.AudioContext || window.webkitAudioContext; return A ? new A() : null; };
    P.onHide = cb => document.addEventListener('visibilitychange', () => document.hidden && cb());
    P.raf = cb => window.requestAnimationFrame(cb);
  }
  // 8-bit 音效，用振荡器合成，不占包体
  let ac = null; P.mute = !!P.get('yt_mute');
  const S = { hit: [180, 90, .1], hurt: [120, 50, .22], pick: [520, 880, .12], step: [90, 70, .03], alarm: [700, 420, .35], open: [330, 660, .3], ui: [440, 480, .05], bad: [200, 110, .25], dash: [260, 420, .09], win: [440, 1320, .6] };
  P.sfx = n => {
    if (P.mute) return;
    try {
      ac = ac || P.audio(); if (!ac) return; if (ac.state === 'suspended') ac.resume();
      const s = S[n], o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = 'square'; o.frequency.setValueAtTime(s[0], t); o.frequency.linearRampToValueAtTime(s[1], t + s[2]);
      g.gain.setValueAtTime(.05, t); g.gain.linearRampToValueAtTime(.0001, t + s[2]);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + s[2] + .02);
    } catch (e) {}
  };
})();
