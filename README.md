# Kingdom Nieruchomości – strona z ofertami

Prosta, statyczna strona (HTML + CSS + JS, bez backendu). Hostowana na Cloudflare Pages –
każdy commit do gałęzi `main` publikuje stronę automatycznie.

## Jak dodać ofertę

Najprościej: wyślij Claude'owi link do ogłoszenia (OLX, Otodom…) albo wklej jego treść i zdjęcia.
Claude doda wpis do `oferty.json` i zdjęcia do `zdjecia/<id>/`.

Ręcznie: dopisz obiekt do tablicy `oferty` w pliku `oferty.json`:

```json
{
  "id": "dzialka-budowlana-przyklad",
  "typ": "dzialka",
  "tytul": "Działka budowlana 1200 m², media w drodze",
  "lokalizacja": "Miejscowość, gmina",
  "cena": 189000,
  "powierzchnia": 1200,
  "pokoje": null,
  "dzialka": null,
  "status": "",
  "opis": "Pełny opis ogłoszenia…",
  "parametry": { "Media": "prąd, woda", "Dojazd": "droga asfaltowa" },
  "zdjecia": ["/zdjecia/dzialka-budowlana-przyklad/1.jpg"],
  "linki": ["https://www.olx.pl/d/oferta/..."],
  "ukryta": false
}
```

- `typ`: `dzialka`, `dom`, `mieszkanie` albo `lokal`
- `status`: np. `Nowość`, `Rezerwacja`, `Sprzedane` (puste = brak znaczka)
- `ukryta: true` chowa ofertę bez kasowania
- `linki`: adresy ogłoszeń na portalach (przycisk „Zobacz ogłoszenie na OLX”)
- pierwsza pozycja w `zdjecia` to zdjęcie główne

Dane kontaktowe firmy są w `firma.json`.

## Logo

W `assets/`: `logo-jasny.png` (białe litery, na ciemne tło), `logo-ciemny.png` (czarne litery, na jasne tło),
`logo-pion-*` (wersja pionowa), `znak.png` (sam znak – favicon). Wszystkie z żółtym wypełnieniem.

## Narzędzie: logo na zdjęcia

`/logo/` (np. kingdom-nieruchomosci.pl/logo) – nie jest podlinkowane na stronie głównej i nie jest indeksowane.
Przeciągasz zdjęcia, logo dodaje się w wybranym rogu, pobierasz pojedynczo albo wszystkie jako ZIP.
Wszystko działa w przeglądarce – zdjęcia nie są nigdzie wysyłane.
