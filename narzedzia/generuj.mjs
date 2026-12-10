// Generator statycznej strony Kingdom Nieruchomości.
// Czyta oferty.json + firma.json i buduje katalog dist/ z gotowym HTML-em:
// strona główna, osobna strona każdej oferty, strony lokalne, sitemap.xml, robots.txt.
// Uruchamiany automatycznie przez Cloudflare przy każdym wdrożeniu (wrangler.jsonc → build.command).
// Lokalnie: node narzedzia/generuj.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const DOMENA = "https://kingdom-nieruchomosci.pl";

const oferty = JSON.parse(fs.readFileSync(path.join(ROOT, "oferty.json"), "utf8")).oferty.filter((o) => !o.ukryta);
const firma = JSON.parse(fs.readFileSync(path.join(ROOT, "firma.json"), "utf8"));

const TYPY = { dzialka: "Działka", dom: "Dom", mieszkanie: "Mieszkanie", lokal: "Lokal" };
const TYPY_MN = { dzialka: "Działki", dom: "Domy", mieszkanie: "Mieszkania", lokal: "Lokale" };
const PORTALE = { olx: "OLX", otodom: "Otodom", gratka: "Gratka", morizon: "Morizon", nieruchomosci: "Nieruchomosci-online", facebook: "Facebook" };

// Strony lokalne. "slowa" – po czym rozpoznajemy, że oferta należy do obszaru (szukane w lokalizacji, tytule i parametrach).
const OBSZARY = [
  {
    slug: "nieruchomosci-pila", nazwa: "Piła", miejscownik: "w Pile", slowa: ["piła", "pile", "pow. pilski", "powiat pilski"],
    tekst: [
      "Szukasz działki, domu albo mieszkania w Pile lub w okolicy? Kingdom Nieruchomości to lokalne biuro, które zna rynek Piły i powiatu pilskiego od środka.",
      "Pomagamy w sprzedaży i zakupie nieruchomości w Pile oraz w pobliskich gminach – Kaczorach, Szydłowie, Ujściu, Wyrzysku czy Białośliwiu. Przygotowujemy zdjęcia (także z drona) i ogłoszenia na portalach, a kupującym pomagamy znaleźć odpowiednią nieruchomość.",
    ],
  },
  {
    slug: "nieruchomosci-trzcianka", nazwa: "Trzcianka", miejscownik: "w Trzciance", slowa: ["trzcianka", "trzciance", "czarnkowsko-trzcianecki"],
    tekst: [
      "Nieruchomości w Trzciance i gminie Trzcianka: działki budowlane i rolne, domy i mieszkania. Kingdom Nieruchomości działa lokalnie w powiecie czarnkowsko-trzcianeckim.",
      "Obsługujemy samą Trzciankę oraz okoliczne miejscowości gminy, m.in. Runowo, Siedlisko czy Straduń. Jeśli chcesz sprzedać działkę lub dom w tej okolicy – zadzwoń, wycenimy i przygotujemy ogłoszenie.",
    ],
  },
  {
    slug: "nieruchomosci-kaczory", nazwa: "Kaczory", miejscownik: "w Kaczorach", slowa: ["kaczory", "kaczorach", "gm. kaczory"],
    tekst: [
      "Domy, mieszkania i działki w Kaczorach i gminie Kaczory w powiecie pilskim. Spokojna okolica blisko Piły, z dobrym dojazdem drogą krajową nr 10.",
      "Kingdom Nieruchomości pomaga kupić i sprzedać nieruchomości w Kaczorach oraz w pobliskich miejscowościach gminy, m.in. Rzadkowie, Dziembowie, Krzewinie, Morzewie czy Śmiłowie.",
    ],
  },
];

// ---------- pomocnicze ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const liczba = (n, d = 0) => Number(n).toLocaleString("pl-PL", { maximumFractionDigits: d, useGrouping: true }).replace(/ /g, " ");
const zl = (n) => (n == null || n === "" ? "Cena do uzgodnienia" : liczba(n) + " zł");
const m2 = (n) => (n ? liczba(n, 2) + " m²" : "");
const zlm2 = (c, p) => { const v = c / p; return liczba(v, v < 100 ? 2 : 0) + " zł/m²"; };
const abs = (u) => (/^https?:/.test(u) ? u : DOMENA + u);
const tel = (firma.telefon || "").replace(/\s/g, "");
const krotko = (t, n = 155) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; };

