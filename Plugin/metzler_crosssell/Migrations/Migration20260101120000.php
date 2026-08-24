<?php

declare(strict_types=1);

namespace Plugin\metzler_crosssell\Migrations;

use JTL\Plugin\Migration;
use JTL\Update\IMigration;

/**
 * Schema — die Tabellen hinter RULES / CAT_WEIGHT / GENERAL / data-included.
 * (Siehe README §4.) Tabellenpräfix `xplugin_` ist JTL-Konvention für Plugin-Tabellen.
 */
class Migration20260101120000 extends Migration implements IMigration
{
    public function getDescription(): string
    {
        return 'Cross-Selling: Regel-, Kategorie- und Included-Tabellen anlegen';
    }

    public function up(): void
    {
        // Kategorie → Zubehör (= RULES), gewichtet & sortiert.
        $this->execute("
            CREATE TABLE IF NOT EXISTS `xplugin_metzler_xsell_rule` (
                `kRule`     INT AUTO_INCREMENT PRIMARY KEY,
                `cCategory` VARCHAR(64)  NOT NULL,
                `kArtikel`  INT          NOT NULL,
                `nPos`      SMALLINT     NOT NULL DEFAULT 0,
                `bMulti`    TINYINT(1)   NOT NULL DEFAULT 0,
                KEY `idx_cat` (`cCategory`, `nPos`),
                KEY `idx_art` (`kArtikel`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        // Kategorie-Gewichte (= CAT_WEIGHT) + GENERAL-Flag (Backfill-Pool).
        $this->execute("
            CREATE TABLE IF NOT EXISTS `xplugin_metzler_xsell_cat` (
                `cCategory` VARCHAR(64) PRIMARY KEY,
                `nWeight`   SMALLINT NOT NULL DEFAULT 1,
                `bGeneral`  TINYINT(1) NOT NULL DEFAULT 0
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        // "bereits konfiguriert" (= data-included): Artikel bündelt Zubehör.
        $this->execute("
            CREATE TABLE IF NOT EXISTS `xplugin_metzler_xsell_included` (
                `kArtikel`         INT NOT NULL,
                `kArtikelZubehoer` INT NOT NULL,
                PRIMARY KEY (`kArtikel`, `kArtikelZubehoer`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");

        // Cross-Selling-Kategorie eines Artikels (= data-cat), unabhängig von der
        // Shop-Navigation. Als eigenes FreiFeld/Attribut. Alternative: tkategorieartikel.
        $this->execute("
            CREATE TABLE IF NOT EXISTS `xplugin_metzler_xsell_artikelcat` (
                `kArtikel`  INT NOT NULL,
                `cCategory` VARCHAR(64) NOT NULL,
                PRIMARY KEY (`kArtikel`, `cCategory`),
                KEY `idx_cat` (`cCategory`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        ");
    }

    public function down(): void
    {
        foreach (['rule', 'cat', 'included', 'artikelcat'] as $t) {
            $this->execute("DROP TABLE IF EXISTS `xplugin_metzler_xsell_{$t}`;");
        }
    }
}
