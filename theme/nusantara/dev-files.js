/* ==========================================================================
   NUSANTARA · Dev Studio — Manajer Berkas
   Multi-pilih, salin/pindah, arsip zip/tar.gz, unggah, pratinjau, properti.
   ========================================================================== */
(function () {
    'use strict';

    if (!window.NZUI) return;
    var UI = window.NZUI;
    var esc = UI.esc, bytes = UI.bytes, when = UI.when;
    var S = null;

    var st = {
        dir: '/',
        items: [],
        sel: {},
        anchor: -1,
        clip: null,
        sort: 'name',
        ascending: true,
        filter: '',
        hidden: false,
        loading: false,
        favs: loadLS('nz:ds:fav', []),
        lastDir: loadLS('nz:ds:lastdir', '/')
    };

    function loadLS(k, d) {
        try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; }
    }
    function saveLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

    function $(id) { return document.getElementById(id); }
    function pathOf(dir, name) { return (dir === '/' ? '' : dir) + '/' + name; }
    function parentOf(p) { var a = p.split('/').filter(Boolean); a.pop(); return '/' + a.join('/'); }
    function join(dir, name) { return pathOf(dir, name).replace(/\/+/g, '/'); }

    function api(path, opts) {
        opts = opts || {};
        opts.headers = Object.assign({ Authorization: 'Bearer ' + S.CFG.token, Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }, opts.headers || {});
        return fetch(path, opts).then(function (res) {
            if (!res.ok) {
                return res.text().then(function (t) {
                    var msg = 'HTTP ' + res.status;
                    try { var j = JSON.parse(t); msg = (j.errors && j.errors[0] && j.errors[0].detail) || j.message || msg; } catch (e) {}
                    throw new Error(msg);
                });
            }
            return res;
        });
    }
    function filesBase() { return '/api/client/servers/' + S.state.server + '/files'; }

    /* ---------------- listing ---------------- */
    function load(dir) {
        if (!S.state.server) { UI.toast('Pilih server dulu', true); return; }
        st.dir = dir || '/';
        st.sel = {};
        st.anchor = -1;
        st.loading = true;
        render();
        delete S.state.cache[st.dir];
        return S.listDir(st.dir).then(function (items) {
            st.items = items;
            st.loading = false;
            saveLS('nz:ds:lastdir', st.dir);
            render();
            return items;
        }).catch(function (e) {
            st.loading = false;
            st.items = [];
            render();
            UI.toast('Gagal memuat folder: ' + e.message, true);
            return [];
        });
    }

    function openAt(dir, name, x, y) {
        function show() {
            var it = st.items.filter(function (f) { return f.name === name; })[0];
            if (it) menu(x, y, it);
        }
        if (dir === st.dir) { show(); return; }
        load(dir).then(show);
    }

    function reload() { load(st.dir); }

    function visible() {
        var q = st.filter.trim().toLowerCase();
        var list = st.items.filter(function (f) {
            if (!st.hidden && f.name.charAt(0) === '.') return false;
            if (q && f.name.toLowerCase().indexOf(q) < 0) return false;
            return true;
        });
        var dir = st.ascending ? 1 : -1;
        list.sort(function (a, b) {
            if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
            var r = 0;
            if (st.sort === 'size') r = (Number(a.size) || 0) - (Number(b.size) || 0);
            else if (st.sort === 'modified') r = new Date(a.modified_at || 0) - new Date(b.modified_at || 0);
            else if (st.sort === 'type') r = String(a.name.split('.').pop() || '').localeCompare(String(b.name.split('.').pop() || ''));
            if (!r) r = a.name.localeCompare(b.name, 'id', { numeric: true });
            return r * dir;
        });
        return list;
    }

    function selNames() {
        return Object.keys(st.sel).filter(function (k) { return st.sel[k]; });
    }
    function selItems() {
        var map = {};
        st.items.forEach(function (f) { map[f.name] = f; });
        return selNames().map(function (n) { return map[n]; }).filter(Boolean);
    }

    /* ---------------- render ---------------- */
    function render() {
        paintPath();
        var host = $('dsm-list');
        if (!host) return;
        var list = visible();
        var count = selNames().length;

        if (st.loading) {
            host.innerHTML = '<div class="dsm-hint">Memuat…</div>';
            return;
        }
        if (!list.length) {
            host.innerHTML = '<div class="dsm-hint">' + (st.items.length ? 'Tidak ada berkas yang cocok dengan saringan.' : 'Folder kosong.') +
                '<small>Seret berkas ke sini untuk mengunggah, atau tekan “+ Berkas”.</small></div>';
            updateBulk();
            return;
        }

        host.innerHTML = list.map(function (f) {
            var name = f.name;
            var selected = !!st.sel[name];
            var icon = f.type === 'directory' ? '▸' : iconFor(name);
            return '<div class="dsm-row' + (selected ? ' sel' : '') + (f.type === 'directory' ? ' dir' : '') + '" data-name="' + esc(name) + '" tabindex="0">' +
                '<span class="dsm-check"><input type="checkbox" tabindex="-1"' + (selected ? ' checked' : '') + ' aria-label="Pilih ' + esc(name) + '"></span>' +
                '<span class="dsm-ico">' + icon + '</span>' +
                '<span class="dsm-nm" title="' + esc(name) + '">' + esc(name) +
                (f.is_symlink ? '<em class="dsm-tag">tautan</em>' : '') + '</span>' +
                '<span class="dsm-size">' + (f.type === 'directory' ? '—' : bytes(f.size)) + '</span>' +
                '<span class="dsm-time">' + (f.modified_at ? when(f.modified_at) : '—') + '</span>' +
                '<span class="dsm-mode">' + esc(f.mode || '—') + '</span>' +
                '</div>';
        }).join('');

        Array.prototype.forEach.call(host.querySelectorAll('.dsm-row'), function (row) {
            var name = row.getAttribute('data-name');
            var item = st.items.filter(function (f) { return f.name === name; })[0];
            row.addEventListener('click', function (e) {
                if (e.target.tagName === 'INPUT') { toggleSel(name, e.shiftKey); return; }
                if (e.ctrlKey || e.metaKey) { toggleSel(name); return; }
                if (e.shiftKey) { toggleSel(name, true); return; }
                selectOnly(name);
            });
            row.addEventListener('dblclick', function () { openName(name, item); });
            row.addEventListener('contextmenu', function (e) { e.preventDefault(); menu(e.clientX, e.clientY, item); });
            var timer = null;
            row.addEventListener('touchstart', function (e) {
                var t = e.touches[0];
                timer = setTimeout(function () { menu(t.clientX, t.clientY, item); }, 520);
            }, { passive: true });
            ['touchend', 'touchmove', 'touchcancel'].forEach(function (ev) {
                row.addEventListener(ev, function () { clearTimeout(timer); }, { passive: true });
            });
            row.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') { openName(name, item); }
                if (e.key === ' ') { e.preventDefault(); toggleSel(name); }
            });
        });
        updateBulk();
        $('dsm-count').textContent = list.length + ' item' + (count ? ' · ' + count + ' dipilih' : '');
    }

    function iconFor(name) {
        var ext = (name.split('.').pop() || '').toLowerCase();
        if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'].indexOf(ext) >= 0) return '▣';
        if (['zip', 'tar', 'gz', 'tgz', 'bz2', 'xz', '7z', 'rar', 'jar', 'apk'].indexOf(ext) >= 0) return '▤';
        if (['mp3', 'wav', 'ogg', 'flac', 'm4a'].indexOf(ext) >= 0) return '♪';
        if (['mp4', 'mkv', 'webm', 'mov', 'avi'].indexOf(ext) >= 0) return '▶';
        if (['js', 'ts', 'jsx', 'tsx', 'php', 'py', 'css', 'html', 'json', 'yml', 'yaml', 'sh', 'java', 'go', 'rs', 'c', 'cpp', 'sql', 'md'].indexOf(ext) >= 0) return '⌨';
        if (['env', 'conf', 'ini', 'toml', 'properties', 'lock'].indexOf(ext) >= 0) return '⚙';
        return '·';
    }

    function paintPath() {
        var host = $('dsm-path');
        if (!host) return;
        var parts = st.dir.split('/').filter(Boolean);
        var html = '<button type="button" class="dsm-crumb' + (parts.length ? '' : ' active') + '" data-dir="/">root</button>';
        var acc = '';
        parts.forEach(function (p) {
            acc += '/' + p;
            html += '<span class="dsm-sep">/</span><button type="button" class="dsm-crumb" data-dir="' + esc(acc) + '">' + esc(p) + '</button>';
        });
        html += '<button type="button" class="dsm-crumb-star" title="Simpan ke favorit" aria-label="Simpan folder ke favorit">' +
            (isFav(st.dir) ? '★' : '☆') + '</button>';
        host.innerHTML = html;
        Array.prototype.forEach.call(host.querySelectorAll('[data-dir]'), function (b) {
            b.addEventListener('click', function () { load(b.getAttribute('data-dir')); });
            b.addEventListener('contextmenu', function (e) {
                e.preventDefault();
                UI.menu(e.clientX, e.clientY, [
                    { label: 'Buka di tab baru', onClick: function () { window.open(location.pathname + '#' + b.getAttribute('data-dir'), '_blank'); } },
                    { label: 'Salin path', onClick: function () { UI.copy(b.getAttribute('data-dir')); } },
                    { label: 'Hapus dari favorit', onClick: function () { toggleFav(b.getAttribute('data-dir')); } }
                ]);
            });
        });
        var star = host.querySelector('.dsm-crumb-star');
        if (star) star.addEventListener('click', function () { toggleFav(st.dir); });
    }

    function isFav(dir) { return st.favs.indexOf(dir) >= 0; }
    function toggleFav(dir) {
        var i = st.favs.indexOf(dir);
        if (i >= 0) st.favs.splice(i, 1); else st.favs.unshift(dir);
        st.favs = st.favs.slice(0, 20);
        saveLS('nz:ds:fav', st.favs);
        paintPath();
        UI.toast(i >= 0 ? 'Favorit dihapus' : 'Favorit disimpan');
    }

    /* ---------------- selection ---------------- */
    function selectOnly(name) {
        st.sel = {};
        st.sel[name] = true;
        st.anchor = visible().findIndex(function (f) { return f.name === name; });
        render();
    }
    function toggleSel(name, range) {
        var list = visible();
        var idx = list.findIndex(function (f) { return f.name === name; });
        if (range && st.anchor >= 0 && idx >= 0) {
            var a = Math.min(st.anchor, idx), b = Math.max(st.anchor, idx);
            for (var i = a; i <= b; i++) st.sel[list[i].name] = true;
        } else {
            if (st.sel[name]) delete st.sel[name]; else st.sel[name] = true;
            st.anchor = idx;
        }
        render();
    }
    function selectAll() {
        visible().forEach(function (f) { st.sel[f.name] = true; });
        render();
    }
    function clearSel() { st.sel = {}; render(); }

    function updateBulk() {
        var bar = $('dsm-bulk');
        if (!bar) return;
        var n = selNames().length;
        bar.setAttribute('data-empty', n ? 'false' : 'true');
        Array.prototype.forEach.call(bar.querySelectorAll('button[data-act]'), function (b) {
            var act = b.getAttribute('data-act');
            if (act === 'paste') { b.disabled = !st.clip; return; }
            if (act === 'extract') {
                var it = selItems();
                b.disabled = !(it.length === 1 && isArchive(it[0].name));
                return;
            }
            b.disabled = n === 0;
        });
        var label = $('dsm-selinfo');
        if (label) label.textContent = n ? n + ' dipilih' : 'Belum ada yang dipilih';
    }

    function isArchive(name) {
        return /\.(zip|tar|tar\.gz|tgz|tar\.bz2|tbz2|tar\.xz|txz|7z|rar|jar|apk)$/i.test(name);
    }

    /* ---------------- operations ---------------- */
    function openName(name, item) {
        if (!item) item = st.items.filter(function (f) { return f.name === name; })[0];
        if (!item) return;
        var p = pathOf(st.dir, name);
        if (item.type === 'directory') { load(p); return; }
        S.openFile(p);
        S.setView && S.setView('edit');
        remember(p);
    }

    function remember(p) {
        try {
            var r = JSON.parse(localStorage.getItem('nz:ds:recent') || '[]');
            r = [p].concat(r.filter(function (x) { return x !== p; })).slice(0, 40);
            localStorage.setItem('nz:ds:recent', JSON.stringify(r));
        } catch (e) {}
    }

    function delSel() {
        var it = selItems();
        if (!it.length) return;
        UI.confirm('Hapus ' + it.length + ' item?', 'Berkas berikut akan dihapus permanen dari server: ' +
            it.map(function (f) { return f.name; }).join(', ').slice(0, 300),
            function () {
                S.api(filesBase() + '/delete', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ root: st.dir, files: it.map(function (f) { return f.name; }) })
                }).then(function () {
                    it.forEach(function (f) { if (f.type === 'file') S.closeTab(pathOf(st.dir, f.name)); });
                    after('Terhapus: ' + it.length + ' item');
                }).catch(function (e) { UI.toast('Gagal menghapus: ' + e.message, true); });
            }, { danger: true, okText: 'Hapus' });
    }

    function after(msg) {
        S.refreshDir(st.dir);
        reload();
        if (msg) UI.toast(msg);
    }

    function renameSel() {
        var it = selItems();
        if (it.length !== 1) { UI.toast('Pilih satu item dulu', true); return; }
        var f = it[0];
        UI.prompt('Ubah nama', [{ key: 'name', label: 'Nama baru', value: f.name }], function (v) {
            var to = (v.name || '').trim();
            if (!to || to === f.name) return false;
            S.api(filesBase() + '/rename', {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ root: st.dir, files: [{ from: f.name, to: to }] })
            }).then(function () {
                if (f.type === 'file') S.closeTab(pathOf(st.dir, f.name));
                after('Nama diubah jadi ' + to);
            }).catch(function (e) { UI.toast('Gagal mengubah nama: ' + e.message, true); });
        });
    }

    function batchRename() {
        var it = selItems();
        if (!it.length) return;
        var body = '<p class="ds-sheet-text">Cari dan ganti bagian nama. Gunakan <code>{n}</code> untuk nomor urut.</p>' +
            '<div class="ds-prev" id="dsm-prev"></div>';
        var h = UI.sheet('Ubah nama massal (' + it.length + ')', body, {
            onMount: function (hd) {
                hd.foot.innerHTML = '<button type="button" class="ds-btn ghost" data-cancel>Batal</button>' +
                    '<button type="button" class="ds-btn gold" data-ok>Ubah semua</button>';
                var wrap = document.createElement('div');
                wrap.innerHTML = '<label class="ds-field"><span>Cari</span><input id="dsm-br-find" type="text" placeholder="teks lama"></label>' +
                    '<label class="ds-field"><span>Ganti jadi</span><input id="dsm-br-repl" type="text" placeholder="teks baru / {n}"></label>';
                hd.body.insertBefore(wrap, hd.body.firstChild);
                var find = hd.body.querySelector('#dsm-br-find');
                var repl = hd.body.querySelector('#dsm-br-repl');
                function plan() {
                    var f = find.value, r = repl.value;
                    return it.map(function (item, i) {
                        var name = !f ? item.name : item.name.split(f).join(r.replace(/\{n\}/g, String(i + 1).padStart(2, '0')));
                        return { from: item.name, to: name };
                    });
                }
                function paintPrev() {
                    var p = plan().slice(0, 8);
                    hd.body.querySelector('#dsm-prev').innerHTML = p.map(function (x) {
                        return '<div class="ds-prev-row"><span>' + esc(x.from) + '</span><em>→</em><b>' + esc(x.to) + '</b></div>';
                    }).join('');
                }
                find.addEventListener('input', paintPrev);
                repl.addEventListener('input', paintPrev);
                paintPrev();
                hd.foot.querySelector('[data-cancel]').addEventListener('click', hd.close);
                hd.foot.querySelector('[data-ok]').addEventListener('click', function () {
                    var changes = plan().filter(function (x) { return x.to && x.from !== x.to; });
                    if (!changes.length) { UI.toast('Tidak ada nama yang berubah', true); return; }
                    hd.close();
                    S.api(filesBase() + '/rename', {
                        method: 'PUT', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ root: st.dir, files: changes })
                    }).then(function () { after(changes.length + ' nama diubah'); })
                        .catch(function (e) { UI.toast('Gagal: ' + e.message, true); });
                });
            }
        });
        return h;
    }

    /* Wings/Agent menyalin di tempat: kirim path sumber, hasilnya "<nama> copy.ext".
       Pindah ke folder lain dilakukan lewat rename supaya tetap satu operasi atomik. */
    function listFresh(dir) {
        return api(filesBase() + '/list?directory=' + encodeURIComponent(dir))
            .then(function (r) { return r.json(); })
            .then(function (j) { return (j.data || []).map(function (e) { return e.attributes || e; }); });
    }

    function waitFor(fn, tries) {
        tries = tries == null ? 10 : tries;
        return fn().then(function (v) {
            if (v || tries <= 1) return v;
            return new Promise(function (res) { setTimeout(res, 160); }).then(function () { return waitFor(fn, tries - 1); });
        });
    }

    function copyInPlace(path) {
        var dir = parentOf(path);
        return listFresh(dir).then(function (before) {
            var beforeNames = before.map(function (b) { return b.name; });
            return api(filesBase() + '/copy', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ location: path })
            }).then(function () {
                return waitFor(function () {
                    return listFresh(dir).then(function (after) {
                        var fresh = after.filter(function (a) {
                            return beforeNames.indexOf(a.name) < 0 && a.is_file !== false && a.type !== 'directory';
                        });
                        return fresh.length ? fresh[0].name : null;
                    });
                });
            });
        }).then(function (name) { return name ? pathOf(dir, name) : null; });
    }

    function movePath(from, to) {
        return S.api(filesBase() + '/rename', {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ root: '/', files: [{ from: from, to: to }] })
        });
    }

    function deletePath(path) {
        return S.api(filesBase() + '/delete', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ root: '/', files: [path] })
        });
    }

    function copyTree(srcDirPath, dstDirPath) {
        return S.createFolder(parentOf(dstDirPath), baseName(dstDirPath)).then(function () {
            return S.listDir(srcDirPath);
        }).then(function (items) {
            var chain = Promise.resolve();
            items.forEach(function (f) {
                chain = chain.then(function () {
                    var from = pathOf(srcDirPath, f.name);
                    var to = join(dstDirPath, f.name);
                    if (f.type === 'directory') return copyTree(from, to);
                    return copyInPlace(from).then(function (cp) {
                        if (!cp) return;
                        if (cp !== to) return movePath(cp, to);
                    });
                });
            });
            return chain;
        });
    }

    function setClip(mode) {
        var it = selItems();
        if (!it.length) return;
        st.clip = { mode: mode, root: st.dir, files: it.map(function (f) { return { name: f.name, type: f.type }; }) };
        updateBulk();
        UI.toast(it.length + ' item ' + (mode === 'copy' ? 'disalin' : 'dipotong') + ' — buka folder tujuan lalu Tempel');
    }
    function copySel() { setClip('copy'); }
    function cutSel() { setClip('cut'); }

    function paste() {
        if (!st.clip) { UI.toast('Belum ada yang disalin', true); return; }
        var c = st.clip;
        if (c.root === st.dir && c.mode === 'cut') { UI.toast('Folder asal dan tujuan sama', true); return; }
        var target = st.dir;
        var chain = Promise.resolve();
        var done = 0;
        UI.toast('Menempel ' + c.files.length + ' item…');
        c.files.forEach(function (f) {
            chain = chain.then(function () {
                var name = f.name;
                var src = pathOf(c.root, name);
                var dst = join(target, name);
                if (c.mode === 'cut' && c.root !== target) {
                    return movePath(src, dst).then(function () { done++; });
                }
                if (f.type === 'directory') {
                    return copyTree(src, dst).then(function () { done++; });
                }
                return copyInPlace(src).then(function (copyPath) {
                    if (!copyPath) throw new Error('salinan tidak ditemukan');
                    if (dst !== copyPath) return movePath(copyPath, dst);
                }).then(function () { done++; });
            });
        });
        chain.then(function () {
            st.clip = null;
            updateBulk();
            S.refreshDir(c.root);
            S.refreshDir(target);
            after(done + ' item ' + (c.mode === 'cut' ? 'dipindahkan' : 'disalin') + ' ke ' + target);
        }).catch(function (e) {
            S.refreshDir(target);
            reload();
            UI.toast('Gagal menempel: ' + e.message, true);
        });
    }

    function duplicateSel() {
        var it = selItems().filter(function (f) { return f.type === 'file'; });
        if (!it.length) { UI.toast('Duplikat hanya untuk berkas', true); return; }
        var chain = Promise.resolve();
        it.forEach(function (f) {
            chain = chain.then(function () {
                var dot = f.name.lastIndexOf('.');
                var base = dot > 0 ? f.name.slice(0, dot) : f.name;
                var ext = dot > 0 ? f.name.slice(dot) : '';
                var wanted = join(st.dir, base + ' - salinan' + ext);
                return copyInPlace(pathOf(st.dir, f.name)).then(function (copyPath) {
                    if (!copyPath) throw new Error('salinan tidak ditemukan');
                    if (copyPath !== wanted) return movePath(copyPath, wanted);
                });
            });
        });
        chain.then(function () { after('Duplikat dibuat'); })
            .catch(function (e) { UI.toast('Gagal menduplikat: ' + e.message, true); });
    }

    function compressSel() {
        var it = selItems();
        if (!it.length) return;
        UI.prompt('Buat arsip', [
            { key: 'format', label: 'Format', type: 'select', value: 'zip', options: [{ value: 'zip', label: 'ZIP (.zip)' }, { value: 'tar_gz', label: 'TAR.GZ (.tar.gz)' }, { value: 'tar', label: 'TAR (.tar)' }] },
            { key: 'note', label: 'Catatan', value: '', hint: 'Nama arsip mengikuti item pertama (perilaku Wings).' }
        ], function (v) {
            S.api(filesBase() + '/compress', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ root: st.dir, files: it.map(function (f) { return f.name; }), format: v.format })
            }).then(function () { after('Arsip dibuat (' + v.format + ')'); })
                .catch(function (e) { UI.toast('Gagal membuat arsip: ' + e.message, true); });
        }, { okText: 'Buat' });
    }

    function extractSel() {
        var it = selItems();
        if (it.length !== 1 || !isArchive(it[0].name)) { UI.toast('Pilih satu berkas arsip', true); return; }
        var f = it[0];
        UI.confirm('Ekstrak arsip?', f.name + ' akan diekstrak ke ' + st.dir, function () {
            S.api(filesBase() + '/decompress', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ root: st.dir, file: f.name })
            }).then(function () { after('Arsip diekstrak'); })
                .catch(function (e) { UI.toast('Gagal mengekstrak: ' + e.message, true); });
        }, { okText: 'Ekstrak' });
    }

    function downloadSel() {
        var it = selItems();
        if (!it.length) return;
        if (it.length > 1) { UI.toast('Unduh satu per satu — pilih satu berkas', true); return; }
        var f = it[0];
        if (f.type === 'directory') { UI.toast('Folder tidak bisa diunduh langsung — buat arsip dulu', true); return; }
        var url = filesBase() + '/download?file=' + encodeURIComponent(pathOf(st.dir, f.name));
        api(url).then(function (r) { return r.blob(); }).then(function (blob) {
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = f.name;
            document.body.appendChild(a);
            a.click();
            setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
            UI.toast('Mengunduh ' + f.name);
        }).catch(function (e) { UI.toast('Gagal mengunduh: ' + e.message, true); });
    }

    function propsSel() {
        var it = selItems();
        if (it.length !== 1) { UI.toast('Pilih satu item', true); return; }
        var f = it[0];
        var p = pathOf(st.dir, f.name);
        var rows = [
            ['Nama', f.name], ['Path', p], ['Jenis', f.type === 'directory' ? 'Folder' : 'Berkas'],
            ['Ukuran', f.type === 'directory' ? '—' : bytes(f.size) + ' (' + (f.size || 0) + ' byte)'],
            ['Izin', f.mode || '—'], ['Mimetype', f.mimetype || '—'],
            ['Diubah', f.modified_at ? new Date(f.modified_at).toLocaleString('id-ID') : '—']
        ];
        UI.sheet('Properti', '<div class="ds-props">' + rows.map(function (r) {
            return '<div class="ds-prop"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
        }).join('') + '</div>', {
            onMount: function (hd) {
                hd.foot.innerHTML = '<button type="button" class="ds-btn ghost" data-copy>Salin path</button>' +
                    '<button type="button" class="ds-btn gold" data-close>OK</button>';
                hd.foot.querySelector('[data-copy]').addEventListener('click', function () { UI.copy(p); });
                hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
            }
        });
    }

    function previewSel() {
        var it = selItems();
        if (it.length !== 1) { UI.toast('Pilih satu berkas', true); return; }
        var f = it[0];
        if (f.type === 'directory') { openName(f.name, f); return; }
        var p = pathOf(st.dir, f.name);
        var ext = (f.name.split('.').pop() || '').toLowerCase();
        var isImg = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif'].indexOf(ext) >= 0;
        var isAudio = ['mp3', 'wav', 'ogg', 'flac', 'm4a'].indexOf(ext) >= 0;
        var isVideo = ['mp4', 'webm', 'mkv', 'mov'].indexOf(ext) >= 0;
        var url = filesBase() + '/download?file=' + encodeURIComponent(p);
        var h = UI.sheet('Pratinjau · ' + f.name, '<div class="ds-preview"><div class="dsm-hint">Memuat…</div></div>', {
            wide: true,
            onMount: function (hd) {
                var box = hd.body.querySelector('.ds-preview');
                hd.foot.innerHTML = '<button type="button" class="ds-btn ghost" data-open>Sunting di editor</button>' +
                    '<button type="button" class="ds-btn ghost" data-dl>Unduh</button>' +
                    '<button type="button" class="ds-btn gold" data-close>Tutup</button>';
                hd.foot.querySelector('[data-open]').addEventListener('click', function () { hd.close(); openName(f.name, f); });
                hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
                hd.foot.querySelector('[data-dl]').addEventListener('click', function () { downloadSel(); });

                if (isImg || isAudio || isVideo) {
                    api(url).then(function (r) { return r.blob(); }).then(function (blob) {
                        var obj = URL.createObjectURL(blob);
                        if (isImg) box.innerHTML = '<img alt="' + esc(f.name) + '" src="' + obj + '">';
                        else if (isAudio) box.innerHTML = '<audio controls autoplay src="' + obj + '"></audio>';
                        else box.innerHTML = '<video controls src="' + obj + '"></video>';
                        hd.root.addEventListener('ds:close', function () { URL.revokeObjectURL(obj); });
                    }).catch(function (e) { box.innerHTML = '<div class="dsm-hint">Gagal memuat pratinjau: ' + esc(e.message) + '</div>'; });
                    return;
                }
                if (['zip', 'tar', 'gz', 'tgz', '7z', 'rar', 'apk', 'jar', 'png', 'jpg', 'pdf', 'mp3', 'mp4'].indexOf(ext) >= 0 && f.size > 400000) {
                    box.innerHTML = '<div class="dsm-hint">Berkas biner besar — pakai Hex Viewer dari menu.<small>' + esc(bytes(f.size)) + '</small></div>';
                    return;
                }
                S.readFile(p).then(function (text) {
                    if (text.length > 300000) {
                        box.innerHTML = '<div class="dsm-hint">Berkas terlalu besar untuk pratinjau (' + esc(bytes(text.length)) + ').<small>Buka di editor untuk memuat penuh.</small></div>';
                        return;
                    }
                    box.innerHTML = '<pre class="ds-preview-text">' + esc(text.slice(0, 120000)) + '</pre>';
                }).catch(function () {
                    box.innerHTML = '<div class="dsm-hint">Bukan teks — coba Hex Viewer.</div>';
                });
            }
        });
        return h;
    }

    function upload(files, inputEl) {
        if (!files || !files.length) return;
        files = Array.prototype.slice.call(files);
        function done() { if (inputEl) { try { inputEl.value = ''; } catch (e) {} } }
        var bar = $('dsm-progress');
        if (bar) { bar.hidden = false; bar.value = 0; }

        api(filesBase() + '/upload?directory=' + encodeURIComponent(st.dir))
            .then(function (r) { return r.json(); })
            .then(function (j) {
                var attrs = j.attributes || j;
                var url = attrs.url || attrs.signed_url || '';
                if (!url) throw new Error('URL unggah tidak tersedia');
                sendTo(url);
            })
            .catch(function (e) {
                if (bar) bar.hidden = true;
                UI.toast('Gagal menyiapkan unggahan: ' + e.message, true);
            });

        function sendTo(url) {
            var fd = new FormData();
            Array.prototype.forEach.call(files, function (f) { fd.append('files', f, f.name); });
            var total = 0;
            Array.prototype.forEach.call(files, function (f) { total += f.size || 0; });
            if (bar) bar.value = 10;
            fetch(url, { method: 'POST', body: fd, mode: 'cors', credentials: 'omit' })
                .then(function (res) {
                    if (bar) { bar.value = 100; bar.hidden = true; }
                    if (res.ok) {
                        after(files.length + ' berkas (' + UI.bytes(total) + ') diunggah');
                        done();
                        return;
                    }
                    return res.text().then(function (t) {
                        var msg = 'HTTP ' + res.status;
                        try { var j = JSON.parse(t); msg = (j.errors && j.errors[0] && j.errors[0].detail) || j.message || msg; } catch (e) {}
                        UI.toast('Gagal mengunggah: ' + msg, true);
                    });
                })
                .catch(function (e) {
                    if (bar) bar.hidden = true;
                    done();
                    UI.toast('Gagal mengunggah: ' + e.message, true);
                });
        }
    }

    function newFileDialog() {
        UI.prompt('Berkas baru di ' + st.dir, [
            { key: 'name', label: 'Nama berkas', value: '', placeholder: 'contoh.txt' },
            { key: 'tpl', label: 'Isi awal', type: 'select', value: 'empty', options: [
                { value: 'empty', label: 'Kosong' }, { value: 'php', label: 'PHP' }, { value: 'blade', label: 'Blade' },
                { value: 'js', label: 'JavaScript' }, { value: 'ts', label: 'TypeScript' }, { value: 'json', label: 'JSON' },
                { value: 'html', label: 'HTML' }, { value: 'css', label: 'CSS' }, { value: 'env', label: '.env' },
                { value: 'yml', label: 'YAML' }, { value: 'sh', label: 'Shell' }, { value: 'nginx', label: 'nginx' }
            ] }
        ], function (v) {
            var name = (v.name || '').trim();
            if (!name) return false;
            var p = join(st.dir, name);
            var content = window.NZTools ? NZTools.template(v.tpl) : '';
            S.writeFile(p, content, true).then(function () {
                reload();
                S.refreshDir(st.dir);
                S.openFile(p);
                S.setView('edit');
                UI.toast('Berkas dibuat: ' + name);
            }).catch(function (e) { UI.toast('Gagal membuat berkas: ' + e.message, true); });
        }, { okText: 'Buat' });
    }

    function newFolderDialog() {
        UI.prompt('Folder baru di ' + st.dir, [{ key: 'name', label: 'Nama folder', value: '', placeholder: 'folder-baru' }], function (v) {
            var name = (v.name || '').trim();
            if (!name) return false;
            S.createFolder(st.dir, name).then(function () { after('Folder dibuat: ' + name); })
                .catch(function (e) { UI.toast('Gagal membuat folder: ' + e.message, true); });
        }, { okText: 'Buat' });
    }

    function menu(x, y, item) {
        var name = item.name;
        if (!st.sel[name]) selectOnly(name);
        var many = selNames().length > 1;
        var p = pathOf(st.dir, name);
        var items = [
            { label: item.type === 'directory' ? 'Buka folder' : 'Buka di editor', onClick: function () { openName(name, item); } },
            { label: 'Pratinjau', onClick: previewSel, disabled: item.type === 'directory' },
            { sep: true },
            { label: 'Ubah nama', hint: 'F2', onClick: renameSel },
            { label: 'Ubah nama massal', onClick: batchRename },
            { label: 'Salin', hint: 'Ctrl+C', onClick: copySel },
            { label: 'Potong', hint: 'Ctrl+X', onClick: cutSel },
            { label: 'Tempel di sini', hint: 'Ctrl+V', onClick: paste, disabled: !st.clip },
            { label: 'Duplikat', onClick: duplicateSel, disabled: many },
            { label: 'Salin path', onClick: function () { UI.copy(p); } },
            { sep: true },
            { label: 'Kompres jadi arsip', onClick: compressSel },
            { label: 'Ekstrak', onClick: extractSel, disabled: !(selNames().length === 1 && isArchive(name)) },
            { label: 'Unduh', onClick: downloadSel },
            { sep: true },
            { label: 'Properti', onClick: propsSel },
            { label: 'Hapus', hint: 'Del', danger: true, onClick: delSel }
        ];
        if (window.NZTools) {
            items.splice(2, 0, { label: 'Bandingkan dengan berkas aktif', onClick: function () { NZTools.diffWith(p); }, disabled: item.type === 'directory' });
            items.splice(3, 0, { label: 'Lihat hex', onClick: function () { NZTools.hex(p); }, disabled: item.type === 'directory' });
        }
        UI.menu(x, y, items);
    }

    function findByName() {
        UI.prompt('Cari nama di semua folder', [{ key: 'q', label: 'Kata kunci nama', value: '', placeholder: 'contoh: config' }], function (v) {
            var q = (v.q || '').trim().toLowerCase();
            if (!q) return false;
            UI.toast('Mencari…');
            var found = [];
            var queue = [st.dir];
            var seen = 0;
            function step() {
                if (!queue.length || seen > 2500) return done();
                var dir = queue.shift();
                return S.listDir(dir).then(function (items) {
                    items.forEach(function (f) {
                        seen++;
                        if (f.name.toLowerCase().indexOf(q) >= 0) {
                            found.push({ dir: dir, item: f, path: pathOf(dir, f.name) });
                        }
                        if (f.type === 'directory' && !/^(node_modules|vendor|\.git)$/.test(f.name)) {
                            queue.push(pathOf(dir, f.name));
                        }
                    });
                    return step();
                }).catch(function () { return step(); });
            }
            function done() {
                var html = found.length
                    ? '<div class="ds-results">' + found.slice(0, 300).map(function (r, i) {
                        return '<button type="button" class="ds-result" data-i="' + i + '"><span>' + esc(r.item.name) + '</span><em>' + esc(r.dir) + '</em></button>';
                    }).join('') + '</div>'
                    : '<p class="ds-sheet-text">Tidak ada yang cocok. ' + seen + ' item diperiksa.</p>';
                var h = UI.sheet('Hasil pencarian: ' + q + ' (' + found.length + ')', html, {
                    onMount: function (hd) {
                        hd.foot.innerHTML = '<button type="button" class="ds-btn gold" data-close>Tutup</button>';
                        hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
                        Array.prototype.forEach.call(hd.body.querySelectorAll('.ds-result'), function (b) {
                            b.addEventListener('click', function () {
                                var r = found[Number(b.getAttribute('data-i'))];
                                hd.close();
                                if (r.item.type === 'directory') { load(r.path); S.setView('files'); }
                                else { S.openFile(r.path); S.setView('edit'); }
                            });
                        });
                    }
                });
                return h;
            }
            step();
        });
    }

    /* ---------------- bind ---------------- */
    function bind() {
        var ids = {
            'dsm-up': function () { if (st.dir !== '/') load(parentOf(st.dir)); },
            'dsm-reload': reload,
            'dsm-newfile': newFileDialog,
            'dsm-newfolder': newFolderDialog,
            'dsm-upload': function () { var inp = $('dsm-file'); if (inp) inp.click(); },
            'dsm-fav': function () {
                var favs = st.favs.length ? st.favs.map(function (d) { return { label: d, onClick: function () { load(d); } }; })
                    : [{ label: 'Belum ada favorit', disabled: true }];
                var rect = $('dsm-fav').getBoundingClientRect();
                UI.menu(rect.left, rect.bottom + 4, favs);
            },
            'dsm-findname': findByName
        };
        Object.keys(ids).forEach(function (id) {
            var el = $(id);
            if (el) el.addEventListener('click', ids[id]);
        });

        var filter = $('dsm-filter');
        if (filter) filter.addEventListener('input', function () { st.filter = this.value; render(); });

        var hiddenBox = $('dsm-hidden');
        if (hiddenBox) hiddenBox.addEventListener('change', function () { st.hidden = this.checked; render(); });

        var sortBtn = $('dsm-sort');
        if (sortBtn) sortBtn.addEventListener('click', function () {
            var order = ['name', 'size', 'modified', 'type'];
            var i = order.indexOf(st.sort);
            if (st.ascending) st.ascending = false; else { st.ascending = true; st.sort = order[(i + 1) % order.length]; }
            sortBtn.textContent = 'Urut: ' + ({ name: 'nama', size: 'ukuran', modified: 'waktu', type: 'jenis' })[st.sort] + (st.ascending ? ' ↑' : ' ↓');
            render();
        });

        var fileInput = $('dsm-file');
        if (fileInput) fileInput.addEventListener('change', function () {
            upload(this.files, this);
        });

        var bar = $('dsm-bulk');
        if (bar) bar.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-act]');
            if (!b || b.disabled) return;
            var act = b.getAttribute('data-act');
            if (act === 'open') { var it = selItems(); if (it.length === 1) openName(it[0].name, it[0]); }
            if (act === 'rename') renameSel();
            if (act === 'batchrename') batchRename();
            if (act === 'copy') copySel();
            if (act === 'cut') cutSel();
            if (act === 'paste') paste();
            if (act === 'duplicate') duplicateSel();
            if (act === 'compress') compressSel();
            if (act === 'extract') extractSel();
            if (act === 'download') downloadSel();
            if (act === 'props') propsSel();
            if (act === 'delete') delSel();
            if (act === 'clear') clearSel();
        });

        var list = $('dsm-list');
        if (list) {
            list.addEventListener('dragover', function (e) { e.preventDefault(); list.classList.add('drop'); });
            list.addEventListener('dragleave', function () { list.classList.remove('drop'); });
            list.addEventListener('drop', function (e) {
                e.preventDefault();
                list.classList.remove('drop');
                if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) upload(e.dataTransfer.files);
            });
        }

        document.addEventListener('keydown', function (e) {
            if (S.state.view !== 'files') return;
            if (UI.anyOpen()) return;
            var tag = (document.activeElement && document.activeElement.tagName) || '';
            var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag);
            var mod = e.ctrlKey || e.metaKey;
            if (!typing && mod && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAll(); return; }
            if (!typing && (e.key === 'Delete')) { e.preventDefault(); delSel(); return; }
            if (!typing && e.key === 'F2') { e.preventDefault(); renameSel(); return; }
            if (!typing && e.key === 'F5') { e.preventDefault(); reload(); return; }
            if (!typing && e.key === 'Backspace') { e.preventDefault(); if (st.dir !== '/') load(parentOf(st.dir)); return; }
            if (!typing && e.key === 'Enter') {
                var it = selItems();
                if (it.length === 1) { e.preventDefault(); openName(it[0].name, it[0]); }
                return;
            }
            if (typing) return;
            if (mod && e.key.toLowerCase() === 'c') { e.preventDefault(); copySel(); }
            if (mod && e.key.toLowerCase() === 'x') { e.preventDefault(); cutSel(); }
            if (mod && e.key.toLowerCase() === 'v') { e.preventDefault(); paste(); }
        });
    }

    function init() {
        S = window.NZStudio;
        if (!S) return;
        bind();
        st.dir = st.lastDir || '/';
        load(st.dir);
    }

    if (window.NZStudio) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
        else init();
    } else {
        document.addEventListener('nz:studio-ready', init);
    }

    window.NZFiles = {
        load: load, reload: reload, menu: menu, openAt: openAt, preview: previewSel, open: openName,
        newFile: newFileDialog, newFolder: newFolderDialog, upload: upload,
        dir: function () { return st.dir; },
        selection: function () { return st.items.filter(function (f) { return st.sel[f.name]; }); }
    };
})();
