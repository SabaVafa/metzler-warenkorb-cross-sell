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
