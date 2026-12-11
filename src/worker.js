// Worker strony Kingdom: pliki statyczne z dist/ + wysyłka powiadomienia do sprzedającego.
// POST /api/powiadom  {klucz, do, imie, oferta}
//  - klucz: sekret KLUCZ_WYSYLKI (ustawiony w Cloudflare, nie w repozytorium)
//  - wysyła wyłącznie stały szablon "Twoje ogłoszenie jest już opublikowane" z linkiem do istniejącej oferty
const NADAWCA = { email: "ogloszenia@kingdom-nieruchomosci.pl", name: "Kingdom Nieruchomości" };
const DOMENA = "https://kingdom-nieruchomosci.pl";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

function tresc(imie, link, tytul) {
  const powitanie = imie ? `Dzień dobry ${imie},` : "Dzień dobry,";
  const porady = [
    ["Jak sprzedać samemu krok po kroku", `${DOMENA}/poradnik/sprzedaz-nieruchomosci-krok-po-kroku/`],
    ["Jak odpowiadać biurom, które dzwonią", `${DOMENA}/poradnik/jak-uniknac-telefonow-od-biur-nieruchomosci/`],
    ["Druki do pobrania (umowa przedwstępna, protokół)", `${DOMENA}/druki/`],
  ];
  const text = `${powitanie}

Twoje ogłoszenie jest już opublikowane na Kingdom Nieruchomości:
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
<p>Twoje ogłoszenie jest już opublikowane na Kingdom Nieruchomości:</p>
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
    if (url.pathname === "/api/powiadom") {
      if (request.method !== "POST") return json({ ok: false, blad: "tylko POST" }, 405);
      try { return await powiadom(request, env); }
      catch (e) { return json({ ok: false, kod: e && e.code || null, blad: String(e && e.message || e) }, 500); }
    }
    return env.ASSETS.fetch(request);
  },
};
