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
        'enter your password': 'isi sandi lu',
        'your servers': 'server lu',
        'set category': 'atur kategori',
        'show stats': 'liat statistik',
        'retry': 'coba lagi',
        'new database': 'bikin database',
        'new user': 'tambah pengguna',
        'create schedule': 'bikin jadwal',
        'create server backup': 'bikin backup server',
        'create allocation': 'tambah alokasi',
        'create user': 'bikin pengguna',
        'create server': 'bikin server',
        'create new': 'bikin baru',
        'new server': 'server baru',
        'change server details': 'ubah detail server',
        'debug information': 'info debug',
        'sftp details': 'detail sftp',
        'launch sftp': 'buka sftp',
        'server address': 'alamat server',
        'server timezone': 'timezone server',
        'current time': 'waktu sekarang',
        'reinstall server': 'reinstall server',
        'reset to defaults': 'balikin ke awal',
        'created': 'dibikin',
        'uptime': 'udh nyala',
        'any feedback?': 'ada masukan?',
        'create issue': 'bikin laporan',
        'active user locations': 'lokasi pengguna aktif',
        'recent activity': 'aktivitas terakhir',
        'view more \u2192': 'liat semua \u2192',
        'already have an account? login': 'udah punya akun? masuk',
        'up-to-date': 'paling baru',
        'source': 'sumber',
        'target': 'tujuan',
        'read only': 'cuma bisa dibaca',
        'user mountable': 'boleh di-mount pengguna',
        'last delivery': 'terakhir dikirim',
        'account details': 'detail akun',
        'start server when installed': 'nyalain server habis dipasang',
        'show on': 'tampil di',
        'show again after': 'muncul lagi setelah',
        'no databases': 'belum ada database',
        'no servers': 'belum ada server',
        'full access to every server and setting on the panel.': 'akses penuh ke semua server dan setelan panel.',
        'content': 'isi',
        'call to action': 'tombol aksi',
        'display': 'tampilan',
        'schedule': 'jadwal',
        'audience': 'siapa yang liat',
        'type': 'tipe',
        'title': 'judul',
        'message': 'pesan',
        'accent color': 'warna aksen',
        'buttons': 'tombol',
        'add button': 'tambah tombol',
        'hide after a button is clicked': 'sembunyiin setelah tombol diklik',
        'dismissible': 'bisa ditutup',
        'days': 'hari',
        'priority': 'prioritas',
        'starts at': 'mulai',
        'ends at': 'selesai',
        'who can see it': 'siapa yang bisa liat',
        'everyone': 'semua orang',
        'two-factor authentication': 'autentikasi dua faktor',
        'any': 'apa aja',
        'specific users': 'pengguna tertentu',
        'languages': 'bahasa',
        'minimum account age': 'umur akun minimal',
        'maximum account age': 'umur akun maksimal',
        'server access': 'akses server',
        'server pages': 'halaman server',
        'account pages': 'halaman akun',
        'sign-in pages': 'halaman masuk',
        'select at least one option.': 'pilih minimal satu opsi.',
        'select an option': 'pilih satu opsi',
        'create alert': 'bikin notif',
        'create & create another': 'bikin & bikin lagi',
        'buat & buat lainnya': 'bikin & bikin lagi',
        'application api': 'api aplikasi',
        'activity log': 'log aktivitas',
        'last seen': 'terakhir online',
        'created at': 'dibikin',
        'updated at': 'diupdate',
        'buat backup server': 'bikin backup server',
        'buat pengguna': 'bikin pengguna',
        'buat server': 'bikin server',
        'buat jadwal': 'bikin jadwal',
        'buat backup': 'bikin backup',
        'atur ulang ke default': 'balikin ke awal',
        'simpan perubahan': 'simpen perubahan',
        'simpan': 'simpen',
        'buat alert': 'bikin notif',
        'buat': 'bikin',
        'lihat lebih banyak \u2192': 'liat semua \u2192',
        'lihat lebih banyak': 'liat semua',
        'total pengguna': 'total pengguna',
        'server anda': 'server lu',
        'aktivitas terkini': 'aktivitas terakhir'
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
        ['automatic updates', 'update otomatis'],
        ['what the alert says and how it looks', 'isi notifnya dan tampilannya kayak gimana'],
        ['only shown in the admin area to tell alerts apart', 'cuma kelihatan di admin buat bedain notif'],
        ['an optional bold heading shown before the message', 'judul tebal opsional sebelum pesan'],
        ['overrides the color that comes with the type', 'nimpa warna bawaan tipe'],
        ['supports **bold** text and [links](https://example.com)', 'dukung teks **tebal** dan [link](https://example.com)'],
        ['add up to three buttons that send people somewhere', 'tambah maksimal tiga tombol buat ngarahin orang'],
        ['the alert goes away for someone once they follow one of its buttons', 'notif ilang buat orang yang udah klik salah satu tombolnya'],
        ['where the alert appears and whether people can close it', 'notif muncul di mana dan bisa ditutup atau engga'],
        ['disabled alerts are kept but never shown', 'notif yang dimatiin tetep disimpen tapi ga pernah muncul'],
        ['lets people close the alert. it stays closed on every device they use. turning this off brings the alert back for everyone who closed it', 'biarin orang nutup notifnya. tetep ketutup di semua device mereka. kalau dimatiin, notifnya balik ke semua yang udah nutup'],
        ['the parts of the panel this alert is displayed in', 'bagian panel tempat notif ini muncul'],
        ['alerts with a higher priority are shown first', 'notif prioritas tinggi muncul duluan'],
        ['bring the alert back this many days after it was closed', 'notif muncul lagi segini hari setelah ditutup'],
        ['leave both empty to show the alert until it is disabled', 'kosongin dua-duanya biar notif terus muncul sampe dimatiin'],
        ['times use the panel timezone', 'waktu pakai timezone panel'],
        ['the alert stops showing at this time', 'notif berhenti muncul di waktu ini'],
        ['every rule you set must match for someone to see the alert', 'semua aturan harus cocok biar orang bisa liat notifnya'],
        ['nobody is signed in on the sign-in pages, so an alert with any rule set here or under servers is never shown there', 'di halaman masuk belum ada yang login, jadi notif dengan aturan di sini atau di bagian server ga bakal muncul di sana'],
        ['leave empty to not limit the alert to particular people', 'kosongin biar ga dibatasin ke orang tertentu'],
        ['only people using one of these languages will see the alert', 'cuma orang yang pakai salah satu bahasa ini yang liat notifnya'],
        ['in days since the account was created', 'dalam hari sejak akun dibikin'],
        ['target people by the servers they can access', 'sasar orang berdasarkan server yang bisa mereka akses'],
        ['on a server page the rules are checked against the server being viewed', 'di halaman server, aturannya dicek ke server yang lagi dibuka'],
        ['leave empty to match any. selecting something here requires a matching server', 'kosongin biar cocok ke semua. kalau dipilih, harus ada server yang cocok'],
        ['leave empty to keep it closed', 'kosongin biar tetep ketutup'],
        ['a unique name used to separate this mount from another', 'nama unik buat bedain mount ini dari yang lain'],
        ['a longer, human-readable description of this mount', 'deskripsi mount ini yang gampang dibaca'],
        ['the file path on the host machine to mount to containers', 'path file di mesin host yang mau di-mount ke container'],
        ['the path inside the container to mount this as', 'path di dalam container buat mount ini'],
        ['if set, the mount will be read-only inside the container', 'kalau dicentang, mount-nya cuma bisa dibaca di dalam container'],
        ['if set, users will be able to mount this to their servers', 'kalau dicentang, pengguna bisa mount ini ke server mereka'],
        ['the best minecraft version changer for nusantara', 'penukar versi minecraft terbaik buat nusantara']
    ];

    /* terjemahan resmi yang kaku -> istilah yang biasa dipakai orang */
    var TERMS = [
        ['jumlah total database yang boleh dibuat oleh pengguna untuk server ini', 'total database yang boleh dibikin buat server ini'],
        ['jumlah total alokasi yang boleh dibuat oleh pengguna untuk server ini', 'total alokasi yang boleh dibikin buat server ini'],
        ['jumlah total cadangan yang dapat dibuat untuk server ini', 'total backup yang boleh dibikin buat server ini'],
        ['jumlah memori maksimum yang diperbolehkan untuk penampung ini. tetapkan 0 untuk tidak terbatas', 'memori maksimum buat container ini. isi 0 biar unlimited'],
        ['setel 0 untuk menonaktifkan pertukaran, atau -1 untuk mengizinkan pertukaran tanpa batas', 'isi 0 buat matiin swap, atau -1 biar swap unlimited'],
        ['setel 0 untuk mengizinkan penggunaan disk tanpa batas', 'isi 0 biar disk unlimited'],
        ['tetapkan 0 tanpa batas cpu. inti virtual penuh adalah 100%', 'isi 0 biar cpu tanpa batas. 1 core penuh itu 100%'],
        ['simpul tempat server ini akan dikerahkan', 'node tempat server ini bakal jalan'],
        ['penjelasan singkat tentang server ini', 'deskripsi singkat server ini'],
        ['lokasi pengguna aktif dalam 30 hari terakhir', 'lokasi pengguna aktif 30 hari terakhir'],
        ['pelayan', 'server'],
        ['simpul', 'node'],
        ['ingatan', 'memori'],
        ['menukar', 'swap'],
        ['penampung', 'container'],
        ['cadangan', 'backup'],
        ['basis data', 'database'],
        ['ruang disk', 'disk'],
        ['inti virtual', 'core virtual'],
        ['blokir io', 'io weight'],
        ['penyematan cpu', 'cpu pinning'],
        ['terkini', 'paling baru'],
        ['catatan aktivitas', 'log aktivitas'],
        ['pengaturan', 'setelan'],
        ['tidak ada', 'ga ada'],
        ['tidak pernah', 'belum pernah'],
        ['tidak bisa', 'ga bisa'],
        ['tidak boleh', 'ga boleh'],
        ['diperbarui', 'diupdate'],
        ['memperbarui', 'update'],
        ['diperbolehkan', 'boleh'],
        ['tak terbatas', 'unlimited'],
        ['tanpa batas', 'unlimited'],
        ['nonaktifkan', 'matiin'],
        ['mengizinkan', 'ngizinin'],
        ['memungkinkan', 'bikin bisa'],
        ['pilih salah satu opsi', 'pilih satu']
    ];

    /* kalimat yang ada angkanya, dicocokin pakai pola */
    var PATTERNS = [
        [/^new users:\s*(\d+)$/i, 'pengguna baru: $1'],
        [/^new servers:\s*(\d+)$/i, 'server baru: $1'],
        [/^showing (\d+) to (\d+) of ([\d,.]+) results?$/i, 'nampilin $1-$2 dari $3'],
        [/^([\d,.]+) results?$/i, '$1 hasil'],
        [/^last run at:\s*(.+)$/i, 'terakhir jalan: $1'],
        [/^(\d+) of (\d+) backups have been created for this server\.$/i, '$1 dari $2 backup udah dibikin buat server ini.'],
        [/^you are currently using (\d+) of (\d+) allowed allocations for this server\.$/i, 'sekarang kepake $1 dari $2 alokasi buat server ini.'],
        [/^reinstalling is not available because (.+)$/i, 'reinstall ga bisa karena $1'],
        [/^use my timezone \((.+)\)$/i, 'pakai timezone gw ($1)'],
        [/^it looks like you have no databases\.$/i, 'kayaknya lu belum punya database.'],
        [/^it looks like you don't have any subusers\.$/i, 'kayaknya lu belum punya subuser.'],
        [/^unable to connect to your server\. please try again\.$/i, 'ga bisa nyambung ke server lu. coba lagi.'],
        [/^location of active users in the past (\d+) days\.$/i, 'lokasi pengguna aktif $1 hari terakhir.'],
        [/^a unique name used to identify this nest\.$/i, 'nama unik buat nandain nest ini.'],
        [/^(\d+) days? ago$/i, '$1 hari lalu'],
        [/^(\d+) minutes? ago$/i, '$1 menit lalu'],
        [/^(\d+) seconds? ago$/i, '$1 detik lalu']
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

    // Aturan regex dulu dibikin ulang tiap teks (new RegExp di dalam loop) — di
    // halaman penuh itu ribuan objek regex per render. Sekarang dibikin sekali.
    var PHRASE_RES = null;
    var TERM_RES = null;
    function compileRules() {
        if (PHRASE_RES) return;
        PHRASE_RES = PHRASES.map(function (p) {
            return [new RegExp('\\b' + p[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), p[1]];
        });
        TERM_RES = TERMS.map(function (t) {
            return [new RegExp('\\b' + t[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi'), t[1]];
        });
    }

    var TEXT_CACHE = new Map();
    function mapText(value) {
        compileRules();
        var hit = TEXT_CACHE.get(value);
        if (hit !== undefined) return hit;
        var out = mapTextRaw(value);
        if (TEXT_CACHE.size > 5000) TEXT_CACHE.clear();
        TEXT_CACHE.set(value, out);
        return out;
    }

    function mapTextRaw(value) {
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
        for (var i = 0; i < PHRASE_RES.length; i++) {
            if (PHRASE_RES[i][0].test(out)) out = out.replace(PHRASE_RES[i][0], PHRASE_RES[i][1]);
        }

        for (var p = 0; p < PATTERNS.length; p++) {
            if (PATTERNS[p][0].test(out)) out = out.replace(PATTERNS[p][0], PATTERNS[p][1]);
        }

        for (var t = 0; t < TERM_RES.length; t++) {
            var to = TERM_RES[t][1];
            if (TERM_RES[t][0].test(out)) {
                out = out.replace(TERM_RES[t][0], function (m) {
                    var startSentence = m.charAt(0) === m.charAt(0).toUpperCase() && out.indexOf(m) === 0;
                    return startSentence ? to.charAt(0).toUpperCase() + to.slice(1) : to;
                });
            }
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
        // Dulu tiap mutasi menerjemahkan ULANG seluruh body. Sekarang cuma
        // bagian yang benar-benar baru ditambahkan, jadi kerjanya jauh lebih kecil.
        new MutationObserver(function (records) {
            for (var i = 0; i < records.length; i++) {
                var r = records[i];
                if (r.type !== 'childList' || !r.addedNodes.length) continue;
                for (var j = 0; j < r.addedNodes.length; j++) {
                    var n = r.addedNodes[j];
                    if (n.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(n.tagName)) schedule(n);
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
