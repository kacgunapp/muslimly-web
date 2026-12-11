/* Şehir vakit kapısı (G283 P-20): yayımlanan HTML'deki değer = nur motorunun değeri (fark 0 dk).
   Her sayfanın gün kutusu ve aylık tablosu ayrıştırılır (ar yerel rakamı Latin'e çevrilir), motor ayrı bir çağrıyla yeniden hesaplanır.
   Ayrıca: şehre özgü veri (yöntem, ikindi, saat dilimi, koordinat, kıble) her sayfada var; sayfa sayısı 150.
   Kullanım: node vakit-denetim.mjs [--tsv yol]   (çıkış 1 = fark ya da eksik) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const KOK = path.dirname(fileURLToPath(import.meta.url));
const m = await import(path.join(KOK, "motor/.paket/motor.mjs"));
const S = JSON.parse(fs.readFileSync(path.join(KOK, "ek/vakit-sayfalar.json"), "utf8"));
const T = JSON.parse(fs.readFileSync(path.join(KOK, "ek/vakit-metin.json"), "utf8"));
const VAKIT = ["imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi"];
const latin = (x) => x.replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[۰-۹]/g, (c) => "۰۱۲۳۴۵۶۷۸۹".indexOf(c));
const utcGun = (s) => { const [y, a, g] = s.split("-").map(Number); return new Date(Date.UTC(y, a - 1, g)); };
const i = process.argv.indexOf("--tsv"), TSV = i > 0 ? process.argv[i + 1] : null;
const hata = [], satir = ["dil\tsehir\ttarih\tvakit\tsite\tmotor\tfark_dk"];
let karsilastirma = 0, gunKutusu = 0, sayfa = 0;
const dk = (s) => { const [h, d] = s.split(":").map(Number); return h * 60 + d; };
for (const y of S.sehir) {
  const L = y.split("/")[0] in T.dil && y.split("/")[0] !== T.dil.tr.klasor ? y.split("/")[0] : "tr";
  const slug = path.basename(y, ".html"), tanim = T.sehirler.find((s) => s.slug === slug);
  const html = fs.readFileSync(path.join(KOK, y), "utf8"); sayfa++;
  const k = m.SEHIRLER.find((x) => x[0] === tanim.ad);
  const konum = k ? { ad: k[0], ulke: k[1], lat: k[2], lng: k[3], tz: k[4], metot: k[5] } : { ad: tanim.ad, ulke: tanim.ulke, lat: tanim.lat, lng: tanim.lng, tz: tanim.tz };
  if (!k) { const u = [...new Set(m.SEHIRLER.filter((x) => x[1] === konum.ulke).map((x) => x[5]))]; konum.metot = u.length === 1 ? u[0] : m.onerilenMetot(konum); }
  const s = m.bosDurum(); m.konumUygula(s, konum);
  /* şehre özgü veri */
  for (const [ad, rx] of [["yöntem", /<dt>[^<]+<\/dt><dd>[^<]+ <small>/], ["saat dilimi", new RegExp(konum.tz.replace("/", "\\/"))], ["koordinat", /<span dir="ltr">[^<]*\d[^<]*, [^<]*<\/span><\/dd>\s*<dt>/], ["kıble", /<dt>[^<]+<\/dt><dd>[^<]*°/]])
    if (!rx.test(latin(html))) hata.push(`${y}: ${ad} yok`);
  if (!html.includes(`data-ay="${S.ay}"`) || !html.includes(`data-tz="${konum.tz}"`)) hata.push(`${y}: data-ay/tz`);
  /* gün kutusu */
  const kutu = Object.fromEntries([...html.matchAll(/<li data-vakit="(\w+)"><span>[^<]*<\/span><strong>([^<]+)<\/strong><\/li>/g)].map((x) => [x[1], latin(x[2])]));
  const vg = m.gunVakitleri(konum, utcGun(S.gun), s.ayarlar);
  for (const v of VAKIT) {
    const motor = m.saat(vg[v]), site = kutu[v] ?? "YOK", f = site === "YOK" ? "NA" : dk(site) - dk(motor);
    satir.push([L, slug, S.gun, v, site, motor, f].join("\t")); gunKutusu++;
    if (f !== 0) hata.push(`${y} ${S.gun} ${v}: site ${site} ≠ motor ${motor}`);
  }
  /* aylık tablo */
  const sat = [...html.matchAll(/<tr data-tarih="([\d-]+)">(.*?)<\/tr>/g)];
  const [yil, ay] = S.ay.split("-").map(Number), gs = new Date(Date.UTC(yil, ay, 0)).getUTCDate();
  if (sat.length !== gs) hata.push(`${y}: tablo ${sat.length} satır ≠ ${gs}`);
  for (const [, tarih, ic] of sat) {
    const td = [...ic.matchAll(/<td>([^<]+)<\/td>/g)].map((x) => latin(x[1])), v = m.gunVakitleri(konum, utcGun(tarih), s.ayarlar);
    VAKIT.forEach((x, j) => { karsilastirma++; if (td[j] !== m.saat(v[x])) hata.push(`${y} ${tarih} ${x}: ${td[j]} ≠ ${m.saat(v[x])}`); });
  }
}
if (TSV) fs.writeFileSync(TSV, satir.join("\n") + "\n");
if (sayfa !== 150) hata.push(`şehir sayfası ${sayfa} ≠ 150`);
if (hata.length) { console.log(hata.slice(0, 30).map((x) => "  ✗ " + x).join("\n")); console.log(`  ✗ vakit kapısı: ${hata.length} hata`); process.exit(1); }
console.log(`  ✓ vakit: ${sayfa} sayfa; gün kutusu ${gunKutusu} değer + aylık tablo ${karsilastirma} değer = motor (fark 0 dk); şehre özgü veri 150/150`);
