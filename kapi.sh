#!/usr/bin/env bash
# Site kapıları (G282 + G283): üretici deterministik, dil yapısı 48/48, gizlilik, Ramazan (48 sayfa + iCal), şehir vakitleri = motor, hreflang/sitemap, bayat testi.
set -uo pipefail
cd "$(dirname "$0")"
hata=0
kos() { local ad="$1"; shift; if out=$("$@" 2>&1); then echo "$out" | tail -1; else echo "$out" | tail -8; echo "  ✗ $ad BAŞARISIZ"; hata=$((hata+1)); fi; }
a=$(cat index.html en/ramazan-2027.html sitemap.xml | md5); node uret.js >/dev/null; b=$(cat index.html en/ramazan-2027.html sitemap.xml | md5)
if [ "$a" = "$b" ]; then echo "  ✓ uret.js deterministik"; else echo "  ✗ uret.js deterministik değil"; hata=$((hata+1)); fi
d=0; for k in $(node -e 'console.log(require("./dil/acik.json").join(" "))'); do node dogrula.js "$k" >/dev/null || d=$((d+1)); done
if [ $d -eq 0 ]; then echo "  ✓ dil yapısı 48/48"; else echo "  ✗ dil yapısı: $d dil hatalı"; hata=$((hata+1)); fi
kos gizlilik node gizlilik-denetim.js
kos ramazan node ramazan-denetim.js
[ -f motor/.paket/motor.mjs ] || node motor/paketle.mjs >/dev/null
kos vakit node vakit-denetim.mjs
kos bayat node vakit-bayat.test.js
kos hreflang node hreflang-denetim.js
if [ $hata -eq 0 ]; then echo "KAPI: GEÇTİ (0 hata)"; else echo "KAPI: $hata kapı BAŞARISIZ"; fi
exit $hata
