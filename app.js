// Kingdom Nieruchomości – filtrowanie ofert na stronie głównej.
// Strony ofert są generowane statycznie (narzedzia/generuj.mjs).

// stare adresy #/oferta/<id> → /oferty/<id>/
(function () {
  var m = location.hash.match(/^#\/oferta\/(.+)$/);
  if (m) location.replace("/oferty/" + m[1] + "/");
})();

document.querySelectorAll(".filtr").forEach(function (b) {
  b.addEventListener("click", function () {
    var typ = b.dataset.typ, widoczne = 0;
    document.querySelectorAll(".filtr").forEach(function (x) { x.classList.toggle("aktywny", x === b); });
    document.querySelectorAll("#siatka .karta").forEach(function (k) {
      var ok = !typ || k.dataset.typ === typ;
      k.hidden = !ok; if (ok) widoczne++;
    });
    var p = document.getElementById("brak");
    if (!p) { p = document.createElement("p"); p.id = "brak"; p.className = "pusto"; p.textContent = "Brak ofert w tej kategorii."; document.getElementById("siatka").append(p); }
    p.hidden = widoczne > 0;
  });
});
