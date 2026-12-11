/* hreflang + canonical + sitemap denetimi (G283 madde 4). Bütün yayın sayfaları (kök, dil klasörleri, şehir klasörleri).
   Her sayfa: canonical = kendi adresi; kendi dili için hreflang kendini gösterir; her alternatif var olan bir dosyaya gider,
   o dosyanın lang'i hreflang koduyla aynı ve aynı alternatif kümesini geri gösterir (karşılıklılık); x-default kümede.
   Sitemap: her <loc> bir dosya; canonical'ı olan her sayfa sitemap'te. Kullanım: node hreflang-denetim.js — çıkış 1 = hata */
const fs = require("fs"), path = require("path");
const KOK = __dirname, SITE = "https://kacgunapp.github.io/muslimly-web/";
// Search Console doğrulama dosyası (google<hex>.html) sayfa değil; hreflang/sitemap denetimine girmez.
const ATLA = new Set([".git", "motor", "_nur-web-yonlendirme", "ek", "dil", "basin", "node_modules"]);
const dosyalar = [];
(function gez(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (ATLA.has(f.name)) continue; const p = path.join(d, f.name); if (f.isDirectory()) gez(p); else if (f.name.endsWith(".html") && !/^google[0-9a-f]+\.html$/.test(f.name)) dosyalar.push(p); } })(KOK);
const urlDen = (u) => { if (!u.startsWith(SITE)) return null; let r = u.slice(SITE.length); if (r === "" || r.endsWith("/")) r += "index.html"; return path.join(KOK, r); };
const dosyaUrl = (p) => SITE + path.relative(KOK, p).split(path.sep).join("/").replace(/(^|\/)index\.html$/, "$1");
const bilgi = new Map();
for (const p of dosyalar) {
  const h = fs.readFileSync(p, "utf8");
  if (/http-equiv="refresh"/i.test(h)) continue;                       // yönlendirme sayfası
  const lang = (h.match(/<html lang="([^"]+)"/) || [])[1];
  const can = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  const alt = [...h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map((x) => [x[1], x[2]]);
  bilgi.set(p, { lang, can, alt });
}
const hata = []; let cift = 0, sayfa = 0;
for (const [p, b] of bilgi) {
  const r = path.relative(KOK, p); sayfa++;
  if (!b.can) { hata.push(`${r}: canonical yok`); continue; }
  if (b.can !== dosyaUrl(p)) hata.push(`${r}: canonical ${b.can} ≠ ${dosyaUrl(p)}`);
  if (!b.alt.length) { hata.push(`${r}: hreflang yok`); continue; }
  const kendi = b.alt.find(([k]) => k === b.lang);
  if (!kendi || kendi[1] !== b.can) hata.push(`${r}: kendi dili (${b.lang}) için hreflang kendini göstermiyor`);
  const xd = b.alt.filter(([k]) => k === "x-default");
  if (xd.length !== 1) hata.push(`${r}: x-default ${xd.length} adet`);
  else if (!b.alt.some(([k, u]) => k !== "x-default" && u === xd[0][1])) hata.push(`${r}: x-default kümede değil`);
  const kodlar = b.alt.map(([k]) => k); if (new Set(kodlar).size !== kodlar.length) hata.push(`${r}: tekrar eden hreflang`);
  const kume = JSON.stringify(b.alt.slice().sort());
  for (const [k, u] of b.alt) {
    if (k === "x-default") continue;
    const hd = urlDen(u); cift++;
    if (!hd || !fs.existsSync(hd)) { hata.push(`${r}: ${k} → ${u} dosya yok`); continue; }
    const hb = bilgi.get(hd);
    if (!hb) { hata.push(`${r}: ${k} → yönlendirme sayfası`); continue; }
    if (hb.lang !== k) hata.push(`${r}: ${k} → ${u} sayfanın lang'i ${hb.lang}`);
    if (JSON.stringify(hb.alt.slice().sort()) !== kume) hata.push(`${r}: ${k} → ${u} karşılıklı değil (küme farklı)`);
  }
}
const sm = fs.readFileSync(path.join(KOK, "sitemap.xml"), "utf8"), loc = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]);
for (const u of loc) { const d = urlDen(u); if (!d || !fs.existsSync(d)) hata.push(`sitemap: ${u} dosya yok`); }
const locSet = new Set(loc);
if (locSet.size !== loc.length) hata.push("sitemap: tekrar eden URL");
for (const [, b] of bilgi) if (b.can && !locSet.has(b.can)) hata.push(`sitemap: ${b.can} eksik`);
if (hata.length) { console.log(hata.slice(0, 40).map((x) => "  ✗ " + x).join("\n")); console.log(`  ✗ hreflang/sitemap: ${hata.length} hata`); process.exit(1); }
console.log(`  ✓ hreflang: ${sayfa} sayfa, ${cift} alternatif bağlantı karşılıklı, canonical ve x-default doğru; sitemap ${loc.length} URL, hepsi dosya, eksik 0 — 0 hata`);
