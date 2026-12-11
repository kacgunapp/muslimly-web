/* ============================================================
   Şehir namaz vakti sayfaları (G283 P-20 pilotu): 30 şehir × 5 dil (tr, en, ar, id, ur) + 5 dizin sayfası.
   Vakitler nur uygulamasının KENDİ motoruyla üretilir (motor/paketle.mjs → nur/src/lib/vakit.js, konum.js, bolge.js);
   burada formül yoktur. Yöntem ve ikindi kuralı uygulamanın ilk kurulum varsayılanıyla aynı: bosDurum() + konumUygula().

   AYLIK YENİLEME (her ayın 1'inde, ~1 dk):
     node motor/paketle.mjs          # nur/src'den motoru paketler (NUR=~/apps/nur varsayılan: ../nur)
     node vakit-uret.mjs             # içinde bulunulan ay (Europe/Istanbul takvimi) — ya da: --ay 2027-01 --gun 2027-01-01
     node uret.js                    # sitemap + altbilgi bağlantıları (vakit sayfa listesini ek/vakit-sayfalar.json'dan okur)
     node vakit-denetim.mjs && node hreflang-denetim.js   # site değeri = motor değeri, hreflang 0 hata
   Ya da tek komut: bash yenile.sh
   ============================================================ */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const KOK = path.dirname(fileURLToPath(import.meta.url));
const arg = (ad, vars) => { const i = process.argv.indexOf(`--${ad}`); return i > 0 ? process.argv[i + 1] : vars; };
const m = await import(path.join(KOK, "motor/.paket/motor.mjs"));
const KAYNAK = JSON.parse(fs.readFileSync(path.join(KOK, "motor/.paket/kaynak.json"), "utf8"));
const T = JSON.parse(fs.readFileSync(path.join(KOK, "ek/vakit-metin.json"), "utf8"));
const SITE = "https://kacgunapp.github.io/muslimly-web/";
const APPSTORE = "https://apps.apple.com/app/id6816156811";
const DILLER = ["tr", "en", "ar", "id", "ur"], RTL = ["ar", "ur"];
const VAKIT = ["imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi"];
const istTarih = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
const GUN = arg("gun", istTarih(new Date()));                 // üretim günü (YYYY-MM-DD)
const AY = arg("ay", GUN.slice(0, 7));                         // tablo ayı (YYYY-MM)
const CIKTI = path.resolve(arg("cikti", KOK));
const [YIL, AYNO] = AY.split("-").map(Number);
if (!(YIL > 2000 && AYNO >= 1 && AYNO <= 12)) throw new Error(`--ay geçersiz: ${AY}`);
if (GUN.slice(0, 7) !== AY) throw new Error(`--gun (${GUN}) --ay (${AY}) içinde olmalı: sayfadaki günün vakitleri tablo ayından`);

const kacis = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const doldur = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : `{${k}}`));
const utcGun = (s) => { const [y, a, g] = s.split("-").map(Number); return new Date(Date.UTC(y, a - 1, g)); };
const yerelOgle = (s) => { const [y, a, g] = s.split("-").map(Number); return new Date(y, a - 1, g, 12); };
const iso = (y, a, g) => `${y}-${String(a).padStart(2, "0")}-${String(g).padStart(2, "0")}`;

/* Şehirler: uygulamanın SEHIRLER listesinden (konum, saat dilimi, önerilen yöntem); listede olmayan 6 şehir için koordinat + saat dilimi
   ek/vakit-metin.json'da, yöntem uygulamada o ülkenin şehirlerine atanmış yöntem (Endonezya → endonezya, Pakistan → karaci, Birleşik Krallık → mwl). */
