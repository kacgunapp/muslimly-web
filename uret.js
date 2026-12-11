/* ============================================================
   Muslimly tanıtım sitesi — çok dilli sayfa üreticisi (uygulamanın dilleri)
   Kaynak: dil/<kod>.json (Türkçe esas; çeviriler aynı yapıda).
   Çıktı: Türkçe kökte (index/destek/gizlilik.html — adresler değişmez),
   öbür diller /<kod>/ altında. Her sayfada hreflang alternatifleri,
   dil seçici, lang/dir öznitelikleri. Dış kaynak yok.
   Çalıştır: node uret.js   (deterministik; git diff ile kayma denetimi)
   ============================================================ */
const fs = require("fs");
const path = require("path");
const KOK = __dirname;
/* Uygulamanın dil listesiyle aynı sıra (nur/src/dil/diller.json) */
const KOD = ["tr", "en", "ar", "de", "fr", "id", "ms", "ur", "fa", "ru", "bs", "az", "es", "it", "pt-BR", "pt-PT", "nl", "ca", "ro", "da", "sv", "nb", "fi", "pl", "cs", "sk", "sl", "hr", "hu", "el", "uk", "he", "vi", "th", "ja", "ko", "zh-Hans", "zh-Hant", "hi", "bn", "mr", "gu", "pa", "or", "ta", "te", "kn", "ml"];
const RTL = ["ar", "ur", "fa", "he"];
const SITE = "https://kacgunapp.github.io/muslimly-web/";      // GitHub Pages kökü
const APPSTORE = "https://apps.apple.com/app/id6816156811";   // App Store sayfası (rozet bağlantısı, nur Görev 168)
const EPOSTA = "dogac@teknikaotomasyon.com";
/* Ek sayfalar (yalnız tr + en; kaynak ek/ — nur/docs/pazarlama/hazir kopyası, G282) */
const EK = ["sss", "karsilastirma", "basin"];
const EK_AD = { tr: { sss: "SSS", karsilastirma: "Karşılaştırma", basin: "Basın" }, en: { sss: "FAQ", karsilastirma: "Comparison", basin: "Press" } };
const ekOku = (f) => fs.readFileSync(path.join(__dirname, "ek", f), "utf8");
const TANIM = JSON.parse(ekOku("tanim.json")).tanim;               // 48 dil kanonik tanım (mağaza adı + açıklamanın ilk 3 satırı)

const kacis = (s) => String(s).replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ham = (s) => String(s);           // <strong> gibi izinli işaretleme taşıyan alanlar
const oku = (k) => { const p = path.join(KOK, "dil", `${k}.json`); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; };
/* Yayındaki diller: dil/acik.json (uygulamanın dil kapısıyla aynı — anadil kontrolü yapılmamış çeviri yayımlanmaz).
   Kapalı dillerin dil/<kod>.json kaynağı durur; sayfası üretilmez, eski sayfası silinir. */
const ACIK = JSON.parse(fs.readFileSync(path.join(KOK, "dil", "acik.json"), "utf8"));
if (!ACIK.includes("tr")) throw new Error("dil/acik.json: Türkçe her zaman açık");
const diller = KOD.filter((k) => ACIK.includes(k)).map(oku).filter(Boolean);
for (const k of KOD) if (k !== "tr" && !ACIK.includes(k) && fs.existsSync(path.join(KOK, k))) fs.rmSync(path.join(KOK, k), { recursive: true });
const trD = diller.find((d) => d.kod === "tr");
if (!trD) throw new Error("dil/tr.json yok");

/* Çeviri dosyası Türkçe yapıyla aynı anahtar ağacına sahip olmalı (dizi uzunlukları dâhil) */
function yapiKontrol(a, b, yol, kod) {
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) throw new Error(`${kod}: ${yol} dizi uzunluğu Türkçeden farklı`);
    a.forEach((x, i) => yapiKontrol(x, b[i], `${yol}[${i}]`, kod));
  } else if (a && typeof a === "object") {
    for (const k of Object.keys(a)) { if (!(k in b)) throw new Error(`${kod}: ${yol}.${k} eksik`); yapiKontrol(a[k], b[k], `${yol}.${k}`, kod); }
    for (const k of Object.keys(b)) if (!(k in a)) throw new Error(`${kod}: ${yol}.${k} Türkçede yok`);
  } else if (typeof a === "string" && typeof b !== "string") throw new Error(`${kod}: ${yol} metin değil`);
}
for (const d of diller) if (d.kod !== "tr") yapiKontrol(trD, d, "", d.kod);   // yalnız açık diller: çeviri dondurması süresince kapalı dillerin kaynağı bayat kalabilir (ÇEVİRİ FAZI yeniler)

