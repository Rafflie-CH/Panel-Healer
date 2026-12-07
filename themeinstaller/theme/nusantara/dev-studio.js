/* ==========================================================================
   NUSANTARA · Dev Studio
   Editor berkas + AI agent dengan provider sendiri (OpenAI compatible).
   ========================================================================== */
(function () {
    'use strict';

    var CFG = window.NZ_DS || { servers: [], token: '', user: '', csrf: '' };
    var LS_AI = 'nz:ai-provider';
    var $ = function (id) { return document.getElementById(id); };

    var state = {
        server: null,
        dir: '/',
        tabs: [],
        active: null,
        expanded: {},
        cache: {},
        busy: false,
        view: 'edit'
    };

    var hooks = {};
    function on(ev, fn) { (hooks[ev] || (hooks[ev] = [])).push(fn); }
    function emit(ev, arg) {
        (hooks[ev] || []).forEach(function (fn) {
            try { fn(arg); } catch (e) { if (window.console) console.error('[nz]', e); }
        });
    }

    var ai = loadAI();
    var cm = null;

    /* ================= AI provider config ================= */
    function loadAI() {
        try {
            return Object.assign(
                { base: '', key: '', model: '', temp: 0.3, history: [] },
                JSON.parse(localStorage.getItem(LS_AI) || '{}'),
            );
        } catch (e) {
            return { base: '', key: '', model: '', temp: 0.3, history: [] };
        }
    }
    function saveAI() {
        try {
            localStorage.setItem(LS_AI, JSON.stringify({
                base: ai.base, key: ai.key, model: ai.model, temp: ai.temp, history: ai.history.slice(-30)
            }));
        } catch (e) {}
    }

    /* ================= API ================= */
    function base() {
        return '/api/client/servers/' + state.server + '/files';
    }

    function api(path, opts) {
        opts = opts || {};
        opts.headers = Object.assign({
            Authorization: 'Bearer ' + CFG.token,
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
        }, opts.headers || {});
        return fetch(path, opts).then(function (res) {
            if (!res.ok) {
                return res.text().then(function (text) {
                    var msg = 'HTTP ' + res.status;
                    try { var j = JSON.parse(text); msg = (j.errors && j.errors[0] && j.errors[0].detail) || j.message || msg; } catch (e) {}
                    throw new Error(msg);
                });
            }
            return res;
        });
    }

    function normalizeEntry(entry) {
        var a = entry.attributes || entry;
        return {
            name: a.name,
            type: a.is_file === false || a.type === 'directory' ? 'directory' : 'file',
            size: a.size,
            mimetype: a.mimetype,
            mode: a.mode,
            mode_bits: a.mode_bits,
            modified_at: a.modified_at,
            is_symlink: a.is_symlink
        };
    }

    function listDir(dir) {
        return api(base() + '/list?directory=' + encodeURIComponent(dir))
            .then(function (r) { return r.json(); })
            .then(function (j) {
                var items = (j.data || []).map(normalizeEntry).filter(function (f) {
                    return f.name && f.name !== '.recycle' && f.name !== 'recycle-bin';
                });
                state.cache[dir] = items;
                return items;
            });
    }

    function readFile(path) {
        return api(base() + '/contents?file=' + encodeURIComponent(path))
            .then(function (r) { return r.text(); });
    }

    function writeFile(path, content, isNew) {
        return api(base() + '/write?file=' + encodeURIComponent(path), {
            method: isNew ? 'POST' : 'PUT',
            headers: { 'Content-Type': 'text/plain' },
            body: content
        });
    }

    function deleteEntry(dir, name) {
        return api(base() + '/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ root: dir, files: [name] })
        });
    }

    function createFolder(dir, name) {
        return api(base() + '/create-folder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ root: dir, name: name })
        });
    }

    function renameEntry(dir, from, to) {
        return api(base() + '/rename', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ root: dir, files: [{ from: from, to: to }] })
        });
    }

    /* ================= helpers ================= */
    function notice(msg, isError) {
        var el = $('ds-status-msg');
        el.textContent = msg || '';
        el.className = 'ds-status-msg' + (isError ? ' err' : '');
        clearTimeout(notice._t);
        notice._t = setTimeout(function () { el.textContent = ''; }, 4200);
    }

    function bytes(n) {
        if (!n && n !== 0) return '';
        var u = ['B', 'KB', 'MB', 'GB'];
        var i = 0;
        while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
        return (i === 0 ? n : n.toFixed(1)) + ' ' + u[i];
    }

    function modeFor(path) {
        var ext = (path.split('.').pop() || '').toLowerCase();
        if (['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx'].indexOf(ext) >= 0) return 'javascript';
        if (ext === 'json') return { name: 'javascript', json: true };
        if (['css', 'scss', 'less'].indexOf(ext) >= 0) return 'css';
        if (['html', 'htm', 'vue', 'svelte'].indexOf(ext) >= 0) return 'htmlmixed';
        if (['xml', 'svg'].indexOf(ext) >= 0) return 'xml';
        if (ext === 'php') return 'application/x-httpd-php';
        if (['yml', 'yaml'].indexOf(ext) >= 0) return 'yaml';
        if (['sh', 'bash', 'zsh', 'conf', 'env', 'properties', 'ini', 'toml'].indexOf(ext) >= 0) return 'shell';
        if (ext === 'py') return 'python';
        if (['md', 'markdown'].indexOf(ext) >= 0) return 'markdown';
        if (['java', 'c', 'cpp', 'h', 'cs', 'go', 'rs', 'kt'].indexOf(ext) >= 0) return 'text/x-csrc';
        return null;
    }

    function langLabel(path) {
        var m = modeFor(path);
        if (!m) return 'plain';
        return typeof m === 'string' ? m : 'json';
    }

    function baseName(p) { return p.split('/').filter(Boolean).pop() || '/'; }
    function dirName(p) { var parts = p.split('/').filter(Boolean); parts.pop(); return '/' + parts.join('/'); }

    /* ================= editor ================= */
    function initEditor() {
        cm = CodeMirror.fromTextArea($('ds-code'), {
            lineNumbers: true,
            mode: 'javascript',
            theme: 'material-darker',
            autoCloseBrackets: true,
            matchBrackets: true,
            styleActiveLine: true,
            indentUnit: 4,
            tabSize: 4,
            lineWrapping: false,
            foldGutter: !!(CodeMirror.foldGutter),
            gutters: CodeMirror.foldGutter ? ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'] : ['CodeMirror-linenumbers']
        });
        cm.setSize('100%', '100%');
        cm.on('change', function (_, change) {
            if (change && change.origin === 'swapDoc') return;
            var tab = activeTab();
            if (!tab) return;
            if (!tab.dirty) { tab.dirty = true; renderTabs(); }
            updateStatus();
            emit('change', tab);
        });
        cm.on('cursorActivity', updateStatus);
        cm.on('changes', updateStatus);
    }

    function activeTab() {
        for (var i = 0; i < state.tabs.length; i++) if (state.tabs[i].path === state.active) return state.tabs[i];
        return null;
    }

    function openFile(path) {
        var existing = null;
        state.tabs.forEach(function (t) { if (t.path === path) existing = t; });
        if (existing) {
            state.active = path;
            syncEditor();
            renderTabs();
            setView('edit');
            return Promise.resolve(existing);
        }
        notice('Membuka ' + path + '…');
        return readFile(path).then(function (text) {
            var doc = CodeMirror.Doc(text, modeFor(path) || 'javascript');
            var tab = { path: path, doc: doc, dirty: false, isNew: false, openedAt: Date.now() };
            state.tabs.push(tab);
            state.active = path;
            syncEditor();
            renderTabs();
            setView('edit');
            emit('open', tab);
            notice('Terbuka: ' + path);
            return tab;
        }).catch(function (e) {
            notice('Gagal membuka: ' + e.message, true);
            throw e;
        });
    }

    function syncEditor() {
        var tab = activeTab();
        if (!tab) return;
        if (tab.doc && cm.getDoc() !== tab.doc) cm.swapDoc(tab.doc);
        $('ds-empty').style.display = 'none';
        $('ds-status-path').textContent = tab.path;
        $('ds-status-mode').textContent = langLabel(tab.path);
        updateStatus();
        setTimeout(function () { cm.refresh(); }, 20);
    }

    function updateStatus() {
        var tab = activeTab();
        if (!tab) return;
        var pos = cm.getCursor();
        var sel = cm.getSelection();
        $('ds-status-pos').textContent = 'Ln ' + (pos.line + 1) + ', Col ' + (pos.ch + 1);
        var selEl = $('ds-status-sel');
        if (selEl) selEl.textContent = sel ? sel.length + ' karakter dipilih' : cm.lineCount() + ' baris';
        var eolEl = $('ds-status-eol');
        if (eolEl) eolEl.textContent = (tab.doc.lineSeparator && tab.doc.lineSeparator() === '\r\n') ? 'CRLF' : 'LF';
        var indEl = $('ds-status-indent');
        if (indEl) indEl.textContent = 'spasi ' + cm.getOption('indentUnit');
        $('ds-status-size').textContent = bytes(tab.doc.getValue().length);
    }

    function setView(view) {
        state.view = view === 'files' ? 'files' : 'edit';
        var root = document.querySelector('.ds-editor');
        if (root) root.setAttribute('data-view', state.view);
        var mgr = $('ds-manager');
        if (mgr) mgr.hidden = state.view !== 'files';
        var vf = $('ds-view-files'), ve = $('ds-view-edit');
        if (vf) { vf.classList.toggle('ds-btn-active', state.view === 'files'); vf.setAttribute('aria-pressed', String(state.view === 'files')); }
        if (ve) { ve.classList.toggle('ds-btn-active', state.view === 'edit'); ve.setAttribute('aria-pressed', String(state.view === 'edit')); }
        emit('view', state.view);
        if (state.view === 'edit') setTimeout(function () { cm.refresh(); }, 30);
        if (state.view === 'files' && window.NZFiles) window.NZFiles.reload();
    }

    function renderTabs() {
        var host = $('ds-tabs');
        host.innerHTML = state.tabs.map(function (t) {
            return '<div class="ds-tab' + (t.path === state.active ? ' active' : '') + (t.dirty ? ' dirty' : '') + '" data-path="' + t.path + '">' +
                '<span class="dot"></span><span class="nm">' + baseName(t.path) + '</span>' +
                '<button class="x" data-close="' + t.path + '" title="Tutup">×</button></div>';
        }).join('');
        host.querySelectorAll('.ds-tab').forEach(function (el) {
            el.addEventListener('click', function (e) {
                if (e.target.classList.contains('x')) return;
                state.active = el.dataset.path; syncEditor(); renderTabs();
            });
        });
        host.querySelectorAll('[data-close]').forEach(function (btn) {
            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                closeTab(btn.dataset.close);
            });
        });
    }

    function closeTab(path, force) {
        var idx = -1;
        state.tabs.forEach(function (t, i) { if (t.path === path) idx = i; });
        if (idx < 0) return;
        var target = state.tabs[idx];
        if (target && target.dirty && !force && window.NZUI) {
            window.NZUI.confirm('Tutup tab?', 'Perubahan pada ' + path + ' belum disimpan.', function () {
                closeTab(path, true);
            }, { danger: true, okText: 'Tutup' });
            return;
        }
        state.tabs.splice(idx, 1);
        if (state.active === path) {
            state.active = state.tabs.length ? state.tabs[Math.max(0, idx - 1)].path : null;
            if (state.active) syncEditor();
            else {
                state.active = null;
                $('ds-empty').style.display = 'flex';
                cm.setValue('');
                $('ds-status-path').textContent = '—';
            }
        }
        renderTabs();
    }

    function saveActive() {
        var tab = activeTab();
        if (!tab) { notice('Buka berkas dulu sebelum menyimpan', true); return; }
        notice('Menyimpan ' + tab.path + '…');
        writeFile(tab.path, tab.doc.getValue(), tab.isNew).then(function () {
            tab.isNew = false;
            tab.dirty = false;
            if (tab.doc.markClean) tab.doc.markClean();
            renderTabs();
            notice('Tersimpan: ' + tab.path);
            emit('save', tab);
            refreshDir(dirName(tab.path));
        }).catch(function (e) { notice('Gagal menyimpan: ' + e.message, true); });
    }

    /* ================= tree ================= */
    function refreshDir(dir) {
        delete state.cache[dir];
        renderTree();
    }

    function renderTree() {
        var host = $('ds-tree-list');
        $('ds-crumbs').textContent = state.dir;
        host.innerHTML = '';
        var root = document.createElement('div');
        host.appendChild(root);
        loadInto('/', root, 0);

        function loadInto(dir, parent, depth) {
            var cached = state.cache[dir];
            if (cached) { paint(dir, cached, parent, depth); return; }
            listDir(dir).then(function (items) { paint(dir, items, parent, depth); })
                .catch(function (e) { notice('Gagal memuat folder: ' + e.message, true); });
        }

        function paint(dir, items, parent, depth) {
            var list = document.createElement('div');
            list.className = depth === 0 ? '' : 'ds-children';
            items.sort(function (a, b) {
                if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
                return a.name.localeCompare(b.name);
            });
            items.forEach(function (f) {
                if (f.name === '.' || f.name === '..') return;
                var path = (dir === '/' ? '' : dir) + '/' + f.name;
                var node = document.createElement('div');
                node.className = 'ds-node' + (f.type === 'directory' ? ' dir' : '') + (path === state.active ? ' active' : '');
                node.dataset.path = path;
                node.innerHTML = '<span class="ico">' + (f.type === 'directory' ? (state.expanded[path] ? '▾' : '▸') : '·') + '</span>' +
                    '<span class="nm">' + f.name + '</span>' +
                    (f.type === 'file' ? '<span class="sz">' + bytes(f.size) + '</span>' : '');
                node.addEventListener('click', function (e) {
                    if (e.altKey) { renamePrompt(dir, f); return; }
                    if (f.type === 'directory') {
                        state.expanded[path] = !state.expanded[path];
                        renderTree();
                    } else {
                        state.dir = dir;
                        openFile(path);
                        var drawer = document.querySelector('.ds-tree');
                        if (drawer) drawer.dataset.open = 'false';
                        $('ds-crumbs').textContent = dir;
                        renderTree();
                    }
                });
                node.addEventListener('contextmenu', function (e) {
                    e.preventDefault();
                    openNodeMenu(e.clientX, e.clientY, dir, f, path);
                });
                var pressTimer = null;
                node.addEventListener('touchstart', function (e) {
                    var t = e.touches[0];
                    pressTimer = setTimeout(function () {
                        openNodeMenu(t.clientX, t.clientY, dir, f, path);
                    }, 550);
                }, { passive: true });
                ['touchend', 'touchmove', 'touchcancel'].forEach(function (ev) {
                    node.addEventListener(ev, function () { clearTimeout(pressTimer); }, { passive: true });
                });
                list.appendChild(node);
                if (f.type === 'directory' && state.expanded[path]) {
                    loadInto(path, list, depth + 1);
                }
            });
            parent.appendChild(list);
        }
    }

    function sendCommand() {
        var input = $('ds-cmd');
        var command = input.value.trim();
        if (!command) return;
        api('/api/client/servers/' + state.server + '/command', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ command: command })
        }).then(function () {
            input.value = '';
            notice('Perintah dikirim ke konsol server');
            pushMessage('assistant', 'Perintah dikirim ke konsol server:\n```\n' + command + '\n```');
        }).catch(function (e) { notice('Gagal mengirim perintah: ' + e.message, true); });
    }

    function closeNodeMenu() {
        var m = document.querySelector('.ds-menu');
        if (m) m.remove();
    }

    function openNodeMenu(x, y, dir, f, path) {
        if (window.NZFiles && window.NZFiles.openAt) { window.NZFiles.openAt(dir, f.name, x, y); return; }
        closeNodeMenu();
        var m = document.createElement('div');
        m.className = 'ds-menu';
        m.innerHTML = '<button data-act="open">Buka</button>' +
            '<button data-act="rename">Ubah nama</button>' +
            '<button data-act="delete" class="danger">Hapus</button>';
        document.body.appendChild(m);
        m.style.left = Math.min(x, window.innerWidth - 168) + 'px';
        m.style.top = Math.min(y, window.innerHeight - 126) + 'px';
        m.addEventListener('click', function (e) {
            var act = e.target.getAttribute('data-act');
            if (!act) return;
            closeNodeMenu();
            if (act === 'open') {
                if (f.type === 'directory') {
                    state.expanded[path] = true;
                    state.dir = path;
                    $('ds-crumbs').textContent = path;
                    renderTree();
                } else {
                    openFile(path);
                    var drawer = document.querySelector('.ds-tree');
                    if (drawer) drawer.dataset.open = 'false';
                }
            }
            if (act === 'rename') renamePrompt(dir, f);
            if (act === 'delete') {
                if (confirm('Hapus "' + f.name + '"?')) {
                    deleteEntry(dir, f.name).then(function () {
                        refreshDir(dir);
                        closeTab(path);
                        notice('Terhapus: ' + f.name);
                    }).catch(function (err) { notice('Gagal menghapus: ' + err.message, true); });
                }
            }
        });
    }

    function renamePrompt(dir, f) {
        var to = prompt('Nama baru untuk "' + f.name + '"', f.name);
        if (!to || to === f.name) return;
        renameEntry(dir, f.name, to).then(function () {
            refreshDir(dir);
            notice('Berhasil diubah namanya');
        }).catch(function (e) { notice('Gagal mengubah nama: ' + e.message, true); });
    }

    function newFile() {
        var path = prompt('Path berkas baru (relatif terhadap ' + state.dir + ')', state.dir.replace(/\/$/, '') + '/baru.txt');
        if (!path) return;
        if (path.charAt(0) !== '/') path = '/' + path;
        writeFile(path, '', true).then(function () {
            refreshDir(dirName(path));
            openFile(path);
            notice('Berkas dibuat: ' + path);
        }).catch(function (e) { notice('Gagal membuat berkas: ' + e.message, true); });
    }

    function newFolder() {
        var name = prompt('Nama folder baru di ' + state.dir, 'folder-baru');
        if (!name) return;
        createFolder(state.dir, name).then(function () {
            refreshDir(state.dir);
            notice('Folder dibuat: ' + name);
        }).catch(function (e) { notice('Gagal membuat folder: ' + e.message, true); });
    }

    /* ================= markdown-lite ================= */
    function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function renderMarkdown(text) {
        var out = esc(text);
        out = out.replace(/```([a-zA-Z0-9+_-]*)\n([\s\S]*?)```/g, function (_, lang, code) {
            return '<pre><code>' + code.replace(/\n$/, '') + '</code></pre>';
        });
        out = out.replace(/`([^`\n]+)`/g, '<code>$1</code>');
        out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        out = out.replace(/^[-*] (.*)$/gm, '• $1');
        out = out.replace(/\n/g, '<br>');
        return out;
    }

    function extractCode(text) {
        var m = text.match(/```[a-zA-Z0-9+_-]*\n([\s\S]*?)```/);
        return m ? m[1].replace(/\n$/, '') : null;
    }

    /* ================= chat ================= */
    function chatEl() { return $('ds-chat'); }

    function pushMessage(role, text, extra) {
        var el = document.createElement('div');
        el.className = 'ds-msg ' + role;
        el.innerHTML = '<h4>' + (role === 'user' ? (CFG.user || 'kamu') : role === 'assistant' ? 'AI Agent' : 'Sistem') + '</h4>' +
            (role === 'assistant' ? renderMarkdown(text) : esc(text).replace(/\n/g, '<br>'));
        if (extra && extra.code) {
            var btn = document.createElement('button');
            btn.className = 'ds-apply';
            btn.textContent = 'Terapkan ke editor';
            btn.addEventListener('click', function () {
                var tab = activeTab();
                if (!tab) { notice('Buka berkas dulu sebelum menerapkan kode', true); return; }
                cm.setValue(extra.code);
                notice('Kode diterapkan — simpan dengan Ctrl+S');
            });
            el.appendChild(btn);
        }
        chatEl().appendChild(el);
        chatEl().scrollTop = chatEl().scrollHeight;
        return el;
    }

    function systemPrompt(fileTab) {
        var base = 'Kamu adalah Rafz AI, asisten coding di panel RafzHost Nusantara. ' +
            'Jawab ringkas dalam Bahasa Indonesia, pakai blok kode untuk setiap kode. ' +
            'Jangan mengarang API yang tidak ada. Jika ada risiko keamanan, sebutkan.';
        if (fileTab) {
            base += '\n\nBerkas aktif: ' + fileTab.path + '\n```\n' + fileTab.doc.getValue().slice(0, 14000) + '\n```';
        }
        return base;
    }

    function send(promptText) {
        if (!ai.base || !ai.model || !ai.key) {
            openAISettings();
            pushMessage('error', 'Provider AI belum diatur. Isi Base URL, model, dan API key terlebih dahulu.');
            return;
        }
        var include = $('ds-include-file').checked;
        var tab = activeTab();
        var text = promptText || $('ds-prompt').value.trim();
        if (!text) return;
        $('ds-prompt').value = '';
        pushMessage('user', text);

        var messages = [{ role: 'system', content: systemPrompt(include ? tab : null) }];
        ai.history.slice(-12).forEach(function (m) { messages.push(m); });
        messages.push({ role: 'user', content: text });

        var bubble = pushMessage('assistant', '…');
        var body = bubble.querySelector('h4');
        bubble.innerHTML = '<h4>AI Agent</h4><span class="ds-typing">menghubungi model…</span>';

        var url = ai.base.replace(/\/$/, '') + '/chat/completions';
        state.busy = true;

        fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + ai.key
            },
            body: JSON.stringify({
                model: ai.model,
                messages: messages,
                temperature: Number(ai.temp) || 0.3,
                stream: true
            })
        }).then(function (res) {
            if (!res.ok) {
                return res.text().then(function (t) { throw new Error('HTTP ' + res.status + ' — ' + t.slice(0, 240)); });
            }
            var ct = res.headers.get('content-type') || '';
            if (ct.indexOf('text/event-stream') < 0 || !res.body) {
                return res.json().then(function (j) {
                    var content = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '(kosong)';
                    finish(content);
                });
            }
            var reader = res.body.getReader();
            var decoder = new TextDecoder();
            var acc = '';
            var buffer = '';

            function pump() {
                return reader.read().then(function (r) {
                    if (r.done) { finish(acc); return; }
                    buffer += decoder.decode(r.value, { stream: true });
                    var lines = buffer.split('\n');
                    buffer = lines.pop();
                    lines.forEach(function (line) {
                        line = line.trim();
                        if (!line.startsWith('data:')) return;
                        var payload = line.slice(5).trim();
                        if (payload === '[DONE]') return;
                        try {
                            var j = JSON.parse(payload);
                            var delta = j.choices && j.choices[0] && (j.choices[0].delta || j.choices[0].message);
                            if (delta && delta.content) {
                                acc += delta.content;
                                bubble.innerHTML = '<h4>AI Agent</h4>' + renderMarkdown(acc);
                                chatEl().scrollTop = chatEl().scrollHeight;
                            }
                        } catch (e) {}
                    });
                    return pump();
                });
            }
            return pump();
        }).catch(function (e) {
            bubble.className = 'ds-msg error';
            bubble.innerHTML = '<h4>Gagal</h4>' + esc(e.message);
        }).then(function () {
            state.busy = false;
        });

        function finish(content) {
            var code = extractCode(content);
            bubble.innerHTML = '<h4>AI Agent</h4>' + renderMarkdown(content);
            if (code) {
                var btn = document.createElement('button');
                btn.className = 'ds-apply';
                btn.textContent = 'Terapkan ke editor';
                btn.addEventListener('click', function () {
                    var t = activeTab();
                    if (!t) { notice('Buka berkas dulu', true); return; }
                    cm.setValue(code);
                    notice('Kode diterapkan — simpan dengan Ctrl+S');
                });
                bubble.appendChild(btn);
            }
            ai.history.push({ role: 'user', content: text });
            ai.history.push({ role: 'assistant', content: content });
            saveAI();
            chatEl().scrollTop = chatEl().scrollHeight;
        }
    }

    var QUICK = {
        explain: 'Jelaskan cara kerja berkas aktif ini secara singkat, bagian per bagian.',
        fix: 'Temukan bug pada berkas aktif ini dan berikan versi perbaikannya lengkap.',
        refactor: 'Refactor berkas aktif ini agar lebih bersih, aman, dan mudah dibaca tanpa mengubah perilaku.',
        test: 'Buatkan unit test untuk fungsi utama pada berkas aktif ini.',
        review: 'Review berkas aktif ini: masalah keamanan, performa, dan gaya kode. Urutkan dari paling penting.',
        optimize: 'Optimalkan berkas aktif ini untuk performa dan penggunaan memori, jelaskan perubahannya.'
    };

    /* ================= settings modal ================= */
    function openAISettings() {
        $('ds-modal').hidden = false;
        $('ds-base').value = ai.base || '';
        $('ds-model').value = ai.model || '';
        $('ds-key').value = ai.key || '';
        $('ds-temp').value = ai.temp;
    }

    function closeAISettings() { $('ds-modal').hidden = true; }

    function applyPreset(value) {
        if (value === 'custom') return;
        var parts = value.split('|');
        $('ds-base').value = parts[0];
        $('ds-model').value = parts[1];
    }

    function saveSettings() {
        ai.base = $('ds-base').value.trim();
        ai.model = $('ds-model').value.trim();
        ai.key = $('ds-key').value.trim();
        ai.temp = Number($('ds-temp').value) || 0.3;
        saveAI();
        closeAISettings();
        updateModelLabel();
        notice('Provider AI disimpan');
    }

    function updateModelLabel() {
        $('ds-ai-model-label').textContent = ai.model ? (ai.model + ' · ' + (ai.base.replace(/^https?:\/\//, '').split('/')[0])) : 'belum diatur';
    }

    /* ================= boot ================= */
    function bind() {
        $('ds-server').addEventListener('change', function () {
            state.server = this.value;
            state.cache = {};
            state.expanded = {};
            state.dir = '/';
            state.tabs = [];
            state.active = null;
            renderTabs();
            $('ds-empty').style.display = 'flex';
            renderTree();
            if (window.NZFiles) window.NZFiles.reload();
        });
        $('ds-connect').addEventListener('click', function () { state.cache = {}; renderTree(); if (window.NZFiles) window.NZFiles.reload(); });
        var vf = $('ds-view-files');
        if (vf) vf.addEventListener('click', function () { setView('files'); this.blur(); });
        var ve = $('ds-view-edit');
        if (ve) ve.addEventListener('click', function () { setView('edit'); this.blur(); });
        var mp = $('ds-mgr-palette');
        if (mp) mp.addEventListener('click', function () { if (window.NZTools) window.NZTools.palette('commands'); });
        document.addEventListener('click', closeNodeMenu);
        $('ds-cmd-send').addEventListener('click', sendCommand);
        $('ds-cmd').addEventListener('keydown', function (e) { if (e.key === 'Enter') sendCommand(); });
        $('ds-new-file').addEventListener('click', newFile);
        $('ds-new-folder').addEventListener('click', newFolder);
        $('ds-ai-settings').addEventListener('click', openAISettings);
        $('ds-tree-toggle').addEventListener('click', function () {
            var tree = document.querySelector('.ds-tree');
            var openTree = tree.dataset.open !== 'true';
            tree.dataset.open = String(openTree);
            this.classList.toggle('ds-btn-active', openTree);
            this.setAttribute('aria-pressed', String(openTree));
            if (openTree && window.matchMedia('(max-width: 980px), (pointer: coarse)').matches) {
                var aiPanel = $('ds-ai'), aiBtn = $('ds-ai-toggle');
                if (aiPanel && aiBtn) {
                    aiPanel.dataset.open = 'false'; aiPanel.style.display = 'none';
                    aiBtn.classList.remove('ds-btn-active'); aiBtn.setAttribute('aria-pressed', 'false');
                }
            }
            this.blur();
        });
        $('ds-ai-toggle').addEventListener('click', function () {
            var panel = $('ds-ai');
            var open = panel.dataset.open !== 'false';
            panel.dataset.open = String(!open);
            panel.style.display = open ? 'none' : 'flex';
            this.classList.toggle('ds-btn-active', !open);
            this.setAttribute('aria-pressed', String(!open));
            if (!open && window.matchMedia('(max-width: 980px), (pointer: coarse)').matches) {
                var treeEl = document.querySelector('.ds-tree'), treeBtn = $('ds-tree-toggle');
                if (treeEl && treeBtn) {
                    treeEl.dataset.open = 'false';
                    treeBtn.classList.remove('ds-btn-active'); treeBtn.setAttribute('aria-pressed', 'false');
                }
            }
            this.blur();
        });
        (function initPanelButtons() {
            var tb = $('ds-tree-toggle'), ab = $('ds-ai-toggle');
            var tree = document.querySelector('.ds-tree');
            if (tb) tb.classList.toggle('ds-btn-active', tree && tree.dataset.open === 'true');
            var aiPanel = $('ds-ai');
            var aiOpen = aiPanel && (aiPanel.dataset.open || 'false') === 'true' && aiPanel.style.display !== 'none';
            if (ab) ab.classList.toggle('ds-btn-active', !!aiOpen);
        })();
        $('ds-ai-clear').addEventListener('click', function () {
            ai.history = []; saveAI(); chatEl().innerHTML = ''; pushMessage('assistant', 'Percakapan dibersihkan. Siap membantu.');
        });
        $('ds-send').addEventListener('click', function () { send(); });
        $('ds-prompt').addEventListener('keydown', function (e) {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); send(); }
        });
        document.querySelectorAll('.ds-ai-quick button').forEach(function (b) {
            b.addEventListener('click', function () {
                if (!activeTab()) { notice('Buka berkas dulu agar AI punya konteks', true); return; }
                send(QUICK[b.dataset.act]);
            });
        });
        $('ds-preset').addEventListener('change', function () { applyPreset(this.value); });
        $('ds-cancel').addEventListener('click', closeAISettings);
        $('ds-save').addEventListener('click', saveSettings);
        $('ds-modal').addEventListener('click', function (e) { if (e.target === $('ds-modal')) closeAISettings(); });
        document.addEventListener('keydown', function (e) {
            if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); saveActive(); }
            if (e.key === 'Escape') closeAISettings();
        });
        window.addEventListener('beforeunload', function (e) {
            var dirty = state.tabs.some(function (t) { return t.dirty; });
            if (dirty) { e.preventDefault(); e.returnValue = ''; }
        });
    }

    function boot() {
        initEditor();
        updateModelLabel();
        bind();

        var sel = $('ds-server');
        if (!CFG.servers.length) {
            sel.innerHTML = '<option value="">Tidak ada server</option>';
            pushMessage('error', 'Akun ini belum punya server. Buat server dulu di panel, lalu kembali ke Dev Studio.');
            return;
        }
        var phone = window.matchMedia('(max-width: 980px)').matches || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '') || window.matchMedia('(pointer: coarse)').matches;
        sel.innerHTML = CFG.servers.map(function (s) {
            return '<option value="' + s.uuid + '">' + s.name + (phone ? '' : (s.admin ? ' · admin' : '')) + '</option>';
        }).join('');
        state.server = CFG.servers[0].uuid;
        if (window.innerWidth < 980) {
            var panel = $('ds-ai');
            panel.dataset.open = 'false';
            panel.style.display = 'none';
        }
        renderTree();
        setView('edit');
        pushMessage('assistant', 'Halo! Aku **Rafz AI**. Buka berkas di kiri, atau pakai mode **Berkas** untuk kelola berkas (multi-pilih, arsip, unggah, properti). Tekan **F1** untuk daftar pintasan.');
        document.dispatchEvent(new CustomEvent('nz:studio-ready'));
    }

    window.NZStudio = {
        CFG: CFG,
        state: state,
        cm: function () { return cm; },
        api: api,
        listDir: listDir,
        readFile: readFile,
        writeFile: writeFile,
        deleteEntry: deleteEntry,
        createFolder: createFolder,
        renameEntry: renameEntry,
        openFile: openFile,
        closeTab: closeTab,
        saveActive: saveActive,
        activeTab: activeTab,
        setView: setView,
        renderTabs: renderTabs,
        refreshDir: refreshDir,
        renderTree: renderTree,
        updateStatus: updateStatus,
        notice: notice,
        bytes: bytes,
        baseName: baseName,
        dirName: dirName,
        modeFor: modeFor,
        esc: esc,
        on: on,
        emit: emit
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
