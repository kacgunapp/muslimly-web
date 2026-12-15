#!/usr/bin/env bash
# Aylık yenileme (G283): şehir vakit sayfaları + sitemap + kapılar. Her ayın 1'inde çalıştır, sonra commit + push.
#   bash yenile.sh                 # içinde bulunulan ay (Europe/Istanbul)
#   bash yenile.sh --ay 2027-01 --gun 2027-01-01
#   NUR_REF=<yayınlanmış sürüm commit'i> bash yenile.sh   # G312: vakit + ülke → yöntem tablosu o commit'ten (önerilen; yoksa ../nur çalışma ağacı)
# Gerekenler: ../nur (ya da NUR=yol) ve onun node_modules'ü (esbuild). Ağ gerekmez.
set -euo pipefail
cd "$(dirname "$0")"
node motor/paketle.mjs
node motor/ramazan-cek.mjs
node vakit-uret.mjs "$@"
node uret.js
bash kapi.sh
