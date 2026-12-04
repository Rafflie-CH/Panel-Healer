/* ==========================================================================
   NUSANTARA · Admin helper
   Branding strip, cross-links, and removal of third-party promo cards.
   ========================================================================== */
(function () {
    'use strict';
    if (window.__nzAdmin) return;
    window.__nzAdmin = true;

    var TG = 'https://t.me/rafzbotz';

    function sidebar() {
        return document.querySelector('.fi-sidebar');
    }

    function injectNote() {
        var nav = sidebar() && sidebar().querySelector('.fi-sidebar-nav');
        if (!nav || nav.querySelector('.nz-admin-note')) return;
        var note = document.createElement('div');
        note.className = 'nz-admin-note';
        note.innerHTML =
            'Tema <b>Nusantara</b> · dibuat di Indonesia oleh <b>RafzHost</b><br>' +
            'Butuh bantuan? <a href="' + TG + '" target="_blank" rel="noopener">t.me/rafzbotz</a>';
        nav.appendChild(note);
    }

    function injectLinks() {
        var groups = document.querySelector('.fi-sidebar-nav-groups');
        if (!groups || groups.dataset.nzLinks) return;
        groups.dataset.nzLinks = '1';
        var li = document.createElement('li');
        li.className = 'fi-sidebar-group';
        li.innerHTML =
            '<ul class="fi-sidebar-group-items">' +
            '<li class="fi-sidebar-item">' +
            '<a href="/dev-studio" class="fi-sidebar-item-btn">' +
            '<span class="fi-sidebar-item-label">Dev Studio · AI</span></a></li>' +
            '<li class="fi-sidebar-item">' +
            '<a href="/" class="fi-sidebar-item-btn">' +
            '<span class="fi-sidebar-item-label">Kembali ke Panel</span></a></li>' +
            '</ul>';
        groups.appendChild(li);
    }

    function hidePromos() {
        var needles = ['Dukung Reviactyl', 'Sponsori Proyek', 'Ada Masukan?', 'Dukung Pterodactyl', 'Sponsor'];
        document.querySelectorAll('.fi-section, .fi-sc-section, .fi-wi-widget, .fi-grid-col').forEach(function (card) {
            var text = (card.innerText || '').slice(0, 400);
            if (!text) return;
            for (var i = 0; i < needles.length; i++) {
                if (text.indexOf(needles[i]) !== -1 && text.length < 260) {
                    card.style.display = 'none';
                    return;
                }
            }
        });
    }

    function rebrand() {
        document.querySelectorAll('.fi-wi-stats-overview-stat, .fi-section').forEach(function (el) {
            var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            var node;
            while ((node = walker.nextNode())) {
                if (node.nodeValue && node.nodeValue.indexOf('Reviactyl Panel') !== -1) {
                    node.nodeValue = node.nodeValue.replace('Reviactyl Panel', 'Panel Nusantara');
                }
            }
        });
        document.querySelectorAll('a[href*="reviactyl.app"]').forEach(function (a) {
            a.textContent = 'RafzHost Nusantara';
            a.setAttribute('href', 'https://t.me/rafzbotz');
            a.setAttribute('target', '_blank');
        });
    }

    function fixLogo() {
        var logo = document.querySelector('.fi-logo');
        if (logo && logo.getAttribute('src') !== '/themes/nusantara/logo.svg') {
            logo.setAttribute('src', '/themes/nusantara/logo.svg');
        }
    }

    function setIcon() {
        var link = document.querySelector('link[rel="icon"]');
        if (link && !link.href.includes('nusantara')) link.href = '/themes/nusantara/icon.svg?v=1';
    }

    function apply() {
        injectNote();
        injectLinks();
        hidePromos();
        rebrand();
        fixLogo();
        setIcon();
    }

    var queued = false;
    function schedule() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; apply(); });
    }

    function boot() {
        apply();
        new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
        setTimeout(schedule, 900);
        setTimeout(schedule, 2600);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
