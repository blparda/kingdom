// Zdjęcia ofert z innych portali (OLX, lento, Otodom, Tally…):
// przy budowaniu strony pobieramy je do dist/zdjecia/<id>/, dodajemy logo Kingdom
// w prawym dolnym rogu i robimy mniejszą wersję do listy ofert (m/).
// Jeśli pobranie się nie uda, zostaje oryginalny adres – strona zbuduje się tak czy inaczej.
import fs from "node:fs";
import path from "node:path";

let Jimp = null;
try { ({ Jimp } = await import("jimp")); } catch { /* brak biblioteki – zostają adresy zewnętrzne */ }

let logo = null, cien = null;
async function przygotujLogo(root) {
  if (logo) return;
  logo = await Jimp.read(path.join(root, "assets", "logo-jasny.png"));
  // miękki cień pod logo, żeby biały napis był czytelny na jasnym tle
  cien = logo.clone();
  cien.scan(0, 0, cien.bitmap.width, cien.bitmap.height, function (x, y, i) {
    const d = this.bitmap.data; d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = Math.round(d[i + 3] * 0.55);
  });
  cien.blur(6);
}

async function znakuj(buf) {
  const im = await Jimp.read(buf);
  if (Math.max(im.bitmap.width, im.bitmap.height) > 1600) im.scaleToFit({ w: 1600, h: 1600 });
  const W = im.bitmap.width, H = im.bitmap.height;
  // karty ofert przycinają zdjęcie do 4:3 na środku – logo stawiamy w tym obszarze,
  // żeby było widać je i na liście ofert, i w galerii (pionowe zdjęcia też)
  const sw = Math.min(W, Math.round(H * 4 / 3)), sh = Math.min(H, Math.round(W * 3 / 4));
  const prawa = Math.round((W + sw) / 2), dol = Math.round((H + sh) / 2);
  const lw = Math.min(Math.round(Math.max(sw * 0.22, 150)), Math.round(sw * 0.4));
  const l = logo.clone().resize({ w: lw });
  const c = cien.clone().resize({ w: lw });
  const m = Math.round(Math.min(sw, sh) * 0.035);
  const x = prawa - lw - m, y = dol - l.bitmap.height - m;
  im.composite(c, x + 2, y + 3);
  im.composite(l, x, y);
  const duze = await im.getBuffer("image/jpeg", { quality: 80 });
  const mini = await im.clone().scaleToFit({ w: 720, h: 720 }).getBuffer("image/jpeg", { quality: 75 });
  return { duze, mini };
}

export async function zdjeciaZewnetrzne(oferty, root, dist) {
  if (!Jimp) { console.log("zdjecia-zewn: brak biblioteki jimp – pomijam"); return; }
  await przygotujLogo(root);
  for (const o of oferty) {
    if (!Array.isArray(o.zdjecia)) continue;
    const id = String(o.id).replace(/[^a-z0-9-]/gi, "");
    const out = [];
    for (let n = 0; n < o.zdjecia.length; n++) {
      const u = o.zdjecia[n];
      if (!/^https?:\/\//.test(u)) { out.push(u); continue; }
      try {
        const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (Kingdom Nieruchomosci build)" }, signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const { duze, mini } = await znakuj(Buffer.from(await r.arrayBuffer()));
        const dir = path.join(dist, "zdjecia", id);
        fs.mkdirSync(path.join(dir, "m"), { recursive: true });
        fs.writeFileSync(path.join(dir, `z${n + 1}.jpg`), duze);
        fs.writeFileSync(path.join(dir, "m", `z${n + 1}.jpg`), mini);
        out.push(`/zdjecia/${id}/z${n + 1}.jpg`);
      } catch (e) {
        console.log(`zdjecia-zewn: ${o.id} #${n + 1}: ${e.message} – zostaje adres zewnętrzny`);
        out.push(u);
      }
    }
    o.zdjecia = out;
  }
}

// do testów lokalnych: znakowanie jednego pliku
export async function znakujPlik(root, wej, wyj) {
  await przygotujLogo(root);
  const { duze } = await znakuj(fs.readFileSync(wej));
  fs.writeFileSync(wyj, duze);
}
