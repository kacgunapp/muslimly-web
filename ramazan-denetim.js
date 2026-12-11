/* Ramazan 2027 kapısı (G283 P-19): 48 sayfa + 48 iCal. Kullanım: node ramazan-denetim.js  (çıkış 1 = hata)
   - sayfa var, lang/dir doğru, h1 + 3 tarih satırı + kayma notu + App Store + iCal bağlantısı, doldurulmamış {yer tutucu} yok, boş öğe yok
   - ar/fa/bn: görünen metinde ASCII rakam yok (URL'ler hariç)
   - iCal: yalnız CRLF, satır ≤75 sekizli, BEGIN/END dengeli, VERSION/PRODID, her VEVENT'te UID/DTSTAMP/DTSTART/DTEND/SUMMARY,
     tarihler ek/ramazan.json ile aynı (başlangıç 2027-02-08, bayram 2027-03-09), UID'ler eşsiz */
const fs = require("fs"), path = require("path");
const KOK = __dirname, ACIK = require("./dil/acik.json"), RZ = require("./ek/ramazan.json"), RU = require("./ek/ramazan-uygulama.json").dil;
const RTL = ["ar", "ur", "fa", "he"], YEREL = ["ar", "fa", "bn"];
const hata = [], uid = new Set(); let sayfa = 0, ics = 0, olay = 0;
const z = (x) => x.replace(/-/g, "");
for (const L of ACIK) {
  const dz = L === "tr" ? KOK : path.join(KOK, L), h = path.join(dz, "ramazan-2027.html"), c = path.join(dz, "ramazan-2027.ics");
  if (!fs.existsSync(h)) { hata.push(`${L}: sayfa yok`); continue; }
  const s = fs.readFileSync(h, "utf8"); sayfa++;
  if (!s.includes(`<html lang="${L}" dir="${RTL.includes(L) ? "rtl" : "ltr"}">`)) hata.push(`${L}: lang/dir`);
  const main = s.slice(s.indexOf("<main"), s.indexOf("</main>"));
  if (/\{[^\s{}]{1,12}\}/.test(main) || /[\u0001\u0002]/.test(s)) hata.push(`${L}: doldurulmamış yer tutucu`);
  if (/<(h1|li|td|th|p|strong|a)[^>]*>\s*<\/\1>/.test(main)) hata.push(`${L}: boş öğe`);
  if ((main.match(/<tr>/g) || []).length !== 3) hata.push(`${L}: 3 tarih satırı yok`);
  for (const k of ["bas", "son", "bayram"]) if (!main.includes(RU[L][k])) hata.push(`${L}: ${k} tarihi yok`);
  if (!main.includes('href="ramazan-2027.ics"')) hata.push(`${L}: iCal bağlantısı yok`);
  if (!main.includes("apps.apple.com/app/id6816156811")) hata.push(`${L}: App Store bağlantısı yok`);
  if (!main.includes(RZ.kaynak.u1) || !main.includes(RZ.kaynak.u2)) hata.push(`${L}: kaynak bağlantısı yok`);
  const gorunen = main.replace(/<[^>]+>/g, " ").replace(/https?:\/\/\S+|[a-z0-9.-]+\.(gov\.tr|org\.sa)\S*/g, "").replace(/iCal|Muslimly/g, "");
  if (YEREL.includes(L) && /[0-9]/.test(gorunen)) hata.push(`${L}: görünen metinde Latin rakam: ${gorunen.match(/.{0,20}[0-9].{0,20}/)[0]}`);
  if (L !== "tr" && main.includes(RZ.dil.tr.kayma)) hata.push(`${L}: Türkçe kayma notu`);
  /* iCal */
  if (!fs.existsSync(c)) { hata.push(`${L}: iCal yok`); continue; }
  const ham = fs.readFileSync(c); ics++;
  const m = ham.toString("utf8");
  if (/[^\r]\n/.test(m) || !m.endsWith("\r\n")) hata.push(`${L}.ics: CRLF dışı satır sonu`);
  for (const sat of m.split("\r\n")) if (Buffer.byteLength(sat) > 75) hata.push(`${L}.ics: 75 sekizliyi aşan satır`);
  const satirlar = m.replace(/\r\n[ \t]/g, "").split("\r\n").filter(Boolean);
  const yigin = [];
  for (const sat of satirlar) {
    if (sat.startsWith("BEGIN:")) yigin.push(sat.slice(6));
    else if (sat.startsWith("END:")) { if (yigin.pop() !== sat.slice(4)) hata.push(`${L}.ics: BEGIN/END dengesiz`); }
    else if (!/^[A-Z-]+(;[^:]+)?:/.test(sat)) hata.push(`${L}.ics: ayrışmayan satır ${sat.slice(0, 30)}`);
  }
  if (yigin.length) hata.push(`${L}.ics: kapanmamış ${yigin}`);
  for (const p of ["VERSION:2.0", "PRODID:"]) if (!satirlar.some((x) => x.startsWith(p))) hata.push(`${L}.ics: ${p} yok`);
  const olaylar = m.replace(/\r\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1).map((b) => Object.fromEntries(b.split("\r\n").filter((x) => x.includes(":")).map((x) => [x.split(/[;:]/)[0], x.slice(x.indexOf(":") + 1)])));
  if (olaylar.length !== 3) hata.push(`${L}.ics: 3 olay yok`);
  for (const o of olaylar) {
    olay++;
    for (const p of ["UID", "DTSTAMP", "DTSTART", "DTEND", "SUMMARY"]) if (!o[p]) hata.push(`${L}.ics: ${p} eksik`);
    if (uid.has(o.UID)) hata.push(`${L}.ics: UID tekrar`); uid.add(o.UID);
    if (!(o.DTEND > o.DTSTART)) hata.push(`${L}.ics: DTEND ≤ DTSTART`);
  }
  const ozet = olaylar.map((o) => o.SUMMARY.replace(/\\([,;\\])/g, "$1"));
  if (olaylar[0]?.DTSTART !== z(RZ.tarih.bas) || olaylar[2]?.DTSTART !== z(RZ.tarih.bayram) || olaylar[1]?.DTEND !== z(RZ.tarih.bayram)) hata.push(`${L}.ics: tarih farklı`);
  if (ozet[0] !== RU[L].basAd || ozet[2] !== RU[L].bayramAd) hata.push(`${L}.ics: SUMMARY uygulama adından farklı`);
}
if (hata.length) { console.log(hata.slice(0, 40).map((x) => "  ✗ " + x).join("\n")); console.log(`  ✗ Ramazan kapısı: ${hata.length} hata`); process.exit(1); }
console.log(`  ✓ Ramazan 2027: ${sayfa}/${ACIK.length} sayfa, ${ics} iCal, ${olay} olay ayrıştı; boş/çevrilmemiş 0, yerel rakam ar/fa/bn tamam`);
