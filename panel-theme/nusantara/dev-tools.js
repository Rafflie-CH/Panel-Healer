/* ==========================================================================
   NUSANTARA · Dev Studio — Alat editor
   Cari/ganti regex, lompat baris, palet perintah, outline, diff, hex,
   transformasi teks, cari di semua berkas, draf otomatis, pintasan.
   ========================================================================== */
(function () {
    'use strict';

    if (!window.NZUI) return;
    var UI = window.NZUI;
    var esc = UI.esc;
    var S = null;
    var findState = { query: '', open: false, replace: false, matches: -1 };

    function $(id) { return document.getElementById(id); }
    function cm() { return S.cm(); }
    function active() { return S.activeTab(); }

    /* ================= find & replace ================= */
    function openFind(showReplace) {
        var bar = $('ds-findbar');
        if (!bar) return;
        bar.hidden = false;
        bar.setAttribute('data-replace', showReplace ? 'true' : 'false');
        findState.open = true;
        findState.replace = !!showReplace;
        var q = $('ds-find-q');
        var sel = cm().somethingSelected() ? cm().getSelection() : '';
        if (sel && sel.indexOf('\n') < 0) q.value = sel;
        setTimeout(function () { q.focus(); q.select(); }, 20);
        runFind(false);
    }

    function closeFind() {
        var bar = $('ds-findbar');
        if (bar) bar.hidden = true;
        findState.open = false;
        cm().focus();
    }

    function findOpts() {
        var regex = $('ds-find-regex').checked;
        var word = $('ds-find-word').checked;
        var cs = $('ds-find-case').checked;
        var q = $('ds-find-q').value;
        if (!q) return null;
        var query = q;
        if (regex) {
            if (word) query = '\\b(?:' + q + ')\\b';
            try { query = new RegExp(query, cs ? 'g' : 'gi'); } catch (e) { setCount('regex tidak valid', true); return null; }
        } else if (word) {
            query = new RegExp('\\b' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', cs ? 'g' : 'gi');
        }
        return { query: query, caseFold: !cs, regex: regex };
    }

    function setCount(text, isErr) {
        var el = $('ds-find-count');
        if (!el) return;
        el.textContent = text || '';
        el.classList.toggle('err', !!isErr);
    }

    function countMatches(opts) {
        var c = cm().getSearchCursor(opts.query, { line: 0, ch: 0 }, { caseFold: opts.caseFold, multiline: /\\n|\\r/.test(String(opts.query)) });
        var n = 0;
        while (c.findNext()) { n++; if (n > 5000) break; }
        return n;
    }

    function runFind(select) {
        var opts = findOpts();
        if (!opts) return;
        var total = countMatches(opts);
        findState.query = $('ds-find-q').value;
        setCount(total ? String(total) + ' hasil' : 'tidak ada', !total);
        if (!total) return;
        var cur = cm().indexFromPos(cm().getCursor());
        var c = cm().getSearchCursor(opts.query, cm().getCursor(), { caseFold: opts.caseFold });
        if (c.findNext()) {
            if (select !== false) selectMatch(c);
        } else {
            var c2 = cm().getSearchCursor(opts.query, { line: 0, ch: 0 }, { caseFold: opts.caseFold });
            if (c2.findNext()) selectMatch(c2);
        }
    }

    function selectMatch(cursor) {
        cm().setSelection(cursor.from(), cursor.to());
        cm().scrollIntoView({ from: cursor.from(), to: cursor.to() }, 80);
    }

    function findNext(dir) {
        var opts = findOpts();
        if (!opts) return;
        var start = dir < 0 ? cm().getCursor(true) : cm().getCursor(false);
        var c = cm().getSearchCursor(opts.query, start, { caseFold: opts.caseFold });
        if (c.findNext()) { selectMatch(c); return; }
        var edge = dir < 0 ? { line: cm().lastLine(), ch: 0 } : { line: 0, ch: 0 };
        var c2 = cm().getSearchCursor(opts.query, edge, { caseFold: opts.caseFold });
        if (c2.findNext()) selectMatch(c2);
        else setCount('tidak ada', true);
    }

    function replaceOne() {
        var opts = findOpts();
        if (!opts) return;
        var repl = $('ds-find-r').value;
        var c = cm().getSearchCursor(opts.query, cm().getCursor(), { caseFold: opts.caseFold });
        if (!c.findNext()) {
            c = cm().getSearchCursor(opts.query, { line: 0, ch: 0 }, { caseFold: opts.caseFold });
        }
        if (c.findNext()) {
            c.replace(matchReplacement(opts, repl, c));
            findNext(1);
            return;
        }
        setCount('tidak ada', true);
    }

    function matchReplacement(opts, repl, cursor) {
        if (!opts.regex) return repl;
        try {
            var raw = cm().getRange(cursor.from(), cursor.to());
            var re = new RegExp(opts.query.source, opts.query.flags.replace('g', ''));
            return raw.replace(re, repl);
        } catch (e) { return repl; }
    }

    function replaceAll() {
        var opts = findOpts();
        if (!opts) return;
        var repl = $('ds-find-r').value;
        var n = 0;
        cm().operation(function () {
            var c = cm().getSearchCursor(opts.query, { line: 0, ch: 0 }, { caseFold: opts.caseFold });
            var guard = 0;
            while (c.findNext() && guard++ < 50000) {
                c.replace(matchReplacement(opts, repl, c));
                n++;
            }
        });
        setCount(n + ' diganti');
        UI.toast(n + ' kemunculan diganti');
        S.updateStatus && S.updateStatus();
    }

    function bindFind() {
        var bar = $('ds-findbar');
        if (!bar) return;
        var q = $('ds-find-q');
        q.addEventListener('input', function () { runFind(false); });
        q.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); e.shiftKey ? findNext(-1) : findNext(1); }
            if (e.key === 'Escape') { e.preventDefault(); closeFind(); }
        });
        bar.addEventListener('click', function (e) {
            var b = e.target.closest('[data-find]');
            if (!b) return;
            var act = b.getAttribute('data-find');
            if (act === 'next') findNext(1);
            if (act === 'prev') findNext(-1);
            if (act === 'replace') replaceOne();
            if (act === 'replaceAll') replaceAll();
            if (act === 'close') closeFind();
        });
        ['ds-find-regex', 'ds-find-case', 'ds-find-word'].forEach(function (id) {
            var el = $(id);
            if (el) el.addEventListener('change', function () { runFind(false); });
        });
    }

    /* ================= go to line ================= */
    function gotoLine() {
        var tab = active();
        if (!tab) { S.notice('Buka berkas dulu', true); return; }
        UI.prompt('Lompat ke baris / simbol', [{
            key: 'line', label: 'Baris', value: String(cm().getCursor().line + 1),
            placeholder: 'nomor baris, misal 120', hint: 'Total ' + cm().lineCount() + ' baris'
        }], function (v) {
            var n = parseInt(v.line, 10);
            if (!n || n < 1) return false;
            n = Math.min(n, cm().lineCount());
            cm().setCursor({ line: n - 1, ch: 0 });
            cm().scrollIntoView({ line: n - 1, ch: 0 }, 120);
            cm().focus();
        }, { okText: 'Lompat' });
    }

    /* ================= palette ================= */
    var paletteMode = 'commands';
    var paletteData = [];
    var paletteIdx = 0;

    function commands() {
        return [
            { label: 'Simpan berkas', hint: 'Ctrl+S', run: function () { S.saveActive(); } },
            { label: 'Cari di berkas', hint: 'Ctrl+F', run: function () { openFind(false); } },
            { label: 'Cari & ganti', hint: 'Ctrl+H', run: function () { openFind(true); } },
            { label: 'Lompat ke baris', hint: 'Ctrl+G', run: gotoLine },
            { label: 'Cari di semua berkas', hint: 'Ctrl+Shift+F', run: grepDialog },
            { label: 'Buka berkas cepat', hint: 'Ctrl+P', run: function () { openPalette('files'); } },
            { label: 'Tutup tab', hint: 'Ctrl+W', run: function () { if (active()) S.closeTab(active().path); } },
            { label: 'Tutup semua tab', run: function () { S.state.tabs.slice().forEach(function (t) { S.closeTab(t.path); }); } },
            { label: 'Ganti baris (balik)', hint: 'Ctrl+Shift+K', run: function () { transform('delLine'); } },
            { label: 'Duplikat baris', hint: 'Ctrl+D', run: function () { transform('dupLine'); } },
            { label: 'Pindah baris naik', hint: 'Alt+↑', run: function () { transform('up'); } },
            { label: 'Pindah baris turun', hint: 'Alt+↓', run: function () { transform('down'); } },
            { label: 'Komentar / buka komentar', hint: 'Ctrl+/', run: function () { transform('comment'); } },
            { label: 'Rapikan indentasi', run: function () { transform('reindent'); } },
            { label: 'Hapus spasi di akhir baris', run: function () { transform('trim'); } },
            { label: 'Urutkan baris', run: function () { transform('sort'); } },
            { label: 'Hapus baris duplikat', run: function () { transform('dedupe'); } },
            { label: 'Rapikan JSON', run: function () { transform('json'); } },
            { label: 'Minify JSON', run: function () { transform('jsonMin'); } },
            { label: 'Tab → spasi', run: function () { transform('tab2space'); } },
            { label: 'Spasi → tab', run: function () { transform('space2tab'); } },
            { label: 'Ubah akhir baris ke LF', run: function () { transform('eolLF'); } },
            { label: 'Ubah akhir baris ke CRLF', run: function () { transform('eolCRLF'); } },
            { label: 'Lipat semua blok', run: function () { cm().execCommand('foldAll'); } },
            { label: 'Buka semua lipatan', run: function () { cm().execCommand('unfoldAll'); } },
            { label: 'Aktif/nonaktif bungkus baris', run: function () { toggle('wrap'); } },
            { label: 'Aktif/nonaktif nomor baris', run: function () { toggle('numbers'); } },
            { label: 'Outline / daftar simbol', run: outline },
            { label: 'Bandingkan dengan berkas lain', run: function () { diffPicker(); } },
            { label: 'Lihat hex berkas aktif', run: function () { if (active()) hex(active().path); } },
            { label: 'Pulihkan draf terakhir', run: listDrafts },
            { label: 'Berkas baru dari templat', run: function () { if (window.NZFiles) NZFiles.newFile ? NZFiles.newFile() : null; else UI.toast('Buka mode Berkas'); } },
            { label: 'Manajer berkas', hint: 'Ctrl+B', run: function () { S.setView('files'); } },
            { label: 'Pintasan keyboard', hint: 'F1', run: shortcuts }
        ];
    }

    function openPalette(mode) {
        var host = $('ds-palette');
        if (!host) return;
        paletteMode = mode || 'commands';
        if (paletteMode === 'files') loadFileIndex();
        host.hidden = false;
        var input = $('ds-palette-q');
        input.value = '';
        setTimeout(function () { input.focus(); }, 20);
        renderPalette('');
    }

    function closePalette() { var h = $('ds-palette'); if (h) h.hidden = true; }

    function loadFileIndex() {
        var cached = [];
        Object.keys(S.state.cache || {}).forEach(function (dir) {
            (S.state.cache[dir] || []).forEach(function (f) {
                if (f.type === 'file') cached.push((dir === '/' ? '' : dir) + '/' + f.name);
            });
        });
        try {
            var recent = JSON.parse(localStorage.getItem('nz:ds:recent') || '[]');
            recent.forEach(function (p) { if (cached.indexOf(p) < 0) cached.push(p); });
        } catch (e) {}
        paletteData = cached;
    }

    function renderPalette(q) {
        var host = $('ds-palette-list');
        var label = $('ds-palette-mode');
        if (!host) return;
        q = (q || '').toLowerCase();
        var list;
        if (paletteMode === 'files') {
            if (label) label.textContent = 'BUKA BERKAS';
            list = paletteData.filter(function (p) { return !q || p.toLowerCase().indexOf(q) >= 0; })
                .slice(0, 80).map(function (p) {
                    return { label: p, hint: '', run: function () { closePalette(); S.openFile(p); S.setView('edit'); } };
                });
            if (!list.length) {
                host.innerHTML = '<div class="dsm-hint">Belum ada berkas terindeks. Buka folder di mode Berkas dulu, atau ketik path lengkap lalu Enter.</div>';
            }
        } else {
            if (label) label.textContent = 'PERINTAH';
            var all = commands();
            list = all.filter(function (c) { return !q || c.label.toLowerCase().indexOf(q) >= 0 || (c.hint || '').toLowerCase().indexOf(q) >= 0; });
        }
        paletteData = paletteMode === 'files' ? paletteData : list;
        paletteIdx = 0;
        if (paletteMode === 'commands' || list.length) {
            host.innerHTML = list.map(function (c, i) {
                return '<button type="button" class="ds-pal-item' + (i === 0 ? ' on' : '') + '" data-i="' + i + '">' +
                    '<span>' + esc(c.label) + '</span>' + (c.hint ? '<kbd>' + esc(c.hint) + '</kbd>' : '') + '</button>';
            }).join('');
        }
        host._items = list;
        Array.prototype.forEach.call(host.querySelectorAll('.ds-pal-item'), function (b) {
            b.addEventListener('click', function () { runPaletteItem(Number(b.getAttribute('data-i'))); });
            b.addEventListener('mousemove', function () {
                paletteIdx = Number(b.getAttribute('data-i'));
                Array.prototype.forEach.call(host.querySelectorAll('.ds-pal-item'), function (x) { x.classList.remove('on'); });
                b.classList.add('on');
            });
        });
    }

    function runPaletteItem(i) {
        var host = $('ds-palette-list');
        var items = host._items || [];
        if (paletteMode === 'files' && !items.length) {
            var raw = $('ds-palette-q').value.trim();
            if (raw) { closePalette(); S.openFile(raw.charAt(0) === '/' ? raw : '/' + raw); S.setView('edit'); }
            return;
        }
        var it = items[i];
        if (!it) return;
        closePalette();
        it.run();
    }

    function bindPalette() {
        var host = $('ds-palette');
        if (!host) return;
        var input = $('ds-palette-q');
        input.addEventListener('input', function () { renderPalette(this.value); });
        input.addEventListener('keydown', function (e) {
            var items = ($('ds-palette-list')._items) || [];
            if (e.key === 'ArrowDown') { e.preventDefault(); paletteIdx = Math.min(items.length - 1, paletteIdx + 1); markPal(); }
            if (e.key === 'ArrowUp') { e.preventDefault(); paletteIdx = Math.max(0, paletteIdx - 1); markPal(); }
            if (e.key === 'Enter') { e.preventDefault(); runPaletteItem(paletteIdx); }
            if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
        });
        host.addEventListener('click', function (e) { if (e.target === host) closePalette(); });
    }

    function markPal() {
        var host = $('ds-palette-list');
        Array.prototype.forEach.call(host.querySelectorAll('.ds-pal-item'), function (b, i) {
            b.classList.toggle('on', i === paletteIdx);
            if (i === paletteIdx) b.scrollIntoView({ block: 'nearest' });
        });
    }

    /* ================= transforms ================= */
    function selectionOrAll() {
        var ranges = [];
        if (cm().somethingSelected()) ranges = cm().listSelections().map(function (s) { return { from: s.from, to: s.to }; });
        else ranges = [{ from: { line: 0, ch: 0 }, to: { line: cm().lastLine(), ch: cm().getLine(cm().lastLine()).length } }];
        return ranges;
    }

    function lineCommentToken() {
        var tab = active();
        var path = tab ? tab.path : '';
        var ext = (path.split('.').pop() || '').toLowerCase();
        if (['php', 'js', 'ts', 'jsx', 'tsx', 'css', 'scss', 'less', 'java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'kt', 'json', 'swift'].indexOf(ext) >= 0) return '//';
        if (['py', 'sh', 'bash', 'zsh', 'yml', 'yaml', 'toml', 'conf', 'env', 'properties', 'ini', 'dockerfile'].indexOf(ext) >= 0) return '#';
        if (ext === 'sql') return '--';
        if (['html', 'xml', 'svg', 'vue', 'svelte', 'md'].indexOf(ext) >= 0) return '<!--';
        return '//';
    }

    function transform(kind) {
        if (!active()) { S.notice('Buka berkas dulu', true); return; }
        var ranges = selectionOrAll();
        var token = lineCommentToken();
        var n = 0;
        cm().operation(function () {
            ranges.forEach(function (r) {
                if (kind === 'dupLine') {
                    var text = cm().getRange(r.from, r.to);
                    cm().replaceRange('\n' + text, r.to);
                    n++;
                    return;
                }
                if (kind === 'delLine') {
                    var lastLine = cm().getLine(r.to.line);
                    var end = r.to.ch >= lastLine.length ? { line: Math.min(cm().lastLine(), r.to.line + 1), ch: 0 } : r.to;
                    if (r.to.ch === 0 && r.to.line > r.from.line) end = r.to;
                    cm().replaceRange('', r.from, end);
                    n++;
                    return;
                }
                var startLine = r.from.line, endLine = r.to.line;
                if (kind === 'up' || kind === 'down') {
                    if (kind === 'up' && startLine === 0) return;
                    if (kind === 'down' && endLine >= cm().lastLine()) return;
                    var blockLines = [];
                    for (var i = startLine; i <= endLine; i++) blockLines.push(cm().getLine(i));
                    var block = blockLines.join('\n');
                    if (kind === 'up') {
                        var prev = cm().getLine(startLine - 1);
                        cm().replaceRange(block + '\n' + prev, { line: startLine - 1, ch: 0 }, { line: endLine, ch: cm().getLine(endLine).length });
                        cm().setSelection({ line: startLine - 1, ch: 0 }, { line: endLine - 1, ch: blockLines[blockLines.length - 1].length });
                    } else {
                        var next = cm().getLine(endLine + 1);
                        cm().replaceRange(next + '\n' + block, { line: startLine, ch: 0 }, { line: endLine + 1, ch: next.length });
                        cm().setSelection({ line: startLine + 1, ch: 0 }, { line: endLine + 1, ch: blockLines[blockLines.length - 1].length });
                    }
                    n++;
                    return;
                }

                var out = [];
                for (var ln = startLine; ln <= endLine; ln++) {
                    var line = cm().getLine(ln);
                    var indent = (line.match(/^\s*/) || [''])[0];
                    var body = line.slice(indent.length);

                    if (kind === 'comment') {
                        var marked = token === '<!--' ? /^\s*<!--[\s\S]*-->\s*$/.test(line) : body.indexOf(token) === 0;
                        if (marked) {
                            if (token === '<!--') out.push(indent + body.replace(/^<!--\s?/, '').replace(/\s?-->$/, ''));
                            else out.push(indent + body.slice(token.length).replace(/^ /, ''));
                        } else {
                            if (token === '<!--') out.push(indent + '<!-- ' + body + ' -->');
                            else out.push(indent + token + ' ' + body);
                        }
                    } else if (kind === 'trim') {
                        out.push(line.replace(/\s+$/, ''));
                    } else if (kind === 'sort' || kind === 'dedupe') {
                        out.push(line);
                    } else if (kind === 'reindent') {
                        out.push(line);
                    } else if (kind === 'tab2space') {
                        out.push(line.replace(/\t/g, '    '));
                    } else if (kind === 'space2tab') {
                        out.push(indent.replace(/ {4}/g, '\t') + body);
                    } else {
                        out.push(line);
                    }
                }

                if (kind === 'reindent') {
                    for (var rl = startLine; rl <= endLine; rl++) cm().indentLine(rl, 'smart');
                    n++;
                    return;
                }
                if (kind === 'sort') {
                    var sorted = out.slice();
                    /* keep the first line (often a header) untouched when 3+ lines */
                    var head = sorted.length > 3 ? sorted.shift() : null;
                    sorted.sort(function (a, b) { return a.localeCompare(b, 'id'); });
                    if (head !== null) sorted.unshift(head);
                    out = sorted;
                }
                if (kind === 'dedupe') {
                    var seen = {}, uniq = [];
                    out.forEach(function (l) {
                        var key = l.trim();
                        if (!key) { uniq.push(l); return; }
                        if (seen[key]) return;
                        seen[key] = true;
                        uniq.push(l);
                    });
                    out = uniq;
                }
                var textOut = out.join('\n');
                cm().replaceRange(textOut, { line: startLine, ch: 0 }, { line: endLine, ch: cm().getLine(endLine).length });
                n++;
            });

            if (kind === 'json' || kind === 'jsonMin') {
                var whole = cm().getValue();
                try {
                    var obj = JSON.parse(whole);
                    cm().setValue(kind === 'json' ? JSON.stringify(obj, null, 2) : JSON.stringify(obj));
                } catch (e) {
                    UI.toast('JSON tidak valid: ' + e.message, true);
                    return;
                }
            }
            if (kind === 'eolLF' || kind === 'eolCRLF') {
                var sep = kind === 'eolCRLF' ? '\r\n' : '\n';
                var text = cm().getValue().replace(/\r\n|\r|\n/g, '\n');
                cm().setValue(kind === 'eolCRLF' ? text.replace(/\n/g, '\r\n') : text);
                try { cm().getDoc().lineSeparator(sep); } catch (e) {}
                UI.toast('Akhir baris diubah ke ' + (kind === 'eolCRLF' ? 'CRLF' : 'LF'));
            }
        });
        if (kind === 'comment') UI.toast('Komentar diubah');
        if (['sort', 'dedupe', 'trim'].indexOf(kind) >= 0) UI.toast('Selesai: ' + kind);
        S.updateStatus && S.updateStatus();
    }

    function toggle(what) {
        if (what === 'wrap') {
            var on = !cm().getOption('lineWrapping');
            cm().setOption('lineWrapping', on);
            UI.toast('Bungkus baris: ' + (on ? 'aktif' : 'nonaktif'));
        }
        if (what === 'numbers') {
            var nums = !cm().getOption('lineNumbers');
            cm().setOption('lineNumbers', nums);
            UI.toast('Nomor baris: ' + (nums ? 'aktif' : 'nonaktif'));
        }
    }

    /* ================= outline ================= */
    function symbols() {
        var text = cm().getValue();
        var lines = text.split('\n');
        var out = [];
        var patterns = [
            { re: /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/, kind: 'fungsi' },
            { re: /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(?/, kind: 'variabel' },
            { re: /^\s*(?:export\s+)?class\s+([A-Za-z_$][\w$]*)/, kind: 'kelas' },
            { re: /^\s*(?:public|private|protected|static|async|\s)*\s*([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/, kind: 'metode' },
            { re: /^\s*(?:public\s+|private\s+|protected\s+)?function\s+([A-Za-z_]\w*)/, kind: 'fungsi' },
            { re: /^\s*(?:define|const)\s*\(\s*['"]([\w.\-]+)['"]/, kind: 'konstanta' },
            { re: /^\s*Route::(get|post|put|patch|delete|any)\(\s*['"]([^'"]+)/, kind: 'rute' },
            { re: /^\s*(?:#+\s+)(.+)$/, kind: 'judul' }
        ];
        lines.forEach(function (line, i) {
            if (line.length > 300) return;
            for (var p = 0; p < patterns.length; p++) {
                var m = line.match(patterns[p].re);
                if (m) {
                    var name = patterns[p].kind === 'rute' ? (m[1].toUpperCase() + ' ' + m[2]) : (m[1] || m[2]);
                    out.push({ line: i, name: name, kind: patterns[p].kind });
                    break;
                }
            }
            if (out.length > 800) return;
        });
        return out;
    }

    function outline() {
        if (!active()) { S.notice('Buka berkas dulu', true); return; }
        var syms = symbols();
        var html = syms.length ? '<div class="ds-outline">' + syms.map(function (s, i) {
            return '<button type="button" class="ds-sym" data-i="' + i + '"><span>' + esc(s.name) + '</span><em>' + esc(s.kind) + '</em><kbd>' + (s.line + 1) + '</kbd></button>';
        }).join('') + '</div>' : '<p class="ds-sheet-text">Tidak ada simbol yang terdeteksi di berkas ini.</p>';
        var h = UI.sheet('Outline · ' + S.baseName(active().path), html, {
            onMount: function (hd) {
                hd.foot.innerHTML = '<button type="button" class="ds-btn gold" data-close>Tutup</button>';
                hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
                Array.prototype.forEach.call(hd.body.querySelectorAll('.ds-sym'), function (b) {
                    b.addEventListener('click', function () {
                        var s = syms[Number(b.getAttribute('data-i'))];
                        hd.close();
                        cm().setCursor({ line: s.line, ch: 0 });
                        cm().scrollIntoView({ line: s.line, ch: 0 }, 160);
                        cm().focus();
                    });
                });
            }
        });
        return h;
    }

    /* ================= diff ================= */
    function diffPicker() {
        var tab = active();
        if (!tab) { S.notice('Buka berkas dulu', true); return; }
        loadFileIndex();
        var files = paletteData.filter(function (p) { return p !== tab.path; }).slice(0, 60);
        UI.prompt('Bandingkan dengan', [
            { key: 'path', label: 'Path berkas pembanding', value: files[0] || '', placeholder: '/path/berkas.ext' },
            { key: 'pick', label: 'Pilih cepat', type: 'select', value: '', options: [{ value: '', label: '— pilih dari berkas yang terbuka —' }].concat(files.map(function (p) { return { value: p, label: p }; })) }
        ], function (v) {
            var p = v.pick || v.path;
            if (!p) return false;
            diffWith(p);
        }, { okText: 'Bandingkan' });
    }

    function diffWith(path) {
        var tab = active();
        if (!tab) { S.notice('Buka berkas dulu', true); return; }
        S.readFile(path).then(function (other) {
            var mine = cm().getValue().split('\n');
            var theirs = other.split('\n');
            var html = renderDiff(mine, theirs);
            UI.sheet('Bandingkan · ' + S.baseName(tab.path) + ' ↔ ' + S.baseName(path), html, {
                full: true,
                onMount: function (hd) {
                    hd.foot.innerHTML = '<button type="button" class="ds-btn gold" data-close>Tutup</button>';
                    hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
                }
            });
        }).catch(function (e) { UI.toast('Gagal membaca pembanding: ' + e.message, true); });
    }

    function renderDiff(a, b) {
        var max = 4000;
        a = a.slice(0, max); b = b.slice(0, max);
        var m = a.length, n = b.length;
        var table = [];
        var i, j;
        if (m * n > 1600000) {
            /* too big: naive line alignment by index */
            var rows = [];
            for (i = 0; i < Math.max(m, n); i++) {
                rows.push({ a: a[i], b: b[i], type: a[i] === b[i] ? 'same' : (a[i] === undefined ? 'add' : (b[i] === undefined ? 'del' : 'chg')) });
            }
            return diffTable(rows);
        }
        for (i = 0; i <= m; i++) { table.push(new Array(n + 1).fill(0)); }
        for (i = m - 1; i >= 0; i--) {
            for (j = n - 1; j >= 0; j--) {
                table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
            }
        }
        var rows = [];
        i = 0; j = 0;
        while (i < m && j < n) {
            if (a[i] === b[j]) { rows.push({ a: a[i], b: b[j], type: 'same' }); i++; j++; }
            else if (table[i + 1][j] >= table[i][j + 1]) { rows.push({ a: a[i], b: null, type: 'del' }); i++; }
            else { rows.push({ a: null, b: b[j], type: 'add' }); j++; }
        }
        while (i < m) { rows.push({ a: a[i++], b: null, type: 'del' }); }
        while (j < n) { rows.push({ a: null, b: b[j++], type: 'add' }); }
        return diffTable(rows);
    }

    function diffTable(rows) {
        var adds = rows.filter(function (r) { return r.type === 'add'; }).length;
        var dels = rows.filter(function (r) { return r.type === 'del'; }).length;
        var html = '<div class="ds-diff-head">+' + adds + ' ditambah · −' + dels + ' dihapus · ' + rows.length + ' baris</div>' +
            '<div class="ds-diff"><div class="ds-diff-col">';
        html += rows.map(function (r) {
            return '<div class="ds-dline ' + (r.type === 'del' ? 'del' : r.type === 'add' ? 'empty' : '') + '">' + esc(r.a == null ? '' : r.a) + '</div>';
        }).join('');
        html += '</div><div class="ds-diff-col">';
        html += rows.map(function (r) {
            return '<div class="ds-dline ' + (r.type === 'add' ? 'add' : r.type === 'del' ? 'empty' : '') + '">' + esc(r.b == null ? '' : r.b) + '</div>';
        }).join('');
        html += '</div></div>';
        return html;
    }

    /* ================= hex ================= */
    function hex(path) {
        if (!path) return;
        UI.toast('Membaca berkas biner…');
        fetch('/api/client/servers/' + S.state.server + '/files/download?file=' + encodeURIComponent(path), {
            headers: { Authorization: 'Bearer ' + S.CFG.token, Accept: 'application/octet-stream' }
        }).then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.arrayBuffer();
        }).then(function (buf) {
            var bytesArr = new Uint8Array(buf);
            var limit = Math.min(bytesArr.length, 32768);
            var rows = [];
            for (var off = 0; off < limit; off += 16) {
                var hex = [], ascii = '';
                for (var k = 0; k < 16; k++) {
                    var idx = off + k;
                    if (idx < limit) {
                        var b = bytesArr[idx];
                        hex.push(('0' + b.toString(16)).slice(-2));
                        ascii += (b >= 32 && b < 127) ? String.fromCharCode(b) : '.';
                    } else { hex.push('  '); ascii += ' '; }
                }
                rows.push('<div class="ds-hex-row"><span class="off">' + ('00000000' + off.toString(16)).slice(-8) + '</span>' +
                    '<span class="hx">' + hex.slice(0, 8).join(' ') + '</span><span class="hx">' + hex.slice(8).join(' ') + '</span>' +
                    '<span class="as">' + esc(ascii) + '</span></div>');
            }
            var note = buf.byteLength > limit ? '<div class="ds-diff-head">Menampilkan ' + UI.bytes(limit) + ' dari ' + UI.bytes(buf.byteLength) + ' (mode baca)</div>' : '';
            UI.sheet('Hex Viewer · ' + S.baseName(path), note + '<div class="ds-hex">' + rows.join('') + '</div>', {
                full: true,
                onMount: function (hd) {
                    hd.foot.innerHTML = '<button type="button" class="ds-btn ghost" data-editor>Buka sebagai teks</button>' +
                        '<button type="button" class="ds-btn gold" data-close>Tutup</button>';
                    hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
                    hd.foot.querySelector('[data-editor]').addEventListener('click', function () { hd.close(); S.openFile(path); S.setView('edit'); });
                }
            });
        }).catch(function (e) { UI.toast('Gagal membaca hex: ' + e.message, true); });
    }

    /* ================= grep ================= */
    var SKIP = /\.(png|jpe?g|gif|webp|ico|bmp|avif|zip|tar|gz|tgz|bz2|xz|7z|rar|jar|apk|mp3|mp4|mkv|mov|avi|webm|woff2?|ttf|eot|pdf|so|bin|exe|dll|pyc)$/i;

    function grepDialog() {
        var tab = active();
        var startDir = tab ? S.dirName(tab.path) : (window.NZFiles ? NZFiles.dir() : '/');
        UI.prompt('Cari di semua berkas', [
            { key: 'q', label: 'Kata kunci', value: '', placeholder: 'contoh: DB_HOST' },
            { key: 'dir', label: 'Folder awal', value: startDir },
            { key: 'case', label: 'Bedakan huruf besar/kecil', type: 'checkbox', value: false }
        ], function (v) {
            var q = (v.q || '').trim();
            if (!q) return false;
            grep(v.dir || '/', q, !!v.case);
        }, { okText: 'Cari' });
    }

    function grep(dir, query, caseSensitive) {
        var results = [];
        var queue = [dir];
        var examined = 0, scanned = 0;
        var needle = caseSensitive ? query : query.toLowerCase();
        var limitFiles = 800;
        UI.toast('Memindai berkas…');

        function step() {
            if (!queue.length || scanned >= limitFiles) return finish();
            var d = queue.shift();
            return S.listDir(d).then(function (items) {
                var chain = Promise.resolve();
                items.forEach(function (f) {
                    if (/^(node_modules|vendor|\.git|storage\/logs)$/.test(f.name)) return;
                    var p = (d === '/' ? '' : d) + '/' + f.name;
                    if (f.type === 'directory') { queue.push(p); return; }
                    if (SKIP.test(f.name)) return;
                    if (Number(f.size) > 400000) return;
                    if (scanned >= limitFiles) return;
                    scanned++;
                    chain = chain.then(function () {
                        return S.readFile(p).then(function (text) {
                            if (text.indexOf('\u0000') >= 0) return;
                            var lines = text.split('\n');
                            for (var i = 0; i < lines.length && results.length < 400; i++) {
                                var hay = caseSensitive ? lines[i] : lines[i].toLowerCase();
                                if (hay.indexOf(needle) >= 0) {
                                    results.push({ path: p, line: i + 1, text: lines[i].trim().slice(0, 220) });
                                }
                            }
                        }).catch(function () {});
                    });
                });
                return chain.then(function () { examined++; return step(); });
            }).catch(function () { return step(); });
        }

        function finish() {
            var html = results.length ? '<div class="ds-results">' + results.map(function (r, i) {
                return '<button type="button" class="ds-result" data-i="' + i + '"><span>' + esc(r.text) + '</span>' +
                    '<em>' + esc(r.path) + ':' + r.line + '</em></button>';
            }).join('') + '</div>'
                : '<p class="ds-sheet-text">Tidak ditemukan. ' + scanned + ' berkas dipindai di ' + examined + ' folder.</p>';
            UI.sheet('Cari "' + query + '" · ' + results.length + ' kecocokan', html, {
                wide: true,
                onMount: function (hd) {
                    hd.foot.innerHTML = '<button type="button" class="ds-btn gold" data-close>Tutup</button>';
                    hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
                    Array.prototype.forEach.call(hd.body.querySelectorAll('.ds-result'), function (b) {
                        b.addEventListener('click', function () {
                            var r = results[Number(b.getAttribute('data-i'))];
                            hd.close();
                            S.openFile(r.path).then(function () {
                                S.setView('edit');
                                cm().setCursor({ line: r.line - 1, ch: 0 });
                                cm().scrollIntoView({ line: r.line - 1, ch: 0 }, 160);
                            });
                        });
                    });
                }
            });
        }

        step();
    }

    /* ================= templates ================= */
    var TEMPLATES = {
        empty: '',
        php: '<?php\n\ndeclare(strict_types=1);\n\n// tulis kode di sini\n',
        blade: '@extends(\'layouts.app\')\n\n@section(\'content\')\n    <div class="container">\n        {{-- isi --}}\n    </div>\n@endsection\n',
        js: "'use strict';\n\n(function () {\n    // kode\n})();\n",
        ts: 'export function main(): void {\n    // kode\n}\n',
        json: '{\n    "name": "",\n    "version": "1.0.0"\n}\n',
        html: '<!DOCTYPE html>\n<html lang="id">\n<head>\n    <meta charset="utf-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1">\n    <title>Dokumen</title>\n</head>\n<body>\n    <h1>Halo</h1>\n</body>\n</html>\n',
        css: ':root {\n    --warna: #e3b04b;\n}\n',
        env: 'APP_ENV=production\nAPP_DEBUG=false\n',
        yml: 'version: "3"\nservices:\n  app:\n    image: nginx:alpine\n',
        sh: '#!/usr/bin/env bash\nset -euo pipefail\n\n',
        nginx: 'server {\n    listen 80;\n    server_name contoh.com;\n    root /var/www/html;\n\n    location / {\n        try_files $uri $uri/ /index.php?$query_string;\n    }\n}\n'
    };

    function template(name) { return TEMPLATES[name] || ''; }

    /* ================= drafts ================= */
    var draftTimers = {};

    function draftKey(path) {
        return 'nz:ds:draft:' + (S.state.server || '') + ':' + path;
    }

    function saveDraft(tab) {
        if (!tab || !tab.dirty) return;
        var tabPath = tab.path;
        clearTimeout(draftTimers[tabPath]);
        draftTimers[tabPath] = setTimeout(function () {
            try {
                localStorage.setItem(draftKey(tabPath), JSON.stringify({
                    content: cm().getValue(), at: Date.now(), path: tabPath
                }));
            } catch (e) {}
        }, 600);
    }

    function clearDraft(path) {
        try { localStorage.removeItem(draftKey(path)); } catch (e) {}
    }

    function restoreDraftIfAny(tab) {
        var raw = null;
        try { raw = localStorage.getItem(draftKey(tab.path)); } catch (e) {}
        if (!raw) return;
        var data;
        try { data = JSON.parse(raw); } catch (e) { return; }
        if (!data || typeof data.content !== 'string') return;
        if (data.content === cm().getValue()) { clearDraft(tab.path); return; }
        var mins = Math.max(1, Math.round((Date.now() - data.at) / 60000));
        UI.confirm('Draf belum tersimpan', 'Ada draf lokal untuk ' + tab.path + ' dari ' + mins + ' menit lalu. Pulihkan?',
            function () {
                cm().setValue(data.content);
                tab.dirty = true;
                S.renderTabs();
                UI.toast('Draf dipulihkan');
            }, { okText: 'Pulihkan' });
    }

    function listDrafts() {
        var out = [];
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                if (!k || k.indexOf('nz:ds:draft:') !== 0) continue;
                var v = JSON.parse(localStorage.getItem(k) || '{}');
                out.push({ key: k, path: v.path || k.split(':').slice(3).join(':'), at: v.at || 0, content: v.content || '' });
            }
        } catch (e) {}
        out.sort(function (a, b) { return b.at - a.at; });
        var html = out.length ? '<div class="ds-results">' + out.map(function (d, i) {
            return '<button type="button" class="ds-result" data-i="' + i + '"><span>' + esc(d.path) + '</span><em>' + new Date(d.at).toLocaleString('id-ID') + '</em></button>';
        }).join('') + '</div>' : '<p class="ds-sheet-text">Belum ada draf tersimpan.</p>';
        UI.sheet('Draf lokal', html, {
            onMount: function (hd) {
                hd.foot.innerHTML = '<button type="button" class="ds-btn ghost" data-wipe>Bersihkan semua</button>' +
                    '<button type="button" class="ds-btn gold" data-close>Tutup</button>';
                hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
                hd.foot.querySelector('[data-wipe]').addEventListener('click', function () {
                    out.forEach(function (d) { localStorage.removeItem(d.key); });
                    hd.close();
                    UI.toast('Semua draf dibersihkan');
                });
                Array.prototype.forEach.call(hd.body.querySelectorAll('.ds-result'), function (b) {
                    b.addEventListener('click', function () {
                        var d = out[Number(b.getAttribute('data-i'))];
                        hd.close();
                        S.openFile(d.path).then(function () {
                            cm().setValue(d.content);
                            UI.toast('Draf dimuat');
                        }).catch(function () {
                            S.openFile(d.path).catch(function () {});
                        });
                    });
                });
            }
        });
    }

    /* ================= shortcuts sheet ================= */
    function shortcuts() {
        var rows = [
            ['Ctrl+S', 'Simpan berkas aktif'], ['Ctrl+F', 'Cari di berkas'], ['Ctrl+H', 'Cari & ganti'],
            ['Ctrl+G', 'Lompat ke baris'], ['Ctrl+P', 'Buka berkas cepat'], ['Ctrl+Shift+P', 'Palet perintah'],
            ['Ctrl+Shift+F', 'Cari di semua berkas'], ['Ctrl+B', 'Manajer berkas'], ['Ctrl+W', 'Tutup tab'],
            ['Ctrl+D', 'Duplikat baris'], ['Ctrl+/', 'Komentar / buka komentar'], ['Alt+↑ / ↓', 'Pindah baris'],
            ['Ctrl+Shift+K', 'Hapus baris'], ['Ctrl+Shift+Z', 'Redo'], ['F2', 'Ubah nama (mode Berkas)'],
            ['F1', 'Daftar pintasan ini'], ['Esc', 'Tutup dialog / panel'], ['Enter', 'Buka item (mode Berkas)'],
            ['Backspace', 'Naik satu folder (mode Berkas)'], ['Del', 'Hapus item terpilih']
        ];
        UI.sheet('Pintasan keyboard', '<div class="ds-keys">' + rows.map(function (r) {
            return '<div class="ds-key-row"><kbd>' + esc(r[0]) + '</kbd><span>' + esc(r[1]) + '</span></div>';
        }).join('') + '</div>', {
            onMount: function (hd) {
                hd.foot.innerHTML = '<button type="button" class="ds-btn gold" data-close>Tutup</button>';
                hd.foot.querySelector('[data-close]').addEventListener('click', hd.close);
            }
        });
    }

    /* ================= bind ================= */
    function bindTools() {
        var host = $('ds-etools');
        if (host) host.addEventListener('click', function (e) {
            var b = e.target.closest('[data-act]');
            if (!b) return;
            var act = b.getAttribute('data-act');
            if (act === 'save') S.saveActive();
            if (act === 'undo') cm().undo();
            if (act === 'redo') cm().redo();
            if (act === 'find') openFind(false);
            if (act === 'replace') openFind(true);
            if (act === 'goto') gotoLine();
            if (act === 'palette') openPalette('commands');
            if (act === 'quickopen') openPalette('files');
            if (act === 'outline') outline();
            if (act === 'wrap') toggle('wrap');
            if (act === 'fold') { cm().execCommand('foldAll'); UI.toast('Semua blok dilipat'); }
            if (act === 'comment') transform('comment');
            if (act === 'duplicate') transform('dupLine');
            if (act === 'moveup') transform('up');
            if (act === 'movedown') transform('down');
            if (act === 'format') transform('reindent');
            if (act === 'diff') diffPicker();
            if (act === 'hex') { if (active()) hex(active().path); else S.notice('Buka berkas dulu', true); }
            if (act === 'grep') grepDialog();
            if (act === 'shortcuts') shortcuts();
            if (act === 'mgr') S.setView('files');
        });

        document.addEventListener('keydown', function (e) {
            if (!S || S.state.view === 'files') return;
            var tag = (document.activeElement && document.activeElement.tagName) || '';
            var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag);
            var mod = e.ctrlKey || e.metaKey;
            var key = (e.key || '').toLowerCase();

            if (e.key === 'F1') { e.preventDefault(); shortcuts(); return; }
            if (mod && e.shiftKey && key === 'p') { e.preventDefault(); openPalette('commands'); return; }
            if (mod && key === 'p') { e.preventDefault(); openPalette('files'); return; }
            if (mod && key === 'f') { e.preventDefault(); openFind(false); return; }
            if (mod && key === 'h') { e.preventDefault(); openFind(true); return; }
            if (mod && key === 'g') { e.preventDefault(); gotoLine(); return; }
            if (mod && e.shiftKey && key === 'f') { e.preventDefault(); grepDialog(); return; }
            if (mod && key === 'b' && !e.shiftKey) { e.preventDefault(); S.setView(S.state.view === 'files' ? 'edit' : 'files'); return; }
            if (mod && key === 'w') { e.preventDefault(); if (active()) S.closeTab(active().path); return; }
            if (typing) return;
            if (mod && key === 'd') { e.preventDefault(); transform('dupLine'); return; }
            if (mod && key === '/') { e.preventDefault(); transform('comment'); return; }
            if (mod && e.shiftKey && key === 'k') { e.preventDefault(); transform('delLine'); return; }
            if (mod && e.shiftKey && key === 'z') { e.preventDefault(); cm().redo(); return; }
            if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); transform('up'); return; }
            if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); transform('down'); return; }
        });
    }

    function init() {
        S = window.NZStudio;
        if (!S) return;
        bindFind();
        bindPalette();
        bindTools();
        S.on('change', function (tab) { saveDraft(tab); });
        S.on('save', function (tab) { clearDraft(tab.path); });
        S.on('open', function (tab) { restoreDraftIfAny(tab); });
        S.on('view', function () { UI.closeMenu(); });
    }

    if (window.NZStudio) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
        else init();
    } else {
        document.addEventListener('nz:studio-ready', init);
    }

    window.NZTools = {
        find: openFind, goto: gotoLine, palette: openPalette, outline: outline,
        diffWith: diffWith, hex: hex, grep: grepDialog, template: template,
        shortcuts: shortcuts, transform: transform, drafts: listDrafts,
        saveDraft: saveDraft, clearDraft: clearDraft, restoreDraft: restoreDraftIfAny
    };
})();
