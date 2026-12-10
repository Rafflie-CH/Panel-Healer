/* ==========================================================================
   NUSANTARA · Workspace
   Rasa kayak VSCode: dock kiri, tab halaman, status bar, pintasan cepat.
   Semua navigasi kelihatan, ga ada tombol yang ndompleng.
   ========================================================================== */
(function () {
    'use strict';
    if (window.__nzWorkspace) return;
    window.__nzWorkspace = true;

    var TG = 'https://t.me/rafzbotz';
    var VERSION = (function () {
        var s = document.querySelector('script[src*="workspace.js"]');
        var m = s && s.src.match(/[?&]v=(\d+)/);
        return m ? m[1] : '18';
    })();
    function isAdmin() {
        var u = window.PanelUser || window.PterodactylUser || {};
        var v = (u.root_admin !== undefined ? u.root_admin : (u.admin_role !== undefined ? u.admin_role : u.admin));
        // only real root admin; never guess from DOM
        return v === true || v === 1 || v === '1';
    }
    function path() { return location.pathname; }

    // panel ini SPA, jadi halaman bisa ganti tanpa reload: jangan return permanen,
    // cukup sembunyikan chrome tiap rute yang bukan tempatnya.
    function hiddenHere() {
        var p = path();
        return /^\/auth(\/|$)/.test(p)
            || /^\/login(\/|$)/.test(p)
            || /^\/admin(\/|$)/.test(p)
            || /^\/dev-studio(\/|$)/.test(p)
            || /^\/admin\/designify/.test(p)
            || !!document.querySelector('.ds-shell')
            || !!document.querySelector('.designify-editor');
    }

    var ICONS = {
        dash: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.6 12 3l9 7.6"/><path d="M5 9.8V21h5.5v-6h3v6H19V9.8"/></svg>',
        server: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>',
        user: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M4.6 20c1.1-3.6 4-5.5 7.4-5.5s6.3 1.9 7.4 5.5"/></svg>',
        code: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/></svg>',
        globe: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>',
        admin: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v6c0 4.4 3.1 7.6 7.5 9 4.4-1.4 7.5-4.6 7.5-9V6L12 3Z"/><path d="m9 12 2 2 4-4"/></svg>',
        search: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
        look: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/></svg>',
        help: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2A2.6 2.6 0 0 1 14.5 10c0 1.7-2.5 2-2.5 3.6"/><path d="M12 17h.01"/></svg>',
        close: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>'
    };

    function api() { return window.NZ || {}; }

    function items() {
        var list = [
            { id: 'dash', label: 'Dasbor', href: '/', icon: ICONS.dash },
            { id: 'servers', label: 'Server', href: '/', icon: ICONS.server, match: /^\/(server|servers)/ },
            { id: 'acct', label: 'Akun', href: '/account', icon: ICONS.user, match: /^\/account/ },
            { id: 'dev', label: 'Dev Studio', href: '/dev-studio', icon: ICONS.code, match: /^\/dev-studio/ },
            { id: 'sub', label: 'Subdomain', href: '/subdomain', icon: ICONS.globe, match: /^\/subdomain/ }
        ];
        if (isAdmin()) list.push({ id: 'admin', label: 'Admin', href: '/admin', icon: ICONS.admin, match: /^\/admin/ });
        return list;
    }

    function isActive(it) {
        if (it.match) return it.match.test(path());
        return it.href === path();
    }

    /* ---------------- dock kiri ---------------- */
    function buildDock() {
        if (document.querySelector('.nz-dock')) return;
        var dock = document.createElement('nav');
        dock.className = 'nz-dock';
        dock.setAttribute('aria-label', 'Dock navigasi');
        items().forEach(function (it) {
            var a = document.createElement('a');
            a.href = it.href;
            a.className = 'nz-dock-btn' + (isActive(it) ? ' nz-dock-active' : '');
            a.innerHTML = it.icon + '<span class="nz-dock-tip">' + it.label + '</span>';
            a.setAttribute('aria-label', it.label);
            a.addEventListener('click', function () { a.classList.add('nz-dock-active'); });
            dock.appendChild(a);
        });
        var search = document.createElement('button');
        search.type = 'button';
        search.className = 'nz-dock-btn nz-dock-last';
        search.innerHTML = ICONS.search + '<span class="nz-dock-tip">Cari perintah (Ctrl Shift P)</span>';
        search.setAttribute('aria-label', 'Cari perintah');
        search.addEventListener('click', function () {
            if (api().palette) api().palette();
            else window.dispatchEvent(new KeyboardEvent('keydown', { key: 'P', ctrlKey: true, shiftKey: true, bubbles: true }));
        });
        dock.appendChild(search);

        var look = document.createElement('button');
        look.type = 'button';
        look.className = 'nz-dock-btn';
        look.innerHTML = ICONS.look + '<span class="nz-dock-tip">Tampilan (Ctrl Shift L)</span>';
        look.setAttribute('aria-label', 'Tampilan');
        look.addEventListener('click', function () { if (api().appearance) api().appearance(); });
        dock.appendChild(look);

        var help = document.createElement('a');
        help.href = TG;
        help.target = '_blank';
        help.rel = 'noopener';
        help.className = 'nz-dock-btn';
        help.innerHTML = ICONS.help + '<span class="nz-dock-tip">Bantuan</span>';
        help.setAttribute('aria-label', 'Bantuan');
        dock.appendChild(help);

        document.body.appendChild(dock);
        document.documentElement.classList.add('nz-has-dock');
        if (localStorage.getItem('nz:dock') === 'collapsed') document.documentElement.classList.add('nz-dock-collapsed');
    }

    /* ---------------- tab halaman ---------------- */
    function readTabs() {
        try { return JSON.parse(sessionStorage.getItem('nz:tabs') || '[]').filter(function (t) { return t && t.href; }); }
        catch (e) { return []; }
    }
    function writeTabs(tabs) {
        try { sessionStorage.setItem('nz:tabs', JSON.stringify(tabs.slice(-6))); } catch (e) {}
    }
    function titleFor(p) {
        var map = {
            '/': 'Dasbor',
            '/account': 'Akun',
            '/account/api': 'Akun · API',
            '/account/ssh': 'Akun · SSH',
            '/account/activity': 'Akun · Aktivitas',
            '/dev-studio': 'Dev Studio',
            '/admin': 'Admin',
            '/admin/servers': 'Server',
            '/admin/users': 'Pengguna',
            '/admin/settings': 'Setelan',
            '/admin/software-updates': 'Update panel'
        };
        if (map[p]) return map[p];
        if (p.indexOf('/server/') === 0) return 'Server';

        var adminMap = {
            users: 'Pengguna', servers: 'Server', nodes: 'Node', nests: 'Nest',
            mounts: 'Mount', locations: 'Lokasi', databases: 'Database', roles: 'Peran',
            alerts: 'Notif', webhooks: 'Webhook', settings: 'Setelan',
            'software-updates': 'Update panel', designify: 'Designify',
            monitoring: 'Pemantauan', extensions: 'Ekstensi', activity: 'Aktivitas', api: 'API'
        };
        var parts = p.replace(/^\//, '').split('/');
        if (parts[0] === 'admin' && parts[1]) {
            var base = adminMap[parts[1]] || parts[1].charAt(0).toUpperCase() + parts[1].slice(1);
            var tail = parts[2];
            return tail === 'create' ? 'Bikin ' + base : (tail === 'edit' ? base + ' · Ubah' : base);
        }
        var seg = parts[0] || 'dasbor';
        return seg.charAt(0).toUpperCase() + seg.slice(1);
    }
    function buildTabs() {
        // admin punya header sendiri — tab melayang di atas judul bikin dobel
        if (document.querySelector('.nz-tabs') || path() === '/' || /^\/server\//.test(path()) || /^\/admin(\/|$)/.test(path())) return;
        // dulu di sini pakai `path` (fungsi), bukan `path()` — akibatnya
        // titleFor() nerima fungsi dan tab bar + status bar ga pernah kebikin.
        var here = path();
        var tabs = readTabs();
        tabs = tabs.filter(function (t) { return t.href !== here; });
        tabs.push({ href: here, label: titleFor(here) });
        writeTabs(tabs);

        var bar = document.createElement('div');
        bar.className = 'nz-tabs';
        bar.setAttribute('role', 'tablist');
        tabs.forEach(function (t) {
            var a = document.createElement('a');
            a.className = 'nz-tab' + (t.href === here ? ' nz-tab-active' : '');
            a.href = t.href;
            a.setAttribute('role', 'tab');
            a.innerHTML = '<span>' + t.label + '</span>';
            var x = document.createElement('button');
            x.type = 'button';
            x.className = 'nz-tab-x';
            x.innerHTML = ICONS.close;
            x.setAttribute('aria-label', 'Tutup tab ' + t.label);
            x.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                var left = readTabs().filter(function (o) { return o.href !== t.href; });
                writeTabs(left);
                if (t.href === here) location.href = left.length ? left[left.length - 1].href : '/';
                else { a.remove(); }
            });
            a.appendChild(x);
            bar.appendChild(a);
        });
        var host = document.querySelector('.fi-main, main');
        if (host && host.parentElement) host.parentElement.insertBefore(bar, host);
        else document.body.appendChild(bar);
    }

    /* ---------------- status bar ---------------- */
    function buildStatus() {
        if (document.querySelector('.nz-statusbar')) return;
        var bar = document.createElement('div');
        bar.className = 'nz-statusbar';
        var info = document.createElement('div');
        info.className = 'nz-status-left';
        info.innerHTML =
            '<span class="nz-status-item">Nusantara v' + VERSION + '</span>' +
            '<span class="nz-status-item nz-status-path">' + (path() === '/' ? '/dasbor' : path()) + '</span>' +
            '<span class="nz-status-item nz-status-dot"><i></i> panel nyala</span>';
        bar.appendChild(info);

        var right = document.createElement('div');
        right.className = 'nz-status-right';
        var clock = document.createElement('span');
        clock.className = 'nz-status-item nz-status-clock';
        function tick() {
            var d = new Date();
            clock.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
        }
        tick();
        setInterval(tick, 30000);
        right.appendChild(clock);

        var cari = document.createElement('button');
        cari.type = 'button';
        cari.className = 'nz-status-btn';
        cari.innerHTML = 'cari <kbd>ctrl k</kbd>';
        cari.addEventListener('click', function () { if (api().palette) api().palette(); });
        right.appendChild(cari);

        var look = document.createElement('button');
        look.type = 'button';
        look.className = 'nz-status-btn';
        look.textContent = 'tampilan';
        look.addEventListener('click', function () { if (api().appearance) api().appearance(); });
        right.appendChild(look);

        bar.appendChild(right);
        document.body.appendChild(bar);
        document.documentElement.classList.add('nz-has-status');
    }

    /* ---------------- animasi masuk ---------------- */
    function animate() {
        var host = document.querySelector('.fi-main, main, #app');
        if (host) host.classList.add('nz-enter');
        document.body.classList.add('nz-page-ready');
    }

    /* ---------------- pintasan ---------------- */
    window.addEventListener('keydown', function (e) {
        var tag = (e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
        var mod = e.ctrlKey || e.metaKey;
        if (mod && !e.shiftKey && (e.key === 'b' || e.key === 'B')) {
            e.preventDefault();
            var collapsed = document.documentElement.classList.toggle('nz-dock-collapsed');
            try { localStorage.setItem('nz:dock', collapsed ? 'collapsed' : 'open'); } catch (er) {}
            if (api().toast) api().toast(collapsed ? 'Dock disembunyiin' : 'Dock dimunculin', 1400);
        }
        if (e.altKey && !mod && /^[1-6]$/.test(e.key)) {
            var it = items()[Number(e.key) - 1];
            if (it) { e.preventDefault(); location.href = it.href; }
        }
        if (!mod && e.key === 'g') { /* tunggu */ }
    });

    var gPending = false;
    window.addEventListener('keydown', function (e) {
        var tag = (e.target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'g') { gPending = true; setTimeout(function () { gPending = false; }, 900); return; }
        if (!gPending) return;
        var map = { d: '/', s: '/', a: '/account', e: '/dev-studio', m: '/admin' };
        var target = map[e.key.toLowerCase()];
        if (target) { e.preventDefault(); gPending = false; location.href = target; }
    });

    function removeChrome() {
        ['.nz-dock', '.nz-tabs', '.nz-statusbar'].forEach(function (sel) {
            document.querySelectorAll(sel).forEach(function (n) { n.remove(); });
        });
        document.documentElement.classList.remove('nz-has-dock', 'nz-has-status');
    }

    function sync() {
        if (hiddenHere()) { removeChrome(); return; }
        // satu bagian error jangan sampai bikin bagian lain ga kepasang
        [buildDock, buildTabs, buildStatus, animate].forEach(function (fn) {
            try { fn(); } catch (e) { /* diem, lanjut bagian berikutnya */ }
        });
    }

    function boot() {
        sync();
        window.addEventListener('popstate', function () { setTimeout(sync, 30); });
        try {
            var _ps = history.pushState;
            history.pushState = function () { var r = _ps.apply(this, arguments); setTimeout(sync, 0); return r; };
        } catch (e) {}

        // Dulu: MutationObserver di seluruh body + setInterval 1.5s. Dua-duanya
        // bikin DOM diperiksa terus padahal yang perlu dijaga cuma rute.
        var lastPath = location.pathname;
        function routeTick() {
            if (location.pathname === lastPath) return;
            lastPath = location.pathname;
            // tunggu konten SPA selesai render dulu
            setTimeout(sync, 30);
            setTimeout(sync, 600);
        }
        window.setInterval(routeTick, 700);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
