// Kingdom Nieruchomości – prosta strona z ofertami.
// Oferty są w pliku /oferty.json, dane firmy w /firma.json.

const TYPY = { dzialka: "Działka", dom: "Dom", mieszkanie: "Mieszkanie", lokal: "Lokal" };
const PORTALE = { olx: "OLX", otodom: "Otodom", gratka: "Gratka", morizon: "Morizon", nieruchomosci: "Nieruchomosci-online", facebook: "Facebook" };

let oferty = [];
let filtr = "";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const zl = (n) => (n == null || n === "" ? "Cena do uzgodnienia" : Number(n).toLocaleString("pl-PL") + " zł");
const zlm2 = (c, p) => { const v = c / p; return v.toLocaleString("pl-PL", { maximumFractionDigits: v < 100 ? 2 : 0 }) + " zł/m²"; };
const m2 = (n) => (n ? Number(n).toLocaleString("pl-PL") + " m²" : "");

function portal(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    const k = Object.keys(PORTALE).find((p) => h.includes(p));
    return k ? PORTALE[k] : h;
  } catch { return "portalu"; }
}

function zdjecie(o) {
  return (o.zdjecia && o.zdjecia[0]) || "/assets/znak.png";
}

function cechy(o) {
  const c = [];
  if (o.powierzchnia) c.push(m2(o.powierzchnia));
  if (o.dzialka && o.typ !== "dzialka") c.push("działka " + m2(o.dzialka));
  if (o.pokoje) c.push(o.pokoje + (o.pokoje == 1 ? " pokój" : o.pokoje < 5 ? " pokoje" : " pokoi"));
  return c.join(" · ");
}

function karta(o) {
  const za = o.powierzchnia && o.cena ? `<small> · ${zlm2(o.cena, o.powierzchnia)}</small>` : "";
  return `<a class="karta" href="#/oferta/${encodeURIComponent(o.id)}">
    <div class="foto" style="background-image:url('${esc(zdjecie(o))}')">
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

function pokazListe() {
  $("#szczegoly").hidden = true;
  $("#lista").hidden = false;
  document.querySelector(".hero").hidden = false;
  const widoczne = oferty.filter((o) => !filtr || o.typ === filtr);
  $("#siatka").innerHTML = widoczne.length
    ? widoczne.map(karta).join("")
    : `<p class="pusto">${oferty.length ? "Brak ofert w tej kategorii." : "Nowe oferty pojawią się wkrótce. Zapraszamy do kontaktu!"}</p>`;
  document.querySelectorAll(".filtr").forEach((b) => b.classList.toggle("aktywny", b.dataset.typ === filtr));
  document.title = "Kingdom Nieruchomości – działki, domy, mieszkania";
}

function pokazOferte(id) {
  const o = oferty.find((x) => x.id === id);
  if (!o) { location.hash = "#/"; return; }
  $("#lista").hidden = true;
  document.querySelector(".hero").hidden = true;
  const s = $("#szczegoly");
  s.hidden = false;
  const zdj = o.zdjecia && o.zdjecia.length ? o.zdjecia : ["/assets/znak.png"];
  const wiersze = [
    ["Rodzaj", TYPY[o.typ] || o.typ],
    ["Lokalizacja", o.lokalizacja],
    ["Powierzchnia", m2(o.powierzchnia)],
    ["Działka", o.typ !== "dzialka" ? m2(o.dzialka) : ""],
    ["Pokoje", o.pokoje],
    ["Cena za m²", o.powierzchnia && o.cena ? zlm2(o.cena, o.powierzchnia) : ""],
    ...Object.entries(o.parametry || {}),
  ].filter(([, v]) => v);
  const linki = (o.linki || []).map((u) => `<a class="przycisk drugi" href="${esc(u)}" target="_blank" rel="noopener">Zobacz ogłoszenie na ${esc(portal(u))}</a>`).join("");
  const tel = window.FIRMA && FIRMA.telefon ? `<a class="przycisk" href="tel:${esc(FIRMA.telefon.replace(/\s/g, ""))}">Zadzwoń: ${esc(FIRMA.telefon)}</a>` : `<a class="przycisk" href="#kontakt">Zapytaj o ofertę</a>`;

  s.innerHTML = `<a class="wstecz" href="#/">← Wszystkie oferty</a>
  <div class="szcz">
    <div>
      <div class="galeria">
        <img class="glowne" id="glowne" src="${esc(zdj[0])}" alt="${esc(o.tytul)}">
        ${zdj.length > 1 ? `<div class="miniatury">${zdj.map((z, i) => `<img src="${esc(z)}" data-i="${i}" class="${i ? "" : "wybrana"}" alt="Zdjęcie ${i + 1}" loading="lazy">`).join("")}</div>` : ""}
      </div>
      ${o.opis ? `<div class="tresc"><h2>Opis</h2>${esc(o.opis)}</div>` : ""}
    </div>
    <aside class="panel">
      <span class="znaczek" style="position:static">${esc(TYPY[o.typ] || o.typ)}</span>
      <h1>${esc(o.tytul)}</h1>
      <div class="cena">${zl(o.cena)}</div>
      <table class="tabela">${wiersze.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
      ${tel}
      ${linki}
    </aside>
  </div>`;
  s.querySelectorAll(".miniatury img").forEach((im) => im.addEventListener("click", () => {
    $("#glowne").src = im.src;
    s.querySelectorAll(".miniatury img").forEach((x) => x.classList.toggle("wybrana", x === im));
  }));
  document.title = o.tytul + " – Kingdom Nieruchomości";
  window.scrollTo(0, 0);
}

function trasa() {
  const m = location.hash.match(/^#\/oferta\/(.+)$/);
  if (m) pokazOferte(decodeURIComponent(m[1]));
  else if (location.hash === "#kontakt") { pokazListe(); $("#kontakt").scrollIntoView(); }
  else pokazListe();
}

async function start() {
  $("#rok").textContent = new Date().getFullYear();
  try {
    const [o, f] = await Promise.all([
      fetch("/oferty.json", { cache: "no-cache" }).then((r) => r.json()),
      fetch("/firma.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => ({})),
    ]);
    oferty = (o.oferty || o).filter((x) => !x.ukryta);
    window.FIRMA = f;
    const k = [];
    if (f.telefon) k.push(`tel. <a href="tel:${esc(f.telefon.replace(/\s/g, ""))}">${esc(f.telefon)}</a>`);
    if (f.email) k.push(`<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>`);
    if (f.adres) k.push(esc(f.adres));
    $("#kontakt-dane").innerHTML = k.join("<br>") || "Dane kontaktowe wkrótce.";
  } catch (e) {
    $("#siatka").innerHTML = `<p class="pusto">Nie udało się wczytać ofert.</p>`;
    return;
  }
  document.querySelectorAll(".filtr").forEach((b) => b.addEventListener("click", () => {
    filtr = b.dataset.typ;
    if (location.hash.startsWith("#/oferta/")) location.hash = "#/";
    pokazListe();
  }));
  window.addEventListener("hashchange", trasa);
  trasa();
}
start();
