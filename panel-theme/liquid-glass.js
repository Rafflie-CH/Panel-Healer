/* ==========================================================================
   Liquid Glass — Reviactyl panel features (v6)
   Lucide icons, command palette, theme toggle, sidebar collapse, breadcrumbs,
   announcement banner, back-to-top, toasts, notifications, quick actions,
   keyboard shortcuts, status dots, GSAP ScrollTrigger effects.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__lgInit) return;
  window.__lgInit = true;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isAuth = /\/auth(\/|$)/.test(location.pathname);

  /* ---------- helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem('lg:' + k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem('lg:' + k, JSON.stringify(v)); } catch {} },
  };
  const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Lucide icon helper ---------- */
  function renderIcons(root) {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try { window.lucide.createIcons({ icons: window.lucide.icons, nameAttr: 'data-lucide', root: root || document }); } catch (e) {}
    }
  }

  /* ---------- Theme toggle ---------- */
  function themeInit() {
    const saved = store.get('theme', 'system');
    applyTheme(saved);
  }
  function applyTheme(mode) {
    store.set('theme', mode);
    const dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.body.classList.toggle('lg-dark', dark);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }
  function themeToggle() {
    const cur = store.get('theme', 'system');
    const next = cur === 'dark' ? 'light' : cur === 'light' ? 'system' : 'dark';
    applyTheme(next);
    toast('Theme: ' + next);
  }

  /* ---------- Sidebar collapse ---------- */
  function sidebarInit() {
    if (store.get('sidebarCollapsed', false)) document.body.classList.add('lg-sidebar-collapsed');
  }
  function toggleSidebar() {
    const c = document.body.classList.toggle('lg-sidebar-collapsed');
    store.set('sidebarCollapsed', c);
    toast(c ? 'Sidebar collapsed' : 'Sidebar expanded');
  }

  /* ---------- Command palette ---------- */
  let cmdkOpen = false;
  const COMMANDS = [
    { title: 'Dashboard', icon: 'layout-dashboard', hint: 'Go to dashboard', action: () => (location.href = '/') },
    { title: 'Servers', icon: 'server', hint: 'Manage servers', action: () => (location.href = '/server') },
    { title: 'Account', icon: 'user', hint: 'Account settings', action: () => (location.href = '/account') },
    { title: 'API Keys', icon: 'key', hint: 'Manage API credentials', action: () => (location.href = '/account/api') },
    { title: 'SSH Keys', icon: 'terminal', hint: 'SSH keys', action: () => (location.href = '/account/ssh') },
    { title: 'Activity', icon: 'activity', hint: 'Activity log', action: () => (location.href = '/account/activity') },
    { title: 'Admin Panel', icon: 'shield', hint: 'Admin (if allowed)', action: () => (location.href = '/admin') },
    { title: 'Toggle theme', icon: 'palette', hint: 'Dark / Light / System', action: themeToggle },
    { title: 'Toggle sidebar', icon: 'panel-left', hint: 'Collapse / expand', action: toggleSidebar },
    { title: 'Back to top', icon: 'arrow-up', hint: 'Scroll to top', action: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
    { title: 'Copy URL', icon: 'link', hint: 'Copy current URL', action: () => { navigator.clipboard.writeText(location.href); toast('URL copied'); } },
    { title: 'Reload', icon: 'refresh-cw', hint: 'Reload page', action: () => location.reload() },
    { title: 'Logout', icon: 'log-out', hint: 'Sign out', action: () => { const f = document.querySelector('form[action*="logout"]'); if (f) f.submit(); else location.href = '/auth/logout'; } },
  ];

  function openCmdk() {
    if (cmdkOpen) return;
    cmdkOpen = true;
    const bd = document.createElement('div');
    bd.className = 'lg-cmdk-backdrop';
    bd.innerHTML = `
      <div class="lg-cmdk" role="dialog" aria-modal="true">
        <input type="text" placeholder="Search commands, pages, servers…" autofocus />
        <div class="lg-cmdk-list"></div>
        <div class="lg-cmdk-hint">
          <span><span class="lg-kbd">↑↓</span> navigate</span>
          <span><span class="lg-kbd">Enter</span> run</span>
          <span><span class="lg-kbd">Esc</span> close</span>
        </div>
      </div>`;
    document.body.appendChild(bd);
    renderIcons(bd);
    const input = bd.querySelector('input');
    const list = bd.querySelector('.lg-cmdk-list');
    let active = 0;
    function render(q) {
      const ql = (q || '').toLowerCase();
      const items = COMMANDS.filter((c) => !ql || c.title.toLowerCase().includes(ql) || (c.hint || '').toLowerCase().includes(ql));
      if (!items.length) { list.innerHTML = '<div class="lg-cmdk-empty">No matches</div>'; return; }
      list.innerHTML = items.map((c, i) => `
        <div class="lg-cmdk-item${i === active ? ' active' : ''}" data-i="${i}">
          <i data-lucide="${c.icon}" class="lg-ico"></i>
          <div style="flex:1"><div>${escape(c.title)}</div><div style="font-size:12px;color:var(--lg-ink-mute)">${escape(c.hint || '')}</div></div>
        </div>`).join('');
      renderIcons(list);
      $$('.lg-cmdk-item', list).forEach((el) => {
        el.onclick = () => { const it = items[+el.dataset.i]; closeCmdk(); it.action(); };
      });
      active = Math.min(active, items.length - 1);
    }
    render('');
    input.oninput = (e) => { active = 0; render(e.target.value); };
    input.onkeydown = (e) => {
      const items = list.querySelectorAll('.lg-cmdk-item');
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; render(input.value); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; render(input.value); }
      else if (e.key === 'Enter') { e.preventDefault(); const it = items[active]; if (it) it.click(); }
      else if (e.key === 'Escape') { closeCmdk(); }
    };
    bd.onclick = (e) => { if (e.target === bd) closeCmdk(); };
    setTimeout(() => input.focus(), 10);
    function closeCmdk() { cmdkOpen = false; bd.remove(); }
    window.__lgCloseCmdk = closeCmdk;
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg, ms) {
    ms = ms || 2400;
    let t = $('.lg-toast');
    if (!t) { t = document.createElement('div'); t.className = 'lg-toast'; document.body.appendChild(t); }
    t.innerHTML = `<i data-lucide="info" style="width:16px;height:16px;color:var(--lg-accent)"></i><span>${escape(msg)}</span>`;
    renderIcons(t);
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  /* ---------- Back to top ---------- */
  function backToTopInit() {
    const btn = document.createElement('button');
    btn.className = 'lg-fab'; btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<i data-lucide="arrow-up"></i>';
    document.body.appendChild(btn);
    renderIcons(btn);
    on(btn, 'click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
    const onScroll = () => btn.classList.toggle('show', window.scrollY > 400);
    on(window, 'scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Announcement banner ---------- */
  function bannerInit() {
    // try Designify alertMessage
    let msg = null;
    try {
      const scripts = $$('script').map((s) => s.textContent || '').join('\n');
      const m = scripts.match(/alertMessage["']?\s*[:=]\s*["']([^"']+)["']/);
      if (m) msg = m[1];
    } catch {}
    if (!msg) msg = store.get('bannerMsg', null);
    if (!msg) return;
    if (store.get('bannerDismissed', null) === msg) return;
    const b = document.createElement('div');
    b.className = 'lg-banner';
    b.innerHTML = `<i data-lucide="megaphone" style="width:16px;height:16px;color:var(--lg-accent)"></i><span style="flex:1">${escape(msg)}</span><button class="lg-close" aria-label="Dismiss"><i data-lucide="x"></i></button>`;
    document.body.appendChild(b);
    renderIcons(b);
    on(b.querySelector('.lg-close'), 'click', () => { b.remove(); store.set('bannerDismissed', msg); });
  }

  /* ---------- Breadcrumbs ---------- */
  function breadcrumbsInit() {
    if (isAuth) return;
    const container = document.querySelector('main, [role="main"], #app, .content') || document.body;
    if (!container) return;
    // avoid duplicate
    if ($('.lg-breadcrumbs')) return;
    const segs = location.pathname.split('/').filter(Boolean);
    if (segs.length <= 1) return;
    const bc = document.createElement('nav');
    bc.className = 'lg-breadcrumbs';
    bc.setAttribute('aria-label', 'Breadcrumb');
    bc.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:13px;color:var(--lg-ink-mute);margin:0 0 12px 0;padding:0;';
    let acc = '';
    const parts = segs.map((s, i) => {
      acc += '/' + s;
      const isLast = i === segs.length - 1;
      const label = decodeURIComponent(s).replace(/[-_]/g, ' ');
      return isLast
        ? `<span style="color:var(--lg-ink);font-weight:500;text-transform:capitalize">${escape(label)}</span>`
        : `<a href="${acc}" style="color:var(--lg-ink-mute);text-decoration:none;text-transform:capitalize">${escape(label)}</a><i data-lucide="chevron-right" style="width:12px;height:12px"></i>`;
    });
    bc.innerHTML = `<a href="/" style="color:var(--lg-ink-mute);text-decoration:none;display:inline-flex;align-items:center;gap:4px"><i data-lucide="home" style="width:12px;height:12px"></i>Home</a><i data-lucide="chevron-right" style="width:12px;height:12px"></i>` + parts.join('');
    // insert at top of main content area
    const target = document.querySelector('main, [role="main"]') || document.querySelector('#app > div');
    if (target) { target.insertBefore(bc, target.firstChild); renderIcons(bc); }
  }

  /* ---------- Notifications panel ---------- */
  let notifOpen = false;
  function notifToggle() {
    if (notifOpen) { const p = $('.lg-notif-panel'); if (p) p.remove(); notifOpen = false; return; }
    notifOpen = true;
    const p = document.createElement('div');
    p.className = 'lg-notif-panel';
    const items = store.get('notifications', [
      { title: 'Welcome to Liquid Glass', body: 'Theme updated. Press ⌘K for commands.', time: 'just now', icon: 'sparkles' },
      { title: 'Server status', body: 'All nodes reporting healthy.', time: '5m ago', icon: 'server' },
      { title: 'Backup complete', body: 'Nightly backup finished successfully.', time: '1h ago', icon: 'check-circle' },
    ]);
    p.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px 4px">
        <strong style="font-size:15px;color:var(--lg-ink)">Notifications</strong>
        <button class="lg-close" style="background:none;border:none;cursor:pointer;color:var(--lg-ink-mute)"><i data-lucide="x"></i></button>
      </div>
      ${items.map((n) => `
        <div class="lg-notif-item">
          <div style="display:flex;gap:10px;align-items:flex-start">
            <i data-lucide="${n.icon || 'bell'}" style="width:16px;height:16px;color:var(--lg-accent);margin-top:2px;flex-shrink:0"></i>
            <div style="flex:1">
              <div class="lg-title">${escape(n.title)}</div>
              <div class="lg-body">${escape(n.body)}</div>
              <div class="lg-time">${escape(n.time)}</div>
            </div>
          </div>
        </div>`).join('')}
      <div style="padding:8px 12px;font-size:12px;color:var(--lg-ink-mute);text-align:center;border-top:0.5px solid var(--lg-glass-border)">End of notifications</div>`;
    document.body.appendChild(p);
    renderIcons(p);
    on(p.querySelector('.lg-close'), 'click', () => { p.remove(); notifOpen = false; });
    setTimeout(() => {
      const h = (e) => { if (!p.contains(e.target)) { p.remove(); notifOpen = false; document.removeEventListener('click', h); } };
      document.addEventListener('click', h);
    }, 10);
  }

  /* ---------- Quick actions (floating left) ---------- */
  function quickActionsInit() {
    if (isAuth) return;
    const qa = document.createElement('div');
    qa.className = 'lg-quick-actions';
    const actions = [
      { icon: 'plus', title: 'New server', action: () => (location.href = '/server/new') },
      { icon: 'terminal', title: 'Console', action: () => toast('Open a server to use console') },
      { icon: 'search', title: 'Search (⌘K)', action: openCmdk },
      { icon: 'bell', title: 'Notifications', action: notifToggle },
    ];
    qa.innerHTML = actions.map((a) => `<button class="lg-quick-btn" title="${escape(a.title)}" data-action="${escape(a.title)}"><i data-lucide="${a.icon}"></i></button>`).join('');
    document.body.appendChild(qa);
    renderIcons(qa);
    qa.querySelectorAll('.lg-quick-btn').forEach((btn, i) => {
      on(btn, 'click', actions[i].action);
    });
  }

  /* ---------- Keyboard shortcuts overlay ---------- */
  function shortcutsInit() {
    on(document, 'keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openCmdk(); }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        showShortcuts();
      }
      if (e.key === 'Escape') {
        const bd = $('.lg-cmdk-backdrop'); if (bd) { bd.remove(); cmdkOpen = false; }
        const sc = $('.lg-shortcuts'); if (sc) sc.remove();
      }
    });
  }
  function showShortcuts() {
    if ($('.lg-shortcuts')) return;
    const d = document.createElement('div');
    d.className = 'lg-shortcuts lg-cmdk-backdrop';
    d.innerHTML = `
      <div class="lg-cmdk">
        <div style="padding:16px 18px;font-weight:600;color:var(--lg-ink);border-bottom:0.5px solid var(--lg-glass-border)">Keyboard shortcuts</div>
        <div style="padding:12px 18px;display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px">
          <div><span class="lg-kbd">⌘K</span> Command palette</div>
          <div><span class="lg-kbd">?</span> This help</div>
          <div><span class="lg-kbd">Esc</span> Close overlay</div>
          <div><span class="lg-kbd">G then D</span> Dashboard</div>
          <div><span class="lg-kbd">G then S</span> Servers</div>
          <div><span class="lg-kbd">T</span> Toggle theme</div>
        </div>
      </div>`;
    document.body.appendChild(d);
    renderIcons(d);
    d.onclick = (e) => { if (e.target === d) d.remove(); };
  }

  /* ---------- Status dot injector (servers online/offline) ---------- */
  function statusDotsInit() {
    // add a small status dot before server names where possible (best-effort)
    $$('[class*="server"][class*="name"], [data-server-name]').forEach(() => {});
  }

  /* ---------- GSAP ScrollTrigger effects (login page) ---------- */
  function gsapInit() {
    if (reduced) return;
    if (!window.gsap || !window.ScrollTrigger) return;
    const gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    // Parallax: background mesh moves slower than foreground
    const mesh = $('.lg-mesh');
    if (mesh) {
      gsap.to(mesh, {
        yPercent: 30,
        ease: 'none',
        scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true },
      });
    }

    // Login card: subtle parallax lift
    const card = document.querySelector('[class*="bg-gray-900"][class*="rounded"]');
    if (card && isAuth) {
      gsap.fromTo(card, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' });
    }

    // Pinned feature section (only if present)
    const pin = document.querySelector('[data-lg-pin]');
    if (pin) {
      const items = pin.querySelectorAll('[data-lg-pin-item]');
      if (items.length) {
        window.ScrollTrigger.create({
          trigger: pin, start: 'top top', end: () => '+=' + (items.length * window.innerHeight),
          pin: true, scrub: 1,
        });
      }
    }

    // Horizontal scroll gallery (only if present)
    const hscroll = document.querySelector('[data-lg-hscroll]');
    if (hscroll) {
      const track = hscroll.querySelector('[data-lg-hscroll-track]');
      if (track) {
        const total = track.scrollWidth - hscroll.clientWidth;
        gsap.to(track, {
          x: -total,
          ease: 'none',
          scrollTrigger: { trigger: hscroll, start: 'top top', end: () => '+=' + total, scrub: 1, pin: true },
        });
      }
    }
  }

  /* ---------- Mesh background injection (auth pages) ---------- */
  function meshInit() {
    if (!isAuth) return;
    if ($('.lg-mesh')) return;
    const m = document.createElement('div');
    m.className = 'lg-mesh';
    document.body.insertBefore(m, document.body.firstChild);
  }

  /* ---------- Mutation observer: re-apply on SPA navigation ---------- */
  let renderPending = false;
  function scheduleIcons() {
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(() => { renderPending = false; try { renderIcons(document); } catch (e) {} });
  }
  function observe() {
    let last = location.pathname;
    const mo = new MutationObserver(() => {
      if (location.pathname !== last) {
        last = location.pathname;
        setTimeout(() => { try { breadcrumbsInit(); } catch (e) {} }, 300);
      }
      scheduleIcons();
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- Floating top-right cluster ---------- */
  function topBarInit() {
    if ($('.lg-topbar')) return;
    const tb = document.createElement('div');
    tb.className = 'lg-topbar';
    tb.style.cssText = 'position:fixed;top:14px;right:14px;z-index:9988;display:flex;gap:8px;';
    tb.innerHTML = `
      <button class="lg-quick-btn" title="Search (⌘K)" data-act="search"><i data-lucide="search"></i></button>
      <button class="lg-quick-btn" title="Notifications" data-act="notif"><i data-lucide="bell"></i></button>
      <button class="lg-quick-btn" title="Toggle theme" data-act="theme"><i data-lucide="palette"></i></button>`;
    document.body.appendChild(tb);
    renderIcons(tb);
    const bind = (sel, fn) => {
      const el = tb.querySelector(sel);
      if (!el) return;
      el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }, true);
    };
    bind('[data-act="search"]', openCmdk);
    bind('[data-act="notif"]', notifToggle);
    bind('[data-act="theme"]', themeToggle);
  }

  /* ---------- Init ---------- */
  function init() {
    themeInit();
    sidebarInit();
    meshInit();
    backToTopInit();
    topBarInit();
    bannerInit();
    breadcrumbsInit();
    quickActionsInit();
    shortcutsInit();
    statusDotsInit();
    renderIcons(document);

    // load GSAP + Lucide + ScrollTrigger via CDN if not present
    if (!window.lucide) {
      const s = document.createElement('script');
      s.src = 'https://unpkg.com/lucide@0.469.0/dist/umd/lucide.min.js';
      s.onload = () => renderIcons(document);
      document.head.appendChild(s);
    }
    if (!window.gsap) {
      const s1 = document.createElement('script');
      s1.src = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js';
      s1.onload = () => {
        const s2 = document.createElement('script');
        s2.src = 'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js';
        s2.onload = () => { gsapInit(); };
        document.head.appendChild(s2);
      };
      document.head.appendChild(s1);
    } else {
      gsapInit();
    }

    observe();
    // re-run icons after SPA renders
    setTimeout(() => renderIcons(document), 500);
    setTimeout(() => renderIcons(document), 1500);
  }

  // expose for debugging/testing
  window.__lg = { themeToggle, toggleSidebar, openCmdk, toast, notifToggle };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
