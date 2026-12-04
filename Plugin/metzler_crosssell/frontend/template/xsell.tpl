{*
  "Passendes Zubehör" — Server-Rendering des Blocks (ersetzt das Prototyp-#ckXcatalog).
  Markup 1:1 zum Prototyp (.ck-xsell / .pcard / .ck-xadd), damit cart.css unverändert greift.
  Erwartet: $xsellProducts = array anzeigefertiger View-Objekte aus RecommendationService::hydrate().
*}
{if $xsellProducts|@count > 0}
<section class="ck-xsell" id="ckXsell" aria-labelledby="ckXsellTitle">
  <div class="ck-xsell__head">
    <div>
      <span class="ck-eyebrow">{lang key='xsellEyebrow' section='metzler_crosssell'}Empfohlen{/lang}</span>
      <h2 class="ck-xsell__title" id="ckXsellTitle">{lang key='xsellTitle' section='metzler_crosssell'}Passendes Zubehör{/lang}</h2>
    </div>
  </div>
  <div class="ck-xsell__scroll" id="ckXsellScroll">
    {foreach $xsellProducts as $p}
      <article class="pcard ck-xcard"
               data-key="{$p->key}" data-sku="{$p->sku}"{if $p->isMulti} data-multi="1"{/if}
               data-price="{$p->priceRaw}" data-name="{$p->name|escape}" data-img="{$p->img}">
        <div class="pcard__media"><img class="pcard__img" src="{$p->img}" alt="{$p->name|escape}" loading="lazy"></div>
        <div class="pcard__body">
          <div class="pcard__top">
            <span class="pcard__brand">Metzler</span>
            <span class="pcard__rating">
              <span class="pcard__stars" aria-label="{$p->stars} von 5 Sternen">
                {section name=s loop=5}<span class="star {if $smarty.section.s.index < $p->stars}is-full{/if}">&#9733;</span>{/section}
              </span>
              <span class="pcard__reviews">({$p->reviews})</span>
            </span>
          </div>
          <h3 class="pcard__title"><a href="{$p->url}">{$p->name|escape}</a></h3>
          <div class="pcard__pricerow">
            {if $p->uvp}<span class="pcard__uvp">{$p->uvp}</span> {/if}
            <span class="pcard__ab">ab</span>
            <span class="pcard__price{if $p->uvp} pcard__price--sale{/if}">{$p->price}</span>
          </div>
          <div class="pcard__cart">
            <button type="button" class="ck-xadd" data-kartikel="{$p->kArtikel}">
              <span class="ck-xadd__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span>
              <span class="ck-xadd__label">Hinzu</span>
            </button>
          </div>
        </div>
      </article>
    {/foreach}
  </div>
</section>
{/if}
