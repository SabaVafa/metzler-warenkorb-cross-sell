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
    var sInfo = $('.ck-stickybar__label'); if (sInfo) sInfo.textContent = 'Gesamt · ' + label;

    // free-shipping bar
    updateShip(payable);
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

  // ---- Cross-sell add → accessible success state + open drawer -----------
  var ICON_PLUS  = '<span class="ck-xadd__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span>';
  var ICON_CHECK = '<span class="ck-xadd__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg></span>';
  function bindXsell() {
    $$('.ck-xadd').forEach(function (btn) {
      var card = btn.closest('.ck-xcard');
      var name = card.dataset.name || (($('.pcard__title', card) || {}).textContent || '');
      name = name.trim();
      btn.setAttribute('type', 'button');
      btn.setAttribute('aria-label', name ? (name + ' zum Warenkorb hinzufügen') : 'Zum Warenkorb hinzufügen');
      btn.innerHTML = ICON_PLUS + '<span class="ck-xadd__label">Hinzu</span>';

      btn.addEventListener('click', function () {
        if (btn.classList.contains('is-added')) return;          // debounce repeat clicks
        var price = parseFloat(card.dataset.price);
        var imgEl = $('.pcard__img', card); var img = card.dataset.img || (imgEl ? imgEl.getAttribute('src') : '');

        btn.classList.add('is-added');
        btn.setAttribute('aria-disabled', 'true');
        btn.innerHTML = ICON_CHECK + '<span class="ck-xadd__label">Hinzugefügt</span>';
        announce(name + ' wurde zum Warenkorb hinzugefügt.');
        openDrawer(name, price, img);

        setTimeout(function () {
          btn.classList.remove('is-added');
          btn.removeAttribute('aria-disabled');
          btn.innerHTML = ICON_PLUS + '<span class="ck-xadd__label">Hinzu</span>';
        }, 1800);
      });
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
  bindQty(); bindRemove(); bindVoucher(); bindXsell(); bindSticky();
  recalc();
})();
