# Metzler Warenkorb – Entwickler-Dateien

> **Vorschau:** die Datei **`../warenkorb.html`** (eine Ebene höher) im Browser öffnen.
> Die Dateien in diesem Ordner sind **Quellcode-Bausteine, keine eigenständigen Seiten** –
> `cart-main.partial.html` allein im Browser zeigt nur ein Fragment (kein `<head>`, kein CSS).

## Integration in den echten Shop
Der Shop bringt Header/Navigation/Footer und das Design-System (`styles-v2.css`) bereits mit.
Für den Warenkorb werden nur diese drei Teile benötigt:

| Datei | Einbau |
|-------|--------|
| `cart.css` | In den `<head>` einbinden (nach `styles-v2.css`). Nutzt ausschließlich vorhandene Design-System-Tokens (`--teal`, `--graphite-*`, `--sp-*`, `--r-*`, `--schwarz` …). |
| `cart-main.partial.html` | Der Inhalt der Warenkorb-Seite: `<main class="ck-main">` (Positionen, Cross-Sell, Bestellübersicht) + der Mini-Warenkorb `#ckDrawer`. In das Warenkorb-Template einsetzen. Bild-/Preis-/Artikeldaten sind Platzhalter und kommen später aus dem Shop-System. **Hinweis Bildpfade:** die relativen `src`/`data-img`-Pfade (`Product Image/…`, `Paymentshipping logos/…`) zeigen auf die Asset-Ordner der PDP-/PLP-Prototypen und liegen **nicht** in diesem Repo – in `../warenkorb.html` sind dieselben Bilder als Base64 eingebettet. Im Shop durch die echten Artikelbild-URLs ersetzen. |
| `cart.js` | Vor `</body>` einbinden. Menge, Live-Summen, Gutschein, Cross-Sell-Hinzufügen, Entfernen mit Rückgängig, Mini-Warenkorb, mobile Sticky-Leiste. |

**Verhalten auf der Warenkorb-Seite:**
- **Produktnamen und Artikelnummern = Originale aus dem Live-Shop** (Titel der Produktseite, 02.12.2026, passend zum Bild der Position): „Metzler Briefkasten rostfrei und massiv, RAL7016 Anthrazitgrau mit Videosprechanlage VDM10 2.0, Modell Siebert“ (36045), „Metzler Briefkasten Anthrazit RAL 7016 hochwertiger Stahl | Siebert“ (29323), „Metzler VDM10 2.0 Video-Türsprechanlage | 1 Klingeltaster | Colson“ (31101), „Metzler Intercom Innenstation Ultra, 10 Zoll Touchscreen, LAN PoE, schwarz“ (29407), „Metzler Briefkasten aus hochwertigem Stahl pulverbeschichtet | Lepo“ (42877), „Metzler Türsprechanlage mit Kamera | Gesichtserkennung | Touch-Display | Live-HD-Video | Ein- und Mehrfamilien | SDM10X“ (40132). Preise der Demo sind weiterhin Platzhalter (live: Siebert mit VDM10 899,00 €, Innenstation 449,00 €, Lepo 139,00 €, SDM10X ab 1.490,00 €); das Bild der Lepo-Position ist noch ein Siebert-Foto.
- **Positionsdaten** `dl.ck-live` (wie Kit-Warenkorb `.nx-ci__meta`/`.nx-ci__rows`): eine Liste, eine Regel – jede Zeile „**Label:** Wert“ in derselben Labelspalte (7rem = längstes Label „Artikelnummer:“ + 12 px), alle Werte beginnen auf einer Linie. Reihenfolge wie live: Artikelnummer, Hersteller · Schriftart, Farbe · je Gravurfeld + „Schriftgröße:“. Hierarchie zum Scannen: der Wert ist die Information – Label normal Graphit-700, Wert halbfett (600) Graphit-900; dieselbe Regel wie in der Preisspalte (Stückpreis/Anzahl: Label Graphit-700, Wert fett). Gruppen durch denselben 10-px-Schritt getrennt (`.ck-live__row--group` vor der Konfiguration, `.ck-live__row--pair` vor jedem Gravurfeld). Farbbezeichnung wie live („RAL 7016 Anthrazitgrau“), Dezimalkomma bei der Schriftgröße.
- **Preisspalte** `.ck-item__pricebox > dl.ck-price` (rechts neben dem Namen, schmal gestapelt darunter): Ändern/Entfernen (`.ck-links`) oben, dann „Stückpreis:“ (`.ck-item__unit`) und „Anzahl:“ (Text bei konfigurierten Artikeln, Stepper `.ck-qty` bei Zubehör), Werte fett.
- **Positionspreis** unten über die ganze Position (`.ck-item__sum`, Haarlinie darüber, nach „Konfiguration ansehen“): „Preis wie konfiguriert:“ bzw. bei Zubehör „Zwischensumme:“ + Stückpreis × Anzahl (`.ck-item__total[data-line]`, ggf. Streichpreis `.ck-item__was`).
- **Gravur-Angaben je Szenario:**
  | Szenario | Anzeige an der Position | Beispiel im Prototyp |
  |---|---|---|
  | Gravur ausgefüllt | in `dl.ck-live` zusätzlich „Schriftart:“ (vor Farbe) und je graviertem Feld zwei Zeilen: Feld (z. B. „Namensschild:“) mit dem Gravurtext, darunter „Schriftgröße:“ x,x (Komma statt Punkt). Mehrzeilig: Straße, Hausnummer je mit eigener Schriftgröße | VDM10 („Familie Weber“) |
  | Gravur mehrzeilig + Zubehör, Menge 1 | je Gravurfeld (Namensschild, Straße, Hausnummer) eine Zeile + „Schriftgröße“; Stückpreis 89,99 € (wie live); Aufschlüsselung: Zustellbenachrichtigung 59,99 € + 2 Briefkastenschilder je 8,99 €; Preis wie konfiguriert 89,99 + 77,97 = 167,96 € | Briefkasten Siebert 29323 (Bild = Platzhalter) |
  | Gravierbar, aber leer | **keine** Schriftart/Schriftgröße (wären irreführend), stattdessen Hinweis `.ck-engrave-note` | Briefkastenanlage |
  | Variante „ohne Gravur“ | nur Farbe – kein Hinweis | Briefkasten Lepo |
  | Produkt ohne Gravuroption | nur Farbe bzw. Systemangaben | Video-Türstation |
  | Zubehör (nicht konfigurierbar, nur in einer Farbe) | nur Artikelnummer + Hersteller (keine Farbzeile), Mengen-Stepper, nur „Entfernen“ (kein „Ändern“), keine „Konfiguration ansehen“, unten „Zwischensumme“ | Innenstation Ultra 39510-SW, per Empfehlung hinzugefügtes Zubehör |
