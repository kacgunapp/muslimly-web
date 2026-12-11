/* Ramazan sayfasının uygulamadan gelen parçaları (G283 P-19): özellik adları/açıklamaları uygulamanın 48 dil sözlüğünden,
   tarihler uygulamanın tarih biçimlendiricisiyle (bicim.tarih, yerel rakam). Çıktı ek/ramazan-uygulama.json (commit'lenir;
   uret.js nur'a bağlı kalmaz). Kullanım: node motor/paketle.mjs && node motor/ramazan-cek.mjs */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const BURA = path.dirname(fileURLToPath(import.meta.url)), KOK = path.join(BURA, "..");
const m = await import(path.join(BURA, ".paket/motor.mjs"));
const R = JSON.parse(fs.readFileSync(path.join(KOK, "ek/ramazan.json"), "utf8"));
const kaynak = JSON.parse(fs.readFileSync(path.join(BURA, ".paket/kaynak.json"), "utf8"));
const OZ = [["araclar.kutu.imsakiye.ad", "araclar.kutu.imsakiye.aciklama"], ["hatirlatma.sahur.ad", "hatirlatma.sahur.aciklama"],
  ["hatirlatma.iftar.ad", "hatirlatma.iftar.aciklama"], ["araclar.hatirlatma.alarmSesi", null]];
const gun = (s) => { const [y, a, g] = s.split("-").map(Number); return new Date(y, a - 1, g, 12); };
/* Uygulamanın kendi hicrî motoru da aynı tarihi vermeli (Diyanet tablosu): 8 Şub = 1 Ramazan, 9 Mar = 1 Şevval */
const h1 = m.hicriCevir(gun(R.tarih.bas)), h2 = m.hicriCevir(gun(R.tarih.bayram)), h0 = m.hicriCevir(gun(R.tarih.son));
if (!(h1.ay === 9 && h1.gun === 1 && h2.ay === 10 && h2.gun === 1 && h0.ay === 9)) throw new Error(`uygulama hicrî motoru farklı: ${JSON.stringify([h1, h0, h2])}`);
const cikti = { _not: `motor/ramazan-cek.mjs çıktısı — elle düzenleme. nur ${kaynak.nur}`, nur: kaynak.nur, dil: {} };
for (const L of Object.keys(R.dil)) {
  m.dilAyarla(L, { zorla: true });
  if (m.aktif() !== L) throw new Error(`${L}: sözlük yok`);
  const t = (s) => m.yerelRakam(`${m.tarih(gun(s), "uzun")}`), hg = (s) => m.tarih(gun(s), "haftaGunu");
  cikti.dil[L] = {
    ramazan: m.ç("hicri.ay.9"), basAd: m.ç("olay.ramazan"), bayramAd: m.ç("olay.ramazanBayram"),
    bas: t(R.tarih.bas), basGun: hg(R.tarih.bas), son: t(R.tarih.son), sonGun: hg(R.tarih.son), bayram: t(R.tarih.bayram), bayramGun: hg(R.tarih.bayram),
    kontrol: t(R.tarih.kontrol), yil: m.yerelRakam("2027"), hicriYil: m.yerelRakam("1448"),
    ozellik: OZ.map(([a, b]) => [m.ç(a), b ? m.yerelRakam(m.ç(b)) : ""]),
  };
}
fs.writeFileSync(path.join(KOK, "ek/ramazan-uygulama.json"), JSON.stringify(cikti, null, 1) + "\n");
console.log(`ek/ramazan-uygulama.json: ${Object.keys(cikti.dil).length} dil; uygulama hicrî: 1 Ramazan=${R.tarih.bas}, 1 Şevval=${R.tarih.bayram}`);