const on = (kod) => (kod === "tr" ? "" : "../");                     // kökten göreli varlık yolu
const sayfaUrl = (kod, sayfa) => `${SITE}${kod === "tr" ? "" : kod + "/"}${sayfa === "index" ? "" : sayfa + ".html"}`;

function bas(d, sayfa, baslik, aciklama, liste = diller, ekBas = "") {
  const alternatif = liste.map((x) => `<link rel="alternate" hreflang="${x.kod}" href="${sayfaUrl(x.kod, sayfa)}">`).join("\n");
  return `<!doctype html>
<html lang="${d.kod}" dir="${RTL.includes(d.kod) ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${kacis(baslik)}</title>
<meta name="description" content="${kacis(aciklama)}">
<meta name="theme-color" content="#2A1750">
<link rel="canonical" href="${sayfaUrl(d.kod, sayfa)}">
${alternatif}
<link rel="alternate" hreflang="x-default" href="${sayfaUrl("tr", sayfa)}">
<link rel="icon" href="${on(d.kod)}favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="${on(d.kod)}favicon.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="${on(d.kod)}apple-touch-icon.png">
<link rel="stylesheet" href="${on(d.kod)}style.css">
${ekBas}</head>
<body>
<header class="ust">
  <div class="ic">
    <a class="marka" href="./"><img src="${on(d.kod)}favicon.png" alt="" width="36" height="36">Muslimly</a>
    <nav aria-label="Site">
      <a href="./"${sayfa === "index" ? ' aria-current="page"' : ""}>${kacis(d.nav.tanitim)}</a>
      <a href="destek.html"${sayfa === "destek" ? ' aria-current="page"' : ""}>${kacis(d.nav.destek)}</a>
      <a href="gizlilik.html"${sayfa === "gizlilik" ? ' aria-current="page"' : ""}>${kacis(d.nav.gizlilik)}</a>
    </nav>
  </div>
</header>
`;
}

function dilSecici(d, sayfa, liste = diller) {
  if (liste.length < 2) return "";                    // tek açık dil: seçici gösterilmez
  const dosya = sayfa === "index" ? "" : `${sayfa}.html`;
  /* 48 dil: katlanır liste (details/summary — betiksiz, erişilebilir); açık dil başlıkta */
  return `  <details class="diller">
    <summary aria-label="${kacis(d.nav.dil)}"><span aria-hidden="true">🌐</span> ${kacis(d.ad)}</summary>
    <nav aria-label="${kacis(d.nav.dil)}">
    ${liste.map((x) => x.kod === d.kod
      ? `<span aria-current="true" lang="${x.kod}">${kacis(x.ad)}</span>`
      : `<a href="${d.kod === "tr" ? "" : "../"}${x.kod === "tr" ? "" : x.kod + "/"}${dosya || "./"}" lang="${x.kod}" hreflang="${x.kod}">${kacis(x.ad)}</a>`).join("\n    ")}
    </nav>
  </details>
`;
}

function son(d, sayfa) {
  const baglar = [["index", d.nav.tanitim], ["destek", d.nav.destek], ["gizlilik", d.nav.gizlilik], ...(EK_AD[d.kod] ? EK.map((s) => [s, EK_AD[d.kod][s]]) : []),
    [RAMAZAN_SAYFA, ramazanAd(d.kod)], ...(VAKIT_S && VAKIT_S.klasor[d.kod] ? [[VAKIT_S.klasor[d.kod] + "/", VAKIT_S.hub[d.kod]]] : [])].filter(([s]) => s !== sayfa)
    .map(([s, ad]) => `    <a href="${s === "index" ? "./" : s.endsWith("/") ? s : s + ".html"}">${kacis(ad)}</a>`).join("\n");
  const not = d.ceviriNotu ? `  <p class="ceviri-notu ic">${kacis(d.ceviriNotu)}</p>\n` : "";
  return `${not}<footer>
  <div class="ic">
    <span>${kacis(d.telif)}</span>
${baglar}
  </div>
</footer>
</body>
</html>
`;
}

