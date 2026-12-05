// 放在 <head> 里同步加载：先定主题再渲染，避免闪一下
(() => {
  const KEY = 'resume-theme';
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  if (q.has('export')) root.classList.add('export');

  const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
  const want = q.get('theme') || saved;
  root.dataset.theme = want === 'light' ? 'light' : 'dark';

  const toggle = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, root.dataset.theme); } catch { /* file:// 下可能不可用 */ }
  };

  // 手机号、出生年份只在导出时由脚本注入 window.__private；没有值的整项移除
  const fillPrivate = () => {
    const priv = window.__private || {};
    document.querySelectorAll('[data-private]').forEach((el) => {
      const v = priv[el.dataset.private];
      if (!v) { el.remove(); return; }
      const slot = el.querySelector('[data-v]') || el;
      slot.textContent = (el.dataset.fmt || '%s').replace('%s', v);
      el.hidden = false;
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    fillPrivate();
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-btn';
    b.title = '切换深色 / 浅色（T）';
    b.innerHTML = '<svg class="moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'
      + '<svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    b.addEventListener('click', toggle);
    document.body.appendChild(b);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !e.altKey) toggle();
  });
})();
