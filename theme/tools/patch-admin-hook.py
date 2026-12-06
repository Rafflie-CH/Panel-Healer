import io, sys

p, v = sys.argv[1], sys.argv[2]
s = io.open(p, encoding="utf-8").read()

hook = (
    "            ->renderHook(\n"
    "                \\Filament\\View\\Components\\PanelsRenderHook::HEAD_END,\n"
    "                fn () => \\Illuminate\\Support\\Facades\\Blade::render(\n"
    "                    '<link rel=\"stylesheet\" href=\"/themes/nusantara/admin.css?v=%s\">'\n"
    "                    .'<link rel=\"stylesheet\" href=\"/themes/nusantara/toolkit.css?v=%s\">'\n"
    "                    .'<script defer src=\"/themes/nusantara/admin.js?v=%s\"></script>'\n"
    "                    .'<script defer src=\"/themes/nusantara/toolkit.js?v=%s\"></script>'\n"
    "                    .'<script defer src=\"/themes/nusantara/gaul.js?v=%s\"></script>'\n"
    "                    .'<script defer src=\"/themes/nusantara/workspace.js?v=%s\"></script>'\n"
    "                    .'<script defer src=\"/themes/nusantara/update-panel.js?v=%s\"></script>'\n"
    "                ),\n"
    "            )\n"
) % (v, v, v, v, v, v, v)

needle = "            ->discoverResources("
if needle in s and "nusantara/admin.css" not in s:
    s = s.replace(needle, hook + needle, 1)
    io.open(p, "w", encoding="utf-8").write(s)
    print("[admin] hook aset Nusantara ditambahkan")
else:
    print("[admin] ga bisa nyisipin hook, cek manual")