function index(d) {
  const k = d.kahraman;
  return bas(d, "index", d.baslik, d.metaAciklama, diller, jsonld(anaJsonld(d))) + `
<main class="ic">
${dilSecici(d, "index")}  <section class="kahraman">
    <img src="${on(d.kod)}icon.png" alt="${kacis(k.simgeAlt)}" width="116" height="116">
    <h1>${kacis(d.baslik)}</h1>
    <p class="giris">${kacis(k.giris)}</p>
    <a class="rozet" href="${APPSTORE}">${kacis(k.rozet)}</a>
    <p class="tanim">${kacis(TANIM[d.kod])}</p>
  </section>

  <h2>${kacis(d.nelerVar)}</h2>
  <div class="izgara">
${d.kartlar.map((x) => `    <article class="kart">
      <div class="ikon" aria-hidden="true">${x.ikon}</div>
      <h3>${kacis(x.h3)}</h3>
      <p>${kacis(x.p)}</p>
    </article>`).join("\n")}
  </div>

  <section class="gizlilik" aria-labelledby="gizlilik-baslik">
    <h2 id="gizlilik-baslik">${kacis(d.gizlilikOzet.h2)}</h2>
    <ul>
${d.gizlilikOzet.maddeler.map((m) => `      <li>${kacis(m)}</li>`).join("\n")}
    </ul>
    <p><a href="gizlilik.html">${kacis(d.gizlilikOzet.tamMetin)}</a></p>
  </section>
</main>

` + son(d, "index");
}

function destek(d) {
  const s = d.destek;
  const posta = `mailto:${EPOSTA}?subject=${encodeURIComponent(s.iletisimKonu)}`;
  return bas(d, "destek", s.metaBaslik, s.metaAciklama) + `
<main class="ic">
${dilSecici(d, "destek")}  <h1>${kacis(s.h1)}</h1>
  <p>${kacis(s.giris)}</p>
  <h2>${kacis(s.sssBaslik)}</h2>
${s.sss.map((q) => `  <details>
    <summary>${kacis(q.soru)}</summary>
${q.giris ? `    <p>${kacis(q.giris)}</p>\n` : ""}    <ol>
${q.adimlar.map((a) => `      <li>${ham(a)}</li>`).join("\n")}
    </ol>
${q.son ? `    <p>${kacis(q.son)}</p>\n` : ""}  </details>`).join("\n")}
  <section class="iletisim" aria-labelledby="iletisim-baslik">
    <h2 id="iletisim-baslik" style="margin-top:0">${kacis(s.iletisimBaslik)}</h2>
    <p>${kacis(s.iletisim)} <a href="${posta}">${EPOSTA}</a></p>
    <p style="margin-bottom:0">${kacis(s.iletisimNot)}</p>
  </section>
</main>
` + son(d, "destek");
}

function gizlilik(d) {
  const g = d.gizlilik;
  const posta = `mailto:${EPOSTA}?subject=${encodeURIComponent(g.iletisimKonu)}`;
  return bas(d, "gizlilik", g.metaBaslik, g.metaAciklama) + `
<main class="ic belge">
${dilSecici(d, "gizlilik")}  <h1>${kacis(g.h1)}</h1>
  <p class="tarih">${kacis(g.tarih)}</p>
  <p>${kacis(g.giris)}</p>
${g.bolumler.map((b) => `  <h2>${kacis(b.h2)}</h2>\n${b.p.map((p) => `  <p>${kacis(p)}</p>`).join("\n")}`).join("\n")}
  <h2>${kacis(g.iletisimBaslik)}</h2>
  <p>${kacis(g.iletisim)} <a href="${posta}">${EPOSTA}</a></p>
</main>
` + son(d, "gizlilik");
}

