# Dynamische Zubehör-Empfehlungen im Warenkorb — Konzept & Flow

**Ziel:** Im Warenkorb automatisch das *relevante Zubehör* zu den bereits hinzugefügten Produkten anzeigen ("Passendes Zubehör"), und die Vorschläge live aktualisieren, sobald sich der Warenkorb ändert.

Der Ablauf besteht aus drei Schichten: **(1) Beziehungsquelle**, **(2) Auswahl-Algorithmus**, **(3) Aktualisierungs-Trigger**.

---

## 1. Woher die "relevanten Accessoires" kommen (eine Option wählen)

| Option | Funktionsweise | Aufwand | Geeignet wenn |
|---|---|---|---|
| **A · JTL Cross-Selling (nativ)** | In WaWi/Shop wird pro Produkt eine **„Zubehör"-Cross-Selling-Gruppe** zugewiesen. Der Warenkorb liest das Cross-Selling jeder Position. | Gering (kein Dev, nur Datenpflege) | Pflege durch das Shop-Team gewünscht |
| **B · Regel-/Kategorie-Mapping** | Mapping-Tabelle: *Produktkategorie → Zubehör-Set* (z. B. Sprechanlage → Verteiler, Trafo, Patchkabel, Innenstation). Basiert auf der bereits erstellten Zubehör-Liste (Cross-Sell-Audit). | Mittel (ein Mapping + Snippet/Plugin) | Automatische Abdeckung ohne jeden SKU zu taggen |
| **C · Datengetrieben („oft zusammen gekauft")** | Ko-Kauf-Paare aus der Bestellhistorie berechnen (oder Plugin). | Höher | Ausreichendes Bestellvolumen vorhanden |

**Empfehlung:** Mit **B** starten (Kategorie-Regeln, gespeist aus dem Cross-Sell-Audit) und **A** gezielt für Hero-Produkte überschreiben (z. B. VDM10 → exakt passender Verteiler). Regeln liefern sofortige Abdeckung, manuelle Zuordnungen liefern Präzision, wo es zählt.

---

## 2. Auswahl-Algorithmus (läuft bei jeder Warenkorb-Änderung)

```
Warenkorb-Positionen → für jede Position die Zubehör-Kandidaten ermitteln (A und/oder B)
                     → ZUSAMMENFÜHREN aller Kandidaten
                     → DUPLIKATE entfernen
                     → AUSSCHLIESSEN, was bereits im Warenkorb liegt
                     → AUSSCHLIESSEN: nicht lieferbar / personalisierbare Hauptprodukte
                     → RANKING (exakter SKU-Match > Kategorie-Match > Beliebtheit)
                     → BEGRENZEN auf N (z. B. 4)
                     → im Block „Passendes Zubehör" ausgeben
```

---

## 3. Aktualisierungs-Trigger (macht es „dynamisch")

Vorschläge neu berechnen und neu rendern bei jeder Warenkorb-Mutation:
**Hinzufügen · Entfernen · Mengenänderung** (und nachdem ein Zubehör über den Button hinzugefügt wurde).

- Im Prototyp: ein einziger `renderXsell()`-Aufruf innerhalb der bestehenden `recalc()`-Funktion.
- Im JTL-Shop: dieselbe Logik serverseitig (Warenkorb-Template) mit **AJAX-Refresh** bei Warenkorb-Update.

---

## 4. Abbildung auf den Tech-Stack (JTL-Shop)

- **Daten:** Cross-Selling-Gruppen in WaWi **oder** eine kleine Mapping-Tabelle in einem Custom-Plugin.
- **Rendering:** `Warenkorb.tpl` (oder Plugin) iteriert die Warenkorb-Positionen → fragt das Zubehör-Set ab → gibt den bereits gestalteten `.ck-xsell`-Block aus.
- **In-den-Warenkorb:** Der „+ Hinzu"-Button postet in den Warenkorb, danach wird der Block per AJAX neu gerendert → Vorschläge aktualisieren sich live.

---

## 5. Beispiel-Mapping (Kategorie-Regeln, Startpunkt)

| Produkt im Warenkorb | Vorgeschlagenes Zubehör |
|---|---|
| **Sprechanlage** (z. B. VDM10) | 2-Draht Verteiler + Trafo · Patchkabel Cat6 · Innenstation · Netzteil |
| **Briefkasten** | Briefkastenständer · Ersatz-Schloss · Zeitungsfach · Montagematerial |
| **Türklingel** | Klingeltrafo · Drucktaster · Gong · Funk-Empfänger |
| **Paketbox** | Ersatz-Schloss · Bodenplatte/Ständer · Montagematerial |
| **Kamera / Sicherheitstechnik** | Netzteil · PoE-Switch · Speicher (HDD) · Patchkabel |

---

## 6. Nächster Schritt — Arbeitsprototyp

Der Prototyp kann den Flow **end-to-end demonstrieren**: kleiner Zubehör-Katalog + Kategorie→Zubehör-Mapping, jede Warenkorb-Position mit ihrer Kategorie getaggt, und „Passendes Zubehör" berechnet sich **live** beim Hinzufügen/Entfernen neu (und blendet bereits im Warenkorb liegendes Zubehör aus).

**Zu entscheiden — Basis der Demo:**
- **Kategorie-Regeln** (Sprechanlage / Briefkasten / Türklingel → Zubehör-Sets), oder
- **Produkt-SKU-Mapping** (präziser, z. B. VDM10 → exakter Verteiler/Trafo).
