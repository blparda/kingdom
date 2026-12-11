// Strefa sprzedającego: kalkulatory, generator ogłoszenia, druki.
// Wywoływane z generuj.mjs: strefa(h) -> [[ścieżka, html], ...]

export const NARZEDZIA = [
  ["/dodaj-ogloszenie/", "Dodaj ogłoszenie za darmo", "Wklej link do ogłoszenia z OLX czy Otodom – opublikujemy je bez umowy i bez prowizji."],
  ["/oznacz-zdjecia/", "Logo na zdjęcia", "Oznacz wszystkie zdjęcia naraz. Mniej telefonów od biur nieruchomości."],
  ["/kalkulator-prowizji/", "Kalkulator prowizji", "Sprawdź, ile zostaje w Twojej kieszeni, gdy sprzedajesz bez pośrednika."],
  ["/kalkulator-podatku-od-sprzedazy/", "Czy zapłacę podatek?", "Sprawdź, od kiedy sprzedasz bez podatku i ile wyniesie podatek przed upływem 5 lat."],
  ["/generator-ogloszenia/", "Generator ogłoszenia", "Wypełnij kilka pól i skopiuj gotowy tytuł i opis ogłoszenia."],
  ["/druki/lista-dokumentow/", "Lista dokumentów", "Checklista dokumentów do sprzedaży mieszkania, domu i działki – do druku."],
  ["/druki/protokol-zdawczo-odbiorczy/", "Protokół zdawczo-odbiorczy", "Wzór do wydrukowania przy przekazaniu kluczy."],
  ["/druki/plakat-sprzedam/", "Plakat „Sprzedam”", "Wpisz numer telefonu i wydrukuj plakat na okno lub ogrodzenie."],
];

export function kafelkiNarzedzi(esc, pomin = "", filtr = () => true) {
  return `<div class="narzedzia">${NARZEDZIA.filter(([u]) => u !== pomin && filtr(u)).map(([u, t, o]) => `<a class="narz" href="${u}"><strong>${esc(t)}</strong><span>${esc(o)}</span></a>`).join("")}</div>`;
}

const DRUK_CSS = `<style>
@media print {
  .top, .stopka, .no-print, .okruszki { display: none !important; }
  body { background: #fff; }
  .druk { box-shadow: none !important; padding: 0 !important; }
  @page { margin: 14mm; }
}
</style>`;

