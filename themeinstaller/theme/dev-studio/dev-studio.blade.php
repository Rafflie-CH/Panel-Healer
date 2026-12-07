<!DOCTYPE html>
<html lang="id" class="dark" data-nz-glass="2">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Dev Studio · RafzHost Nusantara</title>
    <link rel="icon" href="/themes/nusantara/icon.svg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/lib/codemirror.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/theme/material-darker.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/fold/foldgutter.css">
    <link rel="stylesheet" href="/themes/nusantara/dev-studio.css?v=14.6">
</head>
<body>
<div class="ds-shell">
    <header class="ds-top">
        <a class="ds-brand" href="/">
            <img src="/themes/nusantara/logo.svg" alt="RafzHost Nusantara">
        </a>
        <div class="ds-top-mid">
            <span class="ds-badge">DEV STUDIO</span>
            <select id="ds-server" aria-label="Pilih server"></select>
            <button id="ds-connect" class="ds-btn ghost" title="Muat ulang daftar berkas">Muat ulang</button>
        </div>
        <div class="ds-top-end">
            <button id="ds-ai-settings" class="ds-btn ghost" title="Pengaturan provider AI"><span class="full">Provider AI</span><span class="short">⚙ AI</span></button>
            <button id="ds-tree-toggle" class="ds-btn ghost only-mobile" title="Berkas" aria-pressed="false">Berkas</button>
            <button id="ds-ai-toggle" class="ds-btn" aria-pressed="false">AI Agent</button>
            <a class="ds-btn ghost" href="/">Panel</a>
        </div>
    </header>

    <main class="ds-main">
        <aside class="ds-tree" aria-label="Berkas server">
            <div class="ds-tree-head">
                <span>BERKAS</span>
                <div class="ds-tree-actions">
                    <button id="ds-new-file" title="Berkas baru">+ file</button>
                    <button id="ds-new-folder" title="Folder baru">+ folder</button>
                </div>
            </div>
            <div id="ds-crumbs" class="ds-crumbs">/</div>
            <div id="ds-tree-list" class="ds-tree-list"></div>
            <div class="ds-console">
                <input id="ds-cmd" type="text" placeholder="perintah konsol…" autocomplete="off">
                <button id="ds-cmd-send" type="button" title="Kirim ke konsol server">▶</button>
            </div>
        </aside>

        <section class="ds-editor" data-view="edit">
            <div class="ds-editor-head">
                <div class="ds-seg" role="group" aria-label="Mode editor">
                    <button id="ds-view-edit" class="ds-seg-btn ds-btn-active" aria-pressed="true" title="Mode kode">Kode</button>
                    <button id="ds-view-files" class="ds-seg-btn" aria-pressed="false" title="Manajer berkas">Berkas</button>
                </div>
                <div id="ds-etools" class="ds-etools" role="toolbar" aria-label="Alat editor">
                    <button type="button" data-act="save" title="Simpan (Ctrl+S)">Simpan</button>
                    <span class="ds-tool-sep"></span>
                    <button type="button" data-act="undo" title="Urungkan (Ctrl+Z)">↶</button>
                    <button type="button" data-act="redo" title="Ulangi (Ctrl+Shift+Z)">↷</button>
                    <span class="ds-tool-sep"></span>
                    <button type="button" data-act="find" title="Cari (Ctrl+F)">Cari</button>
                    <button type="button" data-act="replace" title="Cari &amp; ganti (Ctrl+H)">Ganti</button>
                    <button type="button" data-act="goto" title="Lompat baris (Ctrl+G)">Baris</button>
                    <button type="button" data-act="grep" title="Cari di semua berkas (Ctrl+Shift+F)">Cari file</button>
                    <span class="ds-tool-sep"></span>
                    <button type="button" data-act="palette" title="Palet perintah (Ctrl+Shift+P)">Perintah</button>
                    <button type="button" data-act="quickopen" title="Buka berkas cepat (Ctrl+P)">Buka cepat</button>
                    <button type="button" data-act="outline" title="Daftar simbol">Outline</button>
                    <span class="ds-tool-sep"></span>
                    <button type="button" data-act="comment" title="Komentar (Ctrl+/)">Komentar</button>
                    <button type="button" data-act="duplicate" title="Duplikat baris (Ctrl+D)">Duplikat</button>
                    <button type="button" data-act="moveup" title="Pindah baris naik (Alt+↑)">↑</button>
                    <button type="button" data-act="movedown" title="Pindah baris turun (Alt+↓)">↓</button>
                    <button type="button" data-act="format" title="Rapikan indentasi">Rapikan</button>
                    <button type="button" data-act="wrap" title="Bungkus baris">Bungkus</button>
                    <button type="button" data-act="fold" title="Lipat semua blok">Lipat</button>
                    <span class="ds-tool-sep"></span>
                    <button type="button" data-act="diff" title="Bandingkan dengan berkas lain">Banding</button>
                    <button type="button" data-act="hex" title="Hex viewer">Hex</button>
                    <button type="button" data-act="shortcuts" title="Pintasan (F1)">F1</button>
                </div>
            </div>

            <div id="ds-tabs" class="ds-tabs"></div>

            <div id="ds-findbar" class="ds-findbar" hidden data-replace="false">
                <input id="ds-find-q" type="text" placeholder="Cari…" autocomplete="off" aria-label="Kata kunci pencarian">
                <input id="ds-find-r" type="text" placeholder="Ganti dengan…" autocomplete="off" aria-label="Teks pengganti">
                <button type="button" data-find="prev" title="Sebelumnya (Shift+Enter)">↑</button>
                <button type="button" data-find="next" title="Berikutnya (Enter)">↓</button>
                <button type="button" data-find="replace" title="Ganti satu">Ganti</button>
                <button type="button" data-find="replaceAll" title="Ganti semua">Ganti semua</button>
                <label class="ds-opt"><input type="checkbox" id="ds-find-regex"> regex</label>
                <label class="ds-opt"><input type="checkbox" id="ds-find-case"> Aa</label>
                <label class="ds-opt"><input type="checkbox" id="ds-find-word"> kata</label>
                <span id="ds-find-count" class="ds-find-count"></span>
                <button type="button" data-find="close" title="Tutup (Esc)">×</button>
            </div>

            <div class="ds-editor-wrap">
                <textarea id="ds-code" spellcheck="false" placeholder="Pilih berkas di kiri, atau buat berkas baru."></textarea>
                <div id="ds-empty" class="ds-empty">
                    <h2>Editor siap</h2>
                    <p>Pilih berkas dari panel kiri. Simpan dengan <kbd>Ctrl</kbd> + <kbd>S</kbd>.</p>
                    <p class="ds-empty-keys"><kbd>Ctrl+P</kbd> buka cepat · <kbd>Ctrl+Shift+P</kbd> perintah · <kbd>F1</kbd> pintasan</p>
                </div>
            </div>

            <section id="ds-manager" class="ds-files" hidden aria-label="Manajer berkas">
                <div class="ds-files-bar">
                    <button type="button" id="dsm-up" class="dsm-icon" title="Naik satu folder">↑</button>
                    <div id="dsm-path" class="dsm-path"></div>
                    <button type="button" id="dsm-fav" class="dsm-icon" title="Favorit">★</button>
                    <button type="button" id="dsm-reload" class="dsm-icon" title="Muat ulang (F5)">⟳</button>
                </div>
                <div class="ds-files-bar second">
                    <input id="dsm-filter" type="search" placeholder="Saring nama berkas…" aria-label="Saring nama">
                    <label class="ds-opt"><input type="checkbox" id="dsm-hidden"> berkas tersembunyi</label>
                    <button type="button" id="dsm-sort" class="dsm-btn">Urut: nama ↑</button>
                    <button type="button" id="dsm-findname" class="dsm-btn" title="Cari nama di semua folder">Cari nama</button>
                    <button type="button" id="dsm-newfile" class="dsm-btn">+ Berkas</button>
                    <button type="button" id="dsm-newfolder" class="dsm-btn">+ Folder</button>
                    <button type="button" id="dsm-upload" class="dsm-btn gold">Unggah</button>
                </div>
                <div id="dsm-bulk" class="dsm-bulk" data-empty="true">
                    <span id="dsm-selinfo">Belum ada yang dipilih</span>
                    <button type="button" data-act="open">Buka</button>
                    <button type="button" data-act="rename">Ubah nama</button>
                    <button type="button" data-act="batchrename">Nama massal</button>
                    <button type="button" data-act="copy">Salin</button>
                    <button type="button" data-act="cut">Potong</button>
                    <button type="button" data-act="paste">Tempel</button>
                    <button type="button" data-act="duplicate">Duplikat</button>
                    <button type="button" data-act="compress">Kompres</button>
                    <button type="button" data-act="extract">Ekstrak</button>
                    <button type="button" data-act="download">Unduh</button>
                    <button type="button" data-act="props">Properti</button>
                    <button type="button" data-act="delete" class="danger">Hapus</button>
                    <button type="button" data-act="clear">Bersihkan pilihan</button>
                </div>
                <div class="dsm-head" aria-hidden="true">
                    <span class="dsm-check"></span>
                    <span class="dsm-ico"></span>
                    <span class="dsm-nm">Nama</span>
                    <span class="dsm-size">Ukuran</span>
                    <span class="dsm-time">Diubah</span>
                    <span class="dsm-mode">Izin</span>
                </div>
                <div id="dsm-list" class="dsm-list" tabindex="0"></div>
                <progress id="dsm-progress" class="dsm-progress" max="100" value="0" hidden></progress>
                <div class="dsm-foot">
                    <span id="dsm-count">0 item</span>
                    <span class="dsm-tip">Klik untuk pilih · Ctrl/Shift untuk banyak · klik dua kali untuk buka · seret berkas ke sini untuk unggah</span>
                </div>
                <input type="file" id="dsm-file" multiple hidden>
            </section>

            <footer class="ds-status">
                <span id="ds-status-path">—</span>
                <span id="ds-status-pos">Ln 1, Col 1</span>
                <span id="ds-status-sel">0 baris</span>
                <span id="ds-status-mode">plain</span>
                <span id="ds-status-eol">LF</span>
                <span id="ds-status-indent">spasi 4</span>
                <span id="ds-status-size">0 B</span>
                <span id="ds-status-msg" class="ds-status-msg"></span>
            </footer>
        </section>

        <aside id="ds-ai" class="ds-ai" aria-label="AI agent">
            <div class="ds-ai-head">
                <div>
                    <strong>AI Agent</strong>
                    <small id="ds-ai-model-label">belum diatur</small>
                </div>
                <button id="ds-ai-clear" class="ds-btn ghost tiny" title="Bersihkan percakapan">Bersihkan</button>
            </div>
            <div class="ds-ai-quick">
                <button data-act="explain">Jelaskan</button>
                <button data-act="fix">Perbaiki bug</button>
                <button data-act="refactor">Refactor</button>
                <button data-act="test">Buat tes</button>
                <button data-act="review">Review</button>
                <button data-act="optimize">Optimasi</button>
            </div>
            <div id="ds-chat" class="ds-chat"></div>
            <div class="ds-compose">
                <textarea id="ds-prompt" rows="3" placeholder="Tanya apa saja tentang berkas ini… (Ctrl+Enter untuk kirim)"></textarea>
                <div class="ds-compose-row">
                    <label class="ds-include"><input type="checkbox" id="ds-include-file" checked> sertakan berkas aktif</label>
                    <button id="ds-send" class="ds-btn gold">Kirim</button>
                </div>
            </div>
        </aside>
    </main>

    <div id="ds-palette" class="ds-palette" hidden>
        <div class="ds-palette-card">
            <div class="ds-palette-top">
                <span id="ds-palette-mode">PERINTAH</span>
                <input id="ds-palette-q" type="text" placeholder="Ketik perintah atau nama berkas…" autocomplete="off" aria-label="Palet perintah">
            </div>
            <div id="ds-palette-list" class="ds-palette-list"></div>
            <div class="ds-palette-foot"><kbd>↑</kbd><kbd>↓</kbd> pilih · <kbd>Enter</kbd> jalankan · <kbd>Esc</kbd> tutup</div>
        </div>
    </div>

    <div id="ds-modal" class="ds-modal" hidden>
        <div class="ds-modal-card">
            <h3>Provider AI</h3>
            <p class="ds-muted">Kompatibel dengan API OpenAI. Kunci disimpan hanya di peramban Anda (localStorage), tidak dikirim ke server panel.</p>
            <label>Preset
                <select id="ds-preset">
                    <option value="https://api.openai.com/v1|gpt-4o-mini">OpenAI</option>
                    <option value="https://freebuff.com/api/v1/paid|gpt-4o-mini">Freebuff API</option>
                    <option value="https://openrouter.ai/api/v1|openai/gpt-4o-mini">OpenRouter</option>
                    <option value="https://api.groq.com/openai/v1|llama-3.3-70b-versatile">Groq</option>
                    <option value="https://api.deepseek.com/v1|deepseek-chat">DeepSeek</option>
                    <option value="https://api.together.xyz/v1|meta-llama/Llama-3.3-70B-Instruct-Turbo">Together</option>
                    <option value="http://127.0.0.1:11434/v1|llama3.1">Ollama (lokal)</option>
                    <option value="custom">Custom…</option>
                </select>
            </label>
            <label>Base URL <input id="ds-base" type="text" placeholder="https://api.openai.com/v1"></label>
            <label>Model <input id="ds-model" type="text" placeholder="gpt-4o-mini"></label>
            <label>API Key <input id="ds-key" type="password" placeholder="sk-…" autocomplete="off"></label>
            <label>Temperature <input id="ds-temp" type="number" min="0" max="2" step="0.1" value="0.3"></label>
            <div class="ds-modal-actions">
                <button id="ds-cancel" class="ds-btn ghost">Batal</button>
                <button id="ds-save" class="ds-btn gold">Simpan</button>
            </div>
        </div>
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/lib/codemirror.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/edit/closebrackets.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/edit/matchbrackets.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/selection/active-line.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/search/searchcursor.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/fold/foldcode.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/fold/foldgutter.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/fold/brace-fold.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/fold/comment-fold.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/addon/fold/xml-fold.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/clike/clike.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/javascript/javascript.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/css/css.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/xml/xml.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/htmlmixed/htmlmixed.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/php/php.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/yaml/yaml.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/shell/shell.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/python/python.js"></script>
<script src="https://cdn.jsdelivr.net/npm/codemirror@5.65.16/mode/markdown/markdown.js"></script>
<script>
window.NZ_DS = {
    servers: @json($servers),
    token: @json($token),
    user: @json($username),
    csrf: @json(csrf_token()),
};
</script>
<script src="/themes/nusantara/dev-studio.js?v=14.6"></script>
<script src="/themes/nusantara/dev-ui.js?v=14.6"></script>
<script src="/themes/nusantara/dev-files.js?v=14.6"></script>
<script src="/themes/nusantara/dev-tools.js?v=14.6"></script>
</body>
</html>