function portal(url) {
  try { const h = new URL(url).hostname.replace(/^www\./, ""); const k = Object.keys(PORTALE).find((p) => h.includes(p)); return k ? PORTALE[k] : h; }
  catch { return "portalu"; }
}
function cechy(o) {
  const c = [];
  if (o.powierzchnia) c.push(m2(o.powierzchnia));
  if (o.dzialka && o.typ !== "dzialka") c.push("działka " + m2(o.dzialka));
  if (o.pokoje) c.push(o.pokoje + (o.pokoje == 1 ? " pokój" : o.pokoje < 5 ? " pokoje" : " pokoi"));
  return c.join(" · ");
}
function wObszarze(o, ob) {
  const t = [o.lokalizacja, o.tytul, ...(Object.values(o.parametry || {}))].join(" ").toLowerCase();
  return ob.slowa.some((s) => t.includes(s));
}
const miejscowosc = (o) => String(o.lokalizacja || "").split(",")[0].trim();

// ---------- szablon ----------
function strona({ tytul, opis, sciezka, obraz, tresc, jsonld = [], skrypty = "", robots = "" }) {
  const url = DOMENA + sciezka;
  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(tytul)}</title>
  <meta name="description" content="${esc(opis)}">
  <link rel="canonical" href="${url}">
  ${robots ? `<meta name="robots" content="${robots}">` : ""}
  <meta property="og:type" content="website">
  <meta property="og:locale" content="pl_PL">
  <meta property="og:site_name" content="Kingdom Nieruchomości">
  <meta property="og:title" content="${esc(tytul)}">
  <meta property="og:description" content="${esc(opis)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${esc(abs(obraz || "/assets/logo-ciemny.png"))}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="geo.region" content="PL-30">
  <meta name="geo.placename" content="Piła">
  <link rel="icon" type="image/png" href="/assets/znak.png">
  <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
  <link rel="stylesheet" href="/styl.css">
  ${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join("\n  ")}
</head>
<body>
  <header class="top">
    <div class="wrap top-in">
      <a href="/" class="brand" aria-label="Kingdom Nieruchomości – strona główna">
        <img src="/assets/logo-jasny.png" alt="Kingdom Nieruchomości" width="220" height="71">
      </a>
      <nav class="menu">
        <a href="/#oferty">Oferty</a>
        <a href="#kontakt">Kontakt</a>
      </nav>
    </div>
  </header>
  <main>
${tresc}
  </main>
  <footer class="stopka" id="kontakt">
    <div class="wrap stopka-in">
      <img src="/assets/logo-jasny.png" alt="Kingdom Nieruchomości" width="200" height="65" loading="lazy">
      <div>
        <h2>Kontakt</h2>
        <p>${tel ? `tel. <a href="tel:${tel}">${esc(firma.telefon)}</a>` : ""}${firma.email ? `<br><a href="mailto:${esc(firma.email)}">${esc(firma.email)}</a>` : ""}${firma.adres ? `<br>${esc(firma.adres)}` : ""}</p>
      </div>
      <div>
        <h2>Obszar działania</h2>
        <p>${OBSZARY.map((ob) => `<a href="/${ob.slug}/">Nieruchomości ${esc(ob.nazwa)}</a>`).join("<br>")}</p>
      </div>
    </div>
    <p class="wrap copy">© ${new Date().getFullYear()} Kingdom Nieruchomości – nieruchomości Piła, Trzcianka, Kaczory i okolice</p>
  </footer>
  ${skrypty}
