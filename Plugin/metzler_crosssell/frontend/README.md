# frontend/ — Assets

Nicht dupliziert, um Drift zu vermeiden. Beim Bau hier ablegen:

- `css/cart.css` — die aktuelle Datei aus `Warenkorb/fuer-entwickler/cart.css`
  unverändert übernehmen (das `.pcard`/`.ck-*`-Markup in `template/xsell.tpl` setzt sie voraus).
- `js/cart.js` — aus `Warenkorb/fuer-entwickler/cart.js` ableiten, aber:
  - **entfernen:** `#ckXcatalog`-Einlesen (`loadCatalog`), `RULES`/`GENERAL`/`CAT_WEIGHT`,
    `getSuggestions` — die Auswahl kommt jetzt vom Server.
  - **ersetzen:** `refreshXsell()` ruft die IO-Funktion `metzlerXsellRefresh` und
    ersetzt das innerHTML von `#ckXsellScroll` mit der Server-Antwort.
  - **behalten:** Mengen/Summen, Mini-Warenkorb, die Add→Done-Animation
    (Checkmark-Draw, Karten-Leave/Enter) und `prefers-reduced-motion`.