/* ---------- G282: JSON-LD + ek sayfalar ---------- */
const jsonld = (o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 1).replace(/</g, "\\u003c")}\n</script>\n`;
function anaJsonld(d) {
  const app = JSON.parse(ekOku("jsonld-app.json")), org = JSON.parse(ekOku("jsonld-org.json"));
  delete app["@context"]; delete org["@context"];
  const t = TANIM[d.kod], i = t.indexOf(" — ");
  app.url = sayfaUrl(d.kod, "index");
  if (i > 0) app.description = t.slice(i + 3);
  if (app.aggregateRating) throw new Error("aggregateRating yasak (G282 P-10)");
  return { "@context": "https://schema.org", "@graph": [app, org] };
}
const ekDiller = () => diller.filter((x) => EK_AD[x.kod]);
const ekBag = (s) => s.replace(/https?:\/\/[^\s)]+/g, (u) => `<a href="${u}">${u}</a>`);
const satirIci = (s) => ekBag(kacis(s)).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

function sss(d) {
  const L = d.kod, q = JSON.parse(ekOku("sss.json")).sorular;
  const T = { tr: ["Sık sorulan sorular — Muslimly", "Muslimly hakkında sık sorulan sorular: namaz vakitleri, Kur'an, kıble, 3D namaz öğretimi, gizlilik ve fiyat.", "Sık sorulan sorular"],
    en: ["Frequently asked questions — Muslimly", "Frequently asked questions about Muslimly: prayer times, the Qur'an, Qibla, 3D salah learning, privacy and price.", "Frequently asked questions"] }[L];
  return bas(d, "sss", T[0], T[1], ekDiller(), jsonld(JSON.parse(ekOku(`jsonld-faq.${L}.json`)))) + `
<main class="ic">
${dilSecici(d, "sss", ekDiller())}  <h1>${kacis(T[2])}</h1>
${q.map((x) => `  <details>
    <summary>${kacis(x[L].s)}</summary>
    <p>${kacis(x[L].c)}</p>
  </details>`).join("\n")}
</main>
` + son(d, "sss");
}

function karsilastirma(d) {
  const L = d.kod, k = JSON.parse(ekOku("karsilastirma.json"));
  const T = { tr: { b: "Muslimly ve benzer uygulamalar: özellik karşılaştırması", a: "Muslimly ile beş İslami uygulamanın App Store sayfalarındaki özellik bilgileri, her hücrede kaynak ve tarihle.",
      g: "Tablo, her uygulamanın ABD App Store sayfasındaki açıklamaya, dil listesine ve sistem gereksinimine göre 11 Aralık 2026'da hazırlandı. Her hücre kendi kaynağına bağlanır.",
      n: "Bir özelliğin mağaza açıklamasında geçmemesi, uygulamada bulunmadığı anlamına gelmeyebilir; uygulamalar güncellendikçe bilgiler değişebilir. Uygulama adları sahiplerine aittir; bu sayfa herhangi bir ortaklık ima etmez ve logo ya da görsel içermez.",
      oz: "Özellik", var: "Var", yok: "Mağaza açıklamasında yok", dil: "App Store'da listelenen dil sayısı", ios: "En düşük iOS sürümü", fiyat: "İndirme", ucretsiz: "Ücretsiz", ucretli: "Ücretli", kay: "kaynak" },
    en: { b: "Muslimly and similar apps: feature comparison", a: "Feature information from the App Store pages of Muslimly and five Islamic apps, with a source and date in every cell.",
      g: "This table was prepared on 11 December 2026 from each app's US App Store page: description, language list and system requirement. Every cell links to its source.",
      n: "A feature missing from a store description does not necessarily mean the app lacks it; information may change as apps are updated. App names belong to their owners; this page implies no partnership and contains no logos or images.",
      oz: "Feature", var: "Yes", yok: "Not in store description", dil: "Languages listed on the App Store", ios: "Minimum iOS version", fiyat: "Download", ucretsiz: "Free", ucretli: "Paid", kay: "source" } }[L];
  const satirlar = [...k.ozellik.map((o) => [o[L], (u) => (u.hucre[o.k] ? T.var : T.yok)]),
    [T.dil, (u) => String(u.hucre.dil)], [T.ios, (u) => u.hucre.ios], [T.fiyat, (u) => (u.hucre.fiyat ? T.ucretsiz : T.ucretli)]];
  const hucre = (u, v) => `<td>${kacis(v)}<br><a class="kaynak" href="${u.kaynak}">${T.kay} · ${u.tarih}</a></td>`;
  return bas(d, "karsilastirma", `${T.b} — Muslimly`, T.a, ekDiller()) + `