const SEHIR = T.sehirler.map((s) => {
  const k = m.SEHIRLER.find((x) => x[0] === s.ad);
  const konum = k ? { ad: k[0], ulke: k[1], lat: k[2], lng: k[3], tz: k[4], metot: k[5] }
    : { ad: s.ad, ulke: s.ulke, lat: s.lat, lng: s.lng, tz: s.tz };
  if (!k) {                                    // ülkenin uygulamadaki yöntemi (o ülkenin listedeki şehirlerinde tek yöntem); yoksa GPS yolu (en yakın şehir)
    const ulkeMetot = [...new Set(m.SEHIRLER.filter((x) => x[1] === konum.ulke).map((x) => x[5]))];
    konum.metot = ulkeMetot.length === 1 ? ulkeMetot[0] : m.onerilenMetot(konum);
  }
  return { ...s, listede: !!k, konum };
});
if (SEHIR.length !== 30) throw new Error(`30 şehir bekleniyor: ${SEHIR.length}`);
if (new Set(SEHIR.map((s) => s.slug)).size !== 30) throw new Error("slug tekrar ediyor");

/* Uygulamanın ilk kurulum ayarları: varsayılan durum + konum uygulanır (bölge mezhebi → ikindi kuralı; metot null → şehrin yöntemi) */
function ayarlar(konum) { const s = m.bosDurum(); m.konumUygula(s, konum); return s.ayarlar; }

const sehirAd = (s, L) => (s.listede ? m.sehirAdi(s.ad, L) : s.yerel[L]);
const yol = (L, slug) => `${L === "tr" ? "" : L + "/"}${T.dil[L].klasor}/${slug ? slug + ".html" : ""}`;
const url = (L, slug) => SITE + yol(L, slug);

const sayfalar = [], tsv = ["sehir\tslug\tulke\tlat\tlng\ttz\tmetot\tikindi\ttarih\t" + VAKIT.join("\t")];
const SITE_DIL = Object.fromEntries(DILLER.map((L) => [L, JSON.parse(fs.readFileSync(path.join(KOK, "dil", `${L}.json`), "utf8"))]));

