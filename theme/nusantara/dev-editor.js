/* ==========================================================================
   NUSANTARA · Editor pendamping
   Nempelin alat koding ke editor bawaan panel (Monaco / CodeMirror 6) yang
   kebuka pas lu klik "Edit" di file manager. Jalan di halaman
   /server/<id>/files/edit, gak nyentuh bundle React panel.
   ========================================================================== */
(function () {
    'use strict';

    if (window.__NZ_EDITOR__) return;
    window.__NZ_EDITOR__ = true;

    var VERSION = 15;
    var FONT_KEY = 'nz.editor.font';

    var S = {
        adapter: null,
        target: null,
        bar: null,
        statusEl: null,
        countEl: null,
        findWrap: null,
        find: { q: '', r: '', regex: false, cs: false, word: false, idx: -1, list: [], error: '' },
        font: 14,
        initial: '',
        sheetEl: null,
        toastEl: null,
        timers: []
    };

    /* ------------------------------------------------------------ helpers -- */

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function h(tag, cls, text) {
        var el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text != null) el.textContent = text;
        return el;
    }

    function on(el, ev, fn) {
        if (!el) return function () {};
        el.addEventListener(ev, fn);
        return function () { el.removeEventListener(ev, fn); };
    }

    function debounce(fn, ms) {
        var t = null;
        return function () {
            var args = arguments, self = this;
            clearTimeout(t);
            t = setTimeout(function () { fn.apply(self, args); }, ms || 100);
        };
    }

    function bytes(n) {
        if (n < 1024) return n + ' B';
        if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
        return (n / 1024 / 1024).toFixed(2) + ' MB';
    }

    function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

    function toast(msg, bad) {
        if (!S.toastEl) {
            S.toastEl = h('div', 'nz-ed-toasts');
            document.body.appendChild(S.toastEl);
        }
        var el = h('div', 'nz-ed-toast' + (bad ? ' bad' : ''), msg);
        S.toastEl.appendChild(el);
        setTimeout(function () {
            el.classList.add('out');
            setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
        }, 2600);
    }

    function closeSheet() {
        if (!S.sheetEl) return;
        var node = S.sheetEl;
        S.sheetEl = null;
        if (node.parentNode) node.parentNode.removeChild(node);
    }

    function sheet(title, build) {
        closeSheet();
        var wrap = h('div', 'nz-ed-sheet');
        var card = h('div', 'nz-ed-sheet-card');
        var head = h('div', 'nz-ed-sheet-head');
        var ttl = h('h3', null, title);
        var x = h('button', 'nz-ed-x', '\u00d7');
        x.type = 'button';
        x.title = 'Tutup (Esc)';
        head.appendChild(ttl);
        head.appendChild(x);
        var body = h('div', 'nz-ed-sheet-body');
        card.appendChild(head);
        card.appendChild(body);
        wrap.appendChild(card);
        document.body.appendChild(wrap);
        S.sheetEl = wrap;

        wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) closeSheet(); });
        x.addEventListener('click', closeSheet);
        build(body, closeSheet);
        var first = body.querySelector('input[type="text"], input[type="search"]');
        if (first) setTimeout(function () { first.focus(); }, 40);
        return { body: body, close: closeSheet };
    }

    function listSheet(title, items, opts) {
        opts = opts || {};
        sheet(title, function (body, close) {
            var search = null;
            var list = h('div', 'nz-ed-list');
            function paint(filter) {
                list.innerHTML = '';
                var shown = 0;
                items.forEach(function (it) {
                    if (filter && (it.label + ' ' + (it.hint || '')).toLowerCase().indexOf(filter) < 0) return;
                    shown++;
                    var btn = h('button', 'nz-ed-li');
                    btn.type = 'button';
                    btn.innerHTML = '<span class="lb">' + esc(it.label) + '</span>' +
                        (it.hint ? '<span class="hi">' + esc(it.hint) + '</span>' : '');
                    btn.addEventListener('click', function () {
                        close();
                        try { it.run(); } catch (e) { toast('Gagal: ' + e.message, true); }
                    });
                    list.appendChild(btn);
                });
                if (!shown) list.appendChild(h('div', 'nz-ed-empty', 'Gak ada yang cocok.'));
            }
            if (opts.filter) {
                search = h('input', 'nz-ed-input');
                search.type = 'search';
                search.placeholder = opts.placeholder || 'Saring…';
                search.addEventListener('input', function () { paint(search.value.trim().toLowerCase()); });
                body.appendChild(search);
            }
            body.appendChild(list);
            paint('');
        });
    }

    /* ---------------------------------------------------------- monaco ----- */

    function hookMonaco() {
        var m = window.monaco;
        if (!m || !m.editor || m.editor.__nzHooked) return;
        m.editor.__nzHooked = true;
        window.__nzMonacoEditors = window.__nzMonacoEditors || [];
        var create = m.editor.create;
        m.editor.create = function () {
            var ed = create.apply(m.editor, arguments);
            try { window.__nzMonacoEditors.push(ed); } catch (e) { /* diem */ }
            return ed;
        };
    }

    function findMonacoEditor(dom) {
        var m = window.monaco;
        if (!m || !m.editor) return null;
        var pool = [];
        try { if (m.editor.getEditors) pool = m.editor.getEditors() || []; } catch (e) { pool = []; }
        if (window.__nzMonacoEditors) {
            for (var i = 0; i < window.__nzMonacoEditors.length; i++) {
                if (pool.indexOf(window.__nzMonacoEditors[i]) < 0) pool.push(window.__nzMonacoEditors[i]);
            }
        }
        for (var j = 0; j < pool.length; j++) {
            var ed = pool[j];
            if (!ed || !ed.getModel) continue;
            var node = null;
            try { node = ed.getDomNode(); } catch (e) { node = null; }
            if (!node || !document.contains(node)) continue;
            if (!dom || node === dom || node.contains(dom) || dom.contains(node)) return ed;
        }
        return null;
    }

    function makeMonaco(monaco, ed) {
        var api = {
            kind: 'Monaco',
            ed: ed,
            monaco: monaco,
            _off: [],
            sameAs: function (other) { return other && other.kind === 'Monaco' && other.ed === ed; },
            getText: function () { var m = ed.getModel(); return m ? m.getValue() : ''; },
            sel: function () {
                var m = ed.getModel(), s = ed.getSelection();
                if (!m || !s) return { from: 0, to: 0 };
                var a = m.getOffsetAt(s.getStartPosition());
                var b = m.getOffsetAt(s.getEndPosition());
                return { from: Math.min(a, b), to: Math.max(a, b) };
            },
            replace: function (from, to, text) {
                var m = ed.getModel();
                if (!m) return;
                var a = m.getPositionAt(from), b = m.getPositionAt(to);
                ed.pushUndoStop();
                ed.executeEdits('nusantara', [{
                    range: new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column),
                    text: text,
                    forceMoveMarkers: true
                }]);
                ed.pushUndoStop();
            },
            setText: function (text) {
                var m = ed.getModel();
                if (!m) return;
                api.replace(0, m.getValueLength(), text);
            },
            cursor: function () {
                var p = ed.getPosition(), m = ed.getModel();
                return { line: p ? p.lineNumber : 1, col: p ? p.column : 1, len: m ? m.getValueLength() : 0 };
            },
            lineCount: function () { var m = ed.getModel(); return m ? m.getLineCount() : 1; },
            select: function (from, to) {
                var m = ed.getModel();
                if (!m) return;
                var a = m.getPositionAt(from), b = m.getPositionAt(to);
                var range = new monaco.Range(a.lineNumber, a.column, b.lineNumber, b.column);
                ed.setSelection(range);
                ed.revealRangeInCenter(range);
            },
            gotoLine: function (n) {
                var total = api.lineCount();
                n = clamp(n || 1, 1, total);
                ed.setPosition({ lineNumber: n, column: 1 });
                ed.revealLineInCenter(n);
                ed.focus();
            },
            undo: function () { ed.trigger('nusantara', 'undo', null); },
            redo: function () { ed.trigger('nusantara', 'redo', null); },
            action: function (id) {
                try {
                    var act = ed.getAction ? ed.getAction(id) : null;
                    if (act && act.run) { act.run(); return true; }
                    ed.trigger('nusantara', id, null);
                    return true;
                } catch (e) { return false; }
            },
            wrap: function (onOff) { ed.updateOptions({ wordWrap: onOff ? 'on' : 'off' }); },
            minimap: function (onOff) { ed.updateOptions({ minimap: { enabled: !!onOff } }); },
            font: function (px) { ed.updateOptions({ fontSize: px }); },
            focus: function () { ed.focus(); },
            onChange: function (cb) {
                var d = ed.onDidChangeModelContent(cb);
                return function () { try { d.dispose(); } catch (e) { /* diem */ } };
            },
            onCursor: function (cb) {
                var d = ed.onDidChangeCursorSelection(cb);
                return function () { try { d.dispose(); } catch (e) { /* diem */ } };
            },
            destroy: function () { S.off.forEach(function (fn) { try { fn(); } catch (e) { /* diem */ } }); S.off = []; }
        };
        return api;
    }

    /* ------------------------------------------------------ codemirror ----- */

    function cmViewFromDom(dom) {
        try {
            var content = dom.querySelector('.cm-content');
            var tile = (content && content.cmTile) || dom.cmTile;
            var view = tile && tile.root && tile.root.view;
            if (view && view.state && view.state.doc) return view;
            if (content && content.cmTile && content.cmTile.root && content.cmTile.root.view) {
                return content.cmTile.root.view;
            }
        } catch (e) { /* diem */ }
        return null;
    }

    function synthKey(dom, key, code, keyCode, mods) {
        var ev = new KeyboardEvent('keydown', {
            key: key, code: code, keyCode: keyCode, which: keyCode,
            bubbles: true, cancelable: true,
            ctrlKey: !!(mods && mods.ctrl), metaKey: !!(mods && mods.meta),
            shiftKey: !!(mods && mods.shift), altKey: !!(mods && mods.alt)
        });
        (dom || document.body).dispatchEvent(ev);
    }

    function makeCm(view) {
        var isMac = /Mac|iPod|iPhone|iPad/.test(navigator.platform || '');
        var mods = { ctrl: !isMac, meta: isMac };
        var api = {
            kind: 'CodeMirror',
            view: view,
            sameAs: function (other) { return other && other.kind === 'CodeMirror' && other.view === view; },
            getText: function () { return view.state.doc.toString(); },
            sel: function () {
                var r = view.state.selection.main;
                return { from: Math.min(r.from, r.to), to: Math.max(r.from, r.to) };
            },
            replace: function (from, to, text) {
                view.dispatch({ changes: { from: from, to: to, insert: text } });
            },
            setText: function (text) {
                view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
            },
            cursor: function () {
                var head = view.state.selection.main.head;
                var line = view.state.doc.lineAt(head);
                return { line: line.number, col: head - line.from + 1, len: view.state.doc.length };
            },
            lineCount: function () { return view.state.doc.lines; },
            select: function (from, to) {
                view.dispatch({ selection: { anchor: from, head: to }, scrollIntoView: true });
                view.focus();
            },
            gotoLine: function (n) {
                n = clamp(n || 1, 1, view.state.doc.lines);
                var line = view.state.doc.line(n);
                view.dispatch({ selection: { anchor: line.from }, scrollIntoView: true });
                view.focus();
            },
            undo: function () { synthKey(view.contentDOM, 'z', 'KeyZ', 90, mods); },
            redo: function () { synthKey(view.contentDOM, 'y', 'KeyY', 89, mods); },
            action: function (id) {
                if (id === 'editor.action.commentLine' || id === 'editor.action.blockComment') {
                    return commentLines(api);
                }
                if (id === 'editor.action.formatDocument') return false;
                if (id === 'editor.action.copyLinesDownAction') return lineOp(api, 'dup');
                if (id === 'editor.action.deleteLines') return lineOp(api, 'del');
                if (id === 'editor.action.moveLinesUpAction') return lineOp(api, 'up');
                if (id === 'editor.action.moveLinesDownAction') return lineOp(api, 'down');
                return false;
            },
            wrap: function () {},
            minimap: function () {},
            font: function (px) { view.dom.style.setProperty('--nz-cm-font', px + 'px'); },
            focus: function () { view.focus(); },
            onChange: function (cb) {
                var mo = new MutationObserver(function () { cb(); });
                mo.observe(view.contentDOM, { childList: true, subtree: true, characterData: true });
                var off = on(view.dom, 'keyup', cb);
                return function () { mo.disconnect(); off(); };
            },
            onCursor: function (cb) {
                var off = on(document, 'selectionchange', function () {
                    if (view.hasFocus) cb();
                });
                return off;
            },
            destroy: function () {},
            hasFormatter: false
        };
        return api;
    }

    function buildAdapter(dom) {
        if (!dom) return null;
        if (dom.classList.contains('monaco-editor')) {
            var ed = findMonacoEditor(dom);
            if (!ed || !window.monaco) return null;
            var a = makeMonaco(window.monaco, ed);
            a.hasFormatter = true;
            return a;
        }
        if (dom.classList.contains('cm-editor')) {
            var view = cmViewFromDom(dom);
            if (!view) return null;
            return makeCm(view);
        }
        return null;
    }

    /* --------------------------------------------------------- teks ops ---- */

    function lineOp(ad, mode) {
        var text = ad.getText();
        var lines = text.split('\n');
        var cur = ad.cursor().line - 1;
        if (mode === 'dup') {
            lines.splice(cur + 1, 0, lines[cur]);
        } else if (mode === 'del') {
            if (lines.length <= 1) { ad.setText(''); return true; }
            lines.splice(cur, 1);
        } else if (mode === 'up' && cur > 0) {
            var t = lines[cur]; lines[cur] = lines[cur - 1]; lines[cur - 1] = t;
        } else if (mode === 'down' && cur + 1 < lines.length) {
            var t2 = lines[cur]; lines[cur] = lines[cur + 1]; lines[cur + 1] = t2;
        } else {
            return false;
        }
        ad.setText(lines.join('\n'));
        ad.gotoLine(mode === 'up' ? cur : (mode === 'down' ? cur + 2 : cur + 1));
        return true;
    }

    function commentLines(ad) {
        var text = ad.getText();
        var lines = text.split('\n');
        var sel = ad.sel();
        var startLine = text.slice(0, sel.from).split('\n').length;
        var endLine = text.slice(0, sel.to).split('\n').length;
        var sample = (lines[startLine - 1] || '').trim();
        var prefix = '// ';
        if (/^<!--/.test(sample)) prefix = '<!-- ';
        else if (/^#/.test(sample)) prefix = '# ';
        else if (/^--/.test(sample)) prefix = '-- ';
        else if (/^;/.test(sample)) prefix = '; ';
        var allCommented = true;
        for (var i = startLine - 1; i <= endLine - 1 && i < lines.length; i++) {
            if (lines[i].trim() && lines[i].trim().indexOf(prefix.trim()) !== 0) { allCommented = false; break; }
        }
        for (var j = startLine - 1; j <= endLine - 1 && j < lines.length; j++) {
            if (!lines[j].trim()) continue;
            if (allCommented) {
                var idx = lines[j].indexOf(prefix.trim());
                if (idx >= 0) lines[j] = lines[j].slice(0, idx) + lines[j].slice(idx + prefix.trim().length + 1);
            } else {
                var indent = lines[j].match(/^\s*/)[0];
                lines[j] = indent + prefix + lines[j].slice(indent.length);
            }
        }
        ad.setText(lines.join('\n'));
        return true;
    }

    function transformRun(ad, fn, label) {
        ad = ad || S.adapter;
        if (!ad) return;
        var sel = ad.sel();
        var text = ad.getText();
        try {
            if (sel.to > sel.from) {
                var part = text.slice(sel.from, sel.to);
                var out = fn(part, true);
                if (out === part) { toast('Gak ada yang berubah'); return; }
                ad.replace(sel.from, sel.to, out);
                toast(label + ' · pilihan ' + part.length + ' karakter');
            } else {
                var whole = fn(text, false);
                if (whole === text) { toast('Gak ada yang berubah'); return; }
                ad.setText(whole);
                toast(label + ' · seluruh berkas');
            }
        } catch (e) {
            toast('Gagal: ' + e.message, true);
            return;
        }
        ad.focus();
    }

    function sortLines(ad, mode) {
        transformRun(ad, function (text) {
            var trailing = /\n$/.test(text);
            var lines = text.replace(/\n$/, '').split('\n');
            var cmp;
            if (mode === 'az' || mode === 'za') {
                cmp = function (a, b) { return a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }); };
            } else if (mode === 'num-asc' || mode === 'num-desc') {
                cmp = function (a, b) { return (parseFloat(a.replace(/[^\d.-]/g, '')) || 0) - (parseFloat(b.replace(/[^\d.-]/g, '')) || 0); };
            } else if (mode === 'len-asc' || mode === 'len-desc') {
                cmp = function (a, b) { return a.length - b.length; };
            }
            lines.sort(cmp);
            if (mode === 'za' || mode === 'num-desc' || mode === 'len-desc') lines.reverse();
            return lines.join('\n') + (trailing ? '\n' : '');
        }, mode === 'az' ? 'Urut A–Z' : mode === 'za' ? 'Urut Z–A' :
            mode === 'num-asc' ? 'Urut angka naik' : mode === 'num-desc' ? 'Urut angka turun' :
            mode === 'len-asc' ? 'Urut panjang naik' : 'Urut panjang turun');
    }

    function caseRun(ad, mode) {
        transformRun(ad, function (text) {
            if (mode === 'upper') return text.toUpperCase();
            if (mode === 'lower') return text.toLowerCase();
            if (mode === 'title') {
                return text.replace(/\w\S*/g, function (w) {
                    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
                });
            }
            if (mode === 'snake') {
                return text.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[\s-]+/g, '_').toLowerCase();
            }
            if (mode === 'kebab') {
                return text.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_]+/g, '-').toLowerCase();
            }
            if (mode === 'camel') {
                return text.toLowerCase().replace(/[_\-\s]+(.)/g, function (m, c) { return c.toUpperCase(); });
            }
            return text;
        }, mode === 'upper' ? 'HURUF BESAR' : mode === 'lower' ? 'huruf kecil' :
            mode === 'title' ? 'Title Case' : mode === 'snake' ? 'snake_case' :
            mode === 'kebab' ? 'kebab-case' : 'camelCase');
    }

    function trimRun(ad) {
        transformRun(ad, function (text) {
            return text.split('\n').map(function (l) { return l.replace(/[ \t]+$/, ''); }).join('\n');
        }, 'Trim spasi kanan');
    }

    function indentRun(ad, dir) {
        transformRun(ad, function (text) {
            var lines = text.split('\n');
            return lines.map(function (l) {
                if (!l.length) return l;
                if (dir > 0) return '    ' + l;
                return l.replace(/^(\t| {1,4})/, '');
            }).join('\n');
        }, dir > 0 ? 'Indent 4 spasi' : 'Outdent');
    }

    function dedupeRun(ad) {
        transformRun(ad, function (text) {
            var seen = {}, out = [];
            text.split('\n').forEach(function (l) {
                if (seen[l]) return;
                seen[l] = 1;
                out.push(l);
            });
            return out.join('\n');
        }, 'Hapus baris dobel');
    }

    function emptyLinesRun(ad) {
        transformRun(ad, function (text) {
            return text.split('\n').filter(function (l) { return l.trim().length > 0; }).join('\n');
        }, 'Hapus baris kosong');
    }

    function reverseRun(ad) {
        transformRun(ad, function (text) {
            var trailing = /\n$/.test(text);
            var lines = text.replace(/\n$/, '').split('\n').reverse();
            return lines.join('\n') + (trailing ? '\n' : '');
        }, 'Balik urutan baris');
    }

    function numberRun(ad) {
        transformRun(ad, function (text) {
            return text.split('\n').map(function (l, i) {
                return (i + 1) + '. ' + l;
            }).join('\n');
        }, 'Kasih nomor baris');
    }

    function joinRun(ad) {
        transformRun(ad, function (text) {
            return text.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).join(' ');
        }, 'Gabung jadi satu baris');
    }

    function b64Run(ad, dir) {
        transformRun(ad, function (text) {
            if (dir > 0) return btoa(unescape(encodeURIComponent(text)));
            return decodeURIComponent(escape(atob(text.replace(/\s+/g, ''))));
        }, dir > 0 ? 'Base64 encode' : 'Base64 decode');
    }

    function urlRun(ad, dir) {
        transformRun(ad, function (text) {
            return dir > 0 ? encodeURIComponent(text) : decodeURIComponent(text);
        }, dir > 0 ? 'URL encode' : 'URL decode');
    }

    function htmlRun(ad, dir) {
        transformRun(ad, function (text) {
            if (dir > 0) {
                return text.replace(/[&<>"']/g, function (c) {
                    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
                });
            }
            var ta = document.createElement('textarea');
            ta.innerHTML = text;
            return ta.value;
        }, dir > 0 ? 'HTML escape' : 'HTML unescape');
    }

    function jsonRun(ad, dir) {
        transformRun(ad, function (text) {
            if (dir > 0) return JSON.stringify(text).slice(1, -1);
            return JSON.parse('"' + text.replace(/"/g, '\\"') + '"');
        }, dir > 0 ? 'Escape JSON string' : 'Unescape JSON string');
    }

    /* ------------------------------------------------------------ cari ----- */

    function buildMatches(text) {
        var f = S.find;
        if (!f.q) return { list: [], error: '' };
        var pat = f.regex ? f.q : f.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (f.word) pat = '\\b(?:' + pat + ')\\b';
        var re;
        try {
            re = new RegExp(pat, 'g' + (f.cs ? '' : 'i'));
        } catch (e) {
            return { list: [], error: e.message };
        }
        var list = [], m, guard = 0;
        while ((m = re.exec(text))) {
            list.push({ from: m.index, to: m.index + m[0].length, text: m[0] });
            if (!m[0].length) re.lastIndex++;
            if (++guard > 50000) break;
        }
        return { list: list, error: '' };
    }

    function refreshFind(silent) {
        if (!S.adapter) return [];
        var res = buildMatches(S.adapter.getText());
        S.find.list = res.list;
        S.find.error = res.error;
        if (S.countEl) {
            if (res.error) S.countEl.textContent = 'regex error';
            else if (!S.find.q) S.countEl.textContent = '';
            else if (!res.list.length) S.countEl.textContent = '0 hasil';
            else if (S.find.idx < 0) S.countEl.textContent = res.list.length + ' hasil';
            else S.countEl.textContent = Math.min(S.find.idx + 1, res.list.length) + '/' + res.list.length;
            S.countEl.classList.toggle('bad', !!res.error);
        }
        if (res.error && !silent) toast('Regex salah: ' + res.error, true);
        return res.list;
    }

    function findStep(dir) {
        var list = refreshFind(true);
        if (!list.length) { toast('Gak ketemu', true); return; }
        var idx = S.find.idx;
        if (idx < 0) idx = dir > 0 ? 0 : list.length - 1;
        else idx = (idx + dir + list.length) % list.length;
        S.find.idx = idx;
        S.adapter.select(list[idx].from, list[idx].to);
        setTimeout(function () { refreshFind(true); }, 0);
    }

    function replacementFor(match) {
        var f = S.find;
        if (!f.regex) return f.r;
        try {
            var pat = f.word ? '\\b(?:' + f.q + ')\\b' : f.q;
            var re = new RegExp(pat, f.cs ? '' : 'i');
            return match.text.replace(re, f.r);
        } catch (e) {
            return f.r;
        }
    }

    function replaceOne() {
        var list = refreshFind(true);
        if (!list.length) { toast('Gak ada yang bisa diganti', true); return; }
        var idx = clamp(S.find.idx < 0 ? 0 : S.find.idx, 0, list.length - 1);
        var m = list[idx];
        S.adapter.replace(m.from, m.to, replacementFor(m));
        S.find.idx = Math.min(idx, Math.max(0, list.length - 1));
        refreshFind(true);
        toast('1 diganti');
    }

    function replaceAll() {
        var f = S.find;
        if (!f.q) return;
        var ad = S.adapter;
        var text = ad.getText();
        var res = buildMatches(text);
        if (res.error) { toast('Regex salah: ' + res.error, true); return; }
        if (!res.list.length) { toast('Gak ada yang cocok', true); return; }
        var out;
        if (f.regex) {
            var pat = f.word ? '\\b(?:' + f.q + ')\\b' : f.q;
            try {
                out = text.replace(new RegExp(pat, 'g' + (f.cs ? '' : 'i')), f.r);
            } catch (e) {
                toast('Gagal ganti: ' + e.message, true);
                return;
            }
        } else {
            var esc2 = function (v) { return v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
            out = text.replace(new RegExp(esc2(f.q), 'g' + (f.cs ? '' : 'i')), f.r.replace(/\$/g, '$$$$'));
        }
        ad.setText(out);
        S.find.idx = -1;
        refreshFind(true);
        toast(res.list.length + ' kemunculan diganti');
    }

    /* ---------------------------------------------------------- outline ---- */

    function outlineItems(text) {
        var lines = text.split('\n');
        var out = [];
        var matchers = [
            { kind: 'class', re: /^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z0-9_$]+)/ },
            { kind: 'fn', re: /^\s*(?:export\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z0-9_$]+)/ },
            { kind: 'fn', re: /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z0-9_$]+)\s*=>/ },
            { kind: 'fn', re: /^\s*(?:public|private|protected|static|async|get|set|\s)*\s*([A-Za-z0-9_$]+)\s*\([^;]*\)\s*(?::\s*[^{]+)?\{\s*$/ },
            { kind: 'fn', re: /^\s*(?:def|func|fn)\s+([A-Za-z0-9_$]+)/ },
            { kind: 'fn', re: /^\s*(?:public\s+|private\s+|protected\s+)?function\s+([A-Za-z0-9_]+)/ },
            { kind: 'key', re: /^\s*"([^"]{2,60})"\s*:/ },
            { kind: 'head', re: /^\s{0,3}(#{1,6})\s+(.+?)\s*$/ },
            { kind: 'css', re: /^([.#][A-Za-z0-9_-][^{,]{0,60})\s*\{/ }
        ];
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            if (!line.trim() || line.length > 300) continue;
            for (var k = 0; k < matchers.length; k++) {
                var m = matchers[k].re.exec(line);
                if (!m) continue;
                var name = matchers[k].kind === 'head' ? m[2] : m[1];
                if (!name) continue;
                out.push({ line: i + 1, name: name.trim(), kind: matchers[k].kind });
                break;
            }
            if (out.length > 500) break;
        }
        return out;
    }

    function openOutline() {
        var items = outlineItems(S.adapter.getText());
        if (!items.length) { toast('Gak ada simbol yang kebaca'); return; }
        listSheet('Outline berkas (' + items.length + ')', items.map(function (it) {
            return {
                label: it.name,
                hint: 'baris ' + it.line + (it.kind === 'class' ? ' · class' : it.kind === 'head' ? ' · judul' : ''),
                run: function () { S.adapter.gotoLine(it.line); }
            };
        }), { filter: true, placeholder: 'Cari simbol…' });
    }

    /* ------------------------------------------------------------- diff ---- */

    function diffLines(a, b) {
        var A = a.split('\n'), B = b.split('\n');
        if (A.length * B.length > 1200000) {
            var rows = [];
            var n = Math.max(A.length, B.length);
            for (var i = 0; i < n && rows.length < 1500; i++) {
                if (A[i] === B[i]) rows.push({ t: ' ', s: A[i] });
                else {
                    if (A[i] !== undefined) rows.push({ t: '-', s: A[i] });
                    if (B[i] !== undefined) rows.push({ t: '+', s: B[i] });
                }
            }
            return rows;
        }
        var dp = [], i2, j2;
        for (i2 = 0; i2 <= A.length; i2++) dp.push(new Array(B.length + 1).fill(0));
        for (i2 = A.length - 1; i2 >= 0; i2--) {
            for (j2 = B.length - 1; j2 >= 0; j2--) {
                dp[i2][j2] = A[i2] === B[j2] ? dp[i2 + 1][j2 + 1] + 1 : Math.max(dp[i2 + 1][j2], dp[i2][j2 + 1]);
            }
        }
        var rows2 = [], x = 0, y = 0;
        while (x < A.length && y < B.length) {
            if (A[x] === B[y]) { rows2.push({ t: ' ', s: A[x] }); x++; y++; }
            else if (dp[x + 1][y] >= dp[x][y + 1]) { rows2.push({ t: '-', s: A[x] }); x++; }
            else { rows2.push({ t: '+', s: B[y] }); y++; }
        }
        while (x < A.length) { rows2.push({ t: '-', s: A[x++] }); }
        while (y < B.length) { rows2.push({ t: '+', s: B[y++] }); }
        return rows2;
    }

    function openDiff() {
        var before = S.initial;
        var after = S.adapter.getText();
        if (before === after) { toast('Belum ada perubahan'); return; }
        var rows = diffLines(before, after);
        var add = 0, del = 0;
        rows.forEach(function (r) { if (r.t === '+') add++; if (r.t === '-') del++; });
        sheet('Bandingkan · +' + add + ' / −' + del, function (body) {
            var wrap = h('div', 'nz-ed-diff');
            var shown = 0;
            rows.forEach(function (r) {
                if (r.t === ' ' && shown > 400) return;
                if (shown > 1500) return;
                var row = h('div', 'nz-ed-drow' + (r.t === '+' ? ' add' : r.t === '-' ? ' del' : ''));
                row.textContent = r.t + ' ' + r.s;
                wrap.appendChild(row);
                shown++;
            });
            if (shown < rows.length) wrap.appendChild(h('div', 'nz-ed-empty', '…' + (rows.length - shown) + ' baris lagi gak ditampilin'));
            body.appendChild(wrap);
        });
    }

    /* ---------------------------------------------------------- alat lain -- */

    function toolsSheet() {
        listSheet('Alat teks', [
            { label: 'HURUF BESAR', hint: 'pilihan / seluruh berkas', run: function () { caseRun(S.adapter, 'upper'); } },
            { label: 'huruf kecil', run: function () { caseRun(S.adapter, 'lower'); } },
            { label: 'Title Case', run: function () { caseRun(S.adapter, 'title'); } },
            { label: 'snake_case', run: function () { caseRun(S.adapter, 'snake'); } },
            { label: 'kebab-case', run: function () { caseRun(S.adapter, 'kebab'); } },
            { label: 'camelCase', run: function () { caseRun(S.adapter, 'camel'); } },
            { label: 'Trim spasi kanan', hint: 'buang spasi di ujung baris', run: function () { trimRun(S.adapter); } },
            { label: 'Indent 4 spasi', run: function () { indentRun(S.adapter, 1); } },
            { label: 'Outdent', run: function () { indentRun(S.adapter, -1); } },
            { label: 'Urut A–Z', run: function () { sortLines(S.adapter, 'az'); } },
            { label: 'Urut Z–A', run: function () { sortLines(S.adapter, 'za'); } },
            { label: 'Urut angka naik', run: function () { sortLines(S.adapter, 'num-asc'); } },
            { label: 'Urut angka turun', run: function () { sortLines(S.adapter, 'num-desc'); } },
            { label: 'Urut panjang naik', run: function () { sortLines(S.adapter, 'len-asc'); } },
            { label: 'Urut panjang turun', run: function () { sortLines(S.adapter, 'len-desc'); } },
            { label: 'Hapus baris dobel', run: function () { dedupeRun(S.adapter); } },
            { label: 'Hapus baris kosong', run: function () { emptyLinesRun(S.adapter); } },
            { label: 'Balik urutan baris', run: function () { reverseRun(S.adapter); } },
            { label: 'Kasih nomor baris', run: function () { numberRun(S.adapter); } },
            { label: 'Gabung jadi satu baris', run: function () { joinRun(S.adapter); } },
            { label: 'Base64 encode', run: function () { b64Run(S.adapter, 1); } },
            { label: 'Base64 decode', run: function () { b64Run(S.adapter, -1); } },
            { label: 'URL encode', run: function () { urlRun(S.adapter, 1); } },
            { label: 'URL decode', run: function () { urlRun(S.adapter, -1); } },
            { label: 'HTML escape', run: function () { htmlRun(S.adapter, 1); } },
            { label: 'HTML unescape', run: function () { htmlRun(S.adapter, -1); } },
            { label: 'Escape JSON string', run: function () { jsonRun(S.adapter, 1); } },
            { label: 'Unescape JSON string', run: function () { jsonRun(S.adapter, -1); } }
        ], { filter: true, placeholder: 'Cari alat…' });
    }

    function formatDoc() {
        if (!S.adapter.action('editor.action.formatDocument')) {
            toast('Editor ini belum punya formatter', true);
            return;
        }
        if (S.adapter.kind === 'Monaco') toast('Format dijalankan');
        setTimeout(updateStatus, 150);
    }

    function gotoLinePrompt() {
        sheet('Lompat ke baris', function (body, close) {
            var input = h('input', 'nz-ed-input');
            input.type = 'number';
            input.min = '1';
            input.placeholder = 'Nomor baris (1–' + S.adapter.lineCount() + ')';
            var row = h('div', 'nz-ed-row');
            var go = h('button', 'nz-ed-primary', 'Lompat');
            go.type = 'button';
            go.addEventListener('click', function () {
                var n = parseInt(input.value, 10);
                if (!n || n < 1) { toast('Isi nomor baris dulu', true); return; }
                close();
                S.adapter.gotoLine(n);
            });
            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') go.click();
            });
            row.appendChild(go);
            body.appendChild(input);
            body.appendChild(row);
        });
    }

    function currentFileName() {
        var hash = (location.hash || '').replace(/^#\/?/, '');
        var name = hash.split('/').filter(Boolean).pop() || 'berkas.txt';
        return name;
    }

    function downloadFile() {
        var blob = new Blob([S.adapter.getText()], { type: 'text/plain;charset=utf-8' });
        var a = h('a');
        a.href = URL.createObjectURL(blob);
        a.download = currentFileName();
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
            URL.revokeObjectURL(a.href);
            if (a.parentNode) a.parentNode.removeChild(a);
        }, 400);
        toast('Diunduh: ' + a.download);
    }

    function copyAll() {
        var text = S.adapter.getText();
        var done = function () { toast('Semua isi disalin (' + bytes(text.length) + ')'); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, function () { toast('Gagal akses clipboard', true); });
            return;
        }
        var ta = h('textarea', 'nz-ed-hidden');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { toast('Gagal salin', true); }
        document.body.removeChild(ta);
    }

    function nativeSave() {
        var btn = [].slice.call(document.querySelectorAll('button')).filter(function (b) {
            return /^\s*(save content|simpan konten|create file|buat berkas)/i.test(b.textContent || '');
        })[0];
        if (btn && !btn.disabled) {
            btn.click();
            toast('Disimpan');
            setTimeout(function () { if (S.adapter) S.initial = S.adapter.getText(); }, 1400);
            return;
        }
        toast('Tombol simpan bawaan gak ketemu', true);
    }

    /* ---------------------------------------------------------- toolbar ---- */

    function mkBtn(label, title, fn, cls) {
        var b = h('button', 'nz-ed-btn' + (cls ? ' ' + cls : ''), label);
        b.type = 'button';
        if (title) b.title = title;
        b.addEventListener('click', function (e) {
            e.preventDefault();
            if (!S.adapter) return;
            fn();
        });
        return b;
    }

    function buildFindBar() {
        var wrap = h('div', 'nz-ed-find');
        var q = h('input', 'nz-ed-input');
        q.type = 'text';
        q.placeholder = 'Cari…';
        q.value = S.find.q;
        q.setAttribute('aria-label', 'Kata kunci');
        var r = h('input', 'nz-ed-input');
        r.type = 'text';
        r.placeholder = 'Ganti dengan…';
        r.value = S.find.r;
        r.setAttribute('aria-label', 'Teks pengganti');

        var optRegex = h('label', 'nz-ed-opt');
        var cbRegex = h('input');
        cbRegex.type = 'checkbox';
        cbRegex.checked = S.find.regex;
        optRegex.appendChild(cbRegex);
        optRegex.appendChild(document.createTextNode(' regex'));

        var optCase = h('label', 'nz-ed-opt');
        var cbCase = h('input');
        cbCase.type = 'checkbox';
        cbCase.checked = S.find.cs;
        optCase.appendChild(cbCase);
        optCase.appendChild(document.createTextNode(' Aa'));

        var optWord = h('label', 'nz-ed-opt');
        var cbWord = h('input');
        cbWord.type = 'checkbox';
        cbWord.checked = S.find.word;
        optWord.appendChild(cbWord);
        optWord.appendChild(document.createTextNode(' kata'));

        S.countEl = h('span', 'nz-ed-count');

        var prev = mkBtn('\u2191', 'Sebelumnya (Shift+Enter)', function () { findStep(-1); });
        var next = mkBtn('\u2193', 'Berikutnya (Enter)', function () { findStep(1); });
        var one = mkBtn('Ganti', 'Ganti satu', replaceOne, 'accent');
        var all = mkBtn('Ganti semua', 'Ganti seluruh kemunculan', replaceAll, 'accent');
        var closeBtn = mkBtn('\u00d7', 'Tutup', function () { wrap.hidden = true; if (S.adapter) S.adapter.focus(); });

        function sync() {
            S.find.q = q.value;
            S.find.r = r.value;
            S.find.regex = cbRegex.checked;
            S.find.cs = cbCase.checked;
            S.find.word = cbWord.checked;
            S.find.idx = -1;
            refreshFind(true);
        }

        q.addEventListener('input', sync);
        r.addEventListener('input', function () { S.find.r = r.value; });
        q.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); findStep(e.shiftKey ? -1 : 1); }
        });
        r.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') { e.preventDefault(); replaceOne(); }
        });
        cbRegex.addEventListener('change', sync);
        cbCase.addEventListener('change', sync);
        cbWord.addEventListener('change', sync);
        r.addEventListener('change', function () { S.find.r = r.value; });

        var row1 = h('div', 'nz-ed-find-row');
        row1.appendChild(q);
        row1.appendChild(r);
        var row2 = h('div', 'nz-ed-find-row');
        row2.appendChild(optRegex);
        row2.appendChild(optCase);
        row2.appendChild(optWord);
        row2.appendChild(S.countEl);
        row2.appendChild(prev);
        row2.appendChild(next);
        row2.appendChild(one);
        row2.appendChild(all);
        row2.appendChild(closeBtn);

        wrap.appendChild(row1);
        wrap.appendChild(row2);
        wrap.hidden = true;
        S.findWrap = wrap;
        return wrap;
    }

    function toggleFind(force) {
        if (!S.findWrap) return;
        var show = force == null ? S.findWrap.hidden : force;
        S.findWrap.hidden = !show;
        if (show) {
            refreshFind(true);
            var q = S.findWrap.querySelector('input');
            if (q) { q.focus(); q.select(); }
        } else if (S.adapter) {
            S.adapter.focus();
        }
    }

    function buildBar(ad) {
        var bar = h('div', 'nz-ed-bar');
        var head = h('div', 'nz-ed-head');

        var brand = h('span', 'nz-ed-brand', 'Editor Nusantara');
        var kind = h('span', 'nz-ed-kind', ad.kind);
        head.appendChild(brand);
        head.appendChild(kind);

        var tools = h('div', 'nz-ed-tools');
        tools.appendChild(mkBtn('Simpan', 'Simpan berkas (Ctrl+S)', nativeSave, 'accent'));
        tools.appendChild(mkBtn('Cari & ganti', 'Cari dan ganti teks (Ctrl+Shift+F)', function () { toggleFind(true); }));
        tools.appendChild(mkBtn('Lompat baris', 'Lompat ke nomor baris', gotoLinePrompt));
        tools.appendChild(mkBtn('Palet', 'Semua perintah', toolsSheet));
        tools.appendChild(mkBtn('Outline', 'Daftar fungsi / class / judul', openOutline));
        tools.appendChild(mkBtn('Format', 'Rapikan kode (Shift+Alt+F)', formatDoc));
        tools.appendChild(mkBtn('Komentar', 'Toggle komentar baris (Ctrl+/)', function () {
            if (!S.adapter.action('editor.action.commentLine')) commentLines(S.adapter);
            setTimeout(updateStatus, 60);
        }));
        tools.appendChild(mkBtn('Duplikat', 'Duplikat baris (Shift+Alt+Down)', function () {
            S.adapter.action('editor.action.copyLinesDownAction');
            setTimeout(updateStatus, 60);
        }));
        tools.appendChild(mkBtn('Hapus baris', 'Hapus baris (Ctrl+Shift+K)', function () {
            S.adapter.action('editor.action.deleteLines');
            setTimeout(updateStatus, 60);
        }));
        tools.appendChild(mkBtn('Naik', 'Pindah baris ke atas (Alt+Up)', function () {
            S.adapter.action('editor.action.moveLinesUpAction');
            setTimeout(updateStatus, 60);
        }));
        tools.appendChild(mkBtn('Turun', 'Pindah baris ke bawah (Alt+Down)', function () {
            S.adapter.action('editor.action.moveLinesDownAction');
            setTimeout(updateStatus, 60);
        }));
        tools.appendChild(mkBtn('Urut A–Z', 'Urutkan baris', function () { sortLines(S.adapter, 'az'); }));
        tools.appendChild(mkBtn('Urut Z–A', 'Urutkan baris', function () { sortLines(S.adapter, 'za'); }));
        tools.appendChild(mkBtn('HURUF', 'Ubah ke huruf besar', function () { caseRun(S.adapter, 'upper'); }));
        tools.appendChild(mkBtn('huruf', 'Ubah ke huruf kecil', function () { caseRun(S.adapter, 'lower'); }));
        tools.appendChild(mkBtn('Trim', 'Buang spasi di ujung baris', function () { trimRun(S.adapter); }));
        if (ad.kind === 'Monaco') {
            tools.appendChild(mkBtn('Bungkus', 'Word wrap on/off', function () {
                var btn = tools.querySelector('[data-nz="wrap"]');
                var on = btn.getAttribute('aria-pressed') !== 'true';
                S.adapter.wrap(on);
                btn.setAttribute('aria-pressed', on ? 'true' : 'false');
                btn.classList.toggle('on', on);
            }, 'toggle'));
            tools.lastChild.setAttribute('data-nz', 'wrap');
            tools.lastChild.setAttribute('aria-pressed', 'true');
        }

        if (ad.kind === 'Monaco') {
            var mini = mkBtn('Minimap', 'Minimap on/off', function () {
                var on = mini.getAttribute('aria-pressed') !== 'true';
                S.adapter.minimap(on);
                mini.setAttribute('aria-pressed', on ? 'true' : 'false');
                mini.classList.toggle('on', on);
            }, 'toggle');
            mini.setAttribute('aria-pressed', 'true');
            tools.appendChild(mini);
        }

        tools.appendChild(mkBtn('A−', 'Perkecil huruf', function () {
            S.font = clamp(S.font - 1, 10, 28);
            S.adapter.font(S.font);
            try { localStorage.setItem(FONT_KEY, String(S.font)); } catch (e) { /* diem */ }
            toast('Ukuran huruf ' + S.font + 'px');
        }));
        tools.appendChild(mkBtn('A+', 'Perbesar huruf', function () {
            S.font = clamp(S.font + 1, 10, 28);
            S.adapter.font(S.font);
            try { localStorage.setItem(FONT_KEY, String(S.font)); } catch (e) { /* diem */ }
            toast('Ukuran huruf ' + S.font + 'px');
        }));
        tools.appendChild(mkBtn('Undo', 'Batal (Ctrl+Z)', function () { S.adapter.undo(); }));
        tools.appendChild(mkBtn('Redo', 'Ulangi (Ctrl+Y)', function () { S.adapter.redo(); }));
        tools.appendChild(mkBtn('Salin semua', 'Salin seluruh isi berkas', copyAll));
        tools.appendChild(mkBtn('Unduh', 'Unduh isi editor', downloadFile));
        tools.appendChild(mkBtn('Bandingkan', 'Bandingkan dengan versi awal', openDiff));

        S.statusEl = h('span', 'nz-ed-status', '');
        head.appendChild(S.statusEl);

        bar.appendChild(head);
        bar.appendChild(tools);
        bar.appendChild(buildFindBar());
        return bar;
    }

    function updateStatus() {
        if (!S.adapter || !S.statusEl) return;
        var c = S.adapter.cursor();
        var sel = S.adapter.sel();
        var text = S.adapter.getText();
        var picked = sel.to - sel.from;
        S.statusEl.textContent =
            'Baris ' + c.line + ', Kol ' + c.col +
            ' · ' + S.adapter.lineCount() + ' baris' +
            ' · ' + bytes(text.length) +
            (picked ? ' · pilih ' + picked : '');
    }

    var updateStatusLazy = debounce(updateStatus, 120);

    /* ------------------------------------------------------------ mount ---- */

    function findCard(node) {
        var cur = node;
        for (var i = 0; i < 8 && cur && cur.parentElement; i++) {
            cur = cur.parentElement;
            var cls = cur.className;
            if (typeof cls === 'string' && /rounded-none/.test(cls)) return cur;
        }
        return null;
    }

    function mountBar(ad, dom) {
        var card = findCard(dom);
        var bar = buildBar(ad);
        if (card && card.parentElement) {
            card.parentElement.insertBefore(bar, card);
        } else {
            bar.classList.add('floating');
            document.body.appendChild(bar);
        }
        S.bar = bar;

        S.off = [];
        S.off.push(ad.onChange(function () { updateStatusLazy(); if (S.findWrap && !S.findWrap.hidden) refreshFind(true); }));
        S.off.push(ad.onCursor(function () { updateStatusLazy(); }));

        S.font = parseInt(localStorage.getItem(FONT_KEY) || '14', 10) || 14;
        ad.font(S.font);
        S.initial = ad.getText();
        updateStatus();
    }

    function unmount() {
        if (S.adapter && S.adapter.destroy) { try { S.adapter.destroy(); } catch (e) { /* diem */ } }
        if (S.bar && S.bar.parentNode) S.bar.parentNode.removeChild(S.bar);
        S.bar = null;
        S.statusEl = null;
        S.countEl = null;
        S.findWrap = null;
        S.adapter = null;
        closeSheet();
    }

    function currentTarget() {
        return document.querySelector('.monaco-editor, .cm-editor');
    }

    function scan() {
        try {
            if (!/\/server\/[^/]+\/files/.test(location.pathname)) { if (S.adapter) unmount(); return; }
            hookMonaco();
            var dom = currentTarget();
            if (!dom) { if (S.adapter) unmount(); return; }
            var ad = buildAdapter(dom);
            if (!ad) return;
            if (S.adapter && S.adapter.sameAs(ad) && S.bar && document.contains(S.bar)) {
                updateStatusLazy();
                return;
            }
            if (S.adapter) unmount();
            S.adapter = ad;
            mountBar(ad, dom);
        } catch (e) {
            /* jangan ganggu editor bawaan kalau ada error */
        }
    }

    /* -------------------------------------------------------- shortcuts ---- */

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            if (S.sheetEl) { closeSheet(); e.preventDefault(); return; }
            if (S.findWrap && !S.findWrap.hidden) { toggleFind(false); e.preventDefault(); return; }
        }
        var mod = e.ctrlKey || e.metaKey;
        if (mod && e.shiftKey && (e.key === 'F' || e.key === 'f')) {
            if (!S.adapter) return;
            e.preventDefault();
            toggleFind(S.findWrap && S.findWrap.hidden);
        }
    }, true);

    // Editor cuma ada di /server/<id>/files. Dulu observer-nya nempel di
    // documentElement dan nyala di SEMUA halaman + interval 900ms, jadi
    // tiap panel apa pun ikut kerja terus. Sekarang cuma di rute yang perlu.
    function editorRoute() {
        return /\/server\/[^/]+\/files/.test(location.pathname);
    }
    var lastEditorPath = location.pathname;
    window.setInterval(function () {
        if (location.pathname === lastEditorPath) return;
        lastEditorPath = location.pathname;
        if (editorRoute()) { setTimeout(scan, 200); setTimeout(scan, 900); }
        else if (S.adapter) scan();
    }, 800);

    if (editorRoute()) {
        var mo = new MutationObserver(function () {
            if (!S.adapter) scan();
        });
        try { mo.observe(document.documentElement, { childList: true, subtree: true }); } catch (e) { /* diem */ }
        setTimeout(scan, 400);
    }
})();