<main class="ic">
${dilSecici(d, "karsilastirma", ekDiller())}  <h1>${kacis(T.b)}</h1>
  <p>${kacis(T.g)}</p>
  <div class="tablo-kap">
  <table>
    <thead><tr><th scope="col">${kacis(T.oz)}</th>${k.uygulamalar.map((u) => `<th scope="col">${kacis(u.ad)}</th>`).join("")}</tr></thead>
    <tbody>
${satirlar.map(([ad, f]) => `      <tr><th scope="row">${kacis(ad)}</th>${k.uygulamalar.map((u) => hucre(u, f(u))).join("")}</tr>`).join("\n")}
    </tbody>
  </table>
  </div>
  <p class="tarih">${kacis(T.n)}</p>
</main>
` + son(d, "karsilastirma");
}

function basin(d) {
  const L = d.kod, md = ekOku(`basin.${L}.md`).split("\n");
  const T = { tr: { b: "Basın kiti — Muslimly", a: "Muslimly basın kiti: kısa tanım, olgular, uygulama simgesi ve App Store ekran görüntüleri.", ind: "İndirilebilir set", zip: "Tümü (ZIP: simge + ekran görüntüleri)", sim: "Uygulama simgesi (PNG, 512 × 512)", ek: "Ekran görüntüsü", dil: "Türkçe", dil2: "İngilizce", il: "Basın soruları için:", ilb: "destek sayfası" },
    en: { b: "Press kit — Muslimly", a: "Muslimly press kit: short description, facts, app icon and App Store screenshots.", ind: "Downloadable set", zip: "Everything (ZIP: icon + screenshots)", sim: "App icon (PNG, 512 × 512)", ek: "Screenshot", dil: "Turkish", dil2: "English", il: "For press questions:", ilb: "support page" } }[L];
  let govde = "", liste = false;
  for (const x of md) {
    if (x.startsWith("- ")) { if (!liste) { govde += "  <ul>\n"; liste = true; } govde += `    <li>${satirIci(x.slice(2))}</li>\n`; continue; }
    if (liste) { govde += "  </ul>\n"; liste = false; }
    if (!x.trim()) continue;
    if (x.startsWith("# ")) govde += `  <h1>${kacis(x.slice(2))}</h1>\n`;
    else if (/^\*\*[^*]+\*\*$/.test(x.trim())) govde += `  <h2>${kacis(x.trim().slice(2, -2).replace(/:$/, ""))}</h2>\n`;
    else govde += `  <p>${satirIci(x)}</p>\n`;
  }
  if (liste) govde += "  </ul>\n";
  const b = on(d.kod) + "basin/", SS = ["01-ana", "02-namaz-3b", "03-kuran-oku", "04-kible", "05-zikirmatik"];
  const ekr = (dk, ad) => SS.map((f, i) => `    <li><a href="${b}${dk}/${f}.jpg" download>${T.ek} ${i + 1} — ${ad} (JPEG, 1320 × 2868)</a></li>`).join("\n");
  return bas(d, "basin", T.b, T.a, ekDiller()) + `
<main class="ic belge">
${dilSecici(d, "basin", ekDiller())}${govde}  <h2>${kacis(T.ind)}</h2>
  <ul>
    <li><a href="${b}muslimly-basin-kiti.zip" download>${kacis(T.zip)}</a></li>
    <li><a href="${b}muslimly-simge-512.png" download>${kacis(T.sim)}</a></li>
${ekr(L, L === "tr" ? T.dil : T.dil2)}
${ekr(L === "tr" ? "en" : "tr", L === "tr" ? T.dil2 : T.dil)}
  </ul>
  <section class="iletisim"><p style="margin:0">${kacis(T.il)} <a href="destek.html">${kacis(T.ilb)}</a></p></section>
