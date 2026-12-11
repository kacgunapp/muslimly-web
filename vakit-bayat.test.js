/* vakit-bayat.js sahte tarih testi (G283 madde 3). node vakit-bayat.test.js — çıkış 1 = hata */
const { durum } = require("./vakit-bayat.js");
const D = [
  // [sahte an (UTC), tz, beklenen]
  ["2026-12-11T09:00:00Z", "Europe/Istanbul", "bugun"],
  ["2026-12-20T09:00:00Z", "Europe/Istanbul", "ay-ici"],
  ["2027-01-05T09:00:00Z", "Europe/Istanbul", "bayat"],
  ["2026-11-30T09:00:00Z", "Europe/Istanbul", "bayat"],
  ["2026-12-31T22:30:00Z", "Europe/Istanbul", "bayat"],      // İstanbul'da 1 Ocak 01:30 → yeni ay
  ["2026-12-31T22:30:00Z", "America/New_York", "ay-ici"],    // New York'ta hâlâ 31 Aralık 17:30
  ["2026-12-10T22:30:00Z", "Asia/Jakarta", "bugun"],         // Cakarta'da 11 Aralık 05:30
  ["2026-12-10T22:30:00Z", "Europe/London", "ay-ici"],       // Londra'da 10 Aralık
  ["2027-12-11T09:00:00Z", "Europe/Istanbul", "bayat"],      // bir yıl sonra aynı gün
];
let hata = 0;
for (const [an, tz, bek] of D) {
  const r = durum(new Date(an), "2026-12", "2026-12-11", tz);
  const ok = r.durum === bek; if (!ok) hata++;
  console.log(`${ok ? "✓" : "✗"} ${an} ${tz.padEnd(17)} yerel gün ${r.gun} → ${r.durum}${ok ? "" : ` (beklenen ${bek})`}`);
}
if (hata) { console.log(`✗ bayat testi: ${hata} hata`); process.exit(1); }
console.log(`✓ bayat testi: ${D.length}/${D.length}`);
