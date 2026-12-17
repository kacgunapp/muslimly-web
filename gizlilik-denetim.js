/* ============================================================
   Gizlilik sayfası denetimi (Muslimly 1.0.2 App Privacy, nur Görev 89)
   Her açık dilin gizlilik.html'i (tr kök, öbürleri <kod>/): <html lang> = kod, yön doğru,
   veri bölümünün iki cümlesi dil/<kod>.json'dakiyle aynı ve şunları içeriyor:
     - p[1]: anonim kurulum numarası notu ("IDFA" ve "IDFV" adlarıyla)
     - p[2]: App Store beyanında Yaklaşık Konum (Overpass, Apple) ve Aygıt Kimliği
     - iCloud bölümü: 1.0.2'den itibaren notlar, K-d silme, yer imleri (nur docs/app-privacy-1.0.2.md, Görev 144)
     - p[1]: satın alma adımları + ürün kimliği satırı (Purchase History → Analytics, nur Görev 179)
     - Expo güncelleme isteği (u.expo.dev, EAS-Client-ID) ve RevenueCat yedek adresi (api.rc-backup.com) (Görev 168)
     - p[1]: 1.0.4 geniş kullanım ölçümü cümlesi (bölüm/düğme, kurulum, izin yanıtı, plan/destek kademesi, değerlendirme kartı; dil/gizlilik-ek-104.json, nur G214)
   Kullanım: node gizlilik-denetim.js   (uret.js'ten sonra; çıkış 1 = hata)
   ============================================================ */
