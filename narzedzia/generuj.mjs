// Generator statycznej strony Kingdom Nieruchomości.
// Czyta oferty.json + firma.json i buduje katalog dist/ z gotowym HTML-em:
// strona główna, osobna strona każdej oferty, strony lokalne, sitemap.xml, robots.txt.
// Uruchamiany automatycznie przez Cloudflare przy każdym wdrożeniu (wrangler.jsonc → build.command).
// Lokalnie: node narzedzia/generuj.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { strefa, kafelkiNarzedzi } from "./strefa.mjs";
import { zdjeciaZewnetrzne } from "./zdjecia-zewn.mjs";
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
    slug: "nieruchomosci-poznan", region: "Poznań i okolice", nazwa: "Poznań", miejscownik: "w Poznaniu", slowa: ["poznań", "poznaniu", "poznański", "poznańskim"],
    tekst: [
      "Mieszkania, domy i działki w Poznaniu i powiecie poznańskim – od właścicieli, bez biur i bez prowizji. Kingdom Nieruchomości nie jest biurem: publikujemy za darmo ogłoszenia osób, które sprzedają same.",
      "Sprzedajesz mieszkanie na Jeżycach, Grunwaldzie, Wildzie, Ratajach albo dom w Swarzędzu, Luboniu, Komornikach czy Suchym Lesie? Dodaj ogłoszenie za darmo – wklej link z innego portalu albo dodaj pełne ogłoszenie ze zdjęciami. Bez umowy, bez wyłączności i bez telefonów z biur.",
    ],
  },
  {
    slug: "nieruchomosci-pila", region: "Północna Wielkopolska i okolice", nazwa: "Piła", miejscownik: "w Pile", slowa: ["piła", "pile", "pow. pilski", "powiat pilski"],
    tekst: [
      "Szukasz działki, domu albo mieszkania w Pile lub w okolicy? Kingdom Nieruchomości to lokalny serwis, który pomaga sprzedawać bez pośredników i bez prowizji – i zna rynek Piły oraz powiatu pilskiego od środka.",
      "Pomagamy w sprzedaży i zakupie nieruchomości w Pile oraz w pobliskich gminach – Kaczorach, Szydłowie, Ujściu, Wyrzysku czy Białośliwiu. Przygotowujemy zdjęcia (także z drona) i ogłoszenia na portalach, a kupującym pomagamy znaleźć odpowiednią nieruchomość.",
    ],
  },
  {
    slug: "nieruchomosci-trzcianka", region: "Północna Wielkopolska i okolice", nazwa: "Trzcianka", miejscownik: "w Trzciance", slowa: ["trzcianka", "trzciance", "czarnkowsko-trzcianecki"],
    tekst: [
      "Nieruchomości w Trzciance i gminie Trzcianka: działki budowlane i rolne, domy i mieszkania. Kingdom Nieruchomości działa lokalnie w powiecie czarnkowsko-trzcianeckim.",
      "Obsługujemy samą Trzciankę oraz okoliczne miejscowości gminy, m.in. Runowo, Siedlisko czy Straduń. Sprzedajesz działkę lub dom w tej okolicy? Dodaj ogłoszenie za darmo – bez umowy i bez prowizji.",
    ],
  },
  {
    slug: "nieruchomosci-kaczory", region: "Północna Wielkopolska i okolice", nazwa: "Kaczory", miejscownik: "w Kaczorach", slowa: ["kaczory", "kaczorach", "gm. kaczory"],
    tekst: [
      "Domy, mieszkania i działki w Kaczorach i gminie Kaczory w powiecie pilskim. Spokojna okolica blisko Piły, z dobrym dojazdem drogą krajową nr 10.",
      "Kingdom Nieruchomości pomaga kupić i sprzedać nieruchomości w Kaczorach oraz w pobliskich miejscowościach gminy, m.in. Rzadkowie, Dziembowie, Krzewinie, Morzewie czy Śmiłowie.",
    ],
  },
  {
    slug: "nieruchomosci-walcz", region: "Północna Wielkopolska i okolice", nazwa: "Wałcz", miejscownik: "w Wałczu", slowa: ["wałcz", "wałczu", "wałecki", "wałeckim"],
    tekst: [
      "Domy, mieszkania i działki w Wałczu i powiecie wałeckim – bez biur i bez prowizji. Kingdom Nieruchomości publikuje za darmo ogłoszenia osób, które sprzedają same, a kupującym daje bezpośredni kontakt z właścicielem.",
      "Sprzedajesz nieruchomość w Wałczu, Człopie, Mirosławcu, Tucznie albo w gminie Wałcz? Dodaj ogłoszenie u nas – możesz wkleić link z innego portalu albo dodać pełne ogłoszenie ze zdjęciami tylko u nas. Bez umowy, bez wyłączności i bez telefonów z biur.",
    ],
  },
  {
    slug: "nieruchomosci-chodziez", region: "Północna Wielkopolska i okolice", nazwa: "Chodzież", miejscownik: "w Chodzieży", slowa: ["chodzież", "chodzieży", "chodzieski", "chodzieskim"],
    tekst: [
      "Nieruchomości w Chodzieży i powiecie chodzieskim: domy, mieszkania i działki od właścicieli, bez pośredników. Kupujesz bezpośrednio od sprzedającego, więc nie płacisz prowizji biuru.",
      "Mieszkasz w Chodzieży, Margoninie, Szamocinie, Budzyniu albo w gminie Chodzież i chcesz sprzedać sam? Dodaj ogłoszenie za darmo – podlinkuj swoje ogłoszenie z portalu albo dodaj pełny opis i zdjęcia tylko u nas.",
    ],
  },
  {
    slug: "nieruchomosci-zlotow", region: "Północna Wielkopolska i okolice", nazwa: "Złotów", miejscownik: "w Złotowie", slowa: ["złotów", "złotowie", "złotowski", "złotowskim"],
    tekst: [
      "Działki, domy i mieszkania w Złotowie i powiecie złotowskim – prosto od właścicieli, bez prowizji. Kingdom Nieruchomości nie jest biurem: pomagamy ludziom sprzedawać samodzielnie.",
      "Sprzedajesz nieruchomość w Złotowie, Jastrowiu, Krajence, Okonku, Lipce czy Zakrzewie? Dodaj bezpłatne ogłoszenie – z linkiem z innego portalu albo pełne ogłoszenie ze zdjęciami tylko u nas. Bez umowy i bez wyłączności.",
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
const ileOfert = (ob) => oferty.filter((o) => wObszarze(o, ob)).length;
const miejscowosc = (o) => String(o.lokalizacja || "").split(",")[0].trim();

// ---------- szablon ----------
function strona({ tytul, opis, sciezka, obraz, tresc, jsonld = [], skrypty = "", robots = "" }) {
  const url = DOMENA + sciezka;
  if (opis && opis.length > 160) {
    const kropka = opis.slice(0, 160).search(/[.!?](?=[^.!?]*$)/);
    opis = kropka > 90 ? opis.slice(0, kropka + 1) : opis.slice(0, 157).replace(/[\s,;:–-]+\S*$/, "") + "…";
  }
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
  <meta name="geo.placename" content="Wielkopolska">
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
        <a href="/sprzedaj-bez-posrednika/" class="m-strefa">Sprzedajesz sam?</a>
        <a href="/poradnik/">Poradnik</a>
        <a href="/dodaj-ogloszenie/" class="menu-cta">Dodaj ogłoszenie</a>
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
        <p>${tel ? `tel. <a href="tel:${tel}">${esc(firma.telefon)}</a><br>` : ""}${firma.email ? `<a href="mailto:${esc(firma.email)}">${esc(firma.email)}</a>` : ""}${firma.adres ? `<br>${esc(firma.adres)}` : ""}${firma.facebook ? `<br><a href="${esc(firma.facebook)}" rel="noopener">Facebook</a>` : ""}</p>
      </div>
      <div>
        <h2>Obszar działania</h2>
        <p>${OBSZARY.map((ob) => `<a href="/${ob.slug}/">Nieruchomości ${esc(ob.nazwa)}</a>`).join("<br>")}</p>
      </div>
      <div>
        <h2>Sprzedajesz?</h2>
        <p><a href="/manifest/">Nasz manifest</a><br><a href="/sprzedaj-bez-posrednika/">Sprzedaj bez pośrednika</a><br><a href="/dodaj-ogloszenie/">Dodaj ogłoszenie za darmo</a><br><a href="/dodaj-ogloszenie/#zdjecia">Zdjęcia wnętrz i z drona</a><br><a href="/oznacz-zdjecia/">Logo na zdjęcia za darmo</a><br><a href="/kalkulator-prowizji/">Kalkulator prowizji</a><br><a href="/kalkulator-podatku-od-sprzedazy/">Czy zapłacę podatek?</a><br><a href="/druki/">Druki do pobrania</a><br><a href="/poradnik/">Poradnik dla sprzedających</a><br><a href="/polityka-prywatnosci/">Polityka prywatności</a></p>
      </div>
    </div>
    <p class="wrap copy">© ${new Date().getFullYear()} Kingdom Nieruchomości – nie jesteśmy biurem, pomagamy sprzedawać bez pośredników. Cała Wielkopolska i okolice</p>
  </footer>
  ${skrypty}
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "f79f825286ff49ff984723c17029fcc9"}'></script>
</body>
</html>
`;
}

// mniejsza wersja zdjęcia (zdjecia/<id>/m/<n>.jpg), jeśli istnieje
function mini(u) {
  const m = /^\/zdjecia\/([^/]+)\/([^/]+)$/.exec(u || "");
  if (!m) return u;
  const alt = `/zdjecia/${m[1]}/m/${m[2]}`;
  return fs.existsSync(path.join(ROOT, alt)) || fs.existsSync(path.join(DIST, alt)) ? alt : u;
}

function karta(o) {
  const za = o.powierzchnia && o.cena ? `<small> · ${zlm2(o.cena, o.powierzchnia)}</small>` : "";
  const zdj = (o.zdjecia && o.zdjecia[0]) || "/assets/znak.png";
  return `<a class="karta" href="/oferty/${encodeURIComponent(o.id)}/" data-typ="${esc(o.typ)}">
        <div class="foto"><img src="${esc(mini(zdj))}" alt="${esc(o.tytul)}" loading="lazy">
          <span class="znaczek">${esc(TYPY[o.typ] || o.typ)}</span>
          ${o.status ? `<span class="znaczek status">${esc(o.status)}</span>` : ""}
          ${o.prywatne ? `<span class="znaczek prywatne">Ogłoszenie prywatne</span>` : ""}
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
  ...(firma.facebook ? { sameAs: [firma.facebook] } : {}),
  address: { "@type": "PostalAddress", addressLocality: "Piła", addressRegion: "wielkopolskie", addressCountry: "PL" },
  areaServed: ["województwo wielkopolskie", "Poznań", "Piła", "Kalisz", "Konin", "Leszno", "Gniezno", "Ostrów Wielkopolski", "Wałcz", "Chodzież", "Złotów", "Trzcianka"].map((n) => ({ "@type": "Place", name: n })),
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
        ${Object.entries(TYPY_MN).filter(([k]) => oferty.some((o) => o.typ === k)).map(([k, v]) => `<button class="filtr" data-typ="${k}">${v}</button>`).join("\n        ")}
      </div>`;

// ---------- poradnik (artykuly/*.md) ----------
function inline(t) {
  return esc(t)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\n]+?)\*(?![*\w])/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ""}>${a}</a>`);
}
function md(src) {
  const out = []; let lista = null, akapit = [];
  const zamknij = () => {
    if (akapit.length) { out.push(`<p>${inline(akapit.join(" "))}</p>`); akapit = []; }
    if (lista) { out.push(`<${lista.t}>${lista.el.map((x) => `<li>${inline(x)}</li>`).join("")}</${lista.t}>`); lista = null; }
  };
  for (const l of src.split("\n")) {
    let m;
    if (!l.trim()) { zamknij(); continue; }
    if ((m = l.match(/^(#{2,3}) (.+)/))) { zamknij(); out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`); continue; }
    if (/^\|/.test(l)) {
      if (lista) zamknij();
      if (akapit.length) zamknij();
      const kom = l.trim().replace(/^\||\|$/g, "").split("|").map((x) => x.trim());
      if (kom.every((k) => /^-+$/.test(k))) continue;
      const ost = out[out.length - 1];
      if (ost && ost.startsWith("<table") && !ost.endsWith("</table>!")) out[out.length - 1] = ost.replace("</tbody></table>", `<tr>${kom.map((k) => `<td>${inline(k)}</td>`).join("")}</tr></tbody></table>`);
      else out.push(`<table class="tab-art"><thead><tr>${kom.map((k) => `<th>${inline(k)}</th>`).join("")}</tr></thead><tbody></tbody></table>`);
      continue;
    }
    if ((m = l.match(/^> (.+)/))) { zamknij(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    if ((m = l.match(/^(- |\d+\. )(.+)/))) {
      const t = m[1] === "- " ? "ul" : "ol";
      if (akapit.length || (lista && lista.t !== t)) zamknij();
      (lista ||= { t, el: [] }).el.push(m[2]); continue;
    }
    if (lista) zamknij();
    akapit.push(l.trim());
  }
  zamknij();
  return out.join("\n        ");
}
const ARTYKULY = fs.existsSync(path.join(ROOT, "artykuly")) ? fs.readdirSync(path.join(ROOT, "artykuly")).filter((f) => f.endsWith(".md") && !f.startsWith("_")).sort().map((f) => {
  const [glowa, ...reszta] = fs.readFileSync(path.join(ROOT, "artykuly", f), "utf8").split(/^---$/m);
  const meta = Object.fromEntries(glowa.trim().split("\n").map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  return { ...meta, slug: f.replace(/^\d+-/, "").replace(/\.md$/, ""), html: md(reszta.join("---")) };
}) : [];
const dataPL = (d) => new Date(d + "T12:00:00").toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" });

function listaArt(lista) {
  return `<div class="artykuly">${lista.map((a) => `<a class="art" href="/poradnik/${a.slug}/"><h3>${esc(a.krotki || a.tytul)}</h3><p>${esc(a.opis)}</p><span>Czytaj →</span></a>`).join("\n      ")}</div>`;
}

function poradnik() {
  return strona({
    tytul: "Poradnik dla sprzedających nieruchomość bez pośrednika | Kingdom",
    opis: "Sprzedajesz dom, mieszkanie lub działkę samodzielnie? Poradniki: jak uniknąć telefonów od biur nieruchomości, jak przygotować ogłoszenie i zdjęcia.",
    sciezka: "/poradnik/",
    jsonld: [ORG, okruszki([["Strona główna", "/"], ["Poradnik", "/poradnik/"]])],
    tresc: `    <section class="hero hero-maly">
      <div class="wrap">
        <nav class="okruszki"><a href="/">Strona główna</a> › Poradnik</nav>
        <h1>Poradnik <span>dla sprzedających samodzielnie</span></h1>
        <p>Sprzedajesz bez pośrednika? Prostym językiem: jakie są zasady, jak sprawdzić nieruchomość w internecie, ile zaoszczędzisz i jak uniknąć nachalnych telefonów od biur.</p>
        <p><a href="/sprzedaj-bez-posrednika/" style="color:var(--zolty)">Zobacz, jak pomagamy sprzedającym samodzielnie →</a></p>
      </div>
    </section>
    ${[...new Set(ARTYKULY.map((a) => a.seria))].reverse().map((se) => `<section class="wrap" style="padding:28px 0 8px">
      <h2 class="naglowek" style="margin-top:0">${esc(se)}</h2>
      ${listaArt(ARTYKULY.filter((a) => a.seria === se))}
    </section>`).join("\n    ")}
    ${CTA}`,
  });
}

function artykul(a) {
  const sciezka = `/poradnik/${a.slug}/`;
  const inne = [...ARTYKULY.filter((x) => x !== a && x.seria === a.seria), ...ARTYKULY.filter((x) => x.seria !== a.seria)].slice(0, 3);
  return strona({
    tytul: `${a.krotki || a.tytul} | Kingdom`,
    opis: a.opis,
    sciezka,
    jsonld: [
      { "@context": "https://schema.org", "@type": "Article", headline: a.tytul, description: a.opis, datePublished: a.data, dateModified: a.zmiana || a.data, mainEntityOfPage: DOMENA + sciezka, image: DOMENA + "/assets/logo-ciemny.png", author: { "@type": "Organization", name: "Kingdom Nieruchomości", url: DOMENA + "/" }, publisher: { "@id": DOMENA + "/#biuro" } },
      ORG,
      okruszki([["Strona główna", "/"], ["Poradnik", "/poradnik/"], [a.krotki || a.tytul, sciezka]]),
    ],
    tresc: `    <article class="wrap tekst artykul">
      <nav class="okruszki"><a href="/">Strona główna</a> › <a href="/poradnik/">Poradnik</a></nav>
      <h1>${esc(a.tytul)}</h1>
      <p class="maly">Kingdom Nieruchomości · ${dataPL(a.data)}</p>
      <div class="art-tresc">
        ${a.html}
      </div>
      <div class="art-cta">
        <a class="przycisk" href="/dodaj-ogloszenie/">Dodaj ogłoszenie za darmo</a>
        <a class="przycisk drugi" href="/oznacz-zdjecia/">Oznacz zdjęcia logo</a>
      </div>
      <h2 class="naglowek">Darmowe narzędzia dla sprzedających</h2>
      ${kafelkiNarzedzi(esc, "", (u) => /oznacz|kalkulator-prowizji|generator/.test(u))}
      <p class="maly" style="margin-top:14px">Sprzedajesz sam w Wielkopolsce lub okolicy? Zobacz, <a href="/sprzedaj-bez-posrednika/">jak pomagamy sprzedać bez pośrednika i bez prowizji</a>.</p>
    </article>
    <section class="wrap" style="padding:8px 0 48px">
      <h2 class="naglowek">Czytaj też</h2>
      ${listaArt(inne)}
    </section>`,
  });
}

const FAQ = [
  ["Ile kosztuje dodanie ogłoszenia?", "Nic. Publikacja ogłoszenia w Kingdom Nieruchomości jest bezpłatna. Nie podpisujesz umowy pośrednictwa i nie płacisz prowizji od sprzedaży."],
  ["Czy muszę podpisać umowę na wyłączność?", "Nie. Nie podpisujesz z nami żadnej umowy. Możesz sprzedawać sam i na dowolnych portalach. Nic Cię z nami nie wiąże."],
  ["Kto odbiera telefony od kupujących?", "Ty. Przy ogłoszeniu pokazujemy Twój numer, chyba że w formularzu wybierzesz kontakt przez nas. Sam ustalasz cenę, terminy oglądania i warunki sprzedaży."],
  ["Po co logo Kingdom na moich zdjęciach?", "Agenci nieruchomości polują na ogłoszenia prywatne, których jeszcze nikt nie „przejął”. Logo Kingdom na zdjęciach pokazuje, że Twoim ogłoszeniem ktoś już się zajmuje, więc większość z nich odpuszcza. To prawda, a nie udawanie – ogłoszenie naprawdę jest u nas, tylko bez umowy i bez prowizji."],
  ["Czy logo całkowicie zatrzyma telefony od biur?", "Nie w stu procentach, ale wyraźnie je ogranicza. Gdy ktoś jednak zadzwoni, wystarczy powiedzieć, że ogłoszenie jest już opublikowane w Kingdom Nieruchomości."],
  ["Jak zmienić lub usunąć ogłoszenie?", "Napisz na adres ogloszenia@kingdom-nieruchomosci.pl z adresu e-mail podanego w zgłoszeniu. Zmienimy cenę, opis lub zdjęcia albo zarchiwizujemy ogłoszenie po sprzedaży."],
  ["Jakie nieruchomości przyjmujecie?", "Domy, mieszkania, działki i lokale z całej Wielkopolski i okolic – dodać ogłoszenie może każdy. Każde zgłoszenie sprawdzamy przed publikacją."],
  ["Czy Kingdom to biuro nieruchomości?", "Nie. Nie pośredniczymy w Twojej sprzedaży i nie pobieramy od Ciebie prowizji. Jesteśmy po stronie sprzedających samodzielnie: publikujemy ogłoszenia, dajemy narzędzia i wiedzę. Zarabiamy tylko na usługach, które sam zamówisz, np. zdjęciach z drona."],
  ["Czym Kingdom różni się od zwykłego biura nieruchomości?", "Zwykłe biuro pobiera prowizję i zwykle chce umowy, często na wyłączność. U nas publikacja jest bezpłatna, nie podpisujesz umowy, kontakt prowadzi do Ciebie, a do tego dostajesz darmowe narzędzia: logo na zdjęcia, kalkulatory, generator ogłoszenia i druki. To unikatowe połączenie dla osób, które chcą sprzedać same."],
  ["Czy pomożecie ze zdjęciami?", "Tak. Robimy profesjonalne zdjęcia wnętrz i z drona. Koszt od 800 zł, zależnie od wielkości nieruchomości i dojazdu."],
];

function usluga() {
  const art = (re) => ARTYKULY.filter((a) => re.test(a.slug));
  return strona({
    tytul: "Sprzedaj nieruchomość bez pośrednika i bez prowizji – Wielkopolska | Kingdom",
    opis: "Sprzedajesz dom, mieszkanie lub działkę sam? Darmowe ogłoszenie, bez umowy i bez prowizji, logo na zdjęcia przeciw telefonom od biur, zdjęcia z drona od 800 zł. Cała Wielkopolska.",
    sciezka: "/sprzedaj-bez-posrednika/",
    jsonld: [
      ORG,
      { "@context": "https://schema.org", "@type": "Service", name: "Bezpłatna publikacja ogłoszeń prywatnych sprzedaży nieruchomości", serviceType: "Ogłoszenia nieruchomości bez pośrednika", provider: { "@id": DOMENA + "/#biuro" }, areaServed: ORG.areaServed, offers: { "@type": "Offer", price: 0, priceCurrency: "PLN" }, url: DOMENA + "/sprzedaj-bez-posrednika/" },
      { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      okruszki([["Strona główna", "/"], ["Sprzedaj bez pośrednika", "/sprzedaj-bez-posrednika/"]]),
    ],
    tresc: `    <section class="hero hero-maly">
      <div class="wrap">
        <nav class="okruszki"><a href="/">Strona główna</a> › Sprzedaj bez pośrednika</nav>
        <h1>Masz dość biur? <span>My też.</span></h1>
        <p class="unikat">Unikatowa usługa dla osób, które nie chcą pośredników</p>
        <p>Nie jesteśmy biurem nieruchomości i nie chcemy nim być. Uważamy, że prowizje są za wysokie, a codzienne telefony z biur to przesada. Dlatego pomagamy Ci sprzedać samemu: <strong>darmowe ogłoszenie, bez umowy i bez prowizji</strong>, logo, które odstrasza natrętnych agentów, i wszystkie narzędzia w jednym miejscu.</p>
        <p><a href="/manifest/" style="color:var(--zolty);font-weight:700">Przeczytaj nasz manifest →</a></p>
        <a class="przycisk" style="display:inline-block;margin-top:14px" href="/dodaj-ogloszenie/">Dodaj ogłoszenie za darmo</a>
      </div>
    </section>
    <section class="wrap" style="padding:32px 0 0">
      <h2 class="naglowek" style="margin-top:0">Wszystko dla sprzedających samodzielnie – w jednym miejscu</h2>
      ${kafelkiNarzedzi(esc)}
    </section>
    <section class="wrap tekst artykul" style="max-width:980px">
      <h2 class="naglowek">Dlaczego Kingdom to unikatowa usługa</h2>
      <p>Biuro nieruchomości zarabia na prowizji – od Ciebie, a często także od kupującego. Dlatego chce umowy, najlepiej na wyłączność. My nie jesteśmy biurem i robimy odwrotnie: <strong>publikujemy Twoje ogłoszenie za darmo, bez umowy i bez prowizji</strong>, dajemy Ci narzędzia i wiedzę, żebyś sprzedał sam, i chronimy Cię przed nachalnymi telefonami. Zarabiamy tylko wtedy, gdy sam zamówisz u nas coś dodatkowego – np. zdjęcia z drona.</p>
      <div class="filary">
        <div><h2>0 zł</h2><p>Publikacja ogłoszenia jest bezpłatna. Nie płacisz prowizji od sprzedaży i nie podpisujesz umowy.</p></div>
        <div><h2>Twój kontakt</h2><p>Kupujący dzwonią prosto do Ciebie. Ty ustalasz cenę, oglądania i warunki.</p></div>
        <div><h2>Spokój od biur</h2><p>Logo Kingdom na zdjęciach pokazuje agentom, że Twoim ogłoszeniem ktoś już się zajmuje. Telefon przestaje się urywać.</p></div>
      </div>
      <div class="art-tresc">
        <h2>Jak to działa</h2>
        <ol>
          <li><strong>Wklejasz link</strong> do swojego ogłoszenia z OLX, Otodom lub innego portalu na stronie <a href="/dodaj-ogloszenie/">Dodaj ogłoszenie</a>.</li>
          <li><strong>Sprawdzamy i publikujemy</strong> je na kingdom-nieruchomosci.pl – zwykle w 1–2 dni robocze.</li>
          <li><strong>Oznaczasz zdjęcia</strong> naszym logo w <a href="/oznacz-zdjecia/">darmowym narzędziu</a> i podmieniasz je w swoich ogłoszeniach.</li>
          <li><strong>Sprzedajesz sam</strong>, a umowę podpisujesz u notariusza. Zmiany i usunięcie ogłoszenia zgłaszasz mailem.</li>
        </ol>
        <h2>Ile możesz zaoszczędzić</h2>
        <p>Prowizja biura to zwykle 2–3% ceny plus VAT. Przy domu za 800 000 zł to nawet <strong>29 520 zł</strong>, przy 1 500 000 zł – ponad <strong>55 000 zł</strong>. <a href="/poradnik/ile-zaoszczedzisz-sprzedajac-bez-posrednika/">Zobacz tabelę</a>.</p>
        <h2 id="zdjecia">Zdjęcia wnętrz i z drona – od 800 zł</h2>
        <p>Dobre zdjęcia sprzedają szybciej. Jeśli chcesz, zrobimy profesjonalną sesję wnętrz i ujęcia z drona z zaznaczonymi granicami działki. Zaznacz to w <a href="/dodaj-ogloszenie/">formularzu</a> albo napisz: ${firma.email ? `<a href="mailto:${esc(firma.email)}">${esc(firma.email)}</a>` : ""}.</p>
        <h2>Najczęstsze pytania</h2>
        ${FAQ.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a).replace("ogloszenia@kingdom-nieruchomosci.pl", '<a href="mailto:ogloszenia@kingdom-nieruchomosci.pl">ogloszenia@kingdom-nieruchomosci.pl</a>')}</p></details>`).join("\n        ")}
      </div>
      <div class="art-cta">
        <a class="przycisk" href="/dodaj-ogloszenie/">Dodaj ogłoszenie za darmo</a>
        <a class="przycisk drugi" href="/oznacz-zdjecia/">Oznacz zdjęcia logo</a>
      </div>
    </section>
    <section class="wrap" style="padding:8px 0 48px">
      <h2 class="naglowek">Poradnik: sprzedaż bez pośrednika</h2>
      ${listaArt(art(/^(czy-mozna|sprzedaz-nieruchomosci-krok|ceny-nieruchomosci|podatek|jak-uniknac|umowa-przedwstepna)/))}
      <p class="dopisek" style="margin-top:16px;padding-bottom:0"><a href="/poradnik/">Wszystkie artykuły w poradniku →</a></p>
    </section>`,
  });
}

function manifest() {
  const [glowa, ...reszta] = fs.readFileSync(path.join(ROOT, "artykuly", "_manifest.md"), "utf8").split(/^---$/m);
  const meta = Object.fromEntries(glowa.trim().split("\n").map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  return strona({
    tytul: meta.tytul, opis: meta.opis, sciezka: "/manifest/",
    jsonld: [ORG, okruszki([["Strona główna", "/"], ["Manifest", "/manifest/"]])],
    tresc: `    <section class="hero hero-maly manifest-hero">
      <div class="wrap">
        <nav class="okruszki"><a href="/">Strona główna</a> › Manifest</nav>
        <h1>Sprzedaj sam. <span>Bez biur, bez prowizji, bez natrętnych telefonów.</span></h1>
        <p class="unikat">Manifest Kingdom</p>
      </div>
    </section>
    <article class="wrap tekst artykul manifest">
      <div class="art-tresc">
        ${md(reszta.join("---"))}
      </div>
      <div class="art-cta">
        <a class="przycisk" href="/dodaj-ogloszenie/">Dodaj ogłoszenie za darmo</a>
        <a class="przycisk drugi" href="/sprzedaj-bez-posrednika/">Zobacz wszystkie narzędzia</a>
      </div>
    </article>`,
  });
}

// publiczna wersja narzędzia /logo/ (to samo narzędzie, indeksowane, z opisem)
function oznacz() {
  let h = fs.readFileSync(path.join(ROOT, "logo", "index.html"), "utf8");
  const zamien = (a, b) => { if (!h.includes(a)) throw new Error("oznacz-zdjecia: brak " + a); h = h.replace(a, b); };
  const opis = "Darmowe narzędzie: dodaj logo do wszystkich zdjęć nieruchomości jednym kliknięciem. Mniej telefonów od biur, gdy sprzedajesz bez pośrednika. Zdjęcia nie opuszczają Twojego urządzenia.";
  zamien('<meta name="robots" content="noindex, nofollow">', `<meta name="description" content="${esc(opis)}">
  <link rel="canonical" href="${DOMENA}/oznacz-zdjecia/">
  <meta property="og:title" content="Logo na zdjęcia nieruchomości – za darmo, jednym kliknięciem">
  <meta property="og:description" content="${esc(opis)}">
  <meta property="og:image" content="${DOMENA}/assets/logo-ciemny.png">`);
  zamien("<title>Logo na zdjęcia – Kingdom Nieruchomości</title>", "<title>Logo na zdjęcia nieruchomości za darmo – jednym kliknięciem | Kingdom</title>");
  zamien(' (jak na OLX)', "");
  zamien(`<img src="/assets/logo-jasny.png" alt="Kingdom Nieruchomości">
    <span>Narzędzie: logo na zdjęcia</span>`, `<a href="/"><img src="/assets/logo-jasny.png" alt="Kingdom Nieruchomości"></a>
    <span>Logo na zdjęcia za darmo</span>`);
  zamien("  <main>", `  <section class="wstep">
    <h1>Oznacz zdjęcia nieruchomości logo – za darmo</h1>
    <p>Sprzedajesz bez pośrednika i masz dość telefonów od biur? Agenci szukają ogłoszeń prywatnych, a logo Kingdom na zdjęciach mówi im, że Twoim ogłoszeniem ktoś już się zajmuje. Wrzuć wszystkie zdjęcia naraz, wybierz róg i pobierz gotową paczkę. <a href="/poradnik/jak-uniknac-telefonow-od-biur-nieruchomosci/">Dlaczego to działa?</a></p>
    <p>Uczciwie wobec kupujących: <a href="/dodaj-ogloszenie/">dodaj swoje ogłoszenie do Kingdom Nieruchomości</a> – bez opłat, bez umowy i bez prowizji. Kontakt zostaje do Ciebie.</p>
  </section>
  <main>`);
  zamien("</style>", `    .wstep { width: min(1200px, 100% - 32px); margin: 24px auto 0; }
    .wstep h1 { font-size: clamp(1.4rem, 3vw, 2rem); margin: 0 0 10px; }
    .wstep p { margin: 0 0 8px; max-width: 80ch; line-height: 1.55; }
    .wstep a { color: #8a6d00; font-weight: 600; }
  </style>`);
  zamien("<h1>Ustawienia</h1>", "<h2 style=\"font-size:1.2rem;margin:0 0 14px\">Ustawienia</h2>");
  return h;
}

const CTA = `<section class="wrap cta">
      <div>
        <h2>Sprzedajesz dom, mieszkanie lub działkę sam?</h2>
        <p>Dodaj swoje ogłoszenie do naszej bazy – <strong>bezpłatnie, bez umowy i bez prowizji</strong>. Wklej link do ogłoszenia z innego portalu albo dodaj pełne ogłoszenie ze zdjęciami tylko u nas. <a href="/sprzedaj-bez-posrednika/">Jak to działa?</a></p>
      </div>
      <a class="przycisk" href="/dodaj-ogloszenie/">Dodaj ogłoszenie za darmo</a>
    </section>`;

function dodaj() {
  return strona({
    tytul: "Dodaj ogłoszenie nieruchomości za darmo – Wielkopolska | Kingdom",
    opis: "Sprzedajesz dom, mieszkanie lub działkę w Wielkopolsce lub okolicy? Wklej link do ogłoszenia z innego portalu albo dodaj pełne ogłoszenie ze zdjęciami tylko u nas – bezpłatnie.",
    sciezka: "/dodaj-ogloszenie/",
    jsonld: [ORG, okruszki([["Strona główna", "/"], ["Dodaj ogłoszenie", "/dodaj-ogloszenie/"]])],
    tresc: `    <section class="hero hero-maly">
      <div class="wrap">
        <nav class="okruszki"><a href="/">Strona główna</a> › Dodaj ogłoszenie</nav>
        <h1>Dodaj swoje ogłoszenie <span>– za darmo</span></h1>
        <p>Sprzedajesz dom, mieszkanie albo działkę? Dodaj ogłoszenie do naszej bazy nieruchomości z Wielkopolski i okolic – przyjmujemy ogłoszenia od każdego. <strong>Bez opłat, bez umowy i bez prowizji.</strong></p>
      </div>
    </section>
    <section class="wrap dodaj">
      <ol class="kroki">
        <li><strong>Wybierz sposób:</strong> wklej link do ogłoszenia z OLX, Otodom, Gratki lub Facebooka <em>albo</em> dodaj pełne ogłoszenie tylko u nas – tytuł, cenę, opis i zdjęcia.</li>
        <li><strong>Potwierdź</strong>, że to Twoja nieruchomość i zgadzasz się na publikację.</li>
        <li><strong>Gotowe</strong> – zgłoszenia sprawdzamy w południe i wieczorem, więc ogłoszenie pojawi się zwykle tego samego lub następnego dnia.</li>
      </ol>
      <div class="formularz">
        <iframe data-tally-src="https://tally.so/embed/Vp0gDJ?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1" loading="lazy" width="100%" height="1600" frameborder="0" marginheight="0" marginwidth="0" title="Dodaj swoje ogłoszenie – Piła i okolice"></iframe>
        <noscript><p><a href="https://tally.so/r/Vp0gDJ">Otwórz formularz zgłoszenia</a></p></noscript>
      </div>
      <div class="info">
        <h2>Zmiana, edycja lub usunięcie ogłoszenia</h2>
        <p>Sprzedałeś nieruchomość, zmieniła się cena albo chcesz poprawić opis? Napisz na <a href="mailto:${esc(firma.email)}">${esc(firma.email)}</a> z adresu podanego w zgłoszeniu – zmienimy lub zarchiwizujemy ogłoszenie.</p>
        <h2 id="zdjecia">Potrzebujesz zdjęć nieruchomości z wnętrza lub z drona?</h2>
        <p>Dobre zdjęcia sprzedają szybciej. Zrobimy profesjonalną sesję wnętrz i ujęcia z drona – <strong>koszt od 800 zł</strong>. Zaznacz to w formularzu albo napisz: ${firma.email ? `<a href="mailto:${esc(firma.email)}">${esc(firma.email)}</a>` : ""}.</p>
        <p class="maly">Ogłoszenia sprawdzamy przed publikacją i możemy odmówić publikacji ogłoszenia niezgodnego z prawem, nieaktualnego lub spoza naszego obszaru. Szczegóły: <a href="/polityka-prywatnosci/">polityka prywatności</a>.</p>
        <p class="maly" style="margin-top:12px">Pierwszy raz sprzedajesz sam? Zajrzyj do <a href="/poradnik/">poradnika</a> albo przeczytaj, <a href="/sprzedaj-bez-posrednika/">na czym polega nasza usługa</a>.</p>
      </div>
    </section>`,
    skrypty: `<script>
var d=document,w="https://tally.so/widgets/embed.js",v=function(){"undefined"!=typeof Tally?Tally.loadEmbeds():d.querySelectorAll("iframe[data-tally-src]:not([src])").forEach(function(e){e.src=e.dataset.tallySrc})};if("undefined"!=typeof Tally)v();else if(d.querySelector('script[src="'+w+'"]')==null){var s=d.createElement("script");s.src=w,s.onload=v,s.onerror=v,d.body.appendChild(s);}
</script>`,
  });
}

function polityka() {
  const kont = [tel ? `tel. <a href="tel:${tel}">${esc(firma.telefon)}</a>` : "", firma.email ? `e-mail <a href="mailto:${esc(firma.email)}">${esc(firma.email)}</a>` : ""].filter(Boolean).join(", ");
  return strona({
    tytul: "Polityka prywatności | Kingdom Nieruchomości",
    opis: "Informacja o przetwarzaniu danych osobowych przez Kingdom Nieruchomości.",
    sciezka: "/polityka-prywatnosci/",
    tresc: `    <section class="wrap tekst">
      <nav class="okruszki"><a href="/">Strona główna</a> › Polityka prywatności</nav>
      <h1>Polityka prywatności</h1>
      <h2>Administrator danych</h2>
      <p>Administratorem danych osobowych jest ${esc(firma.administrator || firma.nazwa)}${firma.adres ? `, ${esc(firma.adres)}` : ""}. Kontakt: ${kont}.</p>
      <h2>Jakie dane i w jakim celu</h2>
      <p>Gdy dodajesz ogłoszenie przez formularz, przetwarzamy podane przez Ciebie dane (imię i nazwisko, telefon, e-mail, link do ogłoszenia i jego treść), aby: sprawdzić i opublikować ogłoszenie, kontaktować się w jego sprawie, a jeśli o to poprosisz – przygotować wycenę sesji zdjęciowej. Podstawą jest Twoja zgoda oraz działania na Twoje żądanie (art. 6 ust. 1 lit. a i b RODO).</p>
      <p>Numer telefonu publikujemy przy ogłoszeniu tylko wtedy, gdy wybierzesz taką opcję w formularzu.</p>
      <h2>Jak długo</h2>
      <p>Dane przechowujemy przez czas publikacji ogłoszenia, a po jego zakończeniu nie dłużej niż 12 miesięcy, chyba że wcześniej poprosisz o ich usunięcie.</p>
      <h2>Komu przekazujemy dane</h2>
      <p>Formularz działa w serwisie Tally (Tally BV, Belgia), a strona jest hostowana przez Cloudflare. Firmy te przetwarzają dane w naszym imieniu. Nie sprzedajemy danych innym podmiotom.</p>
      <h2>Twoje prawa</h2>
      <p>Masz prawo dostępu do danych, ich poprawienia, usunięcia, ograniczenia przetwarzania, przeniesienia oraz wycofania zgody w dowolnym momencie (bez wpływu na wcześniejsze przetwarzanie). Wystarczy napisać na ${firma.email ? `<a href="mailto:${esc(firma.email)}">${esc(firma.email)}</a>` : "nasz adres e-mail"}. Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p>
      <h2>Pliki cookies</h2>
      <p>Strona nie używa własnych plików cookies do śledzenia ani reklam. Formularz Tally może używać plików niezbędnych do jego działania.</p>
      <p>Do anonimowych statystyk odwiedzin używamy Cloudflare Web Analytics, które nie zapisuje plików cookies i nie śledzi odwiedzających między stronami.</p>
    </section>`,
  });
}

function glowna() {
  const regiony = [...new Set(OBSZARY.map((ob) => ob.region))];
  const lokalne = regiony.map((r) => `<div><h3>${esc(r)}</h3><ul>${OBSZARY.filter((ob) => ob.region === r).map((ob) => { const n = ileOfert(ob); return `<li><a href="/${ob.slug}/">Nieruchomości ${esc(ob.nazwa)}</a>${n ? ` <span>${n}</span>` : ""}</li>`; }).join("")}</ul></div>`).join("\n        ");
  return strona({
    tytul: "Nieruchomości Wielkopolska – sprzedaj sam, bez prowizji | Kingdom",
    opis: "Działki, domy i mieszkania na sprzedaż w Wielkopolsce i okolicach, prosto od właścicieli. Sprzedajesz sam? Dodaj ogłoszenie za darmo – bez umowy i bez prowizji.",
    sciezka: "/",
    jsonld: [ORG, { "@context": "https://schema.org", "@type": "WebSite", name: "Kingdom Nieruchomości", url: DOMENA + "/" }],
    tresc: `    <section class="hero hero-glowny">
      <div class="wrap hero-siatka">
        <div>
        <h1>Nieruchomości w Wielkopolsce <span>– bez biur i bez prowizji</span></h1>
        <p>Nie jesteśmy biurem. Publikujemy ogłoszenia za darmo – bez umowy i bez prowizji – i pomagamy sprzedać samemu. Cała Wielkopolska i okolice – ogłoszenie może dodać każdy.</p>
        <p><a class="przycisk" style="display:inline-block;margin:6px 10px 0 0" href="/dodaj-ogloszenie/">Dodaj ogłoszenie za darmo</a><a href="/manifest/" style="color:var(--zolty);font-weight:700">Przeczytaj nasz manifest →</a></p>
        </div>
        <aside class="hero-karta">
          <div class="hero-liczby"><div><b>0 zł</b>za ogłoszenie</div><div><b>0%</b>prowizji</div><div><b>0</b>umów</div></div>
          <ol>
            <li><b>Dodaj ogłoszenie</b> – wklej link z OLX lub Otodom albo opisz nieruchomość i dodaj zdjęcia.</li>
            <li><b>Publikujemy tego samego lub następnego dnia</b> – z logo Kingdom na zdjęciach, które odstrasza biura.</li>
            <li><b>Kupujący dzwoni do Ciebie</b> – sam ustalasz cenę i warunki.</li>
          </ol>
        </aside>
      </div>
    </section>
    <section class="wrap" id="oferty">
      <h2 class="sr">Aktualne oferty</h2>
      ${FILTRY}
      ${siatka(oferty, "Nowe oferty pojawią się wkrótce. Zapraszamy do kontaktu!")}
    </section>
    <section class="wrap lokalizacje">
      <h2 class="naglowek">Nieruchomości według lokalizacji</h2>
      <div class="lokalizacje-siatka">
        ${lokalne}
      </div>
      <p class="dopisek">Twojej miejscowości nie ma na liście? Ogłoszenie z całej Wielkopolski i okolic możesz <a href="/dodaj-ogloszenie/">dodać za darmo</a>, a nowe miejscowości dopisujemy na bieżąco.</p>
    </section>
    ${CTA}
    <section class="wrap" style="padding-bottom:48px">
      <h2 class="naglowek">Sprzedajesz samodzielnie? Darmowe narzędzia</h2>
      ${kafelkiNarzedzi(esc)}
      <h2 class="naglowek">Poradnik dla sprzedających</h2>
      ${listaArt([...ARTYKULY.filter((a) => /^(czy-mozna|ceny-nieruchomosci|jak-uniknac)/.test(a.slug))])}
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
    robots: tu.length ? "" : "noindex,follow",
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
      ${siatka(tu, `Obecnie nie mamy ofert ${esc(ob.miejscownik)}. Sprzedajesz nieruchomość w tej okolicy? <a href="/dodaj-ogloszenie/">Dodaj ogłoszenie za darmo</a>.`)}
      <p class="dopisek">Zobacz też: ${inne} oraz <a href="/">wszystkie oferty</a>.</p>
    </section>
    ${CTA}
    <section class="wrap" style="padding-bottom:48px">
      <h2 class="naglowek">Sprzedajesz sam ${esc(ob.miejscownik)}? Przeczytaj</h2>
      ${listaArt(ARTYKULY.filter((a) => /^(sprzedaz-nieruchomosci-krok|jak-sprawdzic|jak-uniknac)/.test(a.slug)))}
    </section>`,
  });
}

// ogłoszenia prywatne: "prywatne": true, opcjonalnie "kontakt": { "imie": "...", "telefon": "..." }
function kontakt(o) {
  const k = o.prywatne && o.kontakt && o.kontakt.telefon;
  if (k) {
    const t = String(o.kontakt.telefon).replace(/\s/g, "");
    return `<a class="przycisk" href="tel:${esc(t)}">Zadzwoń do sprzedającego: ${esc(o.kontakt.telefon)}</a>
          ${o.kontakt.imie ? `<p class="maly">Sprzedający: ${esc(o.kontakt.imie)}</p>` : ""}
          <p class="maly">Ogłoszenie dodane bezpłatnie przez właściciela.</p>`;
  }
  const b = tel ? `<a class="przycisk" href="tel:${tel}">Zadzwoń: ${esc(firma.telefon)}</a>` : firma.email ? `<a class="przycisk" href="mailto:${esc(firma.email)}?subject=${encodeURIComponent("Pytanie o ofertę: " + (o.tytul || o.id))}">Napisz w sprawie oferty</a>` : `<a class="przycisk" href="#kontakt">Zapytaj o ofertę</a>`;
  return o.prywatne ? b + `\n          <p class="maly">Ogłoszenie prywatne – kupujesz bezpośrednio od właściciela, <strong>bez prowizji</strong>. Kontakt ze sprzedającym przez Kingdom Nieruchomości.</p>` : b;
}

function oferta(o) {
  const zdj = o.zdjecia && o.zdjecia.length ? o.zdjecia : ["/assets/znak.png"];
  // najpierw konkretna miejscowość, Piła (cały powiat) na końcu
  const ob = [...OBSZARY.filter((x) => x.slug !== "nieruchomosci-pila"), ...OBSZARY.filter((x) => x.slug === "nieruchomosci-pila")].find((x) => wObszarze(o, x));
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
    offers: { "@type": "Offer", price: o.cena, priceCurrency: "PLN", availability: "https://schema.org/InStock", ...(o.prywatne ? {} : { seller: { "@id": DOMENA + "/#biuro" } }) },
    contentLocation: { "@type": "Place", name: o.lokalizacja, address: { "@type": "PostalAddress", addressLocality: miejscowosc(o), addressRegion: "wielkopolskie", addressCountry: "PL" } },
    ...(o.powierzchnia ? { floorSize: { "@type": "QuantitativeValue", value: o.powierzchnia, unitCode: "MTK" } } : {}),
  };
  return strona({
    tytul: `${o.tytul} | Kingdom`,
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
            ${zdj.length > 1 ? `<div class="miniatury">${zdj.map((z, i) => `<img src="${esc(mini(z))}" data-pelne="${esc(z)}" class="${i ? "" : "wybrana"}" alt="${esc(o.tytul)} – zdjęcie ${i + 1}" loading="lazy">`).join("")}</div>` : ""}
          </div>
          ${o.opis ? `<div class="tresc"><h2>Opis</h2>${esc(o.opis)}</div>` : ""}
        </div>
        <aside class="panel">
          <span class="znaczek" style="position:static">${esc(TYPY[o.typ] || o.typ)}</span>${o.prywatne ? ` <span class="znaczek prywatne" style="position:static">Ogłoszenie prywatne</span>` : ""}
          <h1>${esc(o.tytul)}</h1>
          <div class="cena">${zl(o.cena)}</div>
          <table class="tabela">${wiersze.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
          ${kontakt(o)}
          ${linki}
        </aside>
      </div>
      <p class="dopisek"><a href="${ob ? `/${ob.slug}/` : "/"}">← ${ob ? `Więcej nieruchomości: ${esc(ob.nazwa)} i okolice` : "Wszystkie oferty"}</a></p>
      <div class="sprzedajacy">
        <strong>Sprzedajesz ${esc((TYPY[o.typ] || "nieruchomość").toLowerCase())} ${ob ? `w okolicy: ${esc(ob.nazwa)}` : ""}?</strong>
        Dodaj ogłoszenie do Kingdom Nieruchomości za darmo, bez umowy i bez prowizji. <a href="/sprzedaj-bez-posrednika/">Jak to działa</a> · <a href="/poradnik/ile-zaoszczedzisz-sprzedajac-bez-posrednika/">Ile zaoszczędzisz bez pośrednika</a>
      </div>
    </section>`,
    skrypty: `<script>
document.querySelectorAll(".miniatury img").forEach(function (im) {
  im.addEventListener("click", function () {
    document.getElementById("glowne").src = im.dataset.pelne || im.src;
    document.querySelectorAll(".miniatury img").forEach(function (x) { x.classList.toggle("wybrana", x === im); });
  });
});
</script>`,
  });
}

// ---------- budowanie ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
const POMIN = new Set(["dist", "narzedzia", "artykuly", "node_modules", ".git", ".github", "wrangler.jsonc", "README.md", "index.html", ".gitignore", ".assetsignore", "package.json", "package-lock.json", "src"]);
for (const f of fs.readdirSync(ROOT)) if (!POMIN.has(f) && !f.startsWith(".")) fs.cpSync(path.join(ROOT, f), path.join(DIST, f), { recursive: true });
await zdjeciaZewnetrzne(oferty, ROOT, DIST);

const zapisz = (p, html) => { const f = path.join(DIST, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
zapisz("index.html", glowna());
for (const ob of OBSZARY) zapisz(`${ob.slug}/index.html`, lokalna(ob));
zapisz("dodaj-ogloszenie/index.html", dodaj());
zapisz("oznacz-zdjecia/index.html", oznacz());
zapisz("sprzedaj-bez-posrednika/index.html", usluga());
zapisz("manifest/index.html", manifest());
const STREFA = strefa({ strona, esc, tel, firma, ORG, okruszki, listaArt, ARTYKULY, DOMENA });
for (const [sc, html] of STREFA) zapisz(sc.slice(1) + "index.html", html);
zapisz("poradnik/index.html", poradnik());
for (const a of ARTYKULY) zapisz(`poradnik/${a.slug}/index.html`, artykul(a));
zapisz("polityka-prywatnosci/index.html", polityka());
for (const o of oferty) zapisz(`oferty/${o.id}/index.html`, oferta(o));
zapisz("404.html", strona({ tytul: "Nie znaleziono strony | Kingdom Nieruchomości", opis: "Nie znaleziono strony.", sciezka: "/404", robots: "noindex",
  tresc: `    <section class="wrap" style="padding:60px 0"><h1>Nie znaleziono strony</h1><p>Ta oferta mogła zostać już sprzedana. <a href="/">Zobacz aktualne oferty</a>.</p></section>` }));

const dzis = new Date().toISOString().slice(0, 10);
const adresy = ["/", "/manifest/", "/sprzedaj-bez-posrednika/", ...STREFA.map(([sc]) => sc), "/dodaj-ogloszenie/", "/oznacz-zdjecia/", "/poradnik/", ...ARTYKULY.map((a) => `/poradnik/${a.slug}/`), ...OBSZARY.filter((ob) => ileOfert(ob)).map((ob) => `/${ob.slug}/`), ...oferty.map((o) => `/oferty/${encodeURIComponent(o.id)}/`)];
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
