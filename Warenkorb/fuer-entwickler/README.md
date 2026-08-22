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
| `cart-main.partial.html` | Der Inhalt der Warenkorb-Seite: `<main class="ck-main">` (Positionen, Cross-Sell, Bestellübersicht) + der Mini-Warenkorb `#ckDrawer`. In das Warenkorb-Template einsetzen. Bild-/Preis-/Artikeldaten sind Platzhalter und kommen später aus dem Shop-System. |
| `cart.js` | Vor `</body>` einbinden. Menge, Live-Summen, Gutschein, Cross-Sell-Hinzufügen, Mini-Warenkorb, mobile Sticky-Leiste. |

### Klassen-Präfix
Alle warenkorb-spezifischen Klassen beginnen mit `.ck-` – keine Kollision mit dem bestehenden Design-System.

### Demo-Logik (in `cart.js`)
- Gutschein-Testcode: `WILLKOMMEN10` (10 %)
- Gratisversand-Schwelle: 50 € (Konstante `FREE_SHIP`)
- MwSt.-Satz: 19 % (Konstante `VAT_RATE`)

> Referenz: `Desktop/PDP METZLER` (PDP-Projekt + Design-System) wird nur gelesen und bleibt unverändert.

---

## Dynamische Zubehör-Empfehlungen

Der Block **„Passendes Zubehör"** ist nicht mehr fest verdrahtet, sondern wird von
`cart.js` passend zum Warenkorb-Inhalt berechnet und live neu gerendert – bei jeder
Änderung an Menge, Position oder Cross-Sell-Zugabe.

### Prototyp – wie es aktuell funktioniert

Drei Schichten in `cart.js`:

1. **Beziehungsquelle** – `RULES` (Kategorie → geordnete Zubehör-Schlüssel), `GENERAL`
   (kategorie­übergreifende Auffüll-Liste) und `CAT_WEIGHT` (Priorität je Kategorie).
2. **Auswahl** – `getSuggestions(cart, added, N)`, eine **reine Funktion**: schließt
   Ausschlüsse aus → wählt **im Round-Robin über die Warenkorb-Kategorien** (nach
   `CAT_WEIGHT` sortiert, je Runde ein Treffer pro Kategorie), damit jede Kategorie im
   Warenkorb vertreten ist (ein gemischter Warenkorb zeigt nicht nur Zubehör einer
   Kategorie) → füllt aus `GENERAL` auf →
   Sicherheitsnetz füllt bis `N` mit weiterem passenden Zubehör → `slice(N)`. So bleibt
   der Block bei `N` (=5, Konstante `XSELL_N`), solange genügend Zubehör übrig ist: Wird z. B. der Briefkasten
   entfernt, fallen dessen Zubehörteile raus und die frei gewordenen Plätze werden mit
   Zubehör für die verbleibenden Produkte (z. B. Netzgerät, Patchkabel) aufgefüllt.
3. **Auslöser** – `refreshXsell()` läuft in `recalc()` (feuert bei Menge/Entfernen) und
   einmal nach jedem „Hinzu"-Klick.

**Ausschluss-Logik** (Kern von Phase 1) – ein Zubehör wird *nicht* empfohlen, wenn es
- bereits in der Konfiguration einer Position enthalten ist (`data-included` am `.ck-item`),
- bereits als eigene Position im Warenkorb liegt (SKU-Abgleich), oder
- gerade über den Block hinzugefügt wurde.
Ausnahme: Verbrauchsartikel mit `data-multi="1"` (z. B. Kabel) dürfen mehrfach empfohlen werden.

Die Zubehör-Stammdaten stehen im Prototyp als **verstecktes `#ckXcatalog`** im Markup
(`cart-main.partial.html`) und werden einmalig via `loadCatalog()` eingelesen.

### Datenverträge

| Ort | Attribut(e) | Bedeutung |
|-----|-------------|-----------|
| `.ck-item` (Position) | `data-cat` | Kategorie-Schlüssel (steuert `RULES`) |
| | `data-sku` | Artikelnummer (Ausschluss, wenn Zubehör dieselbe SKU hat) |
| | `data-included` | Leerzeichen-/kommagetrennte Zubehör-Schlüssel, die in der Konfiguration schon dabei sind |
| `#ckXcatalog .ck-xcard` (Zubehör) | `data-key` | kanonischer Schlüssel (verknüpft Regel ↔ Karte ↔ Ausschluss) |
| | `data-sku`, `data-price`, `data-name`, `data-img` | Stammdaten |
| | `data-multi="1"` | optional: Verbrauchsartikel |

### Phase 2 – Einbau in den echten JTL-Shop

Im Live-Shop kommen Regeln **und** Katalog aus dem Backend statt aus dem DOM. Der
Prototyp gibt die Verträge dafür vor:

1. **Regeltabelle** (Plugin-Tabelle oder Attribut in WaWi): `Kategorie → [Zubehör-SKU, Position]`.
   Entspricht 1:1 dem `RULES`-Objekt; Pflege durch das Shop-Team, kein Deployment nötig.
2. **Serverfunktion** `getZubehoer(cartCategories, excludeSkus, includedKeys, N)` – dieselbe
   Auswahl-/Ranking-Logik wie `getSuggestions()`, liefert die Zubehör-SKUs. Kann in PHP
   (Plugin) oder direkt in `Warenkorb.tpl` liegen.
3. **Ausschlüsse** aus dem echten Warenkorb speisen: `excludeSkus` = SKUs der Positionen,
   `includedKeys` = in der Artikelkonfiguration gebündeltes Zubehör (JTL-Stücklisten / Variationen).
4. **Live-Refresh**: bei Warenkorb-Update (`io.php`/AJAX) den Zubehör-Block neu rendern –
   analog zu `refreshXsell()`. Kein Full-Reload nötig.
5. **Fallback**: für Hero-SKUs zusätzlich das **JTL-native Cross-Selling** heranziehen
   (Plan A als Override über den Kategorie-Regeln), falls für ein Produkt eine eigene
   Zubehör-Liste gepflegt ist.

> Der Prototyp ist **nicht** an Live-Preise/Bestände gekoppelt und ersetzt nicht das
> Produktiv-Plugin – er definiert Logik und Datenverträge, die Phase 2 im Backend nachbildet.
