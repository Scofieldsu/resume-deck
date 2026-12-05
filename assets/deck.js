(() => {
  const params = new URLSearchParams(location.search);
  const EXPORT = params.has('export');
  const PRINT = params.has('print');
  const PRESENTER = params.has('presenter');
  const root = document.documentElement;
  if (EXPORT) root.classList.add('export');
  if (PRINT) root.classList.add('print');
  if (PRESENTER) root.classList.add('presenter');
  const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const PHONE = TOUCH && Math.min(screen.width, screen.height) < 600;
  if (TOUCH) root.classList.add('touch');

  const deck = document.querySelector('.deck');
  const slides = [...deck.querySelectorAll(':scope > .slide')];
  const total = slides.length;
  const author = deck.dataset.author || '';

  slides.forEach((s, i) => {
    if (!s.classList.contains('nofoot')) {
      const foot = document.createElement('div');
      foot.className = 'foot';
      foot.innerHTML = `<span>${author}</span><span class="pg"><b>${String(i + 1).padStart(2, '0')}</b> / ${total}</span>`;
      s.appendChild(foot);
    }
  });

  // 章内路线：章节页写 data-road="甲,乙,丙"，后面的页写 data-sec="2" 标出自己属于第几段
  let road = [];
  slides.forEach((s) => {
    if (s.dataset.road) road = s.dataset.road.split(',');
    if (!s.dataset.sec || !road.length) return;
    const k = Number(s.dataset.sec) - 1;
    const el = document.createElement('div');
    el.className = 'road';
    el.innerHTML = road.map((r, j) => `<span class="${j === k ? 'on' : j < k ? 'past' : ''}"><b>${j + 1}</b>${r}</span>`).join('');
    s.appendChild(el);
  });

  // 逐步出现：没有 data-f 的按文档顺序依次编号，有 data-f 的与同号元素同时出现
  const steps = slides.map((s) => {
    const groups = new Map();
    let n = 0;
    s.querySelectorAll('.f').forEach((el) => {
      let k;
      if (el.dataset.f) { k = Number(el.dataset.f); n = Math.max(n, k); } else { k = ++n; }
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(el);
    });
    return [...groups.keys()].sort((a, b) => a - b).map((k) => groups.get(k));
  });

  // 截图缺失时换成演示截图，或整块隐藏
  const fallback = (img) => {
    const fb = img.dataset.fb;
    if (!fb || img.dataset.fbDone) return;
    img.dataset.fbDone = '1';
    if (fb === 'hide') { (img.closest('.opt') || img).style.display = 'none'; return; }
    img.classList.add('fb');
    img.src = fb;
  };
  document.querySelectorAll('img[data-fb]').forEach((img) => {
    img.addEventListener('error', () => fallback(img));
    if (img.complete && img.naturalWidth === 0) fallback(img);
  });

  let cur = 0;
  let step = 0;

  // 触屏翻页按钮和一次性提示，放在 deck 里，竖屏旋转时跟着一起转
  const arrow = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const tnav = document.createElement('div');
  tnav.className = 'tnav';
  tnav.innerHTML = `<button type="button" class="tp" aria-label="上一页">${arrow('M15 5l-7 7 7 7')}</button><span class="tc"></span><button type="button" class="tn" aria-label="下一页">${arrow('M9 5l7 7-7 7')}</button>`;
  deck.appendChild(tnav);
  if (TOUCH && !EXPORT && !PRINT) {
    const hint = document.createElement('div');
    hint.className = 'touch-hint';
    hint.innerHTML = PHONE && innerHeight > innerWidth ? '横过手机看更清楚<br>左右滑动或点屏幕两侧翻页' : '左右滑动或点屏幕两侧翻页';
    deck.appendChild(hint);
    setTimeout(() => hint.remove(), 4500);
  }

  const fit = () => {
    if (PRINT || root.classList.contains('overview')) return;
    if (PRESENTER) {
      const w = innerWidth * 0.64;
      const s = Math.min(w / 1920, innerHeight / 1080);
      deck.style.transform = `scale(${s})`;
      return;
    }
    // 手机竖屏时整页转 90° 铺满屏幕，横过手机看；浏览器自己转成横屏就不转
    const rot = PHONE && innerHeight > innerWidth;
    root.classList.toggle('rot', rot);
    const w = rot ? innerHeight : innerWidth;
    const h = rot ? innerWidth : innerHeight;
    const s = Math.min(w / 1920, h / 1080);
    deck.style.transform = `translate(-50%, -50%)${rot ? ' rotate(90deg)' : ''} scale(${s})`;
  };

  const countUp = (s) => {
    s.querySelectorAll('[data-count]').forEach((el) => {
      const to = Number(el.dataset.count);
      const sep = el.hasAttribute('data-sep');
      const fmt = (v) => (sep ? Math.round(v).toLocaleString('en-US') : String(Math.round(v)));
      if (EXPORT || PRINT) { el.textContent = fmt(to); return; }
      const t0 = performance.now();
      const dur = 1500;
      el.textContent = fmt(0);
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = fmt(to * (1 - Math.pow(2, -10 * p)));
        if (p < 1) requestAnimationFrame(tick); else el.textContent = fmt(to);
      };
      setTimeout(() => requestAnimationFrame(tick), 350);
    });
  };

  const restartSvg = (s) => {
    s.querySelectorAll('svg.dg').forEach((svg) => {
      if (!svg.setCurrentTime) return;
      if (EXPORT) { svg.setCurrentTime(1.7); svg.pauseAnimations(); } else { svg.setCurrentTime(0); }
    });
  };

  const applyStep = (i) => {
    steps[i].forEach((g, k) => g.forEach((el) => {
      el.classList.toggle('on', k < step);
      el.classList.toggle('cur', k === step - 1);
    }));
  };

  const notesPanel = document.createElement('div');
  notesPanel.className = 'notes-panel';
  document.body.appendChild(notesPanel);
  const pv = document.querySelector('.pv');
  const notesOf = (i) => (slides[i] && slides[i].querySelector('aside.notes') ? slides[i].querySelector('aside.notes').innerHTML : '');
  const titleOf = (i) => {
    const s = slides[i];
    if (!s) return '（已是最后一页）';
    const h = s.querySelector('h1, .t');
    return h ? h.textContent.trim() : `第 ${i + 1} 页`;
  };

  let pres = null;
  const broadcast = () => {
    const msg = { deck: 'go', i: cur, s: step };
    if (pres && !pres.closed) pres.postMessage(msg, '*');
    if (PRESENTER && window.opener) window.opener.postMessage(msg, '*');
  };

  const render = (entered) => {
    slides.forEach((s, k) => {
      s.classList.toggle('active', k === cur);
      s.classList.toggle('past', k < cur);
    });
    const s = slides[cur];
    root.dataset.ch = s.dataset.ch || 'intro';
    applyStep(cur);
    if (entered) { countUp(s); restartSvg(s); }
    const bar = document.querySelector('.progress');
    if (bar) bar.style.width = `${((cur + 1) / total) * 100}%`;
    tnav.querySelector('.tc').innerHTML = `<b>${String(cur + 1).padStart(2, '0')}</b> / ${total}`;
    tnav.querySelector('.tp').disabled = cur === 0 && step === 0;
    tnav.querySelector('.tn').disabled = cur === total - 1 && step === steps[cur].length;
    notesPanel.innerHTML = `<div class="meta">${cur + 1} / ${total} · 第 ${step} / ${steps[cur].length} 步</div>${notesOf(cur) || '（本页没有备注）'}`;
    if (pv) {
      pv.querySelector('.cur').textContent = `${cur + 1} / ${total} · 第 ${step} / ${steps[cur].length} 步`;
      pv.querySelector('.nt').innerHTML = notesOf(cur) || '（本页没有备注）';
      pv.querySelector('.nx').textContent = `下一页：${titleOf(cur + 1)}`;
    }
  };

  const go = (i, s = 0, silent = false) => {
    i = Math.max(0, Math.min(total - 1, i));
    const entered = i !== cur || !render.done;
    cur = i;
    step = s === 'all' ? steps[i].length : Math.max(0, Math.min(steps[i].length, s));
    render(entered);
    render.done = true;
    if (!EXPORT && history.replaceState) history.replaceState(null, '', `${location.pathname}${location.search}#/${cur + 1}`);
    if (!silent) broadcast();
  };

  const next = () => { if (step < steps[cur].length) { step++; render(false); broadcast(); } else if (cur < total - 1) go(cur + 1, 0); };
  const prev = () => { if (step > 0) { step--; render(false); broadcast(); } else if (cur > 0) go(cur - 1, 'all'); };

  // 概览
  const layoutOverview = () => {
    const cols = 6;
    const gap = 18;
    const w = (innerWidth - gap * (cols + 1)) / cols;
    const sc = w / 1920;
    slides.forEach((s, k) => {
      const c = k % cols;
      const r = Math.floor(k / cols);
      s.style.transformOrigin = '0 0';
      s.style.transform = `translate(${gap + c * (w + gap)}px, ${gap + r * (1080 * sc + gap)}px) scale(${sc})`;
    });
  };
  const toggleOverview = (on) => {
    const want = on === undefined ? !root.classList.contains('overview') : on;
    root.classList.toggle('overview', want);
    if (want) { layoutOverview(); slides[cur].scrollIntoView({ block: 'center' }); } else { slides.forEach((s) => { s.style.transform = ''; s.style.transformOrigin = ''; }); fit(); }
  };
  slides.forEach((s, k) => s.addEventListener('click', () => { if (root.classList.contains('overview')) { toggleOverview(false); go(k, 0); } }));

  // 演讲者视图计时
  if (PRESENTER && pv) {
    const t0 = Date.now();
    const clock = pv.querySelector('.clock');
    const tick = () => {
      const sec = Math.floor((Date.now() - t0) / 1000);
      const now = new Date();
      clock.innerHTML = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}<small>${now.toTimeString().slice(0, 5)}</small>`;
    };
    tick();
    setInterval(tick, 1000);
  }

  window.addEventListener('message', (e) => {
    if (e.data && e.data.deck === 'go') go(e.data.i, e.data.s, true);
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); if (!root.classList.contains('overview')) next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); if (!root.classList.contains('overview')) prev(); }
    else if (k === 'Home') go(0, 0);
    else if (k === 'End') go(total - 1, 'all');
    else if (k === 'o' || k === 'O' || (k === 'Escape' && root.classList.contains('overview'))) toggleOverview();
    else if (k === 'n' || k === 'N') root.classList.toggle('show-notes');
    else if (k === 'b' || k === 'B' || k === '.') root.classList.toggle('black');
    else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) root.requestFullscreen && root.requestFullscreen(); else document.exitFullscreen(); }
    else if ((k === 'p' || k === 'P') && !PRESENTER) {
      pres = window.open(`${location.pathname}?presenter#/${cur + 1}`, 'deck-presenter', 'width=1400,height=860');
      setTimeout(broadcast, 800);
    }
  });

  tnav.querySelector('.tp').addEventListener('click', prev);
  tnav.querySelector('.tn').addEventListener('click', next);

  // 触屏：左右滑动翻页；轻点屏幕左侧 30% 上一页，其余位置下一页。双指放大查看时不翻页
  const zoomed = () => !!window.visualViewport && visualViewport.scale > 1.05;
  let touch = null;
  document.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touch = e.touches.length === 1 && !root.classList.contains('overview') ? { x: t.clientX, y: t.clientY, at: Date.now() } : null;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1 && !zoomed()) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchend', (e) => {
    if (!touch || zoomed() || e.target.closest('a, button')) { touch = null; return; }
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    const dt = Date.now() - touch.at;
    const rot = root.classList.contains('rot');
    touch = null;
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && dt < 500) {
      const fx = rot ? t.clientY / innerHeight : t.clientX / innerWidth;
      if (fx < 0.3) prev(); else next();
      return;
    }
    if (dt > 900 || Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
    // 旋转时，横着拿手机的上滑和竖着拿手机的左滑都算往左滑
    const d = Math.abs(dx) > Math.abs(dy) ? dx : (rot ? dy : 0);
    if (d < 0) next(); else if (d > 0) prev();
  });

  window.addEventListener('resize', () => (root.classList.contains('overview') ? layoutOverview() : fit()));

  const fromHash = () => {
    const m = location.hash.match(/#\/(\d+)/);
    return m ? Number(m[1]) - 1 : 0;
  };

  fit();
  if (PRINT) {
    slides.forEach((s) => s.classList.add('active'));
    steps.forEach((g) => g.forEach((els) => els.forEach((el) => el.classList.add('on'))));
    slides.forEach((s) => countUp(s));
  } else {
    go(fromHash(), EXPORT ? 'all' : 0, true);
  }
  // data-xs：导出时逐步各截一张
  window.__deck = { total, go, steps: steps.map((s) => s.length), xs: slides.map((s) => s.hasAttribute('data-xs')) };
})();