</main>
` + son(d, "basin");
}
/* ---------- G283 P-19: Ramazan 2027 (48 dil) + iCal ---------- */
const RAMAZAN_SAYFA = "ramazan-2027";
const RZ = JSON.parse(ekOku("ramazan.json")), RU = JSON.parse(ekOku("ramazan-uygulama.json")).dil;
const RAKAM = { ar: "٠١٢٣٤٥٦٧٨٩", fa: "۰۱۲۳۴۵۶۷۸۹", bn: "০১২৩৪৫৬৭৮৯" };            // uygulamayla aynı: ar/fa/bn yerel rakam (G263)
const yr = (L, x) => (RAKAM[L] ? String(x).replace(/[0-9]/g, (c) => RAKAM[L][c]) : String(x));
const doldur = (x, o) => x.replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : `{${k}}`));
const ramazanAd = (L) => `${RU[L].ramazan} ${RU[L].yil}`;
for (const d of diller) {                                   // boş / eksik anahtar kapısı (çevrilmemiş metin yayımlanmaz)
  const r = RZ.dil[d.kod], u = RU[d.kod];
  if (!r || !u) throw new Error(`ramazan: ${d.kod} metni yok`);
  for (const k of Object.keys(RZ.dil.tr)) if (!r[k] || !String(r[k]).trim()) throw new Error(`ramazan: ${d.kod}.${k} boş`);
  if (d.kod !== "tr" && ["h1", "giris", "kayma"].some((k) => r[k] === RZ.dil.tr[k])) throw new Error(`ramazan: ${d.kod} Türkçenin kopyası`);
}
function ramazan(d) {
  const L = d.kod, r = RZ.dil[L], u = RU[L], T = (x) => yr(L, x);
  const bag = (x) => `<a href="${x}">${new URL(x).hostname}</a>`;
  const kaynak = kacis(T(r.kaynak.replace("{u1}", "\u0001").replace("{u2}", "\u0002"))).replace("\u0001", bag(RZ.kaynak.u1)).replace("\u0002", bag(RZ.kaynak.u2)).replace("{tarih}", kacis(u.kontrol));
  const satir = (ad, t, g) => `      <tr><th scope="row">${kacis(ad)}</th><td>${kacis(t)} <small>${kacis(g)}</small></td></tr>`;
  return bas(d, RAMAZAN_SAYFA, `${T(r.h1)} — Muslimly`, doldur(T(r.a), { bas: u.bas, bayram: u.bayram })) + `
<main class="ic belge ramazan">
${dilSecici(d, RAMAZAN_SAYFA)}  <h1>${kacis(T(r.h1))}</h1>
  <p class="giris" style="margin:0">${kacis(doldur(T(r.giris), { bas: u.bas }))}</p>
  <div class="tablo-kap">
  <table class="ramazan-tarih">
    <tbody>
${satir(u.basAd, u.bas, u.basGun)}
${satir(T(r.son), u.son, u.sonGun)}
${satir(u.bayramAd, u.bayram, u.bayramGun)}
    </tbody>
  </table>
  </div>
  <p class="bayat-uyari">${kacis(T(r.kayma))}</p>
  <p><a class="rozet" href="${RAMAZAN_SAYFA}.ics" download>${kacis(r.ical)}</a></p>
  <h2>${kacis(T(r.oz))}</h2>
  <ul>
${u.ozellik.map(([ad, ac]) => `    <li><strong>${kacis(ad)}</strong>${ac ? ` — ${kacis(ac)}` : ""}</li>`).join("\n")}
  </ul>
  <p><a class="rozet" href="${APPSTORE}">${kacis(d.kahraman.rozet)}</a></p>
  <p class="tarih">${kaynak}</p>
  <p class="tarih">${kacis(doldur(T(r.hazir), { tarih: u.kontrol }))}</p>