const fs = require("fs");
const path = require("path");
const KOK = __dirname;
const ACIK = JSON.parse(fs.readFileSync(path.join(KOK, "dil", "acik.json"), "utf8"));
const RTL = ["ar", "ur", "fa", "he"];
const kacis = (s) => String(s).replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
let hata = 0;
for (const kod of ACIK) {
  const d = JSON.parse(fs.readFileSync(path.join(KOK, "dil", `${kod}.json`), "utf8"));
  const html = fs.readFileSync(path.join(KOK, kod === "tr" ? "" : kod, "gizlilik.html"), "utf8");
  const h = [];
  const lang = (html.match(/<html[^>]*\blang="([^"]+)"/) || [])[1], dir = (html.match(/<html[^>]*\bdir="([^"]+)"/) || [])[1];
  if (lang !== kod) h.push(`lang="${lang}"`);
  if ((dir || "ltr") !== (RTL.includes(kod) ? "rtl" : "ltr")) h.push(`dir="${dir}"`);
  const [p1, p2] = d.gizlilik.bolumler[1].p.slice(1, 3);
  if (!html.includes(kacis(p1)) && !html.includes(p1)) h.push("p[1] sayfada yok");
  if (!html.includes(kacis(p2)) && !html.includes(p2)) h.push("p[2] sayfada yok");
  if (!/IDFA/.test(p1) || !/IDFV/.test(p1)) h.push("p[1]: IDFA/IDFV notu yok");
  if (!/Overpass/.test(p2) || !/Apple/.test(p2)) h.push("p[2]: Overpass/Apple yok (Yaklaşık Konum beyanı)");
  const p3 = d.gizlilik.bolumler[3].p[1];
  if (!html.includes(kacis(p3)) && !html.includes(p3)) h.push("iCloud notu sayfada yok");
  if (!/1\.0\.2/.test(p3)) h.push("iCloud notu: 1.0.2 yok (notlar, K-d, yer imleri)");
  for (const z of ["muslimly_aylik", "muslimly_yillik", "muslimly_omur", "App Stor"]) if (!p1.includes(z)) h.push(`p[1]: satın alma analitiği satırında ${z} yok (Purchase History → Analytics, nur Görev 179)`);
  for (const z of ["u.expo.dev", "EAS-Client-ID", "expo.dev/privacy", "api.rc-backup.com", "api.revenuecat.com"]) if (!html.includes(z)) h.push(`${z} yok (Expo güncelleme / RevenueCat yedek adres, nur Görev 168)`);
  const ek104 = JSON.parse(fs.readFileSync(path.join(KOK, "dil", "gizlilik-ek-104.json"), "utf8"))[kod];
  if (!ek104 || !p1.includes(ek104) || !(html.includes(kacis(ek104)) || html.includes(ek104))) h.push("p[1]: 1.0.4 geniş kullanım ölçümü cümlesi yok (nur G214, docs/gizlilik/104-analitik.md §3)");
  /* nur G331 (1.0.9): Satın almalar bölümünün son paragrafı Apple Ads ölçümü (AdServices → RevenueCat; IDFA yok, izleme yok, 21 gün) */
  const ek109 = JSON.parse(fs.readFileSync(path.join(KOK, "dil", "gizlilik-ek-109.json"), "utf8"))[kod];
  const sa = d.gizlilik.bolumler[11].p;
  if (!ek109 || sa[sa.length - 1] !== ek109 || !(html.includes(kacis(ek109)) || html.includes(ek109))) h.push("Apple Ads ölçümü paragrafı yok (nur G331)");
  else for (const z of ["Apple Ads", "AdServices", "RevenueCat", "IDFA", "21|۲۱"]) if (!z.split("|").some((y) => ek109.includes(y))) h.push(`Apple Ads paragrafında ${z} yok (nur G331)`);
  /* nur G333 (1.0.9): Satın almalar p[1]'deki eski "reklam ya da izleme için kullanılmaz" cümlesi yerine Apple Ads ölçümüyle tutarlı cümle
     (reklam hedefleme ve izleme yok; reklamla ilgili tek kullanım aşağıdaki Apple Ads ölçümü); dil/gizlilik-cumle-109.json */
  const c109 = JSON.parse(fs.readFileSync(path.join(KOK, "dil", "gizlilik-cumle-109.json"), "utf8"))[kod];
  if (!c109 || !sa[1].includes(c109.yeni) || !(html.includes(kacis(c109.yeni)) || html.includes(c109.yeni))) h.push("Satın almalar: Apple Ads ile tutarlı reklam cümlesi yok (nur G333)");
  else if (sa[1].includes(c109.eski) || html.includes(c109.eski) || html.includes(kacis(c109.eski))) h.push("Satın almalar: eski \"reklam ya da izleme için kullanılmaz\" cümlesi duruyor (nur G333)");
  else if (!c109.yeni.includes("Apple Ads")) h.push("Satın almalar: yeni cümlede Apple Ads atfı yok (nur G333)");
  /* G282 (P-06): mağaza App Privacy beyanıyla çelişen eski özet cümleleri ("kişisel veri toplamaz" eşdeğerleri) hiçbir sayfada yok;
     meta, giriş ve gizlilik girişi anonim kullanım ölçümü + çökme raporu özetini (gizlilikOzet.maddeler[1]) taşır */
  const eskiOzet = JSON.parse(fs.readFileSync(path.join(KOK, "dil", "gizlilik-eski-ozet.json"), "utf8")).eski[kod] || [];
  for (const s of ["index.html", "destek.html", "gizlilik.html"]) {
    const sh = fs.readFileSync(path.join(KOK, kod === "tr" ? "" : kod, s), "utf8");
    for (const x of eskiOzet) if (sh.includes(x) || sh.includes(kacis(x))) h.push(`${s}: eski "kişisel veri toplamaz" özet cümlesi duruyor`);
  }
  const m1 = d.gizlilikOzet.maddeler[1];
  for (const [ad, v] of [["metaAciklama", d.metaAciklama], ["kahraman.giris", d.kahraman.giris], ["gizlilik.giris", d.gizlilik.giris]]) if (!v.includes(m1)) h.push(`${ad}: anonim ölçüm özeti (gizlilikOzet.maddeler[1]) yok`);
  if (h.length) { hata++; console.log(`  ✗ ${kod}: ${h.join("; ")}`); }
}
console.log(hata ? `  ✗ ${hata} / ${ACIK.length} gizlilik sayfasında hata` : `  ✓ ${ACIK.length} gizlilik sayfası: lang/dir doğru, Yaklaşık Konum ve anonim kurulum numarası notu var`);
process.exit(hata ? 1 : 0);
