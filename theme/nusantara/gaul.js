/* ==========================================================================
   NUSANTARA · Bahasa Indonesia gaul
   Menerjemahkan label panel (client + admin) ke bahasa sehari-hari.
   Tanpa emoji. Tidak menyentuh input, kode, atau editor.
   ========================================================================== */
(function () {
    'use strict';
    if (window.__nzGaul) return;
    window.__nzGaul = true;

    /* frasa utuh (cocok penuh, case-insensitive) */
    var EXACT = {
        'dashboard': 'dasbor',
        'home': 'beranda',
        'overview': 'ringkasan',
        'software update': 'update panel',
        'tentukan': 'designify',
        'pelayan': 'server',
        'software updates': 'update panel',
        'updates': 'update',
        'settings': 'setelan',
        'preview': 'pratinjau',
        'save': 'simpan',
        'save changes': 'simpan perubahan',
        'saving': 'nyimpen...',
        'saved': 'udh kesimpen',
        'unsaved changes': 'ada perubahan belum kesimpen',
        'reset': 'reset',
        'reset to default': 'balikin ke awal',
        'apply': 'terapin',
        'cancel': 'batal',
        'close': 'tutup',
        'open': 'buka',
        'back': 'balik',
        'next': 'lanjut',
        'previous': 'sebelumnya',
        'continue': 'lanjut',
        'confirm': 'gas',
        'yes': 'iya',
        'no': 'engga',
        'ok': 'oke',
        'create': 'bikin',
        'add': 'tambah',
        'remove': 'hapus',
        'delete': 'hapus',
        'edit': 'ubah',
        'update': 'update',
        'search': 'cari',
        'filter': 'filter',
        'sort': 'urutin',
        'loading': 'bentar...',
        'loading...': 'bentar...',
        'please wait': 'tunggu bentar',
        'no results': 'ga ada hasil',
        'no results found': 'ga ada hasil',
        'nothing here': 'kosong nih',
        'empty': 'kosong',
        'optional': 'opsional',
        'required': 'wajib',
        'enabled': 'aktif',
        'disabled': 'mati',
        'enable': 'aktifin',
        'disable': 'matiin',
        'active': 'aktif',
        'inactive': 'nonaktif',
        'online': 'online',
        'offline': 'offline',
        'status': 'status',
        'name': 'nama',
        'email': 'email',
        'email address': 'alamat email',
        'password': 'sandi',
        'confirm password': 'ulangin sandi',
        'current password': 'sandi sekarang',
        'new password': 'sandi baru',
        'username': 'username',
        'language': 'bahasa',
        'theme': 'tema',
        'appearance': 'tampilan',
        'colors': 'warna',
        'color': 'warna',
        'font': 'huruf',
        'layout': 'tata letak',
        'account': 'akun',
        'profile': 'profil',
        'sign out': 'keluar',
        'log out': 'keluar',
        'logout': 'keluar',
        'sign in': 'masuk',
        'log in': 'masuk',
        'login': 'masuk',
        'register': 'daftar',
        'remember me': 'inget gw',
        'forgot password?': 'lupa sandi?',
        'forgot your password?': 'lupa sandi?',
        'reset password': 'reset sandi',
        'create account': 'bikin akun',
        'skip to content': 'langsung ke isi',
        'menu': 'menu',
        'user menu': 'menu pengguna',
        'global search': 'pencarian global',
        'search...': 'cari...',
        'notifications': 'notif',
        'alerts': 'notif',
        'monitoring': 'pemantauan',
        'extensions': 'ekstensi',
        'maintenance': 'perawatan',
        'under maintenance': 'lagi perawatan',
        'system': 'sistem',
        'general': 'umum',
        'advanced': 'lanjutan',
        'details': 'detail',
        'usage': 'pemakaian',
        'resources': 'resource',
        'memory': 'memori',
        'disk': 'disk',
        'network': 'jaringan',
        'address': 'alamat',
        'version': 'versi',
        'latest': 'terbaru',
        'current': 'sekarang',
        'installation': 'instalasi',
        'actions': 'aksi',
        'component': 'komponen',
        'node': 'node',
        'nodes': 'node',
        'server': 'server',
        'servers': 'server',
        'users': 'pengguna',
        'user': 'pengguna',
        'roles': 'peran',
        'role': 'peran',
        'nests': 'nest',
        'nest': 'nest',
        'eggs': 'egg',
        'egg': 'egg',
        'mounts': 'mount',
        'mount': 'mount',
        'databases': 'database',
        'database': 'database',
        'locations': 'lokasi',
        'location': 'lokasi',
        'api keys': 'kunci api',
        'ssh keys': 'kunci ssh',
        'activity': 'aktivitas',
        'activity logs': 'catatan aktivitas',
        'webhooks': 'webhook',
        'console': 'konsol',
        'files': 'berkas',
        'file manager': 'manajer berkas',
        'schedules': 'jadwal',
        'startup': 'startup',
        'backups': 'backup',
        'network': 'jaringan',
        'subusers': 'subuser',
        'up to date': 'udh paling baru',
        'update available': 'ada update',
        'check failed': 'gagal ngecek',
        'unreachable': 'ga kejangkau',
        'documentation': 'dokumentasi',
        'channel': 'channel',
        'release channel': 'channel rilis',
        'review the installed versions of the panel and every agent node.': 'cek versi panel sama node agent di sini.',
        'beta includes beta and release candidate previews, as well as stable releases. changing channels never downgrades installed software.': 'beta isinya versi beta sama kandidat rilis. ganti channel ga bakal nurunin versi panel.',
        'beta includes beta and release candidate previews, as well as stable releases.': 'beta isinya versi beta sama kandidat rilis.',
        'changing channels never downgrades installed software.': 'ganti channel ga bakal nurunin versi panel.',
        'agent nodes': 'node agent',
        'agent node': 'node agent',
        'stable': 'stabil',
        'beta': 'beta',
        'native': 'native',
        'docker': 'docker',
        'unknown': 'ga jelas',
        'never': 'belum pernah',
        'always': 'selalu',
        'success': 'mantap',
        'error': 'error',
        'warning': 'awas',
        'info': 'info',
        'total users': 'total pengguna',
        'total servers': 'total server',
        'new users': 'pengguna baru',
        'new servers': 'server baru',
        'view more': 'liat semua',
        'show more': 'liat semua',
        'show less': 'ringkas',
        'collapse section': 'ringkas bagian',
        'expand section': 'buka bagian',
        'copy': 'salin',
        'copied': 'kesalin',
        'copied!': 'kesalin!',
        'refresh': 'muat ulang',
        'reload': 'muat ulang',
        'upload': 'upload',
        'download': 'unduh',
        'start': 'nyalain',
        'stop': 'matiin',
        'restart': 'ulang',
        'kill': 'matiin paksa',
        'return to administration': 'balik ke admin',
        'return to admin': 'balik ke admin',
        'back to dashboard': 'balik ke dasbor',
        'back to panel': 'balik ke panel',
        'welcome back': 'halo lagi',
        'loading data': 'lagi ngambil data',
        'no data': 'belum ada data',
        'not found': 'ga ketemu',
        'access denied': 'lu ga punya akses',
        'forbidden': 'ga boleh',
        'unauthorized': 'belum login',
        'server error': 'server lagi error',
        'try again': 'coba lagi',
        'sign in to continue': 'masuk dulu buat lanjut',
        'enter your email': 'isi email lu',
        'enter your password': 'isi sandi lu'
    };

    /* frasa di dalam kalimat (cocok sebagian) */
    var PHRASES = [
        ['are you sure you want to', 'yakin mau'],
        ['are you sure', 'yakin nih'],
        ['this action cannot be undone', 'ini ga bisa dibalikin'],
        ['this action is irreversible', 'ini ga bisa dibatalin'],
        ['something went wrong', 'ada yang error'],
        ['an error occurred', 'ada error'],
        ['failed to', 'gagal'],
        ['successfully', 'udh berhasil'],
        ['has been', 'udh'],
        ['you are not authorized', 'lu ga punya akses'],
        ['please wait', 'tunggu bentar'],
        ['no results found', 'ga ada hasil'],
        ['no records found', 'belum ada data'],
        ['learn more', 'baca lebih lanjut'],
        ['read more', 'baca selengkapnya'],
        ['click here', 'klik di sini'],
        ['for more information', 'buat info lengkap'],
        ['do you want to', 'mau'],
        ['would you like to', 'mau'],
        ['is required', 'wajib diisi'],
        ['must be', 'harus'],
        ['cannot be', 'ga bisa'],
        ['not available', 'ga tersedia'],
        ['is not available', 'ga tersedia'],
        ['coming soon', 'bentar lagi'],
        ['under construction', 'lagi dibangun'],
        ['last updated', 'terakhir diupdate'],
        ['never updated', 'belum pernah diupdate'],
        ['powered by', 'ditenagain oleh'],
        ['review the installed versions', 'cek versi yang kepasang'],
        ['installed versions', 'versi kepasang'],
        ['changing channels never downgrades installed software', 'ganti channel ga bakal nurunin versi'],
        ['beta includes beta and release candidate previews', 'beta isinya versi beta + kandidat rilis'],
        ['stable releases', 'rilis stabil'],
        ['automatic updates', 'update otomatis']
    ];

    var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, KBD: 1, SVG: 1, PATH: 1, IFRAME: 1, NOSCRIPT: 1 };
    var SKIP_SEL = '[data-nz-skip], .ds-shell, .CodeMirror, .cm-editor, .no-translate, [translate="no"]';
    var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];

    function allowed(node) {
        var el = node.nodeType === 3 ? node.parentElement : node;
        if (!el) return false;
        if (SKIP_TAGS[el.tagName]) return false;
        if (el.closest && el.closest(SKIP_SEL)) return false;
        return true;
    }

    function mapText(value) {
        var raw = value;
        var lead = (raw.match(/^\s*/) || [''])[0];
        var tail = (raw.match(/\s*$/) || [''])[0];
        var core = raw.trim();
        if (!core || core.length > 220) return raw;
        if (/^[\d\s.,:%+\-/()]+$/.test(core)) return raw;

        var key = core.toLowerCase().replace(/\s+/g, ' ');
        if (EXACT[key]) {
            var mapped = EXACT[key];
            if (core.charAt(0) === core.charAt(0).toUpperCase()) mapped = mapped.charAt(0).toUpperCase() + mapped.slice(1);
            return lead + mapped + tail;
        }

        var out = core;
        for (var i = 0; i < PHRASES.length; i++) {
            var re = new RegExp('\\b' + PHRASES[i][0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
            if (re.test(out)) out = out.replace(re, PHRASES[i][1]);
        }
        return out === core ? raw : lead + out + tail;
    }

    function translateAttrs(el) {
        for (var i = 0; i < ATTRS.length; i++) {
            var a = ATTRS[i];
            if (!el.hasAttribute || !el.hasAttribute(a)) continue;
            var v = el.getAttribute(a);
            if (!v) continue;
            var next = mapText(v);
            if (next !== v) el.setAttribute(a, next.trim());
        }
    }

    function walk(root) {
        if (!root || root.nodeType !== 1) return;
        if (!allowed(root)) return;
        translateAttrs(root);

        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: function (n) {
                return allowed(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        });
        var node;
        while ((node = walker.nextNode())) {
            var next = mapText(node.nodeValue);
            if (next !== node.nodeValue) node.nodeValue = next;
        }

        var els = root.querySelectorAll('[placeholder],[title],[aria-label],[alt]');
        for (var i = 0; i < els.length && i < 400; i++) translateAttrs(els[i]);
    }

    var queued = false;
    var pending = null;
    function schedule(root) {
        pending = root || document.body;
        if (queued) return;
        queued = true;
        setTimeout(function () {
            queued = false;
            walk(pending);
        }, 60);
    }

    function fixTitles() {
        if (document.title.indexOf('Tentukan') === 0) document.title = document.title.replace(/^Tentukan/, 'Designify');
        if (document.title.indexOf('Pelayan') === 0) document.title = document.title.replace(/^Pelayan/, 'Server');
        document.querySelectorAll('.designify-editor__brand-title, .designify-editor h1, h1').forEach(function (h) {
            if (h.textContent.trim() === 'Tentukan') h.textContent = 'Designify';
        });
    }

    function boot() {
        fixTitles();
        walk(document.body);
        setTimeout(fixTitles, 600);
        setTimeout(fixTitles, 2000);
        new MutationObserver(function (records) {
            for (var i = 0; i < records.length; i++) {
                var r = records[i];
                if (r.type === 'childList' && r.addedNodes.length) {
                    schedule(r.target);
                    return;
                }
            }
        }).observe(document.body, { childList: true, subtree: true });
        setTimeout(function () { schedule(document.body); }, 900);
        setTimeout(function () { schedule(document.body); }, 2400);
        setTimeout(function () { schedule(document.body); }, 5000);
        setTimeout(function () { schedule(document.body); }, 9000);
        document.addEventListener('livewire:navigated', function () { schedule(document.body); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
