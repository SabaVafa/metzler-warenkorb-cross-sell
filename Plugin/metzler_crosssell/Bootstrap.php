<?php

declare(strict_types=1);

namespace Plugin\metzler_crosssell;

use JTL\Events\Dispatcher;
use JTL\Plugin\Bootstrapper;
use JTL\Shop;
use JTL\Smarty\JTLSmarty;
use Plugin\metzler_crosssell\src\CartContext;
use Plugin\metzler_crosssell\src\CatalogRepository;
use Plugin\metzler_crosssell\src\RecommendationService;

/**
 * Plugin entry point.
 *
 * ⚠ SCAFFOLD — hook IDs and the exact Dispatcher/Smarty API must be verified
 * against the installed JTL-Shop 5 version. The RENDER path (§7 of the README)
 * can be an OnPage-Composer portlet instead of an output hook; both are noted.
 */
class Bootstrap extends Bootstrapper
{
    private RecommendationService $service;

    public function boot(Dispatcher $dispatcher): void
    {
        parent::boot($dispatcher);

        $ttl   = (int)($this->getPlugin()->getConfig()->getValue('xsell_cache_ttl') ?: 900);
        $repo  = new CatalogRepository($this->getDB(), $this->getCache(), $ttl);
        $this->service = new RecommendationService($repo);

        // (A) Serverseitiges Rendern des Blocks auf der Warenkorbseite.
        //     Bevorzugt: OnPage-Composer-Portlet (kein Template-Override). Als
        //     Fallback ein Output-Hook, der den Block an einer festen Stelle einfügt.
        //     TODO: HOOK-ID gegen die Shop-Version prüfen (z. B. HOOK_SMARTY_OUTPUTFILTER).
        $dispatcher->listen('shop.hook.' . \HOOK_SMARTY_OUTPUTFILTER, [$this, 'onRenderCartPage']);

        // (B) AJAX/IO-Endpunkt für den Live-Refresh (add/remove/qty).
        //     TODO: JTL-IO-Registrierung gegen die Shop-Version prüfen.
        $dispatcher->listen('shop.hook.' . \HOOK_IO_HANDLE_REQUEST, [$this, 'registerIO']);
    }

    /**
     * Baut die Empfehlungen für den aktuellen Warenkorb und gibt das HTML zurück.
     * Zentral genutzt vom Full-Page-Render (A) und vom AJAX-Refresh (B).
     */
    public function renderBlockHtml(JTLSmarty $smarty): string
    {
        $n   = (int)($this->getPlugin()->getConfig()->getValue('xsell_count') ?: 5);
        $ctx = CartContext::fromCurrentCart();

        $kArtikelList = $this->service->getZubehoer(
            $ctx->categories,
            $ctx->excludeKArtikel,
            $ctx->includedKArtikel,
            $n
        );

        // Hero-Override (JTL-natives Cross-Selling) optional voranstellen.
        if ((int)$this->getPlugin()->getConfig()->getValue('xsell_native_override') === 1) {
            $kArtikelList = $this->service->applyNativeOverride($ctx, $kArtikelList, $n);
        }

        $products = $this->service->hydrate($kArtikelList); // echte Artikel: Preis/Bestand/Bild
        if (\count($products) === 0) {
            return '';
        }

        return $smarty->assign('xsellProducts', $products)
            ->assign('xsellPluginPath', $this->getPlugin()->getPaths()->getFrontendURL())
            ->fetch($this->getPlugin()->getPaths()->getFrontendPath() . 'template/xsell.tpl');
    }

    public function onRenderCartPage(array $args): void
    {
        // TODO: nur auf der Warenkorbseite ausführen (Route/PageType prüfen) und den
        //       gerenderten Block an der gewünschten Stelle in $args['content'] einsetzen.
        //       Sauberste Lösung: stattdessen ein OnPage-Composer-Portlet registrieren,
        //       das renderBlockHtml() aufruft.
    }

    public function registerIO(array $args): void
    {
        // TODO: IO-Funktion 'metzlerXsellRefresh' registrieren, die renderBlockHtml()
        //       zurückgibt. cart.js ruft sie nach add/remove/qty auf und ersetzt
        //       #ckXsellScroll (kein Full-Reload). Die Add→Done-Animation bleibt clientseitig.
    }
}
