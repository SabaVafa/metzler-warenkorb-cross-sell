# Metzler Cross-Selling — JTL-Shop 5 Plugin (SCAFFOLD)

Bringt die Prototyp-Logik („Passendes Zubehör" im Warenkorb) als wartbares Plugin
in den Live-Shop. Dies ist ein **Startgerüst zur Übergabe an eine:n JTL-Entwickler:in**,
kein fertig lauffähiges Plugin.

> ⚠ **Ungetestet.** Hier gibt es keine JTL-Shop-Laufzeit. Hook-IDs, Dispatcher-/
> Smarty-/IO-APIs, `info.xml`-Tags und Migrations-Basisklassen sind idiomatisch für
> JTL-Shop 5 und **müssen gegen die installierte Shop-Version und das aktuelle
> Plugin-SDK verifiziert werden** (jtl-devguide.readthedocs.io). Stellen mit `TODO`
> markieren den zu verifizierenden/ergänzenden Shop-Code.

## Was fertig ist
- **Struktur & Manifest** — `info.xml` (Settings, Adminmenu), `Bootstrap.php` (Render- + AJAX-Einhängepunkte).
- **DB-Schema** — `Migrations/…120000` legt Regel-/Kategorie-/Included-/Artikel-Kategorie-Tabellen an (README §4 des Prototyps).
- **Seed-Importer** — `Migrations/…120100` importiert `data/seed_accessories.csv` (353 Zeilen aus dem Produktaudit) und `data/category_weights.php`; löst Produkt→`kArtikel` über den SEO-Slug (`tseo`) auf, überspringt+zählt Nicht-Treffer.
- **Kernlogik** — `src/RecommendationService::getZubehoer()` ist der **1:1-Port von `getSuggestions()`** (Ausschluss, Round-Robin über Warenkorb-Kategorien, `slice(N)` — **strikte Relevanz, kein kategorieübergreifendes Auffüllen**; `bGeneral`/`getGeneralPool()` sind im Schema noch vorhanden, werden aber nicht mehr genutzt); reine Array-Funktion → unit-testbar.
- **Datenzugriff** — `src/CatalogRepository` (gecacht) + `src/CartContext` (Warenkorb → cats/exclude/included).
- **Rendering** — `frontend/template/xsell.tpl` mit exakt dem `.ck-xsell`/`.pcard`-Markup des Prototyps.

## Was noch zu tun ist (die `TODO`s)
1. **Artikel-Hydration** — `RecommendationService::hydrate()`: `kArtikel` → `JTL\Catalog\Product\Artikel` (Preis/UVP/Bestand/Bild/Bewertung), Reihenfolge halten.
2. **Render-Einhängung** — Block auf der Warenkorbseite platzieren. Empfohlen: **OnPage-Composer-Portlet**, das `Bootstrap::renderBlockHtml()` aufruft (kein Template-Override). Alternativ Output-Hook.
3. **AJAX/IO** — IO-Funktion `metzlerXsellRefresh` registrieren (gibt `renderBlockHtml()` zurück); Frontend ruft sie nach add/remove/qty und ersetzt `#ckXsellScroll`.
4. **Frontend-Assets** — `frontend/css/cart.css` = aktuelle `../../../Warenkorb/fuer-entwickler/cart.css` übernehmen; `frontend/js/cart.js` daraus ableiten, aber den **Client-Katalog + `getSuggestions` entfernen** (Auswahl kommt jetzt vom Server); `renderXsell`/`refreshXsell` rufen die IO-Funktion. Die Add→Done-Animation (Checkmark-Draw, Karten-Leave/Enter) bleibt clientseitig.
5. **Backend-Maske** — `adminmenu/rules.php` (+ Template): CRUD auf Regeln/Gewichte, `bMulti`/`bGeneral`, „included"-Pflege, Seed-Button. Ohne Maske: Tabellen direkt pflegen (MVP).
6. **Artikel-Kategorie** — `xplugin_metzler_xsell_artikelcat` befüllen (welcher Artikel gehört zu welcher Cross-Selling-Kategorie = `data-cat`), z. B. aus einem WaWi-Attribut `xsell_cat`.
7. **Fallback** — `applyNativeOverride()` gegen `tcrosssell`/`tcrosssellgruppe`.

## Installation (Dev/Staging)
1. Ordner nach `<shop>/plugins/metzler_crosssell/` kopieren.
2. Backend → Plugins → installieren (Migrations legen Tabellen an + seeden).
3. Seed-Log prüfen (`error_log`): importierte vs. nicht aufgelöste Zeilen.
4. Frontend-Assets (Punkt 4) + Render-Einhängung (Punkt 2/3) fertigstellen.

## Herkunft der Daten
`data/seed_accessories.csv` ist aus `Produktlisten/Liste_A_Zubehoer_Add-ons.csv`
generiert: Spalten `category;produktname;slug`, mit `Bereich(+Kategorie) → category`-Mapping
(sprechanlage / innenstation / briefkasten / tuerklingel / paketbox / muelltonnenbox /
aussenleuchten / hausnummern / sicherheitstechnik).

## Aufwand bis „live"
MVP (Punkte 1–4 + direkt gepflegte Tabellen): **≈ 3–4 PT**. Voller Ausbau inkl.
Backend-Maske + Tests: **≈ 9–13 PT** (Aufschlüsselung in der Haupt-README, §11).
