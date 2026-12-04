<?php

declare(strict_types=1);

namespace Plugin\metzler_crosssell\src;

use JTL\DB\DbInterface;
use JTL\Cache\JTLCacheInterface;

/**
 * Liest Regeln + Katalog aus den Plugin-Tabellen (mit Object-Cache).
 * Ergebnis-Shape entspricht den Prototyp-Datenstrukturen (RULES/GENERAL/CAT_WEIGHT).
 */
class CatalogRepository
{
    private const CACHE_KEY = 'metzler_xsell_catalog';

    private ?array $cache = null;

    public function __construct(
        private DbInterface $db,
        private ?JTLCacheInterface $objectCache = null,
        private int $ttl = 900
    ) {
    }

    /** @return array<string, array<int, array{k:int, multi:bool}>>  cat => [{k,multi} nach nPos] */
    public function getRulesByCategory(): array
    {
        return $this->load()['rules'];
    }

    /** @return array<string,int> cat => weight */
    public function getWeights(): array
    {
        return $this->load()['weights'];
    }

    /** @return int[] kArtikel[] aller Kategorien mit bGeneral=1 */
    public function getGeneralPool(): array
    {
        return $this->load()['general'];
    }

    /** @return array<int,bool> kArtikel => isMulti */
    public function getMultiMap(): array
    {
        return $this->load()['multi'];
    }

    /** @return int[] alle Zubehör-kArtikel in Katalogreihenfolge (Sicherheitsnetz) */
    public function getAllAccessoryKArtikel(): array
    {
        return $this->load()['all'];
    }

    /** kArtikel[] eines Warenkorb-Artikels → gebündeltes (included) Zubehör. */
    public function getIncludedFor(array $cartKArtikel): array
    {
        if ($cartKArtikel === []) {
            return [];
        }
        $in  = \implode(',', \array_map('intval', $cartKArtikel));
        $rows = $this->db->getObjects(
            "SELECT kArtikelZubehoer FROM xplugin_metzler_xsell_included WHERE kArtikel IN ($in)"
        );
        return \array_map(static fn($r) => (int)$r->kArtikelZubehoer, $rows);
    }

    /** kArtikel[] eines Artikels → dessen Cross-Selling-Kategorien (data-cat). */
    public function getCategoriesFor(array $cartKArtikel): array
    {
        if ($cartKArtikel === []) {
            return [];
        }
        $in  = \implode(',', \array_map('intval', $cartKArtikel));
        $rows = $this->db->getObjects(
            "SELECT DISTINCT cCategory FROM xplugin_metzler_xsell_artikelcat WHERE kArtikel IN ($in)"
        );
        return \array_map(static fn($r) => (string)$r->cCategory, $rows);
    }

    private function load(): array
    {
        if ($this->cache !== null) {
            return $this->cache;
        }
        if ($this->objectCache !== null && ($hit = $this->objectCache->get(self::CACHE_KEY)) !== false) {
            return $this->cache = $hit;
        }

        $weights = [];
        $generalCats = [];
        foreach ($this->db->getObjects('SELECT cCategory, nWeight, bGeneral FROM xplugin_metzler_xsell_cat') as $r) {
            $weights[$r->cCategory] = (int)$r->nWeight;
            if ((int)$r->bGeneral === 1) {
                $generalCats[$r->cCategory] = true;
            }
        }

        $rules = [];
        $multi = [];
        $all   = [];
        $general = [];
        $rows = $this->db->getObjects(
            'SELECT cCategory, kArtikel, bMulti FROM xplugin_metzler_xsell_rule ORDER BY cCategory, nPos'
        );
        foreach ($rows as $r) {
            $k = (int)$r->kArtikel;
            $rules[$r->cCategory][] = ['k' => $k, 'multi' => (int)$r->bMulti === 1];
            $multi[$k] = (int)$r->bMulti === 1;
            $all[$k]   = true;
            if (isset($generalCats[$r->cCategory])) {
                $general[$k] = true;
            }
        }

        $data = [
            'rules'   => $rules,
            'weights' => $weights,
            'general' => \array_keys($general),
            'multi'   => $multi,
            'all'     => \array_keys($all),
        ];

        if ($this->objectCache !== null) {
            $this->objectCache->set(self::CACHE_KEY, $data, [self::CACHE_KEY], $this->ttl);
        }
        return $this->cache = $data;
    }
}
