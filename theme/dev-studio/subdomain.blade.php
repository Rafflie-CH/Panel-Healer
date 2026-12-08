<!DOCTYPE html>
<html lang="id" class="dark" data-nz-glass="2">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ $csrf }}">
    <title>Subdomain Manager · RafzHost Nusantara</title>
    <link rel="icon" href="/themes/nusantara/icon.svg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        :root {
            --gold: #e3b04b;
            --gold-soft: #f4cf80;
            --ink: #e9f1f8;
            --muted: #93a8bb;
            --line: rgba(148, 178, 205, .18);
            --card: rgba(11, 27, 44, .82);
        }
        * { box-sizing: border-box; }
        body {
            margin: 0; min-height: 100vh; color: var(--ink);
            font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
            background: radial-gradient(1200px 600px at 15% -10%, rgba(35, 86, 128, .45), transparent 60%),
                        radial-gradient(900px 500px at 90% 0%, rgba(227, 176, 75, .12), transparent 55%),
                        #04101d;
        }
        .wrap { max-width: 1040px; margin: 0 auto; padding: 24px 18px 64px; }
        header.top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
        .brand { display: flex; align-items: center; gap: 10px; font-weight: 800; letter-spacing: .3px; }
        .brand img { height: 30px; }
        .badge { font-size: 10px; font-weight: 800; letter-spacing: 1px; padding: 4px 8px; border-radius: 999px; color: #22180a; background: linear-gradient(160deg, var(--gold-soft), #d9a13a); }
        .btn { border: 1px solid var(--line); background: rgba(148, 178, 205, .08); color: var(--ink); font: inherit; font-size: 12.5px; font-weight: 700; padding: 9px 14px; border-radius: 10px; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }
        .btn:hover { border-color: rgba(227, 176, 75, .4); }
        .btn.gold { background: linear-gradient(160deg, var(--gold-soft), #d9a13a); color: #22180a; border-color: transparent; }
        .btn.danger { color: #ffb2a0; border-color: rgba(226, 103, 75, .35); }
        .card { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 18px 20px; backdrop-filter: blur(18px); margin-bottom: 16px; }
        .card h2 { margin: 0 0 4px; font-size: 16px; }
        .card p.sub { margin: 0 0 14px; font-size: 12.5px; color: var(--muted); }
        .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; }
        label.field { display: flex; flex-direction: column; gap: 6px; font-size: 11px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase; color: var(--muted); flex: 1 1 180px; }
        input, select {
            font: inherit; font-size: 13px; color: var(--ink); background: rgba(5, 16, 28, .82);
            border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; width: 100%;
        }
        input:focus, select:focus { outline: 2px solid rgba(227, 176, 75, .45); outline-offset: 1px; }
        .suffix { display: flex; align-items: center; gap: 6px; }
        .suffix span { font-size: 12.5px; color: var(--gold-soft); font-weight: 700; white-space: nowrap; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid var(--line); }
        th { font-size: 10.5px; letter-spacing: .6px; text-transform: uppercase; color: var(--muted); }
        td.fqdn { font-weight: 700; color: var(--gold-soft); }
        .empty { padding: 18px 6px; color: var(--muted); font-size: 13px; }
        .msg { margin-top: 12px; font-size: 12.5px; min-height: 1em; }
        .msg.ok { color: #7ef0b5; }
        .msg.err { color: #ffb2a0; }
        .note { font-size: 12px; color: var(--muted); line-height: 1.6; }
        .pill { display: inline-block; font-size: 10.5px; font-weight: 700; padding: 3px 8px; border-radius: 999px; border: 1px solid var(--line); }
        .grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    </style>
</head>
<body>
<div class="wrap">
    <header class="top">
        <div class="brand">
            <img src="/themes/nusantara/logo.svg" alt="RafzHost Nusantara">
            <span class="badge">SUBDOMAIN</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="btn" href="/">← Panel</a>
            <a class="btn" href="/dev-studio">Dev Studio</a>
        </div>
    </header>

    @if(!$configured)
        <div class="card">
            <h2>Subdomain manager belum aktif</h2>
            <p class="sub">Admin belum nyetel domain, zone Cloudflare, IP server, dan token API. Setelah diset, user bisa bikin subdomain sendiri di sini.</p>
            @if(!$isAdmin)
                <p class="note">Hubungi admin panel biar fitur ini dinyalain.</p>
            @endif
        </div>
    @endif

    <div class="card">
        <h2>Bikin subdomain</h2>
        <p class="sub">Pilih server, tulis nama subdomain, lalu simpan. Rekaman DNS (A + SRV Minecraft) dibikin otomatis lewat Cloudflare.</p>
        <form id="form-add">
            <div class="row">
                <label class="field" style="flex:2 1 260px">Nama subdomain
                    <span class="suffix">
                        <input id="name" name="name" placeholder="contoh: survival" pattern="[a-z0-9]([a-z0-9-]{0,30}[a-z0-9])?" required>
                        <span>{{ $baseDomain ? '.'.$baseDomain : '.domain-kamu' }}</span>
                    </span>
                </label>
                <label class="field">Server
                    <select id="server_id" name="server_id" required>
                        @forelse($servers as $server)
                            <option value="{{ $server->id }}">{{ $server->name }}</option>
                        @empty
                            <option value="">Belum ada server</option>
                        @endforelse
                    </select>
                </label>
                <label class="field" style="flex:0 1 140px">Port SRV
                    <input id="port" name="port" type="number" min="1" max="65535" placeholder="25565">
                </label>
                <button class="btn gold" type="submit" id="submit-add">Bikin subdomain</button>
            </div>
            <p class="msg" id="msg-add"></p>
        </form>
    </div>

    <div class="card">
        <h2>Subdomain kamu</h2>
        <p class="sub">Daftar subdomain yang nempel ke server lu. Hapus di sini juga ngehapus record DNS-nya.</p>
        <div id="list"><div class="empty">Lagi muat…</div></div>
    </div>

    @if($isAdmin)
    <div class="card">
        <h2>Setelan admin</h2>
        <p class="sub">Token Cloudflare butuh izin <span class="pill">Zone → DNS → Edit</span>. Token disimpan terenkripsi di panel.</p>
        <form id="form-settings">
            <div class="grid2">
                <label class="field">Domain dasar
                    <input id="s-domain" value="{{ $settings['domain'] }}" placeholder="rafzhost.my.id" required>
                </label>
                <label class="field">Zone ID
                    <input id="s-zone" value="{{ $settings['zone'] }}" placeholder="32 karakter zone Cloudflare" required>
                </label>
                <label class="field">IP tujuan
                    <input id="s-ip" value="{{ $settings['ip'] }}" placeholder="203.0.113.10" required>
                </label>
                <label class="field">Token Cloudflare {{ $settings['token_set'] ? '(udah diset, isi buat ganti)' : '' }}
                    <input id="s-token" type="password" autocomplete="new-password" placeholder="{{ $settings['token_set'] ? '••••••••' : 'token API' }}">
                </label>
            </div>
            <div class="row" style="margin-top:12px">
                <button class="btn gold" type="submit">Simpan setelan</button>
                <span class="msg" id="msg-settings"></span>
            </div>
        </form>
    </div>
    @endif
</div>

<script>
(function () {
    var csrf = document.querySelector('meta[name="csrf-token"]').content;
    var base = @json($baseDomain);

    function api(url, opts) {
        opts = opts || {};
        opts.credentials = 'same-origin';
        opts.headers = Object.assign({ 'Accept': 'application/json', 'X-CSRF-TOKEN': csrf }, opts.headers || {});
        return fetch(url, opts).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) {
                if (!r.ok) throw new Error(j.message || ('HTTP ' + r.status));
                return j;
            });
        });
    }
    function msg(el, text, ok) {
        el.textContent = text || '';
        el.className = 'msg' + (text ? (ok ? ' ok' : ' err') : '');
    }
    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function load() {
        var box = document.getElementById('list');
        api('/nusantara/subdomain/list').then(function (j) {
            var rows = j.subdomains || [];
            if (!rows.length) { box.innerHTML = '<div class="empty">Belum ada subdomain. Bikin satu di atas.</div>'; return; }
            var html = '<table><thead><tr><th>Subdomain</th><th>Server</th><th>Port</th><th>Aksi</th></tr></thead><tbody>';
            rows.forEach(function (r) {
                html += '<tr><td class="fqdn">' + esc(r.fqdn) + '</td><td>' + esc(r.server || '—') + '</td><td>' + (r.port || '—') + '</td>'
                    + '<td><button class="btn danger" data-del="' + r.id + '">Hapus</button></td></tr>';
            });
            box.innerHTML = html + '</tbody></table>';
            box.querySelectorAll('[data-del]').forEach(function (b) {
                b.addEventListener('click', function () {
                    if (!confirm('Hapus subdomain ini? Record DNS-nya juga ikut dihapus.')) return;
                    api('/nusantara/subdomain/' + b.dataset.del, { method: 'DELETE' }).then(function (j) {
                        load();
                    }).catch(function (e) { alert(e.message); });
                });
            });
        }).catch(function (e) { box.innerHTML = '<div class="empty">Gagal muat: ' + esc(e.message) + '</div>'; });
    }

    var add = document.getElementById('form-add');
    if (add) add.addEventListener('submit', function (e) {
        e.preventDefault();
        var out = document.getElementById('msg-add');
        var btn = document.getElementById('submit-add');
        btn.disabled = true;
        msg(out, 'Lagi bikin record…', true);
        api('/nusantara/subdomain', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: document.getElementById('name').value.trim().toLowerCase(),
                server_id: document.getElementById('server_id').value,
                port: document.getElementById('port').value || null
            })
        }).then(function (j) {
            msg(out, j.message || 'Berhasil.', true);
            add.reset();
            load();
        }).catch(function (err) { msg(out, err.message, false); })
          .finally(function () { btn.disabled = false; });
    });

    var set = document.getElementById('form-settings');
    if (set) set.addEventListener('submit', function (e) {
        e.preventDefault();
        var out = document.getElementById('msg-settings');
        msg(out, 'Lagi nyimpen…', true);
        api('/nusantara/subdomain/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                domain: document.getElementById('s-domain').value.trim().toLowerCase(),
                zone: document.getElementById('s-zone').value.trim(),
                ip: document.getElementById('s-ip').value.trim(),
                token: document.getElementById('s-token').value
            })
        }).then(function (j) { msg(out, j.message || 'Tersimpan.', true); base = document.getElementById('s-domain').value; })
          .catch(function (err) { msg(out, err.message, false); });
    });

    load();
})();
</script>
</body>
</html>
