/* nur'un vakit motorunu Node için paketler. Kullanım: node motor/paketle.mjs  (NUR=~/apps/nur varsayılan: ../nur)
   NUR_REF=<commit> verilirse kaynak çalışma ağacı değil o commit'in src + test/mocks içeriğidir (G312: yayınlanmış sürümle üret;
   git archive → motor/.paket/nur-<sha>/, node_modules yine NUR'dan). Vakit, yöntem ve ülke → yöntem tablosu (src/data/ulkeYontem.json)
   aynı commit'ten gelir. Çıktı: motor/.paket/motor.mjs + motor/.paket/kaynak.json (nur commit'i). Kopya formül yazılmaz: kaynak nur/src. */
import path from "node:path";
import fs from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
const BURA = path.dirname(fileURLToPath(import.meta.url));
const NUR = path.resolve(process.env.NUR || path.join(BURA, "..", "..", "nur"));
if (!fs.existsSync(path.join(NUR, "src/lib/vakit.js"))) throw new Error(`nur bulunamadı: ${NUR} (NUR=… ile ver)`);
const { default: esbuild } = await import(pathToFileURL(path.join(NUR, "node_modules/esbuild/lib/main.js")).href);
const REF = process.env.NUR_REF || "";
let KOK = NUR, sha, kirli = false;
if (REF) {
  sha = execSync(`git rev-parse --short ${JSON.stringify(REF + "^{commit}")}`, { cwd: NUR }).toString().trim();
  KOK = path.join(BURA, ".paket", `nur-${sha}`);
  fs.rmSync(KOK, { recursive: true, force: true }); fs.mkdirSync(KOK, { recursive: true });
  execSync(`git archive ${sha} src test/mocks | tar -x -C ${JSON.stringify(KOK)}`, { cwd: NUR });
} else {
  sha = execSync("git rev-parse --short HEAD", { cwd: NUR }).toString().trim();
  kirli = execSync("git status --porcelain -- src", { cwd: NUR }).toString().trim() !== "";
}
/* giris.js "../../nur/src/…" yollarını seçilen kaynağa (çalışma ağacı ya da NUR_REF dışa aktarımı) bağlar */
const kaynakEklentisi = { name: "nur-kaynak", setup(b) {
  b.onResolve({ filter: /^\.\.\/\.\.\/nur\// }, (a) => ({ path: path.join(KOK, a.path.replace(/^\.\.\/\.\.\/nur\//, "")) }));
} };
const M = path.join(KOK, "test/mocks");
const mock = (f) => path.join(M, f);
const alias = {
  "react-native": mock("react-native.js"), expo: mock("expo.js"), "expo-localization": mock("expo.js"), "expo-notifications": mock("expo.js"),
  "expo-location": mock("expo.js"), "expo-linking": mock("expo.js"), "expo-application": mock("expo.js"), "expo-store-review": mock("expo.js"),
  "expo-haptics": mock("expo.js"), "expo-font": mock("expo.js"), "expo-linear-gradient": mock("expo.js"),
  "react-native-reanimated": mock("reanimated.js"), "react-native-maps": mock("harita.js"), "react-native-svg": mock("svg.js"),
  "expo-audio": mock("ses.js"), "react-native-purchases": mock("purchases.js"), "expo-speech": mock("konusma.js"),
  "expo-file-system": mock("dosya.js"), "@react-native-async-storage/async-storage": mock("storage.js"), "expo-updates": mock("guncelleme.js"),
  "@sentry/react-native": mock("sentry.js"), "posthog-react-native": mock("posthog.js"), "@bacons/apple-targets": mock("kopru.js"),
  "react-native-view-shot": mock("goruntu.js"), "expo-camera": mock("kamera.js"), "react-native-safe-area-context": mock("safearea.js"),
  "react-native-gesture-handler": mock("gesture.js"), "lottie-react-native": mock("lottie.js"), "@shopify/flash-list": mock("flashlist.js"),
};
fs.mkdirSync(path.join(BURA, ".paket"), { recursive: true });
await esbuild.build({
  entryPoints: [path.join(BURA, "giris.js")], bundle: true, format: "esm", platform: "node",
  outfile: path.join(BURA, ".paket/motor.mjs"), nodePaths: [path.join(NUR, "node_modules")],
  loader: { ".js": "jsx", ".m4a": "empty", ".wav": "empty", ".png": "empty", ".ttf": "empty", ".jpg": "empty", ".mp3": "empty", ".glb": "empty", ".json": "json" },
  jsx: "automatic", define: { __DEV__: "false" }, alias, plugins: [kaynakEklentisi], logLevel: "error",
});
fs.writeFileSync(path.join(BURA, ".paket/kaynak.json"), JSON.stringify({ nur: sha, srcDegisik: kirli, ...(REF ? { ref: REF } : {}) }, null, 1));
console.log(`motor paketlendi: nur ${sha}${REF ? " (NUR_REF, commit içeriği)" : ""}${kirli ? " (src'de commit'lenmemiş değişiklik var)" : ""}`);