export function strefa(h) {
  const { strona, esc, tel, firma, ORG, okruszki, kafelki, listaArt, ARTYKULY } = h;
  const art = (re) => ARTYKULY.filter((a) => re.test(a.slug));
  const strefaDol = (sciezka) => `
    <section class="wrap no-print" style="padding:8px 0 48px">
      <h2 class="naglowek">Inne narzędzia dla sprzedających samodzielnie</h2>
      ${kafelkiNarzedzi(esc, sciezka)}
    </section>`;
  const naglowek = (sciezka, nazwa, h1, wstep) => `    <section class="hero hero-maly no-print">
      <div class="wrap">
        <nav class="okruszki"><a href="/">Strona główna</a> › <a href="/sprzedaj-bez-posrednika/">Sprzedaj bez pośrednika</a> › ${esc(nazwa)}</nav>
        <h1>${h1}</h1>
        <p>${wstep}</p>
      </div>
    </section>`;
  const ld = (sciezka, nazwa, extra = []) => [ORG, okruszki([["Strona główna", "/"], ["Sprzedaj bez pośrednika", "/sprzedaj-bez-posrednika/"], [nazwa, sciezka]]), ...extra];
  const app = (sciezka, nazwa, opis) => ({ "@context": "https://schema.org", "@type": "WebApplication", name: nazwa, description: opis, url: h.DOMENA + sciezka, applicationCategory: "FinanceApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: 0, priceCurrency: "PLN" }, inLanguage: "pl" });

  const strony = [];

  // ---------- kalkulator prowizji ----------
  {
    const s = "/kalkulator-prowizji/";
    const opis = "Darmowy kalkulator: ile wynosi prowizja biura nieruchomości (2–3% + VAT) i ile zaoszczędzisz, sprzedając mieszkanie, dom lub działkę bez pośrednika.";
    strony.push([s, strona({
      tytul: "Kalkulator prowizji biura nieruchomości – ile zaoszczędzisz bez pośrednika | Kingdom",
      opis, sciezka: s,
      jsonld: ld(s, "Kalkulator prowizji", [app(s, "Kalkulator prowizji biura nieruchomości", opis)]),
      tresc: `${naglowek(s, "Kalkulator prowizji", 'Kalkulator prowizji <span>– ile zaoszczędzisz bez pośrednika</span>', "Zobacz, ile biuro zarobiłoby na Twojej nieruchomości – od Ciebie i od kupującego. A potem zatrzymaj te pieniądze.")}
    <section class="wrap kalk">
      <div class="kalk-pola">
        <label>Cena nieruchomości (zł)<input type="text" inputmode="numeric" id="cena" value="500 000"></label>
        <label>Prowizja od sprzedającego: <b id="pTxt">3%</b><input type="range" id="proc" min="0.5" max="6" step="0.1" value="3"></label>
        <label class="ch"><input type="checkbox" id="vat" checked> Doliczyć VAT 23% (większość biur jest płatnikami VAT)</label>
        <label class="ch"><input type="checkbox" id="kup" checked> Kupujący też płaci prowizję biuru</label>
        <label id="kupL">Prowizja od kupującego: <b id="kTxt">2.5%</b><input type="range" id="kproc" min="0.5" max="6" step="0.1" value="2.5"></label>
        <label>Twoje koszty sprzedaży samodzielnej (zł)<input type="text" inputmode="numeric" id="koszt" value="1 500"><small>np. zdjęcia, świadectwo energetyczne, wyróżnienie ogłoszenia</small></label>
      </div>
      <div class="kalk-wynik">
        <p>Prowizja, którą zapłaciłbyś biuru</p>
        <div class="duza" id="wProw">–</div>
        <p>Zostaje u Ciebie po odjęciu kosztów sprzedaży samodzielnej</p>
        <div class="duza zolta" id="wZysk">–</div>
        <p id="wKup"></p>
        <div id="winwin" class="winwin"></div>
        <a class="przycisk" href="/dodaj-ogloszenie/">Sprzedaj sam – dodaj ogłoszenie za darmo</a>
        <p class="maly">Stawki są orientacyjne – każde biuro ustala je samo. Kalkulator działa w Twojej przeglądarce i nigdzie nie wysyła danych.</p>
      </div>
    </section>
    <section class="wrap tekst artykul" style="padding-top:0">
      <div class="art-tresc">
        <h2>Ile wynosi prowizja biura nieruchomości?</h2>
        <p>Najczęściej 2–3% ceny sprzedaży, do tego 23% VAT. Część biur pobiera prowizję od obu stron transakcji, a niektóre mają kwotę minimalną. Przy mieszkaniu za 500 000 zł prowizja 3% z VAT to 18 450 zł.</p>
        <p>Wiele biur bierze prowizję od obu stron. Przy mieszkaniu za 500 000 zł to razem nawet 36 900 zł. Policzyliśmy to w artykule <a href="/poradnik/prowizja-od-kupujacego-i-sprzedajacego/">Prowizja od obu stron – ile naprawdę bierze biuro</a>. Uważamy, że to za dużo – <a href="/manifest/">przeczytaj nasz manifest</a>.</p>
        <p>Więcej przykładów: <a href="/poradnik/ile-zaoszczedzisz-sprzedajac-bez-posrednika/">Ile zaoszczędzisz, sprzedając bez pośrednika</a>.</p>
      </div>
    </section>
    ${strefaDol(s)}`,
      skrypty: `<script>
(function(){
  var $=function(i){return document.getElementById(i)};
  var num=function(v){return Number(String(v).replace(/[^0-9,\\.]/g,"").replace(",","."))||0};
  var zl=function(n){return Math.round(n).toLocaleString("pl-PL")+" zł"};
  function licz(){
    var c=num($("cena").value), p=Number($("proc").value), k=Number($("kproc").value), v=$("vat").checked?1.23:1;
    $("pTxt").textContent=p.toFixed(1).replace(".",",")+"%"; $("kTxt").textContent=k.toFixed(1).replace(".",",")+"%";
    $("kupL").style.display=$("kup").checked?"":"none";
    var prow=c*p/100*v, zysk=prow-num($("koszt").value);
    $("wProw").textContent=zl(prow); $("wZysk").textContent=zl(Math.max(0,zysk));
    var pk=c*k/100*v;
    $("wKup").innerHTML=$("kup").checked?"Kupujący zapłaciłby biuru kolejne <b>"+zl(pk)+"</b>. Razem biuro wzięłoby z tej transakcji <b>"+zl(prow+pk)+"</b>.":"";
    if($("kup").checked&&c>0){
      var nowa=Math.round((c-pk/2)/1000)*1000;
      $("winwin").innerHTML="<b>Propozycja dla obu stron:</b> obniż cenę do <b>"+zl(nowa)+"</b>. Ty dostaniesz o <b>"+zl(nowa-(c-prow))+"</b> więcej niż przez biuro, a kupujący zapłaci o <b>"+zl(c+pk-nowa)+"</b> mniej. Traci tylko pośrednik.";
    } else $("winwin").innerHTML="";
  }
  ["cena","proc","kproc","vat","kup","koszt"].forEach(function(i){$(i).addEventListener("input",licz);$(i).addEventListener("change",licz)});
  $("cena").addEventListener("blur",function(){this.value=num(this.value).toLocaleString("pl-PL")});
  licz();
})();
</script>`,
    })]);
  }

  // ---------- kalkulator podatku ----------
  {
    const s = "/kalkulator-podatku-od-sprzedazy/";
    const opis = "Sprawdź, czy zapłacisz podatek od sprzedaży mieszkania, domu lub działki. Zasada 5 lat, spadek, darowizna i szacunek podatku 19% – prosty kalkulator.";
    const rok = new Date().getFullYear();
    strony.push([s, strona({
      tytul: "Kalkulator podatku od sprzedaży nieruchomości – czy zapłacę podatek? | Kingdom",
      opis, sciezka: s,
      jsonld: ld(s, "Kalkulator podatku", [app(s, "Kalkulator podatku od sprzedaży nieruchomości", opis)]),
      tresc: `${naglowek(s, "Kalkulator podatku", 'Czy zapłacę podatek <span>od sprzedaży nieruchomości?</span>', "Podaj, jak i kiedy nieruchomość stała się Twoja. Powiemy, od kiedy sprzedasz ją bez podatku dochodowego.")}
    <section class="wrap kalk">
      <div class="kalk-pola">
        <label>Jak nabyłeś nieruchomość?
          <select id="jak">
            <option value="zakup">Kupiłem / wybudowałem</option>
            <option value="spadek">Spadek</option>
            <option value="darowizna">Darowizna</option>
          </select></label>
        <label id="rokL">Rok nabycia<input type="number" id="rokN" min="1950" max="${rok + 1}" value="${rok - 3}"></label>
        <p class="maly" id="spadekInfo" hidden>Przy spadku wpisz rok, w którym nieruchomość <b>kupił lub dostał zmarły</b>, a nie rok śmierci.</p>
        <label>Planowany rok sprzedaży<input type="number" id="rokS" min="${rok - 1}" max="${rok + 15}" value="${rok + 1}"></label>
        <details class="faq"><summary>Szacunek podatku (gdy sprzedajesz przed upływem 5 lat)</summary>
          <label>Cena sprzedaży (zł)<input type="text" inputmode="numeric" id="cS" value="400 000"></label>
          <label>Cena zakupu (zł) <small>– przy spadku i darowiźnie zwykle 0</small><input type="text" inputmode="numeric" id="cZ" value="320 000"></label>
          <label>Udokumentowane nakłady, np. remont z fakturami (zł)<input type="text" inputmode="numeric" id="nak" value="0"></label>
          <label>Koszty sprzedaży (zł)<input type="text" inputmode="numeric" id="kS" value="2 000"></label>
          <label>Ile wydasz na własne cele mieszkaniowe (ulga) (zł)<input type="text" inputmode="numeric" id="ulga" value="0"></label>
        </details>
      </div>
      <div class="kalk-wynik">
        <div class="duza" id="wynik">–</div>
        <p id="opisW"></p>
        <p id="podatek"></p>
        <a class="przycisk" href="/poradnik/podatek-od-sprzedazy-nieruchomosci/">Przeczytaj zasady prostym językiem</a>
        <p class="maly">Kalkulator pokazuje ogólne zasady (art. 10 ust. 1 pkt 8 ustawy o PIT) i nie zastępuje porady podatkowej. Nie uwzględnia m.in. współwłasności małżeńskiej, działalności gospodarczej ani zwolnień dla gospodarstw rolnych.</p>
      </div>
    </section>
    ${strefaDol(s)}`,
      skrypty: `<script>
(function(){
  var $=function(i){return document.getElementById(i)};
  var num=function(v){return Number(String(v).replace(/[^0-9,\\.]/g,"").replace(",","."))||0};
  var zl=function(n){return Math.round(n).toLocaleString("pl-PL")+" zł"};
  function licz(){
    var jak=$("jak").value, rN=Number($("rokN").value), rS=Number($("rokS").value);
    $("spadekInfo").hidden=jak!=="spadek";
    var wolny=rN+6;
    if(!rN||!rS){return}
    if(rS>=wolny){
      $("wynik").textContent="Bez podatku ✓";
      $("wynik").className="duza zolta";
      $("opisW").innerHTML="Pięć lat mija <b>31 grudnia "+(rN+5)+"</b>. Sprzedając w roku "+rS+", nie płacisz podatku dochodowego i nie składasz PIT-39.";
      $("podatek").textContent="";
    } else {
      $("wynik").textContent="Podatek możliwy";
      $("wynik").className="duza";
      $("opisW").innerHTML="Bez podatku sprzedasz od <b>1 stycznia "+wolny+"</b>. Sprzedając w roku "+rS+", rozliczasz sprzedaż w PIT-39 do 30 kwietnia "+(rS+1)+".";
      var przychod=num($("cS").value)-num($("kS").value);
      var dochod=Math.max(0,przychod-num($("cZ").value)-num($("nak").value));
      var proc=przychod>0?Math.min(1,num($("ulga").value)/przychod):0;
      var pod=dochod*(1-proc)*0.19;
      $("podatek").innerHTML="Szacunkowy podatek: <b>"+zl(pod)+"</b> (19% od dochodu "+zl(dochod)+(proc>0?", ulga mieszkaniowa "+Math.round(proc*100)+"%":"")+"). Rozwiń „Szacunek podatku”, żeby wpisać swoje kwoty.";
    }
  }
  ["jak","rokN","rokS","cS","cZ","nak","kS","ulga"].forEach(function(i){$(i).addEventListener("input",licz);$(i).addEventListener("change",licz)});
  licz();
})();
</script>`,
    })]);
  }

  // ---------- generator ogłoszenia ----------
  {
    const s = "/generator-ogloszenia/";
    const opis = "Darmowy generator ogłoszenia sprzedaży mieszkania, domu lub działki. Wypełnij pola, skopiuj gotowy tytuł i opis na OLX, Otodom czy Facebook.";
    strony.push([s, strona({
      tytul: "Generator ogłoszenia sprzedaży nieruchomości – gotowy opis za darmo | Kingdom",
      opis, sciezka: s,
      jsonld: ld(s, "Generator ogłoszenia", [app(s, "Generator ogłoszenia sprzedaży nieruchomości", opis)]),
      tresc: `${naglowek(s, "Generator ogłoszenia", 'Generator ogłoszenia <span>sprzedaży nieruchomości</span>', "Wypełnij to, co wiesz – puste pola pominiemy. Skopiuj gotowy tytuł i opis do dowolnego portalu.")}
    <section class="wrap kalk">
      <div class="kalk-pola" id="gen">
        <label>Rodzaj<select id="g_typ"><option>Mieszkanie</option><option>Dom</option><option>Działka budowlana</option><option>Działka rolna</option><option>Lokal użytkowy</option></select></label>
        <label>Miejscowość i dzielnica / ulica<input id="g_miejsce" placeholder="np. Poznań, Jeżyce"></label>
        <div class="dwa"><label>Powierzchnia (m²)<input id="g_pow" inputmode="decimal" placeholder="np. 62"></label><label>Działka (m²)<input id="g_dz" inputmode="decimal" placeholder="np. 800"></label></div>
        <div class="dwa"><label>Pokoje<input id="g_pok" inputmode="numeric"></label><label>Piętro / kondygnacje<input id="g_pietro" placeholder="np. 2/4"></label></div>
        <div class="dwa"><label>Rok budowy<input id="g_rok" inputmode="numeric"></label><label>Cena (zł)<input id="g_cena" inputmode="numeric"></label></div>
        <label>Ogrzewanie<input id="g_grz" placeholder="np. miejskie, gaz, pompa ciepła"></label>
        <label>Stan<select id="g_stan"><option value="">–</option><option>do zamieszkania</option><option>po remoncie</option><option>do odświeżenia</option><option>do remontu</option><option>stan deweloperski</option></select></label>
        <label>Atuty (po przecinku)<input id="g_atuty" placeholder="np. balkon, piwnica, garaż, ogród, cicha okolica"></label>
        <label>Otoczenie<input id="g_otocz" placeholder="np. szkoła 300 m, sklepy, przystanek"></label>
        <label>Stan prawny<select id="g_prawo"><option value="">–</option><option>własność, księga wieczysta</option><option>spółdzielcze własnościowe z księgą wieczystą</option><option>spółdzielcze własnościowe bez księgi</option></select></label>
        <label>Dla działki: przeznaczenie i media<input id="g_media" placeholder="np. MPZP – zabudowa jednorodzinna, prąd i woda w drodze"></label>
        <label>Dostępna od<input id="g_od" placeholder="np. od zaraz"></label>
        <label class="ch"><input type="checkbox" id="g_bez" checked> Dopisz „Sprzedaż bezpośrednio od właściciela – bez prowizji”</label>
      </div>
      <div class="kalk-wynik">
        <p>Tytuł</p>
        <div class="gotowe" id="g_tytul"></div>
        <button class="przycisk" type="button" data-kopiuj="g_tytul">Kopiuj tytuł</button>
        <p style="margin-top:18px">Opis</p>
        <div class="gotowe" id="g_opis" style="white-space:pre-line"></div>
        <button class="przycisk" type="button" data-kopiuj="g_opis">Kopiuj opis</button>
        <p class="maly">Dane nie są nigdzie wysyłane. Przeczytaj tekst przed publikacją i dopisz to, co wyróżnia Twoją nieruchomość.</p>
      </div>
    </section>
    <section class="wrap tekst" style="padding-top:0"><p>Masz gotowe ogłoszenie? <a href="/oznacz-zdjecia/">Oznacz zdjęcia logo</a> i <a href="/dodaj-ogloszenie/">dodaj je do Kingdom Nieruchomości za darmo</a>. Wskazówki: <a href="/poradnik/sprzedaz-domu-bez-posrednika-ogloszenie/">jak napisać ogłoszenie, przy którym dzwonią kupujący</a>.</p></section>
    ${strefaDol(s)}`,
      skrypty: `<script>
(function(){
  var v=function(i){return (document.getElementById(i).value||"").trim()};
  function gen(){
    var typ=v("g_typ"), dz=/Działka/.test(typ), m=v("g_miejsce"), pow=v("g_pow"), d=v("g_dz"), pok=v("g_pok"), at=v("g_atuty").split(",").map(function(x){return x.trim()}).filter(Boolean);
    var t=typ+(pow&&!dz?" "+pow+" m²":"")+(dz&&(d||pow)?" "+(d||pow)+" m²":"")+(pok?", "+pok+(pok=="1"?" pokój":(/^[234]$/.test(pok)?" pokoje":" pokoi")):"")+(typ=="Dom"&&d?", działka "+d+" m²":"")+(m?" – "+m:"")+(at[0]?", "+at[0]:"");
    var L=[];
    L.push("Sprzedam "+typ.toLowerCase()+(m?" – "+m:"")+".");
    var p=[];
    if(pow&&!dz)p.push("Powierzchnia: "+pow+" m²");
    if(d)p.push("Działka: "+d+" m²");
    if(pow&&dz&&!d)p.push("Powierzchnia działki: "+pow+" m²");
    if(pok)p.push("Pokoje: "+pok);
    if(v("g_pietro"))p.push((typ=="Dom"?"Kondygnacje: ":"Piętro: ")+v("g_pietro"));
    if(v("g_rok"))p.push("Rok budowy: "+v("g_rok"));
    if(v("g_grz"))p.push("Ogrzewanie: "+v("g_grz"));
    if(v("g_stan"))p.push("Stan: "+v("g_stan"));
    if(v("g_prawo"))p.push("Stan prawny: "+v("g_prawo"));
    if(v("g_media"))p.push("Przeznaczenie i media: "+v("g_media"));
    if(v("g_od"))p.push("Dostępne: "+v("g_od"));
    if(v("g_cena"))p.push("Cena: "+Number(v("g_cena").replace(/\\D/g,"")).toLocaleString("pl-PL")+" zł");
    if(p.length)L.push("\\n"+p.map(function(x){return "• "+x}).join("\\n"));
    if(at.length)L.push("\\nAtuty: "+at.join(", ")+".");
    if(v("g_otocz"))L.push("\\nOtoczenie: "+v("g_otocz")+".");
    L.push("\\nZapraszam na oglądanie – najlepiej po wcześniejszym umówieniu telefonicznym.");
    if(document.getElementById("g_bez").checked)L.push("Sprzedaż bezpośrednio od właściciela – bez prowizji dla kupującego.");
    document.getElementById("g_tytul").textContent=t;
    document.getElementById("g_opis").textContent=L.join("\\n");
  }
  document.querySelectorAll("#gen input,#gen select").forEach(function(e){e.addEventListener("input",gen);e.addEventListener("change",gen)});
  document.querySelectorAll("[data-kopiuj]").forEach(function(b){b.addEventListener("click",function(){
    navigator.clipboard.writeText(document.getElementById(b.dataset.kopiuj).textContent).then(function(){var o=b.textContent;b.textContent="Skopiowano ✓";setTimeout(function(){b.textContent=o},1500)});
  })});
  gen();
})();
</script>`,
    })]);
  }

  // ---------- druki ----------
  const przyciskDruku = `<p class="no-print" style="margin:0 0 18px"><button class="przycisk" type="button" onclick="window.print()" style="display:inline-block;border:0;cursor:pointer;font:inherit;font-weight:700">Drukuj / zapisz jako PDF</button></p>`;
  const kratka = (t) => `<li><span class="kw"></span>${t}</li>`;
  {
    const s = "/druki/lista-dokumentow/";
    const grupy = [
      ["Zawsze", ["Dowód osobisty (na akt notarialny)", "Numer księgi wieczystej – sprawdź aktualność wpisów na ekw.ms.gov.pl", "Dokument nabycia: akt notarialny zakupu / darowizny, postanowienie o nabyciu spadku lub akt poświadczenia dziedziczenia", "Zgoda banku na wykreślenie hipoteki (jeśli był kredyt)", "Zaświadczenie o braku osób zameldowanych (z urzędu gminy)"]],
      ["Mieszkanie", ["Świadectwo charakterystyki energetycznej", "Zaświadczenie ze spółdzielni lub od zarządcy wspólnoty o braku zaległości w opłatach", "Przy spółdzielczym prawie bez księgi: zaświadczenie ze spółdzielni o przysługującym prawie", "Ostatnie rachunki za media (dla kupującego)"]],
      ["Dom", ["Świadectwo charakterystyki energetycznej", "Wypis z rejestru gruntów (starostwo)", "Wypis i wyrys z planu miejscowego lub zaświadczenie z gminy", "Dokumentacja budowy / pozwolenie na użytkowanie (jeśli masz)", "Zaświadczenie o braku zaległości w podatku od nieruchomości (jeśli notariusz wymaga)"]],
      ["Działka", ["Wypis z rejestru gruntów z klasą gleby (starostwo)", "Wypis i wyrys z planu miejscowego lub decyzja o warunkach zabudowy", "Zaświadczenie, czy działka leży na obszarze rewitalizacji / w lesie (z gminy, jeśli notariusz wymaga)", "Przy działce rolnej ≥ 1 ha: informacja o wymaganiach KOWR (zapytaj notariusza)", "Mapa z granicami / dokumenty z wznowienia granic (jeśli były)"]],
      ["Przed aktem", ["Projekt aktu notarialnego – przeczytany w domu", "Numer konta do przelewu", "Protokół zdawczo-odbiorczy (wzór na kingdom-nieruchomosci.pl/druki/)", "Klucze, piloty, karty – policzone"]],
    ];
    strony.push([s, strona({
      tytul: "Lista dokumentów do sprzedaży mieszkania, domu i działki – checklista do druku | Kingdom",
      opis: "Jakie dokumenty są potrzebne do sprzedaży mieszkania, domu lub działki? Darmowa checklista do wydrukowania lub zapisania jako PDF.",
      sciezka: s, jsonld: ld(s, "Lista dokumentów"),
      tresc: `${naglowek(s, "Lista dokumentów", 'Lista dokumentów <span>do sprzedaży nieruchomości</span>', "Wydrukuj i odhaczaj. Notariusz może poprosić o coś jeszcze – zadzwoń do niego przed umówieniem aktu.")}
    ${DRUK_CSS}
    <section class="wrap tekst druk">
      ${przyciskDruku}
      <h2 style="margin-top:0">Dokumenty do sprzedaży nieruchomości – checklista</h2>
      ${grupy.map(([g, l]) => `<h3>${esc(g)}</h3><ul class="kratki">${l.map((x) => kratka(esc(x))).join("")}</ul>`).join("\n      ")}
      <p class="maly">Kingdom Nieruchomości · kingdom-nieruchomosci.pl · Sprzedajesz sam? Dodaj ogłoszenie za darmo, bez umowy i bez prowizji.</p>
    </section>
    ${strefaDol(s)}`,
    })]);
  }
  {
    const s = "/druki/protokol-zdawczo-odbiorczy/";
    const linia = (t) => `<p class="linia"><span>${t}</span></p>`;
    strony.push([s, strona({
      tytul: "Protokół zdawczo-odbiorczy mieszkania lub domu – wzór do druku | Kingdom",
      opis: "Darmowy wzór protokołu zdawczo-odbiorczego przy sprzedaży mieszkania lub domu: stany liczników, klucze, wyposażenie. Wydrukuj lub zapisz jako PDF.",
      sciezka: s, jsonld: ld(s, "Protokół zdawczo-odbiorczy"),
      tresc: `${naglowek(s, "Protokół zdawczo-odbiorczy", 'Protokół zdawczo-odbiorczy <span>– wzór do druku</span>', "Spiszcie go przy przekazaniu kluczy – dopiero gdy pieniądze są na Twoim koncie.")}
    ${DRUK_CSS}
    <section class="wrap tekst druk protokol">
      ${przyciskDruku}
      <h2 style="text-align:center;margin-top:0">PROTOKÓŁ ZDAWCZO-ODBIORCZY</h2>
      ${linia("Miejscowość i data:")}
      ${linia("Adres nieruchomości:")}
      ${linia("Akt notarialny (Rep. A nr, data, notariusz):")}
      <h3>Strony</h3>
      ${linia("Przekazujący (sprzedający) – imię i nazwisko:")}
      ${linia("Przejmujący (kupujący) – imię i nazwisko:")}
      <h3>Stany liczników</h3>
      <table class="tab-art"><thead><tr><th>Licznik</th><th>Numer licznika</th><th>Stan</th></tr></thead><tbody>
        ${["Energia elektryczna", "Gaz", "Woda zimna", "Woda ciepła", "Ciepło / podzielniki", "Inne"].map((l) => `<tr><td>${l}</td><td></td><td></td></tr>`).join("")}
      </tbody></table>
      <h3>Klucze i dostęp</h3>
      <table class="tab-art"><thead><tr><th>Rodzaj</th><th>Liczba</th></tr></thead><tbody>
        ${["Klucze do drzwi wejściowych", "Klucze do skrzynki pocztowej", "Klucze / pilot do bramy, garażu", "Klucze do piwnicy / komórki", "Karty, chipy, kody"].map((l) => `<tr><td>${l}</td><td></td></tr>`).join("")}
      </tbody></table>
      <h3>Wyposażenie pozostawione w nieruchomości</h3>
      ${linia("")}${linia("")}${linia("")}
      <h3>Uwagi o stanie technicznym</h3>
      ${linia("")}${linia("")}
      <p>Przejmujący potwierdza odbiór nieruchomości wraz z kluczami i wyposażeniem wymienionym powyżej. Przekazujący potwierdza otrzymanie całej ceny sprzedaży.</p>
      <div class="podpisy"><span>Przekazujący (podpis)</span><span>Przejmujący (podpis)</span></div>
    </section>
    ${strefaDol(s)}`,
    })]);
  }
  {
    const s = "/druki/plakat-sprzedam/";
    strony.push([s, strona({
      tytul: "Plakat „Sprzedam” do druku – baner na okno i ogrodzenie za darmo | Kingdom",
      opis: "Wpisz numer telefonu i wydrukuj duży plakat „Sprzedam” na okno, balkon lub ogrodzenie. Darmowy szablon A4 – sprzedaż bezpośrednio od właściciela.",
      sciezka: s, jsonld: ld(s, "Plakat Sprzedam"),
      tresc: `${naglowek(s, "Plakat „Sprzedam”", 'Plakat „Sprzedam” <span>do wydrukowania</span>', "Wiele osób szuka nieruchomości, jeżdżąc po okolicy. Wpisz dane, wydrukuj w poziomie na A4 lub A3 i powieś w oknie albo na ogrodzeniu (w koszulce foliowej).")}
    <style>
      .plakat { background: #ffd42a; color: #1c1c22; border-radius: 14px; padding: 34px 30px; text-align: center; aspect-ratio: 297/210; display: flex; flex-direction: column; justify-content: center; gap: 6px; max-width: 900px; margin: 0 auto; }
      .plakat { container-type: inline-size; --n1: 8; --n3: 16; }
      .plakat > div { white-space: nowrap; }
      .plakat .p1 { font-size: min(calc(128cqw / var(--n1)), 24cqw); font-weight: 900; line-height: 1; }
      .plakat .p2 { font-size: 4.2cqw; font-weight: 700; }
      .plakat .p3 { font-size: min(calc(140cqw / var(--n3)), 13cqw); font-weight: 900; letter-spacing: .02em; }
      .plakat .p4 { font-size: 2.4cqw; font-weight: 600; }
      @media print {
        .top, .stopka, .no-print, .hero { display: none !important; }
        body { background: #fff; }
        @page { size: A4 landscape; margin: 8mm; }
        .plakat { max-width: none; width: 100%; height: 190mm; aspect-ratio: auto; border-radius: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
    </style>
    <section class="wrap" style="padding:28px 0 40px">
      <div class="kalk-pola no-print" style="max-width:900px;margin:0 auto 20px">
        <div class="dwa">
          <label>Napis główny<select id="pl_1"><option>SPRZEDAM</option><option>NA SPRZEDAŻ</option><option>SPRZEDAM DZIAŁKĘ</option><option>SPRZEDAM DOM</option><option>SPRZEDAM MIESZKANIE</option></select></label>
          <label>Telefon<input id="pl_tel" placeholder="np. 600 000 000"></label>
        </div>
        <label>Druga linia<input id="pl_2" value="bezpośrednio od właściciela"></label>
        <label>Mała linia na dole (opcjonalnie)<input id="pl_4" placeholder="np. 1200 m² · media w drodze"></label>
        <button class="przycisk" type="button" onclick="window.print()" style="border:0;cursor:pointer;font:inherit;font-weight:700;width:100%">Drukuj plakat / zapisz PDF</button>
      </div>
      <div class="plakat" id="plakat">
        <div class="p1" id="v1">SPRZEDAM</div>
        <div class="p2" id="v2">bezpośrednio od właściciela</div>
        <div class="p3" id="v3">tel. ___ ___ ___</div>
        <div class="p4" id="v4"></div>
      </div>
      <p class="maly no-print" style="text-align:center">Podpowiedź: na ogrodzeniu najlepiej sprawdza się wydruk A3 w koszulce foliowej albo zamówiony baner PCV z tym samym projektem.</p>
    </section>
    ${strefaDol(s)}`,
      skrypty: `<script>
(function(){
  var g=function(i){return document.getElementById(i)};
  function upd(){ g("v1").textContent=g("pl_1").value; g("v2").textContent=g("pl_2").value; g("v3").textContent=g("pl_tel").value?"tel. "+g("pl_tel").value:"tel. ___ ___ ___"; g("v4").textContent=g("pl_4").value; var pl=g("plakat"); pl.style.setProperty("--n1", Math.max(6, g("v1").textContent.length)); pl.style.setProperty("--n3", Math.max(12, g("v3").textContent.length)); }
  ["pl_1","pl_2","pl_tel","pl_4"].forEach(function(i){g(i).addEventListener("input",upd);g(i).addEventListener("change",upd)});
  upd();
})();
</script>`,
    })]);
  }

  // indeks druków
  strony.push(["/druki/", strona({
    tytul: "Druki dla sprzedających nieruchomość – lista dokumentów, protokół, plakat | Kingdom",
    opis: "Darmowe druki dla osób sprzedających nieruchomość samodzielnie: lista dokumentów, protokół zdawczo-odbiorczy i plakat „Sprzedam”.",
    sciezka: "/druki/", jsonld: ld("/druki/", "Druki"),
    tresc: `${naglowek("/druki/", "Druki", 'Druki <span>dla sprzedających samodzielnie</span>', "Wszystko do wydrukowania lub zapisania jako PDF – za darmo.")}
    <section class="wrap" style="padding:28px 0 48px">${kafelkiNarzedzi(esc, "", (u) => u.startsWith("/druki/"))}</section>`,
  })]);

  return strony;
}
