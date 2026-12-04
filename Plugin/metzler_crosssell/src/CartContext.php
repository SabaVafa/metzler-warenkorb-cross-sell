<?php

declare(strict_types=1);

namespace Plugin\metzler_crosssell\src;

use JTL\Catalog\Product\Artikel;
use JTL\Session\Frontend;

/**
 * Liest den aktuellen JTL-Warenkorb aus und liefert die drei Eingaben, die
 * getZubehoer() braucht — das Server-Pendant zu readCart() im Prototyp.
 */
final class CartContext
{
    /** @param string[] $categories @param int[] $excludeKArtikel @param int[] $includedKArtikel */
    public function __construct(
        public array $categories = [],
        public array $excludeKArtikel = [],
        public array $includedKArtikel = []
    ) {
    }

    public static function fromCurrentCart(?CatalogRepository $repo = null): self
    {
        $cart = Frontend::getCart();
        $cartKArtikel = [];

        foreach ($cart->PositionenArr ?? [] as $pos) {
            // nur echte Artikelpositionen
            if ((int)($pos->nPosTyp ?? 0) !== \C_WARENKORBPOS_TYP_ARTIKEL) {
                continue;
            }
            $art = $pos->Artikel ?? null;
            if ($art instanceof Artikel && (int)$art->kArtikel > 0) {
                $cartKArtikel[] = (int)$art->kArtikel;
                // Stücklisten/Konfig-Komponenten als "included" behandeln:
                foreach ($pos->WarenkorbPosArr ?? [] as $child) {
                    if (isset($child->Artikel->kArtikel)) {
                        $includedInline[] = (int)$child->Artikel->kArtikel;
                    }
                }
            }
        }
        $cartKArtikel = \array_values(\array_unique($cartKArtikel));

        $repo ??= self::defaultRepo();
        $categories = $repo->getCategoriesFor($cartKArtikel);
        $included   = \array_merge($includedInline ?? [], $repo->getIncludedFor($cartKArtikel));

        return new self(
            \array_values(\array_unique($categories)),
            $cartKArtikel,
            \array_values(\array_unique($included))
        );
    }

    private static function defaultRepo(): CatalogRepository
    {
        // TODO: über den Plugin-Container/DI beziehen statt statisch zu bauen.
        return new CatalogRepository(\JTL\Shop::Container()->getDB(), \JTL\Shop::Container()->getCache());
    }
}
