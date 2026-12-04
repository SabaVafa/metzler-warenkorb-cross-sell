<?php

declare(strict_types=1);

namespace Plugin\metzler_crosssell\Migrations;

use JTL\Plugin\Migration;
use JTL\Update\IMigration;

/**
 * Seed-Importer — befüllt die Regeln aus dem Cross-Sell-Audit
 * (data/seed_accessories.csv: category;produktname;slug) und die Kategorie-Gewichte
 * (data/category_weights.php).
 *
 * Auflösung Produkt → kArtikel: über den SEO-Slug (letztes URL-Segment aus dem
 * Audit-Link) gegen `tseo` (cKey='kArtikel'). Nicht auflösbare Zeilen werden
 * übersprungen und gezählt (im Backend nachpflegbar).
 *
 * Idempotent: leert die Regel-/Kategorie-Tabellen vor dem Import (down()-sicher).
 */
class Migration20260101120100 extends Migration implements IMigration
{
    public function getDescription(): string
    {
        return 'Cross-Selling: Regeln + Gewichte aus dem Produktaudit seeden';
    }

    public function up(): void
    {
        $db  = $this->getDB();
        $dir = __DIR__ . '/../data/';

        // 1) Kategorie-Gewichte + GENERAL-Flag.
        $weights = require $dir . 'category_weights.php';
        $db->query('TRUNCATE TABLE `xplugin_metzler_xsell_cat`');
        foreach ($weights as $cat => $cfg) {
            $db->executeQueryPrepared(
                'INSERT INTO `xplugin_metzler_xsell_cat` (`cCategory`,`nWeight`,`bGeneral`)
                 VALUES (:c,:w,:g)',
                [':c' => $cat, ':w' => (int)$cfg['weight'], ':g' => (int)$cfg['general']]
            );
        }

        // 2) Regeln aus dem Audit.
        $db->query('TRUNCATE TABLE `xplugin_metzler_xsell_rule`');
        $csv = \fopen($dir . 'seed_accessories.csv', 'rb');
        if ($csv === false) {
            return;
        }
        \fgetcsv($csv, 0, ';'); // Header überspringen

        $posByCat  = [];
        $imported  = 0;
        $unresolved = 0;
        while (($row = \fgetcsv($csv, 0, ';')) !== false) {
            [$category, , $slug] = $row + [null, null, null];
            if (!$category || !$slug) {
                continue;
            }
            $kArtikel = $this->resolveKArtikel($slug);
            if ($kArtikel === 0) {
                $unresolved++;
                continue; // im Backend nachpflegen
            }
            $pos = $posByCat[$category] = ($posByCat[$category] ?? -1) + 1;
            $db->executeQueryPrepared(
                'INSERT INTO `xplugin_metzler_xsell_rule` (`cCategory`,`kArtikel`,`nPos`,`bMulti`)
                 VALUES (:c,:a,:p,0)',
                [':c' => $category, ':a' => $kArtikel, ':p' => $pos]
            );
            $imported++;
        }
        \fclose($csv);

        // Hinweis fürs Log — wie viele Zeilen manuell zuzuordnen sind.
        \error_log("[metzler_crosssell] Seed: {$imported} Regeln importiert, {$unresolved} ohne kArtikel-Treffer.");

        // TODO (Backend/Datenpflege): Verbrauchsartikel (bMulti=1, z. B. Patchkabel)
        // und die "included"-Zuordnungen (Konfigurations-Bundles) sind produktspezifisch
        // und werden in der Admin-Maske gesetzt — nicht aus dem Audit ableitbar.
    }

    public function down(): void
    {
        $db = $this->getDB();
        $db->query('TRUNCATE TABLE `xplugin_metzler_xsell_rule`');
        $db->query('TRUNCATE TABLE `xplugin_metzler_xsell_cat`');
    }

    /** SEO-Slug → kArtikel (0 = nicht gefunden). */
    private function resolveKArtikel(string $slug): int
    {
        $row = $this->getDB()->getSingleObject(
            "SELECT kKey FROM tseo WHERE cKey = 'kArtikel' AND cSeo = :s LIMIT 1",
            [':s' => $slug]
        );
        return $row !== null ? (int)$row->kKey : 0;
    }
}