function sayfa(L, s, hesap) {
  m.dilAyarla(L, { zorla: true });
  const t = T.dil[L], d = SITE_DIL[L], R = (x) => m.yerelRakam(String(x));
  const nf = (n, k) => new Intl.NumberFormat(m.yerelEtiket(), { minimumFractionDigits: k, maximumFractionDigits: k }).format(n);
  const ad = sehirAd(s, L), ulke = m.ulkeAdi(s.konum.ulke), ayAd = m.tarih(yerelOgle(`${AY}-15`), "ayYil");
  const VA = Object.fromEntries(VAKIT.map((k) => [k, m.ç(k)]));
  const met = m.METOTLAR[hesap.metot], kural = m.ikindiKurali(hesap.ayarlar.mezhep, hesap.metot, hesap.ayarlar.ikindi);
  const aciMetni = R(doldur(met.yatsiDk != null ? t.aciDk : t.aci, { imsakAd: VA.imsak, yatsiAd: VA.yatsi, aksamAd: VA.aksam, f: met.fecr, y: met.yatsi, dk: met.yatsiDk }));
  const ofs = m.tzFarki(s.konum.tz, utcGun(GUN)), ofsStr = `UTC${ofs >= 0 ? "+" : "−"}${String(Math.floor(Math.abs(ofs))).padStart(2, "0")}:${String(Math.round((Math.abs(ofs) % 1) * 60)).padStart(2, "0")}`;
  const aci = m.kibleAcisi(s.konum.lat, s.konum.lng), km = m.kibleMesafe(s.konum.lat, s.konum.lng);
  const baslik = doldur(t.baslik, { sehir: ad });
  const meta = R(doldur(t.meta, { sehir: ad, ulke, ay: ayAd, vakitler: VAKIT.map((k) => VA[k]).join(", "), yontem: met.ad }));
  const gunEt = (g) => new Intl.DateTimeFormat(m.yerelEtiket(), { day: "numeric", weekday: "short", timeZone: "UTC" }).format(utcGun(g));
  const bugun = hesap.gunler.find((g) => g.tarih === GUN);
  const k = L === "tr" ? "../" : "../../", dk = "../";             // k: site kökü, dk: dil kökü
  const diger = SEHIR.filter((x) => x.slug !== s.slug).map((x) => `<a href="${x.slug}.html">${kacis(sehirAd(x, L))}</a>`).join("\n      ");
  const html = `<!doctype html>
<html lang="${L}" dir="${RTL.includes(L) ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${kacis(`${baslik} — ${ayAd} | Muslimly`)}</title>
<meta name="description" content="${kacis(meta)}">
<meta name="theme-color" content="#2A1750">
<link rel="canonical" href="${url(L, s.slug)}">
${DILLER.map((x) => `<link rel="alternate" hreflang="${x}" href="${url(x, s.slug)}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${url("en", s.slug)}">
<link rel="icon" href="${k}favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="${k}favicon.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="${k}apple-touch-icon.png">
<link rel="stylesheet" href="${k}style.css">
<script src="${k}vakit-bayat.js" defer></script>
</head>
<body>
<header class="ust">
  <div class="ic">
    <a class="marka" href="${dk}"><img src="${k}favicon.png" alt="" width="36" height="36">Muslimly</a>
    <nav aria-label="Site">
      <a href="${dk}">${kacis(d.nav.tanitim)}</a>
      <a href="./" aria-current="page">${kacis(t.hub)}</a>
      <a href="${dk}destek.html">${kacis(d.nav.destek)}</a>
    </nav>
  </div>
</header>
<main class="ic vakit" data-ay="${AY}" data-gun="${GUN}" data-tz="${s.konum.tz}">
  <nav class="diller-satir" aria-label="${kacis(d.nav.dil)}">${DILLER.map((x) => (x === L ? `<span aria-current="true" lang="${x}">${kacis(SITE_DIL[x].ad)}</span>` : `<a href="${k}${yol(x, s.slug)}" lang="${x}" hreflang="${x}">${kacis(SITE_DIL[x].ad)}</a>`)).join("\n    ")}</nav>
  <h1>${kacis(baslik)}</h1>
  <p class="tarih">${kacis(ulke)} · ${kacis(ayAd)}</p>
  <p class="bayat-uyari" hidden>${kacis(R(doldur(t.bayat, { ay: ayAd })))}</p>
  <section class="bugun" aria-labelledby="gun-baslik">
    <h2 id="gun-baslik">${kacis(R(doldur(t.gunBaslik, { tarih: m.tarih(yerelOgle(GUN), "uzun") })))} <span class="bugun-eki" hidden>(${kacis(t.bugunEki)})</span></h2>
    <ul class="vakitler">
${VAKIT.map((x) => `      <li data-vakit="${x}"><span>${kacis(VA[x])}</span><strong>${kacis(R(m.saat(bugun.v[x])))}</strong></li>`).join("\n")}
    </ul>
  </section>
  <h2>${kacis(R(doldur(t.ayTablo, { ay: ayAd })))}</h2>
  <div class="tablo-kap">
  <table class="aylik">
    <thead><tr><th scope="col">${kacis(t.gun)}</th>${VAKIT.map((x) => `<th scope="col">${kacis(VA[x])}</th>`).join("")}</tr></thead>
    <tbody>
${hesap.gunler.map((g) => `      <tr data-tarih="${g.tarih}"><th scope="row">${kacis(R(gunEt(g.tarih)))}</th>${VAKIT.map((x) => `<td>${kacis(R(m.saat(g.v[x])))}</td>`).join("")}</tr>`).join("\n")}
    </tbody>
  </table>
  </div>
  <section class="sehir-bilgi" aria-labelledby="bilgi-baslik">
    <h2 id="bilgi-baslik">${kacis(t.bilgi)}</h2>
    <dl>
      <dt>${kacis(t.yontem)}</dt><dd>${kacis(met.ad)} <small>(${kacis(aciMetni)})</small></dd>
      <dt>${kacis(doldur(t.ikindi, { ikindiAd: VA.ikindi }))}</dt><dd>${kacis(m.ASR_YONTEM[kural].ad)}</dd>
      <dt>${kacis(t.saatDilimi)}</dt><dd><span dir="ltr">${kacis(s.konum.tz)} (${kacis(R(ofsStr))})</span></dd>
      <dt>${kacis(t.koordinat)}</dt><dd><span dir="ltr">${kacis(nf(s.konum.lat, 4))}, ${kacis(nf(s.konum.lng, 4))}</span></dd>
      <dt>${kacis(t.kible)}</dt><dd>${kacis(R(doldur(t.kibleDeger, { aci: nf(aci, 1), km: nf(km, 0) })))}</dd>
    </dl>
    <p class="tarih">${kacis(t.not)}</p>
    <p class="tarih">${kacis(t.yontemNot)}</p>
  </section>
  <section class="iletisim">
    <p>${kacis(t.uygulama)}</p>
    <a class="rozet" href="${APPSTORE}">${kacis(d.kahraman.rozet)}</a>
  </section>
  <nav class="diger-sehir" aria-label="${kacis(t.diger)}">
    <h2>${kacis(t.diger)}</h2>
    <p>
      ${diger}
    </p>
  </nav>
  <p class="tarih">${kacis(R(doldur(t.uretim, { tarih: m.tarih(yerelOgle(GUN), "uzun") })))}</p>
</main>
<footer>
  <div class="ic">
    <span>${kacis(d.telif)}</span>
    <a href="${dk}">${kacis(d.nav.tanitim)}</a>
    <a href="${dk}gizlilik.html">${kacis(d.nav.gizlilik)}</a>
  </div>
</footer>
</body>
</html>
`;
  return html;
}

function hub(L) {
  m.dilAyarla(L, { zorla: true });
  const t = T.dil[L], d = SITE_DIL[L], R = (x) => m.yerelRakam(String(x));
  const ayAd = m.tarih(yerelOgle(`${AY}-15`), "ayYil"), k = L === "tr" ? "../" : "../../", dk = "../";
  const gruplu = {};
  for (const s of SEHIR) (gruplu[s.konum.ulke] = gruplu[s.konum.ulke] || []).push(s);
  const baslik = t.hub;
  return `<!doctype html>
<html lang="${L}" dir="${RTL.includes(L) ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${kacis(`${baslik} — ${ayAd} | Muslimly`)}</title>
<meta name="description" content="${kacis(R(doldur(t.hubGiris, { ay: ayAd, n: SEHIR.length })))}">
<meta name="theme-color" content="#2A1750">
<link rel="canonical" href="${url(L, "")}">
${DILLER.map((x) => `<link rel="alternate" hreflang="${x}" href="${url(x, "")}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${url("en", "")}">
<link rel="icon" href="${k}favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="${k}favicon.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="${k}apple-touch-icon.png">
<link rel="stylesheet" href="${k}style.css">
</head>
<body>
<header class="ust">
  <div class="ic">
    <a class="marka" href="${dk}"><img src="${k}favicon.png" alt="" width="36" height="36">Muslimly</a>
    <nav aria-label="Site">
      <a href="${dk}">${kacis(d.nav.tanitim)}</a>
      <a href="./" aria-current="page">${kacis(t.hub)}</a>
      <a href="${dk}destek.html">${kacis(d.nav.destek)}</a>
    </nav>
  </div>
</header>
<main class="ic vakit">
  <nav class="diller-satir" aria-label="${kacis(d.nav.dil)}">${DILLER.map((x) => (x === L ? `<span aria-current="true" lang="${x}">${kacis(SITE_DIL[x].ad)}</span>` : `<a href="${k}${yol(x, "")}" lang="${x}" hreflang="${x}">${kacis(SITE_DIL[x].ad)}</a>`)).join("\n    ")}</nav>
  <h1>${kacis(baslik)}</h1>
  <p>${kacis(R(doldur(t.hubGiris, { ay: ayAd, n: SEHIR.length })))}</p>
${Object.entries(gruplu).map(([u, liste]) => `  <h2>${kacis(m.ulkeAdi(u))}</h2>
  <ul class="sehir-liste">
${liste.map((s) => `    <li><a href="${s.slug}.html">${kacis(sehirAd(s, L))}</a></li>`).join("\n")}
  </ul>`).join("\n")}
  <section class="iletisim">
    <p>${kacis(t.uygulama)}</p>
    <a class="rozet" href="${APPSTORE}">${kacis(d.kahraman.rozet)}</a>
  </section>
  <p class="tarih">${kacis(R(doldur(t.uretim, { tarih: m.tarih(yerelOgle(GUN), "uzun") })))}</p>
</main>
<footer>
  <div class="ic">
    <span>${kacis(d.telif)}</span>
    <a href="${dk}">${kacis(d.nav.tanitim)}</a>
    <a href="${dk}gizlilik.html">${kacis(d.nav.gizlilik)}</a>
  </div>
</footer>
</body>
</html>
`;
}

/* Hesap: şehir başına bir kez (dilden bağımsız); her gün uygulamanın gunVakitleri yoluyla (ekran, bildirim, imsakiye ile aynı yol) */
const gunSayisi = new Date(Date.UTC(YIL, AYNO, 0)).getUTCDate();
const HESAP = new Map();
for (const s of SEHIR) {
  const a = ayarlar(s.konum);
  const metot = a.metot || s.konum.metot;
  const gunler = [];
  for (let g = 1; g <= gunSayisi; g++) {
    const tarih = iso(YIL, AYNO, g), v = m.gunVakitleri(s.konum, utcGun(tarih), a);
    gunler.push({ tarih, v });
    tsv.push([s.ad, s.slug, s.konum.ulke, s.konum.lat, s.konum.lng, s.konum.tz, metot, m.ikindiKurali(a.mezhep, metot, a.ikindi), tarih, ...VAKIT.map((x) => m.saat(v[x]))].join("\t"));
  }
  HESAP.set(s.slug, { ayarlar: a, metot, gunler });
}

/* Eski ay sayfaları: yalnız bu betiğin klasörleri temizlenir (başka dosyaya dokunulmaz) */
for (const L of DILLER) {
  const dz = path.join(CIKTI, yol(L, ""));
  if (fs.existsSync(dz)) for (const f of fs.readdirSync(dz)) if (f.endsWith(".html")) fs.rmSync(path.join(dz, f));
  fs.mkdirSync(dz, { recursive: true });
  for (const s of SEHIR) { fs.writeFileSync(path.join(dz, `${s.slug}.html`), sayfa(L, s, HESAP.get(s.slug))); sayfalar.push({ dil: L, yol: yol(L, s.slug), slug: s.slug }); }
  fs.writeFileSync(path.join(dz, "index.html"), hub(L));
}
const manifest = { _not: "vakit-uret.mjs çıktısı (uret.js sitemap ve altbilgi için okur)", ay: AY, gun: GUN, nur: KAYNAK.nur, diller: DILLER,
  klasor: Object.fromEntries(DILLER.map((L) => [L, T.dil[L].klasor])), hub: Object.fromEntries(DILLER.map((L) => [L, T.dil[L].hub])),
  sehir: sayfalar.map((x) => x.yol) };
if (CIKTI === KOK) {
  fs.writeFileSync(path.join(KOK, "ek/vakit-sayfalar.json"), JSON.stringify(manifest, null, 1) + "\n");
  fs.writeFileSync(path.join(KOK, "ek/vakit-motor.tsv"), tsv.join("\n") + "\n");
} else fs.writeFileSync(path.join(CIKTI, "vakit-motor.tsv"), tsv.join("\n") + "\n");
console.log(`→ ${sayfalar.length} şehir sayfası + ${DILLER.length} dizin, ay ${AY}, üretim günü ${GUN}, nur ${KAYNAK.nur}${KAYNAK.srcDegisik ? " (src değişik!)" : ""} → ${CIKTI}`);
