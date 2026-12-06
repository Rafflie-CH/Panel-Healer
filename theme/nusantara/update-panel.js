/* ==========================================================================
   NUSANTARA · Software Update
   Nambahin kartu "Tema Nusantara" di halaman Software Update:
   cek versi, tombol update tema, dan saklar auto update buat admin.
   ========================================================================== */
(function () {
    'use strict';
    if (window.__nzUpdatePanel) return;
    window.__nzUpdatePanel = true;
    if (location.pathname !== '/admin/software-updates') return;

    var csrf = (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
    var mounted = false;

    function el(tag, cls, html) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (html != null) n.innerHTML = html;
        return n;
    }

    function request(url, opts) {
        opts = opts || {};
        opts.credentials = 'same-origin';
        opts.headers = Object.assign({ Accept: 'application/json', 'X-CSRF-TOKEN': csrf }, opts.headers || {});
        return fetch(url, opts).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) {
                if (!r.ok) throw new Error(j.message || ('HTTP ' + r.status));
                return j;
            });
        });
    }

    function card() {
        var box = el('section', 'fi-section nz-update-card');
        box.innerHTML =
            '<div class="nz-update-head">' +
            '  <div>' +
            '    <h3>Tema Nusantara</h3>' +
            '    <p class="nz-update-sub">Tema ini nempel sebagai addon, jadi update panel ga bakal nimpa tampilan.</p>' +
            '  </div>' +
            '  <span class="nz-update-badge" data-role="badge">ngecek...</span>' +
            '</div>' +
            '<div class="nz-update-grid">' +
            '  <div><small>Versi kepasang</small><b data-role="current">—</b></div>' +
            '  <div><small>Versi terbaru</small><b data-role="latest">—</b></div>' +
            '  <div><small>Terakhir dicek</small><b data-role="checked">—</b></div>' +
            '  <div><small>Terakhir update</small><b data-role="updated">—</b></div>' +
            '</div>' +
            '<div class="nz-update-actions">' +
            '  <button type="button" class="nz-up-btn ghost" data-role="check">Cek update</button>' +
            '  <button type="button" class="nz-up-btn gold" data-role="run">Update tema</button>' +
            '  <label class="nz-up-auto"><input type="checkbox" data-role="auto"> <span>Auto update</span><em>dicek tiap 30 menit lewat cron</em></label>' +
            '</div>' +
            '<p class="nz-update-msg" data-role="msg"></p>';
        return box;
    }

    function setText(box, role, text) {
        var n = box.querySelector('[data-role="' + role + '"]');
        if (n) n.textContent = text;
    }

    function render(box, data) {
        setText(box, 'current', data.current ? 'v' + data.current : '—');
        setText(box, 'latest', data.latest ? 'v' + data.latest : 'ga kebaca');
        setText(box, 'checked', data.checked_human || '—');
        setText(box, 'updated', data.updated_human || 'belum pernah');
        var badge = box.querySelector('[data-role="badge"]');
        if (badge) {
            badge.textContent = data.outdated ? 'ada update' : (data.latest ? 'udh paling baru' : 'gagal ngecek');
            badge.dataset.state = data.outdated ? 'warn' : (data.latest ? 'ok' : 'err');
        }
        var auto = box.querySelector('[data-role="auto"]');
        if (auto) auto.checked = !!data.auto;
        var run = box.querySelector('[data-role="run"]');
        if (run) {
            run.disabled = !data.outdated || !!data.busy;
            run.textContent = data.busy ? 'lagi update...' : 'Update tema';
        }
        if (data.message) setText(box, 'msg', data.message);
    }

    function load(box) {
        request('/nusantara/theme/status').then(function (j) { render(box, j); })
            .catch(function (e) { setText(box, 'msg', 'Gagal ngecek update: ' + e.message); });
    }

    function mount() {
        if (mounted && document.querySelector('.nz-update-card')) return;
        var stale = document.querySelector('.nz-update-card');
        if (stale) stale.remove();
        mounted = false;
        var sections = document.querySelectorAll('.fi-section, .fi-sc-section');
        if (!sections.length) return;
        var box = card();
        sections[sections.length - 1].insertAdjacentElement('afterend', box);
        mounted = true;
        load(box);
        setTimeout(function () {
            if (box.querySelector('[data-role="current"]').textContent === '—') load(box);
        }, 4000);

        box.querySelector('[data-role="check"]').addEventListener('click', function () {
            setText(box, 'msg', 'Lagi ngecek...');
            request('/nusantara/theme/status?fresh=1').then(function (j) {
                render(box, j);
                setText(box, 'msg', 'Selesai dicek.');
            }).catch(function (e) { setText(box, 'msg', 'Gagal: ' + e.message); });
        });

        box.querySelector('[data-role="run"]').addEventListener('click', function () {
            var btn = box.querySelector('[data-role="run"]');
            btn.disabled = true;
            btn.textContent = 'lagi update...';
            setText(box, 'msg', 'Ngambil paket terbaru dari GitHub...');
            request('/nusantara/theme/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
                .then(function (j) {
                    setText(box, 'msg', j.message || 'Tema udh diupdate. Muat ulang halaman buat liat hasilnya.');
                    load(box);
                    if (window.NZ && NZ.toast) NZ.toast('Tema Nusantara v' + (j.version || '') + ' kepasang', 2600);
                })
                .catch(function (e) {
                    setText(box, 'msg', 'Gagal update: ' + e.message);
                    btn.disabled = false;
                    btn.textContent = 'Update tema';
                });
        });

        box.querySelector('[data-role="auto"]').addEventListener('change', function (e) {
            var on = e.target.checked;
            request('/nusantara/theme/auto', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enabled: on })
            }).then(function () {
                setText(box, 'msg', on ? 'Auto update aktif. Dicek tiap 30 menit.' : 'Auto update dimatiin.');
            }).catch(function (err) {
                e.target.checked = !on;
                setText(box, 'msg', 'Gagal nyimpen setelan: ' + err.message);
            });
        });
    }

    function boot() {
        mount();
        new MutationObserver(function () {
            if (mounted && !document.querySelector('.nz-update-card')) mounted = false;
            if (!mounted) mount();
        }).observe(document.body, { childList: true, subtree: true });
        setTimeout(mount, 1200);
        setTimeout(mount, 3000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
