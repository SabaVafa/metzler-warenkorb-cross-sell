/* Metzler Warenkorb — cart interactions (prototype)
   Qty steppers · live totals · remove · voucher · free-shipping bar ·
   cross-sell add · mini-cart drawer · mobile sticky bar · demo view switch. */
(function () {
  'use strict';

  var FREE_SHIP = 50;          // Gratisversand ab 50 €
  var VAT_RATE  = 0.19;
  var voucher   = null;        // { code, pct } once applied

  var euro = function (n) {
    return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  };
  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---- Totals -------------------------------------------------------------
  function recalc() {
    var items = $$('#ckItems .ck-item');
    var sub = 0, wasSub = 0, units = 0;
    items.forEach(function (it) {
      var price = parseFloat(it.dataset.price);
      var was   = it.dataset.was ? parseFloat(it.dataset.was) : price;
      var qty   = parseInt(it.dataset.qty, 10) || 1;
      var line  = price * qty;
      sub += line; wasSub += was * qty; units += qty;
      var lineEl = $('[data-line]', it);
      if (lineEl) lineEl.textContent = euro(line);
      var wasEl = $('.ck-item__was', it);
      if (wasEl) wasEl.textContent = euro(was * qty);
    });

    var discount = wasSub - sub;                        // sale savings
    if (voucher) discount += sub * voucher.pct;         // voucher on discounted subtotal
    var payable = wasSub - discount;
    var vat = payable - payable / (1 + VAT_RATE);

    // summary
    set('#ckSub', euro(wasSub));
    var discRow = $('#ckDisc').closest('.ck-sum__row');
    if (discount > 0.001) {
      discRow.hidden = false;
      $('#ckDisc').textContent = '−' + euro(discount);
      discRow.querySelector('span:first-child').textContent = voucher ? 'Rabatt (Sale + ' + voucher.code + ')' : 'Rabatt (Sale)';
    } else { discRow.hidden = true; }
    set('#ckVat', euro(vat));
    set('#ckTotal', euro(payable));
    set('#ckStickyTotal', euro(payable));

    // item count
    var label = units + (units === 1 ? ' Artikel' : ' Artikel');
    set('#ckCount', label);
    var posEl = $('.ck-items__count');
    if (posEl) posEl.textContent = items.length + (items.length === 1 ? ' Position' : ' Positionen');
    var sInfo = $('.ck-stickybar__label'); if (sInfo) sInfo.textContent = 'Gesamt · ' + label;

    // free-shipping bar
    updateShip(payable);

    // dynamic accessory recommendations react to every cart change
    refreshXsell();
  }

  function set(sel, txt) { var el = $(sel); if (el) el.textContent = txt; }

  function updateShip(total) {
    var ship = $('#ckShip'); if (!ship) return;
    var fill = $('#ckShipFill'), txt = $('#ckShipTxt');
    if (total >= FREE_SHIP) {
      ship.classList.add('is-reached');
      fill.style.width = '100%';
      txt.innerHTML = '<b>Gratisversand freigeschaltet</b> – Ihre Bestellung wird kostenlos geliefert.';
    } else {
      ship.classList.remove('is-reached');
      fill.style.width = Math.max(6, (total / FREE_SHIP) * 100) + '%';
      txt.innerHTML = 'Nur noch <b>' + euro(FREE_SHIP - total) + '</b> bis zum Gratisversand.';
    }
  }

  // ---- Quantity -----------------------------------------------------------
  function bindQty() {
    $$('#ckItems .ck-item').forEach(function (it) {
      var input = $('.ck-qty input', it);
      var dec = $('[data-dec]', it), inc = $('[data-inc]', it);
      var sync = function () {
        var q = Math.max(1, Math.min(99, parseInt(input.value, 10) || 1));
        input.value = q; it.dataset.qty = q;
        dec.disabled = q <= 1;
        recalc();
      };
      dec.addEventListener('click', function () { input.value = (parseInt(input.value, 10) || 1) - 1; sync(); });
      inc.addEventListener('click', function () { input.value = (parseInt(input.value, 10) || 1) + 1; sync(); });
      input.addEventListener('input', sync);
      sync();
    });
  }

  // ---- Remove -------------------------------------------------------------
  function bindRemove() {
    $$('#ckItems .ck-remove').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var it = btn.closest('.ck-item');
        it.classList.add('is-removing');
        setTimeout(function () { it.remove(); recalc(); }, 300);
      });
    });
  }

  // ---- Voucher ------------------------------------------------------------
  function bindVoucher() {
    var wrap = $('#ckVoucher'), toggle = $('#ckVoucherToggle');
    if (!wrap) return;
    toggle.addEventListener('click', function () { wrap.classList.toggle('is-open'); });
    $('#ckVoucherApply').addEventListener('click', function () {
      var code = ($('#ckVoucherInput').value || '').trim().toUpperCase();
      var msg = $('#ckVoucherMsg');
      msg.hidden = false;
      if (code === 'WILLKOMMEN10') {
        voucher = { code: code, pct: 0.10 };
        msg.className = 'ck-voucher__msg is-ok';
        msg.textContent = '✓ Gutschein „' + code + '" angewendet – 10 % Rabatt.';
      } else if (!code) {
        msg.className = 'ck-voucher__msg is-err'; msg.textContent = 'Bitte einen Code eingeben.';
      } else {
        voucher = null;
        msg.className = 'ck-voucher__msg is-err'; msg.textContent = 'Code ungültig. Tipp: WILLKOMMEN10';
      }
      recalc();
    });
  }

  // =========================================================================
  // Dynamic accessory recommendations — Phase 1 (category rules)
  // =========================================================================
  // Three layers: (1) relationship source = RULES (category → accessory keys),
  // (2) selection = getSuggestions() (pure), (3) refresh trigger = recalc()/add.
  // In the live shop RULES + the catalog come from WaWi/DB; here they are seeded
  // from the finder datasets and rendered from the hidden #ckXcatalog markup.

  // (1) Relationship source ------------------------------------------------
  // Cart category → ordered accessory keys (most relevant first).
  var RULES = {
    sprechanlage: ['verteiler', 'netzteil', 'patchkabel'],
    innenstation: ['patchkabel', 'netzteil'],
    briefkasten:  ['namensschild', 'standfuss']
  };
  // Backfill pool — used only to keep the strip full when a category runs out
  // of accessories (e.g. after a whole category is removed). Accessories /
  // non-configurable products ONLY — never a configurable product.
  var GENERAL = ['kamera'];
  // Category weight — higher categories are surfaced first when ranking ties.
  var CAT_WEIGHT = { sprechanlage: 3, innenstation: 2, briefkasten: 2 };
  var XSELL_N = 5;                 // visible slots (fixed min/max)

  // Accessory master data, read once from the hidden catalog in the markup.
  // key → { key, sku, price, multi, node }  (node = pristine card to clone)
  var ACCESSORIES = {};
  function loadCatalog() {
    $$('#ckXcatalog .ck-xcard').forEach(function (card) {
      var key = card.dataset.key;
      if (!key) return;
      ACCESSORIES[key] = {
        key:   key,
        sku:   card.dataset.sku || '',
        price: parseFloat(card.dataset.price) || 0,
        multi: card.dataset.multi === '1',   // consumable → may be recommended repeatedly
        node:  card
      };
    });
  }

  // Accessory keys added via the strip this session (kept out of future suggestions).
  var addedKeys = {};

  // Snapshot the cart as plain data: categories present, line-item SKUs,
  // and accessory keys already bundled in a configuration (data-included).
  function readCart() {
    var cats = [], skus = {}, included = {};
    $$('#ckItems .ck-item').forEach(function (it) {
      // data-cat may list several categories (combo products), space/comma separated
      (it.dataset.cat || '').split(/[\s,]+/).forEach(function (c) {
        if (c && cats.indexOf(c) === -1) cats.push(c);
      });
      if (it.dataset.sku) skus[it.dataset.sku] = true;
      (it.dataset.included || '').split(/[\s,]+/).forEach(function (k) {
        if (k) included[k] = true;
      });
    });
    return { cats: cats, skus: skus, included: included };
  }

  // (2) Selection algorithm — PURE: (cart snapshot, added set) → ordered keys.
  function getSuggestions(cart, added, N) {
    N = N || XSELL_N;
    added = added || {};

    function isExcluded(key) {
      var acc = ACCESSORIES[key];
      if (!acc) return true;                            // unknown key
      if (acc.multi) return false;                      // consumables always allowed
      if (cart.included[key]) return true;              // already bundled in a configuration
      if (acc.sku && cart.skus[acc.sku]) return true;   // already a line item in the cart
      if (added[key]) return true;                      // just added via the strip
      return false;
    }

    // Score every category-matched candidate.
    var scored = {};   // key → { key, match, weight, pos }
    cart.cats.forEach(function (cat) {
      var w = CAT_WEIGHT[cat] || 1;
      (RULES[cat] || []).forEach(function (key, pos) {
        if (isExcluded(key)) return;
        var s = scored[key] || (scored[key] = { key: key, match: 0, weight: 0, pos: pos });
        s.match  += 1;                        // # of cart categories recommending it
        s.weight  = Math.max(s.weight, w);    // strongest owning category
        s.pos     = Math.min(s.pos, pos);     // best position within a rule
      });
    });

    var ranked = Object.keys(scored)
      .map(function (k) { return scored[k]; })
      .sort(function (a, b) {
        return (b.match - a.match) || (b.weight - a.weight) || (a.pos - b.pos);
      })
      .map(function (s) { return s.key; });

    // Backfill from the general pool (cross-category upsell) so freed slots —
    // e.g. after a Briefkasten is removed — get refilled with something useful.
    GENERAL.forEach(function (key) {
      if (ranked.indexOf(key) === -1 && !isExcluded(key)) ranked.push(key);
    });

    // Safety net: keep the strip at N whenever the eligible catalog allows it,
    // pulling any remaining accessory in catalog order. The strip only drops
    // below N once fewer than N accessories are still eligible.
    if (ranked.length < N) {
      Object.keys(ACCESSORIES).forEach(function (key) {
        if (ranked.length < N && ranked.indexOf(key) === -1 && !isExcluded(key)) ranked.push(key);
      });
    }

    return ranked.slice(0, N);
  }

  // (3a) Render — build the visible strip from a key list; hide when empty.
  function renderXsell(keys) {
    var scroll = $('#ckXsellScroll'), section = $('#ckXsell');
    if (!scroll || !section) return;
    scroll.innerHTML = '';
    keys.forEach(function (key) {
      var acc = ACCESSORIES[key];
      if (!acc) return;
      var card = acc.node.cloneNode(true);   // clone the pristine catalog card
      card.removeAttribute('hidden');
      scroll.appendChild(card);
    });
    var has = scroll.children.length > 0;
    section.hidden = !has;
    if (has) decorateXadd(scroll);
  }

  // (3b) Refresh trigger — recompute + re-render from the current cart.
  function refreshXsell() {
    renderXsell(getSuggestions(readCart(), addedKeys, XSELL_N));
  }

  // ---- Cross-sell add → accessible success state + open drawer -----------
  var ICON_PLUS  = '<span class="ck-xadd__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span>';
  var ICON_CHECK = '<span class="ck-xadd__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg></span>';

  // Set button label/aria on freshly rendered cards (markup already carries the + icon).
  function decorateXadd(scope) {
    $$('.ck-xadd', scope).forEach(function (btn) {
      var card = btn.closest('.ck-xcard');
      var name = (card && card.dataset.name || '').trim();
      btn.setAttribute('type', 'button');
      btn.setAttribute('aria-label', name ? (name + ' zum Warenkorb hinzufügen') : 'Zum Warenkorb hinzufügen');
    });
  }

  // One delegated handler — survives re-renders of the strip.
  function bindXsell() {
    var scroll = $('#ckXsellScroll');
    if (!scroll) return;
    scroll.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.ck-xadd') : null;
      if (!btn || !scroll.contains(btn)) return;
      if (btn.classList.contains('is-added')) return;          // debounce repeat clicks

      var card  = btn.closest('.ck-xcard');
      var key   = card.dataset.key;
      var name  = (card.dataset.name || (($('.pcard__title', card) || {}).textContent || '')).trim();
      var price = parseFloat(card.dataset.price);
      var imgEl = $('.pcard__img', card);
      var img   = card.dataset.img || (imgEl ? imgEl.getAttribute('src') : '');

      btn.classList.add('is-added');
      btn.setAttribute('aria-disabled', 'true');
      btn.innerHTML = ICON_CHECK + '<span class="ck-xadd__label">Hinzugefügt</span>';
      announce(name + ' wurde zum Warenkorb hinzugefügt.');
      openDrawer(name, price, img);

      // Remember non-consumables so they drop out of future suggestions,
      // then recompute the strip (the added item is replaced by the next candidate).
      var acc = ACCESSORIES[key];
      if (key && !(acc && acc.multi)) addedKeys[key] = true;
      setTimeout(refreshXsell, 1100);        // let the ✓ state read for a beat first
    });
  }

  // visually-hidden polite live region (screen-reader feedback)
  var liveEl;
  function announce(msg) {
    if (!liveEl) {
      liveEl = document.createElement('div');
      liveEl.setAttribute('aria-live', 'polite');
      liveEl.setAttribute('role', 'status');
      liveEl.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;';
      document.body.appendChild(liveEl);
    }
    liveEl.textContent = '';
    setTimeout(function () { liveEl.textContent = msg; }, 30);
  }

  // ---- Mini-cart drawer ---------------------------------------------------
  var drawer = $('#ckDrawer');
  function openDrawer(name, price, img) {
    if (name) {
      var body = $('.ck-drawer__body');
      body.insertAdjacentHTML('afterbegin',
        '<div class="ck-mini"><div class="ck-mini__media"><img src="' + img + '" alt=""></div>' +
        '<div><p class="ck-mini__name">' + name + '</p><p class="ck-mini__meta">Menge: 1</p></div>' +
        '<span class="ck-mini__price">' + euro(price) + '</span></div>');
      var cur = parseFloat(($('#ckTotal').textContent || '0').replace(/\./g, '').replace(',', '.')) || 0;
      $('#ckDrawerSub').textContent = euro(cur + price);
    }
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  if (drawer) {
    $$('[data-drawer-close]', drawer).forEach(function (el) { el.addEventListener('click', closeDrawer); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
  }

  // ---- Mobile sticky bar (reveal on scroll) ------------------------------
  function bindSticky() {
    var bar = $('#ckStickyBar'); if (!bar) return;
    var onScroll = function () {
      var show = window.scrollY > 260 && !$('#cartFilled').hidden && window.innerWidth < 1024;
      bar.classList.toggle('is-visible', show);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  // ---- init ---------------------------------------------------------------
  loadCatalog();                 // must run before the first recalc()/refreshXsell()
  bindQty(); bindRemove(); bindVoucher(); bindXsell(); bindSticky();
  recalc();                      // computes totals AND renders the first suggestions
})();
