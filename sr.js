/* SR Luma test site - sends real XDM events with the Adobe Web SDK (alloy) */
(function () {
  var C = window.SR_CONFIG;

  // ---- Web SDK base code + library (documented standard) ----
  !function(n,o){o.forEach(function(o){n[o]||((n.__alloyNS=n.__alloyNS||[]).push(o),n[o]=function(){var u=arguments;return new Promise(function(i,l){n.setTimeout(function(){n[o].q.push([i,l,u])})})},n[o].q=[])})}(window,["alloy"]);
  var s = document.createElement("script");
  s.src = "https://cdn1.adoberesources.net/alloy/2.19.1/alloy.min.js";
  s.async = true;
  document.head.appendChild(s);

  // ---- Products (SKU starts with Women / Men / Equipment) ----
  var IMG = {
    Women: "https://luma.enablementadobe.com/images/wh03-red_main.jpg",
    Men: "https://luma.enablementadobe.com/images/mh12-green_main.jpg",
    Equipment: "https://luma.enablementadobe.com/images/mh12-green_main.jpg"
  };
  var COLOR = { Women: "#c4528a", Men: "#2f6f9f", Equipment: "#4c8a5a" };
  var PRODUCTS = [
    { shape: "jacket", sku: "Women101", name: "Radiant Jacket", price: 59, cat: "Women" },
    { shape: "tee", sku: "Women102", name: "Breeze Tee", price: 29, cat: "Women" },
    { shape: "legs", sku: "Women103", name: "Trail Leggings", price: 45, cat: "Women" },
    { shape: "hoodie", sku: "Men101", name: "Summit Hoodie", price: 65, cat: "Men" },
    { shape: "tee", sku: "Men102", name: "Everyday Tee", price: 25, cat: "Men" },
    { shape: "shorts", sku: "Men103", name: "Stride Shorts", price: 35, cat: "Men" },
    { shape: "mat", sku: "Equipment101", name: "Yoga Mat", price: 30, cat: "Equipment" },
    { shape: "bottle", sku: "Equipment102", name: "Water Bottle", price: 15, cat: "Equipment" },
    { shape: "bands", sku: "Equipment103", name: "Resistance Bands", price: 20, cat: "Equipment" }
  ];


  // ---- Self-contained product pictures (SVG) ----
  var SHAPES = {
    tee: '<path d="M60 30 L85 20 Q100 35 115 20 L140 30 L162 56 L140 68 L135 58 L135 118 L65 118 L65 58 L60 68 L38 56 Z"/>',
    jacket: '<path d="M60 28 L86 18 L100 30 L114 18 L140 28 L166 90 L146 96 L136 62 L136 120 L64 120 L64 62 L54 96 L34 90 Z"/><line x1="100" y1="30" x2="100" y2="120" stroke="#0003" stroke-width="3"/>',
    hoodie: '<path d="M60 34 L84 26 Q100 44 116 26 L140 34 L164 92 L144 98 L136 66 L136 120 L64 120 L64 66 L56 98 L36 92 Z"/><circle cx="100" cy="30" r="14" fill="none" stroke="#0004" stroke-width="3"/>',
    legs: '<path d="M70 20 H130 L136 122 H108 L100 58 L92 122 H64 Z"/>',
    shorts: '<path d="M64 34 H136 L142 100 H108 L100 70 L92 100 H58 Z"/>',
    mat: '<rect x="40" y="46" width="120" height="48" rx="24"/><circle cx="64" cy="70" r="18" fill="none" stroke="#0004" stroke-width="4"/>',
    bottle: '<rect x="82" y="16" width="36" height="16" rx="4"/><rect x="72" y="34" width="56" height="94" rx="16"/>',
    bands: '<circle cx="78" cy="72" r="34" fill="none" stroke="#fff" stroke-width="12"/><circle cx="122" cy="72" r="34" fill="none" stroke="#ffffffaa" stroke-width="12"/>'
  };
  function art(p) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140"><rect width="200" height="140" fill="' + COLOR[p.cat] + '"/>' +
      '<g fill="#ffffffee">' + SHAPES[p.shape] + '</g></svg>';
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  // ---- Small storage helpers ----
  function get(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function cart() { return get("sr_cart", []); }
  function email() { return get("sr_email", ""); }

  function log(msg) {
    var el = document.getElementById("srlog");
    if (!el) return;
    el.textContent = "[" + new Date().toLocaleTimeString() + "] " + msg + "\n" + el.textContent;
  }

  function identityMap() {
    var m = {};
    if (email()) m.Email = [{ id: email(), authenticatedState: "authenticated", primary: false }];
    return m;
  }

  function items() {
    return cart().map(function (c) {
      return {
        SKU: c.sku, name: c.name, quantity: c.qty, priceTotal: c.price * c.qty,
        productImageUrl: IMG[c.cat],
        productCategories: [{ categoryName: c.cat }]
      };
    });
  }

  // ---- Send an event ----
  function send(xdm, label, render, surfaces) {
    xdm.identityMap = identityMap();
    if (email()) xdm.personalEmail = { address: email() };
    var opts = { xdm: xdm };
    if (render) opts.renderDecisions = true;
    if (surfaces && surfaces.length) opts.personalization = { surfaces: surfaces };
    return alloy("sendEvent", opts).then(function (r) {
      var n = (r && r.propositions) ? r.propositions.length : 0;
      log("SENT " + label + " OK (propositions returned: " + n + ")");
      return r;
    }).catch(function (e) { log("ERROR " + label + ": " + (e && e.message || e)); });
  }


  // ---- Show the code-based-experience (HTML) offers in the page ----
  function renderOffers(r) {
    var props = (r && r.propositions) || [];
    log("Offers returned for this page: " + props.length + (props.length ? " (scopes: " + props.map(function (p) { return p.scope; }).join(" | ") + ")" : ""));
    var shown = [];
    props.forEach(function (p) {
      var loc = (p.scope || "").split("#")[1];
      var el = loc && document.getElementById(loc);
      if (!el || !p.items || !p.items.length) { log("No place on the page for scope " + p.scope); return; }
      var c = (p.items[0].data || {}).content;
      if (typeof c !== "string") { log("Offer for #" + loc + " is not HTML text"); return; }
      el.innerHTML = c;
      var wrap = el.closest ? el.closest(".offers-wrap") : null;
      if (wrap) wrap.style.display = "block";
      shown.push({ id: p.id, scope: p.scope, scopeDetails: p.scopeDetails });
      log("RENDERED offer in #" + loc);
    });
    if (shown.length) {
      send({ eventType: "decisioning.propositionDisplay",
             _experience: { decisioning: { propositions: shown, propositionEventType: { display: 1 } } } }, "OFFER DISPLAYED");
    }
  }

  // ---- Actions ----
  window.SR = {
    addToCart: function (sku) {
      var p = PRODUCTS.filter(function (x) { return x.sku === sku; })[0];
      var c = cart(), f = c.filter(function (x) { return x.sku === sku; })[0];
      if (f) f.qty++; else c.push({ sku: p.sku, name: p.name, price: p.price, cat: p.cat, qty: 1 });
      set("sr_cart", c);
      // Whole current cart goes in the event
      send({ eventType: "commerce.productListAdds", commerce: { productListAdds: { value: 1 } }, productListItems: items() }, "ADD TO CART " + sku);
      refreshHeader();
    },
    removeFromCart: function (sku) {
      var c = cart(), f = c.filter(function (x) { return x.sku === sku; })[0];
      if (!f) return;
      var removed = [{ SKU: f.sku, name: f.name, quantity: f.qty, priceTotal: f.price * f.qty, productCategories: [{ categoryName: f.cat }] }];
      set("sr_cart", c.filter(function (x) { return x.sku !== sku; }));
      send({ eventType: "commerce.productListRemovals", commerce: { productListRemovals: { value: 1 } }, productListItems: removed }, "REMOVE " + sku);
      refreshHeader(); if (document.getElementById("cartbody")) renderCart();
    },
    purchase: function () {
      var its = items();
      if (!its.length) { alert("Cart is empty"); return; }
      var total = its.reduce(function (a, b) { return a + b.priceTotal; }, 0);
      send({ eventType: "commerce.purchases", commerce: { purchases: { value: 1 }, order: { purchaseID: "SR" + Date.now(), priceTotal: total, currencyCode: C.currency } }, productListItems: its }, "PURCHASE");
      set("sr_cart", []); refreshHeader(); if (document.getElementById("cartbody")) renderCart();
    },
    login: function () {
      var v = (document.getElementById("em").value || "").trim();
      if (!v) { alert("Enter an email"); return; }
      set("sr_email", v);
      send({ eventType: "userAccount.login" }, "LOGIN " + v).then(function () { location.href = "index.html"; });
    },
    logout: function () { set("sr_email", ""); log("Logged out (guest)"); refreshHeader(); },
    newVisitor: function () {
      // clears local data and Adobe cookies so the next page load gets a NEW ECID
      localStorage.clear();
      document.cookie.split(";").forEach(function (c) {
        var n = c.split("=")[0].trim();
        if (n.indexOf("kndctr") === 0 || n.indexOf("s_ecid") === 0 || n.indexOf("AMCV") === 0) {
          document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
        }
      });
      alert("Done. If the ECID does not change after reload, open the page in a new Private/Incognito window.");
      location.reload();
    }
  };

  // ---- Page building ----
  function refreshHeader() {
    var u = document.getElementById("who");
    if (u) u.textContent = (email() ? "Logged in: " + email() : "Guest") + " | Cart: " + cart().reduce(function (a, b) { return a + b.qty; }, 0);
  }
  function renderChrome() {
    var h = document.createElement("header");
    h.innerHTML = '<span class="brand">SR LUMA</span><nav>' +
      '<a href="index.html">Home</a><a href="category-women.html">Women</a><a href="category-men.html">Men</a>' +
      '<a href="category-equipment.html">Equipment</a><a href="cart.html">Cart</a><a href="login.html">Login</a></nav>' +
      '<span class="user" id="who"></span>';
    document.body.insertBefore(h, document.body.firstChild);
    var f = document.createElement("div");
    f.innerHTML = '<main><div class="ecid" id="ecid">ECID: loading...</div>' +
      '<p><button class="secondary" onclick="SR.logout()">Log out</button> <button class="danger" onclick="SR.newVisitor()">New visitor (new ECID)</button></p>' +
      '<div class="log" id="srlog">Event log (newest first)</div></main><footer>Test site for the Luma AJO capstone - not a real shop</footer>';
    document.body.appendChild(f);
    refreshHeader();
  }
  function renderProducts() {
    var box = document.getElementById("products");
    if (!box) return;
    var cat = document.body.getAttribute("data-category");
    box.innerHTML = PRODUCTS.filter(function (p) { return p.cat === cat; }).map(function (p) {
      return '<div class="card"><img class="pic" alt="' + p.name + '" src="' + art(p) + '"><div class="name">' + p.name +
        '</div><div class="price">$' + p.price + '</div><button onclick="SR.addToCart(\'' + p.sku + '\')">Add to cart</button></div>';
    }).join("");
  }
  function renderCart() {
    var b = document.getElementById("cartbody");
    var c = cart();
    if (!c.length) { b.innerHTML = '<tr><td colspan="4">Your cart is empty.</td></tr>'; return; }
    b.innerHTML = c.map(function (x) {
      return '<tr><td>' + x.name + ' (' + x.sku + ')</td><td>' + x.qty + '</td><td>$' + (x.price * x.qty) + '</td><td><button class="danger" onclick="SR.removeFromCart(\'' + x.sku + '\')">Remove</button></td></tr>';
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderChrome(); renderProducts();
    if (document.getElementById("cartbody")) renderCart();

    alloy("configure", {
      datastreamId: C.datastreamId, orgId: C.orgId,
      defaultConsent: "in", debugEnabled: true, clickCollectionEnabled: false
    });

    // Page view: this also asks for and renders the web offers (code-based experiences)
    var surfaces = [];
    if (document.getElementById("sr-offer-section")) surfaces.push("#sr-offer-section");
    if (document.getElementById("sr-offer-top-banner")) surfaces.push("#sr-offer-top-banner");
    send({
      eventType: "web.webpagedetails.pageViews",
      web: { webPageDetails: { name: document.title, URL: location.href } }
    }, "PAGE VIEW " + location.pathname + " surfaces=" + surfaces.join(","), false, surfaces).then(renderOffers);

    alloy("getIdentity").then(function (r) {
      var e = r && r.identity && r.identity.ECID;
      document.getElementById("ecid").textContent = "ECID: " + (e || "not available yet");
    }).catch(function () {});
  });
})();