- **Leerer Warenkorb** `#ckEmpty` (wie im Live-Shop): Überschrift, ein Satz, „Weiter einkaufen“, Kategorie-Links, Hilfe-Zeile. cart.js blendet ihn ein, sobald keine Position mehr da ist und kein Rückgängig-Hinweis läuft (Layout und Sticky-Leiste werden ausgeblendet, Ansage „Ihr Warenkorb ist leer.“, Fokus auf die Überschrift). Seitenfenster bei leerem Warenkorb: nur der Hinweis, keine Summen/Kasse.
- **Ändern (Stift) – Shop-Anbindung:** öffnet den Konfigurator **vorbefüllt** mit der gespeicherten Konfiguration (Live: `index.php?a=<Artikel>&ek=<Position>`), Button „Änderungen übernehmen“ aktualisiert **dieselbe** Position, statt eine neue anzulegen.
- **Vorschaubilder – Shop-Anbindung:** das Positionsbild soll die konfigurierte Variante zeigen (Farbe, Gravurvorschau – wie live), nicht das Standardbild.
- **Warenkorb-Symbol im Shop-Header** (nicht Teil des Partials): Badge `#ckHeadBadge` zeigt die Artikelzahl (von `recalc()` gesetzt, aria-label „Warenkorb, X Artikel“ am Link `#ckHeadCart`); Klick öffnet dasselbe Seitenfenster mit allen Positionen – ohne „Zum Warenkorb hinzugefügt!“, Fokus kehrt beim Schließen zum Symbol zurück.
- **Zubehör hinzufügen** öffnet – wie im Live-Shop – das Seitenfenster „Bestellübersicht“ (`#ckDrawer`, `openDrawer(sku)`). Inhalt in der Reihenfolge des Live-Shops: „Zum Warenkorb hinzugefügt!“ (DS-Alert Erfolg, kompakt, flach, ohne ×) → Gratisversand-Hinweis (`#ckShip`, derselbe kompakte DS-Alert, eine Zeile: Teal „Noch X € bis zum Gratisversand“ mit Fortschrittsbalken, ab der Schwelle Grün „Gratis Versand (DE + AT)“ mit vollem Balken; von `recalc()` aktuell gehalten) → **alle** Positionen in derselben Reihenfolge wie die Liste auf der Seite (je Position: Bild, Name, Menge, ggf. der Hinweis „Ohne Gravur“, bei konfigurierten Artikeln „Konfiguration ansehen“ mit der Aufschlüsselung, dann „Preis wie konfiguriert“ bzw. „Zwischensumme“ mit Streichpreis) → Gesamtsumme, inkl. USt., Versandkosten → „Zur Kasse“ / „Zum Warenkorb“. Die Liste wird bei jedem Öffnen aus den Warenkorb-Positionen neu aufgebaut. Beim Schließen (×, Hintergrund, Esc, „Zum Warenkorb“) wird die neue bzw. erhöhte Position hervorgehoben (`.is-adding`: kurzes Einblenden + Fläche in DS `--color-teal-50` (#F2F6F6) mit 2px Teal-Kante, ~2 s), bei Bedarf ins Bild gescrollt (`revealLine()`) und erhält den Fokus. Die Bestätigung „Hinzugefügt“ steht 600 ms, danach tauscht die Empfehlungsleiste die Karte aus; der Tastaturfokus bleibt in der Leiste.
- **Entfernen** ersetzt die Position durch einen Hinweis „*Name* wurde entfernt. **Rückgängig** ×“ (`.ck-undo`, `showUndo()`). Summen und Empfehlungen aktualisieren sofort; „Rückgängig“ setzt die Position an derselben Stelle wieder ein. Der Hinweis schließt nach 8 s (`UNDO_MS`, Fortschrittslinie unten, pausiert bei Hover/Fokus) oder per ×. Im Shop: die Position erst beim Schließen des Hinweises serverseitig löschen – oder sofort löschen und bei „Rückgängig“ neu anlegen.
- **Ändern / Entfernen** (`.ck-links`, oben in der Preisspalte auf der Zeile des Produktnamens, rechtsbündig – wie Kit-Warenkorb `.nx-ci__acts`): beschriftete Aktionen (Kit-Icons `NAV-25-bearbeiten`/`NAV-26-entfernen` 18 px + Wort, 14 px halbfett Graphit-700, Unterstreichung bei Hover; Ändern → Teal, Entfernen → Rot erst bei Hover), getrennt durch eine kurze Haarlinie. Sie wirken sichtbar auf das ganze Produkt (nicht auf „Konfiguration ansehen“). Zubehör: nur „Entfernen“. Barrierefreier Name je Produkt („<Name> ändern/entfernen“).
- **Gemeinsames Zeilenraster (CSS Subgrid, ab ~1280 px, wenn die Preisspalte neben dem Namen steht):** Zeile 1 = Produktname ↔ Ändern | Entfernen (rechnerisch auf die erste Namenszeile zentriert, aus den Schrift-Tokens abgeleitet), Zeile 2 = Positionsdaten ↔ Stückpreis / Anzahl – „Stückpreis“ steht auf der Zeile von „Artikelnummer“, „Anzahl“ auf „Hersteller“ (beide Spalten im 25-px-Rhythmus). Reines CSS, kein JavaScript, keine festen Werte je Produkt: zweizeilige Namen oder mehr Zeilen verschieben beide Spalten gemeinsam. Schmaler (Preisspalte unter dem Namen) und in Browsern ohne Subgrid: gestapelte Darstellung.
- **Bestellübersicht ohne „Zwischensumme“, dafür Gratisversand-Fortschritt:** direkt unter „Versandkosten“ im Gesamtsummen-Block (Reihenfolge: inkl. USt. → Versandkosten → Balken → „Sie sparen“) steht derselbe kompakte Hinweis mit Balken wie im Seitenfenster – er erklärt, warum die Versandkosten 0,00 € sind bzw. was noch fehlt (`.ck-shipalert`: Teal „Noch X € bis zum Gratisversand“, ab 99 € Grün „Gratis Versand (DE + AT)“; `updateShip()` aktualisiert alle Instanzen). Die Zwischensumme-Zeile wiederholte nur die Gesamtsumme. Ist ein Gutschein eingelöst, erscheint die Zeile „Gutschein (CODE) −x,xx €“ (`#ckVoucherDisc`) über der Gesamtsumme.
- **„Versandkosten“** in der Bestellübersicht und im Seitenfenster ist ein Link auf „Zahlung & Versand“ (`.ck-ship-link`, Kit-Textlink Teal unterstrichen; neuer Tab, damit der Warenkorb offen bleibt; Hinweis „öffnet in neuem Tab“ für Screenreader). Im Shop auf die echte Versandseite zeigen.
- **„Weiter einkaufen“** (`.ck-continue`): schlichter Textlink, 16 px fett Teal mit Kit-Icon `NAV-08-pfeil-links`, weiche 2-px-Unterstreichung (Hover: volle Farbe, Pfeil rückt nach links), auf der Grundlinie der H1 (`.ck-head` richtet nach `baseline` aus); 8 px Innenabstand oben/unten = ≥ 24 px Klickfläche. Ziel im Shop: die zuletzt besuchte Kategorie statt der Startseite.
  - **Ab 900 px mitlaufend:** eine zweite Kopie (`.ck-continue--aside`) hängt in der sticky Spalte der Bestellübersicht genau an der Stelle des Kopf-Links (die Kopf-Kopie ist dort `visibility: hidden`). Beim Scrollen gleitet sie mit (`bindContinue()` in cart.js setzt `--ck-cont-shift`, rAF-gedrosselt, passive Listener) und dockt 12 px über dem Kasten an (`--ck-cont-gap` 57 px → `--ck-cont-gap-stuck` 12 px); die Spalte klebt bei Header-Höhe + 12 + Linkhöhe + 12 px (im Prototyp 81 px Header → 142 px). Im Shop die Header-Höhe anpassen. Unter 900 px bleibt der Link im Seitenkopf.
- **Icons nur aus dem Kit (Guideline 40, Strich 1,5):** Ausnahmen auf Wunsch: „Konfiguration ansehen“ behält den bisherigen Chevron (Strich 2, 16 px), „Gutschein einlösen“ den bisherigen rechts-Chevron (Strich 1,8, um 90° gedreht, offen nach oben, 18 px in der Labelfarbe), `NAV-08-pfeil-links` („Weiter einkaufen“), `NAV-25-bearbeiten`, `NAV-26-entfernen`, `STA-04-info` (Gravur-Hinweis). Quelle: Metzler Design System in Claude Design, lokal unter `Warenkorb/metzler/` geladen.
- **Responsiv geprüft (320–1920 px, Hoch- und Querformat):** kein horizontales Scrollen, keine überstehenden Elemente bei geöffneten Konfigurationen/Gutschein. Bestellübersicht 900–1199 px (20rem breit): Gesamtsumme 24 px statt 26 px. Seitenfenster auf niedrigen Bildschirmen (≤ 560 px Höhe, z. B. Smartphone quer): ganzes Panel scrollt, Kopf mit „Schließen“ bleibt oben. Shop-Kopf (nur `warenkorb.html`): die Kategorieleiste scrollt unter 1280 px seitlich – rechter Rand blendet als Hinweis aus.

### Klassen-Präfix
Alle warenkorb-spezifischen Klassen beginnen mit `.ck-` – keine Kollision mit dem bestehenden Design-System.

### Demo-Logik (in `cart.js`)
- Gutschein-Testcode: `WILLKOMMEN10` (10 %)
- Gratisversand-Schwelle: 99 € (DE + AT, Konstante `FREE_SHIP`); darunter 4,95 € (`SHIP_COST`), die in Gesamtsumme und USt. eingerechnet werden (`#ckShipCost`).
- **Barrierefreiheit (WCAG 2.2 AA / BFSG):** Icon-Buttons tragen den Artikelnamen („… entfernen“, „… ändern“, „Konfiguration ansehen: …“); „−“ bei Menge 1 entfernt die Position (mit Rückgängig), „0“ eingeben ebenso; Streichpreise haben gesprochenes „statt“ (`.ck-sr`); Gutscheinfeld mit sichtbarem Label, Fehler als Text am Feld (`aria-invalid`, `aria-describedby`, „Fehler:“-Präfix für Screenreader); Seitenfenster: Hintergrund `inert` solange offen, „Zum Warenkorb hinzugefügt!“ als `aria-describedby` des Dialogs statt zusätzlicher Live-Ansage; Live-Region ab Seitenaufbau vorhanden; mobil `scroll-padding-bottom`, damit die Sticky-Leiste keinen Fokus verdeckt.
- MwSt.-Satz: 19 % (Konstante `VAT_RATE`)
- **Priorisierung (Design-Review 2026-11-25):** „Zwischensumme“ = Summe der angezeigten Positionspreise (keine separate Sale-Rabatt-Zeile; Ersparnis nur im Hinweis „Sie sparen“). Art.-Nr. und Hersteller stehen – wie im Live-Shop – an jeder Position in der Info-Zeile (Hersteller auch bei Metzler); Stückpreis nur bei Menge > 1. Bestellübersicht: „Gutschein einlösen“ (oben, direkt unter dem Titel) → Summen → Ersparnis → Zur Kasse / PayPal → Zahlarten. Die mobile Sticky-Leiste blendet sich aus, solange der „Zur Kasse“-Button der Übersicht sichtbar ist.
- **Aufbau einer Position:** Name (ohne Untertitel) → Datenliste `dl.ck-live` (Artikelnummer · Hersteller, dann Label: Wert wie im Live-Warenkorb) → ggf. Gravur-Hinweis → Bedienzeile; kein Versanddatum an der Position. Konfigurierte Artikel haben links in der Bedienzeile „Konfiguration ansehen“ (Menge + Ändern/Entfernen rechts) (`.ck-cfg-toggle`, `aria-controls`) und darunter die Aufschlüsselung `.ck-cfg`: nur was zum Produkt hinzukommt – kostenpflichtige Optionen (mit Menge und ggf. Streichpreis) und inklusive Auswahl, die oben nicht schon steht (Farbe und Gravur stehen nur in den Positionsdaten, nicht noch einmal hier); Preislogik wie live: „Stückpreis“ = Preis des Produkts selbst (`data-base`), die Aufschlüsselung listet nur die Extras, „Preis wie konfiguriert“ = (Stückpreis + Extras) × Anzahl (`data-price` = Stückpreis + Extras, für alle Summen). Preise der Aufschlüsselung sind Platzhalter – im Shop kommen sie aus der Konfiguration. **Leere Gravur:** Hat ein Artikel ein gravierbares Schild und der (freiwillige) Schritt „Gravur-Daten“ blieb leer, steht unter der Attributliste der Hinweis `.ck-engrave-note` (DS-Alert „Hinweis“, kompakt, ohne ×): „Ohne Gravur – Ihr Namensschild wird leer geliefert. Gravur hinzufügen“ – der Link führt zurück in den Konfigurator. Nicht bei Varianten „ohne Gravur“ (z. B. Briefkasten aus hochwertigem Stahl pulverbeschichtet | Lepo) – dort hat der Kunde bewusst kein graviertes Schild gewählt. Im Prototyp: Ihre konfigurierte Briefkastenanlage.
- **Sale & Ersparnis:** Positionen mit `data-was` > `data-price` erhalten automatisch das rote „−X %“-Badge am Bild und den Streichpreis (`decorateSale()`); die Ersparnis wird nicht pro Position, sondern nur gesamt angezeigt. Die Bestellübersicht zeigt „Sale-Rabatt“ und „Gutschein (CODE)“ als getrennte Zeilen sowie den grünen Ersparnis-Hinweis `#ckSave` über „Zur Kasse“ (Summe aus Sale + Gutschein; ausgeblendet ohne Ersparnis). Farben laut Design-System: `--color-metzler-rot` nur für das Sale-Badge, Beträge grün.

> Referenz: `Desktop/PDP METZLER` (PDP-Projekt + Design-System) wird nur gelesen und bleibt unverändert.

---

## Dynamische Zubehör-Empfehlungen

Der Block **„Passendes Zubehör"** ist nicht mehr fest verdrahtet, sondern wird von
`cart.js` passend zum Warenkorb-Inhalt berechnet und live neu gerendert – bei jeder
Änderung an Menge, Position oder Cross-Sell-Zugabe.

### Prototyp – wie es aktuell funktioniert

Drei Schichten in `cart.js`:

1. **Beziehungsquelle** – `RULES` (Kategorie → geordnete Zubehör-Schlüssel) und
   `CAT_WEIGHT` (Priorität je Kategorie).
2. **Auswahl** – `getSuggestions(cart, added, N)`, eine **reine Funktion**: schließt
   Ausschlüsse aus → wählt **im Round-Robin über die Warenkorb-Kategorien** (nach
   `CAT_WEIGHT` sortiert, je Runde ein Treffer pro Kategorie), damit jede Kategorie im
   Warenkorb vertreten ist (ein gemischter Warenkorb zeigt nicht nur Zubehör einer
   Kategorie) → `slice(N)` (max. 5, Konstante `XSELL_N`).
   **Regel: strikte Relevanz.** Es wird nur Zubehör einer Kategorie gezeigt, die im
   Warenkorb liegt – **kein kategorieübergreifendes Auffüllen**. Wird ein Produkt
   entfernt, verschwindet sein Zubehör sofort; frei gewordene Plätze füllt nur noch
   Zubehör der verbleibenden Produkte. Reicht das nicht für 5, zeigt der Block weniger.
   **Einzige Ausnahme:** Hat der Kunde den Mengen-Stepper einer Karte einmal benutzt
   (−/+, Eingabe, Pfeiltasten, Fokus), gilt die Karte als aktiviert und bleibt mit ihrer
   Menge stehen, auch wenn das zugehörige Produkt entfernt wird – unabhängig vom Wert,
   also auch nach Erhöhen und Zurückstellen auf 1 (`cardQtyState` + `refreshXsell()`).
   Aufgehoben wird das nur durch „Hinzu" (Karte wird Warenkorb-Position).
   **Leerer Warenkorb** (keine Kategorien) → `getSuggestions()` liefert `[]` und der Block
   wird ausgeblendet – ohne Positionen gibt es kein „passendes" Zubehör.
3. **Auslöser** – `refreshXsell()` läuft in `recalc()` (feuert bei Menge/Entfernen) und
   einmal nach jedem „Hinzu"-Klick.

**Ausschluss-Logik** (Kern von Phase 1) – ein Zubehör wird *nicht* empfohlen, wenn es
- laut Produktseite zu keinem Modell im Warenkorb passt (`data-fits` an der Karte ↔ `data-model` an der Position;
  z. B. Hebelschloss und Ersatz-Namensschild nur zu Siebert, nicht zu Lepo; RFID-Karten nur zur SDM10X),
- bereits in der Konfiguration einer Position enthalten ist (`data-included` am `.ck-item`),
- bereits als eigene Position im Warenkorb liegt (SKU-Abgleich), oder
- gerade über den Block hinzugefügt wurde.
Ausnahme: Verbrauchsartikel mit `data-multi="1"` (z. B. Kabel) dürfen mehrfach empfohlen werden.

Die Zubehör-Stammdaten stehen im Prototyp als **verstecktes `#ckXcatalog`** im Markup
(`cart-main.partial.html`) und werden einmalig via `loadCatalog()` eingelesen. Name, Artikelnummer,
Preis, Bild, Bewertung und Link sind die Live-Shop-Daten (Stand 04.12.2026), alle Teile stehen in
`Produktlisten/Liste_A_Zubehoer_Add-ons.csv`. Die Sprechanlagen im Shop sind IP-Systeme; der VDM10-2-Draht-Verteiler
wird nur für eine als 2-Draht konfigurierte Sprechanlage empfohlen (`data-cat="sprechanlage zweidraht"`).

### Datenverträge

| Ort | Attribut(e) | Bedeutung |
|-----|-------------|-----------|
| `.ck-item` (Position) | `data-cat` | Kategorie-Schlüssel (steuert `RULES`) |
| | `data-sku` | Artikelnummer (Ausschluss, wenn Zubehör dieselbe SKU hat) |
| | `data-model` | Modell-Schlüssel des Produkts (z. B. `siebert`, `lepo`, `colson`, `sdm10x`, `ultra`; Kombi-Set: `siebert home`) |
| | `data-included` | Leerzeichen-/kommagetrennte Zubehör-Schlüssel, die in der Konfiguration schon dabei sind (Siebert-Set: `poe_switch4 reiniger`) |
| `#ckXcatalog .ck-xcard` (Zubehör) | `data-key` | kanonischer Schlüssel (verknüpft Regel ↔ Karte ↔ Ausschluss) |
| | `data-sku`, `data-price`, `data-name`, `data-img`, `data-url` | Stammdaten aus dem Shop (Artikelnummer, Preis, Name, Bild, Produktseite) |
| | `data-fits` | optional: Modelle, zu denen das Teil passt (laut Produktseite); fehlt = passt zu allen |
| | `data-multi="1"` | optional: Verbrauchsartikel |
| | `data-attrs="Farbe: Weiß"` | Attribute → Zeilen der Datenliste `dl.ck-live` an der Zubehör-Position |
| | `data-maker` | Hersteller → Info-Zeile der Position |
| `.ck-item` (Position) | `data-ship`, `data-ship-note` | `data-ship` („JJJJ-MM-TT/JJJJ-MM-TT“) → Zeile „DHL-Versand: Di., 01.12. – Do., 03.12.2026“ (Versanddatum, nicht Lieferdatum; Jahr entfällt unter 17rem Zeilenbreite) unter „Versandkosten“ (Bestellübersicht + Seiten-Warenkorb, `[data-ship-date]`): spätester Beginn – spätestes Ende aller Positionen, wie im Checkout. `data-ship-note` wird nicht angezeigt. |

### Phase 2 – Konkreter JTL-Plugin-Bauplan

Ziel: dieselbe Logik wie im Prototyp, aber Regeln + Katalog aus dem Backend, echte
Preise/Bestände, live per AJAX. Umsetzung als **JTL-Shop-5-Plugin** (wartbar,
update-sicher, kein Theme-Bruch). Der Prototyp ist die Referenz-Implementierung:
`getSuggestions()` → `getZubehoer()`, `.pcard`-Markup + `cart.css` bleiben 1:1.

#### 1. Zielarchitektur (Datenfluss)

```
WaWi/Backend ──seed──▶ Plugin-Tabellen (Regeln + Katalog)
                              │
Warenkorb (kArtikel[], Kategorien, Stücklisten)
                              ▼
        RecommendationService::getZubehoer(cats, excludeSkus, includedKeys, N)
          → Round-Robin-Ranking (Port aus cart.js) → kArtikel[]
                              ▼
        Artikel-Objekte laden (Preis, Bestand, Bild, Bewertung)
                              ▼
     Smarty-Partial (.pcard-Markup)  ──▶  Warenkorb-Seite
                              ▲
     AJAX/IO bei Warenkorb-Update  ──▶  nur den Block neu rendern
```

#### 2. Plugin-Dateistruktur

```
plugins/metzler_crosssell/
├─ info.xml                      # Manifest: ID, Version, Hooks, Settings, Migrations
├─ Bootstrap.php                 # extends JTL\Plugin\Bootstrapper – Hooks registrieren
├─ Migrations/
│  ├─ Migration20260101120000.php   # Tabellen anlegen (siehe §4)
│  └─ Migration20260101120100.php   # Seed aus Produktaudit (Liste_A) importieren
├─ src/
│  ├─ RecommendationService.php  # getZubehoer() – Kernlogik (Port von getSuggestions)
│  ├─ CatalogRepository.php      # Regeln + Zubehör-Stammdaten lesen (mit Cache)
│  └─ CartContext.php            # Warenkorb → {cats[], excludeSkus[], includedKeys[]}
├─ frontend/
│  ├─ template/xsell.tpl         # Block-Partial (rendert .ck-xsell + .pcard-Karten)
│  ├─ css/cart.css               # aus diesem Ordner übernommen
│  └─ js/cart.js                 # Render/Refresh; getSuggestions entfällt (Server liefert)
├─ adminmenu/
│  └─ RulesController.php + tpl  # Backend-Maske zur Regelpflege (§5)
└─ Locale/  (de-DE, en-GB)       # Sprachvariablen
```

#### 3. `info.xml` – Kernpunkte

- `<PluginID>metzler_crosssell</PluginID>`, SemVer-Version, Shop-Min-Version.
- `<Install><Migrations>` aktiviert die Migrations-Klassen.
- `<Hooks>`: Frontend-Ausgabe + AJAX (siehe §7/§8).
- `<Settings>`: `XSELL_N` (Default 5), Ranking-Modus (round-robin | score), Fallback an/aus,
  Cache-TTL. Bewusst wenige globale Schalter – die Regeln selbst leben in der DB, nicht in `info.xml`.
- `<AdminMenu>`: Menüpunkt „Cross-Selling-Regeln" → `RulesController`.

#### 4. Datenbank-Schema

```sql
-- Kategorie → Zubehör (das RULES-Objekt), gewichtet & sortiert
CREATE TABLE xplugin_metzler_xsell_rule (
  kRule        INT AUTO_INCREMENT PRIMARY KEY,
  cCategory    VARCHAR(64)  NOT NULL,   -- Kategorie-Schlüssel (data-cat)
  kArtikel     INT          NOT NULL,   -- Zubehör-Artikel (statt SKU-Text → stabil)
  nPos         SMALLINT     NOT NULL DEFAULT 0,  -- Reihenfolge innerhalb der Kategorie
  bMulti       TINYINT(1)   NOT NULL DEFAULT 0,  -- Verbrauchsartikel (data-multi)
  KEY idx_cat (cCategory, nPos)
);
-- Kategorie-Gewichte (CAT_WEIGHT)
CREATE TABLE xplugin_metzler_xsell_cat (
  cCategory VARCHAR(64) PRIMARY KEY,
  nWeight   SMALLINT NOT NULL DEFAULT 1
);
-- „bereits konfiguriert" (data-included): Artikel X bündelt Zubehör Y
CREATE TABLE xplugin_metzler_xsell_included (
  kArtikel        INT NOT NULL,
  kArtikelZubehoer INT NOT NULL,
  PRIMARY KEY (kArtikel, kArtikelZubehoer)
);
```

Kategorie-Zuordnung eines Artikels: über die vorhandenen JTL-Kategorien
(`tkategorieartikel`) **oder** ein FreiFeld/Attribut `xsell_cat`. Empfehlung:
Attribut, damit die Cross-Selling-Kategorie unabhängig von der Shop-Navigation ist
(1:1 zu `data-cat`).

#### 5. Backend-Regelpflege

`adminmenu`-Tab mit CRUD auf `xplugin_metzler_xsell_rule` / `_cat`:
- Kategorie anlegen, Gewicht setzen, Zubehör per Artikelsuche zuordnen, Reihenfolge
  per Drag&Drop, `bMulti` togglen.
- „Included"-Pflege pro Artikel (welches Zubehör ist in der Konfiguration bereits dabei).
- Seed-Button: Import aus `Produktlisten/Liste_A_Zubehoer_Add-ons.csv` (Bereich→Kategorie-Mapping),
  danach nur noch Feinpflege.
- Kein Deployment nötig – Shop-Team pflegt selbst.

#### 6. `RecommendationService::getZubehoer()` – Port von `getSuggestions()`

```php
public function getZubehoer(array $cats, array $excludeSkus,
                            array $includedKeys, int $n = 5): array
```
Gleiche Schritte wie im Prototyp: `isExcluded()` (included / bereits im Warenkorb /
`bMulti` erlaubt Mehrfach) → **Round-Robin** über `$cats` (nach `nWeight` sortiert,
je Runde ein Treffer pro Kategorie) → `array_slice` (kein kategorieübergreifendes
Auffüllen; die „Menge erhöht"-Ausnahme ist UI-Zustand und bleibt im Frontend). Rückgabe: `kArtikel[]`. Danach echte Artikel laden
(`JTL\Catalog\Product\Artikel`) → Preis/Bestand/Bild/Bewertung. **Die reine Auswahl
bleibt testbar** (nur Arrays rein/raus) – 1:1 wie `getSuggestions`.

#### 7. Frontend-Einbau (Rendering)

- **OnPage-Composer-Portlet** „Passendes Zubehör" (empfohlen): Shop-Team platziert den
  Block per Drag&Drop auf der Warenkorb-Seite – kein Template-Override.
  Alternativ Smarty-Template-Hook (`\HOOK_SMARTY_OUTPUTFILTER` bzw. Block-`append`
  im Child-Theme), falls fixe Position gewünscht.
- Das Portlet/Partial rendert exakt das `.ck-xsell` + `.pcard`-Markup aus dem Prototyp;
  `cart.css` wird vom Plugin geladen (nach `styles-v2.css`).

#### 8. Live-Refresh (AJAX)

- Plugin-IO-Funktion registrieren (JTL `IO`/`io.php`), z. B. `metzlerXsellRefresh`.
- `cart.js` ruft sie nach add/remove/qty (wie heute `refreshXsell()`), bekommt das
  fertige HTML des Blocks zurück und ersetzt `#ckXsellScroll` – kein Full-Reload.
  Die Add→Done-Animation (Checkmark-Draw, Karten-Leave/Enter) bleibt clientseitig.

#### 9. Fallback / Override

Für Hero-SKUs zusätzlich das **JTL-native Cross-Selling** (WaWi-Cross-Selling-Gruppe)
lesen: existiert für einen Warenkorb-Artikel eine gepflegte Zubehörliste, hat sie
Vorrang vor den Kategorie-Regeln (Plan A als Override über Plan B).

#### 10. Performance & Tests

- Regeln/Katalog pro Request einmal cachen (`RedisCache`/JTL-Object-Cache, TTL aus Settings).
- Unit-Tests für die reine Auswahl (Fixtures = Warenkorb-Zustände → erwartete `kArtikel[]`),
  identisch zu den im Prototyp geprüften Szenarien (Briefkasten entfernt, Multi-Artikel,
  Round-Robin-Verteilung, min/max = N).

#### 11. Umfang & Aufwand (Richtwerte, Personentage)

| Baustein | Aufwand |
|----------|---------|
| Plugin-Gerüst, `info.xml`, Install/Migrationen | 0,5–1 |
| DB-Schema + Seed-Importer (aus Produktaudit) | 1 |
| Backend-Regelpflege (CRUD-Maske) | 1,5–2,5 |
| `getZubehoer()` + echte Artikeldaten (Preis/Bestand) | 1,5–2 |
| Frontend-Portlet/Template (reuse `.pcard`/`cart.css`) | 1–1,5 |
| AJAX-Live-Refresh | 1 |
| JTL-native Fallback / Hero-Override | 0,5 |
| Caching, Unit-Tests, QA, A11y | 1,5–2,5 |
| Doku + Übergabe | 0,5 |
| **Summe** | **≈ 9–13 PT** |

**MVP-Abkürzung (≈ 3–4 PT):** eine Regeltabelle direkt per SQL/Seed befüllen (noch
keine Backend-Maske), Block als Portlet, `getZubehoer()` + AJAX. Damit ist die Funktion
live; die komfortable Regelpflege (§5) folgt als zweiter Schritt.

> Der Prototyp ist **nicht** an Live-Preise/Bestände gekoppelt und ersetzt nicht das
> Produktiv-Plugin – er definiert Logik, Datenverträge und UI, die dieses Plugin nachbildet.
> Hook-/Klassennamen oben sind idiomatisch für JTL-Shop 5 und beim Bau gegen die
> installierte Shop-Version zu verifizieren.
