import io, re, sys

p, v = sys.argv[1], sys.argv[2]
s = io.open(p, encoding="utf-8").read()

for name in ["admin.css", "toolkit.css", "admin.js", "toolkit.js", "gaul.js", "workspace.js", "update-panel.js"]:
    s = re.sub(r'(/themes/nusantara/' + re.escape(name) + r')\?v=\d+', r'\1?v=' + v, s)

for key in ["toolkit.css", "toolkit.js", "gaul.js", "workspace.js", "update-panel.js"]:
    if '/themes/nusantara/' + key in s:
        continue
    if key.endswith(".css"):
        line = "                    .'<link rel=\"stylesheet\" href=\"/themes/nusantara/%s?v=%s\">'\n" % (key, v)
    else:
        line = "                    .'<script defer src=\"/themes/nusantara/%s?v=%s\"></script>'\n" % (key, v)
    anchor = "                    .'<script defer src=\"/themes/nusantara/admin.js"
    s = s.replace(anchor, line + anchor, 1)

io.open(p, "w", encoding="utf-8").write(s)
print("[admin] versi aset admin diperbarui")