</main>
` + son(d, RAMAZAN_SAYFA);
}
/* RFC 5545: CRLF, 75 sekizli katlama (UTF-8 karakter ortasından bölünmez), metin kaçışı */
function icsKatla(satir) {
  const b = Buffer.from(satir, "utf8"); if (b.length <= 75) return satir;
  const parca = []; let cur = "", n = 0, sinir = 75;
  for (const ch of satir) { const l = Buffer.byteLength(ch); if (n + l > sinir) { parca.push(cur); cur = ""; n = 0; sinir = 74; } cur += ch; n += l; }
  parca.push(cur); return parca.join("\r\n ");
}
const icsMetin = (x) => String(x).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
function ramazanIcs(d) {
  const L = d.kod, r = RZ.dil[L], u = RU[L], t = RZ.tarih, z = (x) => x.replace(/-/g, "");
  const ertesi = (x) => { const g = new Date(x + "T00:00:00Z"); g.setUTCDate(g.getUTCDate() + 1); return g.toISOString().slice(0, 10); };
  const aciklama = `${yr(L, r.kayma)}\n${sayfaUrl(L, RAMAZAN_SAYFA)}`;
  const olay = (uid, bas, bit, ozet) => ["BEGIN:VEVENT", `UID:${uid}-${L}@kacgunapp.github.io`, `DTSTAMP:${z(t.kontrol)}T000000Z`, `DTSTART;VALUE=DATE:${z(bas)}`, `DTEND;VALUE=DATE:${z(bit)}`,
    `SUMMARY:${icsMetin(ozet)}`, `DESCRIPTION:${icsMetin(aciklama)}`, `URL:${sayfaUrl(L, RAMAZAN_SAYFA)}`, "TRANSP:TRANSPARENT", "END:VEVENT"];
  return ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//Muslimly//Ramazan 2027//${L.toUpperCase()}`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${icsMetin(ramazanAd(L))}`,
    ...olay("ramazan-1448-baslangic", t.bas, ertesi(t.bas), u.basAd),
    ...olay("ramazan-1448", t.bas, t.bayram, `${u.ramazan} ${u.hicriYil}`),
    ...olay("ramazan-1448-bayram", t.bayram, ertesi(t.bayram), u.bayramAd),
    "END:VCALENDAR"].map(icsKatla).join("\r\n") + "\r\n";
}
/* G283 P-20: şehir vakit sayfaları vakit-uret.mjs'ten (aylık); burada yalnız sitemap ve altbilgi bağlantısı için listesi okunur */
const VAKIT_S = fs.existsSync(path.join(__dirname, "ek", "vakit-sayfalar.json")) ? JSON.parse(ekOku("vakit-sayfalar.json")) : null;

const EK_URET = { sss, karsilastirma, basin };

let sayi = 0;
for (const d of diller) {
  const dizin = d.kod === "tr" ? KOK : path.join(KOK, d.kod);
  fs.mkdirSync(dizin, { recursive: true });
  fs.writeFileSync(path.join(dizin, "index.html"), index(d));
  fs.writeFileSync(path.join(dizin, "destek.html"), destek(d));
  fs.writeFileSync(path.join(dizin, "gizlilik.html"), gizlilik(d));
  fs.writeFileSync(path.join(dizin, `${RAMAZAN_SAYFA}.html`), ramazan(d));
  fs.writeFileSync(path.join(dizin, `${RAMAZAN_SAYFA}.ics`), ramazanIcs(d));
  sayi += 4;
  if (EK_AD[d.kod]) for (const sf of EK) { fs.writeFileSync(path.join(dizin, `${sf}.html`), EK_URET[sf](d)); sayi++; }
}
/* sitemap: bütün diller */
fs.writeFileSync(path.join(KOK, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...diller.flatMap((d) => ["index", "destek", "gizlilik", ...(EK_AD[d.kod] ? EK : []), RAMAZAN_SAYFA].map((s) => sayfaUrl(d.kod, s))),
  ...(VAKIT_S ? [...VAKIT_S.diller.map((k) => `${SITE}${k === "tr" ? "" : k + "/"}${VAKIT_S.klasor[k]}/`), ...VAKIT_S.sehir.map((y) => SITE + y)] : [])].map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`→ ${diller.length} dil × 4 sayfa (+ Ramazan 2027 iCal) + ${EK.length} ek sayfa × ${Object.keys(EK_AD).length} dil = ${sayi} sayfa, sitemap.xml`);
