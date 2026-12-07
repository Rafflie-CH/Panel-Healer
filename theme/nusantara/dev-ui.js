/* ==========================================================================
   NUSANTARA · Dev Studio UI kit
   Sheet, dialog, menu, toast, clipboard, formatting helpers.
   ========================================================================== */
(function () {
    'use strict';

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function host() {
        var h = document.getElementById('ds-sheet');
        if (!h) {
            h = document.createElement('div');
            h.id = 'ds-sheet';
            h.className = 'ds-modal';
            h.hidden = true;
            h.innerHTML = '<div class="ds-modal-card ds-sheet-card" id="ds-sheet-card"></div>';
            document.body.appendChild(h);
        }
        return h;
    }

    var opened = [];

    function sheet(title, bodyHTML, opts) {
        opts = opts || {};
        var h = host();
        var card = document.getElementById('ds-sheet-card');
        card.className = 'ds-modal-card ds-sheet-card' + (opts.wide ? ' wide' : '') + (opts.full ? ' full' : '');
        card.innerHTML =
            '<div class="ds-sheet-head"><h3>' + esc(title) + '</h3>' +
            '<button class="ds-sheet-x" type="button" title="Tutup (Esc)">×</button></div>' +
            '<div class="ds-sheet-body">' + (bodyHTML || '') + '</div>' +
            (opts.footer === false ? '' : '<div class="ds-sheet-foot"></div>');
        h.hidden = false;

        var handle = {
            root: card,
            body: card.querySelector('.ds-sheet-body'),
            foot: card.querySelector('.ds-sheet-foot'),
            close: function () {
                h.hidden = true;
                opened.pop();
                if (opts.onClose) opts.onClose();
            }
        };
        opened.push(handle);
        card.querySelector('.ds-sheet-x').addEventListener('click', handle.close);
        if (opts.onMount) opts.onMount(handle);
        var first = card.querySelector('input, textarea, select');
        if (first && !opts.noFocus) setTimeout(function () { first.focus(); }, 30);
        return handle;
    }

    function closeTop() {
        if (!opened.length) return false;
        var h = opened[opened.length - 1];
        h.close();
        return true;
    }

    function anyOpen() { return opened.length > 0; }

    function prompt(title, fields, onSubmit, opts) {
        opts = opts || {};
        var html = fields.map(function (f) {
            var input;
            if (f.type === 'textarea') {
                input = '<textarea data-k="' + esc(f.key) + '" rows="' + (f.rows || 6) + '" placeholder="' + esc(f.placeholder || '') + '">' + esc(f.value || '') + '</textarea>';
            } else if (f.type === 'select') {
                input = '<select data-k="' + esc(f.key) + '">' + (f.options || []).map(function (o) {
                    var v = typeof o === 'string' ? o : o.value;
                    var l = typeof o === 'string' ? o : o.label;
                    return '<option value="' + esc(v) + '"' + (String(f.value) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>';
                }).join('') + '</select>';
            } else if (f.type === 'checkbox') {
                input = '<input data-k="' + esc(f.key) + '" type="checkbox"' + (f.value ? ' checked' : '') + '>';
            } else {
                input = '<input data-k="' + esc(f.key) + '" type="' + (f.type || 'text') + '" value="' + esc(f.value || '') + '" placeholder="' + esc(f.placeholder || '') + '" autocomplete="off">';
            }
            return '<label class="ds-field' + (f.type === 'checkbox' ? ' inline' : '') + '"><span>' + esc(f.label) + '</span>' + input +
                (f.hint ? '<small>' + esc(f.hint) + '</small>' : '') + '</label>';
        }).join('');

        var h = sheet(title, '<form class="ds-form">' + html + '</form>', {
            onMount: function (hd) {
                hd.foot.innerHTML = '<button type="button" class="ds-btn ghost" data-cancel>Batal</button>' +
                    '<button type="button" class="ds-btn gold" data-ok>' + esc(opts.okText || 'Simpan') + '</button>';
                var form = hd.body.querySelector('form');
                function submit() {
                    var out = {};
                    form.querySelectorAll('[data-k]').forEach(function (input) {
                        out[input.getAttribute('data-k')] = input.type === 'checkbox' ? input.checked : input.value;
                    });
                    var keep = onSubmit && onSubmit(out, hd);
                    if (keep !== false) hd.close();
                }
                hd.foot.querySelector('[data-ok]').addEventListener('click', submit);
                hd.foot.querySelector('[data-cancel]').addEventListener('click', hd.close);
                form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
                form.addEventListener('keydown', function (e) {
                    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); submit(); }
                });
            }
        });
        return h;
    }

    function confirm(title, message, onYes, opts) {
        opts = opts || {};
        var h = sheet(title, '<p class="ds-sheet-text">' + esc(message) + '</p>', {
            onMount: function (hd) {
                hd.foot.innerHTML = '<button type="button" class="ds-btn ghost" data-cancel>Batal</button>' +
                    '<button type="button" class="ds-btn ' + (opts.danger ? 'danger' : 'gold') + '" data-ok>' + esc(opts.okText || 'Lanjut') + '</button>';
                hd.foot.querySelector('[data-cancel]').addEventListener('click', hd.close);
                hd.foot.querySelector('[data-ok]').addEventListener('click', function () { hd.close(); onYes && onYes(); });
            }
        });
        return h;
    }

    function toast(msg, isError) {
        var el = document.getElementById('ds-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'ds-toast';
            el.className = 'ds-toast';
            document.body.appendChild(el);
        }
        el.textContent = msg || '';
        el.classList.toggle('err', !!isError);
        el.classList.add('show');
        clearTimeout(toast._t);
        toast._t = setTimeout(function () { el.classList.remove('show'); }, 3200);
    }

    var menuEl = null;
    function closeMenu() {
        if (menuEl && menuEl.parentNode) menuEl.parentNode.removeChild(menuEl);
        menuEl = null;
    }

    function menu(x, y, items) {
        closeMenu();
        var m = document.createElement('div');
        m.className = 'ds-menu';
        var html = items.map(function (it, i) {
            if (it.sep) return '<div class="ds-menu-sep"></div>';
            return '<button type="button" data-i="' + i + '"' + (it.danger ? ' class="danger"' : '') + (it.disabled ? ' disabled' : '') + '>' +
                esc(it.label) + (it.hint ? '<em>' + esc(it.hint) + '</em>' : '') + '</button>';
        }).join('');
        m.innerHTML = html;
        document.body.appendChild(m);
        var w = m.offsetWidth, h = m.offsetHeight;
        m.style.left = Math.max(6, Math.min(x, window.innerWidth - w - 8)) + 'px';
        m.style.top = Math.max(6, Math.min(y, window.innerHeight - h - 8)) + 'px';
        m.addEventListener('click', function (e) {
            var b = e.target.closest('button[data-i]');
            if (!b || b.disabled) return;
            var it = items[Number(b.getAttribute('data-i'))];
            closeMenu();
            if (it && it.onClick) it.onClick();
        });
        menuEl = m;
        setTimeout(function () { document.addEventListener('click', closeMenu, { once: true }); }, 0);
        return m;
    }

    function copy(text) {
        var done = function () { toast('Disalin: ' + String(text).slice(0, 60)); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
        } else {
            fallback();
        }
        function fallback() {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); done(); } catch (e) { toast('Gagal menyalin', true); }
            document.body.removeChild(ta);
        }
    }

    function bytes(n) {
        if (n == null || n === '') return '—';
        n = Number(n);
        if (!isFinite(n)) return '—';
        var u = ['B', 'KB', 'MB', 'GB', 'TB'];
        var i = 0;
        while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
        return (i === 0 ? n : n.toFixed(n < 10 ? 1 : 0)) + ' ' + u[i];
    }

    function when(iso) {
        if (!iso) return '—';
        var d = new Date(iso);
        if (isNaN(d.getTime())) return '—';
        var diff = (Date.now() - d.getTime()) / 1000;
        if (diff < 60) return 'baru saja';
        if (diff < 3600) return Math.floor(diff / 60) + ' menit lalu';
        if (diff < 86400) return Math.floor(diff / 3600) + ' jam lalu';
        if (diff < 2592000) return Math.floor(diff / 86400) + ' hari lalu';
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && anyOpen()) { e.preventDefault(); e.stopPropagation(); closeTop(); }
    }, true);

    window.NZUI = {
        esc: esc, sheet: sheet, prompt: prompt, confirm: confirm, toast: toast,
        menu: menu, closeMenu: closeMenu, copy: copy, bytes: bytes, when: when, anyOpen: anyOpen
    };
})();
