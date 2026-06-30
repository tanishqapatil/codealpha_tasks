/* ============================================================
   PLUME — Utilities
   DOM helpers, time formatting, icons, sanitization
   ============================================================ */

const utils = (() => {
  // ---- Time formatting ----
  function timeAgo(dateStr) {
    const now = Date.now();
    const then = new Date(dateStr).getTime();
    const diff = Math.max(0, now - then);
    const s = Math.floor(diff / 1000);
    if (s < 60) return 'just now';
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    if (d < 7) return `${d}d`;
    const w = Math.floor(d / 7);
    if (w < 5) return `${w}w`;
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function fullDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'long', day: 'numeric', year: 'numeric',
      hour: 'numeric', minute: '2-digit',
    });
  }

  // ---- DOM helpers ----
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'className') node.className = v;
      else if (k === 'textContent') node.textContent = v;
      else if (k === 'innerHTML') node.innerHTML = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else node.setAttribute(k, v);
    }
    for (const child of (Array.isArray(children) ? children : [children])) {
      if (child == null) continue;
      if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function $(sel, root = document) { return root.querySelector(sel); }
  function $$(sel, root = document) { return [...root.querySelectorAll(sel)]; }

  // ---- Sanitize ----
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ---- SVG Icons ----
  function svgIcon(name, size = 18) {
    const icons = {
      heart: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="heart-icon"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
      comment: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
      share: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>`,
      reply: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>`,
      trash: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
      dots: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>`,
      user: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    };
    return icons[name] || '';
  }

  // ---- Avatar helper ----
  function avatarEl(user, sizeClass = '') {
    if (user && user.avatarUrl) {
      const img = el('img', {
        src: user.avatarUrl,
        alt: user.displayName || user.username,
        className: `avatar ${sizeClass}`.trim(),
      });
      img.onerror = () => {
        img.replaceWith(avatarPlaceholder(user, sizeClass));
      };
      return img;
    }
    return avatarPlaceholder(user, sizeClass);
  }

  function avatarPlaceholder(user, sizeClass = '') {
    const initial = (user && (user.displayName || user.username) || '?')[0].toUpperCase();
    const sizes = { '': '44px', 'avatar-sm': '32px', 'avatar-lg': '88px', 'avatar-xl': '120px' };
    const sz = sizes[sizeClass] || '44px';
    return el('div', {
      className: `avatar-placeholder ${sizeClass}`.trim(),
      textContent: initial,
      style: { width: sz, height: sz, fontSize: `${parseInt(sz) / 2.5}px` },
    });
  }

  // ---- Number formatting ----
  function fmtNum(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(n);
  }

  // ---- Skeleton builder ----
  function skeletonPost() {
    return el('div', { className: 'skeleton-post' }, [
      el('div', { className: 'sk-row' }, [
        el('div', { className: 'skeleton sk-circle' }),
        el('div', { style: { flex: 1 } }, [
          el('div', { className: 'skeleton sk-line short' }),
          el('div', { className: 'skeleton sk-line', style: { width: '25%', height: '10px' } }),
        ]),
      ]),
      el('div', { className: 'skeleton sk-line long' }),
      el('div', { className: 'skeleton sk-line med' }),
      el('div', { className: 'skeleton sk-block' }),
    ]);
  }

  return { timeAgo, fullDate, el, $, $$, escapeHtml, svgIcon, avatarEl, fmtNum, skeletonPost };
})();
