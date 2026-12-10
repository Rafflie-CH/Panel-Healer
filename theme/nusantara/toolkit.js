/* ==========================================================================
   NUSANTARA · Toolkit
   Command palette, appearance controls, shortcuts, breadcrumbs, copy chips.
   Dibuat di Indonesia oleh RafzHost — t.me/rafzbotz
   ========================================================================== */
(function () {
    'use strict';
    if (window.__nzToolkit) return;
    window.__nzToolkit = true;

    var TG = 'https://t.me/rafzbotz';
    var REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var PREF_DEFAULTS = { theme: null, glass: 2, accent: 'gold', customColor: '#E3B04B', density: 'normal', font: 'm', contrast: 'normal', focus: 'off', global: false };

    function isAuthPage() {
        return /^\/auth(\/|$)/.test(location.pathname) || /^\/login(\/|$)/.test(location.pathname);
    }

    function isAdminArea() {
        return /^\/admin(\/|$)/.test(location.pathname);
    }

    function isAdminUser() {
        var u = window.PanelUser || window.PterodactylUser || {};
        var v = (u.root_admin !== undefined ? u.root_admin : u.admin);
        return v === true || v === 1 || v === '1';
    }

    function storageKey(user) {
        user = user || (window.PanelUser && window.PanelUser.username) || '';
        return user ? 'nz:prefs:user:' + user : 'nz:prefs';
    }
    var STORE = storageKey();
    var GLOBAL_STORE = 'nz:prefs:global';

    function loadPrefs() {
        STORE = storageKey();
        var base = {};
        try { base = Object.assign({}, PREF_DEFAULTS, JSON.parse(localStorage.getItem(GLOBAL_STORE) || '{}')); } catch (e) {}
        var own = {};
        try { own = Object.assign({}, PREF_DEFAULTS, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (e) {}
        // user prefs override global, but only if they exist
        var hasOwn = false;
        try { hasOwn = !!localStorage.getItem(STORE); } catch (e) {}
        prefs = hasOwn ? Object.assign({}, PREF_DEFAULTS, base, own) : Object.assign({}, PREF_DEFAULTS, base);
    }

    var prefs = Object.assign({}, PREF_DEFAULTS);
    loadPrefs();

    function save() {
        try {
            localStorage.setItem(STORE, JSON.stringify(prefs));
            if (prefs.global) {
                localStorage.setItem(GLOBAL_STORE, JSON.stringify(prefs));
                var meta = document.querySelector('meta[name="csrf-token"]');
                if (meta && isAdminUser()) {
                    fetch('/nusantara/prefs', {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': meta.content },
                        body: JSON.stringify({ global: prefs })
                    }).catch(function () {});
                }
            }
        } catch (e) {}
    }

    function loadGlobalFromServer() {
        fetch('/nusantara/prefs', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) {
                if (!j || !j.global) return;
                try { localStorage.setItem(GLOBAL_STORE, JSON.stringify(j.global)); } catch (e) {}
                var hasOwn = false;
                try { hasOwn = !!localStorage.getItem(STORE); } catch (e) {}
                if (!hasOwn) { prefs = Object.assign({}, PREF_DEFAULTS, j.global); applyPrefs(); }
            })
            .catch(function () {});
    }

    function hexToRgb(hex) {
        hex = (hex || '').replace('#', '');
        if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join('');
        if (hex.length !== 6) return null;
        var n = parseInt(hex, 16);
        return (n >> 16 & 255) + ' ' + (n >> 8 & 255) + ' ' + (n & 255);
    }

    /* ---------------- apply ---------------- */
    function guardTheme() {
        var html = document.documentElement;
        new MutationObserver(function () {
            if (!prefs.theme) return;
            var want = prefs.theme === 'dark' ||
                (prefs.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
            if (want && !html.classList.contains('dark')) { html.classList.add('dark'); html.classList.remove('light'); }
            if (!want && !html.classList.contains('light')) { html.classList.add('light'); html.classList.remove('dark'); }
        }).observe(html, { attributes: true, attributeFilter: ['class'] });
    }

    function applyPrefs() {
        var html = document.documentElement;
        html.setAttribute('data-nz-glass', String(prefs.glass));
        if (prefs.accent === 'custom') html.setAttribute('data-nz-accent', 'custom');
        else if (prefs.accent && prefs.accent !== 'gold') html.setAttribute('data-nz-accent', prefs.accent);
        else html.removeAttribute('data-nz-accent');
        if (prefs.accent === 'custom' && prefs.customColor) {
            html.style.setProperty('--nz-gold', prefs.customColor);
            html.style.setProperty('--nz-gold-soft', prefs.customColor);
            var rgb = hexToRgb(prefs.customColor);
            if (rgb) html.style.setProperty('--color-primary', rgb);
        } else {
            html.style.removeProperty('--nz-gold');
            html.style.removeProperty('--nz-gold-soft');
            html.style.removeProperty('--color-primary');
        }
        if (prefs.density === 'compact') html.setAttribute('data-nz-density', 'compact');
        else html.removeAttribute('data-nz-density');
        if (prefs.font === 's' || prefs.font === 'l') html.setAttribute('data-nz-font', prefs.font);
        else html.removeAttribute('data-nz-font');
        if (prefs.contrast === 'high') html.setAttribute('data-nz-contrast', 'high');
        else html.removeAttribute('data-nz-contrast');
        if (prefs.focus === 'on') html.setAttribute('data-nz-focus', 'on');
        else html.removeAttribute('data-nz-focus');
        if (prefs.theme) {
            var dark = prefs.theme === 'dark' ||
                (prefs.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
            html.classList.toggle('dark', dark);
            html.classList.toggle('light', !dark);
            try { localStorage.setItem('theme', prefs.theme); } catch (e) {}
        }
    }

    /* ---------------- toast ---------------- */
    function ensureToastStack() {
        var stack = document.querySelector('.nz-toast-stack');
        if (!stack) {
            stack = document.createElement('div');
            stack.className = 'nz-toast-stack';
            document.body.appendChild(stack);
        }
        return stack;
    }

    function toast(message, ms) {
        var stack = ensureToastStack();
        var el = document.createElement('div');
        el.className = 'nz-toast';
        el.innerHTML = message;
        stack.appendChild(el);
        setTimeout(function () {
            el.style.opacity = '0';
            el.style.transition = 'opacity .2s ease';
            setTimeout(function () { el.remove(); }, 220);
        }, ms || 2600);
    }
    window.nzToast = toast;

    /* ---------------- icons ---------------- */
    var ICONS = {
        dash: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
        code: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9 18-6-6 6-6M15 6l6 6-6 6"/></svg>',
        gear: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
        sun: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
        moon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8z"/></svg>',
        key: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.6-8.6M15 5l3 3M18 2l3 3"/></svg>',
        bolt: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>',
        book: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h9a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M16 7h4v13h-4"/></svg>',
        eye: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>',
        tg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M21.9 4.3 18.6 20c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-4.9 9-8.1c.4-.4-.1-.6-.6-.2L6.1 13.1 1.3 11.6c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3z"/></svg>',
        copy: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
        globe: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>',
        admin: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/></svg>'
    };

    /* ---------------- commands ---------------- */
    function commands() {
        var list = [
            { id: 'dash', label: 'Buka Dasbor', k: 'G D', icon: ICONS.dash, run: function () { go('/'); } },
            { id: 'account', label: 'Ringkasan Akun', k: '', icon: ICONS.gear, run: function () { go('/account'); } },
            { id: 'apikeys', label: 'Kunci API', k: '', icon: ICONS.key, run: function () { go('/account/api'); } },
            { id: 'ssh', label: 'Kunci SSH', k: '', icon: ICONS.key, run: function () { go('/account/ssh'); } },
            { id: 'activity', label: 'Aktivitas Akun', k: '', icon: ICONS.book, run: function () { go('/account/activity'); } },
            { id: 'dev', label: 'Dev Studio — editor + AI agent', k: '', icon: ICONS.code, run: function () { go('/dev-studio'); } },
            { id: 'subdomain', label: 'Subdomain Manager', k: '', icon: ICONS.globe, run: function () { go('/subdomain'); } },
            { id: 'theme', label: 'Ganti tema terang / gelap', k: '', icon: ICONS.moon, run: toggleTheme },
            { id: 'appearance', label: 'Panel tampilan (glass, aksen, kepadatan)', k: '', icon: ICONS.sun, run: openAppearance },
            { id: 'focus', label: 'Mode fokus (sembunyikan chrome)', k: '', icon: ICONS.eye, run: toggleFocus },
            { id: 'glass-0', label: 'Glass: mati', k: '', icon: ICONS.eye, run: function () { setPref('glass', 0); } },
            { id: 'glass-1', label: 'Glass: ringan', k: '', icon: ICONS.eye, run: function () { setPref('glass', 1); } },
            { id: 'glass-2', label: 'Glass: standar', k: '', icon: ICONS.eye, run: function () { setPref('glass', 2); } },
            { id: 'glass-3', label: 'Glass: maksimal', k: '', icon: ICONS.eye, run: function () { setPref('glass', 3); } },
            { id: 'shortcuts', label: 'Daftar pintasan keyboard', k: '?', icon: ICONS.bolt, run: openShortcuts },
            { id: 'admin', label: 'Panel Admin', k: '', icon: ICONS.admin, run: function () { go('/admin'); } },
            { id: 'tg', label: 'Bantuan Telegram (RafzHost)', k: '', icon: ICONS.tg, run: function () { window.open(TG, '_blank', 'noopener'); } },
            { id: 'copyurl', label: 'Salin URL halaman ini', k: '', icon: ICONS.copy, run: copyUrl },
            { id: 'reload', label: 'Muat ulang halaman', k: '', icon: ICONS.bolt, run: function () { location.reload(); } }
        ];
        // user biasa ga boleh lihat perintah admin
        return list.filter(function (c) { return c.id !== 'admin' || isAdminUser(); });
    }

    function go(path) {
        if (location.pathname === path) { closeOverlays(); return; }
        history.pushState({}, '', path);
        window.dispatchEvent(new PopStateEvent('popstate'));
        setTimeout(function () { location.assign(path); }, 30);
    }

    function copyUrl() {
        navigator.clipboard.writeText(location.href).then(function () {
            toast('URL disalin ke clipboard');
        }).catch(function () { toast('Gagal menyalin URL'); });
    }

    function toggleTheme() {
        var dark = document.documentElement.classList.contains('dark');
        prefs.theme = dark ? 'light' : 'dark';
        save(); applyPrefs();
    }

    function toggleFocus() {
        prefs.focus = prefs.focus === 'on' ? 'off' : 'on';
        save(); applyPrefs();
        toast(prefs.focus === 'on' ? 'Mode fokus aktif — tekan Esc untuk keluar' : 'Mode fokus nonaktif');
    }

    function setPref(key, value) {
        prefs[key] = value; save(); applyPrefs();
        toast('Preferensi tersimpan: <b>' + key + '</b>');
    }

    /* ---------------- overlay plumbing ---------------- */
    var overlays = [];
    function closeOverlays() {
        overlays.forEach(function (el) { el.remove(); });
        overlays = [];
    }
    window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeOverlays();
    });

    /* ---------------- command palette ---------------- */
    function openPalette() {
        closeOverlays();
        var back = document.createElement('div');
        back.className = 'nz-palette-backdrop';
        back.innerHTML = '<div class="nz-palette" role="dialog" aria-label="Command palette">' +
            '<input type="text" placeholder="Cari perintah… (ketik untuk memfilter)" autocomplete="off" />' +
            '<div class="nz-palette-list"></div></div>';
        document.body.appendChild(back);
        overlays.push(back);

        var input = back.querySelector('input');
        var listEl = back.querySelector('.nz-palette-list');
        var all = commands();
        var active = 0;

        function render() {
            var q = input.value.trim().toLowerCase();
            var items = all.filter(function (c) { return !q || c.label.toLowerCase().indexOf(q) >= 0 || c.id.indexOf(q) >= 0; });
            listEl.innerHTML = items.length ? items.map(function (c, i) {
                return '<div class="nz-palette-item" data-index="' + i + '" data-active="' + (i === active) + '">' +
                    '<span class="nz-ico">' + c.icon + '</span><span>' + c.label + '</span>' +
                    (c.k ? '<span class="nz-k">' + c.k + '</span>' : '') + '</div>';
            }).join('') : '<div class="nz-palette-empty">Tidak ada perintah yang cocok.</div>';
            Array.prototype.forEach.call(listEl.children, function (el) {
                el.addEventListener('click', function () { var i = Number(el.dataset.index); closeOverlays(); items[i].run(); });
            });
            back._items = items;
        }

        input.addEventListener('input', function () { active = 0; render(); });
        input.addEventListener('keydown', function (e) {
            var items = back._items || [];
            if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, items.length - 1); render(); }
            if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); render(); }
            if (e.key === 'Enter') {
                e.preventDefault();
                if (items[active]) { closeOverlays(); items[active].run(); }
            }
        });
        back.addEventListener('click', function (e) { if (e.target === back) closeOverlays(); });
        render();
        setTimeout(function () { input.focus(); }, 30);
    }

    /* ---------------- appearance ---------------- */
    function openAppearance() {
        closeOverlays();
        var back = document.createElement('div');
        back.className = 'nz-sheet-backdrop';
        back.innerHTML = '<div class="nz-sheet" role="dialog" aria-label="Panel tampilan">' +
            '<h3>Tampilan kamu</h3>' +
            '<p class="nz-sub">Atur warna, efek kaca, dan ukuran teks sesuka kamu. Tersimpan otomatis di akun ini.</p>' +
            '<div class="nz-row"><label>Tema</label><div class="nz-seg" data-seg="theme">' +
            '<button data-v="light">Terang</button><button data-v="dark">Gelap</button><button data-v="system">Sistem</button></div></div>' +
            '<div class="nz-row"><label>Efek kaca</label><input class="nz-range" type="range" min="0" max="3" step="1" data-range="glass" /></div>' +
            '<div class="nz-row"><label>Warna aksen</label><div class="nz-swatches" data-accents>' +
            '<button class="nz-swatch" data-v="gold" style="background:#E3B04B"></button>' +
            '<button class="nz-swatch" data-v="teal" style="background:#23B5A0"></button>' +
            '<button class="nz-swatch" data-v="coral" style="background:#E2674B"></button>' +
            '<button class="nz-swatch" data-v="indigo" style="background:#7A92FF"></button>' +
            '<button class="nz-swatch" data-v="orange" style="background:#F08A3C"></button>' +
            '<button class="nz-swatch" data-v="lime" style="background:#8ED04B"></button>' +
            '<button class="nz-swatch" data-v="pink" style="background:#F05C9A"></button>' +
            '<button class="nz-swatch" data-v="violet" style="background:#A87BFF"></button>' +
            '<button class="nz-swatch" data-v="custom" style="background:linear-gradient(135deg,#ff0080,#7928ca,#2af598);border:1px dashed rgba(255,255,255,.4)"></button></div></div>' +
            '<div class="nz-row"><label>Geser warna</label><input class="nz-range" type="range" min="0" max="360" step="1" data-hue value="41"></div>' +
            '<div class="nz-row"><label>Warna sendiri</label><div style="display:flex;gap:8px;align-items:center;flex:1">' +
            '<input type="color" data-color="custom" value="' + (prefs.customColor || '#E3B04B') + '" style="width:44px;height:34px;border:0;border-radius:9px;background:transparent;cursor:pointer">' +
            '<input type="text" data-hex="custom" value="' + (prefs.customColor || '#E3B04B') + '" placeholder="#E3B04B" style="flex:1;background:rgba(5,16,28,.8);color:#e9f1f8;border:1px solid rgba(148,178,205,.16);border-radius:9px;padding:7px 9px;font-family:monospace;font-size:12px">' +
            '</div></div>' +
            (isAdminUser() ? '<div class="nz-row"><label>Global (admin)</label><div class="nz-seg" data-seg="global"><button data-v="off">Mati</button><button data-v="on">Aktif</button></div></div>' : '') +
            '<div class="nz-row"><label>Kepadatan</label><div class="nz-seg" data-seg="density">' +
            '<button data-v="normal">Nyaman</button><button data-v="compact">Padat</button></div></div>' +
            '<div class="nz-row"><label>Ukuran teks</label><div class="nz-seg" data-seg="font">' +
            '<button data-v="s">Kecil</button><button data-v="m">Normal</button><button data-v="l">Besar</button></div></div>' +
            '<div class="nz-row"><label>Kontras tinggi</label><div class="nz-seg" data-seg="contrast">' +
            '<button data-v="normal">Normal</button><button data-v="high">Tinggi</button></div></div>' +
            '<div class="nz-row"><label>Mode fokus</label><div class="nz-seg" data-seg="focus">' +
            '<button data-v="off">Mati</button><button data-v="on">Aktif</button></div></div>' +
            '<div class="nz-row"><label>Reset preferensi</label><button type="button" class="nz-seg" data-reset style="padding:6px 12px;color:inherit;background:rgba(148,178,205,.08);border:1px solid rgba(148,178,205,.2);border-radius:9px;font-size:11px;font-weight:600;cursor:pointer">Reset</button></div>' +
            '</div>';
        document.body.appendChild(back);
        overlays.push(back);
        back.addEventListener('click', function (e) { if (e.target === back) closeOverlays(); });

        function sync() {
            back.querySelectorAll('[data-seg]').forEach(function (seg) {
                var key = seg.dataset.seg;
                var current = key === 'theme' ? (prefs.theme || (document.documentElement.classList.contains('dark') ? 'dark' : 'light')) : prefs[key];
                Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
                    b.setAttribute('aria-pressed', String(b.dataset.v === current));
                });
            });
            back.querySelectorAll('[data-accents] button').forEach(function (b) {
                b.setAttribute('aria-pressed', String(b.dataset.v === (prefs.accent || 'gold')));
            });
            var ci = back.querySelector('[data-color="custom"]');
            if (ci) ci.value = prefs.customColor || '#E3B04B';
            var hi = back.querySelector('[data-hex="custom"]');
            if (hi) hi.value = prefs.customColor || '#E3B04B';
            var gs = back.querySelector('[data-seg="global"]');
            if (gs) {
                var cur = prefs.global ? 'on' : 'off';
                Array.prototype.forEach.call(gs.querySelectorAll('button'), function (b) {
                    b.setAttribute('aria-pressed', String(b.dataset.v === cur));
                });
            }
            var r = back.querySelector('[data-range="glass"]');
            if (r) r.value = String(prefs.glass);
        }

        back.querySelectorAll('[data-seg] button').forEach(function (b) {
            b.addEventListener('click', function () {
                var key = b.parentElement.dataset.seg;
                prefs[key] = b.dataset.v; save(); applyPrefs(); sync();
            });
        });
        back.querySelectorAll('[data-accents] button').forEach(function (b) {
            b.addEventListener('click', function () { prefs.accent = b.dataset.v; save(); applyPrefs(); sync(); });
        });
        var colorInput = back.querySelector('[data-color="custom"]');
        var hexInput = back.querySelector('[data-hex="custom"]');
        function applyCustomColor(val) {
            if (!/^#?[0-9a-fA-F]{3,8}$/.test(val)) return;
            if (val.charAt(0) !== '#') val = '#' + val;
            prefs.customColor = val;
            prefs.accent = 'custom';
            save(); applyPrefs(); sync();
        }
        if (colorInput) colorInput.addEventListener('input', function () { applyCustomColor(colorInput.value); if (hexInput) hexInput.value = colorInput.value; });
        if (hexInput) hexInput.addEventListener('change', function () { applyCustomColor(hexInput.value); if (colorInput) colorInput.value = prefs.customColor || '#E3B04B'; });
        var gseg = back.querySelector('[data-seg="global"]');
        if (gseg) {
            Array.prototype.forEach.call(gseg.querySelectorAll('button'), function (b) {
                b.addEventListener('click', function () {
                    prefs.global = b.dataset.v === 'on';
                    save(); applyPrefs(); sync();
                    toast(prefs.global ? 'Perubahan diterapkan global' : 'Preferensi personal');
                });
            });
        }
        var range = back.querySelector('[data-range="glass"]');
        if (range) range.addEventListener('input', function () { prefs.glass = Number(range.value); save(); applyPrefs(); sync(); });
        function hslToHex(h, s2, l) {
            s2 /= 100; l /= 100;
            var c = (1 - Math.abs(2 * l - 1)) * s2, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
            if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
            else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
            var to = function (v) { return ('0' + Math.round((v + m) * 255).toString(16)).slice(-2); };
            return '#' + to(r) + to(g) + to(b);
        }
        var hue = back.querySelector('[data-hue]');
        if (hue) hue.addEventListener('input', function () {
            var hex = hslToHex(Number(hue.value), 72, 58);
            prefs.customColor = hex; prefs.accent = 'custom';
            save(); applyPrefs(); sync();
            var ci = back.querySelector('[data-color="custom"]'); if (ci) ci.value = hex;
            var hi = back.querySelector('[data-hex="custom"]'); if (hi) hi.value = hex;
        });
        var reset = back.querySelector('[data-reset]');
        if (reset) reset.addEventListener('click', function () {
            prefs = Object.assign({}, PREF_DEFAULTS);
            save(); applyPrefs(); sync(); toast('Preferensi dikembalikan ke bawaan');
        });
        sync();
    }

    /* ---------------- shortcuts sheet ---------------- */
    function openShortcuts() {
        closeOverlays();
        var rows = [
            ['Command palette', 'Ctrl Shift P'],
            ['Panel tampilan', 'Ctrl Shift L'],
            ['Cari server (bawaan panel)', 'Ctrl K'],
            ['Mode fokus', 'Ctrl Shift F'],
            ['Daftar pintasan', 'Shift /'],
            ['Tutup dialog', 'Esc'],
            ['Dev Studio', 'Ctrl Shift D'],
            ['Kirim pesan AI', 'Ctrl Enter']
        ];
        var back = document.createElement('div');
        back.className = 'nz-palette-backdrop';
        back.innerHTML = '<div class="nz-shortcuts">' +
            '<h3>Pintasan Nusantara</h3><div class="nz-shortcut-grid">' +
            rows.map(function (r) { return '<div class="nz-shortcut"><span>' + r[0] + '</span><kbd>' + r[1] + '</kbd></div>'; }).join('') +
            '</div></div>';
        document.body.appendChild(back);
        overlays.push(back);
        back.addEventListener('click', function (e) { if (e.target === back) closeOverlays(); });
    }

    /* ---------------- tombol kembali ---------------- */
    function injectCrumbs() {
        if (location.pathname === '/' || isAuthPage() || isAdminArea()) return;
        var col = document.querySelector('div.w-full.min-w-0.flex-1.overflow-y-auto');
        if (!col || col.querySelector('.nz-back-pill')) return;
        var a = document.createElement('a');
        a.className = 'nz-back-pill';
        a.href = '/';
        a.innerHTML = '<span aria-hidden="true">\u2190</span> Kembali ke Dasbor';
        col.insertBefore(a, col.firstElementChild);
    }

    /* ---------------- copy address chips ---------------- */
    var IP_RE = /\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}):(\d{2,5})\b/;
    var chipPath = null;
    var chipPass = 0;
    function injectCopyChips() {
        // dulu ini jalan tiap mutasi DOM dan nyisir semua p/span/div di halaman.
        // sekarang: maksimal 2 kali per halaman (render awal + setelah data masuk).
        if (chipPath !== location.pathname) { chipPath = location.pathname; chipPass = 0; }
        if (chipPass >= 2) return;
        chipPass++;
        var col = document.querySelector('div.w-full.min-w-0.flex-1.overflow-y-auto');
        if (!col) return;
        var nodes = col.querySelectorAll('p, span, div');
        var max = Math.min(nodes.length, 1200);
        for (var i = 0; i < max; i++) {
            var el = nodes[i];
            if (el.children.length || !el.textContent || el.dataset.nzIp) continue;
            var m = el.textContent.match(IP_RE);
            if (!m) continue;
            el.dataset.nzIp = '1';
            var btn = document.createElement('button');
            btn.className = 'nz-copy';
            btn.type = 'button';
            btn.innerHTML = ICONS.copy + ' salin';
            btn.addEventListener('click', (function (addr) {
                return function (e) {
                    e.preventDefault(); e.stopPropagation();
                    navigator.clipboard.writeText(addr).then(function () { toast('Alamat disalin: <b>' + addr + '</b>'); });
                };
            })(m[0]));
            el.appendChild(btn);
        }
    }

    /* ---------------- dev studio link ---------------- */
    function injectDevLink() {
        if (!isAdminUser()) return;
        var sidebar = document.querySelector('div[class~="w-56.25"]');
        if (!sidebar || sidebar.querySelector('.nz-dev-link')) return;
        var host = sidebar.querySelector('div[class~="flex-1"]') || sidebar;
        var items = host.querySelectorAll('a');
        if (!items.length) return;
        var link = document.createElement('a');
        link.href = '/dev-studio';
        link.className = 'nz-dev-link';
        link.innerHTML = ICONS.code + ' <span>Dev Studio</span>';
        var last = items[items.length - 1];
        last.parentElement.parentElement.appendChild(link);

        var look = document.createElement('a');
        look.href = '#';
        look.className = 'nz-only-mobile';
        look.innerHTML = ICONS.sun + ' <span>Tampilan</span>';
        look.addEventListener('click', function (e) { e.preventDefault(); openAppearance(); });
        last.parentElement.parentElement.appendChild(look);
    }

    /* ---------------- chrome ---------------- */
    var QN = {
        back: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
        home: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.6V21h5v-6h4v6h5V9.6"/></svg>',
        user: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/></svg>',
        look: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/></svg>'
    };

    function setQnActive(el) {
        var qn = document.querySelector('.nz-quicknav');
        if (!qn) return;
        Array.prototype.forEach.call(qn.querySelectorAll('.nz-qn'), function (a) { a.classList.remove('nz-qn-active'); });
        el.classList.add('nz-qn-active');
    }

    function updateQuickNavActive() {
        var path = location.pathname;
        var qn = document.querySelector('.nz-quicknav');
        if (!qn) return;
        Array.prototype.forEach.call(qn.querySelectorAll('a.nz-qn'), function (a) {
            var href = a.getAttribute('href') || '';
            var active = href === '/' ? (path === '/' || path === '') : path.indexOf(href) === 0;
            a.classList.toggle('nz-qn-active', active);
        });
    }

    function injectQuickNav() {
        if (isAuthPage()) {
            var stale = document.querySelector('.nz-quicknav');
            if (stale) stale.remove();
            return;
        }
        if (document.querySelector('.nz-quicknav')) { updateQuickNavActive(); return; }
        var path = location.pathname;
        var nav = document.createElement('nav');
        nav.className = 'nz-quicknav';
        nav.setAttribute('aria-label', 'Navigasi cepat');

        if (path !== '/' && path !== '') {
            var back = document.createElement('button');
            back.className = 'nz-qn';
            back.type = 'button';
            back.innerHTML = QN.back + '<span>Kembali</span>';
            back.addEventListener('click', function () {
                if (history.length > 1) history.back(); else location.href = '/';
            });
            nav.appendChild(back);
        }

        var isHome = path === '/' || path === '';
        var adminArea = isAdminArea();

        // di area admin cukup satu jalan balik ke panel klien, jangan numpuk
        if (adminArea) {
            var backPanel = document.createElement('a');
            backPanel.className = 'nz-qn';
            backPanel.href = '/';
            backPanel.title = 'Kembali ke panel klien';
            backPanel.setAttribute('aria-label', 'Kembali ke panel klien');
            backPanel.innerHTML = QN.home + '<span>Panel klien</span>';
            nav.appendChild(backPanel);
        } else {
            var home = document.createElement('a');
            home.className = 'nz-qn' + (isHome ? ' nz-qn-active' : '');
            home.href = '/';
            home.title = 'Dasbor';
            home.setAttribute('aria-label', 'Dasbor');
            home.innerHTML = QN.home + '<span>Dasbor</span>';
            home.addEventListener('click', function () { setQnActive(home); });
            nav.appendChild(home);

            var acct = document.createElement('a');
            acct.className = 'nz-qn' + (path.indexOf('/account') === 0 ? ' nz-qn-active' : '');
            acct.href = '/account';
            acct.title = 'Akun';
            acct.setAttribute('aria-label', 'Akun');
            acct.innerHTML = QN.user + '<span>Akun</span>';
            acct.addEventListener('click', function () { setQnActive(acct); });
            nav.appendChild(acct);

            var sub = document.createElement('a');
            sub.className = 'nz-qn' + (path.indexOf('/subdomain') === 0 ? ' nz-qn-active' : '');
            sub.href = '/subdomain';
            sub.title = 'Subdomain Manager';
            sub.setAttribute('aria-label', 'Subdomain Manager');
            sub.innerHTML = ICONS.globe + '<span>Subdomain</span>';
            sub.addEventListener('click', function () { setQnActive(sub); });
            nav.appendChild(sub);

            // tombol admin cuma buat root admin beneran, bukan nebak dari DOM
            if (isAdminUser()) {
                var adm = document.createElement('a');
                adm.className = 'nz-qn';
                adm.href = '/admin';
                adm.title = 'Panel Admin';
                adm.setAttribute('aria-label', 'Panel Admin');
                adm.innerHTML = ICONS.admin + '<span>Admin</span>';
                adm.addEventListener('click', function () { setQnActive(adm); });
                nav.appendChild(adm);
            }
        }

        var look = document.createElement('button');
        look.className = 'nz-qn';
        look.type = 'button';
        look.innerHTML = QN.look + '<span>Tampilan</span>';
        look.addEventListener('click', function () { openAppearance(); });
        nav.appendChild(look);

        document.body.appendChild(nav);
        updateQuickNavActive();
    }

    function removeOwnChrome() {
        ['.nz-quicknav', '.nz-fab', '.nz-top', '.nz-toast-stack'].forEach(function (sel) {
            document.querySelectorAll(sel).forEach(function (n) { n.remove(); });
        });
    }

    function injectChrome() {
        if (isAuthPage()) { removeOwnChrome(); return; }
        if (document.querySelector('.nz-fab')) return;
        var fab = document.createElement('button');
        fab.className = 'nz-fab';
        fab.type = 'button';
        fab.title = 'Panel tampilan (Ctrl+Shift+L)';
        fab.setAttribute('aria-label', 'Panel tampilan');
        fab.innerHTML = ICONS.sun;
        fab.addEventListener('click', openAppearance);
        document.body.appendChild(fab);

        var top = document.createElement('button');
        top.className = 'nz-top';
        top.type = 'button';
        top.title = 'Kembali ke atas';
        top.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
        top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }); });
        document.body.appendChild(top);

        var scheduled = false;
        window.addEventListener('scroll', function () {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(function () {
                scheduled = false;
                top.dataset.show = String(window.scrollY > 420);
            });
        }, { passive: true });
    }

    /* ---------------- favicon ---------------- */
    function fixAvatar() {
        document.querySelectorAll('img[alt="Avatar"]').forEach(function (img) {
            var src = img.getAttribute('src') || '';
            if (!src || /reviactyl/i.test(src) || /placeholder|default-avatar|blank/i.test(src)) {
                img.setAttribute('src', '/themes/nusantara/icon.svg');
                img.style.objectFit = 'cover';
            }
        });
    }

    function setIcon() {
        var link = document.querySelector('link[rel="icon"]');
        if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
        }
        if (!link.href.includes('nusantara')) link.href = '/themes/nusantara/icon.svg?v=1';
    }

    /* ---------------- shortcuts ---------------- */
    window.addEventListener('keydown', function (e) {
        var mod = e.ctrlKey || e.metaKey;
        if (mod && e.shiftKey && (e.key === 'P' || e.key === 'p')) { e.preventDefault(); openPalette(); return; }
        if (mod && e.shiftKey && (e.key === 'L' || e.key === 'l')) { e.preventDefault(); openAppearance(); return; }
        if (mod && e.shiftKey && (e.key === 'F' || e.key === 'f')) { e.preventDefault(); toggleFocus(); return; }
        if (mod && e.shiftKey && (e.key === 'D' || e.key === 'd')) { e.preventDefault(); location.assign('/dev-studio'); return; }
        var tag = (e.target.tagName || '').toLowerCase();
        var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
        if (!typing && e.key === '?' && !mod) { e.preventDefault(); openShortcuts(); }
    });

    /* ---------------- boot ---------------- */
    function apply() {
        if (isAuthPage()) { removeOwnChrome(); return; }
        injectCrumbs();
        injectDevLink();
        injectQuickNav();
        updateQuickNavActive();
        injectCopyChips();
        fixAvatar();
        setIcon();
    }
    var queued = false;
    function schedule() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; apply(); });
    }

    window.NZ = {
        palette: openPalette,
        appearance: openAppearance,
        shortcuts: openShortcuts,
        toast: toast
    };

    function boot() {
        applyPrefs();
        loadGlobalFromServer();
        injectChrome();
        apply();
        try {
            var _ps = history.pushState;
            history.pushState = function () { var r = _ps.apply(this, arguments); setTimeout(function () { injectChrome(); apply(); }, 0); return r; };
        } catch (e) {}
        window.addEventListener('popstate', function () { injectChrome(); apply(); });

        // Tidak ada lagi MutationObserver + interval 1.5s. Keduanya memanggil
        // apply() (yang nyisir DOM) terus-menerus dan itu sumber utama CPU
        // tinggi. Cukup bandingkan path — murah banget.
        var lastPath = location.pathname;
        function routeTick() {
            if (location.pathname === lastPath) return;
            lastPath = location.pathname;
            injectChrome(); apply();
            window.setTimeout(apply, 600);
            window.setTimeout(apply, 1800);
        }
        window.setInterval(routeTick, 700);

        setTimeout(schedule, 800);
        setTimeout(schedule, 2400);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
