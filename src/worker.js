// Worker strony Kingdom: pliki statyczne z dist/ + wysyłka powiadomienia do sprzedającego.
// POST /api/powiadom  {klucz, do, imie, oferta}
//  - klucz: sekret KLUCZ_WYSYLKI (ustawiony w Cloudflare, nie w repozytorium)
//  - wysyła wyłącznie stały szablon "Twoje ogłoszenie jest już opublikowane" z linkiem do istniejącej oferty
const NADAWCA = { email: "ogloszenia@kingdom-nieruchomosci.pl", name: "Kingdom Nieruchomości" };
const DOMENA = "https://kingdom-nieruchomosci.pl";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

function tresc(imie, link, tytul, zaChwile = false) {
  const powitanie = imie ? `Dzień dobry ${imie},` : "Dzień dobry,";
  const porady = [
    ["Jak sprzedać samemu krok po kroku", `${DOMENA}/poradnik/sprzedaz-nieruchomosci-krok-po-kroku/`],
    ["Jak odpowiadać biurom, które dzwonią", `${DOMENA}/poradnik/jak-uniknac-telefonow-od-biur-nieruchomosci/`],
    ["Druki do pobrania (umowa przedwstępna, protokół)", `${DOMENA}/druki/`],
  ];
  const text = `${powitanie}

Twoje ogłoszenie jest już opublikowane na Kingdom Nieruchomości${zaChwile ? " (strona ogłoszenia będzie widoczna w ciągu kilku minut)" : ""}:
${tytul ? tytul + "\n" : ""}${link}

Na zdjęcia dodaliśmy logo Kingdom – to sygnał dla biur, że ogłoszeniem ktoś się już zajmuje, więc telefonów „mam klienta na Pana dom” powinno być mniej. Jeśli jednak ktoś zadzwoni, wystarczy powiedzieć, że ogłoszenie jest opublikowane w Kingdom Nieruchomości.

Może się przydać:
${porady.map(([t, u]) => `• ${t}: ${u}`).join("\n")}

Udostępnij link znajomym i w lokalnych grupach – im więcej osób zobaczy ogłoszenie, tym szybciej znajdzie się kupujący.

Chcesz zmienić cenę, opis lub zdjęcia albo nieruchomość jest już sprzedana? Odpisz na tego maila.

Powodzenia ze sprzedażą!
Kingdom Nieruchomości
${DOMENA}`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#1a1a1a;max-width:560px">
<p>${esc(powitanie)}</p>
<p>Twoje ogłoszenie jest już opublikowane na Kingdom Nieruchomości${zaChwile ? " (strona ogłoszenia będzie widoczna w ciągu kilku minut)" : ""}:</p>
<p style="margin:18px 0"><a href="${esc(link)}" style="background:#ffd42a;color:#1a1a1a;text-decoration:none;font-weight:bold;padding:12px 18px;border-radius:10px;display:inline-block">${esc(tytul || "Zobacz swoje ogłoszenie")}</a></p>
<p>Na zdjęcia dodaliśmy logo Kingdom – to sygnał dla biur, że ogłoszeniem ktoś się już zajmuje, więc telefonów „mam klienta na Pana dom” powinno być mniej. Jeśli jednak ktoś zadzwoni, wystarczy powiedzieć, że ogłoszenie jest opublikowane w Kingdom Nieruchomości.</p>
<p><b>Może się przydać:</b></p>
<ul>${porady.map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join("")}</ul>
<p>Udostępnij link znajomym i w lokalnych grupach – im więcej osób zobaczy ogłoszenie, tym szybciej znajdzie się kupujący.</p>
<p>Chcesz zmienić cenę, opis lub zdjęcia albo nieruchomość jest już sprzedana? Po prostu odpisz na tego maila.</p>
<p>Powodzenia ze sprzedażą!<br><b>Kingdom Nieruchomości</b><br><a href="${DOMENA}">kingdom-nieruchomosci.pl</a></p>
</div>`;
  return { text, html };
}


// ---------- automatyczna publikacja pełnych ogłoszeń z formularza Tally ----------
// Tally (webhook) -> POST /api/tally -> sprawdzenie podpisu i prostych reguł -> commit do oferty.json na GitHubie
// -> Cloudflare przebudowuje stronę (2–3 min) -> mail do sprzedającego.
// Zgłoszenia z linkiem do innego portalu i wszystko, co nie przejdzie reguł, zostaje do ręcznego sprawdzenia (2x dziennie).
const REPO = "blparda/kingdom";
const TYPY = { "Dom": "dom", "Mieszkanie": "mieszkanie", "Działka": "dzialka", "Lokal użytkowy": "lokal" };
const ZAKAZANE = /(biur[oa] nieruchomo|pośrednik|posrednik|prowizj|agencj|deweloper|licencj|www\.|https?:\/\/|@)/i;

function b64ToUtf8(b64) { const bin = atob(b64.replace(/\n/g, "")); return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))); }
function utf8ToB64(str) { const bytes = new TextEncoder().encode(str); let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(bin); }

async function podpisOk(raw, naglowek, sekret) {
  if (!sekret || !naglowek) return false;
  const klucz = await crypto.subtle.importKey("raw", new TextEncoder().encode(sekret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const policz = async (txt) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", klucz, new TextEncoder().encode(txt)))));
  if (await policz(raw) === naglowek) return true;
  try { return await policz(JSON.stringify(JSON.parse(raw))) === naglowek; } catch { return false; }
}

const slug = (s) => String(s || "").toLowerCase()
  .replace(/[ąàá]/g, "a").replace(/[ćč]/g, "c").replace(/[ęé]/g, "e").replace(/ł/g, "l").replace(/[ńñ]/g, "n").replace(/[óö]/g, "o").replace(/[śš]/g, "s").replace(/[źżž]/g, "z")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");

function pola(fields) {
  const m = {};
  for (const f of fields || []) {
    if (f.key && /_[0-9a-f-]{36}$/.test(f.key) && f.type === "CHECKBOXES") continue; // pojedyncze pola checkboxów
    let v = f.value;
    if (Array.isArray(v) && f.options) v = v.map((id) => (f.options.find((o) => o.id === id) || {}).text).filter(Boolean);
    m[f.label] = v;
  }
  return m;
}

function ocena(p) {
  const tryb = (p["Jak chcesz dodać ogłoszenie?"] || [])[0] || "";
  if (!/pełne ogłoszenie/i.test(tryb)) return { auto: false, powod: "zgłoszenie z linkiem – do sprawdzenia ręcznie" };
  const osw = p["Oświadczenia"] || [];
  if (osw.length < 3) return { auto: false, powod: "brak oświadczeń" };
  const typ = TYPY[(p["Rodzaj nieruchomości"] || [])[0]];
  if (!typ) return { auto: false, powod: "rodzaj „Inne”" };
  const tytul = String(p["Tytuł ogłoszenia"] || "").trim();
  const opis = String(p["Opis"] || "").trim();
  const cena = Number(p["Cena (zł)"]);
  const pow = Number(p["Powierzchnia (m²)"]);
  const miejsce = String(p["Miejscowość"] || "").trim();
  const zdj = (p["Zdjęcia"] || []).filter((z) => z && z.url && /^image\//.test(z.mimeType || "image/"));
  if (tytul.length < 8 || opis.length < 40 || !miejsce) return { auto: false, powod: "za mało treści" };
  if (!(cena >= 10000 && cena <= 20000000)) return { auto: false, powod: "nietypowa cena" };
  if (!(pow > 5 && pow < 1000000)) return { auto: false, powod: "nietypowa powierzchnia" };
  if (!zdj.length) return { auto: false, powod: "brak zdjęć" };
  if (ZAKAZANE.test(tytul + " " + opis + " " + (p["Uwagi"] || ""))) return { auto: false, powod: "treść wygląda na biuro/link – do sprawdzenia ręcznie" };
  return { auto: true, typ, tytul, opis, cena, pow, miejsce, zdj };
}

async function gh(env, sciezka, init = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/${sciezka}`, {
    ...init,
    headers: { "authorization": `Bearer ${env.GITHUB_TOKEN}`, "accept": "application/vnd.github+json", "user-agent": "kingdom-automat", "x-github-api-version": "2022-11-28", ...(init.headers || {}) },
  });
  if (!r.ok) throw new Error(`GitHub ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

async function tally(request, env) {
  const raw = await request.text();
  if (!(await podpisOk(raw, request.headers.get("tally-signature"), env.TALLY_SECRET))) return json({ ok: false, blad: "zły podpis" }, 401);
  const d = JSON.parse(raw).data || {};
  const p = pola(d.fields);
  const o = ocena(p);
  if (!o.auto) return json({ ok: true, auto: false, powod: o.powod });
  if (!env.GITHUB_TOKEN) return json({ ok: true, auto: false, powod: "brak GITHUB_TOKEN" });

  const zrodlo = `tally:${d.submissionId || d.responseId}`;
  const plik = await gh(env, "contents/oferty.json?ref=main");
  const dane = JSON.parse(b64ToUtf8(plik.content));
  if (dane.oferty.some((x) => x.zrodlo === zrodlo)) return json({ ok: true, auto: true, powtorka: true });

  const miasto = o.miejsce.split(",")[0];
  let id = slug(`${miasto}-${o.typ}-${String(d.submissionId || "").toLowerCase()}`);
  const imie = String(p["Imię i nazwisko"] || "").trim().split(/\s+/)[0] || "";
  const pokazTel = /numer telefonu/i.test((p["Jak kupujący mają się z Tobą kontaktować?"] || [])[0] || "");
  const telefon = String(p["Telefon"] || "").replace(/^\+48/, "").replace(/\D/g, "").replace(/^(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3");
  const oferta = {
    id, typ: o.typ, tytul: o.tytul,
    lokalizacja: o.miejsce.charAt(0).toUpperCase() + o.miejsce.slice(1),
    cena: o.cena, powierzchnia: o.pow,
    ...(p["Liczba pokoi"] ? { pokoje: Number(p["Liczba pokoi"]) } : {}),
    ...(o.typ === "dom" && p["Powierzchnia działki przy domu (m²)"] ? { dzialka: Number(p["Powierzchnia działki przy domu (m²)"]) } : {}),
    status: "Nowość", opis: o.opis,
    zdjecia: o.zdj.map((z) => z.url),
    prywatne: true,
    ...(pokazTel && telefon ? { kontakt: { telefon, imie } } : {}),
    data: new Date().toISOString().slice(0, 10),
    zrodlo, automat: true,
  };
  dane.oferty.unshift(oferta);
  await gh(env, "contents/oferty.json", {
    method: "PUT",
    body: JSON.stringify({
      message: `Automat: nowe ogłoszenie ${id} z formularza`,
      content: utf8ToB64(JSON.stringify(dane, null, 2) + "\n"),
      sha: plik.sha, branch: "main",
      committer: { name: "kingdom-automat", email: "ogloszenia@kingdom-nieruchomosci.pl" },
    }),
  });

  // mail do sprzedającego – strona będzie gotowa za 2–3 minuty
  const email = String(p["E-mail"] || "").trim();
  let mail = null;
  if (/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(email)) {
    const { text, html } = tresc(imie, `${DOMENA}/oferty/${id}/`, o.tytul, true);
    try {
      const w = await env.EMAIL.send({ to: email, from: NADAWCA, replyTo: NADAWCA.email, subject: "Twoje ogłoszenie jest już na Kingdom Nieruchomości", text, html });
      mail = w?.messageId || true;
    } catch (e) { mail = "błąd: " + (e.code || e.message); }
  }
  return json({ ok: true, auto: true, id, mail });
}

async function powiadom(request, env) {
  if (!env.KLUCZ_WYSYLKI) return json({ ok: false, blad: "brak klucza w konfiguracji" }, 503);
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, blad: "zły JSON" }, 400); }
  if (!d || d.klucz !== env.KLUCZ_WYSYLKI) return json({ ok: false, blad: "brak dostępu" }, 403);
  const doKogo = String(d.do || "").trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(doKogo)) return json({ ok: false, blad: "zły adres" }, 400);
  const id = String(d.oferta || "");
  if (!/^[a-z0-9-]+$/.test(id)) return json({ ok: false, blad: "zła oferta" }, 400);
  // oferta musi istnieć na stronie
  const strona = await env.ASSETS.fetch(new Request(`${DOMENA}/oferty/${id}/`));
  if (strona.status !== 200) return json({ ok: false, blad: "oferta nie istnieje" }, 404);
  const html = await strona.text();
  const tytul = (/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] || "").replace(/<[^>]+>/g, "").trim();
  const imie = String(d.imie || "").replace(/[^\p{L} \-']/gu, "").trim().slice(0, 40);
  const link = `${DOMENA}/oferty/${id}/`;
  const { text, html: h } = tresc(imie, link, tytul);
  const wynik = await env.EMAIL.send({
    to: doKogo,
    from: NADAWCA,
    replyTo: NADAWCA.email,
    subject: "Twoje ogłoszenie jest już na Kingdom Nieruchomości",
    text,
    html: h,
  });
  return json({ ok: true, id: wynik?.messageId || null });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/tally") {
      if (request.method !== "POST") return json({ ok: false, blad: "tylko POST" }, 405);
      try { return await tally(request, env); }
      catch (e) { return json({ ok: false, blad: String(e && e.message || e) }, 500); }
    }
    if (url.pathname === "/api/powiadom") {
      if (request.method !== "POST") return json({ ok: false, blad: "tylko POST" }, 405);
      try { return await powiadom(request, env); }
      catch (e) { return json({ ok: false, kod: e && e.code || null, blad: String(e && e.message || e) }, 500); }
    }
    return env.ASSETS.fetch(request);
  },
};
