/* ==========================================================================
   NUSANTARA · Theme for RafzHost
   Enhancement layer: branding, dashboard hero, reveal, scroll progress.
   Buat di Indonesia, oleh RafzHost — t.me/rafzbotz
   ========================================================================== */
(function () {
    'use strict';

    if (window.__nzBooted) return;
    window.__nzBooted = true;

    var TELEGRAM = 'https://t.me/rafzbotz';
    var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var contentCol = 'div.w-full.min-w-0.flex-1.overflow-y-auto';

    /* ---------------- auto theme update (version check vs GitHub) ---------------- */
    var NZ_THEME_VERSION_URL = 'https://raw.githubusercontent.com/Rafflie-CH/Panel-Healer/main/panel-theme/nusantara/VERSION';
    function nzAssetEls() {
        return Array.prototype.slice.call(document.querySelectorAll('link[href*="/themes/nusantara/"], script[src*="/themes/nusantara/"]'));
    }
    function nzCurrentAssetVersion() {
        var els = nzAssetEls();
        var max = null;
        for (var i = 0; i < els.length; i++) {
            var attr = els[i].getAttribute('href');
            if (attr === null) attr = els[i].getAttribute('src');
            if (!attr) continue;
            var m = attr.match(/[?&]v=(\d+)/);
            if (m) {
                var v = parseInt(m[1], 10);
                if (max === null || v > max) max = v;
            }
        }
        return max;
    }
    function nzBumpAssetVersion(newV) {
        var els = nzAssetEls();
        for (var i = 0; i < els.length; i++) {
            var el = els[i];
            var attr = el.getAttribute('href');
            if (attr === null) attr = el.getAttribute('src');
            if (!attr) continue;
            var cur = el.getAttribute(attr) || '';
            var next = cur.replace(/([?&])v=\d+/, '$1v=' + newV);
            if (next !== cur) el.setAttribute(attr, next);
        }
    }
    function nzLatestVersion() {
        return fetch(NZ_THEME_VERSION_URL)
            .then(function (r) { return r.text(); })
            .then(function (t) { var n = parseInt(String(t).trim(), 10); return isNaN(n) ? null : n; })
            .catch(function () { return null; });
    }
    function nzCheckThemeUpdate() {
        var cur = nzCurrentAssetVersion();
        if (cur === null) return;
        nzLatestVersion().then(function (v) {
            if (v !== null && v !== cur) {
                nzBumpAssetVersion(v);
                window.location.reload();
            }
        });
    }
    window.NusantaraThemeUpdate = { check: nzCheckThemeUpdate, version: nzCurrentAssetVersion };
    nzCheckThemeUpdate();

    /* ---------------- brand note in the top bar ---------------- */
    function injectBrandNote() {
        var bar = document.querySelector('div.fixed.h-16.w-full');
        if (!bar || bar.querySelector('.nz-brand-note')) return;
        var left = bar.querySelector('div.flex.items-center.gap-4') || bar.firstElementChild;
        if (!left) return;
        var chip = document.createElement('span');
        chip.className = 'nz-brand-note';
        chip.innerHTML = '<i></i>Panel Nusantara';
        chip.title = 'Tema Nusantara — buat di Indonesia, oleh RafzHost';
        left.appendChild(chip);
    }

    /* ---------------- dashboard hero ---------------- */
    function currentUsername() {
        return fetch('/api/client/account', {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
        })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) { return (j && j.attributes && j.attributes.username) || ''; })
            .catch(function () { return ''; });
    }

    function wibTime() {
        try {
            return new Intl.DateTimeFormat('id-ID', {
                timeZone: 'Asia/Jakarta',
                hour: '2-digit',
                minute: '2-digit',
            }).format(new Date()) + ' WIB';
        } catch (e) {
            return '';
        }
    }

    function isAdminUser() {
        return !!((window.PanelUser && (window.PanelUser.root_admin === true || window.PanelUser.root_admin === 1)) || document.querySelector('a[href^="/admin"]'));
    }

    function ensureHeroAdmin() {
        var hero = document.getElementById('nz-hero');
        if (!hero) return;
        var row = hero.querySelector('.nz-hero-row');
        if (!row || row.querySelector('a[href="/admin"]')) return;
        if (!isAdminUser()) return;
        var a = document.createElement('a');
        a.className = 'nz-btn nz-btn-ghost';
        a.href = '/admin';
        a.textContent = 'Panel Admin';
        row.appendChild(a);
    }

    function injectHero() {
        if (location.pathname !== '/') return;
        var col = document.querySelector(contentCol);
        if (!col || document.getElementById('nz-hero')) return;

        var serverCount = col.querySelectorAll('a[href^="/server/"]').length;
        var hero = document.createElement('section');
        hero.className = 'nz-hero';
        hero.id = 'nz-hero';
        hero.innerHTML =
            '<p class="nz-eyebrow">Panel Nusantara · RafzHost</p>' +
            '<h2>Halo, <em class="nz-name">Sobat RafzHost</em></h2>' +
            '<p>Kelola server, pantauin resource, dan atur akun di satu panel. Tema Nusantara buat di Indonesia ' +
            'biar pengalaman panel lebih rapi, cepat, dan enak dipakai.</p>' +
            '<div class="nz-hero-row">' +
            '<a class="nz-btn nz-btn-gold" href="' + TELEGRAM + '" target="_blank" rel="noopener noreferrer">Mau bantuan? Telegram</a>' +
            '<a class="nz-btn nz-btn-ghost" href="/account">Atur akun</a>' +
            (((window.PanelUser && (window.PanelUser.root_admin === true || window.PanelUser.root_admin === 1)) || document.querySelector('a[href^="/admin"]')) ? '<a class="nz-btn nz-btn-ghost" href="/admin">Panel Admin</a>' : '') +
            '</div>' +
            '<div class="nz-chips">' +
            '<span class="nz-chip"><i></i>Status panel <b>Online</b></span>' +
            (serverCount > 0 ? '<span class="nz-chip">Server terdaftar <b class="nz-servers">' + serverCount + '</b></span>' : '') +
            '<span class="nz-chip">Waktu Indonesia Barat <b class="nz-clock">' + wibTime() + '</b></span>' +
            '<span class="nz-chip">Tema <b>Nusantara v1.0</b></span>' +
            '</div>';

        col.insertBefore(hero, col.firstElementChild);

        ensureHeroAdmin();

        currentUsername().then(function (name) {
            if (name) {
                var el = hero.querySelector('.nz-name');
                if (el) el.textContent = name;
            }
        });

        window.setInterval(function () {
            if (!document.body.contains(hero)) return;
            var clock = hero.querySelector('.nz-clock');
            if (clock) clock.textContent = wibTime();
        }, 30000);
    }

    /* ---------------- footer brand ---------------- */
    function injectFooterBrand() {
        var credit = document.querySelector('a[href="https://reviactyl.app"]');
        var host = credit ? credit.closest('div.mt-4.mb-4') : document.querySelector('footer');
        if (!host || host.querySelector('.nz-footer-brand')) return;
        if (credit && credit.parentElement) credit.parentElement.style.display = 'none';
        var strip = document.createElement('div');
        strip.className = 'nz-footer-brand';
        strip.innerHTML =
            '<span class="nz-flag" aria-hidden="true"></span>' +
            '<span>Buat di Indonesia, oleh <b>RafzHost</b></span>' +
            '<span aria-hidden="true">·</span>' +
            '<a href="' + TELEGRAM + '" target="_blank" rel="noopener noreferrer">t.me/rafzbotz</a>' +
            '<span aria-hidden="true">·</span>' +
            '<span>Tema <b>Nusantara</b></span>';
        host.appendChild(strip);
    }

    /* ---------------- page title branding ---------------- */
    function brandTitle() {
        var t = document.title;
        if (!t || /RafzHost/i.test(t)) return;
        document.title = t + ' · RafzHost';
    }

    /* ---------------- login branding ---------------- */
    function injectLoginBrand() {
        var card = document.querySelector('div[class~="max-w-112.5"]');
        if (!card) return;
        var logoRow = card.querySelector('div[class~="pb-5"]');
        if (!logoRow || logoRow.nextElementSibling && logoRow.nextElementSibling.classList.contains('nz-login-line')) return;
        if (card.querySelector('.nz-login-line')) return;
        var line = document.createElement('p');
        line.className = 'nz-login-line';
        line.textContent = 'Masuk aja, kelola server kamu — Panel Nusantara oleh RafzHost.';
        if (logoRow) logoRow.insertAdjacentElement('afterend', line);
    }

    /* ---------------- reveal on scroll ---------------- */
    function setupReveal() {
        if (REDUCED || !('IntersectionObserver' in window)) return;
        var col = document.querySelector(contentCol);
        if (!col) return;
        var targets = col.querySelectorAll('[class~="rounded-ui"][class~="border"]');
        var io = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('nz-in');
                    io.unobserve(entry.target);
                });
            },
            { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
        );
        Array.prototype.forEach.call(targets, function (el, i) {
            if (el.closest('.nz-hero') || el.classList.contains('nz-reveal')) return;
            el.classList.add('nz-reveal');
            el.style.transitionDelay = Math.min(i * 40, 240) + 'ms';
            io.observe(el);
        });
    }

    /* ---------------- scroll progress ---------------- */
    function setupProgress() {
        if (REDUCED) return;
        var bar = document.createElement('div');
        bar.className = 'nz-progress';
        document.body.appendChild(bar);
        var scheduled = false;
        function paint() {
            scheduled = false;
            var h = document.documentElement.scrollHeight - window.innerHeight;
            var p = h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0;
            bar.style.width = p + '%';
        }
        window.addEventListener('scroll', function () {
            if (scheduled) return;
            scheduled = true;
            window.requestAnimationFrame(paint);
        }, { passive: true });
        paint();
    }

    /* ---------------- remove Reviactyl traces ---------------- */
    function scrubReviactyl() {
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        var node;
        while ((node = walker.nextNode())) {
            if (node.nodeValue && /reviactyl/i.test(node.nodeValue)) {
                node.nodeValue = node.nodeValue.replace(/reviactyl(™|\s*panel)?/gi, 'Nusantara');
            }
        }
        document.querySelectorAll('a[href*="reviactyl.app"]').forEach(function (a) {
            a.textContent = 'RafzHost Nusantara';
            a.setAttribute('href', 'https://t.me/rafzbotz');
            a.setAttribute('target', '_blank');
        });
        // also clean document title
        if (/reviactyl/i.test(document.title)) document.title = document.title.replace(/reviactyl(™|\s*panel)?/gi, 'Nusantara');
    }

    /* ---------------- boot & keep in sync with the SPA ---------------- */
    function apply() {
        injectBrandNote();
        injectHero();
        ensureHeroAdmin();
        injectFooterBrand();
        injectLoginBrand();
        brandTitle();
        scrubReviactyl();
    }

    var queued = false;
    function schedule() {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(function () {
            queued = false;
            apply();
        });
    }

    function boot() {
        apply();
        setupProgress();
        setupReveal();
        setTimeout(setupReveal, 1200);

        var obs = new MutationObserver(function () {
            schedule();
        });
        obs.observe(document.body, { childList: true, subtree: true });
        window.setTimeout(schedule, 600);
        window.setTimeout(schedule, 2000);
        window.setInterval(brandTitle, 1500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
