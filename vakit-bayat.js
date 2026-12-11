/* Şehir vakit sayfası tarih koruması (G283): sayfa bir ayın tablosunu taşır (data-ay), üretim günü data-gun, şehrin saat dilimi data-tz.
   Ziyaret günü (şehrin saatine göre) tablo ayının dışındaysa tablo "güncel" sunulmaz: uyarı açılır, tablo soluklaşır.
   Ay içindeyse o günün satırı vurgulanır; ziyaret günü üretim günüyse günün kutusuna "bugün" eki konur. Betik çalışmazsa
   sayfa yine yalnız açık tarihleri gösterir (ay adı + "{tarih} vakitleri"), "bugün" demez. Node testi: module.exports.durum */
(function () {
  function yerelGun(t, tz) {
    try {
      var p = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(t), o = {};
      for (var i = 0; i < p.length; i++) o[p[i].type] = p[i].value;
      return o.year + "-" + o.month + "-" + o.day;
    } catch (e) { return t.toISOString().slice(0, 10); }
  }
  /* durum: "bayat" (ay dışı) | "bugun" (üretim günü) | "ay-ici" (ayın başka bir günü) */
  function durum(simdi, ay, gun, tz) {
    var g = yerelGun(simdi, tz);
    return { gun: g, durum: g.slice(0, 7) !== ay ? "bayat" : g === gun ? "bugun" : "ay-ici" };
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { durum: durum, yerelGun: yerelGun }; return; }
  var k = document.querySelector("[data-ay]");
  if (!k) return;
  var d = durum(new Date(), k.getAttribute("data-ay"), k.getAttribute("data-gun"), k.getAttribute("data-tz"));
  k.setAttribute("data-durum", d.durum);
  if (d.durum === "bayat") {
    var u = k.querySelector(".bayat-uyari"); if (u) u.hidden = false;
    return;
  }
  var satir = k.querySelector('tr[data-tarih="' + d.gun + '"]'); if (satir) satir.className = "bugun-satir";
  if (d.durum === "bugun") { var e = k.querySelector(".bugun-eki"); if (e) e.hidden = false; }
})();
