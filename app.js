/* SANNA — demo storefront. Front-end only: cart and orders live in localStorage. */
(function () {
  'use strict';

  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var countEl = document.getElementById('cartCount');

  var CART_KEY = 'sanna.cart.v1';
  var ORDERS_KEY = 'sanna.orders.v1';
  var BUYER_KEY = 'sanna.buyer.v1';
  var PROMO_KEY = 'sanna.promo.v1';
  var SHIP_KEY = 'sanna.ship.v1';

  /* ---------------- helpers ---------------- */
  function round2(n) { return Math.round(n * 100) / 100; }
  function money(n) {
    var v = round2(n);
    return '$' + (v % 1 === 0 ? String(v) : v.toFixed(2));
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  /* ---------------- state ---------------- */
  var cart = read(CART_KEY, []);
  if (!Array.isArray(cart)) cart = [];
  var promo = read(PROMO_KEY, null);
  var ship = read(SHIP_KEY, 'standard');
  var pdpSel = null;
  var toastTimer = null;

  function saveCart() { write(CART_KEY, cart); syncBadge(); }
  function syncBadge() {
    var n = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    if (!countEl) return;
    countEl.textContent = n;
    countEl.classList.add('bump');
    setTimeout(function () { countEl.classList.remove('bump'); }, 260);
  }
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  function product(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  function defaultOpts(p) {
    var o = {};
    p.options.forEach(function (opt) { o[opt.name] = opt.values[0].label; });
    return o;
  }
  function unitPrice(p, opts) {
    var price = p.price;
    p.options.forEach(function (opt) {
      opt.values.forEach(function (v) {
        if (v.label === opts[opt.name] && v.delta) price += v.delta;
      });
    });
    return round2(price);
  }
  function keyFor(id, opts) {
    return id + '|' + Object.keys(opts).sort().map(function (k) { return k + ':' + opts[k]; }).join(',');
  }
  function addToCart(p, opts, qty) {
    var key = keyFor(p.id, opts);
    var line = cart.filter(function (i) { return i.key === key; })[0];
    if (line) {
      line.qty = Math.min(line.qty + qty, 12);
    } else {
      cart.push({ key: key, id: p.id, opts: opts, qty: Math.min(qty, 12), unit: unitPrice(p, opts) });
    }
    saveCart();
    var bits = [p.name].concat(Object.keys(opts).map(function (k) { return opts[k]; }));
    toast(bits.join(' · ') + ' added to bag');
  }
  function setQty(key, qty) {
    cart.forEach(function (i) { if (i.key === key) i.qty = Math.max(1, Math.min(12, qty)); });
    saveCart();
    if (location.hash.indexOf('#/cart') === 0) render();
  }
  function removeItem(key) {
    var removed = cart.filter(function (i) { return i.key === key; })[0];
    cart = cart.filter(function (i) { return i.key !== key; });
    saveCart();
    render();
    if (removed) toast(product(removed.id).name + ' removed');
  }

  function totals() {
    var sub = cart.reduce(function (s, i) { return s + i.unit * i.qty; }, 0);
    var disc = promo && BRAND.promos[promo] ? round2(sub * BRAND.promos[promo]) : 0;
    var shipCost = 0;
    if (cart.length) {
      if (ship === 'express') shipCost = BRAND.expressShip;
      else shipCost = sub - disc >= BRAND.freeShipAt ? 0 : BRAND.standardShip;
    }
    return {
      sub: round2(sub),
      disc: disc,
      shipCost: round2(shipCost),
      total: round2(Math.max(0, sub - disc + shipCost)),
      count: cart.reduce(function (s, i) { return s + i.qty; }, 0)
    };
  }
  function shipLabel() {
    return ship === 'express' ? 'Express · 1–2 days' : 'Standard · 3–5 days';
  }

  /* ---------------- shared markup ---------------- */
  function card(p, i) {
    var dots = '';
    if (p.options[0] && p.options[0].type === 'swatch') {
      dots = '<div class="card__swatches" aria-hidden="true">' + p.options[0].values.map(function (v) {
        return '<span class="swatchdot" style="background:' + v.hex + '"></span>';
      }).join('') + '</div>';
    }
    var flag = p.stock <= 7 ? '<span class="card__flag">Low stock</span>' : '';
    return '<article class="card rise" style="animation-delay:' + (i * 45) + 'ms">' +
      '<div class="card__wrap">' +
        '<a class="card__media" href="#/p/' + p.slug + '" aria-label="' + esc(p.name) + '">' +
          '<img src="' + p.img + '" alt="' + esc(p.name) + ' in ' + esc(p.options[0].values[0].label) + '" loading="' + (i > 1 ? 'lazy' : 'eager') + '" decoding="async">' +
          flag +
        '</a>' +
        '<button class="card__add" data-act="quickadd" data-id="' + p.id + '" aria-label="Add ' + esc(p.name) + ' to bag">+</button>' +
      '</div>' +
      '<div class="card__body"><a class="card__name" href="#/p/' + p.slug + '">' + esc(p.name) + '</a>' +
        '<span class="card__price">' + money(p.price) + '</span></div>' +
      '<div><div class="card__meta">' + esc(p.options.map(function (o) {
        return o.values.length + ' ' + o.name.toLowerCase() + (o.values.length > 1 ? 's' : '');
      }).join(' · ')) + '</div>' + dots + '</div>' +
    '</article>';
  }

  function ticker() {
    var items = [
      'Free shipping over ' + money(BRAND.freeShipAt),
      'Hand-thrown in small batches',
      '30-day returns',
      'Every piece one of a kind'
    ];
    var run = items.concat(items).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    return '<div class="ticker"><div class="ticker__track" aria-hidden="true">' + run + '</div></div>';
  }

  /* ---------------- views ---------------- */
  function viewHome() {
    var featured = PRODUCTS.slice(0, 6);
    return '' +
    '<section class="hero">' +
      '<div class="hero__media">' +
        '<img class="hero__img" src="' + LIFESTYLE + '" alt="Three handmade stoneware vessels on a warm plaster shelf" fetchpriority="high">' +
        '<div class="hero__veil"></div>' +
      '</div>' +
      '<div class="hero__body">' +
        '<p class="micro hero__eyebrow">Winter drop · 12 new pieces</p>' +
        '<h1>Made to<br>be <em>held.</em></h1>' +
        '<p class="hero__sub">Hand-thrown stoneware for the everyday table. Small batches, quiet glazes, no two pieces the same.</p>' +
        '<div class="hero__cta">' +
          '<a class="btn btn--light" href="#/shop">Shop the collection</a>' +
          '<a class="btn btn--outline" href="#/studio">Inside the studio</a>' +
        '</div>' +
      '</div>' +
    '</section>' +
    ticker() +
    '<section class="section">' +
      '<div class="wrap">' +
        '<div class="section__head">' +
          '<div><span class="micro">The collection</span><h2>Pieces we keep<br>reaching for</h2></div>' +
          '<a class="section__link" href="#/shop">All pieces</a>' +
        '</div>' +
        '<div class="grid">' + featured.map(card).join('') + '</div>' +
      '</div>' +
    '</section>' +
    '<section class="section section--tight">' +
      '<div class="wrap">' +
        '<div class="split">' +
          '<div class="split__img"><img src="' + STORY_IMG + '" alt="A vessel on the wheel in the studio" loading="lazy"></div>' +
          '<div>' +
            '<span class="micro">The studio</span>' +
            '<h2>Two wheels, one kiln, and a very patient drying shelf.</h2>' +
            '<p>Every piece starts as a ball of grogged stoneware and ends up somewhere on your table. We throw in runs of twenty-four, glaze on Thursdays, and fire once a fortnight.</p>' +
            '<p>Nothing here is slip-cast or imported. If a piece warps in the kiln, it stays in the studio as a second — it does not get sold to you as a first.</p>' +
            '<a class="section__link split__link" href="#/studio">Read the studio note</a>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +
    '<section class="section section--tight">' +
      '<div class="wrap">' +
        '<div class="notes">' +
          '<div class="note"><span class="note__n">01</span><h3>Thrown, not cast</h3><p>Each piece carries the rings of the wheel. Slight variation is the point, not a defect.</p></div>' +
          '<div class="note"><span class="note__n">02</span><h3>Food-safe glazes</h3><p>Mixed in the studio and tested on every batch. Dishwasher safe unless noted.</p></div>' +
          '<div class="note"><span class="note__n">03</span><h3>Packed by hand</h3><p>Double-boxed with paper pulp. If it arrives broken, we throw a replacement.</p></div>' +
        '</div>' +
      '</div>' +
    '</section>' +
    '<section class="section section--tight">' +
      '<div class="wrap">' +
        '<div class="signup">' +
          '<h2>First look at each firing.</h2>' +
          '<p>One short note every few weeks: what came out of the kiln, what sold out, what is next.</p>' +
          '<form data-newsletter novalidate>' +
            '<input type="email" name="email" placeholder="you@studio.com" aria-label="Email address" required>' +
            '<button class="btn" type="submit">Subscribe</button>' +
          '</form>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function viewShop(params) {
    var cat = params.get('c');
    var cats = ['All'].concat(PRODUCTS.map(function (p) { return p.category; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
    var list = cat && cat !== 'All' ? PRODUCTS.filter(function (p) { return p.category === cat; }) : PRODUCTS;
    return '' +
    '<div class="wrap">' +
      '<div class="page-head">' +
        '<h1>The collection</h1>' +
        '<p>Six shapes we make all year, thrown in small runs. Prices include the glaze — sizes add a little more clay, a little more time.</p>' +
      '</div>' +
      '<div class="filters" role="tablist" aria-label="Filter by category">' +
        cats.map(function (c) {
          var active = (!cat && c === 'All') || cat === c;
          return '<a class="chip" role="tab" aria-current="' + (active ? 'true' : 'false') + '" href="#/shop' + (c === 'All' ? '' : '?c=' + encodeURIComponent(c)) + '">' + esc(c) + '</a>';
        }).join('') +
      '</div>' +
      '<section class="section section--tight">' +
        '<div class="grid">' + list.map(card).join('') + '</div>' +
      '</section>' +
    '</div>';
  }

  function viewProduct(slug) {
    var p = PRODUCTS.filter(function (x) { return x.slug === slug; })[0];
    if (!p) return viewNotFound();
    if (!pdpSel || pdpSel.id !== p.id) pdpSel = { id: p.id, opts: defaultOpts(p), img: 0 };
    var opts = pdpSel.opts;
    var price = unitPrice(p, opts);
    var gallery = [p.img, LIFE];

    var optBlocks = p.options.map(function (opt) {
      var btns = opt.values.map(function (v) {
        var on = opts[opt.name] === v.label;
        var dot = opt.type === 'swatch' ? '<span class="dot" style="background:' + v.hex + '"></span>' : '';
        return '<button class="optbtn" data-act="opt" data-opt="' + esc(opt.name) + '" data-val="' + esc(v.label) + '" aria-pressed="' + on + '">' +
          dot + esc(v.label) + '</button>';
      }).join('');
      return '<div class="opt"><div class="opt__label"><span>' + esc(opt.name) + '</span><em>' + esc(opts[opt.name]) + '</em></div>' +
        '<div class="opts">' + btns + '</div></div>';
    }).join('');

    return '' +
    '<div class="wrap pdp">' +
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="#/shop">Shop</a><span>/</span><a href="#/shop?c=' + encodeURIComponent(p.category) + '">' + esc(p.category) + '</a><span>/</span><span>' + esc(p.name) + '</span></nav>' +
      '<div class="pdp__grid">' +
        '<div class="pdp__gallery">' +
          '<div class="pdp__main"><img id="pdpMain" src="' + gallery[0] + '" alt="' + esc(p.name) + '"></div>' +
          '<div class="pdp__thumbs">' +
            gallery.map(function (src, i) {
              return '<button class="pdp__thumb" data-act="thumb" data-i="' + i + '" aria-current="' + (i === 0) + '" aria-label="View image ' + (i + 1) + '"><img src="' + src + '" alt=""></button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="pdp__body">' +
          '<p class="micro pdp__cat">' + esc(p.category) + '</p>' +
          '<h1>' + esc(p.name) + '</h1>' +
          '<p class="pdp__price" id="pdpPrice">' + money(price) + '</p>' +
          '<p class="pdp__blurb">' + esc(p.blurb) + '</p>' +
          optBlocks +
          '<div class="buyrow">' +
            '<div class="stepper" role="group" aria-label="Quantity">' +
              '<button data-act="pdp-qty" data-delta="-1" aria-label="Decrease quantity">−</button>' +
              '<input id="pdpQty" type="number" value="1" min="1" max="12" inputmode="numeric" aria-label="Quantity">' +
              '<button data-act="pdp-qty" data-delta="1" aria-label="Increase quantity">+</button>' +
            '</div>' +
            '<button class="btn" data-act="pdp-add" id="pdpAdd">Add to bag — ' + money(price) + '</button>' +
          '</div>' +
          '<p class="stockline"><span class="pulse"></span>' + (p.stock <= 7 ? 'Only ' + p.stock + ' left from this firing' : 'In stock · ships in 1–2 days') + '</p>' +
          '<div class="accordion">' +
            '<details class="acc" open><summary>Details</summary><div class="acc__in"><dl>' +
              p.details.map(function (d) { return '<dt>' + esc(d[0]) + '</dt><dd>' + esc(d[1]) + '</dd>'; }).join('') +
            '</dl></div></details>' +
            '<details class="acc"><summary>About this piece</summary><div class="acc__in">' + esc(p.desc) + '</div></details>' +
            '<details class="acc"><summary>Shipping &amp; returns</summary><div class="acc__in">Packed by hand and posted within two working days. Standard delivery is free over ' + money(BRAND.freeShipAt) + ', otherwise ' + money(BRAND.standardShip) + '. Returns accepted for 30 days on unused pieces — write to us first so we can send a label.</div></details>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<section class="section">' +
        '<div class="section__head"><div><span class="micro">Pairs well with</span><h2>From the same firing</h2></div><a class="section__link" href="#/shop">All pieces</a></div>' +
        '<div class="grid">' + PRODUCTS.filter(function (x) { return x.id !== p.id; }).slice(0, 3).map(card).join('') + '</div>' +
      '</section>' +
    '</div>' +
    '<div class="buybar show" id="buybar">' +
      '<div class="buybar__info"><div class="buybar__n">' + esc(p.name) + '</div><div class="buybar__p">' + esc(Object.keys(opts).map(function (k) { return opts[k]; }).join(' · ')) + '</div></div>' +
      '<button class="btn" data-act="pdp-add">Add to bag — ' + money(price) + '</button>' +
    '</div>';
  }

  function viewCart() {
    var t = totals();
    if (!cart.length) {
      return '<div class="wrap cart"><h1>Your bag</h1>' +
        '<div class="empty"><h2>Nothing in the bag yet.</h2><p>Start with a cup — it is how most people do.</p>' +
        '<a class="btn" href="#/shop">Shop the collection</a></div></div>';
    }
    var remaining = BRAND.freeShipAt - (t.sub - t.disc);
    var lines = cart.map(function (i) {
      var p = product(i.id);
      var optTxt = Object.keys(i.opts).map(function (k) { return i.opts[k]; }).join(' · ');
      return '<div class="line">' +
        '<a href="#/p/' + p.slug + '"><img class="line__img" src="' + p.img + '" alt="' + esc(p.name) + '"></a>' +
        '<div><a class="line__name" href="#/p/' + p.slug + '">' + esc(p.name) + '</a>' +
          '<div class="line__opts">' + esc(optTxt) + '</div>' +
          '<div class="line__ctrl">' +
            '<div class="stepper" role="group" aria-label="Quantity for ' + esc(p.name) + '">' +
              '<button data-act="qty" data-key="' + esc(i.key) + '" data-delta="-1" aria-label="Decrease">−</button>' +
              '<input type="number" value="' + i.qty + '" min="1" max="12" readonly aria-label="Quantity">' +
              '<button data-act="qty" data-key="' + esc(i.key) + '" data-delta="1" aria-label="Increase">+</button>' +
            '</div>' +
            '<button class="line__rm" data-act="remove" data-key="' + esc(i.key) + '">Remove</button>' +
          '</div>' +
        '</div>' +
        '<div class="line__price">' + money(i.unit * i.qty) + '</div>' +
      '</div>';
    }).join('');

    return '<div class="wrap cart"><h1>Your bag</h1>' +
      '<p class="cart__count">' + t.count + ' item' + (t.count === 1 ? '' : 's') + '</p>' +
      '<div class="cart__grid">' +
        '<div>' +
          '<div class="lines">' + lines + '</div>' +
          '<p class="ship-note">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="7" cy="18" r="1.6" fill="currentColor"/><circle cx="17.5" cy="18" r="1.6" fill="currentColor"/></svg>' +
            (remaining > 0 ? 'Add ' + money(remaining) + ' for free standard shipping.' : 'Free standard shipping unlocked.') +
          '</p>' +
          '<div style="margin-top:18px"><a class="section__link" href="#/shop">Continue shopping</a></div>' +
        '</div>' +
        '<aside class="summary" aria-label="Order summary">' +
          '<h2>Summary</h2>' +
          '<div class="row"><span>Subtotal</span><span>' + money(t.sub) + '</span></div>' +
          (t.disc ? '<div class="row"><span>Promo ' + esc(promo) + '</span><span>−' + money(t.disc) + '</span></div>' : '') +
          '<div class="row"><span>Shipping</span><span>' + (t.shipCost === 0 ? 'Free' : money(t.shipCost)) + '</span></div>' +
          '<div class="row row--total"><span>Total</span><span>' + money(t.total) + '</span></div>' +
          '<div class="promo">' +
            '<input id="promoInput" type="text" placeholder="Promo code" aria-label="Promo code" value="' + (promo || '') + '">' +
            '<button class="btn" data-act="promo">Apply</button>' +
          '</div>' +
          '<p class="promo-msg" id="promoMsg">' + (promo ? 'Code ' + esc(promo) + ' applied — 10% off.' : 'Try SANNA10 for 10% off this demo order.') + '</p>' +
          '<a class="btn btn--wide" href="#/checkout">Checkout — ' + money(t.total) + '</a>' +
        '</aside>' +
      '</div></div>';
  }

  function viewCheckout() {
    var t = totals();
    if (!cart.length) return viewCart();
    var buyer = read(BUYER_KEY, {});
    var v = function (k) { return buyer[k] ? esc(buyer[k]) : ''; };
    var mini = cart.map(function (i) {
      var p = product(i.id);
      return '<div class="mini"><img src="' + p.img + '" alt=""><div><div class="mini__n">' + esc(p.name) + '</div>' +
        '<div class="mini__o">' + esc(Object.keys(i.opts).map(function (k) { return i.opts[k]; }).join(' · ')) + ' · Qty ' + i.qty + '</div></div>' +
        '<div class="mini__p">' + money(i.unit * i.qty) + '</div></div>';
    }).join('');

    return '<div class="wrap checkout">' +
      '<div class="steps"><span>Bag</span><i></i><span aria-current="step">Details</span><i></i><span>Payment</span></div>' +
      '<h1>Checkout</h1>' +
      '<div class="checkout__grid">' +
        '<form id="checkoutForm" novalidate>' +
          '<div class="formblock">' +
            '<div class="formblock__head"><h2>Contact</h2></div>' +
            '<div class="field" data-f="email"><label for="email">Email</label>' +
              '<input id="email" name="email" type="email" autocomplete="email" placeholder="you@example.com" value="' + v('email') + '">' +
              '<span class="field__err">Enter an email we can reach you at.</span></div>' +
          '</div>' +
          '<div class="formblock">' +
            '<div class="formblock__head"><h2>Shipping address</h2></div>' +
            '<div class="field" data-f="name"><label for="name">Full name</label>' +
              '<input id="name" name="name" autocomplete="name" placeholder="Sam Rivera" value="' + v('name') + '">' +
              '<span class="field__err">Add the name for the delivery.</span></div>' +
            '<div class="field" data-f="address1"><label for="address1">Address</label>' +
              '<input id="address1" name="address1" autocomplete="address-line1" placeholder="14 Rue des Potiers" value="' + v('address1') + '">' +
              '<span class="field__err">Add a street address.</span></div>' +
            '<div class="field"><label for="address2">Apartment, suite (optional)</label>' +
              '<input id="address2" name="address2" autocomplete="address-line2" value="' + v('address2') + '"></div>' +
            '<div class="field--half">' +
              '<div class="field" data-f="city"><label for="city">City</label>' +
                '<input id="city" name="city" autocomplete="address-level2" placeholder="Marseille" value="' + v('city') + '">' +
                '<span class="field__err">Add a city.</span></div>' +
              '<div class="field" data-f="postal"><label for="postal">Postal code</label>' +
                '<input id="postal" name="postal" autocomplete="postal-code" placeholder="13002" value="' + v('postal') + '">' +
                '<span class="field__err">Add a postal code.</span></div>' +
            '</div>' +
            '<div class="field" data-f="country"><label for="country">Country</label>' +
              '<select id="country" name="country" autocomplete="country-name">' +
                ['France', 'United Kingdom', 'Germany', 'Netherlands', 'Spain', 'Italy', 'Egypt', 'United States', 'Other'].map(function (c) {
                  return '<option value="' + c + '"' + (buyer.country === c ? ' selected' : '') + '>' + c + '</option>';
                }).join('') +
              '</select></div>' +
          '</div>' +
          '<div class="formblock">' +
            '<div class="formblock__head"><h2>Delivery</h2></div>' +
            '<label class="shipopt"><input type="radio" name="ship" value="standard"' + (ship === 'standard' ? ' checked' : '') + '>' +
              '<span class="shipopt__txt"><strong>Standard</strong><span>3–5 working days</span></span>' +
              '<span class="shipopt__price">' + (t.sub - t.disc >= BRAND.freeShipAt ? 'Free' : money(BRAND.standardShip)) + '</span></label>' +
            '<label class="shipopt"><input type="radio" name="ship" value="express"' + (ship === 'express' ? ' checked' : '') + '>' +
              '<span class="shipopt__txt"><strong>Express</strong><span>1–2 working days, tracked</span></span>' +
              '<span class="shipopt__price">' + money(BRAND.expressShip) + '</span></label>' +
          '</div>' +
          '<div class="formblock">' +
            '<div class="formblock__head"><h2>Payment</h2><button type="button" class="linkish" style="font-size:11px" data-act="fill-demo">Use test card</button></div>' +
            '<div class="demo-pay">' +
              '<span class="demo-pay__flag"><svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 16H3z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 9v4" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="16" r=".9" fill="currentColor"/></svg>Demo payment step</span>' +
              '<p>This store is a portfolio demo. Nothing is sent to a payment provider and no card is ever charged. Any numbers work — or press <em>Use test card</em>.</p>' +
              '<div class="field" data-f="card"><label for="card">Card number</label>' +
                '<input id="card" name="card" inputmode="numeric" placeholder="4242 4242 4242 4242" autocomplete="off">' +
                '<span class="field__err">Use any 12–19 digits in this demo.</span></div>' +
              '<div class="field--half">' +
                '<div class="field" data-f="exp"><label for="exp">Expiry</label>' +
                  '<input id="exp" name="exp" placeholder="MM/YY" autocomplete="off">' +
                  '<span class="field__err">Use MM/YY.</span></div>' +
                '<div class="field" data-f="cvc"><label for="cvc">CVC</label>' +
                  '<input id="cvc" name="cvc" inputmode="numeric" placeholder="123" autocomplete="off">' +
                  '<span class="field__err">3–4 digits.</span></div>' +
              '</div>' +
            '</div>' +
            '<p class="pay-note"><svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11V8a6 6 0 0 1 12 0v3" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="4" y="11" width="16" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>' +
              'In a live build this step hands off to Stripe or PayPal; the order is then written to a database and a confirmation email goes out.</p>' +
          '</div>' +
        '</form>' +
        '<aside class="summary summary--sticky" aria-label="Order summary">' +
          '<h2>Your order</h2>' +
          '<div class="mini-items">' + mini + '</div>' +
          '<div class="row"><span>Subtotal</span><span>' + money(t.sub) + '</span></div>' +
          (t.disc ? '<div class="row"><span>Promo ' + esc(promo) + '</span><span>−' + money(t.disc) + '</span></div>' : '') +
          '<div class="row"><span id="shipRow">' + shipLabel() + '</span><span id="shipCost">' + (t.shipCost === 0 ? 'Free' : money(t.shipCost)) + '</span></div>' +
          '<div class="row row--total"><span>Total</span><span id="orderTotal">' + money(t.total) + '</span></div>' +
          '<button class="btn btn--wide" type="submit" form="checkoutForm" id="placeOrder">Place demo order — ' + money(t.total) + '</button>' +
          '<p class="pay-note" style="margin-top:14px">No card is charged. Your order is saved in this browser only.</p>' +
          '<div style="margin-top:12px"><a class="section__link" href="#/cart">Back to bag</a></div>' +
        '</aside>' +
      '</div></div>';
  }

  function viewOrder(id) {
    var orders = read(ORDERS_KEY, []);
    var o = orders.filter(function (x) { return x.id === id; })[0];
    if (!o) return viewNotFound();
    var first = (o.buyer.name || '').split(' ')[0] || 'there';
    var items = o.items.map(function (i) {
      var p = product(i.id);
      return '<div class="mini"><img src="' + p.img + '" alt=""><div><div class="mini__n">' + esc(p.name) + '</div>' +
        '<div class="mini__o">' + esc(Object.keys(i.opts).map(function (k) { return i.opts[k]; }).join(' · ')) + ' · Qty ' + i.qty + '</div></div>' +
        '<div class="mini__p">' + money(i.unit * i.qty) + '</div></div>';
    }).join('');

    return '<div class="wrap order">' +
      '<div class="order__tick"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>' +
      '<h1>Thank you, ' + esc(first) + '.</h1>' +
      '<p class="order__lede">Your demo order is confirmed. A real store would email a receipt and hand the order to the studio now.</p>' +
      '<div class="order__grid">' +
        '<div class="panel">' +
          '<h2>Order</h2>' +
          '<dl>' +
            '<dt>Number</dt><dd class="order__no">' + esc(o.id) + '</dd>' +
            '<dt>Placed</dt><dd>' + esc(o.placed) + '</dd>' +
            '<dt>Delivery</dt><dd>' + esc(o.shipLabel) + '</dd>' +
            '<dt>Est. arrival</dt><dd>' + esc(o.eta) + '</dd>' +
            '<dt>Total</dt><dd>' + money(o.totals.total) + '</dd>' +
          '</dl>' +
        '</div>' +
        '<div class="panel">' +
          '<h2>Shipping to</h2>' +
          '<dl>' +
            '<dt>Name</dt><dd>' + esc(o.buyer.name) + '</dd>' +
            '<dt>Address</dt><dd>' + esc([o.buyer.address1, o.buyer.address2].filter(Boolean).join(', ')) + '</dd>' +
            '<dt>&nbsp;</dt><dd>' + esc([o.buyer.postal, o.buyer.city].filter(Boolean).join(' ')) + '</dd>' +
            '<dt>Country</dt><dd>' + esc(o.buyer.country) + '</dd>' +
            '<dt>Email</dt><dd>' + esc(o.buyer.email) + '</dd>' +
          '</dl>' +
        '</div>' +
      '</div>' +
      '<div class="panel" style="margin-top:20px">' +
        '<h2>What you ordered</h2>' +
        '<div class="mini-items">' + items + '</div>' +
        '<div class="row"><span>Subtotal</span><span>' + money(o.totals.sub) + '</span></div>' +
        (o.totals.disc ? '<div class="row"><span>Promo ' + esc(o.promo) + '</span><span>−' + money(o.totals.disc) + '</span></div>' : '') +
        '<div class="row"><span>Shipping</span><span>' + (o.totals.shipCost === 0 ? 'Free' : money(o.totals.shipCost)) + '</span></div>' +
        '<div class="row row--total"><span>Total</span><span>' + money(o.totals.total) + '</span></div>' +
        '<p class="order__demo"><svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 16H3z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 9v4" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="16" r=".9" fill="currentColor"/></svg>' +
          'Demo confirmation: no payment was taken, no email was sent and no stock moved. The order is stored in this browser so you can reload and still see it.</p>' +
      '</div>' +
      '<div style="margin-top:24px;display:flex;gap:12px;flex-wrap:wrap"><a class="btn" href="#/shop">Keep shopping</a><a class="btn btn--ghost" href="#/">Back to home</a></div>' +
    '</div>';
  }

  function viewStudio() {
    return '<div class="wrap studio">' +
      '<p class="micro">The studio</p>' +
      '<h1>We make six shapes, slowly, and almost nothing else.</h1>' +
      '<p class="studio__lede">SANNA began as a shared wheel in a borrowed garage and is now two people, one kiln and a shelf of test tiles. This page exists in the demo to show how a brand story sits next to a working catalogue.</p>' +
      '<div class="studio__img"><img src="' + STORY_IMG + '" alt="A pot being thrown on the wheel" loading="lazy"></div>' +
      '<div class="studio__cols">' +
        '<div><h2>Materials</h2><p>A grogged stoneware body that survives a domestic oven and a decade of Sunday lunches. Glazes are mixed in the studio from a base recipe, tested on tiles, then fired to cone 6.</p></div>' +
        '<div><h2>Shipping</h2><p>Packed in paper pulp and double-boxed. Standard delivery is free over ' + money(BRAND.freeShipAt) + ', otherwise ' + money(BRAND.standardShip) + '. Express is ' + money(BRAND.expressShip) + '.</p></div>' +
        '<div><h2>Returns</h2><p>Thirty days on unused pieces. If something arrives broken, send a photo and we will throw a replacement rather than refund you — the kiln is usually the faster route.</p></div>' +
      '</div>' +
      '<div style="margin-top:32px"><a class="btn" href="#/shop">Shop the collection</a></div>' +
    '</div>';
  }

  function viewNotFound() {
    return '<div class="wrap empty" style="padding:80px 0"><h2>That page slipped off the shelf.</h2><p>The link may be out of date.</p><a class="btn" href="#/shop">Back to the shop</a></div>';
  }

  /* ---------------- router ---------------- */
  function render() {
    var hash = location.hash.replace(/^#\/?/, '');
    var parts = hash.split('?');
    var path = parts[0];
    var params = new URLSearchParams(parts[1] || '');
    var seg = path.split('/').filter(Boolean);
    var html = '';
    var key = path || 'home';

    if (seg.length === 0) html = viewHome();
    else if (seg[0] === 'shop') html = viewShop(params);
    else if (seg[0] === 'p') html = viewProduct(seg[1]);
    else if (seg[0] === 'cart') html = viewCart();
    else if (seg[0] === 'checkout') html = viewCheckout();
    else if (seg[0] === 'order') html = viewOrder(seg[1]);
    else if (seg[0] === 'studio') html = viewStudio();
    else html = viewNotFound();

    app.innerHTML = html;
    if (app.dataset.view !== key) window.scrollTo(0, 0);
    app.dataset.view = key;
    syncBadge();
    if (seg[0] === 'checkout') wireCheckout();
    document.title = titleFor(seg, params);
  }

  function titleFor(seg, params) {
    if (!seg.length) return 'SANNA — Studio Ceramics (demo store)';
    if (seg[0] === 'shop') return (params.get('c') ? params.get('c') + ' — ' : '') + 'Shop — SANNA';
    if (seg[0] === 'p') {
      var p = PRODUCTS.filter(function (x) { return x.slug === seg[1]; })[0];
      return p ? p.name + ' — SANNA' : 'Not found — SANNA';
    }
    if (seg[0] === 'cart') return 'Your bag — SANNA';
    if (seg[0] === 'checkout') return 'Checkout — SANNA';
    if (seg[0] === 'order') return 'Order confirmed — SANNA';
    if (seg[0] === 'studio') return 'The studio — SANNA';
    return 'SANNA';
  }

  /* ---------------- interactions ---------------- */
  function refreshPdpPrice() {
    var p = PRODUCTS.filter(function (x) { return x.id === pdpSel.id; })[0];
    var price = unitPrice(p, pdpSel.opts);
    var el = document.getElementById('pdpPrice');
    var add = document.getElementById('pdpAdd');
    if (el) el.textContent = money(price);
    if (add) add.textContent = 'Add to bag — ' + money(price);
    var bar = document.querySelector('#buybar .btn');
    if (bar) bar.textContent = 'Add to bag — ' + money(price);
    var barSub = document.querySelector('#buybar .buybar__p');
    if (barSub) barSub.textContent = Object.keys(pdpSel.opts).map(function (k) { return pdpSel.opts[k]; }).join(' · ');
    Array.prototype.forEach.call(document.querySelectorAll('.opt__label em'), function (em, i) {
      em.textContent = pdpSel.opts[p.options[i].name];
    });
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (el) {
      var act = el.dataset.act;
      if (act === 'opt') {
        var optName = el.dataset.opt;
        pdpSel.opts[optName] = el.dataset.val;
        Array.prototype.forEach.call(el.parentNode.querySelectorAll('.optbtn'), function (b) {
          b.setAttribute('aria-pressed', String(b === el));
        });
        refreshPdpPrice();
        return;
      }
      if (act === 'thumb') {
        var i = +el.dataset.i;
        var p = PRODUCTS.filter(function (x) { return x.id === pdpSel.id; })[0];
        var srcs = [p.img, LIFE];
        document.getElementById('pdpMain').src = srcs[i];
        Array.prototype.forEach.call(document.querySelectorAll('.pdp__thumb'), function (b) {
          b.setAttribute('aria-current', String(b === el));
        });
        return;
      }
      if (act === 'pdp-qty') {
        var q = document.getElementById('pdpQty');
        q.value = Math.max(1, Math.min(12, (+q.value || 1) + (+el.dataset.delta)));
        return;
      }
      if (act === 'pdp-add') {
        var prod = PRODUCTS.filter(function (x) { return x.id === pdpSel.id; })[0];
        var qty = +(document.getElementById('pdpQty') || {}).value || 1;
        addToCart(prod, Object.assign({}, pdpSel.opts), qty);
        return;
      }
      if (act === 'quickadd') {
        var qp = product(el.dataset.id);
        addToCart(qp, defaultOpts(qp), 1);
        return;
      }
      if (act === 'qty') { setQty(el.dataset.key, (cart.filter(function (i) { return i.key === el.dataset.key; })[0] || {}).qty + (+el.dataset.delta)); return; }
      if (act === 'remove') { removeItem(el.dataset.key); return; }
      if (act === 'promo') {
        var input = document.getElementById('promoInput');
        var code = (input.value || '').trim().toUpperCase();
        var msg = document.getElementById('promoMsg');
        if (BRAND.promos[code]) {
          promo = code; write(PROMO_KEY, promo); render();
          toast('Promo ' + code + ' applied');
        } else if (!code) {
          promo = null; write(PROMO_KEY, null); render();
        } else if (msg) {
          msg.textContent = 'That code is not valid. Try SANNA10.';
          msg.classList.add('promo-msg--bad');
        }
        return;
      }
      if (act === 'fill-demo') {
        document.getElementById('card').value = '4242 4242 4242 4242';
        document.getElementById('exp').value = '12/29';
        document.getElementById('cvc').value = '123';
        return;
      }
      if (act === 'reset') {
        cart = []; promo = null; ship = 'standard';
        try {
          localStorage.removeItem(CART_KEY);
          localStorage.removeItem(ORDERS_KEY);
          localStorage.removeItem(BUYER_KEY);
          localStorage.removeItem(PROMO_KEY);
          localStorage.removeItem(SHIP_KEY);
        } catch (err) {}
        render();
        toast('Demo data cleared');
        return;
      }
    }
    var g = e.target.closest('[data-goto]');
    if (g) { location.hash = g.dataset.goto; }
  });

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.matches('[data-newsletter]')) {
      e.preventDefault();
      var input = f.querySelector('input');
      if (!input.value || input.value.indexOf('@') < 0) { toast('Add an email first'); return; }
      input.value = '';
      toast('Demo only — nothing was sent');
      return;
    }
    if (f.id === 'checkoutForm') {
      e.preventDefault();
      submitOrder(f);
    }
  });

  function wireCheckout() {
    var f = document.getElementById('checkoutForm');
    if (!f) return;
    f.addEventListener('input', function (e) {
      if (e.target.closest('.field.bad')) e.target.closest('.field').classList.remove('bad');
      saveBuyer(f);
    });
    f.addEventListener('change', function (e) {
      if (e.target.name === 'ship') {
        ship = e.target.value;
        write(SHIP_KEY, ship);
        var t = totals();
        var cost = document.getElementById('shipCost');
        var total = document.getElementById('orderTotal');
        var btn = document.getElementById('placeOrder');
        var row = document.getElementById('shipRow');
        if (row) row.textContent = shipLabel();
        if (cost) cost.textContent = t.shipCost === 0 ? 'Free' : money(t.shipCost);
        if (total) total.textContent = money(t.total);
        if (btn) btn.textContent = 'Place demo order — ' + money(t.total);
      }
      saveBuyer(f);
    });
  }

  function saveBuyer(f) {
    var d = {};
    ['email', 'name', 'address1', 'address2', 'city', 'postal', 'country'].forEach(function (k) {
      var el = f.elements[k];
      if (el) d[k] = el.value;
    });
    write(BUYER_KEY, d);
  }

  function submitOrder(f) {
    var errors = [];
    function bad(field, ok) {
      var wrap = f.querySelector('[data-f="' + field + '"]');
      if (!wrap) return;
      wrap.classList.toggle('bad', !ok);
      if (!ok) errors.push(wrap);
    }
    var email = (f.elements.email.value || '').trim();
    var name = (f.elements.name.value || '').trim();
    var address1 = (f.elements.address1.value || '').trim();
    var city = (f.elements.city.value || '').trim();
    var postal = (f.elements.postal.value || '').trim();
    var card = (f.elements.card.value || '').replace(/\s/g, '');
    var exp = (f.elements.exp.value || '').trim();
    var cvc = (f.elements.cvc.value || '').trim();

    bad('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
    bad('name', name.length > 1);
    bad('address1', address1.length > 3);
    bad('city', city.length > 1);
    bad('postal', postal.length > 2);
    bad('card', /^\d{12,19}$/.test(card));
    bad('exp', /^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(exp));
    bad('cvc', /^\d{3,4}$/.test(cvc));

    if (errors.length) {
      var first = errors[0];
      var input = first.querySelector('input,select');
      if (input) input.focus();
      toast('Check the highlighted fields');
      return;
    }

    var t = totals();
    var id = 'SN-' + Date.now().toString(36).slice(-4).toUpperCase() + Math.floor(Math.random() * 90 + 10);
    var order = {
      id: id,
      at: Date.now(),
      placed: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      eta: etaDate(ship === 'express' ? 2 : 5),
      shipLabel: shipLabel(),
      promo: promo,
      items: cart.map(function (i) { return Object.assign({}, i); }),
      totals: t,
      buyer: { email: email, name: name, address1: address1, address2: (f.elements.address2.value || '').trim(), city: city, postal: postal, country: f.elements.country.value }
    };
    var orders = read(ORDERS_KEY, []);
    orders.unshift(order);
    write(ORDERS_KEY, orders);
    cart = [];
    promo = null;
    write(PROMO_KEY, null);
    saveCart();
    location.hash = '#/order/' + id;
  }

  function etaDate(days) {
    var d = new Date();
    var added = 0;
    while (added < days) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() !== 0) added++;
    }
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  window.addEventListener('hashchange', render);
  render();
  syncBadge();
})();
