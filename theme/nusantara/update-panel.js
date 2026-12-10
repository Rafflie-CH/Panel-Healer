/* ==========================================================================
   NUSANTARA · Software Update
   Nambahin dua kartu di halaman Software Update:
   1. Tema Nusantara — cek versi, tombol update, saklar auto update tema.
   2. Panel & Node  — auto update panel Reviactyl (semua software) dan
                      auto update semua node/agent, plus tombol update semua.
   ========================================================================== */
(function () {
    'use strict';
    if (window.__nzUpdatePanel) return;
    window.__nzUpdatePanel = true;

    // panel admin itu SPA (Livewire): rute bisa berubah tanpa reload,
    // jadi jangan return permanen di awal — cek rute tiap kali mount.
    function isPage() {
        var p = location.pathname;
        return /software[-_]?updates?/i.test(p) || /\/admin\/.*update/i.test(p);
    }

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

    function post(url, body) {
        return request(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body || {})
        });
    }

    function setText(box, role, text) {
        var n = box.querySelector('[data-role="' + role + '"]');
        if (n) n.textContent = text;
    }

    function setBadge(box, text, state) {
        var badge = box.querySelector('[data-role="badge"]');
        if (!badge) return;
        badge.textContent = text;
        badge.dataset.state = state;
    }

    /* ---------------------------------------------------------------- tema -- */
    function themeCard() {
        var box = el('section', 'fi-section nz-update-card');
        box.innerHTML =
            '<div class="nz-update-head">' +
            '  <div>' +
            '    <h3>Tema Nusantara <span class="nz-new-chip">fitur baru</span></h3>' +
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
            '  <label class="nz-up-auto nz-switch"><input type="checkbox" data-role="auto"><span class="nz-switch-track" aria-hidden="true"></span><span class="nz-switch-label">Auto update tema<em>dicek tiap 30 menit lewat cron</em></span></label>' +
            '</div>' +
            '<p class="nz-update-msg" data-role="msg"></p>';
        return box;
    }

    function renderTheme(box, data) {
        setText(box, 'current', data.current ? 'v' + data.current : '—');
        setText(box, 'latest', data.latest ? 'v' + data.latest : 'ga kebaca');
        setText(box, 'checked', data.checked_human || '—');
        setText(box, 'updated', data.updated_human || 'belum pernah');
        setBadge(box, data.outdated ? 'ada update' : (data.latest ? 'udh paling baru' : 'gagal ngecek'),
            data.outdated ? 'warn' : (data.latest ? 'ok' : 'err'));
        var auto = box.querySelector('[data-role="auto"]');
        if (auto) auto.checked = !!data.auto;
        var run = box.querySelector('[data-role="run"]');
        if (run) {
            run.disabled = !data.outdated || !!data.busy;
            run.textContent = data.busy ? 'lagi update...' : 'Update tema';
        }
        if (data.message) setText(box, 'msg', data.message);
    }

    function loadTheme(box) {
        request('/nusantara/theme/status').then(function (j) { renderTheme(box, j); })
            .catch(function (e) { setText(box, 'msg', 'Gagal ngecek update: ' + e.message); });
    }

    function wireTheme(box) {
        box.querySelector('[data-role="check"]').addEventListener('click', function () {
            setText(box, 'msg', 'Lagi ngecek...');
            request('/nusantara/theme/status?fresh=1').then(function (j) {
                renderTheme(box, j);
                setText(box, 'msg', 'Selesai dicek.');
            }).catch(function (e) { setText(box, 'msg', 'Gagal: ' + e.message); });
        });

        box.querySelector('[data-role="run"]').addEventListener('click', function () {
            var btn = box.querySelector('[data-role="run"]');
            btn.disabled = true;
            btn.textContent = 'lagi update...';
            setText(box, 'msg', 'Ngambil paket terbaru dari GitHub...');
            post('/nusantara/theme/update').then(function (j) {
                setText(box, 'msg', j.message || 'Tema udh diupdate. Muat ulang halaman buat liat hasilnya.');
                loadTheme(box);
                if (window.NZ && NZ.toast) NZ.toast('Tema Nusantara v' + (j.version || '') + ' kepasang', 2600);
            }).catch(function (e) {
                setText(box, 'msg', 'Gagal update: ' + e.message);
                btn.disabled = false;
                btn.textContent = 'Update tema';
            });
        });

        box.querySelector('[data-role="auto"]').addEventListener('change', function (e) {
            var on = e.target.checked;
            post('/nusantara/theme/auto', { enabled: on }).then(function () {
                setText(box, 'msg', on ? 'Auto update tema aktif. Dicek tiap 30 menit.' : 'Auto update tema dimatiin.');
            }).catch(function (err) {
                e.target.checked = !on;
                setText(box, 'msg', 'Gagal nyimpen setelan: ' + err.message);
            });
        });
    }

    /* -------------------------------------------------------- panel + node -- */
    function systemCard() {
        var box = el('section', 'fi-section nz-update-card');
        box.innerHTML =
            '<div class="nz-update-head">' +
            '  <div>' +
            '    <h3>Panel &amp; Node <span class="nz-new-chip">fitur baru</span></h3>' +
            '    <p class="nz-update-sub">Update panel Reviactyl (semua software) dan semua node/agent, manual atau otomatis.</p>' +
            '  </div>' +
            '  <span class="nz-update-badge" data-role="badge">ngecek...</span>' +
            '</div>' +
            '<div class="nz-update-grid">' +
            '  <div><small>Panel kepasang</small><b data-role="pcur">—</b></div>' +
            '  <div><small>Panel terbaru</small><b data-role="plate">—</b></div>' +
            '  <div><small>Status panel</small><b data-role="pstate">—</b></div>' +
            '  <div><small>Node kedaftar</small><b data-role="ntotal">—</b></div>' +
            '  <div><small>Node ketinggalan</small><b data-role="nout">—</b></div>' +
            '  <div><small>Node offline</small><b data-role="noff">—</b></div>' +
            '</div>' +
            '<div class="nz-update-actions">' +
            '  <button type="button" class="nz-up-btn ghost" data-role="pupdate">Update panel</button>' +
            '  <button type="button" class="nz-up-btn ghost" data-role="nupdate">Update semua node</button>' +
            '  <button type="button" class="nz-up-btn gold" data-role="allupdate">Update semua</button>' +
            '  <label class="nz-up-auto nz-switch"><input type="checkbox" data-role="pauto"><span class="nz-switch-track" aria-hidden="true"></span><span class="nz-switch-label">Auto update panel<em>semua software, tiap 30 menit</em></span></label>' +
            '  <label class="nz-up-auto nz-switch"><input type="checkbox" data-role="nauto"><span class="nz-switch-track" aria-hidden="true"></span><span class="nz-switch-label">Auto update node<em>semua agent, tiap 30 menit</em></span></label>' +
            '</div>' +
            '<p class="nz-update-msg" data-role="msg"></p>';
        return box;
    }

    function humanState(state) {
        var map = {
            queued: 'diantrikan',
            downloading: 'ngunduh',
            validating: 'validasi',
            backing_up: 'backup',
            installing: 'masang',
            migrating: 'migrasi',
            restarting: 'restart',
            complete: 'selesai',
            failed: 'gagal'
        };
        return state ? (map[state] || state) : 'normal';
    }

    function renderSystem(box, data) {
        var p = data.panel || {};
        var a = data.agents || {};

        setText(box, 'pcur', p.current ? 'v' + p.current : '—');
        setText(box, 'plate', p.latest ? 'v' + p.latest : 'ga kebaca');
        setText(box, 'pstate', humanState(p.state));
        setText(box, 'ntotal', (a.total || 0) + ' node');
        setText(box, 'nout', (a.outdated || 0) + ' node');
        setText(box, 'noff', (a.unreachable || 0) + ' node');

        var adaUpdate = !!p.outdated || (a.outdated || 0) > 0;
        setBadge(box, adaUpdate ? 'ada yang ketinggalan' : 'semua paling baru', adaUpdate ? 'warn' : 'ok');

        var pauto = box.querySelector('[data-role="pauto"]');
        if (pauto) pauto.checked = !!p.auto;
        var nauto = box.querySelector('[data-role="nauto"]');
        if (nauto) nauto.checked = !!a.auto;

        var pu = box.querySelector('[data-role="pupdate"]');
        if (pu) {
            pu.disabled = !p.outdated || !!p.busy || p.supported === false;
            pu.textContent = p.busy ? 'panel lagi update...' : 'Update panel';
            pu.title = p.supported === false ? 'Panel ini ga support update otomatis' : '';
        }
        var nu = box.querySelector('[data-role="nupdate"]');
        if (nu) {
            nu.disabled = !(a.outdated > 0);
            nu.textContent = 'Update semua node' + (a.outdated ? ' (' + a.outdated + ')' : '');
        }

        if (a.message) setText(box, 'msg', a.message);
    }

    function loadSystem(box) {
        request('/nusantara/system/status').then(function (j) { renderSystem(box, j); })
            .catch(function (e) { setText(box, 'msg', 'Gagal ngecek panel/node: ' + e.message); });
    }

    function wireSystem(box, reloadTheme) {
        function run(target) {
            var msg = box.querySelector('[data-role="msg"]');
            if (msg) msg.textContent = 'Lagi jalanin update...';
            post('/nusantara/system/update', { target: target }).then(function (j) {
                if (msg) msg.textContent = j.message || 'Update udh dijalanin.';
                loadSystem(box);
                if (reloadTheme) reloadTheme();
                if (window.NZ && NZ.toast) NZ.toast('Update ' + target + ' jalan', 2600);
            }).catch(function (e) {
                if (msg) msg.textContent = 'Gagal: ' + e.message;
            });
        }

        box.querySelector('[data-role="pupdate"]').addEventListener('click', function () { run('panel'); });
        box.querySelector('[data-role="nupdate"]').addEventListener('click', function () { run('agents'); });
        box.querySelector('[data-role="allupdate"]').addEventListener('click', function () { run('all'); });

        box.querySelector('[data-role="pauto"]').addEventListener('change', function (e) {
            var on = e.target.checked;
            post('/nusantara/system/auto', { target: 'panel', enabled: on }).then(function () {
                setText(box, 'msg', on ? 'Auto update panel aktif. Tiap 30 menit dicek.' : 'Auto update panel dimatiin.');
            }).catch(function (err) {
                e.target.checked = !on;
                setText(box, 'msg', 'Gagal nyimpen setelan: ' + err.message);
            });
        });

        box.querySelector('[data-role="nauto"]').addEventListener('change', function (e) {
            var on = e.target.checked;
            post('/nusantara/system/auto', { target: 'agents', enabled: on }).then(function () {
                setText(box, 'msg', on ? 'Auto update node aktif. Tiap 30 menit dicek.' : 'Auto update node dimatiin.');
            }).catch(function (err) {
                e.target.checked = !on;
                setText(box, 'msg', 'Gagal nyimpen setelan: ' + err.message);
            });
        });
    }

    /* -------------------------------------------------------------- mount -- */
    function mount() {
        if (mounted && document.querySelector('.nz-update-card')) return;
        document.querySelectorAll('.nz-update-card').forEach(function (n) { n.remove(); });
        mounted = false;

        var page = document.querySelector('.fi-page-content') || document.querySelector('main');
        var sections = Array.prototype.filter.call(
            (page || document).querySelectorAll('.fi-section, .fi-sc-section'),
            function (n) { return !n.classList.contains('nz-update-card'); }
        );

        var theme = themeCard();
        var system = systemCard();

        if (sections.length) {
            var first = sections[0];
            first.parentNode.insertBefore(theme, first);
            first.parentNode.insertBefore(system, first);
        } else {
            var host = page || document.body;
            host.insertBefore(system, host.firstChild);
            host.insertBefore(theme, system);
        }

        mounted = true;
        loadTheme(theme);
        loadSystem(system);
        setTimeout(function () {
            if (theme.querySelector('[data-role="current"]').textContent === '—') loadTheme(theme);
        }, 4000);

        wireTheme(theme);
        wireSystem(system, function () { loadTheme(theme); });
    }

    function tick() {
        if (!isPage()) {
            if (document.querySelector('.nz-update-card')) {
                document.querySelectorAll('.nz-update-card').forEach(function (n) { n.remove(); });
                mounted = false;
            }
            return;
        }
        if (mounted && document.querySelector('.nz-update-card')) return;
        mounted = false;
        mount();
    }

    function boot() {
        tick();
        try {
            var _ps = history.pushState;
            history.pushState = function () { var r = _ps.apply(this, arguments); setTimeout(tick, 60); return r; };
        } catch (e) {}
        window.addEventListener('popstate', function () { setTimeout(tick, 60); });
        // Hanya cek rute. Observer body + interval 1.5s bikin halaman admin
        // terus dipindai padahal kartu cuma perlu dipasang sekali.
        var lastPath = location.pathname;
        window.setInterval(function () {
            if (location.pathname === lastPath) return;
            lastPath = location.pathname;
            tick();
            window.setTimeout(tick, 700);
        }, 700);
        setTimeout(tick, 1200);
        setTimeout(tick, 3000);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