</body>
</html>
`;
}

function karta(o) {
  const za = o.powierzchnia && o.cena ? `<small> · ${zlm2(o.cena, o.powierzchnia)}</small>` : "";
  const zdj = (o.zdjecia && o.zdjecia[0]) || "/assets/znak.png";
  return `<a class="karta" href="/oferty/${encodeURIComponent(o.id)}/" data-typ="${esc(o.typ)}">
        <div class="foto"><img src="${esc(zdj)}" alt="${esc(o.tytul)}" loading="lazy">
          <span class="znaczek">${esc(TYPY[o.typ] || o.typ)}</span>
          ${o.status ? `<span class="znaczek status">${esc(o.status)}</span>` : ""}
        </div>
        <div class="opis">
          <h3>${esc(o.tytul)}</h3>
          <div class="miejsce">${esc(o.lokalizacja)}</div>
          <div class="cechy">${esc(cechy(o))}</div>
          <div class="cena">${zl(o.cena)}${za}</div>
        </div>
      </a>`;
}
const siatka = (lista, pusto) => `<div class="siatka" id="siatka">${lista.length ? lista.map(karta).join("\n      ") : `<p class="pusto">${pusto}</p>`}</div>`;

const ORG = {
  "@context": "https://schema.org",
  "@type": "RealEstateAgent",
  "@id": DOMENA + "/#biuro",
  name: "Kingdom Nieruchomości",
  url: DOMENA + "/",
  logo: DOMENA + "/assets/logo-ciemny.png",
  image: DOMENA + "/assets/logo-ciemny.png",
  ...(tel ? { telephone: "+48" + tel } : {}),
  ...(firma.email ? { email: firma.email } : {}),
  address: { "@type": "PostalAddress", addressLocality: "Piła", addressRegion: "wielkopolskie", addressCountry: "PL" },
  areaServed: ["Piła", "Trzcianka", "Kaczory", "powiat pilski", "powiat czarnkowsko-trzcianecki"].map((n) => ({ "@type": "Place", name: n })),
};

function okruszki(lista) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: lista.map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: DOMENA + u })),
  };
}

// ---------- strony ----------
const FILTRY = `<div class="filtry" aria-label="Rodzaj nieruchomości">
        <button class="filtr aktywny" data-typ="">Wszystkie</button>
        ${Object.entries(TYPY_MN).map(([k, v]) => `<button class="filtr" data-typ="${k}">${v}</button>`).join("\n        ")}
      </div>`;

function glowna() {
  const lokalne = OBSZARY.map((ob) => `<a href="/${ob.slug}/">${esc(ob.nazwa)}</a>`).join(" · ");
  return strona({
    tytul: "Nieruchomości Piła, Trzcianka, Kaczory – działki, domy, mieszkania | Kingdom",
    opis: "Kingdom Nieruchomości – lokalne biuro nieruchomości. Działki, domy i mieszkania na sprzedaż w Pile, Trzciance, Kaczorach i okolicach. Zadzwoń: " + (firma.telefon || ""),
    sciezka: "/",
    jsonld: [ORG, { "@context": "https://schema.org", "@type": "WebSite", name: "Kingdom Nieruchomości", url: DOMENA + "/" }],
    tresc: `    <section class="hero">
      <div class="wrap">
        <h1>Nieruchomości Piła, Trzcianka, Kaczory <span>i okolice</span></h1>
        <p>Działki, domy i mieszkania na sprzedaż. Lokalne biuro nieruchomości – pomagamy kupić i sprzedać szybko, uczciwie i bez zbędnych formalności.</p>
        <p class="lokalne">Oferty według miejscowości: ${lokalne}</p>
      </div>
    </section>
    <section class="wrap" id="oferty">
      <h2 class="sr">Aktualne oferty</h2>
      ${FILTRY}
      ${siatka(oferty, "Nowe oferty pojawią się wkrótce. Zapraszamy do kontaktu!")}
    </section>`,
    skrypty: `<script src="/app.js" defer></script>`,
  });
}

function lokalna(ob) {
  const tu = oferty.filter((o) => wObszarze(o, ob));
  const typy = [...new Set(tu.map((o) => TYPY_MN[o.typ]).filter(Boolean))];
  const inne = OBSZARY.filter((x) => x !== ob).map((x) => `<a href="/${x.slug}/">nieruchomości ${esc(x.nazwa)}</a>`).join(", ");
  return strona({
    tytul: `Nieruchomości ${ob.nazwa} – działki, domy, mieszkania na sprzedaż | Kingdom`,
    opis: krotko(`Nieruchomości ${ob.miejscownik} i okolicy: ${typy.length ? typy.join(", ").toLowerCase() : "działki, domy, mieszkania"} na sprzedaż. ${ob.tekst[0]}`),
    sciezka: `/${ob.slug}/`,
    obraz: tu[0]?.zdjecia?.[0],
    jsonld: [ORG, okruszki([["Strona główna", "/"], [`Nieruchomości ${ob.nazwa}`, `/${ob.slug}/`]])],
    tresc: `    <section class="hero hero-maly">
      <div class="wrap">
        <nav class="okruszki"><a href="/">Strona główna</a> › Nieruchomości ${esc(ob.nazwa)}</nav>
        <h1>Nieruchomości ${esc(ob.nazwa)} <span>i okolice</span></h1>
        ${ob.tekst.map((p) => `<p>${esc(p)}</p>`).join("\n        ")}
      </div>
    </section>
    <section class="wrap" id="oferty">
      <h2 class="naglowek">Oferty ${esc(ob.miejscownik)} i okolicy</h2>
      ${siatka(tu, `Obecnie nie mamy ofert ${esc(ob.miejscownik)}. Chcesz sprzedać nieruchomość w tej okolicy? Zadzwoń${tel ? `: <a href="tel:${tel}">${esc(firma.telefon)}</a>` : ""}.`)}
      <p class="dopisek">Zobacz też: ${inne} oraz <a href="/">wszystkie oferty</a>.</p>
    </section>`,
  });
}

function oferta(o) {
  const zdj = o.zdjecia && o.zdjecia.length ? o.zdjecia : ["/assets/znak.png"];
  // najpierw konkretna miejscowość, Piła (cały powiat) na końcu
  const ob = [...OBSZARY.slice(1), OBSZARY[0]].find((x) => wObszarze(o, x));
  const wiersze = [
    ["Rodzaj", TYPY[o.typ] || o.typ],
    ["Lokalizacja", o.lokalizacja],
    ["Powierzchnia", m2(o.powierzchnia)],
    ["Działka", o.typ !== "dzialka" ? m2(o.dzialka) : ""],
    ["Pokoje", o.pokoje],
    ["Cena za m²", o.powierzchnia && o.cena ? zlm2(o.cena, o.powierzchnia) : ""],
    ...Object.entries(o.parametry || {}),
  ].filter(([, v]) => v);
  const linki = (o.linki || []).map((u) => `<a class="przycisk drugi" href="${esc(u)}" target="_blank" rel="noopener nofollow">Zobacz ogłoszenie na ${esc(portal(u))}</a>`).join("\n        ");
  const sciezka = `/oferty/${encodeURIComponent(o.id)}/`;
  const opisMeta = krotko(`${o.tytul}. ${zl(o.cena)}${o.powierzchnia ? ", " + m2(o.powierzchnia) : ""}. ${o.opis || ""}`);
  const okr = [["Strona główna", "/"], ...(ob ? [[`Nieruchomości ${ob.nazwa}`, `/${ob.slug}/`]] : []), [o.tytul, sciezka]];
  const listing = {
    "@context": "https://schema.org", "@type": "RealEstateListing",
    name: o.tytul, url: DOMENA + sciezka, description: krotko(o.opis, 500), image: zdj.map(abs),
    ...(o.data ? { datePosted: o.data } : {}),
    offers: { "@type": "Offer", price: o.cena, priceCurrency: "PLN", availability: "https://schema.org/InStock", seller: { "@id": DOMENA + "/#biuro" } },
    contentLocation: { "@type": "Place", name: o.lokalizacja, address: { "@type": "PostalAddress", addressLocality: miejscowosc(o), addressRegion: "wielkopolskie", addressCountry: "PL" } },
    ...(o.powierzchnia ? { floorSize: { "@type": "QuantitativeValue", value: o.powierzchnia, unitCode: "MTK" } } : {}),
  };
  return strona({
    tytul: `${o.tytul} | Kingdom Nieruchomości`,
    opis: opisMeta,
    sciezka,
    obraz: zdj[0],
    jsonld: [listing, okruszki(okr)],
    tresc: `    <section class="wrap" id="szczegoly">
      <nav class="okruszki">${okr.slice(0, -1).map(([n, u]) => `<a href="${u}">${esc(n)}</a>`).join(" › ")} › ${esc(TYPY[o.typ] || "")} ${esc(miejscowosc(o))}</nav>
      <div class="szcz">
        <div>
          <div class="galeria">
            <img class="glowne" id="glowne" src="${esc(zdj[0])}" alt="${esc(o.tytul)} – zdjęcie 1">
            ${zdj.length > 1 ? `<div class="miniatury">${zdj.map((z, i) => `<img src="${esc(z)}" class="${i ? "" : "wybrana"}" alt="${esc(o.tytul)} – zdjęcie ${i + 1}" loading="lazy">`).join("")}</div>` : ""}
          </div>
          ${o.opis ? `<div class="tresc"><h2>Opis</h2>${esc(o.opis)}</div>` : ""}
        </div>
        <aside class="panel">
          <span class="znaczek" style="position:static">${esc(TYPY[o.typ] || o.typ)}</span>
          <h1>${esc(o.tytul)}</h1>
          <div class="cena">${zl(o.cena)}</div>
          <table class="tabela">${wiersze.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
          ${tel ? `<a class="przycisk" href="tel:${tel}">Zadzwoń: ${esc(firma.telefon)}</a>` : `<a class="przycisk" href="#kontakt">Zapytaj o ofertę</a>`}
          ${linki}
        </aside>
      </div>
      <p class="dopisek"><a href="${ob ? `/${ob.slug}/` : "/"}">← ${ob ? `Więcej nieruchomości: ${esc(ob.nazwa)} i okolice` : "Wszystkie oferty"}</a></p>
    </section>`,
    skrypty: `<script>
document.querySelectorAll(".miniatury img").forEach(function (im) {
  im.addEventListener("click", function () {
    document.getElementById("glowne").src = im.src;
    document.querySelectorAll(".miniatury img").forEach(function (x) { x.classList.toggle("wybrana", x === im); });
  });
});
</script>`,
  });
}

// ---------- budowanie ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
const POMIN = new Set(["dist", "narzedzia", "node_modules", ".git", ".github", "wrangler.jsonc", "README.md", "index.html", ".gitignore", ".assetsignore"]);
for (const f of fs.readdirSync(ROOT)) if (!POMIN.has(f) && !f.startsWith(".")) fs.cpSync(path.join(ROOT, f), path.join(DIST, f), { recursive: true });

const zapisz = (p, html) => { const f = path.join(DIST, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
zapisz("index.html", glowna());
for (const ob of OBSZARY) zapisz(`${ob.slug}/index.html`, lokalna(ob));
for (const o of oferty) zapisz(`oferty/${o.id}/index.html`, oferta(o));
zapisz("404.html", strona({ tytul: "Nie znaleziono strony | Kingdom Nieruchomości", opis: "Nie znaleziono strony.", sciezka: "/404", robots: "noindex",
  tresc: `    <section class="wrap" style="padding:60px 0"><h1>Nie znaleziono strony</h1><p>Ta oferta mogła zostać już sprzedana. <a href="/">Zobacz aktualne oferty</a>.</p></section>` }));

const dzis = new Date().toISOString().slice(0, 10);
const adresy = ["/", ...OBSZARY.map((ob) => `/${ob.slug}/`), ...oferty.map((o) => `/oferty/${encodeURIComponent(o.id)}/`)];
zapisz("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${adresy.map((u) => `  <url><loc>${DOMENA}${u}</loc><lastmod>${dzis}</lastmod></url>`).join("\n")}
</urlset>
`);
zapisz("robots.txt", `User-agent: *
Allow: /
Disallow: /logo/

Sitemap: ${DOMENA}/sitemap.xml
`);
console.log(`Zbudowano: ${oferty.length} ofert, ${OBSZARY.length} strony lokalne → dist/`);
