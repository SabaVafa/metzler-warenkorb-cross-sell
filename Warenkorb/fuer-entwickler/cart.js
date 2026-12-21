/* Metzler Warenkorb — cart interactions (prototype)
   Qty steppers · live totals · remove · voucher · free-shipping bar ·
   cross-sell add · mini-cart drawer · mobile sticky bar · demo view switch. */
(function () {
  'use strict';

  var FREE_SHIP = 99;          // Gratisversand ab 99 € (DE + AT, wie im Shop)
  var SHIP_COST = 4.95;        // Versand darunter
  var VAT_RATE  = 0.19;
  var voucher   = null;        // { code, pct } once applied

  var euro = function (n) {
    return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  };
  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Icon buttons for the item controls (edit / delete)
  var ICON_EDIT  = '<svg aria-hidden="true" data-icon="NAV-25-bearbeiten" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.75 5.75l3.5 3.5"/><path d="M4.5 19.5l.85-4.1 10.6-10.6a2 2 0 0 1 2.8 0l.45.45a2 2 0 0 1 0 2.8L8.6 18.65z"/></svg>';   // kit icon NAV-25-bearbeiten
  var ICON_TRASH = '<svg aria-hidden="true" data-icon="NAV-26-entfernen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5h16M9.25 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2.5a1.5 1.5 0 0 1 1.5 1.5v1.5"/><path d="M6 6.5l.85 12.1a2 2 0 0 0 2 1.9h6.3a2 2 0 0 0 2-1.9L18 6.5"/><path d="M10 10.5v6M14 10.5v6"/></svg>';   // kit icon NAV-26-entfernen

  // ---- Totals -------------------------------------------------------------
  // skipXsell=true updates totals/counts only (used when adding an accessory,
  // so the strip's leave/enter choreography can run instead of an instant swap).
  // A line's total and its regular total. Set products (data-set-max): only the first n pieces get the set price (live: Wandleuchte ≤ 4).
  function lineOf(it) {
    var price = parseFloat(it.dataset.price);
    var was   = it.dataset.was ? parseFloat(it.dataset.was) : price;
    var qty   = parseInt(it.dataset.qty, 10) || 1;
    var max   = parseInt(it.dataset.setMax, 10) || 0;
    return { qty: qty, line: max && qty > max ? price * max + was * (qty - max) : price * qty, was: was * qty };
  }

  function recalc(skipXsell) {
    // sets (live: plugin metzler_sets): the set price holds only while every product of the set is in the cart — else regular prices
    $$('#ckItems .ck-set').forEach(function (s) {
      var members = $$('.ck-item', s), complete = members.length >= (parseInt(s.dataset.setSize, 10) || members.length);
      members.forEach(function (it) {
        it.dataset.price = complete ? it.dataset.setPrice : it.dataset.was;
        var lb = $('.ck-item__sum-label', it);                     // incomplete: the label of an ordinary line again
        if (lb) lb.textContent = complete ? 'Preis im Set:' : ($('.ck-cfg', it) ? 'Preis wie konfiguriert:' : 'Zwischensumme:');
      });
      var note = $('.ck-set__broken', s); if (note) note.hidden = complete || !members.length;
      s.classList.toggle('is-broken', !complete);
      s.hidden = !members.length && !$('.ck-undo', s);          // every product removed and confirmed → no empty set frame
    });
    var items = $$('#ckItems .ck-item:not(.ck-set)');           // a set entry is a wrapper: its products are the lines
    var sub = 0, wasSub = 0, units = 0;
    items.forEach(function (it) {
      var price = parseFloat(it.dataset.price);
      var l = lineOf(it), qty = l.qty, line = l.line;
      sub += line; wasSub += l.was; units += qty;
      var lineEl = $('[data-line]', it);
      if (lineEl) lineEl.textContent = euro(line);
      var wasEl = $('.ck-item__was', it);
      if (wasEl) {
        wasEl.innerHTML = '<span class="ck-sr">statt </span>' + euro(l.was);   // read as "378,00 € statt 418,00 €"
        wasEl.style.display = l.was > line + 0.004 ? '' : 'none';             // no strike price when nothing is saved (broken set)
      }
      var unitEl = $('.ck-item__unit', it);
      var base = it.dataset.base ? parseFloat(it.dataset.base) : price;
      if (unitEl) unitEl.textContent = euro(base);       // Stückpreis = the product's own price (as live); paid extras are listed in
                                                         // "Konfiguration ansehen", the line total is (Stückpreis + extras) × Anzahl
    });

    // shipping date (as the checkout): the order ships once its last product is ready → latest start – latest end
    var s0 = '', s1 = '';
    items.forEach(function (it) { var p = (it.dataset.ship || '').split('/'); if (p.length === 2) { if (p[0] > s0) s0 = p[0]; if (p[1] > s1) s1 = p[1]; } });
    $$('[data-ship-date]').forEach(function (el) { el.innerHTML = s0 ? shipDay(s0) + ' – ' + shipDay(s1, true) : ''; el.parentElement.hidden = !s0; });

    var saleDisc    = wasSub - sub;                         // saved through sale prices
    var voucherDisc = voucher ? sub * voucher.pct : 0;      // voucher on the discounted subtotal
    var payable = sub - voucherDisc;
    var saved   = saleDisc + voucherDisc;
    var ship    = payable >= FREE_SHIP ? 0 : SHIP_COST;   // full cost up front: shipping is part of the total
    var total   = payable + ship;
    var vat = total - total / (1 + VAT_RATE);

    // applied voucher ticket: the saving it brings on the current cart
    set('#ckVoucherAppliedAmt', euro(voucherDisc));
    var dv = $('#ckDrawerVoucher');                         // the drawer total includes the voucher → show it there too
    if (dv) {
      dv.parentElement.hidden = voucherDisc < 0.005;
      dv.textContent = '−' + euro(voucherDisc);
      set('#ckDrawerVoucherLabel', voucher ? 'Gutschein (' + voucher.code + ')' : 'Gutschein');
    }
    set('#ckVat', euro(vat));
    set('#ckTotal', euro(total));
    set('#ckStickyTotal', euro(total));
    var shipEl = $('#ckShipCost');
    if (shipEl) { shipEl.textContent = euro(ship); shipEl.classList.toggle('ck-sum__free', ship === 0); }   // green only when free

    // savings callout (total band) + mobile sticky bar
    var saveBox = $('#ckSave');
    if (saveBox) {
      saveBox.hidden = saved < 0.005;
      set('#ckSaveAmt', euro(saved));
      set('#ckSaveSub', saleDisc > 0.005 && voucherDisc > 0.005 ? 'durch Sale-Preise und Ihren Gutschein'
                      : voucherDisc > 0.005 ? 'durch Ihren Gutschein' : 'gegenüber dem regulären Preis');
    }
    set('#ckStickySave', saved >= 0.005 ? 'Sie sparen ' + euro(saved) : '');

    // item count
    var label = units + (units === 1 ? ' Artikel' : ' Artikel');
    set('#ckCount', label);
    set('#ckPos', items.length + (items.length === 1 ? ' Position' : ' Positionen'));
    var sInfo = $('.ck-stickybar__label'); if (sInfo) sInfo.textContent = 'Gesamt · ' + label;
    // header basket: badge = item count (shop header, outside this partial — skipped if absent)
    set('#ckHeadBadge', String(units));
    var head = $('#ckHeadCart'); if (head) head.setAttribute('aria-label', 'Warenkorb, ' + label);

    // set foot (as live): Set-Vorteil · Gesamtpreis Set (n Artikel); incomplete set: no saving, „Summe“
    $$('#ckItems .ck-set').forEach(function (s) {
      var reg = 0, now = 0;
      $$('.ck-item', s).forEach(function (it) { var l = lineOf(it); reg += l.was; now += l.line; });
      set_(s, '[data-set-save]', '−' + euro(reg - now));
      set_(s, '[data-set-total]', euro(now));
      var save = $('[data-set-save]', s); if (save) save.parentElement.hidden = reg - now < 0.005;
      set_(s, '[data-set-label]', s.classList.contains('is-broken') ? 'Summe' : 'Gesamtpreis Set');
      set_(s, '[data-set-count]', '(' + $$('.ck-item', s).length + ' Artikel)');
    });

    // free-shipping bar
    updateShip(payable);

    // dynamic accessory recommendations react to every cart change
    if (!skipXsell) refreshXsell();

    // white / tint alternation of the list: a set is ONE position (its products share its ground), undo notices don't count
    var pos = 0, list = $('#ckItems');
    if (list) Array.prototype.forEach.call(list.children, function (el) {
      if (el.hidden || !(el.classList.contains('ck-item') || el.classList.contains('ck-set'))) return;
      el.classList.toggle('is-alt', pos % 2 === 1); pos++;
    });

    updateEmpty(items);
  }

  function set(sel, txt) { var el = $(sel); if (el) el.textContent = txt; }
  function shipDay(iso, year) {   // „Di., 01.12.“ (+ year on the end date)
    var d = new Date(iso + 'T12:00:00'), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'][d.getDay()] + ', ' + p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' +
      (year ? '<span class="ck-ship-year">' + d.getFullYear() + '</span>' : '');   // the year drops where the line is too narrow (CSS)
  }
  function set_(root, sel, txt) { var el = $(sel, root); if (el) el.textContent = txt; }

  // Empty cart: once no line (and no pending undo) is left, the empty state replaces the layout.
  function updateEmpty(items) {
    var empty = $('#ckEmpty'); if (!empty) return;
    var isEmpty = !items.length && !$('#ckItems .ck-undo');
    var wasEmpty = !empty.hidden;
    empty.hidden = !isEmpty;
    [$('.ck-layout'), $('#ckStickyBar')].forEach(function (el) { if (el) el.hidden = isEmpty; });
    var xs = $('#ckXsell'); if (xs && isEmpty) xs.hidden = true;
    if (isEmpty && !wasEmpty) {
      announce('Ihr Warenkorb ist leer.');
      var a = document.activeElement;                 // the undo notice that had focus is gone → land on the heading
      if (!a || a === document.body || !a.isConnected) $('#ckEmptyTitle').focus({ preventScroll: true });
    }
  }

  // Image magnifier (user 2026-12-08: „we need a magnifier on the image“ … „a smart and creative solution“): a round chip on the
  // frame's top-right corner (in the markup; added here for lines built later) and the image itself open the photo large in a
  // dialog — ✕, Esc and the backdrop close it, focus returns to the chip. On pointer devices, resting on a thumbnail shows a
  // peek card beside it (no click needed to inspect).
  // Items added later (cross-sell) get it as well.
  var ZOOM_ICON = '<svg aria-hidden="true" data-icon="NAV-19-zoom" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/><path d="M11 8.5v5M8.5 11h5"/></svg>';
  var ZOOM_X = '<svg aria-hidden="true" data-icon="NAV-03-schliessen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  var zoomDlg;
  function zoomDialog() {
    if (zoomDlg) return zoomDlg;
    zoomDlg = document.createElement('dialog');
    zoomDlg.className = 'ck-zoom';
    zoomDlg.innerHTML = '<button type="button" class="ck-zoom__x" aria-label="Schließen">' + ZOOM_X + '</button>' +   // no title bar (user): picture + close only
      '<div class="ck-zoom__bd"><img class="ck-zoom__img" alt=""></div>';
    document.body.appendChild(zoomDlg);
    zoomDlg.addEventListener('click', function (e) { if (e.target === zoomDlg || e.target.closest('.ck-zoom__x')) zoomDlg.close(); });
    return zoomDlg;
  }
  function zoomButton(alt) {
    return '<button type="button" class="ck-item__zoom" aria-label="Bild vergrößern: ' + String(alt || 'Artikel').replace(/"/g, '&quot;') + '">' +
      ZOOM_ICON + '</button>';
  }
  function decorateZoom(scope) {
    $$('.ck-item__media', scope).forEach(function (m) {
      var img = $('img', m), item = m.closest('.ck-item');
      if (!img || m.hasAttribute('data-zoom')) return;
      if (!item || !$('.ck-cfg', item) || m.classList.contains('ck-set__media')) return;   // only customizable products (they carry a configuration), set products included; plain items, accessories and the set photo need no closer look
      m.setAttribute('data-zoom', '');
      if (!m.parentElement.classList.contains('ck-item__pic')) {   // a line without the wrapper: add it with the button
        var pic = document.createElement('div');
        pic.className = 'ck-item__pic';
        m.parentNode.insertBefore(pic, m);
        pic.appendChild(m);
        pic.insertAdjacentHTML('beforeend', zoomButton(img.alt));
      }
    });
  }
  function openZoom(m, from) {
    hidePeek();
    var img = $('img', m), d = zoomDialog(), big = $('.ck-zoom__img', d);
    var item = m.closest('.ck-item'), name = item && $('.ck-item__name', item);
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    d.setAttribute('aria-label', (name ? name.textContent : img.alt).replace(/\s+/g, ' ').trim());   // the product name, read out only
    d.onclose = function () { if (from && from.isConnected) from.focus(); };
    d.showModal();
    d.focus();
  }
  var peek, peekT;
  function peekEl() {
    if (!peek) {
      peek = document.createElement('div');
      peek.className = 'ck-peek';
      peek.setAttribute('aria-hidden', 'true');
      peek.innerHTML = '<img alt=""><p class="ck-peek__hint">' + ZOOM_ICON + 'Klicken zum Vergrößern</p>';
      document.body.appendChild(peek);
    }
    return peek;
  }
  function showPeek(m) {
    var p = peekEl(), img = $('img', m), r = m.getBoundingClientRect();
    $('img', p).src = img.currentSrc || img.src;
    var w = p.offsetWidth, h = p.offsetHeight, left = r.right + 16, onLeft = false;
    if (left + w > window.innerWidth - 12) { left = r.left - 16 - w; onLeft = true; }
    p.style.left = Math.max(12, left) + 'px';
    p.style.top = Math.max(12, Math.min(r.top + r.height / 2 - h / 2, window.innerHeight - h - 12)) + 'px';
    p.classList.toggle('is-left', onLeft);
    p.classList.add('is-on');
  }
  function hidePeek() { clearTimeout(peekT); if (peek) peek.classList.remove('is-on'); }
  if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointerover', function (e) {
      var m = e.target.closest && e.target.closest('.ck-item__media[data-zoom]');
      if (!m || (e.relatedTarget && m.contains(e.relatedTarget))) return;
      clearTimeout(peekT);
      peekT = setTimeout(function () { showPeek(m); }, 250);   // a short rest, so passing over a thumbnail never flashes it
    });
    document.addEventListener('pointerout', function (e) {
      var m = e.target.closest && e.target.closest('.ck-item__media[data-zoom]');
      if (m && !(e.relatedTarget && m.contains(e.relatedTarget))) hidePeek();
    });
    window.addEventListener('scroll', hidePeek, { passive: true });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.ck-item__zoom, .ck-item__media[data-zoom]');
    if (!t) return;
    var pic = t.closest('.ck-item__pic');
    e.preventDefault();
    openZoom(pic ? $('.ck-item__media', pic) : t, pic ? $('.ck-item__zoom', pic) : null);
  });
  decorateZoom(document);
  new MutationObserver(function () { decorateZoom(document); }).observe(document.body, { childList: true, subtree: true });

  // Free shipping: every .ck-shipbar (the side cart's bar under the title + the order summary's card) shows the same state —
  // one sentence "status · detail", the bottom edge fills with the order value (--share); reached: badge on the truck, the saving.
  function updateShip(total) {
    var reached = total >= FREE_SHIP;
    var share = reached ? 1 : Math.max(0.06, total / FREE_SHIP);
    $$('.ck-shipbar').forEach(function (bar) {
      bar.classList.toggle('is-reached', reached);
      bar.style.setProperty('--share', share.toFixed(4));
      $('.ck-shipbar__t', bar).innerHTML = reached
        ? '<span class="ck-shipbar__l1"><b>Gratis Versand</b><span class="ck-shipbar__full"> nach Deutschland &amp; Österreich</span><span class="ck-shipbar__short"> (DE + AT)</span></span><span class="ck-shipbar__l2">Sie sparen <b>' + euro(SHIP_COST) + '</b></span><span class="ck-shipbar__was"><span class="ck-sr">statt </span><s>' + euro(SHIP_COST) + '</s></span>'
        : '<span class="ck-shipbar__l1">Noch <b>' + euro(FREE_SHIP - total) + '</b> bis zum Gratisversand</span><span class="ck-shipbar__l2">ab ' + FREE_SHIP + ' € · DE + AT</span>';
      $('.ck-shipbar__goal', bar).textContent = '';
      fitShip(bar);
    });
  }
  // phones, narrow bars („(DE + AT)“), reached: one line with the struck shipping price when status and price fit side by side
  var shipPhone = window.matchMedia('(max-width: 47.99rem)');
  function fitShip(bar) {
    var t = $('.ck-shipbar__t', bar), s = $('.ck-shipbar__short', bar);
    bar.classList.remove('is-one-line');
    if (!shipPhone.matches || !t || !s || !bar.classList.contains('is-reached') || !t.clientWidth || getComputedStyle(s).display === 'none') return;
    bar.classList.add('is-one-line');
    if (t.scrollWidth > t.clientWidth + 0.5) bar.classList.remove('is-one-line');
  }
  if (window.ResizeObserver) {   // re-check when a bar changes width (rotation, drawer opened) and once the web font is in
    var shipRO = new ResizeObserver(function (es) { es.forEach(function (e) { fitShip(e.target); }); });
    $$('.ck-shipbar').forEach(function (b) { shipRO.observe(b); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { $$('.ck-shipbar').forEach(fitShip); });

  // ---- Quantity + remove (per item, so dynamically added items work too) --
  function wireItem(it) {
    var input = $('.ck-qty input', it);
    var dec = $('[data-dec]', it), inc = $('[data-inc]', it);
    var itemName = (($('.ck-item__name', it) || {}).textContent || 'Artikel').trim();
    if (input && dec && inc) {
      // "−" at 1 removes the line (with undo) instead of being disabled; its name says so
      var label = function (q) { dec.setAttribute('aria-label', q <= 1 ? itemName + ' entfernen' : 'Menge verringern: ' + itemName); };
      inc.setAttribute('aria-label', 'Menge erhöhen: ' + itemName);   // unique names (WCAG 2.4.6) — several steppers per page
      input.setAttribute('aria-label', 'Menge: ' + itemName);
      var sync = function () {
        var q = Math.max(1, Math.min(99, parseInt(input.value, 10) || 1));
        input.value = q; it.dataset.qty = q;
        label(q);
        recalc();
      };
      dec.addEventListener('click', function () {
        var q = parseInt(input.value, 10) || 1;
        if (q <= 1) { var r = $('.ck-remove', it); if (r) r.click(); return; }
        input.value = q - 1; sync();
      });
      inc.addEventListener('click', function () { input.value = (parseInt(input.value, 10) || 1) + 1; sync(); });
      input.addEventListener('input', function () { if (input.value.trim() !== '0') sync(); });
      input.addEventListener('change', function () {            // "0" confirmed → remove
        if (input.value.trim() === '0') { input.value = 1; var r = $('.ck-remove', it); if (r) r.click(); }
      });
      // initial normalize WITHOUT recalc (init + dynamic add call recalc themselves)
      var q0 = Math.max(1, Math.min(99, parseInt(input.value, 10) || 1));
      input.value = q0; it.dataset.qty = q0; label(q0);
    }
    // icon-only buttons: a unique name per line ("VDM10 … entfernen"), not five identical "Entfernen"
    var nm = function (sel, verb) { var b = $(sel, it); if (b) b.setAttribute('aria-label', itemName + ' ' + verb); };
    nm('.ck-remove', 'entfernen');
    nm('.ck-edit', 'ändern');
    var cfgBtn = $('.ck-cfg-toggle', it);
    if (cfgBtn) cfgBtn.setAttribute('aria-label', 'Konfiguration ansehen: ' + itemName);
    var rm = $('.ck-remove', it);
    if (rm) {
      rm.addEventListener('click', function () {
        var hadFocus = it.contains(document.activeElement);
        it.style.height = it.offsetHeight + 'px';   // fixed start height → can animate to 0
        void it.offsetHeight;
        it.classList.add('is-removing');
        setTimeout(function () { showUndo(it, hadFocus); }, 420);
      });
    }
    // Edit (pencil) on customizable items → the product / configurator page
    var ed = $('.ck-edit', it);
    if (ed) {
      ed.addEventListener('click', function () {
        var link = $('.ck-item__name a', it), href = link && link.getAttribute('href');
        if (href && href !== '#') window.location.href = href;
        else toast('Im Prototyp nicht verbunden', 'Für diesen Artikel ist noch keine Produktseite hinterlegt.');
      });
    }
  }
  // Removed line → an inline "entfernt · Rückgängig" notice takes its place. The
  // line is kept detached (listeners intact) and only discarded when the notice
  // runs out (8 s, paused on hover/focus) or is closed.
  var UNDO_MS = 8000;
  function showUndo(it, hadFocus) {
    var name = ((it.classList.contains('ck-set') ? $('.ck-set__name', it) : $('.ck-item__name', it)) || {}).textContent;
    name = (name || 'Artikel').trim();
    var note = document.createElement('div');
    note.className = 'ck-undo';
    note.innerHTML =
      '<p class="ck-undo__msg"><b></b> wurde entfernt.</p>' +
      '<button type="button" class="ck-undo__btn">Rückgängig</button>' +
      '<button type="button" class="ck-undo__close" aria-label="Hinweis schließen"><svg aria-hidden="true" data-icon="NAV-03-schliessen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>' +
      '<span class="ck-undo__timer" aria-hidden="true" style="animation-duration:' + UNDO_MS + 'ms"></span>';
    $('b', note).textContent = name;
    it.replaceWith(note);
    recalc();
    announce(name + ' wurde entfernt. Rückgängig möglich.');

    var done = false;
    var commit = function () {                     // final: collapse the notice, drop the line
      if (done) return; done = true;
      note.style.height = note.offsetHeight + 'px';
      void note.offsetHeight;
      note.classList.add('is-closing');
      setTimeout(function () { note.remove(); recalc(); }, 320);   // recalc → empty state if this was the last line
    };
    $('.ck-undo__timer', note).addEventListener('animationend', commit);
    $('.ck-undo__close', note).addEventListener('click', commit);
    $('.ck-undo__btn', note).addEventListener('click', function () {
      if (done) return; done = true;
      it.classList.remove('is-removing', 'is-adding');
      it.style.height = '';
      note.replaceWith(it);
      void it.offsetWidth;
      it.classList.add('is-adding');               // same arrival flash as a new line
      recalc();
      announce(name + ' ist wieder im Warenkorb.');
      var link = $('.ck-set__name a', it) || $('.ck-item__name a', it);
      if (link) link.focus({ preventScroll: true });
    });
    if (hadFocus) $('.ck-undo__btn', note).focus({ preventScroll: true });   // the trash button is gone
  }

  // "Konfiguration ansehen" — one delegated handler for all configured items
  // Smooth disclosure for "Konfiguration ansehen" (cart lines + drawer rows). Animates the panel's real height,
  // its padding and the parent's row gap, so the content below glides instead of jumping. [hidden] stays the
  // closed state (not tabbable, correct for screen readers); a click mid-animation reverses from where it is.
  var DISCLOSE_MS = 280, DISCLOSE_EASE = 'cubic-bezier(.4,0,.2,1)';
  function disclose(panel, open, done) {
    var running = panel._anim;
    var from = running ? { height: panel.offsetHeight + 'px', opacity: getComputedStyle(panel).opacity } : null;
    if (running) { running.onfinish = null; running.cancel(); clearTimeout(panel._animT); panel._anim = null; }
    var calm = !panel.animate || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    panel.hidden = false;
    if (calm) { panel.hidden = !open; if (done) done(); return; }
    var gapHost = panel.parentElement;
    if (getComputedStyle(gapHost).display === 'contents') gapHost = gapHost.parentElement;   // phone layout
    var gap = parseFloat(getComputedStyle(gapHost).rowGap) || 0;
    var cs = getComputedStyle(panel);
    var shut = { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px',
                 marginTop: -gap + 'px', opacity: 0 };
    var full = { height: panel.offsetHeight + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom,
                 borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth, marginTop: '0px', opacity: 1 };
    var start = open ? shut : full, end = open ? full : shut;
    if (from) { start = Object.assign({}, start, from); }
    panel.style.overflow = 'hidden';
    panel.style.boxSizing = 'border-box';
    var a = panel.animate([start, end], { duration: DISCLOSE_MS, easing: DISCLOSE_EASE });
    var finished = false;
    var finish = function () {                       // idempotent: onfinish, or the safety timer if the browser throttles animations
      if (finished) return; finished = true;
      clearTimeout(panel._animT); a.onfinish = null; a.cancel(); panel._anim = null;
      panel.style.overflow = ''; panel.style.boxSizing = '';
      if (!open) panel.hidden = true;
      if (done) done();
    };
    panel._anim = a;
    a.onfinish = finish;
    panel._animT = setTimeout(finish, DISCLOSE_MS + 120);
  }
  function bindConfigToggles() {
    var list = $('#ckItems'); if (!list) return;
    list.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.ck-cfg-toggle'); if (!btn) return;
      var panel = document.getElementById(btn.getAttribute('aria-controls')); if (!panel) return;
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      disclose(panel, open);
    });
  }
  function bindItems() {
    $$('#ckItems .ck-item:not(.ck-set)').forEach(wireItem);
    $$('#ckItems .ck-set').forEach(function (s) {        // „Set entfernen“: the whole set leaves at once, with the same undo notice
      var rm = $('.ck-set__remove', s); if (!rm) return;
      rm.addEventListener('click', function () {
        var hadFocus = s.contains(document.activeElement);
        s.style.height = s.offsetHeight + 'px';
        void s.offsetHeight;
        s.classList.add('is-removing');
        setTimeout(function () { showUndo(s, hadFocus); }, 420);
      });
    });
  }

  // ---- Voucher ------------------------------------------------------------
  // phones: while a text field has focus the sticky „Zur Kasse“ bar steps aside — above the keyboard it would cover the field
  function bindTyping() {
    var isText = function (el) { return el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit)$/.test(el.type))); };
    document.addEventListener('focusin', function (e) { if (isText(e.target)) document.documentElement.classList.add('ck-typing'); });
    document.addEventListener('focusout', function () {
      setTimeout(function () { if (!isText(document.activeElement)) document.documentElement.classList.remove('ck-typing'); }, 0);
    });
  }
  function bindVoucher() {
    var wrap = $('#ckVoucher'), toggle = $('#ckVoucherToggle');
    if (!wrap) return;
    toggle.setAttribute('aria-expanded', 'false');
    // typing a code is secondary to the available voucher: the field opens via "Anderen Gutscheincode eingeben";
    // without an available voucher it shows straight away and the link goes
    var manual = $('#ckVoucherManual'), other = $('#ckVoucherOther');
    function setManual(open) {
      if (!manual) return;
      manual.hidden = !open;
      if (other) { other.hidden = open; other.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    }
    setManual(!$('#ckVoucherCard'));
    // phones: the keyboard covers the lower half of the screen, so the field (with its button and message) is scrolled into
    // the part left above it — also once the keyboard has finished opening (visualViewport resize); desktop keeps the page still
    function focusField() {
      var field = $('#ckVoucherInput');
      var phone = window.matchMedia('(max-width: 899px)').matches;
      field.focus({ preventScroll: !phone });
      if (!phone) return;
      var vv = window.visualViewport;
      var fit = function () {
        if (document.activeElement !== field) return;
        var r = (manual || field).getBoundingClientRect();
        var top = vv ? vv.offsetTop : 0, bottom = top + (vv ? vv.height : window.innerHeight);
        var pad = 16;
        if (r.bottom + pad > bottom) window.scrollBy(0, r.bottom + pad - bottom);
      };
      fit();
      setTimeout(fit, 350);
      if (vv) {
        vv.addEventListener('resize', fit);
        field.addEventListener('blur', function () { vv.removeEventListener('resize', fit); }, { once: true });
      }
    }
    if (other) other.addEventListener('click', function () {
      setManual(true);
      focusField();
    });
    toggle.addEventListener('click', function () {
      var open = wrap.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && manual && !manual.hidden) setTimeout(focusField, 60);   // ready to type
    });
    $('#ckVoucherInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); $('#ckVoucherApply').click(); }
    });
    $('#ckVoucherApply').addEventListener('click', function () {
      var field = $('#ckVoucherInput');
      var code = (field.value || '').trim().toUpperCase();
      var msg = $('#ckVoucherMsg');                           // role="status", always in the DOM
      var err = function (t) {
        msg.className = 'ck-voucher__msg is-err';
        msg.innerHTML = '<span class="ck-sr">Fehler: </span>' + t;
        field.setAttribute('aria-invalid', 'true');
      };
      field.setAttribute('aria-describedby', 'ckVoucherMsg');
      if (code === 'WILLKOMMEN10') {
        voucher = { code: code, pct: 0.10 };
        msg.className = 'ck-voucher__msg'; msg.textContent = '';   // the green ticket says it; screen readers hear it below
        field.removeAttribute('aria-invalid');
        showChip(code);
        announce('Gutschein ' + code + ' eingelöst, 10 % Rabatt.');
      } else if (!code) {
        err('Bitte einen Code eingeben.');
      } else {
        voucher = null;
        err('Code ungültig. Bitte prüfen Sie die Schreibweise.');
      }
      recalc();
    });
    // available ticket: one tap applies its code through the same path as a typed one (totals, drawer)
    var cardApply = $('#ckVoucherCard');
    if (cardApply) cardApply.addEventListener('click', function () {
      $('#ckVoucherInput').value = cardApply.dataset.code;
      $('#ckVoucherApply').click();
    });
    // applied code → the green ticket replaces toggle + panel; "Entfernen" restores the totals and returns to the field
    var applied = $('#ckVoucherApplied'), removeBtn = $('#ckVoucherRemove');
    function showChip(code, auto) {
      if (!applied) return;
      set('#ckVoucherChipCode', code);
      removeBtn.setAttribute('aria-label', 'Gutschein ' + code + ' entfernen');
      removeBtn.title = 'Gutschein ' + code + ' entfernen';  // mouse users: the corner ✕ says what it removes
      applied.hidden = false;
      wrap.classList.add('has-code');
      if (!auto) removeBtn.focus({ preventScroll: true });   // toggle and field just disappeared → focus stays in the voucher block
    }
    if (removeBtn) removeBtn.addEventListener('click', function () {
      var code = voucher ? voucher.code : '';
      voucher = null;
      applied.hidden = true;
      wrap.classList.remove('has-code');
      wrap.classList.add('is-open'); toggle.setAttribute('aria-expanded', 'true');   // back to the open panel with the available ticket
      var field = $('#ckVoucherInput'), msg = $('#ckVoucherMsg'), card = $('#ckVoucherCard');
      field.value = ''; field.removeAttribute('aria-invalid');
      msg.className = 'ck-voucher__msg'; msg.textContent = '';
      setManual(!card);                                      // the code field folds back behind its link
      recalc();
      announce('Gutschein ' + code + ' entfernt.');
      (card || field).focus({ preventScroll: true });
    });
    // vouchers the shop knows for this customer are applied automatically (user, 2026-12-16) — no tap needed; the green ticket
    // shows from the start, the totals include it from the first render (recalc runs after bindVoucher), ✕ still removes it
    if (cardApply) {
      voucher = { code: cardApply.dataset.code, pct: parseFloat(cardApply.dataset.pct) || 0 };
      $('#ckVoucherInput').value = voucher.code;
      showChip(voucher.code, true);
    }
  }

  // =========================================================================
  // Dynamic accessory recommendations — Phase 1 (category rules)
  // =========================================================================
  // Three layers: (1) relationship source = RULES (category → accessory keys),
  // (2) selection = getSuggestions() (pure), (3) refresh trigger = recalc()/add.
  // In the live shop RULES + the catalog come from WaWi/DB; here they are seeded
  // from the finder datasets and rendered from the hidden #ckXcatalog markup.

  // (1) Relationship source ------------------------------------------------
  // Cart category → ordered accessory keys (most relevant first), from the shop's Zubehör list (Liste_A).
  // The intercoms in the shop are IP systems; "zweidraht" is the category an intercom gets when it is
  // configured for 2-Draht (data-cat="sprechanlage zweidraht") — only then is the VDM10 2-Draht Verteiler relevant.
  var RULES = {
    sprechanlage: ['poe_switch4', 'montagewinkel', 'rfid_karte', 'patchkabel', 'rfid_leder'],
    zweidraht:    ['verteiler_vdm10'],
    innenstation: ['nt_ultra', 'poe_switch4', 'patchkabel'],
    briefkasten:  ['standfuss', 'zaun', 'reiniger', 'namensschild', 'hebelschloss']
  };
  // Category weight — higher categories are surfaced first when ranking ties.
  var CAT_WEIGHT = { sprechanlage: 3, zweidraht: 3, innenstation: 2, briefkasten: 2 };
  var XSELL_N = 5;                 // visible slots (fixed min/max)

  // Accessory master data, read once from the hidden catalog in the markup.
  // key → { key, sku, price, multi, fits, node }  (node = pristine card to clone)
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
        fits:  (card.dataset.fits || '').split(/[\s,]+/).filter(Boolean),   // models it fits; empty = all
        node:  card
      };
    });
  }

  // Accessory keys added via the strip this session (kept out of future suggestions).
  var addedKeys = {};

  // Cards whose quantity stepper the customer has ENGAGED (any interaction:
  // −/+, typing, arrow keys, focus), by accessory key → current quantity.
  // Engagement is sticky: once touched, the card stays engaged whatever the
  // value (raising then lowering back to 1 still counts). An engaged card keeps
  // its quantity across re-renders and stays in the strip even when the product
  // that made it relevant is removed (see refreshXsell). Cleared only by "Hinzu".
  var cardQtyState = {};
  function rememberQty(card) {
    if (!card || !card.dataset.key) return;
    cardQtyState[card.dataset.key] = cardQty(card);
  }

  // Snapshot the cart as plain data: categories present, line-item SKUs, product models (data-model,
  // matched against the accessories' data-fits) and accessory keys already in a configuration (data-included).
  function readCart() {
    var cats = [], skus = {}, models = {}, included = {}, items = $$('#ckItems .ck-item:not(.ck-set)');
    items.forEach(function (it) {
      // data-cat may list several categories (combo products), space/comma separated
      (it.dataset.cat || '').split(/[\s,]+/).forEach(function (c) {
        if (c && cats.indexOf(c) === -1) cats.push(c);
      });
      if (it.dataset.sku) skus[it.dataset.sku] = true;
      (it.dataset.model || '').split(/[\s,]+/).forEach(function (m) {
        if (m) models[m] = true;
      });
      (it.dataset.included || '').split(/[\s,]+/).forEach(function (k) {
        if (k) included[k] = true;
      });
    });
    return { cats: cats, skus: skus, models: models, included: included, count: items.length };
  }

  // (2) Selection algorithm — PURE: (cart snapshot, added set) → ordered keys.
  function getSuggestions(cart, added, N) {
    N = N || XSELL_N;
    added = added || {};
    // Nothing in the cart → nothing to match: return empty so renderXsell() hides
    // the block instead of showing arbitrary accessories under "Passendes Zubehör".
    if (!cart.cats.length) return [];

    function isExcluded(key) {
      var acc = ACCESSORIES[key];
      if (!acc) return true;                            // unknown key
      if (acc.fits.length && !acc.fits.some(function (m) { return cart.models[m]; })) return true;   // fits no product in the cart
      if (acc.multi) return false;                      // consumables always allowed
      if (cart.included[key]) return true;              // already bundled in a configuration
      if (acc.sku && cart.skus[acc.sku]) return true;   // already a line item in the cart
      if (added[key]) return true;                      // just added via the strip
      return false;
    }

    var ranked = [];
    function tryPush(key) {
      if (ranked.indexOf(key) === -1 && !isExcluded(key)) { ranked.push(key); return true; }
      return false;
    }

    // Build by ROUND-ROBIN across the cart's categories, so every category in
    // the cart is represented — a mixed cart (intercom + letterbox) must not
    // show only one category's accessories. Categories are visited by weight
    // (desc); within a category its RULES order is the priority. One pick per
    // category per round → e.g. 3 cats over 5 slots ≈ a 2-2-1 split.
    var cats = cart.cats.slice().sort(function (a, b) {
      return (CAT_WEIGHT[b] || 1) - (CAT_WEIGHT[a] || 1);
    });
    var progress = true;
    while (ranked.length < N && progress) {
      progress = false;
      for (var i = 0; i < cats.length && ranked.length < N; i++) {
        var keys = RULES[cats[i]] || [];
        for (var j = 0; j < keys.length; j++) {
          if (tryPush(keys[j])) { progress = true; break; }   // one pick per category per round
        }
      }
    }

    // STRICT RELEVANCE: no cross-category backfill. Only accessories of a
    // category that is in the cart qualify — if its product is removed, its
    // accessories drop out. Fewer than N cards is correct for a sparse cart.
    // (The single exception — cards the customer engaged — is in refreshXsell.)
    return ranked.slice(0, N);
  }

  // (3a) Render — build the visible strip from a key list; hide when empty.
  // animate=true staggers a fade/slide-in for the cards (used after an add,
  // NOT on every qty recalc so the strip doesn't flicker on unrelated changes).
  function renderXsell(keys, animate) {
    var scroll = $('#ckXsellScroll'), section = $('#ckXsell');
    if (!scroll || !section) return;
    scroll.innerHTML = '';
    keys.forEach(function (key, i) {
      var acc = ACCESSORIES[key];
      if (!acc) return;
      var card = acc.node.cloneNode(true);   // clone the pristine catalog card
      card.removeAttribute('hidden');
      var q = cardQtyState[key];             // restore an engaged card's quantity
      if (q) {
        var qi = $('.ck-xqty input', card);
        if (qi) qi.value = q;
        card.classList.add('is-qty-active'); // keep its stepper revealed
      }
      if (animate) {
        card.classList.add('is-entering');
        card.style.animationDelay = (i * 45) + 'ms';
      }
      scroll.appendChild(card);
    });
    var has = scroll.children.length > 0;
    section.hidden = !has;
    if (has) decorateXadd(scroll);
  }

  // (3b) Refresh trigger — recompute + re-render from the current cart.
  function refreshXsell(animate) {
    var cart = readCart();
    var keys = getSuggestions(cart, addedKeys, XSELL_N);   // relevant only
    // Exception to strict relevance: a card whose quantity the customer raised
    // stays, even if the product that made it relevant was removed — but not once no product is left.
    if (cart.count) Object.keys(cardQtyState).forEach(function (k) {
      var acc = ACCESSORIES[k];
      if (!acc) { delete cardQtyState[k]; return; }
      if (keys.indexOf(k) !== -1) return;
      if (!acc.multi && acc.sku && cart.skus[acc.sku]) { delete cardQtyState[k]; return; }  // now a cart line
      keys.push(k);
    });
    // Cap at N, dropping the lowest-ranked NON-engaged cards first.
    for (var i = keys.length - 1; keys.length > XSELL_N && i >= 0; i--) {
      if (!cardQtyState[keys[i]]) keys.splice(i, 1);
    }
    renderXsell(keys, animate);
  }

  // Current quantity chosen on a cross-sell card (clamped 1–99).
  function cardQty(card) {
    var i = $('.ck-xqty input', card);
    return i ? Math.max(1, Math.min(99, parseInt(i.value, 10) || 1)) : 1;
  }

  // Normalise a card's stepper: clamp 1–99, sync −/+ disabled, optional number pop.
  function clampXqty(card, bump) {
    var wrap = $('.ck-xqty', card); if (!wrap) return 1;
    var inp = $('input', wrap), dec = $('[data-dec]', wrap), inc = $('[data-inc]', wrap);
    var v = Math.max(1, Math.min(99, parseInt(inp.value, 10) || 1));
    inp.value = v;
    if (dec) dec.disabled = v <= 1;
    if (inc) inc.disabled = v >= 99;
    if (bump) { wrap.classList.remove('is-bump'); void wrap.offsetWidth; wrap.classList.add('is-bump'); }
    return v;
  }

  // Inner markup for a real cart line item created from an accessory.
  function itemMarkup(name, price, img, qty, sku, attrs, maker, url) {
    // variant attributes "Länge: 3 m; Farbe: Weiß" → one row each (field | value), same list as configured lines
    var rows = (attrs || '').split(';').filter(function (a) { return a.indexOf(':') > -1; }).map(function (a, n) {
      var i = a.indexOf(':');
      return '<div class="ck-live__row' + (n ? '' : ' ck-live__row--group') + '"><dt>' + a.slice(0, i).trim() + ':</dt><dd>' + a.slice(i + 1).trim() + '</dd></div>';
    }).join('');
    var stepSvgMinus = '<svg aria-hidden="true" data-icon="NAV-21-minus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h12"/></svg>';
    var stepSvgPlus  = '<svg aria-hidden="true" data-icon="NAV-22-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v12M6 12h12"/></svg>';
    return '' +
      '<div class="ck-item__pic"><div class="ck-item__media"><img src="' + img + '" alt="' + name + '"></div></div>' +   // accessory: not customizable → no magnifier
      '<div class="ck-item__main">' +
        '<div class="ck-item__head">' +
          '<h3 class="ck-item__name"><a href="' + (url || '#') + '">' + name + '</a></h3>' +
          '<div class="ck-item__pricebox">' +
            '<div class="ck-links">' +                       // actions on the whole product: name line, above the prices
              '<button type="button" class="ck-remove" aria-label="Entfernen">' + ICON_TRASH + '<span>Entfernen</span></button>' +
            '</div>' +
            '<dl class="ck-price">' +                        // as on the live cart: Stückpreis + Anzahl
            '<div class="ck-price__row"><dt>Stückpreis:</dt><dd class="ck-item__unit">' + euro(price) + '</dd></div>' +
            '<div class="ck-price__row"><dt>Anzahl:</dt><dd>' +
              '<div class="ck-qty" data-qty>' +             // accessories are non-configurable → keep the stepper
                '<button type="button" data-dec aria-label="Menge verringern">' + stepSvgMinus + '</button>' +
                '<input type="text" inputmode="numeric" value="' + qty + '" aria-label="Menge">' +
                '<button type="button" data-inc aria-label="Menge erhöhen">' + stepSvgPlus + '</button>' +
              '</div></dd></div>' +
          '</dl></div>' +
        '</div>' +
        '<dl class="ck-live">' +                           // entry data as on the live cart
          '<div class="ck-live__row"><dt>Artikelnummer:</dt><dd>' + (sku || '–') + '</dd></div>' +
          '<div class="ck-live__row"><dt>Hersteller:</dt><dd>' + (maker || 'Metzler') + '</dd></div>' + rows +
        '</dl>' +
        '<div class="ck-item__sum"><span class="ck-item__sum-price"><span class="ck-item__sum-label">Zwischensumme:</span><span class="ck-item__sum-val">' +
          '<span class="ck-item__total" data-line>' + euro(price * qty) + '</span></span></span></div>' +
      '</div>';
  }

  // Add an accessory to the cart as a real position (or bump qty if already there).
  // Updates totals immediately; the strip is refreshed by the caller's choreography.
  function addAccessoryToCart(sku, name, price, img, qty, attrs, maker, url) {
    var list = $('#ckItems');
    if (!list) return;
    lastAdded = sku || null;                         // the next side-cart open shows "hinzugefügt" for this line
    if (sku) { addedOrder = addedOrder.filter(function (s) { return s !== sku; }); addedOrder.push(sku); }   // side cart: latest first
    var existing = sku ? $('#ckItems .ck-item[data-sku="' + sku + '"]') : null;
    if (existing) {
      var inp = $('.ck-qty input', existing);
      var q = Math.min(99, (parseInt(existing.dataset.qty, 10) || 1) + qty);
      existing.dataset.qty = q; if (inp) inp.value = q;
      existing.classList.remove('is-adding');
      void existing.offsetWidth;                 // restart the highlight animation
      existing.classList.add('is-adding');
      recalc(true);
      return;
    }
    var el = document.createElement('article');
    el.className = 'ck-item is-adding';
    el.dataset.price = price.toFixed(2);
    el.dataset.qty = String(qty);
    if (sku) el.dataset.sku = sku;               // enables the "already in cart" exclusion
    el.innerHTML = itemMarkup(name, price, img, qty, sku, attrs, maker, url);
    list.appendChild(el);
    wireItem(el);
    recalc(true);
  }

  // Highlight the line just added (.is-adding flashes it) and bring it into
  // view only if it is off screen — the customer stays where they are otherwise.
  function revealLine(sku) {
    var line = sku ? $('#ckItems .ck-item[data-sku="' + sku + '"]') : null;
    if (!line) return;
    var r = line.getBoundingClientRect();
    if (r.bottom > 0 && r.top < window.innerHeight) return;
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    line.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }

  var ICON_CHECK = '<span class="ck-xadd__icon"><svg aria-hidden="true" data-icon="STA-01-haekchen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  // ---- Cross-sell add → accessible success state (added in place) --------
  // Set button label/aria on freshly rendered cards.
  function decorateXadd(scope) {
    $$('.ck-xadd', scope).forEach(function (btn) {
      var card = btn.closest('.ck-xcard');
      var name = (card && card.dataset.name || '').trim();
      btn.setAttribute('type', 'button');
      btn.setAttribute('aria-label', name ? (name + ' zum Warenkorb hinzufügen') : 'Zum Warenkorb hinzufügen');
    });
    // initialise each quantity stepper (group label + −/+ disabled state)
    $$('.ck-xqty', scope).forEach(function (wrap) {
      var cardName = ((wrap.closest('.ck-xcard') || {}).dataset || {}).name || '';
      wrap.setAttribute('role', 'group');
      wrap.setAttribute('aria-label', cardName ? 'Menge: ' + cardName : 'Menge');   // the group names the product …
      $$('[data-dec]', wrap).forEach(function (b) { b.setAttribute('aria-label', 'Menge verringern' + (cardName ? ': ' + cardName : '')); });
      $$('[data-inc]', wrap).forEach(function (b) { b.setAttribute('aria-label', 'Menge erhöhen' + (cardName ? ': ' + cardName : '')); });   // … and so does each control
      $$('input', wrap).forEach(function (i) { i.setAttribute('aria-label', 'Menge' + (cardName ? ': ' + cardName : '')); });
      clampXqty(wrap.closest('.ck-xcard'), false);
    });
  }

  // One delegated handler — survives re-renders of the strip.
  function bindXsell() {
    var scroll = $('#ckXsellScroll');
    if (!scroll) return;
    scroll.addEventListener('click', function (e) {
      if (!e.target.closest) return;

      // Quantity stepper on the card (− / +) — adjust without adding.
      var step = e.target.closest('.ck-xqty [data-dec], .ck-xqty [data-inc]');
      if (step) {
        if (step.disabled) return;
        var qcard = step.closest('.ck-xcard');
        var qin = $('.ck-xqty input', qcard);
        qin.value = (parseInt(qin.value, 10) || 1) + (step.hasAttribute('data-inc') ? 1 : -1);
        qcard.classList.add('is-qty-active');   // pin the stepper once used
        clampXqty(qcard, true);
        rememberQty(qcard);
        return;
      }

      var btn = e.target.closest('.ck-xadd');
      if (!btn || !scroll.contains(btn)) return;
      if (btn.classList.contains('is-added')) return;          // debounce repeat clicks

      var card  = btn.closest('.ck-xcard');
      var key   = card.dataset.key;
      var sku   = card.dataset.sku || '';
      var name  = (card.dataset.name || (($('.pcard__title', card) || {}).textContent || '')).trim();
      var price = parseFloat(card.dataset.price);
      var imgEl = $('.pcard__img', card);
      var img   = card.dataset.img || (imgEl ? imgEl.getAttribute('src') : '');
      var qty   = cardQty(card);
      delete cardQtyState[key];              // added → the card's choice is consumed

      btn.classList.add('is-added');
      card.classList.add('is-confirming');   // collapse the stepper → full-width confirmation
      btn.setAttribute('aria-disabled', 'true');
      btn.innerHTML = ICON_CHECK + '<span class="ck-xadd__label">Hinzugefügt</span>';
      var stripTop = scroll.getBoundingClientRect().top;
      addAccessoryToCart(sku, name, price, img, qty, card.dataset.attrs, card.dataset.maker, card.dataset.url);   // real line item + live totals
      var shift = scroll.getBoundingClientRect().top - stripTop;   // the new line lands above the strip → keep the strip under the pointer
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' });
      // Already on the cart page → no side cart: the card's ✓ "Hinzugefügt" is the confirmation,
      // the new line flashes in the list (.is-adding) and the totals update; the customer stays in the strip.
      announce(name + ' wurde zum Warenkorb hinzugefügt.');

      // Exclusion is now driven by the real cart line (SKU) — removing the item
      // re-enables the suggestion, so no separate "added" flag is kept.
      var acc = ACCESSORIES[key];
      var willLeave = !(acc && acc.multi);   // consumables stay recommendable
      var slot = Array.prototype.indexOf.call(scroll.children, card);
      var refresh = function () {
        // the clicked button is re-rendered away → keep keyboard focus in the strip
        var lost = !document.activeElement || document.activeElement === document.body || card.contains(document.activeElement);
        refreshXsell(true);
        if (!lost) return;
        var btns = $$('.ck-xadd', scroll);
        var next = btns[Math.min(slot, btns.length - 1)];
        if (next) next.focus({ preventScroll: true });
      };

      // Sequence: let the ✓ "Hinzugefügt" state read → the added card gracefully
      // leaves → the strip re-renders with the replacement fading in.
      setTimeout(function () {
        if (willLeave && card.isConnected) {
          card.classList.add('is-leaving');
          setTimeout(refresh, 380);
        } else {
          refresh();                         // consumable stays; just refresh
        }
      }, 600);
    });

    // Once the stepper is engaged (focus/tab/type), keep it visible.
    scroll.addEventListener('focusin', function (e) {
      var q = e.target.closest && e.target.closest('.ck-xqty');
      if (q) { q.closest('.ck-xcard').classList.add('is-qty-active'); rememberQty(q.closest('.ck-xcard')); }
    });

    // Stepper input: clamp on commit + arrow-key increments.
    scroll.addEventListener('change', function (e) {
      var inp = e.target.closest && e.target.closest('.ck-xqty input');
      if (inp) { clampXqty(inp.closest('.ck-xcard'), false); rememberQty(inp.closest('.ck-xcard')); }
    });
    scroll.addEventListener('keydown', function (e) {
      var inp = e.target.closest && e.target.closest('.ck-xqty input');
      if (!inp || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      inp.value = (parseInt(inp.value, 10) || 1) + (e.key === 'ArrowUp' ? 1 : -1);
      clampXqty(inp.closest('.ck-xcard'), true);
      rememberQty(inp.closest('.ck-xcard'));
    });
  }

  // visually-hidden polite live region (screen-reader feedback)
  // created at load (an empty region present before it is filled is announced reliably)
  var liveEl = document.createElement('div');
  liveEl.setAttribute('role', 'status');
  liveEl.className = 'ck-sr';
  document.body.appendChild(liveEl);
  function announce(msg) {
    liveEl.textContent = '';
    setTimeout(function () { liveEl.textContent = msg; }, 30);
  }

  // Kit toast (Alerts · Toast, variant Hinweis) for targets the prototype doesn't connect yet.
  // Stack fixed top right (.alert-stack), newest on top, closes itself after 5 s; it lives inside .ck-page for the
  // cart tokens and stays outside the drawer's inert set, so it can be read and closed while the drawer is open.
  var toastStack = null;
  var INFO_ICON = '<svg aria-hidden="true" data-icon="STA-04-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.8" /><path d="M12 11v5" /><circle cx="12" cy="7.9" r="0.9" fill="currentColor" stroke="none" /></svg>';
  var CLOSE_ICON = '<svg aria-hidden="true" data-icon="NAV-03-schliessen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg>';
  function toast(title, text) {
    if (!toastStack) {
      toastStack = document.createElement('div');
      toastStack.className = 'alert-stack ck-toasts';
      toastStack.setAttribute('aria-live', 'polite');
      ($('.ck-page') || document.body).appendChild(toastStack);
    }
    var t = document.createElement('div');
    t.className = 'alert alert-info';
    t.setAttribute('role', 'status');
    t.innerHTML = '<span class="alert__icon" aria-hidden="true">' + INFO_ICON + '</span>' +
      '<div class="alert__body"><p class="alert__title"></p>' + (text ? '<p class="alert__text"></p>' : '') + '</div>' +
      '<button class="alert__close" type="button" aria-label="Schließen">' + CLOSE_ICON + '</button>';
    $('.alert__title', t).textContent = title;
    if (text) $('.alert__text', t).textContent = text;
    var close = function () { clearTimeout(timer); if (t.isConnected) t.remove(); };
    var timer = setTimeout(close, 5000);
    $('.alert__close', t).addEventListener('click', close);
    toastStack.insertBefore(t, toastStack.firstChild);
  }

  // "Zur Kasse" (summary, drawer, phone bar) share one target: step 1 of the checkout prototype (same sample cart).
  // With CHECKOUT_URL empty they show the toast instead of jumping to "#".
  var CHECKOUT_URL = 'https://sabavafa.github.io/checkout/adresse.html';
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-ck-checkout]');
    if (!a) return;
    e.preventDefault();
    if (CHECKOUT_URL) window.location.href = CHECKOUT_URL;
    else toast('Im Prototyp nicht verbunden', 'Die Kasse ist im Prototyp noch nicht angebunden.');
  });
  // PayPal "Consent erteilen": the consent step belongs to the live PayPal integration
  $$('.ck-paypal').forEach(function (b) {
    b.addEventListener('click', function () {
      toast('Im Prototyp nicht verbunden', b.getAttribute('data-pp') === 'spaeter'
        ? 'Die Zahlung „Später bezahlen“ mit PayPal folgt im Live-Shop.'
        : 'Die Zahlung mit PayPal folgt im Live-Shop.');
    });
  });

  // ---- Mini-cart drawer ("Bestellübersicht") -----------------------------
  // Same data as the live shop's drawer: free-shipping notice (#ckShip, kept current by recalc) → every cart line,
  // the latest added first (then cart-list order) → Gesamtsumme / USt. / Versandkosten → Zur Kasse / Zum Warenkorb.
  // The list is rebuilt from the cart lines on every open, so it can't drift.
  var drawer = $('#ckDrawer');
  var CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var pendingReveal = null, miniSeq = 0;
  var lastAdded = null;   // SKU of the last add not yet seen in the side cart (set by addAccessoryToCart)
  var addedOrder = [];    // SKUs added on the cart page, oldest → newest (the side cart lists them first, newest on top)
  var miniAdded = null;   // SKU whose side-cart card shows „Gerade hinzugefügt“ in the open drawer
  var ADDED_ICON = '<svg aria-hidden="true" data-icon="STA-01-haekchen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function miniRow(it) {
    var nameEl = $('.ck-item__name a', it) || $('.ck-item__name', it);
    var img   = $('.ck-item__media img', it);
    var qty   = parseInt(it.dataset.qty, 10) || 1;
    var price = parseFloat(it.dataset.price);
    var was   = it.dataset.was ? parseFloat(it.dataset.was) : price;
    var cfg   = $('.ck-cfg', it), note = $('.ck-engrave-note', it);
    var extra = '';
    if (note) {                                      // empty engraving: same hint as on the cart line, above the dropdown
      var n = note.cloneNode(true); n.removeAttribute('role');
      extra += n.outerHTML;
    }
    if (cfg) {                                       // configured: collapsed breakdown, like the cart line
      var c = cfg.cloneNode(true), id = 'ckMiniCfg-' + (++miniSeq);
      c.id = id; c.hidden = true;
      var nm = nameEl ? nameEl.textContent.trim().replace(/\s+/g, ' ').replace(/"/g, '&quot;') : '';
      var edit = $('.ck-edit', it)                   // „Ändern“ like on the cart line (configurable products only); label hides in narrow rows (CSS)
        ? '<button type="button" class="ck-mini__edit" aria-label="Ändern: ' + nm + '">' + ICON_EDIT + '<span>Ändern</span></button>' : '';
      extra += '<div class="ck-mini__cfgrow"><button type="button" class="ck-mini__cfg-toggle" aria-expanded="false" aria-controls="' + id + '" aria-label="Konfiguration ansehen: ' + nm + '">Konfiguration ansehen' + CHEVRON + '</button>' + edit + '</div>' + c.outerHTML;
    }
    var isAdded = !!miniAdded && it.dataset.sku === miniAdded;
    return '<div class="ck-mini' + (isAdded ? ' is-added' : '') + '"' + (it.dataset.sku ? ' data-sku="' + it.dataset.sku + '"' : '') + '>' +
      (isAdded ? '<p class="ck-mini__added" id="ckMiniAdded">' + ADDED_ICON + 'Gerade hinzugefügt</p>' : '') +
      '<div class="ck-mini__media"><img src="' + (img ? img.getAttribute('src') : '') + '" alt=""></div>' +
      '<div class="ck-mini__main">' +
        '<p class="ck-mini__name">' + (nameEl ? nameEl.innerHTML : '') + '</p>' +
        '<p class="ck-mini__meta">Anzahl: ' + qty + '</p>' + extra +
        '<p class="ck-mini__price"><span>' + (cfg ? 'Preis wie konfiguriert' : 'Zwischensumme') + '</span>' +
          '<span><b>' + euro(price * qty) + '</b>' + (was > price + 0.001 ? '<del><span class="ck-sr">statt </span>' + euro(was * qty) + '</del>' : '') + '</span></p>' +
      '</div></div>';
  }

  // a set = one block, as in the cart: set photo, badge + set name, „Im Set enthalten“ with its products, Set-Vorteil + Gesamtpreis Set
  function miniSet(s) {
    var members = $$('.ck-item', s); if (!members.length) return '';
    var name = $('.ck-set__name a', s), broken = s.classList.contains('is-broken'), pct = s.dataset.setPct || '';
    var txt = function (sel) { var e = $(sel, s); return e ? e.textContent : ''; };
    var save = $('[data-set-save]', s);
    var img = $('.ck-set__media img', s);
    var label = (name ? name.textContent.trim().replace(/\s+/g, ' ') : 'Set').replace(/"/g, '&quot;');
    return '<div class="ck-mini-set" role="group" aria-label="' + label + '">' +
      '<div class="ck-mini-set__head"><div class="ck-mini__media">' + (img ? '<img src="' + img.getAttribute('src') + '" alt="">' : '') + '</div><div>' +
        (broken ? '' : '<p class="ck-mini-set__tags"><span class="ck-set__badge">−' + pct + ' % im Set</span></p>') +
        '<p class="ck-mini__name">' + (name ? name.innerHTML : '') + '</p></div></div>' +
      '<p class="ck-mini-set__cap">Im Set enthalten</p>' +
      '<div class="ck-mini-set__list">' + members.map(miniRow).join('') +
      '<dl class="ck-set__sums">' +
        (save && !save.parentElement.hidden ? '<div class="ck-set__row ck-set__save"><dt>Set-Vorteil <span class="ck-set__badge">−' + pct + ' %</span></dt><dd>' + save.textContent + '</dd></div>' : '') +
        '<div class="ck-set__row ck-set__grand"><dt><span>' + txt('[data-set-label]') + '</span> <span class="ck-set__count">' + txt('[data-set-count]') + '</span></dt>' +
        '<dd class="ck-item__total">' + txt('[data-set-total]') + '</dd></div></dl></div></div>';   // the totals close the set's block
  }

  // sku = a line just added on the cart page: its card says „Gerade hinzugefügt“ and is scrolled into view
  function openDrawer(sku) {
    if (!drawer) return;
    var items = $$('#ckItems .ck-item:not(.ck-set)');       // cart-list order (a set's products, not its wrapper) …
    var rank = function (it) { return addedOrder.indexOf(it.dataset.sku); };
    items = items.filter(function (it) { return rank(it) > -1; }).sort(function (a, b) { return rank(b) - rank(a); })
      .concat(items.filter(function (it) { return rank(it) === -1; }));   // … with the products added here first, latest on top
    miniAdded = sku || null;
    var sets = [];                                           // a set's products → one set block, where its first product stands
    var rows = items.map(function (it) {
      var s = it.closest('.ck-set'); if (!s) return miniRow(it);
      if (sets.indexOf(s) > -1) return ''; sets.push(s); return miniSet(s);
    });
    $('#ckDrawerList').innerHTML = items.length ? rows.join('')
      : '<p class="ck-drawer__empty">Ihr Warenkorb ist leer.</p>';
    drawer.classList.toggle('is-empty', !items.length);     // no totals / checkout for an empty cart
    var panel = $('.ck-drawer__panel', drawer);                 // read out once with the dialog name — no separate live announcement
    if (sku) panel.setAttribute('aria-describedby', 'ckMiniAdded'); else panel.removeAttribute('aria-describedby');
    set('#ckDrawerSub', $('#ckTotal').textContent);
    set('#ckDrawerVat', $('#ckVat').textContent);
    var free = $('#ckShipCost');
    set('#ckDrawerShipCost', free ? free.textContent : '0,00 €');
    set('#ckDrawerCount', $('#ckCount').textContent);        // "7 Artikel" — same count as the cart head
    var more = $('.ck-shipbar__more', drawer), xs = $('#ckXsell');   // „Zubehör ansehen“: only while free shipping is open and there are suggestions
    if (more) more.hidden = $('#ckShip').classList.contains('is-reached') || !xs || xs.hidden || !$('.ck-xcard', xs);
    $('.ck-drawer__body', drawer).scrollTop = 0;
    panel.scrollTop = 0;
    setTimeout(updateMore, 0);
    pendingReveal = sku || null;
    lastFocus = document.activeElement;            // return focus here on close
    // rows fade up one after another once the panel lands (CSS reads --i; capped, so a long cart never waits)
    $$('#ckDrawerList > .ck-mini, #ckDrawerList > .ck-mini-set', drawer).forEach(function (row, i) { row.style.setProperty('--i', Math.min(i, 6)); });
    drawer.setAttribute('aria-hidden', 'false');
    var head = $('#ckHeadCart'); if (head) head.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';      // locked on html, which keeps its scrollbar gutter → the page behind doesn't shift
    setInert(true);
    // the list was just rebuilt: it lays out in this frame, the glide starts in the next one — the motion's first frame
    // never pays for the rebuild
    void panel.offsetHeight;
    var opened = false;
    var start = function () {
      if (opened) return;
      opened = true;
      drawer.classList.add('is-open');
      panel.focus({ preventScroll: true });   // keyboard/screen-reader users land in the dialog — on the dialog, not the ✕ (kit)
    };
    requestAnimationFrame(function () { requestAnimationFrame(start); });
    setTimeout(start, 60);                                     // frames paused (background tab): open anyway
    // a just-added line is scrolled into view once the panel has landed — one motion at a time
    if (sku) onPanelIn(function () { revealMini(sku); });
  }
  // Runs fn once the panel's glide has finished (or after 520 ms: reduced motion has no transform transition).
  function onPanelIn(fn) {
    var panel = $('.ck-drawer__panel', drawer), done = false;
    var end = function (e) { if (e.target === panel && e.propertyName === 'transform') go(); };
    var go = function () { if (done) return; done = true; panel.removeEventListener('transitionend', end); fn(); };
    panel.addEventListener('transitionend', end);
    setTimeout(go, 520);
  }
  // The added line sits last in the list, usually below the fold: scroll whichever box scrolls (the list body, or the
  // whole panel on short screens) just far enough to show it, then tint it teal-50 for ~900 ms.
  function revealMini(sku) {
    var row = $('#ckDrawerList .ck-mini[data-sku="' + sku + '"]'); if (!row) return;
    var body = $('.ck-drawer__body', drawer), panel = $('.ck-drawer__panel', drawer);
    var box = body.scrollHeight > body.clientHeight + 1 ? body : panel;
    var r = row.getBoundingClientRect(), b = box.getBoundingClientRect();
    var below = r.bottom - b.bottom + 16, above = r.top - b.top - 16;
    var delta = below > 0 ? Math.min(below, above) : (above < 0 ? above : 0);
    if (delta) {
      var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.scrollTo({ top: box.scrollTop + delta, behavior: calm ? 'auto' : 'smooth' });
    }
    row.classList.add('is-new');
    setTimeout(function () { row.classList.remove('is-new'); updateMore(); }, 900);
  }
  // Scroll cue: fade the list's bottom edge while more items sit below it.
  function updateMore() {
    var b = $('.ck-drawer__body', drawer); if (!b) return;
    b.style.setProperty('--ck-sb', (b.offsetWidth - b.clientWidth) + 'px');   // scrollbar width → right inset stays 20px (CSS)
    b.classList.toggle('has-more', b.scrollTop + b.clientHeight < b.scrollHeight - 4);
    b.classList.toggle('is-short', b.scrollHeight <= b.clientHeight + 2);   // list doesn't fill the panel → divider under the last card
    b.classList.toggle('is-scrolled', b.scrollTop > 2);   // top shadow under the head once the list has moved
  }
  var lastFocus = null, focusBack = true;
  // aria-modal is only true if the page behind is really unreachable → make it inert while open
  var inerted = [];
  function setInert(on) {
    if (on) {
      $$('body > *').forEach(function (el) {
        if (el === drawer || el.contains(drawer) || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName) || el.inert) return;
        if (el === liveEl || el === toastStack) return;     // announcements and toasts must stay perceivable while it is open
        el.inert = true; inerted.push(el);
      });
    } else {
      inerted.forEach(function (el) { el.inert = false; });
      inerted = [];
    }
  }
  function closeDrawer() {
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    var head = $('#ckHeadCart'); if (head) head.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    setInert(false);                                         // before focus moves back to the page
    // the added line: replay its highlight now that it can be seen, and land focus on it
    var line = pendingReveal ? $('#ckItems .ck-item[data-sku="' + pendingReveal + '"]') : null;
    pendingReveal = null;
    if (line) {
      line.classList.remove('is-adding');
      void line.offsetWidth;
      line.classList.add('is-adding');
      revealLine(line.dataset.sku);
    }
    // opened by tap / click (not keyboard): no focus to restore → leave none behind (a focused basket shows its square)
    if (!focusBack) {
      focusBack = true;
      if (drawer.contains(document.activeElement)) document.activeElement.blur();
      return;
    }
    // the triggering card may have been re-rendered meanwhile → fall back to the added line
    var target = lastFocus && lastFocus.isConnected && lastFocus !== document.body ? lastFocus
               : $('.ck-item__name a', line || $('#ckItems .ck-item:last-of-type'));
    if (target && target.focus) target.focus({ preventScroll: true });
  }
  if (drawer) {
    $$('[data-drawer-close]', drawer).forEach(function (el) { el.addEventListener('click', closeDrawer); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    drawer.addEventListener('click', function (e) {          // „Ändern“ inside the drawer = the cart line's „Ändern“ (configurator)
      var ed = e.target.closest && e.target.closest('.ck-mini__edit'); if (!ed) return;
      var row = ed.closest('.ck-mini'), it = row && row.dataset.sku && $('#ckItems .ck-item[data-sku="' + row.dataset.sku + '"]');
      var btn = it && $('.ck-edit', it); if (btn) btn.click();
    });
    drawer.addEventListener('click', function (e) {          // "Konfiguration ansehen" inside the drawer
      var btn = e.target.closest && e.target.closest('.ck-mini__cfg-toggle'); if (!btn) return;
      var panel = document.getElementById(btn.getAttribute('aria-controls')); if (!panel) return;
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      disclose(panel, open, updateMore);                     // scroll cue re-checked once the list has resized
    });
    $('.ck-drawer__body', drawer).addEventListener('scroll', updateMore, { passive: true });
    var more = $('.ck-shipbar__more', drawer);               // „Zubehör ansehen“: close the side cart, then go to the suggestions
    if (more) more.addEventListener('click', function (e) {
      e.preventDefault();
      closeDrawer();
      var xs = $('#ckXsell'); if (!xs) return;
      var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(function () { xs.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); }, 320);   // after the panel has left
    });
    var headCart = $('#ckHeadCart');                         // header basket opens the same drawer
    if (headCart) headCart.setAttribute('aria-expanded', 'false');
    if (headCart) headCart.addEventListener('click', function (e) {
      e.preventDefault();
      // after an add on the cart page the first open marks that card „Gerade hinzugefügt“ and scrolls to it
      // (once; skipped if the line was removed meanwhile). The page line already flashed on add → no replay on close.
      var sku = lastAdded && $('#ckItems .ck-item[data-sku="' + lastAdded + '"]') ? lastAdded : null;
      lastAdded = null;
      openDrawer(sku);
      pendingReveal = null;
      lastFocus = headCart;                                  // focus returns to the basket on close …
      focusBack = e.detail === 0;                            // … after a keyboard open only (Enter/Space: click.detail 0)
    });
    window.addEventListener('resize', function () { if (drawer.classList.contains('is-open')) updateMore(); });
  }

  // ---- Mobile sticky bar (visible from the first view) ---------------------
  function bindSticky() {
    var bar = $('#ckStickyBar'); if (!bar) return;
    // hidden while the summary's own "Zur Kasse" is on screen (no duplicate CTA)
    var ctaVisible = false, cta = $('.ck-checkout');
    if (cta && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { ctaVisible = en[0].isIntersecting; onScroll(); }).observe(cta);
    }
    var onScroll = function () {
      var show = !$('#cartFilled').hidden && window.innerWidth < 900 && !ctaVisible;
      bar.classList.toggle('is-visible', show);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  // ---- "Weiter einkaufen" (from 900px): starts in the page head, glides down with the scroll and docks just above the
  // sticky summary box — always visible, never under the site header. Distances come from CSS (--ck-cont-gap → --ck-cont-gap-stuck).
  function bindContinue() {
    var aside = $('.ck-aside'), link = $('.ck-continue--aside'); if (!aside || !link) return;
    var mq = window.matchMedia('(min-width: 900px)'), ticking = false;
    function update() {
      ticking = false;
      if (!mq.matches) { aside.style.removeProperty('--ck-cont-shift'); return; }
      // short cart: the summary is as tall as the layout → it can't stick → no glide, the link stays in the head
      var layout = aside.parentElement;
      if (layout && aside.offsetHeight >= layout.clientHeight - 1) { aside.style.setProperty('--ck-cont-shift', '0px'); return; }
      var cs = getComputedStyle(aside), top = parseFloat(cs.top) || 0;
      var gap = parseFloat(cs.getPropertyValue('--ck-cont-gap')) || 0, docked = parseFloat(cs.getPropertyValue('--ck-cont-gap-stuck')) || 0;
      var shift = Math.min(Math.max(top - docked + gap - aside.getBoundingClientRect().top, 0), gap - docked);
      aside.style.setProperty('--ck-cont-shift', shift.toFixed(1) + 'px');
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  // ---- init ---------------------------------------------------------------
  loadCatalog();                 // must run before the first recalc()/refreshXsell()
  bindItems(); bindConfigToggles(); bindVoucher(); bindTyping(); bindXsell(); bindSticky(); bindContinue();
  recalc();                      // computes totals AND renders the first suggestions
})();
