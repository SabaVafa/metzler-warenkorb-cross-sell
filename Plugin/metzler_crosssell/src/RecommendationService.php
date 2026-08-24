<?php

declare(strict_types=1);

namespace Plugin\metzler_crosssell\src;

/**
 * Server-Port von cart.js → getSuggestions().
 *
 * Die reine Auswahl (getZubehoer) arbeitet nur mit Arrays → voll unit-testbar,
 * identisch zu den im Prototyp geprüften Szenarien. hydrate()/applyNativeOverride()
 * kapseln den Shop-Zugriff.
 */
class RecommendationService
{
    public function __construct(private CatalogRepository $repo)
    {
    }

    /**
     * @param string[] $cats            Kategorien im Warenkorb (data-cat)
     * @param int[]    $excludeKArtikel Bereits im Warenkorb liegende Artikel
     * @param int[]    $includedKArtikel In Konfigurationen gebündeltes Zubehör
     * @return int[]   Geordnete kArtikel-Liste (max. $n)
     */
    public function getZubehoer(array $cats, array $excludeKArtikel, array $includedKArtikel, int $n = 5): array
    {
        $rules    = $this->repo->getRulesByCategory(); // cat => [ ['k'=>kArtikel,'multi'=>bool], ... ] (nach nPos)
        $weights  = $this->repo->getWeights();         // cat => int
        $general  = $this->repo->getGeneralPool();     // [kArtikel, ...]
        $multiMap = $this->repo->getMultiMap();        // kArtikel => bool

        $exclude = \array_fill_keys(\array_merge($excludeKArtikel, $includedKArtikel), true);

        $isExcluded = static function (int $k) use ($exclude, $multiMap): bool {
            if (!empty($multiMap[$k])) {   // Verbrauchsartikel dürfen mehrfach
                return false;
            }
            return isset($exclude[$k]);
        };

        $ranked = [];
        $inList = [];
        $tryPush = static function (int $k) use (&$ranked, &$inList, $isExcluded): bool {
            if (!isset($inList[$k]) && !$isExcluded($k)) {
                $ranked[]   = $k;
                $inList[$k] = true;
                return true;
            }
            return false;
        };

        // Kategorien nach Gewicht (desc) — stabil.
        $orderedCats = \array_values(\array_filter($cats, static fn($c) => isset($rules[$c])));
        \usort($orderedCats, static fn($a, $b) => ($weights[$b] ?? 1) <=> ($weights[$a] ?? 1));

        // ROUND-ROBIN: pro Runde ein Treffer je Kategorie.
        $progress = true;
        while (\count($ranked) < $n && $progress) {
            $progress = false;
            foreach ($orderedCats as $cat) {
                if (\count($ranked) >= $n) {
                    break;
                }
                foreach ($rules[$cat] as $entry) {
                    if ($tryPush((int)$entry['k'])) {
                        $progress = true;
                        break; // ein Treffer pro Kategorie pro Runde
                    }
                }
            }
        }

        // GENERAL-Backfill.
        foreach ($general as $k) {
            if (\count($ranked) >= $n) {
                break;
            }
            $tryPush((int)$k);
        }

        // Sicherheitsnetz: irgendein übriges Zubehör (Katalogreihenfolge).
        if (\count($ranked) < $n) {
            foreach ($this->repo->getAllAccessoryKArtikel() as $k) {
                if (\count($ranked) >= $n) {
                    break;
                }
                $tryPush((int)$k);
            }
        }

        return \array_slice($ranked, 0, $n);
    }

    /**
     * kArtikel[] → anzeigefertige Produkte (Preis/Bestand/Bild/Bewertung).
     * Nutzt JTL\Catalog\Product\Artikel; Nicht-verfügbare werden ausgefiltert.
     * @return array<int,object>
     */
    public function hydrate(array $kArtikelList): array
    {
        // TODO: pro kArtikel ein JTL\Catalog\Product\Artikel laden
        //   $a = new Artikel(); $a->fuelleArtikel($kArtikel, Artikel::getDefaultOptions());
        //   und auf ein schlankes View-Objekt mappen (name, url, bild, preis, uvp,
        //   sterne, anzahlBewertungen, sku, isMulti). Reihenfolge beibehalten.
        return [];
    }

    /**
     * Optional: JTL-natives Cross-Selling für Hero-SKUs voranstellen (Override).
     * @param int[] $ranked
     * @return int[]
     */
    public function applyNativeOverride(CartContext $ctx, array $ranked, int $n): array
    {
        // TODO: tcrosssellgruppe/tcrosssell der Warenkorb-Artikel lesen; existiert eine
        //   gepflegte Zubehörliste, deren kArtikel vorne einsortieren (dedupe), auf $n kürzen.
        return $ranked;
    }
}
