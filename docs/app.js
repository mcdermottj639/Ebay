/* Card Vault — client-side app. Reads inlined window.__CARD_DATA__ (preview)
   or fetches ./data.json (on GitHub Pages). Renders a tabbed, card-based PWA. */

(function () {
  "use strict";

  var APP_VERSION = "v82";
  var buyPrefs;
  try { buyPrefs = Buying.prefs(JSON.parse(localStorage.getItem("cv-buy-v1") || "{}")); } catch (e) { buyPrefs = Buying.prefs(); }
  function saveBuyPrefs() { try { localStorage.setItem("cv-buy-v1", JSON.stringify(buyPrefs)); } catch (e) {} }
  var state = { tab: "today", data: null, bucket: "All",
                q: "", sort: "val-desc", sellMode: "offers", buyMode: buyPrefs.mode, planFilter: "all", inventoryStatus: "all", inventorySport: "all", inventoryType: "all", inventoryTier: "all", inventoryLayout: "grid", valuePeriod: "1M", inventoryMovement: "all", inventoryFilters: false,
                radarFilter: { type: "all", sport: "all", graded: "all", grade: "all" } };

  // Remember navigation only; cards, costs and decisions keep their existing stores.
  var journey={positions:{}}, restoringView=false, dialogClosing=false;
  // This app restores each pane deliberately. Native history restoration can
  // run after popstate and overwrite the captured collection position.
  if ("scrollRestoration" in history) history.scrollRestoration="manual";
  try { var j=JSON.parse(sessionStorage.getItem('cv-journey-v1')||'{}'); if(j&&typeof j==='object')journey=j; } catch(e){}
  if(!journey.positions||typeof journey.positions!=='object')journey.positions={};
  function viewKey(){return state.tab+(state.tab==='radar'?':'+state.buyMode:state.tab==='sell'?':'+state.sellMode:'');}
  function rememberView(){
    if(!state.data||restoringView)return;
    journey.positions[viewKey()]=window.scrollY||0;
    var gallery=document.querySelector('#view .cv-gallery');
    if(gallery)journey.positions.gallery=gallery.scrollTop;
    journey.player=caseFilter.player||"";
    journey.playerFilters=journey.player?Object.assign({},caseFilter):null;
    journey.playerSKU=journey.player?caseSKU:"";
    journey.originSKU=journey.player?exhibitSelection:"";
    journey.tab=state.tab;journey.q=state.q;journey.sellMode=state.sellMode;journey.planFilter=state.planFilter;journey.sellSearch=state.sellSearch||'';
    try{sessionStorage.setItem('cv-journey-v1',JSON.stringify(journey));}catch(e){}
  }
  function beginDialog(){
    if(document.getElementById('modalWrap').classList.contains('open'))return;
    rememberView();
    if(history.pushState&&!caseStep())history.pushState({cvDialog:true},'',location.hash);
  }
  function dismissDialog(){
    dialogClosing=false;
    document.getElementById('modalWrap').classList.remove('open');document.body.classList.remove('sheet-open');
    if(state.data&&state.renderedValuePeriod!==state.valuePeriod)render(true);
    if(modalFocus&&document.contains(modalFocus))modalFocus.focus({preventScroll:true});
    else {var restored=modalFocus&&modalFocus.dataset&&modalFocus.dataset.sku?Array.from(document.querySelectorAll('#view [data-sku]')).filter(function(n){return n.dataset.sku===modalFocus.dataset.sku;})[0]:null;var fallback=restored||document.querySelector('#view .period-control button[aria-pressed="true"]')||document.querySelector('.dock button.on');if(fallback)fallback.focus({preventScroll:true});}
    // Mobile browsers can reset the page when body overflow is restored after
    // a sheet closes. Reapply the position captured by beginDialog so Back
    // returns to the same collection row without changing any view state.
    var position=Number(journey.positions[viewKey()])||0;
    window.scrollTo(0,position);
    requestAnimationFrame(function(){window.scrollTo(0,position);});
  }

  // ---------- helpers ----------
  function el(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function money(n) { return "$" + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function money0(n) { return "$" + Math.round(Number(n || 0)).toLocaleString(); }
  function num(v) { var n = parseFloat(String(v).replace(/[$,]/g, "")); return isNaN(n) ? 0 : n; }
  function copyText(t) { try { if (navigator.clipboard) navigator.clipboard.writeText(t); } catch (e) {} }
  function flashBtn(btn, msg) { var o = btn.innerHTML; btn.textContent = msg; setTimeout(function () { btn.innerHTML = o; }, 1900); }

  // ---------- My numbers (owner-entered cost + real sold prices) ----------
  // eBay denied us the sold-comps API, so the truest data is what the owner
  // records themself: what a card actually cost, and real sold prices seen on
  // Terapeak / Product Research first, then eBay sold search as fallback. Entries save instantly on this
  // device (localStorage) and merge with entries already baked into the sheet
  // (card.my_sales from data.json). "Send to Claude" makes device entries
  // permanent in the spreadsheet — then they show on every device.
  var MYDATA_KEY = "cv-mydata";
  function loadMyData() {
    try {
      var d = JSON.parse(localStorage.getItem(MYDATA_KEY) || "{}");
      return { costs: d.costs || {}, sales: d.sales || {}, sold: d.sold || {},
               touched: d.touched || 0, synced: d.synced || 0 };
    } catch (e) { return { costs: {}, sales: {}, sold: {}, touched: 0, synced: 0 }; }
  }
  function saveMyData() { try { localStorage.setItem(MYDATA_KEY, JSON.stringify(myData)); } catch (e) {} }
  // A real edit by the owner: marks this phone's copy newer than the sheet's,
  // which is what tells the box whether there is anything left to save.
  function touchMyData() { myData.touched = Date.now(); saveMyData(); }
  var myData = loadMyData();

  // Merge device entries into the loaded data. Idempotent: raw sheet values
  // are kept on the card (_csvCost/_bakedSales) so re-running after an edit
  // can't double-apply. Also prunes device entries that have since been baked
  // into the sheet, so the "send to Claude" count stays honest.
  function recalcMyData() {
    var data = state.data;
    if (!data) return;
    var dirty = false;
    data.cards.forEach(function (c) {
      if (c._csvCost === undefined) c._csvCost = c.cost;
      if (!c._bakedSales) c._bakedSales = (c.my_sales || []).slice();
      // cost: the sheet wins; a device-entered cost fills a blank sheet cost
      if (num(c._csvCost) > 0 && myData.costs[c.sku]) { delete myData.costs[c.sku]; dirty = true; }
      // A sale the owner marked on THIS device has to retire the card right
      // away. v38 stored it but only ever PRUNED it here, so `c.sold` stayed
      // false until the sheet caught up — and every `!c.sold` filter kept the
      // card in the Collection for those ~2 minutes. That is precisely the
      // "marked sold but still sitting in my collection" report. Remember the
      // baked values first so this stays idempotent and undo can restore them.
      if (c._csvSold === undefined) {
        c._csvSold = !!c.sold; c._csvSoldPrice = c.sold_price;
        c._csvSoldDate = c.sold_date; c._csvListed = c.listed;
      }
      // NB: test the BAKED flag, never the live one — after the block below
      // `c.sold` may be true because of the device entry we are about to sync,
      // and pruning on that would delete it before it ever reached the sheet.
      if (c._csvSold && myData.sold[c.sku]) { delete myData.sold[c.sku]; dirty = true; }
      var mineSale = myData.sold[c.sku];
      if (!c._csvSold && mineSale && num(mineSale.p) > 0) {
        c.sold = true; c.sold_price = String(num(mineSale.p));
        c.sold_date = mineSale.d || ""; c.listed = ""; c.sold_local = true;
      } else {
        c.sold = c._csvSold; c.sold_price = c._csvSoldPrice;
        c.sold_date = c._csvSoldDate; c.listed = c._csvListed; c.sold_local = false;
      }
      var localCost = num(myData.costs[c.sku]);
      c.cost = num(c._csvCost) > 0 ? c._csvCost : (localCost > 0 ? String(localCost) : c._csvCost);
      c.cost_local = num(c._csvCost) <= 0 && localCost > 0;
      // sales: sheet entries + device entries, deduped on date|price
      var baked = {};
      c._bakedSales.forEach(function (s) { baked[(s.d || "") + "|" + s.p] = 1; });
      var local = (myData.sales[c.sku] || []).filter(function (s) { return !baked[(s.d || "") + "|" + s.p]; });
      if (local.length !== (myData.sales[c.sku] || []).length) {
        if (local.length) myData.sales[c.sku] = local; else delete myData.sales[c.sku];
        dirty = true;
      }
      c.my_sales_all = c._bakedSales.map(function (s) { return { d: s.d, p: s.p, n: s.n || "" }; })
        .concat(local.map(function (s) { return { d: s.d, p: s.p, n: s.n || "", local: true }; }))
        .sort(function (a, b) { return String(a.d).localeCompare(String(b.d)); });
    });
    if (dirty) saveMyData();
    // profit tiles react to device-entered costs too (same rule as the build:
    // only cards with a known cost count toward profit).
    // The money has to move with the card, or it disappears from the
    // Collection without turning up in revenue. Recomputed from a one-time
    // snapshot of the baked summary, so repeat calls (and undo) are exact.
    var sm = data.summary;
    if (!data._baseSummary) {
      data._baseSummary = { total_value: num(sm.total_value), revenue: num(sm.revenue),
        realized_profit: num(sm.realized_profit), sold: sm.sold | 0, listed: sm.listed | 0 };
    }
    var bs = data._baseSummary, dVal = 0, dRev = 0, dSold = 0, dList = 0;
    data.cards.forEach(function (c) {
      if (!c.sold_local) return;
      dVal -= num(c.asking_price);
      dRev += num(c.sold_price);
      dSold += 1;
      if (String(c._csvListed || "").toLowerCase() === "yes") dList -= 1;
    });
    sm.total_value = Math.round((bs.total_value + dVal) * 100) / 100;
    sm.revenue = Math.round((bs.revenue + dRev) * 100) / 100;
    // Net, same math as the Sales screen (selling.js saleBreakdown) and build_web:
    // fees, label and supplies come off; only sales with a known cost count.
    var S = window.CardVaultSelling, pol = (data.radar || {}).policy || null;
    var netAt = function (c, price) {
      var b = S && pol ? S.saleBreakdown({ sku: c.sku, sold: true, sold_price: price, cost: c.cost, sale_costs: c.sold ? c.sale_costs : null }, pol) : null;
      return b && b.net != null ? b.net : num(price) - num(c.cost);
    };
    var soldCosted = data.cards.filter(function (c) { return c.sold && num(c.cost) > 0; });
    sm.realized_profit = Math.round(soldCosted.reduce(function (a, c) { return a + netAt(c, c.sold_price); }, 0) * 100) / 100;
    sm.realized_cost_count = soldCosted.length;
    sm.sold = bs.sold + dSold;
    sm.listed = Math.max(0, bs.listed + dList);

    var costed = data.cards.filter(function (c) { return !c.sold && num(c.asking_price) > 0 && num(c.cost) > 0; });
    data.summary.cost_count = costed.length;
    // Held cards only — must match build_web and the Est. profit tile beside it.
    data.summary.total_cost = Math.round(data.cards.reduce(
      function (a, c) { return c.sold ? a : a + num(c.cost); }, 0) * 100) / 100;
    data.summary.profit = Math.round(costed.reduce(function (a, c) { return a + netAt(c, c.asking_price); }, 0) * 100) / 100;
    var costedValue = costed.reduce(function (a, c) { return a + num(c.asking_price); }, 0);
    var softValue = costed.reduce(function (a, c) { return a + (/^(est_sold|asking)$/.test(c.price_basis || "") ? num(c.asking_price) : 0); }, 0);
    data.summary.profit_soft_share = costedValue ? Math.round(softValue / costedValue * 10000) / 10000 : null;
  }

  // Real SOLD reference from the owner's tracked sales — median of the most
  // recent 5. null when nothing is tracked for this card.
  function mySold(c) {
    var s = c.my_sales_all || c.my_sales || [];
    if (!s.length) return null;
    var vals = s.slice(-5).map(function (x) { return num(x.p); })
      .filter(function (p) { return p > 0; }).sort(function (a, b) { return a - b; });
    if (!vals.length) return null;
    var mid = Math.floor(vals.length / 2);
    var med = vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
    return { median: med, count: s.length, last: s[s.length - 1].d || "" };
  }

  // how many device entries haven't made it into the sheet yet
  function pendingCount() {
    var n = 0;
    Object.keys(myData.costs).forEach(function (k) { if (num(myData.costs[k]) > 0) n++; });
    Object.keys(myData.sales).forEach(function (k) { n += (myData.sales[k] || []).length; });
    Object.keys(myData.sold).forEach(function (k) { if (num((myData.sold[k] || {}).p) > 0) n++; });
    return n;
  }

  // ---- One-tap save: the app commits data/my_numbers.json to the repo ----
  // With a GitHub key saved (once, on this device), "Save to my sheet" writes
  // entries straight to GitHub — the Pages build then bakes them into
  // data.json for every device. No Claude step needed. The key never leaves
  // this device (localStorage only).
  var GHTOKEN_KEY = "cv-gh-token";
  var GH_API = "https://api.github.com/repos/mcdermottj639/Ebay/contents/data/my_numbers.json";
  function ghToken() { try { return localStorage.getItem(GHTOKEN_KEY) || ""; } catch (e) { return ""; } }
  function b64utf8(s) { return btoa(unescape(encodeURIComponent(s))); }
  function ghHeaders() {
    return { "Authorization": "Bearer " + ghToken(), "Accept": "application/vnd.github+json",
             "Content-Type": "application/json" };
  }
  // Read the current file (sha + other devices' entries), merge ours in, PUT.
  function ghSaveMyNumbers(done) {
    fetch(GH_API + "?ref=main", { headers: ghHeaders() })
      .then(function (r) {
        if (r.status === 404) return { sha: null, json: { costs: {}, sales: {}, sold: {} }, text: null };
        if (!r.ok) throw new Error("GitHub said " + r.status);
        return r.json().then(function (f) {
          var json = {};
          try { json = JSON.parse(decodeURIComponent(escape(atob(String(f.content || "").replace(/\n/g, ""))))); }
          catch (e) {}
          var was = { costs: json.costs || {}, sales: json.sales || {}, sold: json.sold || {} };
          return { sha: f.sha, json: was, text: JSON.stringify(was, null, 2) + "\n" };
        });
      })
      .then(function (cur) {
        var out = cur.json;
        Object.keys(myData.costs).forEach(function (sku) {
          if (num(myData.costs[sku]) > 0) out.costs[sku] = num(myData.costs[sku]);
        });
        Object.keys(myData.sold).forEach(function (sku) {
          if (num(myData.sold[sku].p) > 0) out.sold[sku] = myData.sold[sku];
        });
        Object.keys(myData.sales).forEach(function (sku) {
          var have = (out.sales[sku] = out.sales[sku] || []);
          (myData.sales[sku] || []).forEach(function (s) {
            var dup = have.some(function (x) { return (x.d || "") === (s.d || "") && num(x.p) === num(s.p); });
            if (!dup) have.push({ d: s.d || "", p: s.p });
          });
        });
        var text = JSON.stringify(out, null, 2) + "\n";
        // already identical in the sheet — a PUT here just makes an empty commit
        if (text === cur.text) return null;
        var body = { message: "Card Vault app: save my numbers",
                     content: b64utf8(text), branch: "main" };
        if (cur.sha) body.sha = cur.sha;
        return fetch(GH_API, { method: "PUT", headers: ghHeaders(), body: JSON.stringify(body) });
      })
      .then(function (r) {
        if (r && !r.ok) throw new Error("GitHub said " + r.status);
        myData.synced = Date.now();
        saveMyData();
        done(null);
      })
      .catch(function (e) { done(e); });
  }

  // the message "Send to Claude" ships — Claude writes it into the sheet
  function syncMessage() {
    var lines = [];
    Object.keys(myData.costs).sort().forEach(function (sku) {
      if (num(myData.costs[sku]) > 0) lines.push(sku + " — cost $" + myData.costs[sku]);
    });
    Object.keys(myData.sold).sort().forEach(function (sku) {
      var s = myData.sold[sku];
      if (num(s.p) > 0) lines.push(sku + " — I SOLD IT for $" + s.p + (s.d ? " on " + s.d : ""));
    });
    Object.keys(myData.sales).sort().forEach(function (sku) {
      (myData.sales[sku] || []).forEach(function (s) {
        lines.push(sku + " — comp: someone else sold one for $" + s.p +
                   (s.d ? " on " + s.d : "") + (s.n ? " (" + s.n + ")" : ""));
      });
    });
    return "Save these numbers into my Card Vault sheet, then rebuild and ship the app.\n" +
      "· “cost” → the cost column of data/inventory.csv\n" +
      "· “I SOLD IT” → MY OWN sale: set sold_price + sold_date and clear listed in " +
      "data/inventory.csv, so it leaves the collection and lands in revenue\n" +
      "· “comp” → someone else's sale, for data/manual_sales.csv — it prices the card, " +
      "I still own it\n\n" + lines.join("\n");
  }

  // ---------- Sell-first workspace ----------
  var Selling = window.CardVaultSelling;
  function readWorkspace() {
    try { var d=JSON.parse(localStorage.getItem('cv-selling-v1')||'{}'); return {limit:[5,10,25,50].indexOf(d.limit)>=0?d.limit:25,includeSpecial:d.includeSpecial===true,plans:d.plans||{},lots:Array.isArray(d.lots)?d.lots:[]}; }
    catch(e) { return {limit:25,includeSpecial:false,plans:{},lots:[]}; }
  }
  var workspace=readWorkspace(), selectedLot={}, modalFocus=null;
  function saveWorkspace() {
    try { localStorage.setItem('cv-selling-v1',JSON.stringify(workspace)); return true; }
    catch(e) { toast('Could not save on this device. Your browser storage may be full.'); return false; }
  }
  // =====================================================================
  // v64 — Gold vault. Every number travels with a visual, and everything
  // is tappable for the detail behind it. Charts are drawn at their real
  // pixel width (hydrate) so their text stays legible on any screen.
  // =====================================================================
  var Charts = window.CardVaultCharts;
  var Movement = window.CardVaultMovement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var TIERS = { t1: { label: "$100+", cls: "tier-1" }, t2: { label: "$25–$99", cls: "tier-2" }, t3: { label: "Under $25", cls: "tier-3" } };
  var BASIS = { real: { label: "Sold prices", cls: "conf-1" }, psa: { label: "PSA", cls: "conf-2" }, est: { label: "Estimated", cls: "conf-3" }, ask: { label: "Asking", cls: "conf-4" } };

  function icon(name) {
    var paths = {
      today: '<rect x="3" y="3.5" width="18" height="17" rx="3"/><circle cx="12" cy="12" r="4.2"/><path d="M12 7.8v1.4M12 14.8v1.4M7.8 12h1.4M14.8 12h1.4"/>',
      sell: '<path d="M20 13l-7 7a2 2 0 0 1-3 0l-7-7V3h10l7 7a2 2 0 0 1 0 3Z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
      collection: '<rect x="8" y="3" width="12" height="16" rx="2"/><path d="M5 6.5v12A2.5 2.5 0 0 0 7.5 21H15"/>',
      radar: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>',
      value: '<path d="M4 20h16"/><path d="M5 15.5 9.5 11l3.5 3 6-7"/><path d="M15 7h4v4"/>',
      arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
      chevron: '<path d="m9 6 6 6-6 6"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.4"/>',
      settings: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.4"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
      moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
      search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
      stack: '<rect x="6" y="3" width="12" height="16" rx="2"/><path d="M3 7v13a2 2 0 0 0 2 2h10"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
      list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.5M3.5 12h.5M3.5 18h.5"/>',
      share: '<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
      external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
      pulse: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>'
    };
    return '<svg class="cv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (paths[name] || paths.arrow) + "</svg>";
  }

  // ---------- small data helpers ----------
  function heldCards() { return state.data.cards.filter(Selling.held); }
  function pricedHeld() { return heldCards().filter(function (c) { return (Selling.reference(c) || 0) > 0; }); }
  function findCard(sku) { return state.data.cards.filter(function (c) { return c.sku === sku; })[0]; }
  function series(c) { return (c.price_series || []).filter(function (p) { return p && typeof p.p === "number"; }); }
  // A card whose value now comes from sold prices the owner recorded carries
  // the older estimate's history, so that line describes a different number.
  function overlaid(c) { return c.est_price !== "" && c.est_price != null; }
  // Trend lines on tiles and rows: only the stretch since the last
  // re-pricing, so a correction is never drawn as the card rising or falling.
  function trendSeries(c) {
    if (c.sold || overlaid(c)) return [];
    var s = series(c), cut = 0;
    s.forEach(function (p, i) { if (p.c) cut = i; });
    return s.slice(cut);
  }
  function tierKey(c) { var v = Selling.reference(c) || 0; return v >= 100 ? "t1" : v >= 25 ? "t2" : "t3"; }
  function sumRef(cards) { return Math.round(cards.reduce(function (n, c) { return n + (Selling.reference(c) || 0); }, 0) * 100) / 100; }
  function tierSegments(cards) {
    return ["t1", "t2", "t3"].map(function (k) {
      var list = cards.filter(function (c) { return (Selling.reference(c) || 0) > 0 && tierKey(c) === k; });
      return { key: k, label: TIERS[k].label, cls: TIERS[k].cls, value: sumRef(list), count: list.length };
    });
  }
  function basisKey(c) {
    if (c.reviewed_price || c.price_basis === "sold") return "real";
    if (c.price_basis === "psa") return "psa";
    if (c.price_basis === "est_sold") return "est";
    return "ask";
  }
  function basisSegments(cards) {
    return ["real", "psa", "est", "ask"].map(function (k) {
      var list = cards.filter(function (c) { return basisKey(c) === k; });
      return { key: k, label: BASIS[k].label, cls: BASIS[k].cls, value: sumRef(list), count: list.length };
    });
  }
  function shortName(c) {
    var p = String(c.player || "");
    if (p.indexOf("/") >= 0) return p.split("/").map(function (x) { var w = x.trim().split(/\s+/); return w[w.length - 1]; }).join(" / ");
    var w = p.trim().split(/\s+/);
    return w.length > 1 && !/^(jr|sr|ii|iii)\.?$/i.test(w[w.length - 1]) ? w[w.length - 1] : p;
  }
  function subline(c) {
    if (c.is_merch) return [c.item_type, c.team].filter(Boolean).join(", ") || "Memorabilia";
    return String(c.line || "").replace(/^(\d{4}) Panini /, "$1 ");
  }
  // A saved value must move at least this many dollars in the selected
  // period to count as a riser/faller on Today, in Value moves and on the
  // ticker. The Rising/Falling/Unchanged filter counts do not use it.
  var MIN_MOVE = 10;
  function bigMove(m) { return !!(m && m.available && m.direction !== "flat" && Math.abs(m.delta) >= MIN_MOVE); }
  function moverCards() {
    return heldCards().filter(function (c) {
      return bigMove(cardMovement(c));
    }).sort(function (a, b) {
      return Math.abs(cardMovement(b).pct)-Math.abs(cardMovement(a).pct);
    });
  }
  function historyPoints() {
    return (state.data.history || []).filter(function (p) { return p && typeof p.v === "number"; })
      .map(function (p) { return { d: p.d, v: p.v, c: p.c }; });
  }
  function sparkline(s, w, h, o) { return Charts.sparkline(s, w, h, o); }

  // ---------- charts in the DOM ----------
  function chartSlot(cls, draw) { var s = el('<div class="js-chart ' + (cls || "") + '"></div>'); s._draw = draw; return s; }
  function hydrate(root) {
    (root || document).querySelectorAll(".js-chart").forEach(function (s) {
      if (typeof s._draw !== "function") return;
      var w = Math.floor(s.clientWidth);
      if (w < 40 || s._w === w) return;
      var first = s._w === undefined;
      s._w = w;
      var out = s._draw(w);
      s.innerHTML = typeof out === "string" ? out : "";
      if (out && typeof out !== "string") s.appendChild(out);
      if (first && !reduceMotion && s.classList.contains("animate")) { var svg = s.querySelector("svg"); if (svg) svg.classList.add("drawing"); }
      if (s._after) s._after(s);
    });
  }
  var resizeTimer = null;
  window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { hydrate(document); }, 140); });

  function areaSlot(points, o) {
    o = o || {};
    var s = chartSlot("area-slot" + (o.cls ? " " + o.cls : "") + (o.animate ? " animate" : ""), function (w) {
      var r = Charts.areaChart(points, { w: w, h: o.h || 180, label: o.label, padL: o.padL, tickFmt: o.tickFmt });
      s._pts = r.points;
      return r.svg || '<p class="ch-empty">' + esc(o.empty || "The line starts once there are two snapshots.") + "</p>";
    });
    s._after = function () {
      // Discrete marks keep source changes and pre-sale history separate
      // from matched return series. Never join them with a trend line.
      if (o.observations) {
        const svg = s.querySelector('svg');
        if (svg) {
          svg.querySelectorAll('.ch-line,.ch-fill,.ch-end,.ch-corr').forEach(e=>e.remove());
          s._pts.forEach(point=>{
            const dot = document.createElementNS('http://www.w3.org/2000/svg','circle');
            dot.setAttribute('cx',point.x);
            dot.setAttribute('cy',point.y);
            dot.setAttribute('r','3.5');
            dot.setAttribute('class',point.c?'ch-corr':'ch-end');
            svg.insertBefore(dot,svg.querySelector('.ch-cross'));
          });
        }
      }
      wireCrosshair(s, o);
    };
    return s;
  }
  // Crosshair + tooltip: tap or drag across the line, or use the arrow keys.
  // The tooltip only adds precision; every value is also in the table twin.
  function wireCrosshair(s, o) {
    var svg = s.querySelector("svg"), pts = s._pts || [];
    if (!svg || pts.length < 2) return;
    var cross = svg.querySelector(".ch-cross"), line = cross.querySelector("line"), dot = cross.querySelector("circle");
    var tip = el('<div class="ch-tip" hidden></div>');
    s.appendChild(tip);
    var fmt = o.fmt || money0, cur = -1;
    s.tabIndex = 0;
    s.setAttribute("role", "group");
    s.setAttribute("aria-label", (o.label || "Chart") + ". Use the left and right arrow keys to read each point.");
    function show(i) {
      if (i < 0 || i >= pts.length) return;
      cur = i;
      var p = pts[i];
      cross.style.display = "";
      line.setAttribute("x1", p.x); line.setAttribute("x2", p.x);
      dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y);
      tip.innerHTML = "";
      var b = document.createElement("b"); b.textContent = fmt(p.v);
      var sp = document.createElement("span"); sp.textContent = Charts.shortDate(p.d) + (p.c ? ", re-priced" : "");
      tip.appendChild(b); tip.appendChild(sp);
      tip.hidden = false;
      tip.style.left = Math.max(48, Math.min(s.clientWidth - 48, p.x)) + "px";
      tip.style.top = Math.max(20, p.y) + "px";
    }
    function hide() { cross.style.display = "none"; tip.hidden = true; cur = -1; }
    function at(e) { var r = svg.getBoundingClientRect(); show(Charts.nearest(pts, e.clientX - r.left)); }
    svg.addEventListener("pointermove", at);
    svg.addEventListener("pointerdown", at);
    svg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });
    s.onkeydown = function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        show(cur < 0 ? pts.length - 1 : Math.max(0, Math.min(pts.length - 1, cur + (e.key === "ArrowRight" ? 1 : -1))));
      } else if (e.key === "Home") { e.preventDefault(); show(0); }
      else if (e.key === "End") { e.preventDefault(); show(pts.length - 1); }
    };
    s.onblur = hide;
  }
  function twinTable(hist, valueHead, summary, formatter, comparable) {
    var d = el('<details class="twin"><summary></summary><table class="twin-table"><thead><tr><th>Date</th><th></th></tr></thead><tbody></tbody></table></details>');
    d.querySelector("summary").textContent = summary || "See the numbers";
    d.querySelectorAll("th")[1].textContent = valueHead || "Vault value";
    var tb = d.querySelector("tbody");
    if (comparable) d.querySelector('thead tr').appendChild(el('<th>Change</th>'));
    hist.slice().reverse().forEach(function (p, index) {
      var tr = document.createElement("tr"), a = document.createElement("td"), b = document.createElement("td");
      a.textContent = savedDate(p.d) + (p.c ? " (re-priced)" : "");
      b.textContent = (formatter || money0)(p.v);
      tr.appendChild(a); tr.appendChild(b);
      // Only the movement engine's matched windows have like-for-like values.
      if (comparable) {
        var prior = hist[hist.length - index - 2];
        var delta = prior ? Selling.round(p.v - prior.v) : null;
        var td = document.createElement('td');
        td.textContent = moveMoney(delta);
        td.className = delta > 0 ? 'up' : delta < 0 ? 'down' : '';
        tr.appendChild(td);
      }
      tb.appendChild(tr);
    });
    return d;
  }
  // Numbers count up once when a screen opens (skipped for reduced motion).
  function countUp(root) {
    if (reduceMotion || document.visibilityState === "hidden") return;
    root.querySelectorAll("[data-count]").forEach(function (n) {
      var to = Number(n.getAttribute("data-count")), fmt = n.getAttribute("data-fmt") || "money0", final = n.textContent;
      if (!isFinite(to) || to <= 0) return;
      var t0 = null;
      function f(v) { return fmt === "int" ? String(Math.round(v)) : money0(v); }
      function step(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / 950), e = 1 - Math.pow(1 - k, 3);
        n.textContent = k < 1 ? f(to * e) : final;
        if (k < 1) requestAnimationFrame(step);
      }
      n.textContent = f(0);
      requestAnimationFrame(step);
    });
  }
  function openInfo(title, sub, body) {
    var m = showWorkspaceModal('<div class="sheet-head"><h2 id="workspaceTitle">' + esc(title) + "</h2>" + (sub ? "<p>" + esc(sub) + "</p>" : "") + '</div><div class="sheet-body"></div>');
    m.className = "modal info-modal";
    var b = m.querySelector(".sheet-body");
    (Array.isArray(body) ? body : [body]).forEach(function (x) {
      if (!x) return;
      if (typeof x === "string") b.insertAdjacentHTML("beforeend", x); else b.appendChild(x);
    });
    hydrate(m);
    return m;
  }

  // ---------- card art, slabs, tiles ----------
  function teamColors(team) { return TEAM_COLORS[team] || ["#6b4f1b", "#1a1206"]; }
  function artFace(c) {
    var col = teamColors(c.team);
    var meta = c.is_merch ? (c.item_type || "Memorabilia") : [c.year, c.set].filter(Boolean).join(" ");
    return '<span class="art-face" aria-hidden="true" style="--team1:' + col[0] + ";--team2:" + col[1] + '"><span class="art-ini">' + esc(initials(c.player)) + "</span>" + (meta ? '<span class="art-meta">' + esc(meta) + "</span>" : "") + "</span>";
  }
  function thumb(c, cls) {
    return '<span class="thumb ' + (c.image ? "has-photo" : "ph") + (cls ? " " + cls : "") + '">' + artFace(c) +
      (c.image ? '<img src="' + esc(c.image) + '" alt="' + esc((c.player || "") + " card photo") + '" loading="lazy" decoding="async">' : "") + "</span>";
  }
  function gradeWord(g) {
    var n = parseFloat(g);
    return n >= 9.5 ? "Gem Mt" : n === 9 ? "Mint" : n >= 8 ? "NM-Mt" : n >= 7 ? "NM" : "";
  }
  // Graded cards sit in a slab with a label plate, raw cards in a toploader,
  // memorabilia in a frame. Autos and numbered cards get a refractor edge.
  function slab(c, size) {
    var kind = c.is_merch ? "merch" : c.graded ? "graded" : "raw";
    var chase = !c.is_merch && (c.auto || c.serial_run), photoSlab = kind === "graded" && !!c.image;
    var plate = kind === "graded" && !photoSlab ? '<span class="slab-plate"><span class="sp-l"><span>' + esc([c.year, c.set || c.brand].filter(Boolean).join(" ")) + "</span><small>" + esc(c.player || "") + '</small></span><span class="sp-r"><small>' + esc([c.grader, gradeWord(c.grade)].filter(Boolean).join(" ")) + "</small><b>" + esc(c.grade || "") + "</b></span></span>" : "";
    return '<span class="slab slab-' + kind + (photoSlab ? " photo-slab" : "") + " slab-" + (size || "md") + " " + tierKey(c) + (chase ? " chase" : "") + '">' + plate + '<span class="slab-window">' + thumb(c) + "</span></span>";
  }
  // The same selected period follows the collection, its movers and a card.
  // These are dated SAVED values; source resets and missing history are not returns.
  function cardMovement(c) { return Movement.card(c, state.valuePeriod); }
  function movePct(n) { return n == null ? "—" : (n > 0 ? "+" : n < 0 ? "−" : "") + (n && Math.abs(n) < 0.01 ? "<0.01" : Math.abs(n).toFixed(n && Math.abs(n) < 0.1 ? 2 : 1)) + "%"; }
  function moveMoney(n) { return n == null ? "—" : (n > 0 ? "+" : n < 0 ? "−" : "") + money(Math.abs(n)); }
  function moveArrow(m) { return m.direction === "up" ? "↗ " : m.direction === "down" ? "↘ " : ""; }
  function movementGap(m) {
    return ({ source_changed: "New price source", value_mismatch: "History needs update", rebased: "Value reset", no_history: "History needed", insufficient_history: "More history needed", unpriced: "Value needed", sold: "Sold" })[m.status] || "More history needed";
  }
  function periodControls(change, label) {
    var wrap = el('<div class="period-control" role="group" aria-label="' + esc(label || "Value history period") + '"></div>');
    Movement.PERIODS.forEach(function (p) {
      var b = el('<button type="button" data-period="' + p.key + '" aria-pressed="' + (state.valuePeriod === p.key) + '" title="' + (p.days ? p.days + " days ending at the latest saved observation" : "Available history since the last price-source reset") + '">' + esc(p.label) + '</button>');
      b.onclick = function () { state.valuePeriod = p.key; saveViewPrefs(); change(); };
      wrap.appendChild(b);
    });
    return wrap;
  }
  function refreshPeriodView() {
    rememberView(); render(true);
    var b = document.querySelector('.period-control [data-period="' + state.valuePeriod + '"]');
    if (b) b.focus({ preventScroll: true });
  }
  function moveStamp(m) { return m.asOf ? (m.stale ? "Older · " : "") + (m.approximate || state.valuePeriod === "ALL" ? savedDate(m.baselineDate) + "–" : "Through ") + savedDate(m.asOf) : "No dated comparison"; }
  function movementHtml(m, withChart) {
    if (!m.available) return '<span class="value-trend unavailable"><b>—</b><small>' + esc(movementGap(m)) + '</small></span>';
    return '<span class="value-trend ' + m.direction + '"><b>' + moveArrow(m) + movePct(m.pct) + '</b><small>' + moveMoney(m.delta) + ' · ' + esc(state.valuePeriod === "ALL" ? "since " + savedDate(m.baselineDate) : (m.approximate ? "≈" : "") + state.valuePeriod) + '</small>' +
      (withChart ? Charts.sparkline(m.points, 116, 30, { area: true, time: true, direction: m.direction }) : "") + '</span>';
  }
  function setMovementFilter(key) {
    state.inventoryMovement = key;
    if(state.tab!=="collection") { caseReset(); state.q = ""; state.bucket = "All";
      state.inventoryStatus = "all"; state.inventoryType = "all"; state.inventorySport = "all"; state.inventoryTier = "all"; }
    saveViewPrefs();
    if (state.tab === "collection") { rememberView(); render(true); }
    else setTab("collection");
  }
  function movementOverview() {
    var held = heldCards(), p = Movement.portfolio(held, state.valuePeriod), total = sumRef(held);
    var dir = p.pct > 0 ? "up" : p.pct < 0 ? "down" : "flat";
    var photos = held.filter(function (c) { return !!c.image; }).sort(function (a, b) { return (Selling.reference(b) || 0) - (Selling.reference(a) || 0); }).slice(0, 3);
    var sec = el('<section class="value-overview" aria-label="Collection value movement"><div class="value-overview-top"><button class="vault-total" type="button" aria-label="Open collection value breakdown"><span class="eyebrow">YOUR COLLECTION</span><strong>' + money0(total) + '</strong><span>' + held.length + ' items · saved value ' + icon("chevron") + '</span></button><div class="vault-photo-stack" aria-label="Featured cards"></div></div><div class="value-overview-chart"><div class="movement-heading"><div><span class="movement-title">Saved value change</span><div class="movement-result ' + dir + '"><strong>' + (p.available ? movePct(p.pct) : "—") + '</strong><span>' + (p.available ? moveMoney(p.delta) : "Needs comparable history") + '</span></div></div><div class="period-slot"></div></div></div><div class="movement-foot"></div></section>');
    sec.querySelector('.vault-total').onclick = openVaultBreakdown;
    heroSold(sec);
    photos.forEach(function (c) {
      var b = el('<button type="button" data-sku="' + esc(c.sku) + '" aria-label="Open ' + esc(c.player) + ' card">' + thumb(c) + '</button>');
      b.onclick = function () { openModal(c); }; sec.querySelector('.vault-photo-stack').appendChild(b);
    });
    sec.querySelector('.period-slot').appendChild(periodControls(refreshPeriodView));
    var chart = sec.querySelector('.value-overview-chart');
    sec.querySelector('.movement-title').textContent='Comparable value change';
    chart.appendChild(areaSlot(p.points, { h: 132, label: "Comparable holdings saved value, " + state.valuePeriod, cls: "movement-chart " + dir, empty: "Choose a shorter period while more history builds.", padL: 42 }));
    chart.appendChild(el('<p class="movement-coverage">' + (p.available ? money(p.trackedValue) + ' tracked · ' : '') + p.eligible + ' of ' + held.length + ' items' + (p.available ? '<br>' + (p.stale ? 'Older · ' : '') + (p.approximate ? '≈' + esc(state.valuePeriod) + ' · ' : '') + esc(savedDate(p.observedFrom)) + '–' + esc(savedDate(p.asOf)) : '') + '</p>'));
    var foot = sec.querySelector('.movement-foot'), filters = el('<div class="movement-filters" role="group" aria-label="Filter by value movement"></div>');
    [["all", "All", held.length], ["up", "Rising", p.risers.length], ["down", "Falling", p.fallers.length], ["flat", "Unchanged", p.flat.length], ["unavailable", "Needs history", p.unavailable.length]].forEach(function (v) {
      var selected = state.tab === "collection" && state.inventoryMovement === v[0];
      var b = el('<button type="button" class="movement-filter ' + v[0] + (selected ? ' selected' : '') + '" aria-pressed="' + selected + '" aria-label="Show ' + esc(v[1]) + ' inventory"><b>' + v[2] + '</b><span>' + v[1] + '</span></button>');
      b.onclick = function () { setMovementFilter(v[0]); }; filters.appendChild(b);
    });
    foot.appendChild(filters);
    var details = el('<details class="movement-method"><summary>How changes are measured</summary><p>Periods end at the latest dated saved value, not a live quote. Each card shows its observation date. The collection line uses the same comparable items and dates, excluding added or sold items, source changes and price corrections. Missing history is never a 0% return.</p><p>' + (p.available ? esc(p.eligible + ' items, ' + money(p.trackedValue) + ' in tracked value. Dates: ' + savedDate(p.observedFrom) + '–' + savedDate(p.observedTo) + '.') : 'No common comparable window for this period.') + ' Saved values can be carried forward between checks. These changes are before selling costs and are not investment returns.</p></details>');
    if (p.points.length) details.appendChild(twinTable(p.points, "Tracked saved value", "See dated values", money, true));
    foot.appendChild(details);
    return sec;
  }
  function movementLeaders() {
    var p = Movement.portfolio(heldCards(), state.valuePeriod);
    var sec = el('<section class="movement-leaders" aria-label="Rising and falling cards"></section>');
    function big(list) { return list.filter(function (e) { return bigMove(e.movement); }); }
    if (!big(p.risers).length && !big(p.fallers).length) return quietMovers(sec, p);
    [["up", "Top riser", big(p.risers), p.risers], ["down", "Top faller", big(p.fallers), p.fallers]].forEach(function (v) {
      var e = v[2][0];
      if (!e) {
        var small = v[3].length - v[2].length, up = v[0] === 'up';
        sec.appendChild(el('<div class="leader-card quiet"><span class="leader-label">' + v[1] + ' · ' + esc(state.valuePeriod) + '</span><b>No ' + (up ? 'rise' : 'drop') + ' of $' + MIN_MOVE + ' or more</b><small>' + small + (small === 1 ? ' card ' : ' cards ') + (up ? 'rose' : 'fell') + ' by less than $' + MIN_MOVE + '</small></div>'));
        return;
      }
      var c = e.card, m = e.movement;
      var b = el('<button class="leader-card ' + v[0] + '" type="button" aria-label="Open ' + esc(c.player) + ', ' + movePct(m.pct) + ' saved value change"><span class="leader-label">' + v[1] + ' · ' + esc(state.valuePeriod) + '</span><span class="leader-main">' + thumb(c) + '<span><b>' + esc(c.player) + '</b><strong>' + moveArrow(m) + movePct(m.pct) + '</strong><small>' + moveMoney(m.delta) + ' · ' + displayPrice(Selling.reference(c)) + ' value</small></span></span><span class="leader-chart">' + Charts.sparkline(m.points, 180, 30, { area: true, time: true, direction: m.direction }) + '<small>' + esc(moveStamp(m)) + '</small></span></button>');
      b.dataset.sku=c.sku;b.onclick = function () { openModal(c); }; sec.appendChild(b);
    });
    return sec;
  }
  // A price saved after a sale says nothing about the card before it. Without a sale date
  // no price can be placed on either side.
  function pricesUpToSale(c) {
    return c.sold_date ? series(c).filter(function (p) { return p.d <= c.sold_date; }).map(function (p) { return { d: p.d, v: p.p, c: p.c }; }) : [];
  }
  function earlierPrices(points, label) {
    const block = el('<div class="cv-past"><strong>'+esc(label)+' · '+points.length+'</strong></div>');
    if (points.length > 1) block.appendChild(areaSlot(points, {
      h:128, label:label, cls:'movement-chart', observations:true, fmt:money
    }));
    block.appendChild(twinTable(points, 'Saved value', 'See earlier records', money));
    return block;
  }

  function cardMovementPanel(c) {
    var section = el('<section class="dsec card-movement" aria-label="Card value history"></section>');
    function draw() {
      var m = cardMovement(c);
      var summary = document.querySelector('#modal .vb-value');
      if(summary){var old=summary.querySelector('.chg');if(old)old.remove();summary.insertAdjacentHTML('beforeend',changeChip(c));}
      section.innerHTML = '<div class="card-movement-head"><h3>Value movement</h3></div><div class="card-movement-value ' + m.direction + '"><strong>' + (m.available ? moveArrow(m) + movePct(m.pct) : '—') + '</strong><span>' + (m.available ? moveMoney(m.delta) + ' · ' + esc(moveStamp(m)) : esc(movementGap(m))) + '</span></div>';
      section.querySelector('.card-movement-head').appendChild(periodControls(function () { draw(); }, "Card history period"));
      if (m.available) {
        section.appendChild(areaSlot(m.points.map(function (p) { return { d: p.d, v: p.p }; }), { h: 158, label: c.player + ' saved value history', cls: 'movement-chart ' + m.direction, fmt: money, tickFmt: function (v) { return Math.abs(v) < 10 ? money(v) : money0(v); } }));
        section.appendChild(el('<p class="chart-note">' + esc(m.sourceLabel) + ' · ' + esc(savedDate(m.baselineDate)) + '–' + esc(savedDate(m.currentDate)) + (m.approximate ? '. Uses the last saved value before the period began.' : '.') + (m.carriedForward ? ' The latest check kept the saved value.' : '') + ' Before selling costs.</p>'));
        section.appendChild(twinTable(m.points.map(function (p) { return { d: p.d, v: p.p }; }), "Saved value", "See the dated values · " + m.points.length, money, true));
      } else {
        section.appendChild(el('<p class="movement-empty">' + esc(m.reason || 'A comparable dated value is needed before a percentage can be shown.') + '</p>'));
        if (state.valuePeriod !== 'ALL') {
          var all = Movement.card(c, 'ALL');
          if (all.available) { var more = el('<button class="button secondary small" type="button">See available history</button>'); more.onclick = function () { state.valuePeriod = 'ALL'; saveViewPrefs(); draw(); }; section.appendChild(more); }
        }
      }
      var raw = series(c).map(function (p) { return { d: p.d, v: p.p, c: p.c }; });
      if (raw.length && (!m.available || m.resetDate)) {
        var history = el('<details class="earlier-values"><summary>Earlier values & source changes</summary><p class="chart-note">' + (overlaid(c) ? 'These earlier estimates use a different source from the current value. They are not included in returns.' : 'Hollow points mark price corrections. Earlier sources and reset points are excluded from the movement above.') + '</p></details>');
        if (!m.available) history.open = true;
        history.appendChild(earlierPrices(raw,'Historical observations'));
        history.addEventListener('toggle', function () { if (history.open) hydrate(history); });
        section.appendChild(history);
      }
      hydrate(section);
      var focused = section.querySelector('[data-period="' + state.valuePeriod + '"]');
      if (document.contains(section) && focused) focused.focus({ preventScroll: true });
    }
    draw(); return section;
  }
  function slabTile(c) {
    var ref = Selling.reference(c), ask = Selling.amount((c.owner_listing || {}).asking_price), listed = Selling.listed(c), m = cardMovement(c);
    var price = exhibitMoney(ref);
    var b = el('<button class="slab-tile movement-tile" type="button" data-sku="' + esc(c.sku) + '" aria-label="' + esc((c.player || "Card") + ", " + (ref == null ? "no saved value" : price) + ', ' + (m.available ? movePct(m.pct) + ' in ' + state.valuePeriod : movementGap(m))) + '"><span class="slab-stage">' + slab(c) + (!c.image ? '<span class="photo-needed">Photo needed</span>' : '') + '</span><span class="tile-meta"><span class="tile-name">' + esc(c.player) + '</span><span class="tile-set">' + esc(subline(c)) + '</span><span class="tile-grade">' + esc(c.graded ? c.grader + ' ' + c.grade : c.is_merch ? 'Memorabilia' : 'Raw') + (c.serial_run ? ' · /' + esc(c.serial_run) : '') + '</span><span class="tile-money"><b>' + price + '</b></span>' + movementHtml(m, true) + '<span class="value-observed">' + esc(m.available ? moveStamp(m) : basisText(c, mySold(c))) + '</span>' + (listed ? '<span class="tile-flag">On eBay' + (ask != null ? ' · ' + exhibitMoney(ask) : '') + askChip(c) + '</span>' : '') + '</span></button>');
    b.onclick = function () { openModal(c); }; return b;
  }
  function cardRow(c) {
    var ref = Selling.reference(c), m = cardMovement(c);
    var price = exhibitMoney(ref);
    var b = el('<button class="card-row movement-row" type="button" data-sku="' + esc(c.sku) + '">' + slab(c, "sm") + '<span class="row-main"><b>' + esc(c.player) + '</b><small>' + esc(subline(c)) + '</small>' + badges(c) + askChip(c) + '<span class="value-observed">' + esc(m.available ? moveStamp(m) : basisText(c, mySold(c))) + '</span></span><span class="row-money"><b>' + price + '</b>' + movementHtml(m, true) + '</span></button>');
    b.onclick = function () { openModal(c); }; return b;
  }

  // ---------- page pieces ----------
  function pageHead(title, sub) { return el('<header class="page-head"><h1>' + esc(title) + "</h1>" + (sub ? "<p>" + esc(sub) + "</p>" : "") + "</header>"); }
  function sectionHead(title, sub, button, fn) {
    var frag = document.createDocumentFragment();
    var h = el('<div class="section-head"><h2 class="section-title">' + esc(title) + "</h2>" + (button ? '<button class="link-btn" type="button">' + esc(button) + icon("chevron") + "</button>" : "") + "</div>");
    if (fn && button) h.querySelector("button").onclick = fn;
    frag.appendChild(h);
    if (sub) frag.appendChild(el('<p class="section-sub">' + esc(sub) + "</p>"));
    return frag;
  }
  function segment(options, selected, fn) {
    var s = el('<div class="cv-segments" role="group" aria-label="Choose view"></div>');
    options.forEach(function (o) {
      var on = selected === o[0];
      var b = el('<button type="button" class="' + (on ? "on" : "") + '" aria-pressed="' + on + '">' + esc(o[1]) + (o[2] != null ? " <b>" + esc(o[2]) + "</b>" : "") + "</button>");
      b.onclick = function () { fn(o[0]); };
      s.appendChild(b);
    });
    return s;
  }
  function goInventory(filter, query, playerCard) {
    caseReset();
    state.inventoryType = "all"; state.inventoryStatus = "all"; state.inventoryTier = "all"; state.inventorySport = "all";
    state.inventoryMovement = "all";
    state.q = query || ""; state.bucket = "All";
    journey.positions.gallery=0;
    if (playerCard) {
      caseFilter.player=playerCard.player;
      caseSelect(playerCard.sku);
      journey.positions.collection=0;
    }
    if (filter === "listed" || filter === "unlisted") state.inventoryStatus = filter;
    else if (filter === "t1" || filter === "t2" || filter === "t3") state.inventoryTier = filter;
    else if (filter && filter !== "all") state.inventoryType = filter;
    saveViewPrefs();
    setTab("collection");
  }

  // ---------- Today ----------
  function guilloche() {
    var p = "";
    for (var i = 0; i < 12; i++) { var y = 12 + i * 10; p += '<path d="M0 ' + y + " C70 " + (y - 16) + " 130 " + (y + 16) + " 200 " + y + " S330 " + (y - 16) + " 400 " + y + " S530 " + (y + 16) + " 600 " + y + '"/>'; }
    return '<svg class="guilloche" viewBox="0 0 600 140" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + p + "</svg>";
  }
  function vaultHero() {
    var d = state.data, held = heldCards(), total = num(d.summary.total_value), hist = historyPoints();
    var graded = held.filter(function (c) { return c.graded && !c.is_merch; }).length;
    var autos = held.filter(function (c) { return !!c.auto; }).length, listed = held.filter(Selling.listed).length;
    var asOf = hist.length ? savedDate(hist[hist.length - 1].d) : "";
    var sec = el('<section class="vault-hero" aria-label="Vault value">' +
      '<button class="hero-plate" type="button" aria-label="Open the vault value breakdown"><span class="plate-l"><b>CARD VAULT</b><small>THE COLLECTION</small></span><span class="plate-r"><small>IN THE<br>VAULT</small><b>' + held.length + '</b></span><span class="plate-glint" aria-hidden="true"></span></button>' +
      '<div class="hero-body">' + guilloche() +
      '<button class="hero-tap" type="button" aria-label="Open the vault value breakdown"><span class="hero-label">Vault value' + icon("chevron") + '</span><span class="hero-value foil-text shine" data-count="' + total + '">' + money0(total) + "</span></button>" +
      '<p class="hero-sub">Saved values' + (asOf ? " as of " + esc(asOf) : "") + ". Tap for the breakdown.</p></div></section>");
    var body = sec.querySelector(".hero-body");
    body.appendChild(areaSlot(hist, { h: 150, cls: "hero-chart", animate: true, label: "Vault value over time", padL: 42 }));
    body.appendChild(el('<p class="chart-note">The line moves when cards are added, sold or re-priced, so it is not market performance.</p>'));
    var chips = el('<div class="hero-chips"></div>');
    [["graded", graded, "graded"], ["auto", autos, "autographs"], ["listed", listed, "on eBay"]].forEach(function (x) {
      var b = el('<button class="stat-chip" type="button"><b>' + x[1] + "</b><span>" + x[2] + "</span></button>");
      b.onclick = function () { goInventory(x[0]); };
      chips.appendChild(b);
    });
    body.appendChild(chips);
    sec.querySelector(".hero-plate").onclick = openVaultBreakdown;
    sec.querySelector(".hero-tap").onclick = openVaultBreakdown;
    return sec;
  }
  function openVaultBreakdown() {
    var held = pricedHeld(), total = sumRef(held), hist = historyPoints();
    var tiers = '<section class="sheet-section"><h3>By price tier</h3>' + Charts.stackedBar(tierSegments(held), { label: "Vault value by price tier" }) + "</section>";
    var segs = basisSegments(held), strong = segs[0].value + segs[1].value;
    var conf = '<section class="sheet-section"><h3>How sure the values are</h3><p class="insight"><b>' + (total ? Math.round(strong / total * 100) : 0) + "%</b> comes from real sold prices or PSA.</p>" + Charts.stackedBar(segs, { label: "Vault value by pricing source" }) + "</section>";
    var sports = '<section class="sheet-section"><h3>By sport</h3>' + Charts.barList((state.data.summary.sport_stats || []).map(function (g) { return { label: g.name, note: g.count + (g.count === 1 ? " item" : " items"), value: g.value }; })) + "</section>";
    var over = el('<section class="sheet-section"><h3>Over time</h3><p class="section-note">Cards added, sold and re-priced all move this line. Hollow dots mark re-pricing days.</p></section>');
    over.appendChild(areaSlot(hist, { h: 190, label: "Vault value over time" }));
    over.appendChild(twinTable(hist));
    openInfo("Vault value", money0(total) + " across " + held.length + " priced cards and pieces", [estProfitSection(state.data.summary), tiers, conf, sports, over]);
  }
  // Est. profit tile: NET (after fees, label, supplies) if every held card with a
  // known cost sold at its saved value, plus how much of it rests on EST/ASKING.
  function estProfitSection(s) {
    var n = num(s.profit), soft = s.profit_soft_share, pct = soft == null ? null : Math.round(soft * 100);
    return '<section class="sheet-section"><h3>Est. profit</h3><div class="kpi-row"><div class="kpi"><span>Est. net profit</span><b class="' + (n < 0 ? "down-text" : "up-text") + '">' + (n < 0 ? "−≈" : "≈") + money0(Math.abs(n)) + "</b><small>After fees &amp; shipping · " + (s.cost_count | 0) + " cards with a cost</small></div>" +
      '<div class="kpi"><span>Rests on EST / asking</span><b>' + (pct == null ? "—" : pct + "%") + "</b>" + (pct == null ? "" : Charts.meter(pct, 100, { label: "Share of the estimate on EST or asking values" })) + "<small>Not real sold prices</small></div></div></section>";
  }
  // The tape: real, dated things that happened — your sales, your live asks,
  // sold prices you recorded in the last 90 days, and genuine value moves.
  // Nothing on it is a forecast, and it skips anything it cannot price.
  function tapeEvents() {
    var ev = [];
    state.data.cards.forEach(function (c) {
      var o = c.owner_listing || {};
      if (c.sold && num(c.sold_price) > 0) ev.push({ d: String(c.sold_date || ""), k: "Sold", cls: "k-sold", c: c, text: money0(c.sold_price) });
      if (Selling.listed(c) && Selling.amount(o.asking_price)) {
        var when = (o.events || []).filter(function (e) { return e.type === "listed"; }).map(function (e) { return String(e.occurred_at || "").slice(0, 10); }).sort().pop() || "";
        ev.push({ d: when, k: "Listed", cls: "k-listed", c: c, text: money0(o.asking_price) });
      }
      var recent = Selling.soldRows(c).filter(function (r) { return r.recent; });
      if (recent.length) {
        var day = recent[0].d, same = recent.filter(function (r) { return r.d === day; }).map(function (r) { return r.p; });
        var lo = Math.min.apply(null, same), hi = Math.max.apply(null, same);
        ev.push({ d: day, k: same.length > 1 ? same.length + " comps" : "Comp", cls: "k-comp", c: c, text: lo === hi ? money0(lo) : money0(lo) + "–" + money0(hi) });
      }
    });
    ev.sort(function (a, b) { return b.d.localeCompare(a.d); });
    return moverCards().slice(0, 4).map(function (c) { var m=cardMovement(c);return { d: m.asOf, k: "Value", cls: "k-moved", c: c, text: displayPrice(Selling.reference(c)), chip: true }; }).concat(ev).slice(0, 12);
  }
  function ticker() {
    var events = tapeEvents();
    if (events.length < 2) return null;
    var reel = events.slice();
    while (reel.length < 10) reel = reel.concat(events);
    function items(hiddenSet) {
      return reel.map(function (e, i) {
        var hidden = hiddenSet || i >= events.length;
        return '<button class="tick" type="button" data-sku="' + esc(e.c.sku) + '"' + (hidden ? ' tabindex="-1" aria-hidden="true"' : "") + '><span class="tick-k ' + e.cls + '">' + esc(e.k) + "</span>" + esc(shortName(e.c)) + " <b>" + e.text + "</b>" + (e.chip ? changeChip(e.c) : "") + (e.d ? "<small>" + esc(savedDate(e.d)) + "</small>" : "") + "</button>";
      }).join("");
    }
    var sec = el('<section class="ticker" aria-label="Latest activity"><span class="ticker-label">' + icon("pulse") + 'Latest</span><div class="ticker-track"><div class="ticker-run"><div class="ticker-set">' + items(false) + '</div><div class="ticker-set" aria-hidden="true">' + items(true) + "</div></div></div></section>");
    sec.querySelectorAll(".tick").forEach(function (b) { b.onclick = function () { var c = findCard(b.getAttribute("data-sku")); if (c) openModal(c); }; });
    sec.addEventListener("touchstart", function () { sec.classList.add("paused"); }, { passive: true });
    sec.addEventListener("touchend", function () { setTimeout(function () { sec.classList.remove("paused"); }, 1500); }, { passive: true });
    return sec;
  }
  // v66: the ticker is pinned under the top bar on every tab (sticky
  // .masthead). Rebuilt only when its content changes, so switching tabs does
  // not restart the scroll.
  function pinTicker() {
    var slot = document.getElementById("tickerSlot");
    if (!slot) return;
    var t = ticker(), key = t ? t.textContent : "";
    if (slot.getAttribute("data-key") === key) return;
    slot.innerHTML = "";
    slot.setAttribute("data-key", key);
    if (t) slot.appendChild(t);
  }
  function actionTile(label, value, unit, visual, foot, fn) {
    var b = el('<button class="action-tile" type="button"><span class="at-label">' + esc(label) + '</span><span class="at-value"><span data-count="' + value + '" data-fmt="int">' + value + "</span>" + (unit ? "<small>" + esc(unit) + "</small>" : "") + '</span><span class="at-visual">' + visual + '</span><span class="at-foot">' + esc(foot) + "</span></button>");
    b.onclick = fn;
    return b;
  }
  function reviewWeek() {
    var today = Selling.today(), base = Date.parse(today + "T12:00:00Z"), cells = [], next = null;
    var dates = Object.keys(workspace.plans).map(function (k) { return (workspace.plans[k] || {}).reviewDate; }).filter(Boolean).sort();
    for (var i = 0; i < 7; i++) {
      var dt = new Date(base + i * 86400000), iso = dt.toISOString().slice(0, 10);
      cells.push("<span><i" + (dates.indexOf(iso) >= 0 ? ' class="on"' : "") + "></i>" + "SMTWTFS".charAt(dt.getUTCDay()) + "</span>");
    }
    dates.forEach(function (d) { if (!next && d >= today) next = savedDate(d); });
    return { html: '<span class="week" aria-hidden="true">' + cells.join("") + "</span>", next: next };
  }
  function radarMini(n) {
    var blips = "";
    for (var i = 0; i < Math.min(n, 5); i++) { var a = (i * 72 + 30) * Math.PI / 180, r = 9 + i * 2.5; blips += '<circle class="blip" cx="' + (23 + Math.cos(a) * r).toFixed(1) + '" cy="' + (23 + Math.sin(a) * r).toFixed(1) + '" r="3"/>'; }
    return '<svg class="radar-mini" viewBox="0 0 46 46" aria-hidden="true" focusable="false"><circle cx="23" cy="23" r="21"/><circle cx="23" cy="23" r="13"/><circle cx="23" cy="23" r="5"/><path d="M23 23 39 9"/>' + blips + "</svg>";
  }
  // v69: plans built from eBay offer emails. Public data carries only the amount
  // and timing; the buyer never appears. Review-only: nothing acts on eBay.
  function offerWhen(ms) { try { return new Intl.DateTimeFormat("en-US", {timeZone:"America/New_York", weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"}).format(new Date(ms)) + " ET"; } catch (e) { return "time unknown"; } }
  function builtPlanBlock(c, withName) {
    var plan = Selling.builtPlan(c, defaultOfferAssumptions()), o = c.owner_listing || {};
    if (!plan) return "";
    if (plan.kind === "history") return '<p class="section-note bp-history">Best offer so far <b>' + displayPrice(plan.best.amount) + "</b> on " + esc(offerWhen(plan.best.at)) + " (ended)" + (plan.count > 1 ? " · " + plan.count + " offers by email" : "") + ".</p>";
    var tile = function (title, q, on, extra) { return q ? '<div class="bp-tile' + (on ? " on" : "") + '"><span>' + esc(title) + "</span><b>" + (q.proceeds == null ? "—" : money(q.proceeds)) + "</b><small>" + (q.proceeds == null ? "net unknown" : "you keep" + (q.profit == null ? " · cost unknown" : " · profit " + money(q.profit))) + (extra ? "<br>" + esc(extra) : "") + "</small></div>" : ""; };
    var more = plan.counterQuote && plan.offerQuote && plan.counterQuote.proceeds != null && plan.offerQuote.proceeds != null ? "+" + money(plan.counterQuote.proceeds - plan.offerQuote.proceeds) + " if they take it" : "";
    return '<div class="built-plan">' + (withName ? '<h3 class="bp-name">' + esc(c.player) + ' <small>' + esc(subline(c)) + "</small></h3>" : "") +
      '<div class="bp-head"><span class="signal amber">eBay offer ' + displayPrice(plan.offer.amount) + '</span><b>' + esc(plan.label) + "</b></div>" +
      '<p class="bp-expiry">' + (plan.offer.expiryKnown ? "Expires about " + esc(offerWhen(plan.offer.expires)) : "Expiry not confirmed. Check eBay") + (plan.offer.expiresNote ? " · eBay email: " + esc(plan.offer.expiresNote) : "") + "</p>" +
      '<div class="bp-tiles">' + tile("Accept " + displayPrice(plan.offer.amount), plan.offerQuote, plan.recommendation === "accept") + tile(plan.counter == null ? "" : "Counter " + displayPrice(plan.counter), plan.counter == null ? null : plan.counterQuote, plan.recommendation === "counter", more) + "</div>" +
      '<ul class="bp-why">' + plan.reasons.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>" +
      '<details class="bp-note"><summary>How this plan is built</summary><p>At or above the saved value leans accept. Below it leans a counter halfway to your ask, never under the saved value. Net uses your saved selling-cost rates, not eBay’s final invoice. A counter replaces the buyer’s offer on eBay. Offers come from your eBay emails; the buyer is never stored.</p></details>' +
      (o.url ? '<div class="button-row"><a class="button small" href="' + safeBuyLink(o.url) + '" target="_blank" rel="noopener">Respond on eBay' + icon("external") + "</a></div>" : "") + "</div>";
  }
  function liveOfferCards() { return heldCards().filter(function (c) { return !!Selling.liveOffer(c); }); }
  function nextMoves() {
    var batch = eligibleCards(), listed = heldCards().filter(Selling.listed);
    var asks = listed.reduce(function (n, c) { return n + (Selling.amount((c.owner_listing || {}).asking_price) || 0); }, 0);
    var premium = Selling.premium(state.data.cards, workspace.plans, workspace.limit, null, workspace.includeSpecial);
    var due = premium.filter(function (x) { return x.plan.key === "due" || x.plan.key === "offer"; }).length, buys = qualifiedBuys().length, targets = (state.data.targets || []).length;
    var sec = el('<section class="moves-section" aria-label="Next moves"></section>');
    sec.appendChild(sectionHead("Next moves"));
    liveOfferCards().slice(0, 3).forEach(function (c) { sec.appendChild(el('<article class="bp-card">' + builtPlanBlock(c, true) + "</article>")); });
    var grid = el('<div class="action-grid"></div>');
    var fan = "";
    for (var i = 0; i < Math.min(5, batch.length); i++) fan += '<i style="--i:' + i + '"></i>';
    grid.appendChild(actionTile(batch.length >= 2 ? "Ready to bundle" : "Bundle candidates", batch.length, batch.length === 1 ? "card" : "cards", '<span class="fan" aria-hidden="true">' + fan + "</span>", batch.length >= 2 ? money(sumRef(batch)) + " in saved values" : "Raise the lot limit to find more", function () { goSell("lots"); }));
    var dots = "";
    for (var j = 0; j < Math.min(8, listed.length); j++) dots += "<i></i>";
    grid.appendChild(actionTile("On eBay now", listed.length, listed.length === 1 ? "listing" : "listings", listed.length ? '<span class="dotrow" aria-hidden="true">' + dots + "</span>" : "", listed.length ? "Your asks total " + money0(asks) : "Nothing listed yet", function () { goSell("listings"); }));
    var week = reviewWeek();
    grid.appendChild(actionTile("Reviews due", due, "", week.html, due ? "Open your plans" : week.next ? "Next review " + week.next : "No review dates set", function () { goSell("plan"); }));
    grid.appendChild(actionTile("Buy radar", buys, "ready", radarMini(buys), targets + " targets watched", function () { state.buyMode = buys ? "radar" : "targets"; setTab("radar"); }));
    sec.appendChild(grid);
    var offerImport = el('<button class="text-button offer-import-shortcut" type="button">Import a private offer plan ' + icon("arrow") + "</button>");
    offerImport.onclick = openOfferImport;
    sec.appendChild(offerImport);
    return sec;
  }
  function showcase() {
    var top = pricedHeld().sort(function (a, b) { return (Selling.reference(b) || 0) - (Selling.reference(a) || 0) || String(a.sku).localeCompare(String(b.sku)); }).slice(0, 8);
    if (!top.length) return null;
    var sec = el('<section class="showcase" aria-label="Top of the vault"></section>');
    sec.appendChild(sectionHead("Top of the vault", null, "All cards", function () { goInventory("all"); }));
    var rail = el('<div class="showcase-rail"></div>');
    top.forEach(function (c) { rail.appendChild(slabTile(c)); });
    sec.appendChild(rail);
    return sec;
  }
  function valueTwin(cards) {
    var total = sumRef(cards) || 1;
    var d = el('<details class="twin"><summary>See every card by value</summary><table class="twin-table"><thead><tr><th>Card</th><th>Share</th><th>Saved value</th></tr></thead><tbody></tbody></table></details>');
    var tb = d.querySelector("tbody");
    cards.slice().sort(function (a, b) { return (Selling.reference(b) || 0) - (Selling.reference(a) || 0); }).forEach(function (c) {
      var tr = document.createElement("tr"), a = document.createElement("td"), s = document.createElement("td"), v = document.createElement("td");
      a.textContent = c.player; s.textContent = Math.round((Selling.reference(c) || 0) / total * 100) + "%"; v.textContent = displayPrice(Selling.reference(c));
      tr.appendChild(a); tr.appendChild(s); tr.appendChild(v); tb.appendChild(tr);
    });
    return d;
  }
  function moneyMap() {
    var held = pricedHeld();
    if (held.length < 2) return null;
    var vals = held.map(function (c) { return Selling.reference(c) || 0; }), share = Charts.cumulativeShare(vals), total = sumRef(held);
    var k = Math.min(3, share.length), topShare = share[k - 1] ? share[k - 1].cumulative : 0;
    var sec = el('<section class="money-map" aria-label="Where the money is"></section>');
    sec.appendChild(sectionHead("Where the money is"));
    sec.appendChild(el('<p class="insight">Your top ' + k + " cards hold <b>" + Math.round(topShare * 100) + "%</b> of the vault value. Each block is sized by its saved value; tap one to open it.</p>"));
    var tm = chartSlot("tm-slot", function (w) {
      var h = w < 520 ? Math.round(w * 0.82) : Math.round(Math.min(400, w * 0.52));
      var rects = Charts.treemapLayout(held.map(function (c) { return { id: c.sku, value: Selling.reference(c) || 0 }; }), 0, 0, w, h);
      return '<div class="tm" style="height:' + h + 'px">' + rects.map(function (r) {
        var c = findCard(r.id), x = r.x + 1, y = r.y + 1, ww = Math.max(0, r.w - 2), hh = Math.max(0, r.h - 2), label = "";
        if (ww >= 84 && hh >= 50) label = '<span class="tm-name">' + esc(shortName(c)) + '</span><span class="tm-val">' + money0(r.value) + "</span>";
        else if (ww >= 46 && hh >= 26) label = '<span class="tm-val">' + Charts.compact(r.value) + "</span>";
        var img = c.image && ww >= 130 && hh >= 150 ? '<span class="tm-img"><img src="' + esc(c.image) + '" alt="" loading="lazy" decoding="async"></span>' : "";
        return '<button class="tm-tile ' + TIERS[tierKey(c)].cls + '" type="button" data-sku="' + esc(c.sku) + '" style="left:' + x.toFixed(1) + "px;top:" + y.toFixed(1) + "px;width:" + ww.toFixed(1) + "px;height:" + hh.toFixed(1) + 'px" aria-label="' + esc(c.player + ", " + money0(r.value) + ", " + Math.round(r.value / total * 100) + "% of the vault") + '">' + img + label + "</button>";
      }).join("") + "</div>";
    });
    tm._after = function (s) { s.querySelectorAll(".tm-tile").forEach(function (b) { b.onclick = function () { var c = findCard(b.getAttribute("data-sku")); if (c) openModal(c); }; }); };
    sec.appendChild(tm);
    var legend = el('<div class="tm-legend">' + Charts.stackedBar(tierSegments(held), { interactive: true, label: "Vault value by price tier" }) + "</div>");
    legend.querySelectorAll(".legend-item").forEach(function (b) { b.onclick = function () { goInventory(b.getAttribute("data-key")); }; });
    sec.appendChild(legend);
    sec.appendChild(valueTwin(held));
    return sec;
  }
  // v68: per-sale estimated net, shown under the gross figure.
  function netOf(c) { var b = Selling.saleBreakdown(c, salePolicy()); return b && b.net != null ? b.net : null; }
  function netLine(c, pr) {
    var n = netOf(c);
    if (pr == null) return "cost unknown";
    return n == null ? (pr >= 0 ? "+" : "−") + money0(Math.abs(pr)) + " profit" : (n < 0 ? "−≈" : "≈") + money0(Math.abs(n)) + " net";
  }
  function netSmall(c) { var n = netOf(c); return n == null ? "" : '<small class="net-small' + (n < 0 ? " loss" : "") + '">' + (n < 0 ? "−≈" : "≈") + money0(Math.abs(n)) + " net</small>"; }
  function soldStrip() {
    var sold = state.data.cards.filter(function (c) { return c.sold; }).sort(function (a, b) { return String(b.sold_date).localeCompare(String(a.sold_date)); });
    if (!sold.length) return null;
    var r = Selling.results(state.data.cards), m = Selling.moneySplit(state.data.cards, salePolicy()), cost = sold.reduce(function (n, c) { return n + (Selling.cost(c) || 0); }, 0);
    var sec = el('<section class="sold-section" aria-label="Sold so far"></section>');
    sec.appendChild(sectionHead("Sold so far", null, "Results", function () { setTab("value"); }));
    var p = el('<div class="panel sold-panel"><div class="sold-top"><div><p class="big-label">Sales</p><p class="big" data-count="' + r.revenue + '">' + money0(r.revenue) + '</p></div><div class="row-money"><b class="up-text">' + (m && m.net != null ? "≈" + money0(m.net) : r.gross == null ? "—" : "+" + money0(r.gross)) + "</b><small>" + (m && m.net != null ? "net profit, est." : r.gross == null ? "profit needs every cost" : "gross profit") + "</small></div></div></div>");
    if (m && r.revenue > 0) {
      p.appendChild(el('<div class="sold-split">' + moneySplitHtml(m, true) + "</div>"));
    } else if (r.gross != null && r.gross >= 0 && r.revenue > 0) {
      p.appendChild(el('<div class="sold-split"><div class="stack" role="img" aria-label="' + esc("You paid " + money0(cost) + ", profit " + money0(r.gross)) + '"><span class="stack-seg seg-cost" style="flex-grow:' + cost + '"></span><span class="stack-seg seg-profit" style="flex-grow:' + r.gross + '"></span></div><div class="split-legend"><span><i class="seg-cost"></i>You paid ' + money0(cost) + '</span><span><i class="seg-profit"></i>Profit ' + money0(r.gross) + "</span></div></div>"));
    }
    sold.slice(0, 3).forEach(function (c) {
      var cst = Selling.cost(c), pr = cst == null ? null : num(c.sold_price) - cst;
      var row = el('<button class="sale-row" type="button">' + thumb(c) + "<span><b>" + esc(c.player) + "</b><small>" + esc(savedDate(c.sold_date)) + '</small></span><span class="row-money"><b>' + money0(c.sold_price) + "</b><small>" + netLine(c, pr) + "</small></span></button>");
      row.onclick = function () { openModal(c); };
      keptBar(row, c, pr);
      p.appendChild(row);
    });
    sec.appendChild(p);
    return sec;
  }
  // ---------- Phase 3 (Jack, Dec 11 2026; tested first in the Card Vault LAB copy). Display only:
  // every figure below comes from the app's own functions (Selling.results / moneySplit / saleBreakdown,
  // Movement.portfolio, saved values, asks). No number or rule changes.
  // Today hero shows "In the vault" beside "Sold so far" (the same figures as the Sold so far card).
  function heroSold(sec) {
    if (state.tab !== "today") return;
    if (!state.data.cards.some(function (c) { return c.sold; })) return;
    var r = Selling.results(state.data.cards), m = Selling.moneySplit(state.data.cards, salePolicy());
    if (!(r.revenue > 0)) return;
    var top = sec.querySelector('.value-overview-top'), vt = top && top.querySelector('.vault-total');
    if (!vt) return;
    var profit = null, label = "", neg = false;
    if (m && m.net != null) { neg = m.net < 0; profit = (neg ? "−≈" : "≈") + money0(Math.abs(m.net)); label = "net profit, est."; }
    else if (r.gross != null) { neg = r.gross < 0; profit = (neg ? "−" : "+") + money0(Math.abs(r.gross)); label = "gross profit"; }
    var pair = el('<div class="hero-pair"></div>');
    top.insertBefore(pair, vt); pair.appendChild(vt);
    var eb = vt.querySelector('.eyebrow'); if (eb) eb.textContent = "IN THE VAULT";
    var b = el('<button class="vault-total hero-sold" type="button" aria-label="' + esc("Sold so far " + money0(r.revenue) + (profit ? ", " + profit + " " + label : "") + ". Go to the Sold so far card") + '"><span class="eyebrow">SOLD SO FAR</span><strong>' + money0(r.revenue) + '</strong><span><span class="hero-sub">' +
      (profit ? '<b class="' + (neg ? "down-text" : "up-text") + '">' + profit + '</b> ' + label : r.sold + (r.sold === 1 ? " sale" : " sales")) + '</span>' + icon("chevron") + '</span></button>');
    b.onclick = goSold;
    pair.appendChild(b);
    sec.classList.add('has-sold');
  }
  function goSold() {
    var s = document.querySelector('#view .sold-section');
    if (!s) { setTab("value"); return; }
    var mh = document.getElementById('masthead'), off = mh && getComputedStyle(mh).position === 'sticky' ? mh.getBoundingClientRect().height : 0;
    window.scrollTo({ top: window.scrollY + s.getBoundingClientRect().top - off - 10, behavior: "smooth" });
    var panel = s.querySelector('.sold-panel') || s;
    panel.classList.remove('sold-flash'); void panel.offsetWidth; panel.classList.add('sold-flash');
  }
  // While neither Top riser nor Top faller has a move of MIN_MOVE dollars or more, one short line
  // replaces the two empty boxes. The boxes come back by themselves once a card moves that much.
  function quietMovers(sec, p) {
    var nu = p.risers.length, nd = p.fallers.length;
    var when = ({ "1W": "this week", "1M": "this month", "3M": "in the last 3 months", "1Y": "this year", "ALL": "in the available history" })[state.valuePeriod] || "";
    sec.classList.add('one-line');
    var line = el('<div class="movers-line" role="group" aria-label="Top riser and Top faller, ' + esc(state.valuePeriod) + '"><span class="leader-label">Top riser · Top faller · ' + esc(state.valuePeriod) + '</span><b>No card moved $' + MIN_MOVE + ' or more' + (when ? ' ' + when : '') + '</b><span class="movers-pills">' + (nu || nd ? '<small>Under $' + MIN_MOVE + ':</small>' : '<small>For the available comparison window</small>') + '</span></div>');
    var pills = line.querySelector('.movers-pills');
    [["up", "▲ ", nu, "rose"], ["down", "▼ ", nd, "fell"]].forEach(function (v) {
      if (!v[2]) return;
      var b = el('<button type="button" class="movers-pill ' + v[0] + '" aria-label="Show the ' + v[2] + (v[2] === 1 ? ' card that ' : ' cards that ') + v[3] + ' by less than $' + MIN_MOVE + '">' + v[1] + v[2] + ' ' + v[3] + '</button>');
      b.onclick = function () { setMovementFilter(v[0]); };
      pills.appendChild(b);
    });
    sec.appendChild(line);
    return sec;
  }
  // "ask +X%" chip on a listed card that has both a saved value and an eBay ask: (ask − value) ÷ value.
  function askChip(c) {
    if (!c || c.sold || !Selling.listed(c)) return "";
    var ask = Selling.amount((c.owner_listing || {}).asking_price), ref = Selling.reference(c);
    if (ask == null || !(ref > 0)) return "";
    var pct = Math.round((ask - ref) / ref * 100);
    return '<span class="ask-chip ' + (pct > 0 ? "up" : pct < 0 ? "down" : "flat") + '" title="' + esc("eBay ask " + exhibitMoney(ask) + " vs saved value " + exhibitMoney(ref)) + '">ask ' + (pct > 0 ? "+" : pct < 0 ? "−" : "") + Math.abs(pct) + '%</span>';
  }
  // A thin bar per sale in Sold so far = the app's net estimate ÷ sale price; a loss shows in copper.
  function keptBar(row, c, pr) {
    var n = pr == null ? null : netOf(c), price = Selling.amount(c.sold_price);
    if (n == null || !(price > 0)) return;
    var pct = Math.min(100, Math.round(Math.abs(n) / price * 100)), loss = n < 0;
    if (loss) { var sm = row.querySelector('.row-money small'); if (sm) { sm.className = 'down-text kept-loss'; sm.textContent = '−' + money0(Math.abs(n)) + ' after costs'; } }
    row.classList.add('kept-row');
    row.appendChild(el('<span class="sale-kept' + (loss ? ' loss' : '') + '" role="img" aria-label="' + esc(loss ? "Lost about " + money0(Math.abs(n)) + " after costs, " + pct + "% of the sale price" : "Kept about " + money0(n) + ", " + pct + "% of the sale price") + '"><span class="sale-kept-tr"><i style="width:' + pct + '%"></i></span><small>' + (loss ? '−' + pct + '%' : pct + '% kept') + '</small></span>'));
  }
  // The same rows drive each summary, its formula and the matching receipts.
  function exhibitMoney(v) {
    return v == null || !Number.isFinite(v) ? "—" : (v < 0 ? "−" : "") + money(Math.abs(v));
  }
  function exhibitMetricData(cards, policy) {
    var held = cards.filter(Selling.held), sold = cards.filter(c => !Selling.held(c));
    var listed = held.filter(Selling.listed);
    function row(c, v, note) { return {card:c, value:v, note:note}; }
    function metric(name, detail, rows, subtitle, complete) {
      var counted = rows.filter(r => r.value != null);
      var total = !counted.length || (complete && counted.length !== rows.length)
        ? null : Selling.round(counted.reduce((sum, r) => sum + r.value, 0));
      return {name:name, detail:detail, rows:rows, value:total, sub:subtitle(counted.length)};
    }
    function result(c) {
      var owned = Selling.held(c);
      return Selling.saleBreakdown(owned ? {sku:c.sku, sold:true, sold_price:Selling.reference(c), cost:c.cost} : c, policy);
    }
    function mathRow(c, beforeCost) {
      var b = result(c), cost = Selling.cost(c);
      if (!b) return row(c, null, 'Price or fee basis unavailable');
      var note = exhibitMoney(b.price)+' less '+exhibitMoney(b.fees)+(b.feesReal?' recorded':' est.')+' fees, '+exhibitMoney(b.label)+(b.labelReal?' recorded label':' est. label')+' and '+exhibitMoney(b.supplies)+' supplies';
      if (!beforeCost) note += cost == null ? ' · Unknown cost' : ' and '+exhibitMoney(cost)+' cost';
      return row(c, beforeCost ? Selling.round(b.price-b.sellCosts) : b.net, note);
    }
    var costed = held.filter(c => Selling.cost(c) != null);
    var unreal = costed.filter(c => Selling.reference(c)>0 && Selling.cost(c)>0).map(c=>mathRow(c,false));
    return {
      vault:metric('Collection value','Saved references for held cards and memorabilia. Missing values are excluded. Asking prices, estimates and reported sales have different sources.',held.map(c=>row(c,Selling.reference(c),basisText(c,mySold(c)))),n=>n===held.length?held.length+' held':n+' of '+held.length+' valued'),
      cost:metric('Known cost','Recorded purchase costs of current inventory only. Items missing a cost cannot contribute to the profit estimate.',costed.map(c=>row(c,Selling.cost(c),c.cost_local?'My Numbers · on this device':'Recorded cost')),n=>n+' of '+held.length+' held'),
      net:metric('Est. unrealized','Estimated net at the saved value, after fees, outbound label, supplies and purchase cost. Requires both a recorded cost and a saved price.',unreal,n=>'Net · '+n+' of '+held.length, true),
      profit:metric('Est. realized net','Recorded sales less fees, labels, supplies and cost. Estimates apply where actual selling expenses are missing. A missing cost leaves the total unknown.',sold.map(c=>mathRow(c,false)),n=>n+' of '+sold.length+' sales',true),
      sales:metric('Gross sales','Recorded sale prices before any expenses. A sale alone does not confirm a payout.',sold.map(c=>row(c,Selling.amount(c.sold_price),c.sold_date?savedDate(c.sold_date):'Date unavailable')),n=>n+' sales',true),
      proceeds:metric('Est. proceeds','Sale price less fees, shipping labels and supplies, before acquisition cost. Payout confirmation is separate.',sold.map(c=>mathRow(c,true)),n=>n+' sales · before cost',true),
      ask:metric('Listed asks','The last recorded listing prices, separate from estimates and completed sales.',listed.map(c=>row(c,Selling.amount((c.owner_listing||{}).asking_price),'Saved value '+exhibitMoney(Selling.reference(c)))),n=>n+' of '+listed.length+' listings'),
      loss:metric('Projected losses','Only holdings with a known cost and a negative estimated return after selling costs.',unreal.filter(r=>r.value<0),n=>n+' at saved value')
    };
  }
  function exhibitLedger(metric) {
    var entry = el('<div class="ex-ledger"></div>');
    if(metric.detail)entry.appendChild(el('<p>'+esc(metric.detail)+'</p>'));
    entry.appendChild(el('<small>'+esc(state.data.generated || 'Snapshot time unavailable')+' · Includes local corrections</small>'));
    var lines = metric.rows.slice().sort((a,b)=>a.value==null?1:b.value==null?-1:b.value-a.value);
    lines.forEach(function (r) {
      var c=r.card, b=el('<button type="button">'+thumb(c)+'<span><b>'+esc(c.player)+'</b><small>'+esc(c.sku)+' · '+esc(r.note)+'</small></span><strong>'+exhibitMoney(r.value)+'</strong></button>');
      b.onclick=function(){openModal(c);};entry.appendChild(b);
    });
    if (!lines.length) entry.appendChild(el('<p>No matching items in this snapshot.</p>'));
    openInfo(metric.name, metric.value==null ? metric.sub : exhibitMoney(metric.value)+' · '+metric.sub, entry);
  }
  function exhibitTiles(data, keys) {
    var grid=el('<div class="ex-tiles"></div>');
    keys.forEach(function(k) {
      var m=data[k], color=m.value==null?'':m.value<0?'down-text':(k==='profit'||k==='net')?'up-text':'';
      var b=el('<button type="button" data-figure="'+k+'"><span>'+esc(m.name)+'</span><b class="'+color+'">'+exhibitMoney(m.value)+'</b><small>'+esc(m.sub)+'</small></button>');
      b.onclick=()=>exhibitLedger(m); grid.appendChild(b);
    });
    return grid;
  }
  var exhibitSelection='', exhibitMode='case';
  function exhibitPlayerData(card, cards) {
    var rows=(cards||[]).filter(function(c){return inPlayerCollection(c,card.player);});
    var values=rows.map(Selling.reference).filter(function(v){return v!=null;});
    return {
      rows:rows,
      count:rows.length,
      value:values.length?Selling.round(values.reduce(function(sum,v){return sum+v;},0)):null,
      valued:values.length,
      listed:rows.filter(Selling.listed).length
    };
  }
  function inPlayerCollection(c,player) {
    return !!c && !c.sold && !c.is_merch && c.player===player;
  }
  function exhibitStage() {
    var held=heldCards(), profiles=new Map();
    var photos=held.filter(c=>c.image && !c.is_merch).sort((a,b)=>Selling.reference(b)-Selling.reference(a));
    if (!photos.length) return null;
    var shell=el('<section class="ex-stage" aria-label="Collector’s showcase"></section>');
    // Reuse the controls and player totals only within this rendered snapshot.
    var paging=el('<div class="ex-paging"></div>'), selected;
    photos.forEach(function(card,n){
      var b=el('<button type="button" aria-label="Select '+esc(card.player+' '+card.sku)+'" aria-pressed="false"></button>');
      b.onclick=()=>select(n,true);
      paging.appendChild(b);
    });
    function select(i, focus) {
      var idx=(i+photos.length)%photos.length,c=photos[idx];
      exhibitSelection=c.sku;
      var player=exhibitMode==='player', colors=teamColors(c.team), ref=Selling.reference(c);
      if(player && !profiles.has(c.player)) profiles.set(c.player,exhibitPlayerData(c,held));
      var profile=player?profiles.get(c.player):null;
      var cardPrice=ref==null?'Price unknown':player?'Card '+exhibitMoney(ref):exhibitMoney(ref)+' saved';
      var bio=[c.year,c.team,c.graded?[c.grader,c.grade].join(' '):'Raw',c.serial_run?'/'+c.serial_run:''].filter(Boolean).map(esc).join(' · ');
      var set=[c.set,c.insert||c.parallel,c.card_number?'#'+c.card_number:''].filter(Boolean).map(esc).join(' · ');
      shell.style.setProperty('--club',colors[0]);shell.style.setProperty('--stripe',colors[1]);
      shell.classList.toggle('clubhouse',player);
      var playerLabel=player
        ? 'View '+profile.count+(profile.count===1?' card':' cards')+' for '+c.player
        : 'Open '+c.player+' '+c.sku;
      var playerSummary=profile?`<div class="ex-club-summary"><b>${exhibitMoney(profile.value)} saved</b><span>${profile.count} held · ${profile.listed} listed · ${profile.valued} valued</span><button class="ex-player-open" type="button">View all ${profile.count}</button></div>`:'';
      shell.innerHTML=`<div class="ex-selector"><button type="button" aria-pressed="${!player}">Display case</button><button type="button" aria-pressed="${player}">Player</button><small>${idx+1} / ${photos.length}</small></div>
        <div class="ex-scene"><div class="ex-plinth"></div></div>
        <div class="ex-bio" aria-live="polite"><small>${bio}</small><button class="ex-player-name" type="button" aria-label="${esc(playerLabel)}">${esc(c.player)}</button><p>${set}</p>${playerSummary}</div>
        <div class="ex-footer"><button type="button">Inspect slab</button><button type="button">${cardPrice}</button><button type="button">Compare</button></div>`;
      shell.querySelectorAll('.ex-selector button').forEach(function(b,n){b.onclick=function(){exhibitMode=n?'player':'case';select(idx);shell.querySelectorAll('.ex-selector button')[n].focus({preventScroll:true});};});
      var stage=shell.querySelector('.ex-scene');
      (player||photos.length===1?[0]:photos.length===2?[1,0]:[-1,1,0]).forEach(function(d){
        var n=(idx+d+photos.length)%photos.length, card=photos[n];
        var btn=el('<button class="ex-card ex-'+(d===0?'front':d===-1?'left':'right')+'" type="button" aria-label="'+(d?'Show ':'Open ')+esc(card.player+' '+card.sku)+'"><img src="'+esc(card.image)+'" alt="'+esc(card.line || card.player)+'" draggable="false"></button>');
        btn.onclick=()=>d?select(n):openModal(c);
        btn.querySelector('img').onerror=function(){this.hidden=true;btn.appendChild(el('<span>Photo unavailable</span>'));};
        stage.appendChild(btn);
      });
      shell.querySelector('.ex-footer').before(paging);
      if(selected) selected.setAttribute('aria-pressed','false');
      selected=paging.children[idx];
      selected.setAttribute('aria-pressed','true');
      if(focus)selected.focus({preventScroll:true});
      function showPlayerCards(){goInventory('all',c.player,c);}
      shell.querySelector('.ex-player-name').onclick=player?showPlayerCards:()=>openModal(c);
      var playerOpen=shell.querySelector('.ex-player-open');
      if(playerOpen) {
        playerOpen.onclick=showPlayerCards;
        playerOpen.insertAdjacentHTML('beforeend',icon('arrow'));
      }
      var actions=shell.querySelectorAll('.ex-footer button');
      actions[0].onclick=()=>caseLens(c);actions[1].onclick=()=>openModal(c);actions[2].onclick=()=>caseCompare(c);
      var start;
      stage.ontouchstart=function(e){start=e.touches.length===1?e.touches[0]:null;};
      stage.ontouchend=function(e){if(!start)return;var t=e.changedTouches[0],dx=t.clientX-start.clientX,dy=t.clientY-start.clientY;if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.4){if(e.cancelable)e.preventDefault();select(idx+(dx<0?1:-1));}};
      shell.onkeydown=function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(idx+(e.key==='ArrowRight'?1:-1),true);}};
    }
    select(Math.max(0,photos.findIndex(c=>c.sku===exhibitSelection)));
    return shell;
  }
  function exhibitWatch(metrics) {
    var box=el('<section class="ex-watch"><div><h2>Needs attention</h2><button type="button">Buy Radar '+icon('arrow')+'</button></div></section>');
    box.querySelector('button').onclick=function(){state.buyMode='radar';setTab('radar');};
    function line(ic,title,sub,count,fn) {
      var b=el('<button type="button"><i>'+icon(ic)+'</i><span><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span><strong>'+esc(count)+'</strong></button>');
      b.onclick=fn;box.appendChild(b);
    }
    var held=heldCards(), live=liveOfferCards().sort((a,b)=>Selling.liveOffer(a).expires-Selling.liveOffer(b).expires);
    var past=held.filter(c=>Selling.listed(c)&&Selling.bestOffer(c)).sort((a,b)=>Selling.bestOffer(b).amount-Selling.bestOffer(a).amount);
    var missing=held.filter(c=>Selling.cost(c)==null);
    var thin=held.filter(c=>!c.is_merch&&!Selling.soldEvidence(c).fresh);
    var sales=state.data.cards.filter(c=>c.sold).sort((a,b)=>String(b.sold_date||'').localeCompare(String(a.sold_date||'')));
    if(live.length) {
      var c=live[0], off=Selling.liveOffer(c);
      line('sell',c.player+' · offer', (off.expiryKnown?'Deadline ':'Estimated deadline ')+offerWhen(off.expires),exhibitMoney(off.amount),()=>openOfferDesk(c,off));
    } else if(past.length) {
      var p=past[0], o=Selling.bestOffer(p);
      line('sell','Replay '+shortName(p)+' offer','Past offer · simulate a counter',exhibitMoney(o.amount),()=>openOfferDesk(p,o));
    }
    if(sales.length) {
      var s=sales[0], price=Selling.amount(s.sold_price);
      line('list','Latest sale · '+shortName(s), (s.sold_date?savedDate(s.sold_date)+' · ':'')+((s.sale_costs||{}).label!=null?'Label recorded':'Check shipping costs'),price==null?'—':money0(price),()=>openModal(s));
    }
    if(metrics.loss.rows.length)line('value','Below break-even','At saved prices after expenses',metrics.loss.rows.length,()=>exhibitLedger(metrics.loss));
    if(missing.length)line('collection','Missing costs','Excluded from estimated profit',missing.length,()=>exhibitLedger({name:'Missing costs',sub:missing.length+' held',detail:'Open a record to review My Numbers. The figures below are saved values.',rows:missing.map(c=>({card:c,value:Selling.reference(c),note:'Cost unknown'}))}));
    if(thin.length)line('pulse','Review sale evidence','Few or older recorded sales',thin.length,()=>exhibitLedger({name:'Review sale evidence',sub:thin.length+' cards',detail:'Fewer than three sales in 90 days or none in the last 30 in the app’s recorded comparisons. Saved values stay unchanged. Separate research may exist.', rows:thin.map(c=>({card:c,value:Selling.reference(c),note:Selling.soldEvidence(c).count+' recent · '+BASIS[basisKey(c)].label}))}));
    return box;
  }
  function exhibitChart() {
    var held=heldCards(), p=Movement.portfolio(held,'ALL');
    var box=el('<section class="ex-chart"><div><h2>Matched holdings</h2><button type="button">History '+icon('arrow')+'</button></div></section>');
    box.querySelector('button').onclick=()=>{state.valuePeriod='ALL';saveViewPrefs();exchangeResults('History');};
    if(!p.available||p.points.length<2){box.appendChild(el('<p>More shared dates are needed for a like-for-like comparison.</p>'));return box;}
    var points=p.points, values=points.map(x=>x.v), low=Math.min.apply(null,values), high=Math.max.apply(null,values);
    function x(i){return 4+92*i/(points.length-1);}
    function y(v){return low===high?50:85-70*(v-low)/(high-low);}
    var poly=points.map((t,i)=>x(i)+','+y(t.v)).join(' ');
    var last=points[points.length-1];
    box.appendChild(el(`<div class="ex-mark"><b>${exhibitMoney(last.v)}</b><strong class="${p.delta<0?'down-text':'up-text'}">${exhibitMoney(p.delta)} · ${p.pct.toFixed(2)}%</strong></div>`));
    box.appendChild(el('<p>All · '+p.eligible+' of '+held.length+' held · saved prices</p>'));
    var plot=el(`<div class="ex-plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ex-blue" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".19"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="4,100 ${poly} 96,100" fill="url(#ex-blue)"/><polyline points="${poly}" stroke="currentColor" stroke-width="3" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/></svg></div>`);
    points.forEach(function(t,i){
      var dot=el('<button type="button" aria-label="'+esc(savedDate(t.d)+' · '+exhibitMoney(t.v))+'" style="left:'+x(i)+'%;top:'+y(t.v)+'%"></button>');
      dot.onclick=()=>exhibitLedger({name:savedDate(t.d),value:t.v,sub:p.eligible+' matched items',detail:'Same items at each point. Uses the last compatible saved reference as of this date.',rows:p.cohort.map(function(r){var point=r.movement.points.filter(v=>v.d<=t.d).pop();return {card:r.card,value:point?point.p:null,note:point?savedDate(point.d):'Missing observation'};})});
      plot.appendChild(dot);
    });
    box.appendChild(plot);
    box.appendChild(el('<div class="ex-axis"><small>'+esc(savedDate(points[0].d))+'</small><small>'+esc(savedDate(last.d))+'</small></div>'));
    return box;
  }
  function viewToday() {
    var data=state.data, metrics=exhibitMetricData(data.cards,salePolicy()), count=Selling.results(data.cards);
    var w=el('<div class="view today exhibition"></div>');
    var head=el('<div class="ex-title"><h1>Today</h1><button type="button" title="'+esc(data.generated)+'">Updated '+esc((data.generated||'unknown').split(' · ')[0])+'</button></div>');
    head.querySelector('button').onclick=()=>openInfo('Data sources', data.generated||'Unknown build time', '<div class="ex-ledger"><p>Collection and transaction records come from the last build plus this device’s My Numbers entries.</p><p>Comparable prices · '+esc(buildStamp(data.comps_as_of)||'Unknown')+'</p><p>Buy Radar · '+esc(buildStamp((data.radar||{}).as_of)||'Unknown')+'</p><p>Displayed values are saved estimates. Listed asks and cash received are separate.</p></div>');
    w.appendChild(head);
    w.appendChild(exhibitTiles(metrics,['vault','sales','net','profit']));
    var pair=el('<div class="ex-pair"><div class="ex-west"></div><div class="ex-east"></div></div>'), left=pair.firstChild,right=pair.lastChild;
    var stage=exhibitStage();if(stage)left.appendChild(stage);
    var counts=el('<div class="ex-counts"></div>');
    [['Held',count.held,()=>goInventory('all')],['Listed',count.listed,()=>goInventory('listed')],['Unlisted',count.held-count.listed,()=>goInventory('unlisted')],['Sold',count.sold,goSold]].forEach(function(t){
      var b=el('<button type="button"><b>'+t[1]+'</b><small>'+t[0]+'</small></button>');b.onclick=t[2];counts.appendChild(b);
    });
    left.appendChild(counts);right.appendChild(exhibitWatch(metrics));right.appendChild(exhibitTiles(metrics,['cost','proceeds','ask','loss']));
    left.appendChild(exhibitChart());
    var jump=el('<div class="ex-jump"></div>');
    [['Map','Player'],['Bubbles','Team'],['Sales','']].forEach(t=>{var b=el('<button type="button">'+icon(t[0]==='Sales'?'sell':t[0]==='Bubbles'?'radar':'collection')+(t[0]==='Map'?'Allocation':t[0]==='Bubbles'?'Teams':'Sales')+'</button>');b.onclick=()=>exchangeResults(t[0],t[1]||null,'Value');jump.appendChild(b);});
    right.appendChild(jump);w.appendChild(pair);
    const analysis = el('<section class="cv-analysis" aria-label="Collection history"></section>');
    analysis.append(movementOverview(), movementLeaders());
    const accounts = el('<div class="cv-accounts"></div>');
    [moneyMap(),soldStrip()].forEach(x=>{if(x)accounts.appendChild(x);});
    [analysis,nextMoves(),showcase(),accounts].forEach(x=>{if(x)w.appendChild(x);});
    w.appendChild(el('<p class="fineprint">Saved references include recorded sales, PSA estimates and asking prices. Estimates can differ from actual sale prices and payouts.</p>'));
    return w;
  }


  // ---------- Inventory ----------

  // Display case. These preferences never write to inventory, plans or My Numbers.
  function caseLoad(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; }
  }
  var casePrefs = caseLoad("cv-display-case", {}), caseFilter = {}, caseSKU = "", casePair = [];
  if (!casePrefs || typeof casePrefs!=="object" || Array.isArray(casePrefs)) casePrefs = {};
  if (!Array.isArray(casePrefs.stars)) casePrefs.stars = [];
  if (!Array.isArray(casePrefs.views)) casePrefs.views = [];
  casePrefs.views=casePrefs.views.filter(function(v){return v && typeof v.label==="string";});
  if (casePrefs.photos == null) {
    casePrefs.photos = !caseLoad("cv-view-v60", {}).sort;
    caseSave();   // the first saved filter also stores a sort, which would undo this on the next open
  }
  function caseSave() {
    try { localStorage.setItem("cv-display-case", JSON.stringify(casePrefs)); }
    catch (_) { toast("Preferences apply to this session only."); }
  }
  function caseReset() { caseFilter = {}; }
  function caseSelect(sku) { caseSKU = sku || ""; }
  function caseGrade(c) { return c.is_merch ? "Memorabilia" : c.graded ? [c.grader, c.grade].filter(Boolean).join(" ") : "Raw"; }
  function caseStar(c) { return casePrefs.stars.includes(c.sku); }
  function caseCash(v) { return v == null ? "—" : (v < 0 ? "−" : "") + money(Math.abs(v)); }
  function caseNet(c) {
    var price = c.sold ? Selling.amount(c.sold_price) : Selling.reference(c);
    if (!salePolicy() || price == null || Selling.cost(c) == null) return null;
    var b = Selling.saleBreakdown({sku:c.sku, sold:true, sold_price:price, cost:c.cost, sale_costs:c.sold ? c.sale_costs : null}, salePolicy());
    return b ? b.net : null;
  }
  // Zoom and Compare sit above the page or a card sheet. Each takes its own step in the
  // browser history, so Back closes the window on top and leaves what is under it alone.
  var caseNext = null;
  function caseStep() { return !!(history.state && history.state.cvCase); }
  function caseLeave(dlg, next) {
    if (dlg.leaving) return;
    dlg.leaving = true; caseNext = next || null;
    if (caseStep()) history.back(); else dlg.close();
  }
  function goBack() {
    var top = document.querySelector("dialog.cv-case-dialog[open]");
    if (top) { top.close(); return; }
    if (!(history.state && history.state.cvDialog) && document.getElementById("modalWrap").classList.contains("open")) dismissDialog();
  }
  function caseDialog(label, cls) {
    var dlg = el('<dialog class="cv-case-dialog ' + cls + '" aria-label="' + esc(label) + '"><header><b>' + esc(label) + '</b><button type="button" aria-label="Close ' + esc(label) + '">×</button></header><div class="cv-case-body"></div></dialog>');
    document.body.appendChild(dlg);
    if (history.pushState) history.pushState(Object.assign({}, history.state, {cvCase:true}), "", location.hash);
    dlg.querySelector("button").onclick = function () { caseLeave(dlg); };
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); caseLeave(dlg); });
    dlg.addEventListener("keydown", function (e) { e.stopPropagation(); });
    dlg.onclose = function () {
      dlg.remove();
      if (!dlg.leaving && caseStep()) history.back();
      var next = caseNext; caseNext = null;
      if (next) next();
    };
    return dlg;
  }
  function caseLens(c) {
    if (!c || !c.image) return;
    var dlg = caseDialog(c.player + " · " + c.sku, "cv-case-lens");
    var body = dlg.querySelector(".cv-case-body");
    body.innerHTML = '<div class="cv-zoom"><div><img alt="' + esc(c.player + " · " + c.line) + '" src="' + esc(c.image) + '"></div></div><div class="cv-zoom-bar"><span>Front only</span><input type="range" min="1" max="5" step="0.1" value="1" aria-label="Magnification"><button type="button">Fit</button></div>';
    var box=body.firstChild, slide=body.querySelector("input"), drag=null;
    function scale(v) {
      var x=(box.scrollLeft+box.clientWidth/2)/box.scrollWidth, y=(box.scrollTop+box.clientHeight/2)/box.scrollHeight;
      slide.value=v;
      box.firstChild.style.width=box.firstChild.style.height=100*v+"%";
      box.scrollLeft=x*box.scrollWidth-box.clientWidth/2;
      box.scrollTop=y*box.scrollHeight-box.clientHeight/2;
    }
    slide.oninput=function () { scale(+slide.value); };
    body.querySelector("button").onclick=function () { scale(1); };
    box.ondblclick=function () { scale(+slide.value > 1 ? 1 : 2.5); };
    box.querySelector("img").draggable=false;
    box.querySelector("img").onerror=function(){box.textContent="The original scan could not load. Check your connection and try again.";slide.disabled=true;body.querySelector('button').disabled=true;box.ondblclick=null;};
    box.onpointerdown=function (e) { if(e.pointerType==="mouse"){box.setPointerCapture(e.pointerId);drag=[box.scrollLeft+e.clientX,box.scrollTop+e.clientY];} };
    box.onpointermove=function (e) { if(drag)box.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY); };
    box.onlostpointercapture=function () { drag=null; };
    dlg.showModal();
  }
  function caseCompare(c) {
    var cards=state.data.cards, other=casePair.map(findCard).find(function(x){return x&&x.sku!==c.sku;});
    if(!other)other=cards.find(function(x){return x.sku!==c.sku&&x.image&&!x.sold;})||cards.find(function(x){return x.sku!==c.sku;});
    if(!other){toast("A second item is needed for comparison.");return;}
    casePair=[c.sku,other.sku];
    var dlg=caseDialog("Compare cards","cv-case-pair"), body=dlg.querySelector(".cv-case-body");
    function draw() {
      var items=casePair.map(findCard);
      body.innerHTML='<div class="cv-choices"></div>';
      items.forEach(function(x,i){
        var column=el('<div><select aria-label="Card '+(i+1)+'"></select><button type="button">'+thumb(x)+'<b>'+esc(x.player)+'</b><small>'+esc(x.sku)+' · '+(x.sold?"Sold":Selling.listed(x)?"Listed":"Held")+'</small></button></div>');
        var select=column.querySelector("select");
        cards.forEach(function(a){if (a.sku!==casePair[1-i]) select.add(new Option(a.player+" · "+a.sku+" · "+subline(a),a.sku,false,a.sku===x.sku));});
        select.onchange=function(){casePair[i]=select.value;draw();body.querySelectorAll("select")[i].focus({preventScroll:true});};
        column.querySelector("button").onclick=function(){
          if(document.getElementById("modalWrap").classList.contains("open")){caseLeave(dlg,function(){openModal(x);});return;}
          // Nothing underneath: the card takes over this window's step.
          dlg.leaving=true;dlg.close();openModal(x);
        };
        body.firstChild.appendChild(column);
      });
      function row(label,get) {
        body.appendChild(el('<div class="cv-compare-row"><span>'+esc(label)+'</span>'+items.map(function(x){return '<b>'+esc(get(x) || "—")+'</b>';}).join("")+'</div>'));
      }
      row("Set", subline);
      row("Parallel",function(x){return x.parallel;});
      row("Grade",caseGrade);
      row("Cert",function(x){return x.cert;});
      row("Print run",function(x){return x.serial_run ? "/"+x.serial_run : null;});
      row("Cost",function(x){return caseCash(Selling.cost(x));});
      row("Saved value",function(x){return x.sold ? "Sold" : caseCash(Selling.reference(x));});
      row("Listed ask",function(x){return Selling.listed(x) ? caseCash(Selling.amount((x.owner_listing||{}).asking_price)) : null;});
      row("Sale price",function(x){return x.sold ? caseCash(Selling.amount(x.sold_price)) : null;});
      row("Est. net profit",function(x){return caseCash(caseNet(x));});
      row("Est. return",function(x){var net=caseNet(x),cost=Selling.cost(x);return net!=null&&cost>0?(net*100/cost).toFixed(1)+"%":null;});
      row("Basis",function(x){return x.sold?"Recorded sale":basisText(x,mySold(x));});
      row("Sales · 90d",function(x){var e=Selling.soldEvidence(x);return e.count?e.count+" · latest "+savedDate(e.newest):"None recorded";});
      row("Days listed",function(x){var age=Selling.listed(x)?Selling.listingAge(x):null;return age==null?null:String(age);});
      row("Days held",function(x){var age=x.acquired_date&&(!x.sold||x.sold_date)?Selling.daysSince(x.acquired_date,x.sold_date||undefined):null;return age==null?null:String(age);});
      body.appendChild(el('<p>Tap a card for its full record. Net estimates use the sale price for sold items and saved value for holdings, less selling expenses and cost. A dash means unavailable.</p>'));
    }
    draw();dlg.showModal();
  }
  function caseActions(c,container){
    var bar=el('<div class="cv-case-actions"><button type="button" aria-pressed="'+caseStar(c)+'"></button><button type="button">Compare</button></div>'),star=bar.firstChild;
    function sync(){
      star.textContent=caseStar(c)?"★ Favorite":"☆ Favorite";
      star.setAttribute("aria-pressed",String(caseStar(c)));
    }
    sync();
    star.onclick=function(){
      if(caseStar(c))casePrefs.stars=casePrefs.stars.filter(function(k){return k!==c.sku;});else casePrefs.stars.push(c.sku);
      caseSave();sync();
      var gallery=document.querySelector(".cv-gallery");
      if(gallery)gallery.dispatchEvent(new Event("case-favorite"));
    };
    bar.lastChild.onclick=function(){caseCompare(c);};
    container.appendChild(bar);
  }
  function caseStage(c) {
    var art=el('<div class="cv-case-photo"></div>'), media=c.image?el('<button type="button" aria-label="Enlarge '+esc(c.player)+'">'+thumb(c)+'<small>Zoom · front</small></button>'):el('<div>'+thumb(c)+'<small>No photo</small></div>');
    if (c.image){
      media.onclick=function(){caseLens(c);};
      media.querySelector("img").onerror=function(){media.querySelector("small").textContent="Photo unavailable";media.disabled=true;media.setAttribute("aria-label","Photo unavailable");};
    }
    art.style.setProperty("--case-team",teamColors(c.team)[0]);art.appendChild(media);return art;
  }
  function caseInspector(c,pane){
    pane.innerHTML="";
    if(!c){pane.appendChild(el('<p class="cv-case-note">Choose a matching item to see details.</p>'));return;}
    var info=el('<div class="cv-file"><small>'+esc([c.team||c.sport,c.sku].filter(Boolean).join(" · "))+'</small><h2>'+esc(c.player)+'</h2><p>'+esc(subline(c))+'</p><p>'+esc([caseGrade(c),c.serial_run?"/"+c.serial_run:"",c.cert?"Cert "+c.cert:""].filter(Boolean).join(" · "))+'</p></div>');
    pane.appendChild(caseStage(c));pane.appendChild(info);
    var values=el('<div class="cv-case-stats"></div>');
    [["Saved value",Selling.reference(c)],["Cost",Selling.cost(c)],["Est. net profit",caseNet(c)]].forEach(function(a){values.appendChild(el('<div><span>'+a[0]+'</span><b>'+caseCash(a[1])+'</b></div>'));});
    info.appendChild(values);
    var details=el('<button type="button" class="button">Open card details '+icon("chevron")+'</button>');
    details.onclick=function(){openModal(c);};
    info.appendChild(details);caseActions(c,info);
    var ev=Selling.soldEvidence(c);
    info.appendChild(el('<p>'+esc(basisText(c,mySold(c)))+' · '+ev.count+' recorded sales in 90 days'+(ev.newest?' · latest '+esc(savedDate(ev.newest)):'')+'</p>'));
    info.appendChild(el('<p>Net assumes a sale at saved value. A dash means unavailable.</p>'));
  }
  function viewCollection() {
    var held = heldCards(), total = sumRef(held);
    var w = el('<div class="view inventory"></div>');
    var spread=el('<div class="cv-case-spread"><div class="cv-gallery"></div><aside class="cv-case-inspector" aria-label="Selected card" aria-live="polite"></aside></div>');
    var gallery=spread.firstChild, pane=spread.lastChild;
    var cap=el('<div class="cv-case-title"><h1>Collection</h1><button type="button">Value history '+icon("pulse")+'</button></div>');
    var backToPlayer=el('<button type="button" class="cv-player-back">'+icon('chevron')+'Player profile</button>');
    cap.insertBefore(backToPlayer,cap.firstChild);
    backToPlayer.onclick=function(){
      var original=findCard(exhibitSelection);
      if(!inPlayerCollection(original,caseFilter.player)||!original.image){
        var photo=held.find(function(c){return inPlayerCollection(c,caseFilter.player)&&c.image;});
        if(!photo)return;
        exhibitSelection=photo.sku;
      }
      exhibitMode='player';
      setTab('today');
      var target=document.querySelector('.ex-player-open');
      if(target)requestAnimationFrame(function(){
        if(!target.isConnected)return;
        target.focus({preventScroll:true});
        target.closest('.ex-stage').scrollIntoView({block:'center'});
      });
    };
    var analysis=el('<section class="cv-case-history" tabindex="-1"><button type="button">↑ Back to collection</button></section>');
    cap.lastChild.onclick=function(){analysis.focus({preventScroll:true});analysis.scrollIntoView({block:"start"});};
    analysis.firstChild.onclick=function(){tools.querySelector("input").focus({preventScroll:true});w.scrollIntoView({block:"start"});};
    analysis.appendChild(movementOverview());
    analysis.appendChild(movementLeaders());
    w.appendChild(spread);w.appendChild(analysis);gallery.appendChild(cap);
    var filterBox = el('<details class="inventory-filters"' + (state.inventoryFilters ? ' open' : '') + '><summary>Filters <span>grade, sport, price & listing</span></summary><div class="inventory-filter-body"></div></details>');
    filterBox.addEventListener('toggle', function () { state.inventoryFilters = filterBox.open; saveViewPrefs(); });
    var filterBody = filterBox.querySelector('.inventory-filter-body');
    var tb = el('<div class="tier-bar">' + Charts.stackedBar(tierSegments(held), { interactive: true, label: "Value by price tier" }) + "</div>");
    filterBody.appendChild(tb);
    var cardsN = held.filter(function (c) { return !c.is_merch; }).length;
    filterBody.appendChild(segment([["All", "All", held.length], ["Cards", "Cards", cardsN], ["Merch", "Merch", held.length - cardsN]], state.bucket, function (x) { state.bucket = x; saveViewPrefs(); rememberView(); render(true); }));
    var sports = Array.from(new Set(held.map(function (c) { return c.sport; }).filter(Boolean))).sort();
    var tools = el('<div class="inv-tools"><label class="search">' + icon("search") + '<input type="search" aria-label="Search inventory" placeholder="Player, set, team or number" value="' + esc(state.q) + '"></label><select aria-label="Sort inventory">' + SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (state.sort === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + '</select><div class="layout-toggle" role="group" aria-label="Layout"><button type="button" aria-label="Card grid" aria-pressed="' + (state.inventoryLayout !== "list") + '" class="' + (state.inventoryLayout !== "list" ? "on" : "") + '">' + icon("grid") + '</button><button type="button" aria-label="List" aria-pressed="' + (state.inventoryLayout === "list") + '" class="' + (state.inventoryLayout === "list" ? "on" : "") + '">' + icon("list") + "</button></div></div>");
    var sort=tools.querySelector("select"), layouts=tools.querySelector(".layout-toggle");
    sort.add(new Option("Photos first","photos"),0);
    if(casePrefs.photos && state.sort==="val-desc")sort.value="photos";
    layouts.appendChild(el('<button type="button" aria-label="Detailed display">'+icon("stack")+'</button>'));
    var search=tools.querySelector("input");
    search.placeholder="Player, set, cert or SKU";
    var scopeLabel=el('<span class="cv-player-label" aria-hidden="true">Player</span>');
    search.before(scopeLabel);
    gallery.appendChild(tools);
    var CHIPS = [["all", "All"], ["graded", "Graded"], ["raw", "Raw"], ["auto", "Autos"], ["numbered", "Numbered"], ["rookie", "Rookies"], ["listed", "On eBay"], ["unlisted", "Unlisted"], ["lot", "Lot ready"], ["missing", "No cost yet"]].concat(sports.map(function (s) { return ["sport:" + s, s]; }));
    var chipRow = el('<div class="chip-row" role="group" aria-label="Filter inventory"></div>');
    filterBody.appendChild(chipRow);
    var facets=["team","year","set","grade"];
    function attr(c,k){return k==="grade"?caseGrade(c):String(c[k]||"");}
    var fields=el('<div class="cv-extra-fields"></div>');
    facets.forEach(function(k){
      var label=el('<label>'+k[0].toUpperCase()+k.slice(1)+'<select><option value="">All</option></select></label>');
      var select=label.querySelector("select");
      Array.from(new Set(held.map(function(c){return attr(c,k);}))).filter(Boolean).sort().forEach(function(v){select.add(new Option(v,v));});
      select.value=caseFilter[k]||"";
      select.onchange=function(){caseFilter[k]=select.value;update();};
      fields.appendChild(label);
    });
    filterBody.appendChild(fields);
    var picker=el('<div class="cv-quick" role="group" aria-label="Collection views"></div>');
    ["All","With photos","Favorites","Protected","Needs photo"].forEach(function(k){
      var chip=el('<button type="button">'+k+'</button>');
      chip.onclick=function(){caseFilter.view=k;update();};picker.appendChild(chip);
    });
    gallery.appendChild(picker);
    filterBody.appendChild(el('<p class="cv-case-note">Protected follows your lot settings. Favorites are personal bookmarks and do not change those settings.</p>'));
    var saved=el('<div class="cv-saved"><label>Save this view on this device<input placeholder="View name" maxlength="40"></label><button type="button">Save</button></div>');
    var savedFields=["bucket","q","sort","inventoryType","inventorySport","inventoryTier","inventoryStatus","inventoryMovement","inventoryLayout","valuePeriod"];
    var savedRows=el('<div class="cv-saved-rows"></div>');
    function drawSaved(){
      savedRows.innerHTML="";
      casePrefs.views.forEach(function(view,i){
        var entry=el('<div><button type="button">'+esc(view.label)+'</button><button type="button" aria-label="Delete saved view '+esc(view.label)+'">×</button></div>');
        entry.firstChild.onclick=function(){
          caseFilter=Object.assign({},view.filter);
          savedFields.forEach(function(k){if(typeof view[k]==="string")state[k]=view[k];});
          casePrefs.photos=view.photos;casePrefs.detail=view.detail;caseSave();
          state.inventoryFilters=false;saveViewPrefs();render();
        };
        entry.lastChild.onclick=function(){casePrefs.views.splice(i,1);caseSave();drawSaved();};
        savedRows.appendChild(entry);
      });
    }
    saved.lastChild.onclick=function(){
      var name=saved.querySelector("input"), row={label:name.value.trim()||"View "+(casePrefs.views.length+1),filter:Object.assign({},caseFilter),photos:casePrefs.photos,detail:casePrefs.detail};
      savedFields.forEach(function(k){row[k]=state[k];});
      casePrefs.views.push(row);caseSave();drawSaved();name.value="";
    };
    drawSaved();filterBody.appendChild(saved);filterBody.appendChild(savedRows);
    filterBox.querySelector("summary span").textContent="Team, year, set & saved views";
    gallery.appendChild(filterBox);
    var count = el('<p class="inv-count" aria-live="polite"></p>'), results = el("<div></div>");
    var status=el('<div class="cv-case-status"></div>');
    var reset=el('<button type="button">Reset</button>');
    function resetFilters(){
      caseReset();state.q="";state.bucket="All";state.inventoryMovement="all";state.inventoryStatus="all";
      state.inventorySport="all";state.inventoryType="all";state.inventoryTier="all";state.inventoryFilters=false;
      saveViewPrefs();render();
    }
    reset.onclick=resetFilters;status.appendChild(count);status.appendChild(reset);
    gallery.appendChild(status);gallery.appendChild(results);
    function chipOn(k) {
      if (k === "all") return state.inventoryType === "all" && state.inventoryStatus === "all" && state.inventorySport === "all" && state.inventoryTier === "all";
      if (k.indexOf("sport:") === 0) return state.inventorySport === k.slice(6);
      if (["listed", "unlisted", "lot", "missing"].indexOf(k) >= 0) return state.inventoryStatus === k;
      return state.inventoryType === k;
    }
    function drawChips() {
      chipRow.innerHTML = "";
      CHIPS.forEach(function (ch) {
        var on = chipOn(ch[0]);
        var b = el('<button type="button" class="fchip' + (on ? " on" : "") + '" aria-pressed="' + on + '">' + esc(ch[1]) + "</button>");
        b.onclick = function () {
          var k = ch[0];
          if (k === "all") { caseFilter=caseFilter.player?{player:caseFilter.player}:{};fields.querySelectorAll("select").forEach(function(s){s.value="";});state.inventoryType = "all"; state.inventoryStatus = "all"; state.inventorySport = "all"; state.inventoryTier = "all"; }
          else if (k.indexOf("sport:") === 0) state.inventorySport = chipOn(k) ? "all" : k.slice(6);
          else if (["listed", "unlisted", "lot", "missing"].indexOf(k) >= 0) state.inventoryStatus = chipOn(k) ? "all" : k;
          else state.inventoryType = chipOn(k) ? "all" : k;
          saveViewPrefs(); drawChips(); drawTier(); update();
        };
        chipRow.appendChild(b);
      });
    }
    function drawTier() {
      tb.querySelectorAll(".legend-item").forEach(function (b) { var on = state.inventoryTier === b.getAttribute("data-key"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    }
    tb.querySelectorAll(".legend-item").forEach(function (b) {
      b.onclick = function () { var k = b.getAttribute("data-key"); state.inventoryTier = state.inventoryTier === k ? "all" : k; saveViewPrefs(); drawTier(); drawChips(); update(); };
    });
    function matches(c) {
      var st = state.inventoryStatus, ty = state.inventoryType, move = cardMovement(c);
      if(!facets.every(function(k){return !caseFilter[k]||caseFilter[k]===attr(c,k);}))return false;
      if(caseFilter.view==="With photos"&&!c.image || caseFilter.view==="Needs photo"&&c.image ||
          caseFilter.view==="Favorites"&&!caseStar(c) || caseFilter.view==="Protected"&&!Selling.protectedCard(c,workspace.limit,workspace.includeSpecial)) return false;
      var tokens=String(state.q||"").trim().toLowerCase().split(/\s+/);
      var extended=[c.cert,c.serial_run?"/"+c.serial_run:"",c.player,c.sku,c.line,c.team,caseGrade(c),c.title].join(" ").toLowerCase();
      var match=caseFilter.player ? inPlayerCollection(c,caseFilter.player) : matchQuery(c)||tokens.every(function(t){return extended.includes(t);});
      return (state.bucket === "Merch" ? c.is_merch : state.bucket === "Cards" ? !c.is_merch : true) && match &&
        (state.inventoryMovement === "all" || move.direction === state.inventoryMovement) &&
        (state.inventorySport === "all" || c.sport === state.inventorySport) &&
        (state.inventoryTier === "all" || ((Selling.reference(c) || 0) > 0 && tierKey(c) === state.inventoryTier)) &&
        (st === "all" || st === "listed" && Selling.listed(c) || st === "unlisted" && !Selling.listed(c) || st === "lot" && Selling.batchEligible(c, workspace.limit, workspace.includeSpecial, workspace.plans[c.sku]) || st === "missing" && Selling.cost(c) === null) &&
        (ty === "all" || ty === "graded" && c.graded || ty === "raw" && !c.graded && !c.is_merch || ty === "auto" && c.auto || ty === "numbered" && c.serial_run || ty === "rookie" && c.rookie);
    }
    function update() {
      var shown = held.filter(matches);
      var player=caseFilter.player;
      gallery.classList.toggle('cv-player-view',!!player);
      scopeLabel.hidden=!player;
      backToPlayer.hidden=!player||!held.some(function(c){return c.image&&inPlayerCollection(c,player);});
      cap.querySelector('h1').hidden=!backToPlayer.hidden;
      search.setAttribute('aria-description',player?'Exact player name only. Edit to include shared cards and other matches.':'Search all inventory.');
      picker.querySelectorAll("button").forEach(function(x){x.setAttribute("aria-pressed",String(x.textContent===(caseFilter.view||"All")));});
      var mode=state.inventoryLayout==="list"?1:casePrefs.detail?2:0;
      layouts.querySelectorAll("button").forEach(function(x,i){x.setAttribute("aria-pressed",String(i===mode));x.classList.toggle("on",i===mode);});
      gallery.classList.toggle("cv-detail-view",mode===2);
      reset.hidden=shown.length===held.length&&(!caseFilter.view||caseFilter.view==="All")&&!state.q&&!facets.some(function(k){return caseFilter[k];})&&state.inventoryMovement==="all";
      results.innerHTML = "";
      var savedTotal=shown.some(c=>Selling.reference(c)!=null)?sumRef(shown):null;
      count.innerHTML = "<b>" + shown.length + "</b> " + (shown.length === 1 ? "item" : "items") + (state.q ? " matching “" + esc(state.q) + "”" : "") + " · " + exhibitMoney(savedTotal) + " saved value · " + esc(state.valuePeriod === "ALL" ? "available history" : state.valuePeriod + " changes");
      if(player){
        var profile=exhibitPlayerData({player:player},shown);
        count.innerHTML='Exact name · <b>'+profile.count+(profile.count===1?' card':' cards')+'</b> · '+profile.valued+' valued · <b>'+exhibitMoney(profile.value)+'</b> saved';
      }
      if (!shown.length) {
        var empty = emptyPanel("No matching cards", "Clear the filters or try another player, team or set.");
        caseInspector(null,pane);
        var clear = el('<button class="button secondary" type="button">Clear filters</button>');
        clear.onclick = resetFilters;
        empty.appendChild(clear); results.appendChild(empty); return;
      }
      var list = sortCards(shown, state.sort);
      if(sort.value==="photos")list.sort(function(a,b){return Number(!!b.image)-Number(!!a.image);});
      if (state.inventoryLayout === "list") { var box = el('<div class="inv-list"></div>'); list.forEach(function (c) { box.appendChild(cardRow(c)); }); results.appendChild(box); }
      else { var grid = el('<div class="inv-grid' + (list.every(function (c) { return c.is_merch; }) ? " flat" : "") + '"></div>'); list.forEach(function (c) { grid.appendChild(slabTile(c)); }); results.appendChild(grid); }
      function select(c){
        caseSelect(c.sku);
        results.querySelectorAll("button[data-sku]").forEach(function(btn){btn.setAttribute("aria-pressed",String(btn.dataset.sku===caseSKU));});
        caseInspector(c,pane);pane.scrollTop=0;
      }
      results.querySelectorAll("button[data-sku]").forEach(function(btn,i){
        var c=list[i], amount=Selling.reference(c);
        btn.style.setProperty("--case-team",teamColors(c.team)[0]);
        if(caseStar(c))btn.classList.add("cv-starred");
        if(amount==null){var v=btn.querySelector(".tile-money b,.row-money b");if(v)v.textContent="—";}
        if(mode===2)btn.querySelector(".tile-meta").appendChild(el('<span class="cv-more">Cost '+caseCash(Selling.cost(c))+' · est. net profit '+caseCash(caseNet(c))+'<br>'+esc(c.sku)+'</span>'));
        btn.onclick=function(){
          var again=caseSKU===c.sku;select(c);
          if(getComputedStyle(pane).display==="none"||again)openModal(c);
        };
      });
      select(list.find(function(c){return c.sku===caseSKU;})||list[0]);
    }
    gallery.addEventListener("case-favorite",function(){
      if(caseFilter.view==="Favorites"){update();return;}
      results.querySelectorAll("button[data-sku]").forEach(function(btn){btn.classList.toggle("cv-starred",caseStar(findCard(btn.dataset.sku)));});
      var current=findCard(caseSKU);if(current){var star=pane.querySelector(".cv-case-actions button");if(star){star.textContent=caseStar(current)?"★ Favorite":"☆ Favorite";star.setAttribute("aria-pressed",String(caseStar(current)));}}
    });
    search.oninput = function () { delete caseFilter.player; state.q = this.value; update(); };
    tools.querySelector("select").onchange = function () { casePrefs.photos=this.value==="photos";caseSave();state.sort=casePrefs.photos?"val-desc":this.value;saveViewPrefs();update(); };
    tools.querySelectorAll(".layout-toggle button").forEach(function (b, i) {
      b.onclick = function () {
        casePrefs.detail=i===2;caseSave();state.inventoryLayout = i===1 ? "list" : "grid";
        tools.querySelectorAll(".layout-toggle button").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
        saveViewPrefs(); update();
      };
    });
    drawChips(); drawTier(); update();
    return w;
  }
  function saveViewPrefs() { try { localStorage.setItem("cv-view-v60", JSON.stringify({ v: 72, sort: state.sort, inventoryLayout: state.inventoryLayout, inventoryStatus: state.inventoryStatus, inventorySport: state.inventorySport, inventoryType: state.inventoryType, inventoryTier: state.inventoryTier, inventoryMovement: state.inventoryMovement, valuePeriod: state.valuePeriod, inventoryFilters: state.inventoryFilters, bucket: state.bucket })); } catch (e) {} }

  // ---------- Sell ----------
  function miniLadder(c, ask) {
    var rows = Selling.soldRows(c), ref = Selling.reference(c), vals = rows.map(function (r) { return r.p; });
    if (ref) vals.push(ref);
    if (ask) vals.push(ask);
    if (!rows.length || vals.length < 2) return "";
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = (hi - lo) * 0.06 || 1;
    lo -= pad; hi += pad;
    var W = 220, H = 22, X = function (v) { return (6 + (W - 12) * (v - lo) / (hi - lo)).toFixed(1); };
    var prices = rows.map(function (r) { return r.p; });
    var dots = rows.slice().reverse().map(function (r) { return '<circle class="ml-sale' + (r.recent ? "" : " old") + '" cx="' + X(r.p) + '" cy="11" r="4"/>'; }).join("");
    return '<svg class="mini-ladder" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(rows.length + " recorded sales between " + money0(Math.min.apply(null, prices)) + " and " + money0(Math.max.apply(null, prices)) + (ref ? ", saved value " + money0(ref) : "") + (ask ? ", your ask " + money0(ask) : "")) + '"><line class="ml-axis" x1="4" x2="' + (W - 4) + '" y1="11" y2="11"/>' + dots +
      (ref ? '<line class="ml-ref" x1="' + X(ref) + '" x2="' + X(ref) + '" y1="2" y2="20"/>' : "") + (ask ? '<line class="ml-ask" x1="' + X(ask) + '" x2="' + X(ask) + '" y1="2" y2="20"/>' : "") + "</svg>";
  }
  function premiumRow(item, reviewCards) {
    var c = item.card, p = item.plan, o = c.owner_listing || {}, ask = Selling.listed(c) ? Selling.amount(o.asking_price) : null;
    var offer = (workspace.plans[c.sku] || {}).offer, emailOffer = offer ? null : Selling.liveOffer(c), offerAmt = offer ? Selling.amount(offer.amount) : emailOffer ? emailOffer.amount : null;
    var ml = miniLadder(c, ask);
    var row = el('<article class="review-card"><span class="review-photo">' + slab(c, "sm") + '</span><div class="review-top"><h3>' + esc(c.player) + '</h3><span class="row-money"><b>' + displayPrice(offerAmt != null ? offerAmt : Selling.reference(c)) + "</b><small>" + esc(offerAmt != null ? (emailOffer ? "eBay offer" : "Private offer") : referenceLabel(c)) + '</small></span></div><p class="card-spec">' + esc(subline(c)) + '</p><div class="review-meta"><span class="signal ' + p.tone + '">' + esc(p.label) + "</span>" + (ask != null ? '<span class="signal green">Ask ' + money0(ask) + "</span>" + askChip(c) : "") + "</div>" + (ml ? '<div class="review-viz">' + ml + "</div>" : "") + '<p class="review-reason">' + esc(p.reason) + '</p>' + (offer ? "" : builtPlanBlock(c)) + '<div class="review-buttons"><button class="button small" type="button">Plan this card</button><button class="text-button" type="button" data-details>Card details</button></div></article>');
    row.querySelector(".button").onclick = function () { openSellPlan(c); };
    row.querySelector("[data-details]").onclick = function () { openModal(c, reviewCards); };
    return row;
  }
  // Lab: offer evidence on high asks. Facts from the owner's eBay offer emails
  // against the saved value. Display only; nothing here answers an offer.
  function dayWord(n) { return n + (n === 1 ? " day" : " days"); }
  function askEvidenceSummary(p) {
    var parts = [];
    if (p.met) parts.push(p.met + " drew an offer at or above the saved value");
    if (p.below) parts.push(p.below + " drew offers only below it");
    if (p.none) parts.push(p.none + " drew no offer");
    if (p.unpriced) parts.push(p.unpriced + " drew an offer with no saved value to compare");
    if (p.live) parts.push(p.live + (p.live === 1 ? " has" : " have") + " a live offer now");
    return "Of these " + p.flagged + ": " + parts.join(", ") + "." + (p.live ? "" : " No offer is live now.") + (p.longestQuiet === null ? "" : " Longest without an offer: " + dayWord(p.longestQuiet) + ".") + " Offers are not sales.";
  }
  function askEvidenceLine(ev) {
    var quiet = ev.quietDays === null ? "" : " No offer for " + dayWord(ev.quietDays) + ".";
    if (ev.kind === "live") return "<b>Offer live now</b> " + displayPrice(ev.live.amount) + (ev.reference > 0 ? " is " + Math.round(ev.live.amount / ev.reference * 100) + "% of the saved value." : ".");
    if (ev.kind === "none") return "<b>No offer by email</b>" + (ev.age === null ? " yet." : " in " + dayWord(ev.age) + " listed.");
    if (ev.kind === "offer") return "<b>Best offer " + displayPrice(ev.best.amount) + "</b> has no saved value to compare." + quiet;
    return "<b>Best offer " + displayPrice(ev.best.amount) + "</b> was " + Math.round(ev.vsValue * 100) + "% of today’s saved value" + (ev.askMoved ? " and " + Math.round(ev.vsAskThen * 100) + "% of the " + displayPrice(ev.askThen) + " ask at the time (your ask is " + displayPrice(ev.ask) + " now)" : ev.vsAsk === null ? "" : " and " + Math.round(ev.vsAsk * 100) + "% of your ask") + "." + quiet;
  }
  function listingCard(c, reviewCards) {
    var o = c.owner_listing || {}, age = Selling.listingAge(c), ask = Selling.amount(o.asking_price), ref = Selling.reference(c);
    var prem = ask != null && ref ? (ask - ref) / ref : null;
    var p = el('<article class="listing-card">' + thumb(c) + '<div><span class="signal green">' + (age === null ? "Listed" : "Listed " + age + (age === 1 ? " day" : " days")) + "</span><h3>" + esc(c.player) + '</h3><p class="card-spec">' + esc(subline(c)) + '</p></div><div class="listing-prices"><div><span>Your ask</span><b>' + displayPrice(ask) + "</b></div><div><span>Saved value</span><b>" + displayPrice(ref) + "</b></div></div>" +
      (prem != null ? '<div class="premium"><div class="premium-line"><span>' + (prem >= 0 ? "Saved value is " + Math.round(ref / ask * 100) + "% of your ask" : "Your ask is below the saved value") + "</span><b>" + (prem >= 0 ? "+" : "−") + Math.abs(Math.round(prem * 100)) + "%</b></div>" + Charts.meter(Math.min(ref, ask), Math.max(ref, ask), { label: "Saved value versus your ask" }) + "</div>" : "") +
      (builtPlanBlock(c) || "") + '<p class="section-note">' + (o.confirmed_at ? "Last confirmed " + esc(savedDate(o.confirmed_at)) + ". " : "") + 'Offers from your eBay emails show here.</p><div class="button-row"><button class="button small" type="button" data-price-plan>Price plan</button><button class="button secondary small" type="button" data-card-details>Card details</button>' + (o.url ? '<a class="button secondary small" href="' + safeBuyLink(o.url) + '" target="_blank" rel="noopener">Open listing' + icon("external") + "</a>" : "") + "</div></article>");
    p.querySelector("[data-price-plan]").onclick = function () { openSellPlan(c); };
    p.querySelector("[data-card-details]").onclick = function () { openModal(c, reviewCards); };
    var trial = el('<button type="button" class="button secondary small">Simulate</button>');
    trial.onclick = function () { openOfferDesk(c); };
    p.lastElementChild.appendChild(trial);
    return p;
  }

  // Offer comparisons live in this tab's memory. They never change a plan,
  // listing, cost, valuation or marketplace order.
  var deskChoice = {sku:null, trials:new Map(), picks:new Map(), pins:new Map()};
  function openOfferDesk(card, selectedEmail) {
    deskChoice.sku = typeof card === 'string' ? card : card && card.sku;
    if (selectedEmail) deskChoice.picks.set(deskChoice.sku,selectedEmail.receivedAt+'-'+selectedEmail.amount);
    delete journey.positions['sell:offers'];
    goSell('offers');
    window.scrollTo(0,0);
  }

  // Find the first cent at which the existing planner meets a proceeds goal.
  // If the fee curve is non-monotone or incomplete, leave that price unknown.
  function deskFloor(card, terms, minimum) {
    if (minimum == null || Object.values(terms).some(x=>x==null) ||
        Math.max(terms.feeRate,terms.feeRateAbove)*(1+terms.buyerTax/100)+terms.promotion >= 100) return null;
    const proceeds = cents => Selling.lotQuote([card],Object.assign({},terms,{price:cents/100})).proceeds;
    let lo=1, hi=100000000;
    if (proceeds(hi)==null || proceeds(hi)<minimum) return null;
    while (lo<hi) {
      const mid=Math.floor((hi+lo)/2);
      if (proceeds(mid)>=minimum) hi=mid; else lo=mid+1;
    }
    return lo/100;
  }
  function deskMath(c, t, offer) {
    const terms = Selling.normalizeOffer({amount:t.price, acquisitionCost:t.basis,
      minimumNet:t.minimum, assumptions:t.fees});
    const trial=Selling.offerQuote(c,terms);
    const original=offer==null ? null : Selling.offerQuote(c,Object.assign({},terms,{amount:offer}));
    const cost=trial.costCount===1 ? trial.knownCost : null;
    return {terms,trial,original,cost,breakEven:deskFloor(c,terms.assumptions,cost),
      goal:deskFloor(c,terms.assumptions,terms.minimumNet)};
  }
  function deskRecords(cards) {
    const rows=cards.filter(Selling.held).map(c=>{
      const saved=(workspace.plans[c.sku]||{}).offer, emails=Selling.emailOffers(c);
      const live=Selling.liveOffer(c), latest=emails[0];
      let local=null;
      if (saved) {try {local=Selling.normalizeOffer(saved);} catch(e) {}}
      const priority=saved?0:live?1:latest?(Selling.cost(c)!=null?2:3):4;
      return {c,local,bad:!!saved&&!local,emails,live,priority,at:live?live.expires:latest?-latest.at:0};
    }).filter(r=>r.priority<4 || Selling.listed(r.c));
    return rows.sort((a,b)=>a.priority-b.priority||a.at-b.at||String(a.c.player).localeCompare(String(b.c.player)));
  }
  function deskStart(c, entry, local) {
    const ask=Selling.listed(c)?Selling.amount((c.owner_listing||{}).asking_price):null;
    const fees=local?Object.assign({},local.assumptions):defaultOfferAssumptions();
    const plan=entry?Selling.builtPlan(c,fees,entry.live?Date.now():entry.at):null;
    const match=plan&&plan.offer&&plan.offer.at===entry.at&&plan.offer.amount===entry.amount;
    const counter=local?local.counterAmount:match?plan.counter:null;
    return {fees,price:counter??ask??entry?.amount??local?.amount??'',basis:local?.acquisitionCost??'',
      minimum:local?.minimumNet??'',counter};
  }
  function offerDesk() {
    clearTimeout(offerDesk.wake);
    const rows=deskRecords(state.data.cards);
    if (!rows.length) return emptyPanel('No offers or listings yet','Choose Plans to review cards or Drafts to prepare a Buy It Now listing.');
    const root=el('<section class="od" aria-label="Offer simulator"></section>');
    const usd=(v,compact=false)=>v==null||!Number.isFinite(v)?'—':
      (v<0?'−':'')+(compact&&Number.isInteger(v)?money0(Math.abs(v)):money(Math.abs(v)));
    const signed=v=>(v>0?'+':'')+usd(v);
    const btn=(action,label,active)=>`<button type="button" data-od="${action}"${active==null?'':' aria-pressed="'+!!active+'"'}>${label}</button>`;
    const line=(label,v,cls='')=>`<div class="od-line ${cls}"><span>${label}</span><b>${v}</b></div>`;
    const datum=(label,v,cls='')=>`<div class="od-cell ${cls}"><small>${label}</small><b>${v}</b></div>`;
    const opt=(label,i,selected)=>`<option value="${i}"${selected?' selected':''}>${esc(label)}</option>`;
    const field=(k,label,v,placeholder='')=>`<label>${label}<input data-od-field="${k}" type="number" inputmode="decimal"
      min="${k==='price'||k==='feeThreshold'?'0.01':'0'}" step="any" placeholder="${esc(placeholder)}" value="${esc(v??'')}"></label>`;
    let current;
    function details() {
      const row=rows.find(r=>r.c.sku===deskChoice.sku)||rows[0];
      const {c,local,bad,emails,live}=row, listing=c.owner_listing||{}, sku=c.sku;
      const ask=Selling.listed(c)?Selling.amount(listing.asking_price):null, ref=Selling.reference(c);
      const options=[];
      if(local) options.push({key:'plan',label:'Private plan · '+usd(local.amount),local});
      emails.forEach(e=>options.push({key:e.receivedAt+'-'+e.amount,label:usd(e.amount)+' · '+savedDate(e.receivedAt),entry:e}));
      const choice=options.find(o=>o.key===deskChoice.picks.get(sku))||options.find(o=>o.local)||
        options.find(o=>o.entry.at===live?.at&&o.entry.amount===live?.amount)||options[0]||{key:'price'};
      const {entry}=choice, owned=choice.local, offer=owned?owned.amount:entry?.amount;
      const key=JSON.stringify([sku,choice.key,owned&&[owned.amount,owned.counterAmount,owned.assumptions,owned.minimumNet,owned.acquisitionCost]]);
      const t=deskChoice.trials.get(key)||deskStart(c,entry,owned);
      deskChoice.trials.set(key,t);
      deskChoice.sku=sku;
      const comps=Selling.soldRows(c), ev=Selling.soldEvidence(c), age=Selling.listingAge(c);
      const max=Math.ceil(Math.max(offer||0,ask||0,ref||0,10)*1.35);
      const prices=[['Offer',offer],['Saved',ref],['Ask',ask]].filter(a=>a[1]!=null);
      current={c,t,key,options,prices,comps,offer,max,entry,owned};
      const picker=`<label class="od-select"><span>Listing or plan</span><select data-od-select="card">
        ${rows.map((r,i)=>opt([r.c.player,r.c.sku,r.local?'Private':r.emails.length?'Offers':'Listing'].join(' · '),i,r===row)).join('')}</select></label>`;
      const status=`<div class="od-source">
        ${options.length?`<label class="od-select"><span>Offer</span><select data-od-select="offer">${options.map((o,i)=>opt(o.label,i,o===choice)).join('')}</select></label>`:''}
        <p data-od-stamp></p>
        ${bad?'<p class="od-warn">Private plan unreadable. Review it under Plans.</p>':''}
        ${local&&!owned?'<p class="od-warn">Email replay only. Your private plan remains in place.</p>':''}</div>`;
      const id=`<button type="button" data-od="inspect">${thumb(c)}<span><small>${esc([c.team||c.sport,sku].filter(Boolean).join(' · '))}</small>
        <strong>${esc(c.player)}</strong>${esc(subline(c))}<span class="od-accent">Inspect ${c.is_merch?'item':'card'} →</span></span></button>`;
      const ladder=`<div class="od-ladder">${prices.map(([k,v],i)=>btn('test-'+i,
        `<span>${k}</span><i><i style="width:${100*v/Math.max(1,...prices.map(p=>p[1]))}%"></i></i><b>${usd(v,true)}</b>`)).join('')}</div>
        <p>${esc(referenceLabel(c))}${age==null?'':' · '+age+' days listed'}${ask!=null&&ref>0?' · Ask '+(ask>ref?'+':'')+Math.round(100*(ask/ref-1))+'% vs saved':''}</p>`;
      const evidence=`<div class="od-evidence"><h3>Recorded sales</h3><p>${ev.count} in 90 days · ${comps.length} on file</p>
        ${comps.length?`<div class="od-pins">${comps.map((a,i)=>btn('pin-'+i,usd(a.p,true)+'<small>'+esc(savedDate(a.d))+'</small>',deskChoice.pins.get(sku)===a.d+'|'+a.p)).join('')}</div><p>Tap a sale to pin it next to your estimate.</p>`:''}
        ${ev.fresh?'':`<p class="od-warn">${ev.count?'Limited recent evidence.':comps.length?'All recorded sales are over 90 days old.':'No dated sales on file.'} Verify matching sales before deciding.</p>`}</div>`;
      const labels={listed:'Listed',ask_stated:'Owner ask',ask_observed:'Observed ask',listing_seen:'Listing seen',offer_received:'Email offer'};
      const events=(listing.events||[]).filter(e=>e&&Object.hasOwn(labels,e.type)).slice().sort((a,b)=>Date.parse(b.occurred_at)-Date.parse(a.occurred_at));
      const timeline=events.length?`<details class="od-history"><summary>Listing history · ${events.length}</summary>
        ${events.map(e=>line(labels[e.type]+'<small>'+esc(savedDate(e.occurred_at))+'</small>',usd(Selling.amount(e.price)))).join('')}
        <p>Saved listing and email records. A recorded offer does not confirm a sale.</p></details>`:'';
      const fees=[['shipping','Shipping & insurance ($)'],['supplies','Supplies ($)'],['promotion','Promo reserve (%)'],
        ['feeRate','Selling fee (%)'],['orderFee','Order fee ($)'],['buyerTax','Buyer tax allowance (%)'],['feeThreshold','Fee threshold ($)'],['feeRateAbove','Above threshold (%)']];
      root.innerHTML=`<div class="od-lead"><span>${rows.filter(r=>Selling.listed(r.c)).length} listings · <span data-od-count></span></span>
        <b>Simulation only · Nothing is sent</b></div>
        <div class="od-grid"><div class="od-left">${picker}${id}${status}${ladder}
          ${btn('jump',offer==null?'Test a price':'Try a counteroffer') }${evidence}${timeline}
          <div class="od-actions">${btn('plan','Review plan')}${btn('full','Card details')}</div>
        </div><div class="od-right">
          <div class="od-ticket" tabindex="-1"><div class="od-head"><h2>${offer==null?'Price test':'Counteroffer'}</h2>${btn('reset','Reset')}</div>
            <p>${esc(c.player)} · ${esc(c.sku)} · <span data-od-tag></span></p>
            <div class="od-control">${btn('down','− $5')}${field('price','Trial price ($)',t.price)}${btn('up','+ $5')}</div>
            <input type="range" aria-label="Trial price slider" data-od-slider min=".01" step=".01" max="${max}">
            <div class="od-jumps">${prices.map(([k,v],i)=>btn('set-'+i,k+' '+usd(v,true))).join('')}</div>
            <div data-od-out aria-live="polite"></div>
            <details><summary>Costs &amp; proceeds floor</summary>
              <div class="od-fields">${field('basis','Trial cost ($)',t.basis,usd(Selling.cost(c)))}
              ${field('minimum','Min. proceeds ($)',t.minimum,'Optional')}
              ${fees.map(([k,v])=>field(k,v,t.fees[k])).join('')}</div>
              <p>Both scenarios use these costs. Minimum proceeds are before purchase cost. A blank trial cost uses recorded cost when available. Free shipping to the buyer. All estimates are before income tax.</p>
              ${c.is_merch?'<p class="od-warn">The planner defaults to the card fee rate. The sales ledger uses a separate merchandise rate.</p>':''}
            </details>
            ${t.counter!=null?`<p>${owned?'Saved counter':'Planner midpoint adjusted to the saved value and latest ask'} · ${usd(t.counter)}</p>`:''}
            <p>Local trial only. Changes here never update prices or saved plans.</p>
          </div></div></div>`;
      refreshStamp(); update();
    }

    function refreshStamp() {
      const {entry,owned,c}=current;
      const now=Date.now(), tag=root.querySelector('[data-od-tag]');
      const count=rows.reduce((n,r)=>n+Selling.emailOffers(r.c,now).filter(o=>o.live).length,0);
      root.querySelector('[data-od-count]').textContent=count+' active email offer'+(count===1?'':'s')+' on file';
      let note='No email offer on file. Choose a trial price below.';
      tag.textContent='Trial only';
      if (owned) {
        tag.textContent='Private plan';
        note='Device plan · '+Selling.offerDeadline(owned,now).label+'. Verify on eBay.';
      } else if (entry) {
        const active=Selling.emailOffers(c,now).some(e=>e.live&&e.at===entry.at&&e.amount===entry.amount);
        tag.textContent=active?'Check expiry':'Historical replay';
        note=(active?'Check availability':'Archived')+' · Email '+offerWhen(entry.at)+'. ';
        note+=entry.expiryKnown?'Estimated deadline '+offerWhen(entry.expires)+'.':
          'Deadline unconfirmed. The planner uses a 48-hour window.';
      }
      root.querySelector('[data-od-stamp]').textContent=note;
      clearTimeout(offerDesk.wake);
      const expiries=rows.flatMap(r=>r.emails.map(e=>e.expires).concat(Date.parse(r.local?.expiresAt))).filter(t=>t>now);
      if (expiries.length) offerDesk.wake=setTimeout(function(){
        if (root.isConnected) {
          rows.forEach(r=>{r.emails=Selling.emailOffers(r.c);r.live=Selling.liveOffer(r.c);});
          refreshStamp();
        }
      }, Math.min(2147483647,Math.min(...expiries)-now+100));
    }
    function update() {
      const {c,offer,t,max,comps}=current;
      const slider=root.querySelector('[data-od-slider]'), out=root.querySelector('[data-od-out]');
      slider.max=Math.max(max,Selling.amount(t.price)||0);
      slider.value=Selling.amount(t.price)||slider.min;
      let result;
      try {
        if (root.querySelector('input[data-od-field]:invalid')) throw new Error();
        result=deskMath(c,t,offer);
      } catch(e) { out.innerHTML='<p class="od-warn">Check your amounts. Use positive prices, nonnegative costs and percentages below 100%.</p>'; return; }
      const {trial:q,original:old,terms,cost,breakEven,goal}=result;
      const pin=comps.find(a=>deskChoice.pins.get(c.sku)===a.d+'|'+a.p);
      const vs=`<div class="od-tiles">${old?datum('Offer proceeds',usd(old.proceeds)):''}
        ${datum('Trial proceeds',usd(q.proceeds),'od-pop')}
        ${old?datum('Offer profit',signed(old.profit),old.profit<0?'od-loss':''):''}
        ${datum('Trial profit',signed(q.profit),q.profit<0?'od-loss':'od-pop')}</div>`;
      const delta=old?.proceeds!=null&&q.proceeds!=null?Selling.round(q.proceeds-old.proceeds):null;
      const fees=terms.assumptions;
      const receipt=q.proceeds!=null?`<div class="od-slip">
        ${line('Trial price',usd(terms.amount))}
        ${line('Fees incl. '+fees.promotion+'% reserve','−'+usd(q.fees))}
        ${line('Shipping & insurance','−'+usd(fees.shipping))}
        ${line('Supplies','−'+usd(fees.supplies))}
        ${line('Est. proceeds',usd(q.proceeds),'od-total')}
        ${line(terms.acquisitionCost==null?'Recorded cost':'Trial cost',cost==null?'Missing':'−'+usd(cost))}
        ${line('Est. profit',signed(q.profit),'od-total'+(q.profit<0?' od-loss':''))}</div>`:
        `<p class="od-warn">${terms.amount==null?'Enter a positive trial price.':'Complete the costs and rates below to see proceeds.'}</p>`;
      out.innerHTML=(pin?`<div class="od-pin">Pinned sale · ${usd(pin.p)} · ${esc(savedDate(pin.d))}${pin.recent?'':' · Over 90 days'} ${btn('clear','Clear')}</div>`:'')+
        '<p class="od-caption">Estimated after expenses</p>'+vs+
        (delta!=null?`<p class="${delta<0?'od-loss':''}">${signed(delta)} in proceeds vs the ${usd(offer,true)} offer</p>`:'')+
        (cost==null?'<p class="od-warn">Profit unavailable. Add a trial cost below to model it.</p>':'')+
        receipt+line('Break-even price',usd(breakEven))+
        (terms.minimumNet==null?'':line('Price for your net floor',usd(goal))+
          (q.proceeds!=null?`<p class="${q.proceeds<terms.minimumNet?'od-warn':''}">${q.proceeds<terms.minimumNet?'Below':'Meets'} your proceeds floor.</p>`:''));
    }
    function jump() {
      const ticket=root.querySelector('.od-ticket');
      ticket.focus({preventScroll:true});
      ticket.scrollIntoView({block:'nearest'});
      if (ticket.getBoundingClientRect().top<document.getElementById('masthead').offsetHeight||
          ticket.getBoundingClientRect().top>innerHeight*.4) ticket.scrollIntoView({block:'start'});
    }
    root.onchange=function(e) {
      const select=e.target.dataset.odSelect;
      if (!select) return;
      if (select==='card') deskChoice.sku=rows[+e.target.value].c.sku;
      else deskChoice.picks.set(current.c.sku,current.options[+e.target.value].key);
      details();
      root.querySelector('[data-od-select="'+select+'"]').focus({preventScroll:true});
    };
    root.oninput=function(e) {
      const input=e.target, k=input.dataset.odField, t=current.t;
      if(input.hasAttribute('data-od-slider')){
        t.price=input.value;
        root.querySelector('[data-od-field="price"]').value=t.price;
      } else if(k) {
        if(Object.prototype.hasOwnProperty.call(t.fees,k)) t.fees[k]=input.value;
        else t[k]=input.value;
      } else return;
      update();
    };
    root.onclick=function(e) {
      const b=e.target.closest('button[data-od]');
      if (!b) return;
      const [op,i]=b.dataset.od.split('-'), {t,key,c,comps,prices}=current;
      if(op==='inspect')return openModal(c, rows.map(r=>r.c));
      if(op==='plan')return openSellPlan(c);
      if(op==='full')return openModal(c, rows.map(r=>r.c));
      if(op==='jump')return jump();
      if(op==='reset'){deskChoice.trials.delete(key);details();root.querySelector('[data-od="reset"]').focus({preventScroll:true});return;}
      if(op==='pin'||op==='clear'){
        const target=comps[i], value=target&&target.d+'|'+target.p;
        if(!value||deskChoice.pins.get(c.sku)===value) deskChoice.pins.delete(c.sku);
        else deskChoice.pins.set(c.sku,value);
        root.querySelectorAll('.od-pins button').forEach((x,index)=>{
          const a=comps[index];x.setAttribute('aria-pressed',String(deskChoice.pins.get(c.sku)===a.d+'|'+a.p));
        });
        update();
        if(op==='pin'&&document.documentElement.dataset.split==='phone')jump();
        return;
      }
      if(op==='set'||op==='test') t.price=prices[i][1];
      else if(op==='up'||op==='down')t.price=Math.max(.01,Selling.round((Selling.amount(t.price)||0)+(op==='up'?5:-5)));
      else return;
      root.querySelector('[data-od-field="price"]').value=t.price;
      update();
      if(op==='test'&&document.documentElement.dataset.split==='phone')jump();
      if(op==='test')root.querySelector('.od-right').scrollTop=0;
    };
    details();
    return root;
  }

  function viewSell() {
    var wrap = el('<div class="view sell-view"></div>'), mode = state.sellMode || "plan";
    var items = Selling.premium(state.data.cards, workspace.plans, workspace.limit, null, workspace.includeSpecial), batch = eligibleCards(), listed = state.data.cards.filter(Selling.listed);
    wrap.appendChild(pageHead("Sell", "Buy It Now with Best Offer"));
    var exchange = el('<div class="offer-exchange-entry"><span>Private plan on this device</span><button class="button secondary small" type="button">Import offer plan</button></div>');
    exchange.querySelector("button").onclick = openOfferImport;
    wrap.appendChild(segment([["offers", "Offers"], ["plan", "Plans", items.length], ["lots", "Lots", batch.length], ["listings", "On eBay", listed.length], ["drafts", "Drafts", workspace.lots.length+state.data.cards.filter(function(c){return !c.sold&&!Selling.listed(c)&&(workspace.plans[c.sku]||{}).listingDraft;}).length]], mode, function (x) { rememberView(); state.sellMode = x; render(true); }));
    if (mode === "offers") { wrap.appendChild(offerDesk()); wrap.appendChild(exchange); return wrap; }
    wrap.appendChild(exchange);
    if (mode === "lots") { wrap.appendChild(lotBuilder()); return wrap; }
    if (mode === "drafts") { wrap.appendChild(savedLotDrafts()); return wrap; }
    if (mode === "listings") {
      listed.sort(function (a, b) { return (Selling.listingAge(b) || 0) - (Selling.listingAge(a) || 0) || (Selling.reference(b) || 0) - (Selling.reference(a) || 0); });
      var grid = el('<div class="listing-grid"></div>'), flags = Selling.askFlags(listed), lf = flags.flagged.length ? state.listingFilter || "all" : "all";
      if (flags.priced) {
        var askBar = el('<div class="ask-gap-bar"><p class="section-note"><b>' + flags.flagged.length + " of " + flags.priced + "</b> asks sit 20% or more from the saved value. Asks are not sales.</p></div>");
        var askChips = el('<div class="chip-row state-chips" role="group" aria-label="Filter listings"></div>');
        [["all", "All", listed.length], ["gap", "20%+ off", flags.flagged.length]].forEach(function (k) {
          if (k[0] === "gap" && !k[2]) return;
          var b = el('<button type="button" class="fchip' + (lf === k[0] ? " on" : "") + '" aria-pressed="' + (lf === k[0]) + '">' + esc(k[1]) + " <b>" + k[2] + "</b></button>");
          b.onclick = function () { state.listingFilter = k[0]; render(true); };
          askChips.appendChild(b);
        });
        askBar.appendChild(askChips);
        wrap.appendChild(askBar);
      }
      var proof = flags.flagged.length ? Selling.askEvidence(listed) : null;
      if (proof) askBar.insertBefore(el('<p class="section-note ask-evidence-sum">' + esc(askEvidenceSummary(proof)) + "</p>"), askChips);
      var shown = lf === "gap" ? proof.rows.map(function (r) { return r.card; }) : listed;
      shown.forEach(function (c) {
        var card = listingCard(c, shown), ev = lf === "gap" ? Selling.offerEvidence(c) : null, line = ev ? askEvidenceLine(ev) : "";
        if (line) { var at = card.querySelector(":scope > .section-note"); card.insertBefore(el('<p class="section-note ask-evidence ' + ev.kind + '">' + line + "</p>"), at || card.lastElementChild); }
        grid.appendChild(card);
      });
      wrap.appendChild(listed.length ? grid : emptyPanel("No recorded listings", "Your confirmed eBay listings will appear here."));
      return wrap;
    }
    var KEYS = [["all", "All"], ["offer", "Offers"], ["due", "Review due"], ["target", "Check target"], ["list", "Ready to list"], ["listed", "On eBay"], ["research", "Needs comps"], ["hold", "Holding"]];
    var countOf = function (k) { return k === "all" ? items.length : items.filter(function (x) { return x.plan.key === k; }).length; };
    var filter = state.planFilter || "all";
    if (filter !== "all" && !countOf(filter)) filter = state.planFilter = "all";
    var chips = el('<div class="chip-row state-chips" role="group" aria-label="Filter plans"></div>');
    var search = el('<label class="search plan-search">' + icon("search") + '<input type="search" placeholder="Find a card to plan" aria-label="Search selling plans"></label>');
    var key = el('<div class="mini-key" aria-hidden="true"><span><i class="mk-sale"></i>Recorded sales</span><span><i class="mk-ref"></i>Saved value</span><span><i class="mk-ask"></i>Your ask</span></div>');
    var list = el('<div class="review-list"></div>');
    function drawChips() {
      chips.innerHTML = "";
      KEYS.forEach(function (k) {
        var n = countOf(k[0]);
        if (k[0] !== "all" && !n) return;
        var b = el('<button type="button" class="fchip' + (filter === k[0] ? " on" : "") + '" aria-pressed="' + (filter === k[0]) + '">' + esc(k[1]) + " <b>" + n + "</b></button>");
        b.onclick = function () { filter = state.planFilter = k[0]; drawChips(); update(); };
        chips.appendChild(b);
      });
    }
    function update() {
      var q = search.querySelector("input").value.toLowerCase().trim();
      list.innerHTML = "";
      var shown = items.filter(function (x) { return (!q || (x.card.player + " " + x.card.line).toLowerCase().indexOf(q) >= 0) && (filter === "all" || x.plan.key === filter); });
      var reviewCards = shown.map(function (x) { return x.card; });
      shown.forEach(function (x) { list.appendChild(premiumRow(x, reviewCards)); });
      if (!shown.length) list.appendChild(emptyPanel("Nothing in this view", "Try another filter or search."));
    }
    search.querySelector("input").value=state.sellSearch||"";
    search.querySelector("input").oninput = function(){state.sellSearch=this.value;update();};
    wrap.appendChild(chips); wrap.appendChild(search); wrap.appendChild(key); wrap.appendChild(list);
    drawChips(); update();
    return wrap;
  }

  // ---------- Buy ----------
  function viewBuy() {
    var w = el('<div class="view buy-view"></div>'), buys = qualifiedBuys().length, targets = (state.data.targets || []).length;
    w.appendChild(pageHead("Buy", "Find a card. Check the numbers. Track the ones worth your time."));
    w.appendChild(segment([["radar", "Buy radar", buys], ["targets", "Targets", targets]], state.buyMode || "radar", function (x) { rememberView(); state.buyMode = buyPrefs.mode = x; saveBuyPrefs(); render(true); }));
    w.appendChild(state.buyMode === "targets" ? viewTargets() : viewRadar());
    return w;
  }

  // ---------- Results ----------
  function wfCol(label, val, cls, bottom, height) {
    return '<div class="wf-col"><span class="wf-val">' + val + '</span><span class="wf-plot"><span class="wf-bar ' + cls + '" style="bottom:' + bottom.toFixed(1) + "%;height:" + Math.max(1, height).toFixed(1) + '%"></span></span><span class="wf-label">' + esc(label) + "</span></div>";
  }
  // v68: one bar for where the sales money went (paid / eBay fees / shipping /
  // kept). Replaces the v64 waterfall, whose cost bar floated from the top.
  function salePolicy() { return (state.data.radar || {}).policy || null; }
  function moneySplitHtml(m, compact) {
    var left = Math.max(0, m.revenue - m.paid - m.fees - m.shipping);
    var segs = [
      { k: "cost", label: "You paid", v: m.paid, est: false },
      { k: "fee", label: "eBay fees", v: m.fees, est: m.realFees < m.count },
      { k: "ship", label: "Shipping + supplies", v: m.shipping, est: true },
      { k: "profit", label: m.net == null ? "Left over" : "You kept", v: left, est: true }
    ];
    var pct = function (v) { return m.revenue ? Math.round(v / m.revenue * 100) : 0; };
    var amt = function (s) { return (s.est ? "≈" : "") + money0(s.v); };
    var bar = '<div class="money-bar" role="img" aria-label="' + esc(segs.map(function (s) { return s.label + " " + amt(s); }).join(", ")) + '">' +
      segs.map(function (s) { return '<span class="ms-seg seg-' + s.k + '" style="flex-grow:' + Math.max(s.v, 0.01).toFixed(2) + '"></span>'; }).join("") + "</div>";
    if (compact) return bar + '<div class="split-legend">' + segs.map(function (s) { return '<span><i class="seg-' + s.k + '"></i>' + esc(s.label.replace(" + supplies", "")) + "</span>"; }).join("") + "</div>";
    return bar + '<div class="ms-legend">' + segs.map(function (s) {
      return '<div class="ms-row' + (s.k === "profit" ? " kept" : "") + '"><i class="seg-' + s.k + '"></i><span>' + esc(s.label) + (s.est ? ' <em class="est">est.</em>' : "") + "</span><b>" + amt(s) + "</b><small>" + pct(s.v) + "%</small></div>";
    }).join("") + "</div>";
  }
  function pnlPanel(r, sold) {
    var cost = sold.reduce(function (n, c) { return n + (Selling.cost(c) || 0); }, 0), m = Selling.moneySplit(state.data.cards, salePolicy());
    var p = el('<section class="panel pnl-hero wide"><p class="big-label">Sold so far</p><p class="big foil-text shine" data-count="' + r.revenue + '">' + money0(r.revenue) + '</p><p class="sub">' + r.sold + " " + (r.sold === 1 ? "sale" : "sales") + (m ? ". Here is where the money went." : ", before eBay fees and shipping") + "</p></section>");
    if (!r.sold) { p.appendChild(el('<p class="panel-note">Your first recorded sale will start this page.</p>')); return p; }
    if (m) {
      p.appendChild(el('<div class="money-split">' + moneySplitHtml(m) + "</div>"));
      var best0 = sold.slice().sort(function (a, b) { return num(b.sold_price) - num(a.sold_price); })[0], nm = m.net == null || !m.revenue ? null : m.net / m.revenue;
      p.appendChild(el('<div class="kpi-row"><div class="kpi kpi-net"><span>Net profit</span><b class="' + (m.net != null && m.net < 0 ? "down-text" : "up-text") + '">' + (m.net == null ? "—" : (m.net < 0 ? "−≈" : "≈") + money0(Math.abs(m.net))) + "</b><small>" + (m.net == null ? "Needs the cost of " + m.unknownCost + (m.unknownCost === 1 ? " sale" : " sales") : "Estimate. Real labels on " + m.realLabels + " of " + m.count) + '</small></div><div class="kpi"><span>Net margin</span><b>' + (nm == null ? "—" : Math.round(nm * 100) + "%") + "</b>" + (nm == null ? "" : Charts.meter(Math.max(0, nm) * 100, 100, { label: "Net margin" })) + '</div><div class="kpi"><span>Average sale</span><b>' + money0(r.revenue / r.sold) + "</b><small>" + r.sold + " " + (r.sold === 1 ? "sale" : "sales") + '</small></div><div class="kpi"><span>Best sale</span><b>' + money0(best0.sold_price) + "</b><small>" + esc(best0.player) + "</small></div></div>"));
      p.appendChild(el('<details class="twin"><summary>How net is figured</summary><ul class="ms-notes">' +
        "<li>Before costs: sales " + money0(m.revenue) + " − paid " + money0(m.paid) + " = " + (r.gross == null ? "—" : money0(r.gross)) + " gross.</li>" +
        "<li>eBay fees: " + (m.realFees ? m.realFees + " from eBay, the rest " : "") + "estimated at 13.25% for cards and 13.6% for merch, on the sale plus 8% buyer sales tax, plus $0.40 an order.</li>" +
        "<li>Shipping: " + m.realLabels + " of " + m.count + " are real eBay label costs; the others use your planning number ($8, or $16 over $500). Plus $2 supplies a sale.</li>" +
        "<li>Not counted: promoted-listing fees, refunds and payout timing.</li></ul></details>"));
      return p;
    }
    if (r.gross != null && r.gross >= 0) {
      var max = Math.max(r.revenue, 1), pc = cost / max * 100, pg = r.gross / max * 100;
      p.appendChild(el('<div class="waterfall" role="img" aria-label="' + esc("Sales " + money0(r.revenue) + ", minus what you paid " + money0(cost) + ", equals gross profit " + money0(r.gross)) + '">' + wfCol("Sales", money0(r.revenue), "", 0, 100) + wfCol("You paid", "−" + money0(cost), "neg", pg, pc) + wfCol("Gross profit", money0(r.gross), "pos", 0, pg) + "</div>"));
    } else if (r.gross != null) {
      p.appendChild(el('<p class="panel-note">Your sales so far are ' + money0(Math.abs(r.gross)) + " below what you paid for them.</p>"));
    } else {
      p.appendChild(el('<p class="panel-note">Gross profit appears once every sold card has its purchase cost. ' + r.knownSoldCosts + " of " + r.sold + " recorded.</p>"));
    }
    var margin = r.gross != null && r.revenue ? r.gross / r.revenue : null;
    var best = sold.slice().sort(function (a, b) { return num(b.sold_price) - num(a.sold_price); })[0];
    p.appendChild(el('<div class="kpi-row"><div class="kpi"><span>Gross margin</span><b>' + (margin == null ? "—" : Math.round(margin * 100) + "%") + "</b>" + (margin == null ? "" : Charts.meter(Math.max(0, margin) * 100, 100, { label: "Gross margin" })) + '</div><div class="kpi"><span>Average sale</span><b>' + money0(r.revenue / r.sold) + "</b><small>" + r.sold + " " + (r.sold === 1 ? "sale" : "sales") + '</small></div><div class="kpi"><span>Best sale</span><b>' + money0(best.sold_price) + "</b><small>" + esc(best.player) + '</small></div><div class="kpi"><span>Net profit</span><b>' + (r.net == null ? "—" : money0(r.net)) + "</b><small>" + (r.net == null ? "Needs fees and shipping" : "After selling costs") + "</small></div></div>"));
    return p;
  }
  function ledgerPanel(sold) {
    var p = el('<section class="panel wide cv-sales"><h3>Your sales</h3><p class="section-note">Hollow dots show purchase cost and solid dots show sale price. Net profit deducts purchase cost and selling costs. A dash means unavailable.</p></section>');
    if (!sold.length) { p.appendChild(emptyPanel("No sales yet", "Your first recorded sale will show here.")); return p; }
    var max = Math.max.apply(null, sold.map(function (c) { return Math.max(num(c.sold_price), Selling.cost(c) || 0); })) || 1;
    sold.forEach(function (c) {
      const cost = Selling.cost(c), price = Selling.amount(c.sold_price);
      const gross = price == null || cost == null ? null : Selling.round(price-cost);
      const breakdown = Selling.saleBreakdown(c,salePolicy());
      const net = breakdown && breakdown.net;
      const lo = cost == null ? price : Math.min(cost,price);
      const track = price == null ? '' : '<span class="dumbbell" aria-hidden="true"><span class="db-track"></span>' +
        (cost == null ? '' : '<span class="db-span'+(gross<0?' neg':'')+'" style="left:'+lo/max*100+'%;width:'+Math.abs(gross)/max*100+'%"></span><span class="db-a" style="left:'+cost/max*100+'%"></span>')+
        '<span class="db-b" style="left:'+price/max*100+'%"></span></span>';
      const cells = [['Cost',cost],['Sale',price],['Gross',gross],['Selling costs',breakdown && breakdown.sellCosts],['Est. net profit',net]];
      const row = el('<button class="cv-sale" type="button">'+thumb(c)+
        '<span class="cv-item"><b>'+esc(c.player)+'</b><small>'+esc(savedDate(c.sold_date))+' · '+esc(c.sku)+'</small>'+track+'</span>'+
        '<span class="cv-cells">'+cells.map(([label,v],i)=>'<span><small>'+label+'</small><b class="'+(v<0?'down':i===4 && v>0?'up':'')+'">'+caseCash(v)+'</b></span>').join('')+'</span></button>');
      row.onclick = function () { openModal(c); };
      p.appendChild(row);
    });
    return p;
  }
  function concentrationPanel(held) {
    var vals = held.map(function (c) { return Selling.reference(c) || 0; }), share = Charts.cumulativeShare(vals);
    var p = el('<section class="panel"><h3>How concentrated the vault is</h3></section>');
    if (share.length < 2) { p.appendChild(el('<p class="ch-empty">Needs at least two priced cards.</p>')); return p; }
    var top = held.slice().sort(function (a, b) { return (Selling.reference(b) || 0) - (Selling.reference(a) || 0); })[0];
    var half = share.filter(function (r) { return r.cumulative >= 0.5; })[0];
    p.appendChild(el('<p class="insight"><b>' + esc(top.player) + "</b> alone is " + Math.round(share[0].share * 100) + "% of the vault. Half the value sits in your top <b>" + half.rank + "</b> " + (half.rank === 1 ? "card" : "cards") + ".</p>"));
    p.appendChild(chartSlot("pareto-slot", function (w) { return Charts.paretoChart(vals, { w: w, h: 180, marks: [1, 3, 10] }); }));
    p.appendChild(el('<p class="panel-note">Cards ranked from most to least valuable. The line adds up their share of the total.</p>'));
    return p;
  }
  function confidencePanel(held) {
    var segs = basisSegments(held), total = segs.reduce(function (n, s) { return n + s.value; }, 0), strong = segs[0].value + segs[1].value;
    return el('<section class="panel"><h3>How sure the values are</h3><p class="insight"><b>' + (total ? Math.round(strong / total * 100) : 0) + "%</b> of the vault value comes from real sold prices or PSA. The rest comes from eBay listings or hand-set prices.</p>" + Charts.stackedBar(segs, { label: "Vault value by pricing source" }) + "</section>");
  }
  function compositionPanel() {
    var s = state.data.summary, rows = function (list) { return (list || []).map(function (g) { return { label: g.name, note: g.count + (g.count === 1 ? " item" : " items"), value: g.value }; }); };
    return el('<section class="panel"><h3>What the vault is made of</h3><p class="sub-label">By sport</p>' + Charts.barList(rows(s.sport_stats)) + '<p class="sub-label">By grade</p>' + Charts.barList(rows(s.grade_stats)) + "</section>");
  }
  function listingsPanel() {
    var listed = heldCards().filter(Selling.listed);
    if (!listed.length) return null;
    var rows = listed.map(function (c) {
      var ask = Selling.amount((c.owner_listing || {}).asking_price), ref = Selling.reference(c), age = Selling.listingAge(c);
      if (ask == null || !ref) return { label: shortName(c), note: "Ask not recorded", value: 0, valueText: "—" };
      var prem = (ask - ref) / ref;
      return { label: shortName(c), note: "Value " + money0(ref) + (age != null ? ", " + age + (age === 1 ? " day" : " days") + " listed" : ""), sub: "Ask " + money0(ask), value: prem * 100, valueText: (prem >= 0 ? "+" : "−") + Math.abs(Math.round(prem * 100)) + "%", tone: prem < 0 ? "neg" : "" };
    }).sort(function (a, b) { return b.value - a.value; });
    return el('<section class="panel"><h3>Your asks vs saved values</h3><p class="section-note">How far each eBay asking price sits above the card’s saved value. Asks are not sales.</p>' + Charts.barList(rows) + "</section>");
  }
  function moversPanel() {
    var movers = moverCards().slice(0, 6);
    if (!movers.length) return null;
    var p = el('<section class="panel"><h3>Value moves · ' + esc(state.valuePeriod) + '</h3><p class="section-note">Latest dated saved-value changes for the selected period.</p></section>');
    movers.forEach(function (c) {
      var m=cardMovement(c);
      var row = el('<button class="mover-row" type="button">' + thumb(c) + '<span class="mv-name"><b>' + esc(c.player) + "</b><small>" + esc(moveStamp(m)) + "</small></span><span>" + Charts.sparkline(m.points, 76, 26, { area: true, time: true, direction: m.direction }) + '</span><span class="mv-val"><b>' + displayPrice(Selling.reference(c)) + "</b>" + changeChip(c) + "<small>" + moveMoney(m.delta) + "</small></span></button>");
      row.onclick = function () { openModal(c); };
      p.appendChild(row);
    });
    return p;
  }
  function mapPanel(held) {
    if (held.length < 3) return null;
    var scored = held.map(function (c) { return { c: c, s: sellScore(c), v: Selling.reference(c) || 1 }; });
    var pts = scored.map(function (x) {
      return { id: x.c.sku, x: x.v, y: x.s.score, r: 4 + Math.min(6, Math.log(x.v + 1)), cls: "sc-" + x.s.bars, label: x.c.player + ", " + money0(x.v) + ", readiness " + x.s.score };
    });
    var p = el('<section class="panel"><h3>Collection map</h3><p class="section-note">Right is a higher saved value. Up is a readiness score built from grade, autograph, serial number, rookie status, sport and how the value was sourced. It sorts cards; it does not predict when they sell.</p></section>');
    var s = chartSlot("map-slot", function (w) { return Charts.scatterChart(pts, { w: w, h: 240, xLog: true, zoneLabel: "More ready", label: "Collection map" }); });
    s._after = function (slot) {
      slot.querySelectorAll(".sc-pt").forEach(function (g) {
        var open = function () { var c = findCard(g.getAttribute("data-id")); if (c) openModal(c); };
        g.addEventListener("click", open);
        g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      });
    };
    p.appendChild(s);
    p.appendChild(el('<div class="map-legend"><span><i class="conf-1"></i>Strong</span><span><i class="conf-2"></i>Good</span><span><i class="conf-3"></i>Fair</span><span><i class="conf-4"></i>Low</span></div>'));
    var d = el('<details class="twin"><summary>See every readiness score</summary><table class="twin-table"><thead><tr><th>Card</th><th>Readiness</th><th>Saved value</th></tr></thead><tbody></tbody></table></details>');
    scored.sort(function (a, b) { return b.s.score - a.s.score; }).forEach(function (x) {
      var tr = document.createElement("tr");
      [x.c.player, String(x.s.score), displayPrice(x.v)].forEach(function (t) { var td = document.createElement("td"); td.textContent = t; tr.appendChild(td); });
      d.querySelector("tbody").appendChild(tr);
    });
    p.appendChild(d);
    return p;
  }
  function historyPanel() {
    var hist = historyPoints();
    var p = el('<section class="panel wide"><h3>Vault value over time</h3><p class="section-note">The saved value of everything in the vault on each snapshot day. Cards added, sold and re-priced all move this line; hollow dots mark re-pricing days.</p></section>');
    p.appendChild(areaSlot(hist, { h: 220, label: "Vault value over time" }));
    p.appendChild(twinTable(hist, "Vault value", "See dated totals", money));
    return p;
  }
  function costsPanel(r) {
    var missing = heldCards().filter(function (c) { return Selling.cost(c) === null; }).sort(function (a, b) { return (Selling.reference(b) || 0) - (Selling.reference(a) || 0); });
    var p = el('<section class="panel"><h3>Purchase costs</h3><p class="insight"><b>' + r.heldCostCount + " of " + r.held + "</b> items have what you paid recorded. Profit tracking needs the rest.</p>" + Charts.meter(r.heldCostCount, r.held, { label: "Costs recorded" }) + "</section>");
    if (missing.length) {
      var d = el('<details class="twin"><summary>Add missing costs (' + missing.length + ')</summary><div class="cost-gap-list"></div></details>');
      missing.forEach(function (c) {
        var b = el('<button type="button"><span>' + esc(c.player) + "</span><b>Add cost</b></button>");
        b.onclick = function () { openModal(c); setTimeout(function () { var i = document.getElementById("myCost"); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); } }, 80); };
        d.querySelector(".cost-gap-list").appendChild(b);
      });
      p.appendChild(d);
    }
    return p;
  }

  // Interactive Results. Keep exploration state apart from the catalog and all owner stores.
  function exchangeResults(view, group, basis, metric) {
    state.exchange = {view:view || 'Map', group:group || 'Player', basis:basis || 'Value', metric:metric || 'net'};
    journey.positions.value = 0;
    setTab('value');
  }

  function exchangeExplorer() {
    const S=Selling, M=Movement, D=state.data, policy=salePolicy();
    const held=heldCards(), sold=D.cards.filter(c=>!S.held(c));
    const st=state.exchange=Object.assign({
      view:'Map', group:'Player', basis:'Value', pick:'all', metric:'net', month:'',
      point:-1, trend:'matched', period:state.valuePeriod, left:0, right:0
    },state.exchange);
    if(st.period!==state.valuePeriod){st.period=state.valuePeriod;st.point=-1;st.trend='matched'}
    const money=n=>Number.isFinite(n)?(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
    const grade=c=>c.is_merch?'Memorabilia':c.graded?[c.grader,c.grade].filter(Boolean).join(' ')||'Graded':'Raw';
    const dateLabel=savedDate;
    const root=el('<section class="ix-block" aria-label="Interactive results"><div class="ix-nav ix"></div><div class="ix-work"><section class="ix ix-tools" aria-label="Explore totals"></section><section class="ix ix-details" aria-label="Matching records" tabindex="-1"></section></div></section>');
    const nav=root.querySelector('.ix-nav'), leftPane=root.querySelector('.ix-tools'), rightPane=root.querySelector('.ix-details');
    const total = (arr,f)=>arr.length?S.round(arr.reduce((v,x)=>v+f(x),0)):null;
    const soldRow=c=>S.saleBreakdown(c,policy);
    const heldRow=c=>!(S.reference(c)>0&&S.cost(c)>0)?null:S.saleBreakdown({sku:c.sku,sold:true,sold_price:c.asking_price,cost:c.cost},policy);
    const signed=moveMoney;
    const tone=n=>n==null?'':n<0?'ix-loss':n>0?'ix-gain':'';
    const compactDate=d=>d?dateLabel(d).split(',')[0]:'Undated';
    const percent=(v,t)=>v!=null&&t>0?(v/t*100).toFixed(1)+'%':'—';
    const initialPair=s=>String(s||'').split(/[ /]+/).map(w=>w.slice(0,1)).slice(0,2).join('');
    const action=(key,v)=>'data-ix="'+key+'" data-ix-val="'+esc(JSON.stringify(v))+'"';
    function chips(key,entries,chosen,cls=''){
      return '<div class="ix-chips '+cls+'">'+entries.map(([val,label])=>'<button '+action(key,val)+' aria-pressed="'+(val===chosen)+'">'+esc(label)+'</button>').join('')+'</div>';
    }
    const note=s=>'<p class="ix-note">'+s+'</p>';
    const cap=s=>'<div class="ix-cap">'+s+'</div>';
    const wrap=s=>'<div class="ix-box">'+s+'</div>';
    const title=(l,r='')=>'<div class="ix-line"><h3>'+esc(l)+'</h3><small>'+r+'</small></div>';
    const stat=(label,value,sub,cls='')=>'<div class="ix-stat">'+cap(label)+'<strong class="'+cls+'">'+value+'</strong><small>'+sub+'</small></div>';
    function row(c,value,sub,cls='',tag=''){
      return '<button type="button" class="ix-row" data-ix-card="'+esc(c.sku)+'"><span class="ix-img">'+(c.image?'<img src="'+esc(c.image)+'" loading="lazy" decoding="async" alt="">':'<span aria-hidden="true">'+esc(initialPair(c.player))+'</span>')+'</span><span><b>'+esc(c.player)+'</b><small>'+esc(c.sku)+' · '+esc(grade(c))+'</small>'+(tag?'<small>'+tag+'</small>':'')+'</span><span><b class="'+cls+'">'+value+'</b><small>'+sub+'</small></span></button>';
    }
    const evidence = {sold:'Sold basis',psa:'PSA estimate',est_sold:'Ask estimate',asking:'Ask / manual'};
    const groups = {
      Player:c=>c.player, Team:c=>c.team, Grade:c=>grade(c), Sport:c=>c.sport, Source:c=>Object.hasOwn(evidence,c.price_basis)?evidence[c.price_basis]:'Unspecified', Listing:c=>S.listed(c)?'Listed':'Unlisted'
    };
    function abbrev(g,k){
      if(g.other)return 'Others';
      const l=g.label;
      if(k==='Player')return l.split(' / ').map(a=>a.split(' ').at(-1)).join(' / ');
      return l;
    }
    /* Place tangent circles with radius proportional to the square root of value.
       Optimize the occupied rectangle for a 4:3 display without resizing individual circles. */
    function bubbles(vals){
      const cs=[];
      const bounds=a=>{
        let x1=Math.min(...a.map(p=>p.x-p.r)),x2=Math.max(...a.map(p=>p.x+p.r)),y1=Math.min(...a.map(p=>p.y-p.r)),y2=Math.max(...a.map(p=>p.y+p.r));
        return {w:x2-x1,h:y2-y1,x:x1,y:y1};
      };
      vals.map((v,i)=>({id:i,r:Math.sqrt(v)})).sort((a,b)=>b.r-a.r).forEach(({id,r})=>{
        let best={id,r,x:0,y:0},score=Infinity;
        for(const c of cs)for(let i=0;i<96;i++){
          let a=i*Math.PI/48,x=c.x+(r+c.r)*Math.cos(a),y=c.y+(r+c.r)*Math.sin(a);
          if(cs.some(p=>Math.hypot(p.x-x,p.y-y)+1e-7<p.r+r))continue;
          const candidate={x,y,r,id};
          const {w,h}=bounds([...cs,candidate]);
          const n=Math.max(w,h*4/3)+0.14*(w+h)+Math.hypot(x,y)*0.026;
          if(n<score){score=n;best=candidate}
        }
        cs.push(best);
      });
      const b=bounds(cs),sc=Math.min(400/b.w,300/b.h);
      return cs.map(p=>({id:p.id,x:200+(p.x-p.r-b.x-b.w/2)*sc,y:150+(p.y-p.r-b.y-b.h/2)*sc,w:p.r*2*sc,h:p.r*2*sc}));
    }
    function allocation(st){
      const cost=st.basis==='Cost',f=cost?S.cost:S.reference;
      const usable=held.filter(c=>f(c)!=null), excluded=held.filter(c=>f(c)==null), all=total(usable,f);
      const bins=new Map();
      for(const c of usable){
        const key=String(groups[st.group](c)||'Unspecified');
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(c);
      }
      let binsArr=[...bins].map(([label,rows])=>({rows,label,value:total(rows,f)})).sort((a,b)=>b.value-a.value);
      const n=binsArr.length;
      if(n>9){
        let rows=binsArr.splice(8).flatMap(x=>x.rows);
        binsArr.push({label:'Other '+st.group.toLowerCase()+'s',rows,value:total(rows,f),other:true});
      }
      // Persist the group by name across a changed cost or sale, even if its rank changes.
      if(st.pickName){
        const index=binsArr.findIndex(g=>g.label===st.pickName);
        st.pick=index>=0?index:'all';
      }
      if(st.pick==='missing'&&!excluded.length)st.pick='all';
      st.pickName=binsArr[st.pick]?.label||'';
      const active=st.pick==='missing'&&excluded.length?{label:cost?'Cost missing':'Value missing',rows:excluded,value:null}:binsArr[st.pick]||{label:cost?'Known costs':'Held inventory',rows:usable,value:all};
      if(!(all>0))return [wrap(title('Allocation')+chips('basis',[['Value','Value'],['Cost','Cost']],st.basis)+note('No positive amounts for this view. Only recorded amounts count.')),wrap(title('Held inventory',held.length+' items')+held.map(c=>row(c,money(f(c)),cost?'Recorded cost':'Saved value')).join(''))];
      const isBubble=st.view==='Bubbles';
      const layout=isBubble?bubbles(binsArr.map(g=>g.value)).filter(g=>g.w>0):Charts.treemapLayout(binsArr.map(({value},id)=>({id,value})),0,0,400,300);
      const heading=cost?'Recorded cost':'Saved value';
      let graphic='<div class="ix-geometry '+(isBubble?'ix-orbs':'ix-blocks')+'">'+layout.map(({id,x,y,w,h})=>{
        const g=binsArr[id],name=abbrev(g,st.group),descr=g.label+' · '+money(g.value)+' · '+percent(g.value,all);
        const alias=({Memorabilia:'Merch',Basketball:'BKB',Baseball:'BB',Soccer:'SOC',Hockey:'HKY',Football:'FB','PSA estimate':'PSA','Ask estimate':'Est.','Ask / manual':'Ask','Sold basis':'Sold'})[name]||((name.length>6||w<84)?initialPair(g.label):name);
        const nameFits=w>=42&&h>=41, valueFits=w>=91&&h>=91;
        return '<span aria-hidden="true" class="ix-item ix-color'+id+(name.length>8?' ix-lname':'')+'" '+action('pick',id)+' aria-pressed="'+(st.pick===id)+'" aria-label="'+esc(descr)+'" title="'+esc(descr)+'" style="left:'+x/4+'%;top:'+y/3+'%;width:'+w/4+'%;height:'+h/3+'%"><span>'+(nameFits?'<b class="ix-big-name">'+esc(name)+'</b><b class="ix-brief-name">'+esc(alias)+'</b>':'')+(valueFits?'<small>'+percent(g.value,all)+'</small>':'')+'</span></span>';
      }).join('')+'</div>';
      const byGroup=chips('group',Object.keys(groups).map(g=>[g,g]),st.group,'ix-groups');
      let left=wrap('<div class="ix-line"><span class="ix-small">'+heading+'</span>'+chips('basis',[['Value','Value'],['Cost','Cost']],st.basis)+'</div>'+
        '<button class="ix-total" '+action('pick','all')+'>'+stat('Held inventory',money(all),usable.length+' of '+held.length+' items · '+n+' '+st.group.toLowerCase()+' groups')+'</button>'+byGroup+graphic+
        note('Area follows '+heading.toLowerCase()+'. '+(n>9?'Eight largest groups shown separately. ':'')+'Select a group to inspect it.')+
        (excluded.length?'<button class="ix-exclude" '+action('pick','missing')+'>'+excluded.length+' excluded · '+(cost?'cost':'value')+' missing</button>':'')+
        '<div class="ix-legend">'+binsArr.map((g,id)=>'<button '+action('pick',id)+' aria-pressed="'+(st.pick===id)+'"><i class="ix-color'+id+'"></i><span>'+esc(g.label)+'</span><b>'+money(g.value)+'</b><small>'+percent(g.value,all)+'</small></button>').join('')+'</div>');
      const rows=active.rows.slice().sort((a,b)=>(f(b)??0)-(f(a)??0));
      const covered=rows.map(heldRow).filter(r=>r?.net!=null);
      const net=total(covered,r=>r.net);
      let right=wrap(title(active.label,rows.length+(rows.length===1?' item':' items'))+
        '<div class="ix-statline">'+stat(heading,money(active.value),active.value==null?'Outside chart':percent(active.value,all)+' of shown '+(cost?'cost':'value'))+
        stat('Est. net if sold',signed(net),covered.length+' with value and cost',tone(net))+'</div>'+
        (st.pick!=='all'?'<button class="ix-clear" '+action('pick','all')+'>Show full allocation</button>':'')+
        note('Net uses saved values less cost and estimated selling expenses.'+(st.group==='Player'?' Dual-player items stay together.':'')+' '+esc(D.generated||''))+
        rows.map(c=>row(c,money(f(c)),cost?'Value '+money(S.reference(c)):'Cost '+money(S.cost(c)),'',esc(c.is_merch?c.item_type:c.set))).join(''));
      return [left,right];
    }
    function sales(st){
      const monthOf=c=>/^\d{4}-(0[1-9]|1[0-2])-/.test(c.sold_date)?c.sold_date.slice(0,7):'Undated';
      const months=[...new Set(sold.map(monthOf))].sort();
      if(!months.includes(st.month))st.month='';
      const monthLabel=d=>d==='Undated'?d:new Date(d+'-01T12:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
      const salesBy=k=>sold.filter(c=>!k||monthOf(c)===k);
      const tx=salesBy(st.month).slice().sort((a,b)=>(b.sold_date||'').localeCompare(a.sold_date||''));
      const m=S.moneySplit(tx,policy);
      if(!m)return [wrap(title(tx.length?'Partial sale records':'No recorded sales')+note(tx.length?'A price or expense is missing. Inspect the sale records before estimating profit.':'Your first recorded sale will start this chart.')+(st.month?'<button class="ix-clear" '+action('month','')+'>All sales</button>':'')),wrap(tx.map(c=>row(c,money(S.amount(c.sold_price)),dateLabel(c.sold_date))).join('')||note('No transactions in this period.'))];
      const rows=[['revenue','Sales','price','Recorded'],['paid',m.unknownCost?'Known cost':'Cost','cost',m.unknownCost?m.unknownCost+' costs missing':'Recorded cost'],['fees','Fees','fees',m.realFees+' of '+m.count+' recorded'],['labels','Labels','label',m.realLabels+' of '+m.count+' recorded'],['supplies','Supplies','supplies','Estimated'],['net','Net profit','net',m.unknownCost?'Purchase costs missing':'Estimated after costs']];
      const selected=rows.find(r=>r[0]===st.metric)||rows.at(-1), f=r=>soldRow(r)?.[selected[2]]??null;
      const base=Math.max(1,m.revenue,m.paid+m.fees+m.labels+m.supplies),zero=Math.max(0,base-m.revenue);
      let cursor=m.revenue;
      const flow=rows.map(([key,label],i)=>{
        let x=m[key], signedVal=(i>0&&i<5)&&x!=null?-x:x;
        let start=i===0||i===5?0:cursor;
        const end=start+(signedVal??0);
        cursor=end;
        return '<button class="ix-flowrow ix-step'+i+'" '+action('metric',key)+' aria-pressed="'+(st.metric===key)+'"><span>'+label+'</span><span class="ix-track">'+(x==null||x===0?'':'<i class="'+(key==='net'&&x<0?'ix-negative':'')+'" style="left:'+Math.max(0,(zero+Math.min(start,end))/base*100)+'%;width:'+Math.abs(end-start)/base*100+'%"></i>')+'</span><b>'+money(signedVal)+'</b></button>';
      }).join('');
      const sums=months.map(k=>S.moneySplit(salesBy(k),policy));
      const max=Math.max(...sums.map(s=>Math.max(s?.revenue||0,Math.abs(s?.net||0))),1);
      let left=wrap(title('Sales breakdown',st.month?monthLabel(st.month):'All dates')+'<div class="ix-statline">'+stat('Gross sales',money(m.revenue),m.count+' recorded')+stat('Est. net profit',money(m.net),m.net==null?'Cost incomplete':percent(m.net,m.revenue)+' margin',tone(m.net))+'</div><div class="ix-flow">'+flow+'</div>'+note('Select a line for its transactions. '+(m.unknownCost?m.unknownCost+' purchase costs missing. ':'')+'Estimated proceeds before purchase costs '+money(S.round(m.revenue-m.fees-m.shipping))+'. Settlement is separate.'))+
        wrap(title('Months with sales','Gross / Est. net')+
        '<div class="ix-months">'+months.map((k,i)=>'<button '+action('month',k)+' aria-pressed="'+(st.month===k)+'"><span>'+monthLabel(k)+'</span><span class="ix-pair"><i style="width:'+(sums[i]?.revenue||0)*100/max+'%"></i>'+(sums[i]?.net!=null?'<i class="'+(sums[i].net<0?'ix-negative':'')+'" style="width:'+Math.abs(sums[i].net)*100/max+'%"></i>':'')+'</span><span><b>'+money(sums[i]?.revenue)+'</b><small class="'+tone(sums[i]?.net)+'">'+money(sums[i]?.net)+'</small></span></button>').join('')+'</div>'+
        '<button class="ix-clear" '+action('month','')+'>All sales · '+sold.length+'</button>');
      const right=wrap(title(selected[1],st.month?monthLabel(st.month):'All dates')+stat(selected[3],money(m[selected[0]]),tx.length+' sale'+(tx.length===1?'':'s')+' · '+esc(D.generated||''))+
        tx.map(c=>{
          let b=soldRow(c),val=f(c);
          const source=st.metric==='fees'?(b.feesReal?'Recorded':'Estimate'):st.metric==='labels'?(b.labelReal?'Recorded':'Estimate'):st.metric==='supplies'?'Estimate':st.metric==='net'?'Est. net':'Recorded';
          return row(c,money(val),val==null?'Missing cost':(c.sold_local?'Device · ':'')+source,st.metric==='net'?tone(val):'',dateLabel(c.sold_date));
        }).join('')+
        note('Recorded fees and labels take priority. Supplies are estimated. Open a sale for details.'));
      return [left,right];
    }
    function historyView(st){
      const p=M.portfolio(held,st.period);
      const big=p.rows.filter(x=>bigMove(x.movement)).sort((a,b)=>Math.abs(b.movement.delta)-Math.abs(a.movement.delta));
      const chartIndex=st.point>=0&&p.points[st.point]?st.point:p.points.length-1;
      const point=p.points[chartIndex];
      const vals=p.points.map(x=>x.v), max=Math.max(...vals),min=Math.min(...vals);
      const dates=p.points.map(x=>Date.parse(x.d));
      let chart='';
      if(p.available){
        const points=vals.map((v,i)=>[5+90*(dates[i]-dates[0])/(dates.at(-1)-dates[0]),max===min?50:12+76*(max-v)/(max-min)]);
        const path=points.map(([x,y])=>x+','+y).join(' ');
        chart='<div class="ix-history"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="ixShade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs><polygon fill="url(#ixShade)" points="5,100 '+path+' 95,100"/><polyline fill="none" points="'+path+'" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>'+
          points.map(([x,y],i)=>'<i class="ix-dot'+(i===chartIndex&&st.trend==='matched'?' selected':'')+'" data-at="'+i+'" style="left:'+x+'%;top:'+y+'%"></i>').join('')+'</div>'+
          '<div class="ix-line"><small>'+compactDate(p.startDate)+' · '+money(p.baselineValue)+'</small><small>'+compactDate(p.endDate)+' · '+money(p.currentValue)+'</small></div>'+
          '<label class="ix-date"><span>Inspect date</span><select aria-label="Inspect saved value on a date">'+p.points.map((v,i)=>'<option value="'+i+'" '+(i===chartIndex?'selected':'')+'>'+dateLabel(v.d)+' · '+money(v.v)+'</option>').join('')+'</select></label>';
      }
      const filters={matched:['Matched',p.cohort],big:['$'+MIN_MOVE+'+ moves',big],rising:['Rising',p.risers],falling:['Falling',p.fallers],flat:['Unchanged',p.flat],missing:['Needs history',p.unavailable]};
      const [label,set]=filters[st.trend],isMatch=st.trend==='matched';
      // A common source-compatible baseline can precede an item's own period cutoff.
      const obs=new Map(p.cohort.map(({card:c})=>[c, M.card(c,'ALL').points.find(r=>r.d===point?.d)]));
      const value=({card:c,movement:m})=>isMatch?obs.get(c)?.p:m.delta;
      const sources=p.cohort.filter(({card:c})=>obs.get(c)?.applied===false).length;
      const left=wrap(title('Like-for-like value',p.stale?'Older prices':'Saved prices')+chips('period',M.PERIODS.map(r=>[r.key,r.label]),st.period,'ix-period')+
        (p.available?stat((p.approximate?'Approx. ':'')+(st.period==='ALL'?'All history':p.periodLabel)+' change',signed(p.delta),(p.pct>0?'+':'')+p.pct.toFixed(2)+'% · '+p.eligible+' of '+held.length+' items',tone(p.delta))+chart+note('Tap a date to see the same holdings at that point. Each item needs a comparable source on every plotted date.'):'<div class="ix-empty"><b>No shared baseline</b>'+note('The group lacks comparable dates. Individual changes may still be available.')+(st.period==='ALL'?'':'<button class="ix-clear" '+action('period','ALL')+'>Check available history</button>')+'</div>')+
        (p.stale?note('Observations are over eight days old.'):'')+
        '<div class="ix-filters">'+Object.entries(filters).map(([key,[label,rows]])=>'<button '+action('trend',key)+' aria-pressed="'+(key===st.trend)+'"><span>'+label+'</span><b>'+rows.length+'</b></button>').join('')+'</div>'+
        note('Rising and falling include small moves. Only individual changes of $'+MIN_MOVE+' or more qualify as movers. A source change or correction restarts the comparison.'));
      const right=wrap(title(label,st.period==='ALL'?'Available history':esc(st.period))+
        (isMatch&&point?stat(dateLabel(point.d),money(point.v),p.eligible+' items · '+sources+' carried forward'):set.length?note('Individual comparisons use each item’s own dates. Open an item for its evidence.'):'')+
        (set.length?set.slice().sort((a,b)=>(Math.abs(value(b))||0)-(Math.abs(value(a))||0)).map(({card:c,movement:m})=>{
          const v=value({card:c,movement:m});
          return row(c,isMatch?money(v):signed(v),isMatch?'Saved value':m.available?m.pct.toFixed(1)+'%':'No comparison',isMatch?'':tone(v),
            isMatch?esc(m.sourceLabel):m.available?(m.stale?'Older · ':'')+compactDate(m.baselineDate)+' – '+compactDate(m.asOf):esc(m.reason));
        }).join(''):note(isMatch?'No common history for this period. Choose a different period or inspect individual movements.':st.trend==='big'?'No individual move reached $'+MIN_MOVE+' for this period.':'No matching items in this period.')));
      return [left,right];
    }

    function draw() {
      nav.innerHTML=chips('view',['Map','Bubbles','Sales','History'].map(k=>[k,k]),st.view,'ix-tabs');
      const [left,right]=st.view==='Sales'?sales(st):st.view==='History'?historyView(st):allocation(st);
      leftPane.innerHTML=left;
      rightPane.innerHTML='<button type="button" class="ix-return" data-ix="return">↑ Back to chart</button>'+right;
      rightPane.setAttribute('aria-label',rightPane.querySelector('h3')?.textContent||'Matching records');
      leftPane.scrollTop=st.left;
      rightPane.scrollTop=st.right;
    }
    function reveal(target){
      const mast=document.getElementById('masthead');
      target.style.scrollMarginTop=(mast?mast.offsetHeight+10:100)+'px';
      target.scrollIntoView({block:'start'});
    }
    function select(key,val,origin) {
      if(key==='period'){
        state.valuePeriod=val;
        saveViewPrefs();
        rememberView();
        st.left=0; st.right=0; st.trend='matched'; st.point=-1;
        render(true);
        document.querySelector('.ix-period [aria-pressed=true]')?.focus({preventScroll:true});
        return;
      }
      if(key==='return'){
        reveal(root);
        nav.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
        return;
      }
      st[key]=val;
      if(['pick','basis','group'].includes(key))st.pickName='';
      if(['basis','group'].includes(key))st.pick='all';
      if(key==='point')st.trend='matched';
      if(key==='trend')st.point=-1;
      if(['basis','group','view'].includes(key))st.left=0;
      st.right=0;
      const show=['pick','metric','point','trend','month'].includes(key);
      const focus=origin?.closest('button,select');
      draw();
      if(show&&getComputedStyle(rightPane.firstElementChild).display!=='none'){
        reveal(rightPane);
        rightPane.focus({preventScroll:true});
      }else if(focus){
        const action=Array.from(root.querySelectorAll('button[data-ix]')).find(btn=>btn.dataset.ix===key&&btn.dataset.ixVal===JSON.stringify(val));
        const target=key==='point'?root.querySelector('.ix-date select'):action;
        target?.focus({preventScroll:true});
      }
    }
    root.addEventListener('click',function(ev){
      const btn=ev.target.closest('[data-ix],[data-ix-card],.ix-history');
      if(!btn)return;
      if(btn.hasAttribute('data-ix-card')){
        const card=D.cards.find(c=>c.sku===btn.dataset.ixCard);
        if(card)openModal(card);
      }else if(btn.classList.contains('ix-history')){
        const dots=Array.from(btn.querySelectorAll('.ix-dot'));
        const delta=node=>Math.abs((node.getBoundingClientRect().left+node.getBoundingClientRect().right)/2-ev.clientX);
        if(dots.length)select('point',Number(dots.reduce((a,b)=>delta(a)<delta(b)?a:b).dataset.at),btn);
      }else{
        select(btn.dataset.ix,JSON.parse(btn.dataset.ixVal||'null'),btn);
      }
    });
    root.addEventListener('change',function(ev){
      if(ev.target.matches('.ix-date select'))select('point',Number(ev.target.value),ev.target);
    });
    leftPane.addEventListener('scroll',()=>{st.left=leftPane.scrollTop},{passive:true});
    rightPane.addEventListener('scroll',()=>{st.right=rightPane.scrollTop},{passive:true});
    draw();
    requestAnimationFrame(()=>{if(root.isConnected){leftPane.scrollTop=st.left;rightPane.scrollTop=st.right}});
    return root;
  }

  function viewResults() {
    var cards = state.data.cards, r = Selling.results(cards), held = pricedHeld();
    var sold = cards.filter(function (c) { return c.sold; }).sort(function (a, b) { return String(b.sold_date).localeCompare(String(a.sold_date)); });
    var w = el('<div class="view results"></div>');
    w.appendChild(pageHead("Results", "What you sold, what you made, and what the vault is made of."));
    w.appendChild(exchangeExplorer());
    var grid = el('<div class="results-grid"></div>');
    w.appendChild(grid);
    function section(title, panels) {
      grid.appendChild(el('<h2 class="cv-band">'+title+'</h2>'));
      panels.forEach(panel=>{if(panel)grid.appendChild(panel);});
    }
    section('Sales &amp; costs', [pnlPanel(r, sold), ledgerPanel(sold), costsPanel(r)]);
    section('Collection mix', [concentrationPanel(held), confidencePanel(held), compositionPanel(), listingsPanel()]);
    section('Value history', [moversPanel(), mapPanel(held), historyPanel()]);
    return w;
  }

  // ---------- About ----------
  function viewAbout() {
    var s = state.data.summary, w = el('<div class="view about"></div>');
    w.appendChild(pageHead("About", "Card Vault " + APP_VERSION + ". Your collection, values, selling plans and buying rules in one place."));
    w.appendChild(el('<div class="about-grid"><section class="panel"><h3>Where values come from</h3><div class="basis-key"><div><span class="basis b-sold">REAL</span>Sold prices you recorded, or a reviewed median of reported sales</div><div><span class="basis b-psaval">PSA</span>PSA’s estimate for the card at that grade</div><div><span class="basis b-est">EST</span>eBay asking prices discounted toward sold</div><div><span class="basis b-ask">ASKING</span>What sellers ask on eBay, or a hand-set price</div></div></section>' +
      '<section class="panel"><h3>Research order</h3><p>Check Terapeak / Product Research first. Use eBay sold results only when Product Research is unavailable or has no exact match.</p></section>' +
      '<section class="panel"><h3>This copy</h3><p>Data built ' + esc(state.data.generated) + ". " + s.total_cards + " items tracked, including sold ones.</p><p>Values are saved references, not live quotes. Selling plans and lot drafts save on this device only.</p></section></div>"));
    return w;
  }

  // ---------- card detail sheet ----------
  function basisText(c, ms) {
    var byHand = !c.reviewed_price && c.price_basis === "est_sold" && c.basis_note;   // a hand-set value never claims the recorded sales
    return c.reviewed_price ? "Reviewed median of reported sales" : byHand ? "Estimate, set by hand" : ms ? "From " + ms.count + " sold price" + (ms.count === 1 ? "" : "s") + " you recorded"
      : c.price_basis === "sold" ? "From real eBay sold prices" : c.price_basis === "psa" ? "PSA estimate for this card and grade"
      : c.price_basis === "est_sold" ? "Estimated from eBay asking prices" : "From eBay asking prices or hand-set";
  }
  function valueBlock(c) {
    var ref = Selling.reference(c), cost = Selling.cost(c), ms = mySold(c), o = c.owner_listing || {}, ask = Selling.listed(c) ? Selling.amount(o.asking_price) : null;
    var lab, sub, base = c.sold ? Selling.amount(c.sold_price) : ref;
    if (c.sold) { lab = "Sold for"; sub = c.sold_date ? "On " + savedDate(c.sold_date) : ""; }
    else { lab = "Saved value"; sub = ref != null ? basisText(c, ms) : "No value yet. Check Product Research."; }
    var profit = cost != null && base != null ? base - cost : null;
    var profitNote = cost == null ? "Needs your cost" : base == null ? (c.sold ? "Needs sale price" : "Needs saved value") : "Before fees & shipping";
    var t1 = '<div class="stat-tile"><span class="st-k">You paid</span>' + (cost != null ? '<span class="st-v">' + exhibitMoney(cost) + "</span>" + (base > 0 ? Charts.meter(Math.min(cost, base), base, { label: "Cost as a share of value" }) + '<span class="st-n">' + Math.round(cost / base * 100) + "% of value</span>" : "") : '<button class="mhadd" id="mhAddCost" type="button">+ Add</button><span class="st-n">Unlocks profit</span>') + "</div>";
    var t2 = '<div class="stat-tile"><span class="st-k">' + "Gross profit" + '</span><span class="st-v ' + (profit == null ? "" : profit >= 0 ? "up" : "down") + '">' + (profit == null ? "—" : (profit >= 0 ? "+" : "−") + money(Math.abs(profit))) + '</span><span class="st-n">' + profitNote + "</span></div>";
    var ev = Selling.soldEvidence(c);
    var t3 = ask != null
      ? '<div class="stat-tile"><span class="st-k">Your eBay ask</span><span class="st-v">' + exhibitMoney(ask) + "</span>" + (ref > 0 ? Charts.meter(Math.min(ref, ask), Math.max(ref, ask), { label: "Saved value versus your ask" }) + '<span class="st-n">' + (ask >= ref ? "+" : "−") + Math.abs(Math.round((ask - ref) / ref * 100)) + "% vs value</span>" : "") + "</div>"
      : '<div class="stat-tile"><span class="st-k">Sales, 90 days</span><span class="st-v">' + ev.count + '</span><span class="st-n">' + (ev.newest ? "Latest " + esc(savedDate(ev.newest)) : "None recorded") + "</span></div>";
    return '<div class="value-block"><p class="vb-label">' + lab + '</p><p class="vb-value"><span class="foil-text">' + exhibitMoney(base) + "</span>" + changeChip(c) + '</p><p class="vb-sub">' + esc(sub) + '</p><div class="stat-tiles">' + t1 + t2 + t3 + "</div>" + (c.cost_local ? '<p class="vb-sub">Cost saved on this phone.</p>' : "") + (profit != null ? '<p class="vb-sub">Profit is before eBay fees and shipping.</p>' : "") + "</div>";
  }
  function historyMeta(pts) {
    var first = pts[0].v, last = pts[pts.length - 1].v, corr = null;
    pts.forEach(function (p, i) { if (p.c && i > 0) corr = p; });
    var pct = first ? (last - first) / first * 100 : 0;
    var chg = corr ? '<span class="muted">re-priced ' + esc(savedDate(corr.d)) + "</span>" : Math.abs(pct) < 0.5 ? '<span class="muted">flat</span>' : '<span class="chg ' + (pct > 0 ? "up" : "down") + '">' + (pct > 0 ? "▲" : "▼") + Math.abs(pct).toFixed(Math.abs(pct) >= 10 ? 0 : 1) + "%</span>";
    return '<div class="history-meta"><span><b>' + money0(first) + "</b> to <b>" + money0(last) + "</b> since " + esc(savedDate(pts[0].d)) + "</span>" + chg + "</div>";
  }
  function compResearchLinks(query, soldUrl) {
    return '<div class="comp-research"><span class="research-eyebrow">Check the market</span><a class="research-primary" href="' + esc(terapeakUrl(query || "")) + '" target="_blank" rel="noopener"><span class="step">1</span>Terapeak / Product Research' + icon("external") + '</a><details class="research-fallback"><summary><span class="step">2</span>eBay sold results, the fallback</summary><p>Use this if Product Research is unavailable or has no exact matches.</p><a href="' + esc(soldUrl) + '" target="_blank" rel="noopener">Open eBay sold results</a></details><small>Match the year, set, parallel and grade. Product Research opens in your eBay seller account.</small></div>';
  }
  // Layout preferences never own the current record, filters or route.
  function preferredLayout(value) {
    return ["phone", "book", "stack"].includes(value) ? value : "full";
  }
  function screenLayout(width, preference) {
    return width < 680 ? "phone" : preferredLayout(preference);
  }
  function chooseLayout(id) {
    const mode = preferredLayout(id);
    document.documentElement.dataset.duo = mode;
    try { localStorage.setItem("cv-duo-layout", mode); } catch (_) {}
    measureNav();
    hydrate(document);
    window.dispatchEvent(new Event("resize"));
  }
  function layoutButtons() {
    const group = el('<div class="cv-modes" role="group" aria-label="Duo view"></div>');
    [["full","Full"],["book","Book"],["stack","Split"]].forEach(([key,label])=>{
      const b = el('<button type="button" data-cv-layout="'+key+'">'+label+'</button>');
      b.onclick = () => chooseLayout(key);
      group.appendChild(b);
    });
    return group;
  }
  function syncLayoutLabels(mode) {
    document.querySelectorAll('[data-cv-layout]').forEach(b=>{
      const selected = String(mode === b.dataset.cvLayout);
      if (b.getAttribute('aria-pressed') !== selected) b.setAttribute('aria-pressed', selected);
    });
    const picker = document.getElementById('duoLayout');
    if (picker) {
      const label = ({full:'Full',phone:'Compact',book:'Book',stack:'Split'})[mode];
      picker.title = 'Duo layout · ' + label;
      picker.setAttribute('aria-label',picker.title);
    }
  }

  // Use the same price, fee tiers and shipping rule as the card's estimated
  // net. A hypothetical sale never inherits fees, postage or evidence from
  // a real sale and never enters a plan, storage or the listing workflow.
  function cardTrial(card, amount, policy, rate) {
    const price = Selling.amount(amount);
    if (!Selling.held(card) || !policy || price == null || price <= 0 ||
        !Number.isSafeInteger(Math.round(price * 100)) || price !== Selling.round(price)) return null;
    const trialPolicy = Object.assign({}, policy);
    if (rate !== undefined) {
      const percent = Selling.amount(rate);
      if (percent == null || percent >= 100) return null;
      trialPolicy.fee_rate = percent / 100;
    }
    const q = Selling.saleBreakdown({sku:card.sku, sold:true, sold_price:price, cost:card.cost}, trialPolicy);
    if (!q) return null;
    return Object.assign({}, q, {proceeds:Selling.round(price - q.sellCosts)});
  }
  function cardCalculator(card) {
    const policy = salePolicy();
    const ask = Selling.listed(card) ? Selling.amount((card.owner_listing || {}).asking_price) : null;
    const ref = Selling.reference(card), cost = Selling.cost(card);
    const initial = ref || ask || null;
    const max = Math.max(ask || 0, ref || 0, cost || 0);
    const merchandise = /^MERCH-/i.test(card.sku || '');
    const fee = Selling.amount((policy || {}).fee_rate);
    const box = el('<section class="dsec cv-trial" aria-label="Offer calculator">'+
      '<header><h3>Offer calculator</h3><output aria-live="polite"></output></header>'+
      '<div class="cv-trial-ledger"></div>'+
      '<div class="cv-trial-inputs"><label>Try an offer ($)<input type="number" inputmode="decimal" min="0.01" step="0.01" class="cv-amount"></label>'+
      '<input class="cv-slider" type="range" min="0.01" step="0.01" aria-label="Adjust offer in dollars">'+
      (!merchandise ? '<label>Base fee (%)<input type="number" inputmode="decimal" step="any" min="0" max="99.99" class="cv-fee"></label>' : '')+
      '<button type="button" class="cv-reset">Reset</button></div>'+
      '<p class="cv-trial-note"></p><details><summary>How the estimate works</summary><p></p></details></section>');
    const amount = box.querySelector('.cv-amount'), slider = box.querySelector('.cv-slider');
    const rate = box.querySelector('.cv-fee'), output = box.querySelector('output');
    const ledger = box.querySelector('.cv-trial-ledger'), note = box.querySelector('.cv-trial-note');
    const baseMax = max > 0 ? Selling.round(max * 1.5) : 100;
    function draw() {
      const q = cardTrial(card, amount.value, policy, rate ? rate.value : undefined);
      const price = Selling.amount(amount.value);
      const net = q && q.net;
      output.className = net == null ? '' : net < 0 ? 'down' : 'up';
      output.textContent = 'Est. profit  ' + moveMoney(net);
      const rows = [['Offer',q ? q.price : (price && price===Selling.round(price)?price:null)],['Fees',q ? -q.fees : null],
        ['Shipping & supplies',q ? -Selling.round(q.label + q.supplies) : null],
        ['Net proceeds',q && q.proceeds],['Recorded cost',cost == null ? null : -cost]];
      ledger.innerHTML = rows.map(([name,value])=>'<div><small>'+name+'</small><b>'+caseCash(value)+'</b></div>').join('');
      note.textContent = (!q ? 'Enter a positive dollar amount with up to two decimal places. Check the fee and shipping inputs. ' :
        cost == null ? 'Purchase cost is missing. Profit is unavailable. ' : '') +
        'Simulation only. No offer is sent or saved.';
      const p = policy || {}, pct = x=>Selling.amount(x) == null ? '—' : Selling.round(Number(x)*100)+'%';
      box.querySelector('details p').textContent = (merchandise ? 'Uses the existing merchandise rate. ' : 'The trial base fee applies only here. ') +
        'Fees include '+caseCash(Selling.amount(p.per_order_fee))+' per order and a '+pct(p.resale_buyer_tax_rate)+
        ' buyer tax allowance in the fee basis. The '+pct(p.fee_rate_above)+' upper tier applies above '+caseCash(Selling.amount(p.fee_threshold) || 7500)+
        '. Shipping is '+caseCash(q && q.label)+' and supplies are '+caseCash(q && q.supplies)+
        '. Uses the card estimate before promotions and income tax. The selling plan may use other assumptions.';
    }
    function reset() {
      amount.value = initial ? initial.toFixed(2) : '';
      slider.max = baseMax;
      slider.value = initial || 0.01;
      if (rate) rate.value = fee == null ? '' : Number((fee * 100).toFixed(6));
      draw();
    }
    amount.oninput = () => {
      const price = Selling.amount(amount.value);
      if (price && price <= Number.MAX_SAFE_INTEGER/100) {
        slider.max = Math.max(baseMax, price);
        slider.value = price;
      }
      draw();
    };
    slider.oninput = () => { amount.value = Number(slider.value).toFixed(2); draw(); };
    if (rate) rate.oninput = draw;
    box.querySelector('.cv-reset').onclick = reset;
    reset();
    return box;
  }

  function composeCard(m, card, reviewCards) {
    const pick = selector=>m.querySelector(selector);
    const detail = pick('.detail'), side = pick('.detail-side'), value = pick('.value-block');
    const rail = el('<div class="cv-card-rail"></div>');
    const close = pick('#mClose');
    close.innerHTML = icon('chevron')+' Back';
    rail.appendChild(close);
    const review = cardReviewRail(card, reviewCards);
    if (review) {
      rail.appendChild(review);
      bindCardReview(detail.closest('.card-detail-modal'), review);
    }
    rail.appendChild(layoutButtons());
    detail.before(rail);
    const title = pick('.detail-head');
    detail.prepend(title);
    const visual = el('<div class="cv-visual"></div>');
    side.before(visual);
    visual.append(side,value);
    const chart = pick('.card-movement');
    if (chart) {
      value.querySelector('.stat-tiles').before(chart);
      const ev = Selling.soldEvidence(card);
      const row = el('<div class="cv-recorded"></div>');
      row.textContent = ev.count+' recorded sales in 90 days'+(ev.newest?' · latest '+savedDate(ev.newest):'');
      if (Selling.listed(card) && Selling.amount((card.owner_listing||{}).asking_price) != null) value.appendChild(row);
      const calc = cardCalculator(card);
      visual.after(calc);
    }
    if (card.sold) {
      const points = pricesUpToSale(card);
      if (points.length) value.querySelector('.stat-tiles').before(earlierPrices(points,'Saved prices up to the sale'));
    }
    const main = pick('.detail-main');
    main.prepend(el('<h3 class="cv-band">Price evidence &amp; records</h3>'));
    const numbers = pick('.mydata');
    if (numbers) numbers.before(el('<h3 class="cv-band">Costs &amp; comparable sales</h3>'));
    const list = pick('.listbar') || pick('.links-row');
    if (list) list.before(el('<h3 class="cv-band">Listing &amp; card details</h3>'));
    syncLayoutLabels(document.documentElement.dataset.duo);
  }

  // Review the exact records currently visible in the background gallery.
  // This is navigation only: it never widens a player filter, changes the
  // gallery order or adds another browser-history entry.
  function cardReviewRail(card, reviewCards) {
    const seen = {}, cards = (Array.isArray(reviewCards) ? reviewCards :
      Array.from(document.querySelectorAll('#view .cv-gallery button[data-sku]')).map(button=>button.dataset.sku).map(findCard))
      .filter(item=>item && item.sku && !seen[item.sku] && (seen[item.sku]=true));
    const index = cards.findIndex(item=>item.sku===card.sku);
    if (cards.length < 2 || index < 0) return null;
    const group = el('<div class="cv-card-review" role="group" aria-label="Review filtered cards. Swipe the card photo or use the left and right arrow keys.">'+
      '<button type="button" class="cv-card-prev" aria-label="Previous card" aria-keyshortcuts="ArrowLeft"><span aria-hidden="true">‹</span></button>'+
      '<span class="cv-card-count" role="status" aria-live="polite"></span>'+
      '<button type="button" class="cv-card-next" aria-label="Next card" aria-keyshortcuts="ArrowRight"><span aria-hidden="true">›</span></button></div>');
    const previous = group.firstElementChild, next = group.lastElementChild;
    previous.disabled = index === 0;
    next.disabled = index === cards.length - 1;
    group.querySelector('.cv-card-count').textContent = (index + 1) + ' of ' + cards.length;
    function move(offset, focusSelector) {
      const target = cards[index + offset];
      if (!target) return false;
      caseSelect(target.sku);
      document.querySelectorAll('#view .cv-gallery button[data-sku]').forEach(button=>
        button.setAttribute('aria-pressed',String(button.dataset.sku===target.sku)));
      openModal(target, cards);
      requestAnimationFrame(function(){
        const focus = document.querySelector('#modal '+focusSelector);
        if (focus) focus.focus({preventScroll:true});
      });
      return true;
    }
    previous.onclick = function(){move(-1,'.cv-card-prev');};
    next.onclick = function(){move(1,'.cv-card-next');};
    group.reviewMove = move;
    return group;
  }

  // Keep review fast for keyboard and touch users without taking over form
  // controls or vertical scrolling. A horizontal swipe is available only on
  // the scan, where its result is unambiguous and can suppress the zoom tap.
  function bindCardReview(modal, group) {
    if (!modal || !group || !group.reviewMove) return;
    modal.onkeydown = function(e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
          /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return;
      const offset = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (offset && group.reviewMove(offset, offset < 0 ? '.cv-card-prev' : '.cv-card-next')) e.preventDefault();
    };
    const photo = modal.querySelector('.cv-case-photo');
    if (!photo) return;
    let start = null, swiped = false;
    photo.onpointerdown = function(e) {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      start = {x:e.clientX,y:e.clientY,id:e.pointerId};
    };
    photo.onpointerup = function(e) {
      if (!start || e.pointerId !== start.id) return;
      const dx=e.clientX-start.x, dy=e.clientY-start.y;
      start=null;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy)*1.5) return;
      swiped = group.reviewMove(dx < 0 ? 1 : -1, dx < 0 ? '.cv-card-next' : '.cv-card-prev');
      if (swiped) e.preventDefault();
    };
    photo.addEventListener('click',function(e){
      if (!swiped) return;
      swiped=false;e.preventDefault();e.stopImmediatePropagation();
    },true);
  }

  function openModal(c, reviewCards) {
    beginDialog();
    if(!document.getElementById('modalWrap').classList.contains('open'))modalFocus = document.activeElement;
    var m = document.getElementById("modal");
    m.className = "modal card-detail-modal";
    m.removeAttribute("aria-labelledby");
    m.setAttribute("aria-label", c.player + " card details");
    var rows = [
      ["Item type", c.is_merch ? c.item_type : ""], ["Player", c.player], ["Year", c.year], ["Brand", c.brand], ["Set", c.set],
      ["Card #", c.card_number], ["Parallel", c.parallel], ["Insert", c.insert], ["Team", c.team],
      ["Grade", c.graded ? (c.grader + " " + c.grade) : ""], ["Authentication", c.is_merch ? c.authentication : ""],
      ["Condition", c.graded ? "" : c.condition], ["Serial", c.serial_run ? "/" + c.serial_run : ""],
      ["Sport", c.sport], ["SKU", c.sku], ["Notes", c.notes]
    ].filter(function (r) { return r[1]; });
    var kv = rows.map(function (r) { return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>"; }).join("");
    var pts = series(c).map(function (p) { return { d: p.d, v: p.p, c: p.c }; });
    var hasPicture = Selling.soldRows(c).length || Selling.reference(c);
    var histNote = overlaid(c) ? '<p class="chart-note">This line tracks the earlier ' + (c.est_basis === "psa" ? "PSA estimate" : "listing-based estimate") + ". The value above now comes from sold prices you recorded.</p>" : "";
    m.innerHTML = '<button class="close" id="mClose" type="button" aria-label="Close card details">×</button>' +
      '<div class="detail"><div class="detail-side"><div class="detail-media">' + slab(c, "lg") + "</div>" +
      '<div class="detail-head"><p class="detail-line">' + esc(subline(c)) + '</p><h2 class="detail-title">' + esc(c.player) + '</h2><div class="detail-tags">' + badges(c) + basisPill(c) + "</div></div>" +
      valueBlock(c) +
      '<div class="detail-actions">' + (!c.sold ? '<button class="button" id="cardSellPlan" type="button">' + icon("sell") + "Selling plan</button>" : "") + '<a class="button secondary" href="' + esc(terapeakUrl(c.title)) + '" target="_blank" rel="noopener">' + icon("search") + "Terapeak</a></div></div>" +
      '<div class="detail-main">' +
      (hasPicture ? '<section class="dsec"><h3>Price picture</h3>' + priceLadder(c, (workspace.plans[c.sku] || {}).target, { noHistory: true }) + "</section>" : "") +
      '<div id="histSec"></div>' +
      ownerListingBox(c) + marketBox(c) + myNumbersBox(c) + compsBox(c) +
      '<section class="dsec listbar"><h3>List this card</h3><div class="lbbtns"><button class="button small" id="mListEbay" type="button">List on eBay</button><button class="button secondary small" id="mListClaude" type="button">Draft in Claude</button></div><p class="lbfoot">List on eBay opens the sell page with the title copied. Draft in Claude writes the title, item specifics and description.</p></section>' +
      '<div class="links-row"><a class="button secondary small" href="' + ebaySearchUrl(c, false) + '" target="_blank" rel="noopener">Live listings' + icon("external") + '</a><button class="button secondary small" id="mShare" type="button">' + icon("share") + "Share card</button>" +
      (c.cert && /psa/i.test(c.grader || "") ? '<a class="button secondary small" href="https://www.psacard.com/cert/' + esc(c.cert) + '" target="_blank" rel="noopener">PSA cert ' + esc(c.cert) + "</a>" : "") + "</div>" +
      '<details class="dsec cardspecs"><summary>Card details and eBay title</summary><dl class="kv">' + kv + '</dl><div class="titlebox"><div class="lab">eBay title</div><div class="val">' + esc(c.title) + "</div></div></details>" +
      "</div></div>";
    m.querySelector(".detail-media").replaceWith(caseStage(c));
    caseActions(c,m.querySelector(".detail-side"));
    if(c.cert)m.querySelector(".detail-tags").appendChild(el('<span class="badge">Cert '+esc(c.cert)+'</span>'));
    var est=caseNet(c);
    m.querySelector(".value-block").appendChild(el('<p class="cv-case-net">Est. net profit <b>'+caseCash(est)+'</b><small>'+(est==null?"Needs a sale or saved value, cost and fee inputs.":(c.sold?"Recorded sale":"Sale at saved value")+" less fees, shipping, supplies and cost.")+'</small></p>'));
    if (!c.sold) m.querySelector("#histSec").replaceWith(cardMovementPanel(c));
    else m.querySelector("#histSec").remove();
    m.querySelector("#mClose").onclick = closeModal;
    wireMyNumbers(m, c);
    var sellPlanButton = m.querySelector("#cardSellPlan");
    if (sellPlanButton) sellPlanButton.onclick = function () { openSellPlan(c); };
    var listSection=m.querySelector('.listbar');
    if(c.sold){listSection.remove();}
    else if(Selling.listed(c)){
      listSection.innerHTML='<h3>Already on eBay</h3><p class="section-note">Review the current listing and your price plan.</p>'+(c.owner_listing&&c.owner_listing.url?'<a class="button secondary" target="_blank" rel="noopener" href="'+safeBuyLink(c.owner_listing.url)+'">Open existing listing ↗</a>':'');
    }else{
      var listEbay=m.querySelector('#mListEbay');listEbay.textContent='Prepare listing';listEbay.onclick=function(){openSingleDraft(c);};
      listSection.querySelector('.lbfoot').textContent='Review title, description and net profit. Buy It Now + Best Offer only.';
    }
    composeCard(m,c,reviewCards);
    var listClaude = m.querySelector("#mListClaude");
    if(listClaude)listClaude.onclick = function () { var q = listPrompt(c); copyText(q); window.open("https://claude.ai/new?q=" + encodeURIComponent(q), "_blank", "noopener"); flashBtn(listClaude, "Prompt copied"); };
    var share = m.querySelector("#mShare");
    share.onclick = function () {
      var url = location.href.split("#")[0] + "#sku=" + encodeURIComponent(c.sku);
      var label = share.innerHTML, done = function () { share.textContent = "Link copied"; setTimeout(function () { share.innerHTML = label; }, 1600); };
      if (navigator.share) navigator.share({ title: c.title, url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done);
      else done();
    };
    if (history.replaceState) history.replaceState({cvDialog:true}, "", "#sku=" + encodeURIComponent(c.sku));
    document.getElementById("modalWrap").classList.add("open");
    document.body.classList.add("sheet-open");
    m.scrollTop = 0;
    hydrate(m);
    m.querySelector("#mClose").focus({preventScroll:true});
  }

  // ---------- shell ----------
  function coinSvg() {
    return '<svg class="coin" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><defs><linearGradient id="cvCoin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset=".38" stop-color="#e2b858"/><stop offset=".62" stop-color="#9c7020"/><stop offset="1" stop-color="#f0cf78"/></linearGradient></defs><circle cx="20" cy="20" r="19" fill="url(#cvCoin)"/><circle cx="20" cy="20" r="15.6" fill="none" stroke="#5a3f0c" stroke-opacity=".6"/><text x="20" y="25.6" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="900" font-size="15.5" fill="#3a2805">CV</text></svg>';
  }
  function shell() {
    document.body.innerHTML = "";
    document.body.appendChild(el('<div class="masthead" id="masthead"><header class="topbar"><a href="#tab=today" class="brand-home" aria-label="Card Vault home">' + coinSvg() + '<span class="wordmark foil-text">Card Vault</span></a><div class="topbar-actions"><span class="ver" id="verpill" title="App version">' + APP_VERSION + '</span><button class="iconbtn" type="button" id="duoLayout" aria-label="Duo layout"><svg class="cv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M12 5C9 4 6 4 2 4v15c4 0 7 0 10 1 3-1 6-1 10-1V4c-4 0-7 0-10 1Zm0 0v15"/></svg></button><button class="iconbtn" id="themebtn" type="button"></button><button class="iconbtn" id="settingsbtn" type="button" aria-label="About this app">' + icon("info") + '</button></div></header><div id="tickerSlot"></div></div>'));
    document.body.appendChild(el('<main id="view"></main>'));
    var nav = el('<nav class="nav dock" aria-label="Main navigation"></nav>');
    [["today", "Today"], ["collection", "Inventory"], ["value", "Results"], ["sell", "Sell"], ["radar", "Buy"]].forEach(function (t) {
      var b = el('<button type="button" data-tab="' + t[0] + '">' + icon(t[0]) + "<span>" + t[1] + "</span></button>");
      b.onclick = function () { setTab(t[0]); };
      nav.appendChild(b);
    });
    document.body.appendChild(nav);
    document.body.appendChild(el('<div class="modal-wrap" id="modalWrap"><div class="modal" id="modal" role="dialog" aria-modal="true" tabindex="-1"></div></div>'));
    document.body.appendChild(el('<div class="cv-toast" id="cvToast" role="status" aria-live="polite"></div>'));
    document.getElementById("themebtn").onclick = toggleTheme;
    document.querySelector(".topbar-actions").prepend(layoutButtons());
    document.getElementById("duoLayout").onclick=function(){
      var root=document.documentElement,panel=el('<div class="ex-layout"></div>');
      [["full","Full"],["book","Book"],["stack","Split · top / bottom"],["phone","Compact"]].forEach(function(x){
        var b=el('<button type="button" aria-pressed="'+(root.dataset.duo===x[0])+'">'+x[1]+'</button>');
        b.onclick=function(){chooseLayout(x[0]);closeModal();};
        panel.appendChild(b);
      });
      panel.appendChild(el('<p>Full opens one continuous view. Book keeps two panes side by side. Split stacks them. On a narrow screen the layout stacks automatically and your wide view resumes when you unfold.</p>'));
      openInfo('Duo layout','Card Vault '+APP_VERSION,panel);
    };
    document.getElementById("settingsbtn").onclick = function () { setTab("about"); };
    document.querySelector(".brand-home").onclick = function (e) { e.preventDefault(); setTab("today"); };
    document.getElementById("modalWrap").onclick = function (e) { if (e.target.id === "modalWrap") closeModal(); };
    document.addEventListener("keydown", function (e) {
      if (document.querySelector("dialog[open]")) return;
      var typing = /INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || "");
      if (e.key === "/" && !typing) { var search = document.querySelector(".search input"); if (search) { e.preventDefault(); search.focus(); } }
      if (e.key === "Escape") closeModal();
      if (e.key === "Tab") {
        var dialog = document.querySelector(".modal-wrap.open .modal");
        if (dialog) {
          var focus = Array.from(dialog.querySelectorAll("button:not([disabled]),a[href],input:not([disabled]),select,textarea,summary,[tabindex='0']")).filter(function (x) { return x.getClientRects().length; });
          var first = focus[0], last = focus[focus.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }
    });
    document.addEventListener("error", function (e) {
      if (e.target.tagName === "IMG" && e.target.closest(".buy-photo")) { e.target.remove(); }
      if (e.target.tagName === "IMG" && e.target.closest(".thumb")) { e.target.style.display = "none"; e.target.closest(".thumb").classList.add("photo-missing"); }
    }, true);
    syncThemeIcon();
  }
  // Old data must say so: Buy Radar snapshot >48h, comparable prices >8 days.
  function staleBanner(tab) {
    var d = state.data || {}, st = Buying.staleness((d.radar || {}).as_of, d.comps_as_of), msg = "";
    if (tab === "radar" && st.radar) msg = "Buy Radar data is " + (st.radar.hours == null ? "undated" : Math.floor(st.radar.hours / 24) + " days old") + ". Listings and prices may have changed — recheck before buying.";
    else if (/^(today|collection|sell)$/.test(tab) && st.comps) msg = "Comparable prices are " + (st.comps.days==null?"undated":st.comps.days + " days old") + ". Values may be out of date.";
    return msg ? el('<p class="stale-banner" role="status">' + esc(msg) + "</p>") : null;
  }
  function render(restore) {
    restoringView=true;
    state.renderedValuePeriod=state.valuePeriod;
    var v = document.getElementById("view");
    v.innerHTML = "";
    var banner = staleBanner(state.tab);
    if (banner) v.appendChild(banner);
    v.appendChild(({ today: viewToday, sell: viewSell, collection: viewCollection, value: viewResults, radar: viewBuy, about: viewAbout }[state.tab] || viewToday)());
    document.body.dataset.page = state.tab;
    pinTicker();
    measureNav();
    var position=restore?Number(journey.positions[viewKey()])||0:0;
    // In split layouts the collection scrolls inside its own pane. Changing
    // the period in a detail sheet rebuilds that pane when the sheet closes.
    var gallery=restore&&v.querySelector('.cv-gallery');
    if(gallery)gallery.scrollTop=Number(journey.positions.gallery)||0;
    window.scrollTo(0,position);
    requestAnimationFrame(function(){window.scrollTo(0,position);restoringView=false;});
    hydrate(v);
    countUp(v);
  }

  // ---------- theme ----------
  // Default to vault black for new installations, respecting any saved choice.
  var THEME_KEY = "cv-theme-v64";
  function currentTheme() { return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function syncThemeIcon() {
    var dark = currentTheme() === "dark", b = document.getElementById("themebtn");
    if (b) { b.innerHTML = icon(dark ? "sun" : "moon"); b.setAttribute("aria-label", dark ? "Switch to the light theme" : "Switch to the dark theme"); }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#050404" : "#f4eee1");
  }
  function toggleTheme() {
    var next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    syncThemeIcon();
  }
  function toast(message) { var t=document.getElementById('cvToast'); if(t){t.textContent=message;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(function(){t.classList.remove('show');},3500);} }
  function copyAndReport(text,button,label) {
    if(!navigator.clipboard){toast('Copy is unavailable here. Select the draft text to copy it.');return;}
    navigator.clipboard.writeText(text).then(function(){if(button)flashBtn(button,label||'Copied');else toast('Copied');},function(){toast('Could not copy. Select the draft text instead.');});
  }
  function displayPrice(n) { return n==null?'—':n<100?money(n):money0(n); }
  function goSell(mode) {rememberView();state.sellMode=mode||'plan';setTab('sell',true);}
  function eligibleCards() {var reserved={};workspace.lots.forEach(function(l){(l.skus||[]).forEach(function(sku){reserved[sku]=true;});});return state.data.cards.filter(function(c){return !reserved[c.sku]&&Selling.batchEligible(c,workspace.limit,workspace.includeSpecial,workspace.plans[c.sku]);});}
  function validSelection() {return eligibleCards().filter(function(c){return selectedLot[c.sku];});}
  function qualifiedBuys() { return Buying.rows((state.data.radar||{}).candidates).filter(function(c){return c.status==='qualified';}); }
  function savedDate(d) {return Selling.formatDate(d);}
  // The build stamps its files in UTC ("Dec 17, 2026 · 02:13 UTC"), which is already
  // tomorrow after an evening update. Show the owner's own day and time.
  function buildStamp(value) {
    var s = String(value || "").trim(), dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(s), zone = "America/New_York";
    var d = new Date(dayOnly ? s + "T12:00:00Z" : s.replace(" · ", " "));
    if (!s || isNaN(d)) return s;
    var day = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: zone });
    return dayOnly ? day : day + " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone }) + " ET";
  }
  function referenceLabel(c) {return c.reviewed_price?'Reviewed value':c.price_basis==='asking'?'Asking-price value':c.price_basis==='psa'?'PSA value':'Saved value';}
  function emptyPanel(title,body){return el('<div class="empty-panel"><span class="empty-symbol">'+icon('check')+'</span><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p></div>');}
  function lotBuilder() {
    var wrap=el('<div class="lot-builder"></div>'),rows=eligibleCards(),groups=Selling.groups(eligibleCards(),workspace.limit,workspace.includeSpecial,workspace.plans);
    var intro=el('<div class="cv-panel lot-intro"><div><span class="cv-kicker">Small cards, one shipment</span><h2>Build a better bundle</h2><p>Pick related cards, prepare one draft, and check the proceeds before you list.</p></div><label>Per-card value limit<select aria-label="Lot value limit">'+[5,10,25,50].map(function(n){return '<option value="'+n+'"'+(workspace.limit===n?' selected':'')+'>'+money0(n)+'</option>';}).join('')+'</select></label></div>');intro.querySelector('select').onchange=function(){workspace.limit=Number(this.value);saveWorkspace();render();};wrap.appendChild(intro);
    var special=el('<label class="special-toggle"><input type="checkbox"'+(workspace.includeSpecial?' checked':'')+'><span>Include graded, autographed & numbered cards below this cutoff<small>Listed items, memorabilia, individual plans and higher-cost cards remain excluded.</small></span></label>');special.querySelector('input').onchange=function(){workspace.includeSpecial=this.checked;saveWorkspace();render();};wrap.appendChild(special);
    wrap.appendChild(el('<p class="section-note">'+rows.length+' eligible cards. The cutoff checks both the saved value and any known purchase cost. Cards in saved lots are reserved, and cards without a price need an individual review.</p>'));
    var list=el('<div class="lot-groups"></div>'),summary=el('<div class="selection-bar"><div><b></b><span></span></div><button class="button" type="button">Prepare lot</button></div>');
    function sync(){var chosen=validSelection();summary.querySelector('b').textContent=chosen.length+' cards selected';summary.querySelector('span').textContent=chosen.length?money(chosen.reduce(function(n,c){return n+Selling.reference(c);},0))+' in saved values, not a lot price':'Select at least two cards';summary.querySelector('button').disabled=chosen.length<2;list.querySelectorAll('input[type="checkbox"]').forEach(function(c){c.checked=!!selectedLot[c.value];});}
    groups.forEach(function(g){var section=el('<section class="cv-panel lot-group"><div class="lot-group-head"><div><h3>'+esc(g.label)+'</h3><span>'+g.cards.length+' card'+(g.cards.length===1?'':'s')+', '+money(g.value)+' in saved values</span></div><button class="text-button" type="button">Select group</button></div><div class="lot-options"></div></section>');section.querySelector('button').onclick=function(){var all=g.cards.every(function(c){return selectedLot[c.sku];});g.cards.forEach(function(c){selectedLot[c.sku]=!all;});sync();};g.cards.forEach(function(c){var row=el('<label class="lot-option"><input type="checkbox" value="'+esc(c.sku)+'" aria-label="Add '+esc(c.player)+' '+esc(c.sku)+' to lot">'+thumb(c)+'<span><b>'+esc(c.player)+'</b><small>'+esc(c.line)+(c.graded?' · '+esc(c.grader+' '+c.grade):'')+(c.auto?' · AUTO':'')+(c.serial_run?' · /'+esc(c.serial_run):'')+'</small></span><strong>'+displayPrice(Selling.reference(c))+'</strong></label>');row.querySelector('input').onchange=function(){selectedLot[c.sku]=this.checked;sync();};section.querySelector('.lot-options').appendChild(row);});list.appendChild(section);});
    wrap.appendChild(list);if(!groups.length)wrap.appendChild(emptyPanel('No cards fit this cutoff','Raise the reference limit, or use an individual selling plan.'));wrap.appendChild(summary);summary.querySelector('button').onclick=function(){openLotDraft(validSelection());};sync();return wrap;
  }
  function showWorkspaceModal(html) {
    beginDialog();
    if(!document.getElementById('modalWrap').classList.contains('open'))modalFocus=document.activeElement;var m=document.getElementById('modal');m.className='modal workspace-modal';m.innerHTML='<button class="close" id="mClose" type="button" aria-label="Close dialog">×</button>'+html;m.scrollTop=0;m.setAttribute('aria-labelledby','workspaceTitle');m.querySelector('#mClose').onclick=closeModal;document.getElementById('modalWrap').classList.add('open');document.body.classList.add('sheet-open');m.querySelector('#mClose').focus();return m;
  }
  // v63 price ladder: every number the owner is weighing, on one axis.
  // Recorded sales are dots (filled = inside the 90-day evidence window,
  // hollow = older context). Reference, listing, target, cost and the active
  // asking median are labelled markers. Purely descriptive — no recommendation.
  function priceLadder(c, target, opts) {
    opts = opts || {};
    var rows = Selling.soldRows(c), recent = rows.filter(function (r) { return r.recent; });
    var o = c.owner_listing || {}, marks = [];
    var ref = Selling.reference(c), listing = Selling.listed(c) ? Selling.amount(o.asking_price) : null;
    var cost = Selling.cost(c), tgt = Selling.amount(target), asks = c.market && Selling.amount(c.market.median);
    if (ref) marks.push({k:'ref', label:'REF', name:referenceLabel(c), v:ref});
    if (listing) marks.push({k:'list', label:'LIST', name:'Your listing', v:listing});
    if (tgt) marks.push({k:'tgt', label:'TARGET', name:'Your target', v:tgt});
    if (cost) marks.push({k:'cost', label:'COST', name:'Your cost', v:cost});
    if (asks) marks.push({k:'asks', label:'ASKS', name:'Last saved asking median' + (c.market.count ? ' (' + c.market.count + ' listings)' : ''), v:asks});
    var vals = rows.map(function (r) { return r.p; }).concat(marks.map(function (m) { return m.v; }));
    if (vals.length < 2) return '<div class="price-ladder empty"><p>Not enough recorded prices to chart yet. Check Product Research first.</p></div>';
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = Math.max((hi - lo) * 0.08, hi * 0.03, 1);
    lo = Math.max(0, lo - pad); hi += pad;
    // viewBox width follows the phone width (never wider than 340) so the 11px labels render at >= 11px, not scaled down
    var W = Math.max(240, Math.min(340, (window.innerWidth || 390) - 72)), L = 10, R = 10, AX = 62;
    var X = function (v) { return L + (W - L - R) * (v - lo) / (hi - lo); };
    var lanes = [];
    var dots = rows.slice().reverse().map(function (r) {
      var x = X(r.p), lane = 0;
      while ((lanes[lane] || []).some(function (px) { return Math.abs(px - x) < 9; })) lane++;
      (lanes[lane] = lanes[lane] || []).push(x);
      var y = AX - 9 - lane * 9;
      return '<circle class="pl-sale' + (r.recent ? ' recent' : '') + '" cx="' + x.toFixed(1) + '" cy="' + y + '" r="4"><title>' + esc(savedDate(r.d)) + ' · ' + esc(money(r.p)) + (r.recent ? '' : ' (older than 90 days)') + '</title></circle>';
    }).join('');
    var used = [];
    var markers = marks.map(function (m) {
      var x = X(m.v), row = 0;
      while ((used[row] || []).some(function (px) { return Math.abs(px - x) < 46; })) row++;
      (used[row] = used[row] || []).push(x);
      var ty = AX + 18 + row * 13, anchor = x < 40 ? 'start' : x > W - 40 ? 'end' : 'middle';
      return '<g class="pl-mark k-' + m.k + '"><line x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + (AX - 30) + '" y2="' + (ty - 9) + '"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + ty + '" text-anchor="' + anchor + '">' + m.label + '</text></g>';
    }).join('');
    // Range labels sit on their own row under the marker labels, so a
    // marker near either end can never collide with them.
    var endY = AX + 18 + Math.max(1, used.length) * 13, h = endY + 6;
    var svg = '<svg class="pl-svg" viewBox="0 0 ' + W + ' ' + h + '" role="img" aria-label="Price ladder: recorded sales and your saved prices">' +
      '<line class="pl-axis" x1="' + L + '" x2="' + (W - R) + '" y1="' + AX + '" y2="' + AX + '"/>' +
      '<text class="pl-end" x="' + L + '" y="' + endY + '">' + esc(money0(lo)) + '</text>' +
      '<text class="pl-end" x="' + (W - R) + '" y="' + endY + '" text-anchor="end">' + esc(money0(hi)) + '</text>' +
      markers + dots + '</svg>';
    var legend = marks.map(function (m) { return '<span class="pl-key k-' + m.k + '"><i></i>' + esc(m.name) + ' <b>' + esc(displayPrice(m.v)) + '</b></span>'; }).join('') +
      (rows.length ? '<span class="pl-key k-sale"><i></i>Recorded sales, 90 days <b>' + recent.length + '</b></span>' + (rows.length > recent.length ? '<span class="pl-key k-old"><i></i>Older sales <b>' + (rows.length - recent.length) + '</b></span>' : '') : '');
    var fact = '';
    if (recent.length) {
      var rlo = Math.min.apply(null, recent.map(function (r) { return r.p; })), rhi = Math.max.apply(null, recent.map(function (r) { return r.p; }));
      var range = recent.length === 1 ? money0(rlo) : money0(rlo) + '–' + money0(rhi);
      var who = listing ? ['Your listing', listing] : tgt ? ['Your target', tgt] : null;
      if (who) fact = who[0] + ' ' + money0(who[1]) + (who[1] > rhi ? ' is above every' : who[1] < rlo ? ' is below every' : ' sits inside the range of the') +
        ' recorded sale in the last 90 days (' + range + ', ' + recent.length + ' sale' + (recent.length === 1 ? '' : 's') + ').';
      else fact = recent.length + ' recorded sale' + (recent.length === 1 ? '' : 's') + ' in the last 90 days: ' + range + '.';
    } else if (rows.length) fact = 'No recorded sales in the last 90 days; hollow dots are older sales shown for context only.';
    // Same rule as the tile trend lines: only the stretch since the last
    // re-pricing, and nothing when the value now comes from recorded sales.
    var series = trendSeries(c);
    var hist = series.length >= 2 && !opts.noHistory ? '<div class="pl-history"><span>Saved value history</span>' + sparkline(series, 200, 34) +
      '<small>' + esc(savedDate(series[0].d)) + ' ' + esc(money0(series[0].p)) + ' → ' + esc(savedDate(series[series.length - 1].d)) + ' ' + esc(money0(series[series.length - 1].p)) + '</small></div>' : '';
    return '<div class="price-ladder">' + (fact ? '<div class="pl-head"><p>' + esc(fact) + '</p></div>' : '') + svg +
      '<div class="pl-legend">' + legend + '</div>' + hist + '<small class="pl-note">Recorded sales and saved values, not live quotes. Asking prices are not sales.</small></div>';
  }
  // v65 private offer plans (ported from ChatGPT/dot's generic package onto v64).
  // Offer terms live only in this device's selling workspace (cv-selling-v1),
  // never in my_numbers, data.json or the public comparison feed. An import is a
  // preview until the owner ticks the review box and saves.
  function defaultOfferAssumptions() {
    var p=(state.data.radar||{}).policy||{};
    return {shipping:p.outbound_shipping==null?8:p.outbound_shipping,supplies:p.supplies==null?2:p.supplies,feeRate:(p.fee_rate==null?.1325:p.fee_rate)*100,orderFee:p.per_order_fee==null?.4:p.per_order_fee,promotion:(p.promotion_reserve_rate==null?.02:p.promotion_reserve_rate)*100,buyerTax:(p.resale_buyer_tax_rate==null?.08:p.resale_buyer_tax_rate)*100,feeThreshold:p.fee_threshold||7500,feeRateAbove:(p.fee_rate_above==null?.0235:p.fee_rate_above)*100};
  }
  function openOfferImport() {
    var m=showWorkspaceModal('<span class="cv-kicker">Private offer plan</span><h2 id="workspaceTitle">Review an offer plan</h2><p class="section-note">Choose the private JSON file or paste its contents. Nothing is uploaded. It only matches a card you still own, and nothing saves until you review it.</p><label class="field">Choose JSON file<input id="offerImportFile" type="file" accept=".json,application/json"></label><label class="field">Or paste the offer-plan JSON<textarea id="offerImportText" rows="8" maxlength="20000" spellcheck="false" placeholder="card-vault-offer-plan, schema 1"></textarea></label><p id="offerImportError" class="warning-text" role="alert"></p><div class="button-row"><button class="button" id="offerImportReview" type="button">Review matched card</button><button class="button secondary" id="offerImportCancel" type="button">Cancel</button></div><p class="section-note">Never include buyer details, order IDs or passwords. Closing this discards the preview.</p>');
    var input=m.querySelector('#offerImportText'),error=m.querySelector('#offerImportError'),review=m.querySelector('#offerImportReview'),fileRevision=0;
    input.oninput=function(){fileRevision++;review.disabled=false;};
    m.querySelector('#offerImportFile').onchange=function(){var file=this.files[0],revision=++fileRevision;error.textContent='';input.value='';review.disabled=false;if(!file)return;if(file.size>20000){error.textContent='File is too large. Use one offer plan under 20 KB.';return;}review.disabled=true;file.text().then(function(text){if(revision===fileRevision&&document.contains(input)){input.value=text;review.disabled=false;}},function(){if(revision===fileRevision&&document.contains(error)){error.textContent='Could not read this file. Try pasting its JSON instead.';review.disabled=false;}});};
    review.onclick=function(){try{var result=Selling.parseOfferExchange(input.value,state.data.cards);openSellPlan(result.card,result.offer);}catch(e){error.textContent=e.message;}};
    m.querySelector('#offerImportCancel').onclick=closeModal;
  }
  function offerFields(offer,enabled,imported) {
    function field(key,label,extra){return '<label>'+label+'<input data-offer="'+key+'" '+(extra||'type="number" min="0" step="0.01" inputmode="decimal"')+' value="'+esc(offer[key]==null?'':offer[key])+'"></label>';}
    var costs=[['shipping','Shipping and insurance you pay ($)'],['supplies','Packaging ($)'],['feeRate','Base selling fee (%)'],['orderFee','Per-order fee ($)'],['promotion','Promotion reserve (%)'],['buyerTax','Buyer tax allowance (%)'],['feeThreshold','Fee tier threshold ($)'],['feeRateAbove','Fee above threshold (%)']];
    return '<details class="offer-plan"'+(enabled?' open':'')+'><summary>Offer decision<span>Private, saved on this device only</span></summary><label class="offer-enable"><input id="offerEnabled" type="checkbox"'+(enabled?' checked':'')+(imported?' disabled':'')+'> Include an offer in this plan</label><p class="section-note">Recommendations are notes, not approval. Nothing here accepts, counters or messages anyone on eBay. Untick and save to remove the offer; your card records stay unchanged.</p><fieldset id="offerFields"><div class="form-grid">'+
      field('amount','Offer amount (USD)','type="number" required min="0.01" step="0.01" inputmode="decimal"')+field('counterAmount','Counter scenario (USD)')+
      field('minimumNet','Your minimum net ($)')+field('acquisitionCost','Scenario cost basis ($)')+
      '<label class="full">Recommendation to review<select data-offer="recommendation"><option value="review">Review before deciding</option><option value="accept">Consider accepting</option><option value="counter">Consider a counter</option><option value="hold">Hold, do not act yet</option></select></label><label class="full">Decision notes<textarea data-offer="rationale" rows="4" maxlength="2000" placeholder="Why accept, counter or hold? What still needs checking?">'+esc(offer.rationale)+'</textarea></label><label class="full">Basis and evidence notes<textarea data-offer="basisNote" rows="3" maxlength="1000" placeholder="Source and limits. Not a ledger update.">'+esc(offer.basisNote)+'</textarea></label></div><p class="section-note">The minimum is your own optional floor and is never inferred from a recommendation. The scenario cost changes only this estimate, not your recorded cost.</p><div id="offerQuote" class="quote-panel" aria-live="polite"></div><p id="offerScenarioNote" class="section-note"></p><details class="cost-assumptions"><summary>Selling cost assumptions</summary><div class="form-grid">'+
      costs.map(function(f){return '<label>'+f[1]+'<input data-offer-cost="'+f[0]+'" type="number" min="0" '+(/Rate|promotion|buyerTax/.test(f[0])?'max="99.99" ':'')+'step="0.01" inputmode="decimal" value="'+esc(offer.assumptions[f[0]]==null?'':offer.assumptions[f[0]])+'"></label>';}).join('')+
      '</div><p class="section-note">Planning assumptions, not verified account fees. While any box is blank the net and profit stay unknown. Free shipping to the buyer; the fee basis includes the buyer-tax allowance. Before income tax.</p><button class="text-button" id="offerUseDefaults" type="button">Fill blanks with my saved selling costs</button></details><details class="offer-timing"'+(offer.expiryNote||offer.expiresAt?' open':'')+'><summary>Expiration and timing</summary><div id="offerDeadline" class="evidence-note" aria-live="polite"></div><div class="form-grid"><label class="full">Original expiration wording<textarea data-offer="expiryNote" rows="2" maxlength="500" placeholder="Keep the source wording. Say if the timezone is unknown.">'+esc(offer.expiryNote)+'</textarea></label>'+
      field('expiresAt','Confirmed expiry with timezone','type="text" placeholder="2026-10-29T20:40:00-04:00" autocomplete="off" spellcheck="false"')+field('receivedAt','Received time with timezone','type="text" placeholder="2026-10-29T03:40:34Z" autocomplete="off" spellcheck="false"')+
      '</div><p class="section-note">Leave the confirmed expiry blank until the timezone is verified in eBay. Wording alone never becomes a countdown, and the app sends no reminders.</p></details><div class="button-row"><button class="text-button" id="offerExportPrepare" type="button">Prepare private JSON</button></div><div id="offerExport" hidden><label class="field">Private offer-plan JSON<textarea id="offerExportText" rows="6" readonly spellcheck="false"></textarea></label><div class="button-row"><button class="button secondary small" id="offerExportCopy" type="button">Copy JSON</button><button class="button secondary small" id="offerExportDownload" type="button">Download JSON</button></div><p class="section-note">Contains private negotiation terms. Share it only through your private Jarvis handoff, never a public repository or the pricing feed. Exporting does not save changes.</p></div></fieldset></details>';
  }
  function openSellPlan(c,incomingOffer) {
    var p=workspace.plans[c.sku]||{},signal=Selling.planFor(c,p),o=c.owner_listing||{},e=Selling.soldEvidence(c),imported=!!incomingOffer;
    var offer,enabled=!!(incomingOffer||p.offer),offerWarning='';
    try{offer=Selling.normalizeOffer(incomingOffer||p.offer||{assumptions:defaultOfferAssumptions()});}catch(error){offer=Selling.normalizeOffer({assumptions:defaultOfferAssumptions()});enabled=false;offerWarning='This saved offer cannot be read: '+error.message+' It stays untouched until you save. Tick the box and enter corrected terms, or leave it unticked and save to remove only the offer.';}
    var reviewBox=imported?'<div class="offer-import-review"><b>Imported preview, not saved yet</b><p>Check the card, the offer, the deadline and every cost. Saving replaces only this card’s offer'+(p.offer?' ('+displayPrice(p.offer.amount)+' saved now)':'')+'; your other plan details and card records stay the same.</p><label><input id="offerReviewed" type="checkbox" required> I checked the matched card and the private terms</label></div>':'';
    var m=showWorkspaceModal('<div class="modal-heading">'+slab(c,'sm')+'<div><span class="cv-kicker">Selling plan</span><h2 id="workspaceTitle">'+esc(c.player)+'</h2><p>'+esc(c.line)+'</p><small class="plan-ids">'+esc(c.sku)+(o.item_id?', listing '+esc(o.item_id):'')+'</small></div></div>'+reviewBox+'<div class="plan-price"><div><span>'+esc(referenceLabel(c))+'</span><b>'+displayPrice(Selling.reference(c))+'</b></div><div><span>'+(Selling.listed(c)?'Your listing':'Recorded cost')+'</span><b>'+displayPrice(Selling.listed(c)?Selling.amount(o.asking_price):Selling.cost(c))+'</b></div></div>'+(offerWarning?'<p class="warning-text" role="alert">'+esc(offerWarning)+'</p>':'')+offerFields(offer,enabled,imported)+'<section class="sheet-section plan-picture"><h3>Price picture</h3><div id="planLadder">'+priceLadder(c,p.target)+'</div></section><div class="evidence-note"><span class="signal '+signal.tone+'">'+esc(signal.label)+'</span><p>'+esc(signal.reason)+'</p><small>'+e.count+' recorded sales in the last 90 days'+(e.newest?', newest '+esc(savedDate(e.newest)):'')+'. Confirm the exact card, parallel and grade. Saved values are not live market quotes.</small></div>'+compResearchLinks(c.title,ebaySearchUrl(c,true))+'<div class="form-grid"><label class="full">Your plan<select id="planAction"><option value="review">Review before deciding</option><option value="hold">Hold for my price</option><option value="list">Prepare to list</option></select></label><label>Target sale price ($)<input id="planTarget" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Your target" value="'+esc(p.target==null?'':p.target)+'"></label><label>Review on<input id="planDate" type="date" value="'+esc(p.reviewDate||'')+'"></label><label class="full">Your notes<textarea id="planNote" rows="3" maxlength="800" placeholder="What would make you sell?">'+esc(p.note||'')+'</textarea></label></div><p id="offerError" class="warning-text" role="alert"></p><div class="button-row"><button class="button" id="planSave" type="button">Save selling plan</button><button class="button secondary" id="planCancel" type="button">Cancel</button></div><p class="section-note">Saved on this device only. Offer reviews appear on Today when you open the app. Nothing here accepts, counters, messages a buyer, changes a listing or records a sale, and private offers are never included in Send to Claude or the one-tap sheet save.</p>');
    var error=m.querySelector('#offerError');
    m.querySelector('#planAction').value=p.action||'review';m.querySelector('[data-offer="recommendation"]').value=offer.recommendation;
    m.querySelector('#planTarget').addEventListener('input',function(){m.querySelector('#planLadder').innerHTML=priceLadder(c,this.value);});
    function readOffer(){var row={currency:'USD',assumptions:{}};m.querySelectorAll('[data-offer]').forEach(function(i){row[i.dataset.offer]=i.value;});m.querySelectorAll('[data-offer-cost]').forEach(function(i){row.assumptions[i.dataset.offerCost]=i.value;});return Selling.normalizeOffer(row);}
    function validate(){var invalid=Array.from(m.querySelectorAll('input,textarea,select')).find(function(i){return !i.disabled&&!i.checkValidity();});if(invalid){var d=invalid.closest('details');while(d){d.open=true;d=d.parentElement.closest('details');}invalid.reportValidity();return false;}return true;}
    function updateOffer(){
      var active=m.querySelector('#offerEnabled').checked;m.querySelector('#offerFields').disabled=!active;m.querySelector('#offerExport').hidden=true;error.textContent='';if(!active)return;
      try{var value=readOffer(),q=Selling.offerQuote(c,value),deadline=Selling.offerDeadline(value),counter=value.counterAmount===null?null:Selling.offerQuote(c,Object.assign({},value,{amount:value.counterAmount}));
        var costNote=value.acquisitionCost!==null?'Uses your scenario cost basis':q.costCount?'Uses your recorded cost':'Cost unknown';
        m.querySelector('#offerQuote').innerHTML='<div><span>Offer '+money(value.amount)+', est. net</span><strong class="'+(q.proceeds<0?'neg':'')+'">'+(q.proceeds===null?'—':money(q.proceeds))+'</strong><small>'+(q.proceeds===null?'Fill in the cost assumptions':'After modeled selling costs')+'</small></div><div><span>Offer, est. profit</span><strong class="'+(q.profit<0?'neg':'')+'">'+(q.profit===null?'—':money(q.profit))+'</strong><small>'+costNote+'</small></div>'+(counter?'<div><span>Counter '+money(value.counterAmount)+', est. net</span><strong>'+(counter.proceeds===null?'—':money(counter.proceeds))+'</strong><small>Scenario only</small></div><div><span>Counter, est. profit</span><strong>'+(counter.profit===null?'—':money(counter.profit))+'</strong><small>Same assumptions</small></div>':'')+(value.minimumNet!==null?'<p>Your minimum net is '+money(value.minimumNet)+'. '+(q.proceeds===null?'Fill in the costs to compare.':q.proceeds>=value.minimumNet?'The offer clears it. That is not approval to accept.':'The offer is below it.')+'</p>':'');
        m.querySelector('#offerScenarioNote').textContent='Recorded cost: '+(Selling.cost(c)===null?'unknown':money(Selling.cost(c)))+'. '+(value.acquisitionCost!==null?'Scenario cost basis: '+money(value.acquisitionCost)+'. ':'')+'Net is not profit, and neither is a settled payout.';
        m.querySelector('#offerDeadline').textContent=deadline.label+(value.expiresAt?'. '+value.expiresAt:'')+(value.expiryNote?'. '+value.expiryNote:'');
      }catch(e){m.querySelector('#offerQuote').textContent='Complete valid offer details to see a scenario.';m.querySelector('#offerDeadline').textContent='No confirmed countdown. Check the timestamp and timezone.';m.querySelector('#offerScenarioNote').textContent=e.message;}
    }
    m.querySelectorAll('[data-offer],[data-offer-cost],#offerEnabled').forEach(function(i){i.addEventListener('input',updateOffer);i.addEventListener('change',updateOffer);});
    m.querySelector('#offerUseDefaults').onclick=function(){var d=defaultOfferAssumptions();m.querySelectorAll('[data-offer-cost]').forEach(function(i){if(i.value.trim()==='')i.value=d[i.dataset.offerCost];});updateOffer();};
    m.querySelector('#offerExportPrepare').onclick=function(){try{if(!validate())return;m.querySelector('#offerExportText').value=JSON.stringify(Selling.exportOfferExchange(c,readOffer()),null,2);m.querySelector('#offerExport').hidden=false;}catch(e){error.textContent=e.message;}};
    m.querySelector('#offerExportCopy').onclick=function(){copyAndReport(m.querySelector('#offerExportText').value,this,'JSON copied');};
    m.querySelector('#offerExportDownload').onclick=function(){var url=URL.createObjectURL(new Blob([m.querySelector('#offerExportText').value],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='private-offer-plan-'+c.sku+'.json';a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);};
    m.querySelector('#planCancel').onclick=closeModal;
    m.querySelector('#planSave').onclick=function(){
      error.textContent='';if(!validate())return;if(!Selling.held(c)){error.textContent='This card is recorded sold. Recheck its status before saving an offer.';return;}
      var next=Object.assign({},p,{action:m.querySelector('#planAction').value,target:m.querySelector('#planTarget').value,reviewDate:m.querySelector('#planDate').value,note:m.querySelector('#planNote').value.trim()});
      try{if(m.querySelector('#offerEnabled').checked)next.offer=readOffer();else delete next.offer;}catch(e){error.textContent=e.message;return;}
      var old=workspace.plans[c.sku];workspace.plans[c.sku]=next;if(saveWorkspace()){if(next.action==='list'&&!Selling.listed(c)){openSingleDraft(c);}else{closeModal();render(true);}toast('Selling plan saved on this device');}else{if(old===undefined)delete workspace.plans[c.sku];else workspace.plans[c.sku]=old;}
    };
    updateOffer();
  }
  function openSingleDraft(c) {
    if(c.sold||Selling.listed(c)){toast('Use the existing listing or sale record for this card.');return;}
    var p=workspace.plans[c.sku]||{},d=p.listingDraft||{},form=Object.assign(defaultOfferAssumptions(),d.form||{});
    form.price=d.form&&d.form.price!=null?d.form.price:p.target||'';
    var facts=[c.player,[c.year,c.brand,c.set,c.card_number?'#'+c.card_number:'',c.parallel,c.insert].filter(Boolean).join(' '),c.graded?c.grader+' '+c.grade:c.condition,c.serial_run?'Numbered /'+c.serial_run:'',c.cert?'Certificate '+c.cert:''].filter(Boolean).join('\n');
    var description=d.description||facts+'\n\nPlease review the front and back photos for condition and included items.';
    var m=showWorkspaceModal('<div class="cv-kicker">Buy It Now + Best Offer</div><h2 id="workspaceTitle">Prepare '+esc(c.player)+'</h2><p class="section-note">'+esc(c.sku)+' · Saved value '+displayPrice(Selling.reference(c))+'. Choose your asking price below.</p><div class="form-grid"><label class="full">Listing title<input id="singleTitle" maxlength="80" required value="'+esc((d.title||c.title).slice(0,80))+'"></label><label>Asking price ($)<input id="singlePrice" data-single="price" type="number" min="0.01" step="0.01" inputmode="decimal" value="'+esc(form.price)+'"></label><label>Shipping you pay ($)<input data-single="shipping" type="number" min="0" step="0.01" inputmode="decimal" value="'+esc(form.shipping)+'"></label></div><div id="singleQuote" class="quote-panel" aria-live="polite"></div><details class="cost-assumptions"><summary>Fees, supplies & assumptions</summary><div class="form-grid">'+[['supplies','Packaging ($)'],['feeRate','Base selling fee (%)'],['orderFee','Per-order fee ($)'],['promotion','Promotion reserve (%)'],['buyerTax','Buyer tax allowance (%)'],['feeThreshold','Fee tier threshold ($)'],['feeRateAbove','Fee above threshold (%)']].map(function(f){return '<label>'+f[1]+'<input data-single="'+f[0]+'" type="number" min="0" '+(/Rate|promotion|buyerTax/.test(f[0])?'max="99.99" ':'')+'step="0.01" value="'+esc(form[f[0]])+'"></label>';}).join('')+'</div><p class="section-note">Planning estimates from your saved policy. Free shipping to the buyer. No promotion is enabled. Before income tax.</p></details><details class="draft-description"><summary>Description & photo checklist</summary><label class="field">Listing description<textarea id="singleDescription" rows="6" maxlength="5000">'+esc(description)+'</textarea></label><p class="section-note">Add your own front/back and slab-label photos. Confirm the grade, parallel, serial and condition. Remove anything inaccurate before listing.</p><button class="text-button" type="button" id="singleCopyDescription">Copy description</button></details>'+compResearchLinks(c.title,ebaySearchUrl(c,true))+'<p id="singleError" class="warning-text" role="alert"></p><div class="button-row"><button class="button" type="button" id="singleSave">Save draft</button><button class="button secondary" type="button" id="singleCopyTitle">Copy title</button></div><a class="ebay-draft-link" href="https://www.ebay.com/sl/sell" target="_blank" rel="noopener">Continue on eBay ↗</a><p class="section-note">Draft saved on this device only. On eBay, choose Buy It Now and allow Best Offer. Nothing is posted and your inventory status stays unchanged.</p>');
    function update(){m.querySelectorAll('[data-single]').forEach(function(i){form[i.dataset.single]=i.value;});var q=Selling.lotQuote([c],form);m.querySelector('#singleQuote').innerHTML='<div><span>Est. net proceeds</span><strong>'+displayPrice(q.proceeds)+'</strong><small>After fees, shipping & supplies</small></div><div><span>Est. cash profit</span><strong class="'+(q.profit<0?'neg':'')+'">'+(q.profit==null?'—':signedBuyMoney(q.profit))+'</strong><small>'+(q.costCount?'Recorded cost '+money(q.knownCost):'Purchase cost needed')+'</small></div>';}
    m.querySelectorAll('[data-single]').forEach(function(i){i.oninput=update;});
    m.querySelector('#singleCopyTitle').onclick=function(){copyAndReport(m.querySelector('#singleTitle').value,this);};
    m.querySelector('#singleCopyDescription').onclick=function(){copyAndReport(m.querySelector('#singleDescription').value,this);};
    m.querySelector('#singleSave').onclick=function(){
      var invalid=Array.from(m.querySelectorAll('input,textarea')).find(function(i){return !i.checkValidity();});
      if(invalid){var details=invalid.closest('details');if(details)details.open=true;invalid.reportValidity();return;}
      if(!m.querySelector('#singleTitle').value.trim()){m.querySelector('#singleError').textContent='Add a listing title.';return;}
      var old=workspace.plans[c.sku];workspace.plans[c.sku]=Object.assign({},p,{listingDraft:{title:m.querySelector('#singleTitle').value.trim(),description:m.querySelector('#singleDescription').value,form:Object.assign({},form),updated:new Date().toISOString()}});
      if(saveWorkspace()){p=workspace.plans[c.sku];render(true);flashBtn(this,'Draft saved ✓');toast('Draft saved on this device. Continue on eBay when ready.');}else{workspace.plans[c.sku]=old;}
    };update();
  }
  function openLotDraft(cards,existing) {
    if(cards.length<2){toast('Select at least two eligible cards to build a lot.');return;}
    var d=existing||{},policy=(state.data.radar||{}).policy||{},title=d.title||Selling.lotTitle(cards),description=d.description||Selling.lotDescription(cards);
    var form=Object.assign({price:'',shipping:policy.outbound_shipping==null?8:policy.outbound_shipping,supplies:policy.supplies==null?2:policy.supplies,feeRate:(policy.fee_rate==null?.1325:policy.fee_rate)*100,orderFee:policy.per_order_fee==null?.4:policy.per_order_fee,promotion:(policy.promotion_reserve_rate==null?.02:policy.promotion_reserve_rate)*100,buyerTax:(policy.resale_buyer_tax_rate==null?.08:policy.resale_buyer_tax_rate)*100,feeThreshold:policy.fee_threshold||7500,feeRateAbove:(policy.fee_rate_above==null?.0235:policy.fee_rate_above)*100},d.form||{});
    var m=showWorkspaceModal('<div class="cv-kicker">Lot draft, '+cards.length+' cards</div><h2 id="workspaceTitle">One listing, ready to prepare.</h2><p class="section-note">'+money(cards.reduce(function(n,c){return n+Selling.reference(c);},0))+' in saved values. You choose the lot price; this total is not a recommended asking price.</p><label class="field">Listing title <span id="titleLength"></span><input id="lotTitle" maxlength="80" value="'+esc(title)+'"></label><div class="lot-selected">'+cards.map(function(c){return '<span>'+esc(c.player)+'</span>';}).join('')+'</div><div class="form-grid"><label>Lot asking price ($)<input id="lotPrice" data-quote="price" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Set your price" value="'+esc(form.price)+'"></label><label>Shipping you pay ($)<input data-quote="shipping" type="number" min="0" step="0.01" inputmode="decimal" value="'+esc(form.shipping)+'"></label></div><div id="lotQuote" class="quote-panel" aria-live="polite"></div><details class="cost-assumptions"><summary>Adjust selling cost assumptions</summary><div class="form-grid">'+[['supplies','Packaging ($)'],['feeRate','Base selling fee (%)'],['orderFee','Per-order fee ($)'],['promotion','Promotion reserve (%)'],['buyerTax','Buyer tax allowance (%)'],['feeThreshold','Fee tier threshold ($)'],['feeRateAbove','Fee above threshold (%)']].map(function(f){return '<label>'+f[1]+'<input type="number" data-quote="'+f[0]+'" min="0" '+(/Rate|promotion|buyerTax/.test(f[0])?'max="99.99" ':'')+'step="0.01" inputmode="decimal" value="'+esc(form[f[0]])+'"></label>';}).join('')+'</div><p class="section-note">Planning assumptions from your saved buying policy. Free shipping to the buyer; fees include the buyer-tax allowance. Verify your seller plan, final package and actual costs. No promotion is enabled. Before income tax.</p></details><details class="draft-description"><summary>Listing description & preparation checklist</summary><textarea id="lotDescription" rows="11">'+esc(description)+'</textarea><button class="text-button" id="copyDescription">Copy description</button></details><div class="button-row"><button class="button" id="saveLot">Save lot draft</button><button class="button secondary" id="copyTitle">Copy title</button></div><a class="ebay-draft-link" href="https://www.ebay.com/sl/sell" target="_blank" rel="noopener">Open eBay’s listing form'+icon('external')+'</a><p class="section-note">Draft only, saved on this device. Photograph every card and remove the seller checklist before publishing. Inventory stays unchanged until you record a sale.</p>');
    function update(){m.querySelectorAll('[data-quote]').forEach(function(i){form[i.dataset.quote]=i.value;});var q=Selling.lotQuote(cards,form);m.querySelector('#titleLength').textContent=m.querySelector('#lotTitle').value.length+'/80';m.querySelector('#lotQuote').innerHTML='<div><span>Est. net proceeds</span><strong class="'+(q.proceeds<0?'neg':'')+'">'+(q.proceeds===null?'—':money(q.proceeds))+'</strong><small>After modeled selling costs</small></div><div><span>Est. profit</span><strong class="'+(q.profit<0?'neg':'')+'">'+(q.profit===null?'—':money(q.profit))+'</strong><small>'+q.costCount+'/'+q.count+' acquisition costs recorded</small></div>'+(q.costCount<q.count?'<p>Profit needs the missing purchase costs. Proceeds are not profit.</p>':'');}
    m.querySelectorAll('input').forEach(function(i){i.addEventListener('input',update);});m.querySelector('#copyDescription').onclick=function(){copyAndReport(m.querySelector('#lotDescription').value,this);};m.querySelector('#copyTitle').onclick=function(){copyAndReport(m.querySelector('#lotTitle').value,this);};
    m.querySelector('#saveLot').onclick=function(){if(!m.querySelector('#lotTitle').value.trim()){m.querySelector('#lotTitle').focus();return;}var invalid=Array.from(m.querySelectorAll('input')).find(function(i){return !i.checkValidity();});if(invalid){invalid.reportValidity();return;}if(cards.some(function(c){return !Selling.batchEligible(c,workspace.limit,workspace.includeSpecial,workspace.plans[c.sku]);})){toast('Inventory changed. Recheck your selected cards.');return;}var row={id:d.id||'lot-'+Date.now(),title:m.querySelector('#lotTitle').value.trim(),description:m.querySelector('#lotDescription').value,skus:cards.map(function(c){return c.sku;}),form:form,updated:new Date().toISOString()};var ix=workspace.lots.findIndex(function(x){return x.id===row.id;});if(ix<0)workspace.lots.unshift(row);else workspace.lots[ix]=row;if(saveWorkspace()){selectedLot={};closeModal();state.sellMode='drafts';render();toast('Lot draft saved on this device');}};update();
  }
  function savedLotDrafts() {
    var wrap=el('<div class="saved-lots"></div>');wrap.appendChild(sectionHead('Your lot drafts','Saved on this device. Nothing has been listed automatically.','Build another',function(){goSell('lots');}));
    workspace.lots.forEach(function(d){var cards=state.data.cards.filter(function(c){return d.skus.indexOf(c.sku)>=0&&Selling.batchEligible(c,workspace.limit,workspace.includeSpecial,workspace.plans[c.sku]);}),changed=cards.length!==d.skus.length,row=el('<article class="cv-panel saved-lot"><span class="signal '+(changed?'amber':'green')+'">'+(changed?'Recheck selection':'Draft')+'</span><h3>'+esc(d.title)+'</h3><p>'+d.skus.length+' selected cards, updated '+esc(savedDate(d.updated))+'</p>'+(changed?'<p class="warning-text">Some cards are sold, listed, or outside the current lot rules. Rebuild this draft before using it.</p>':'')+'<div class="button-row"><button class="button small" data-open'+(changed?' disabled':'')+'>Continue draft</button><button class="text-button" data-remove>Remove draft</button></div></article>');row.querySelector('[data-open]').onclick=function(){openLotDraft(cards,d);};row.querySelector('[data-remove]').onclick=function(){var old=workspace.lots.slice();workspace.lots=workspace.lots.filter(function(x){return x.id!==d.id;});if(saveWorkspace()){render();toast('Draft removed; your cards are unchanged');}else workspace.lots=old;};wrap.appendChild(row);});
    if(!workspace.lots.length)wrap.appendChild(emptyPanel('Your next lot starts here','Choose a related group of lower-value cards, then save its title, checklist and selling-cost scenario.'));
    var single=el('<details class="single-drafts" open><summary>Individual card listing drafts</summary></details>');single.appendChild(viewDrafts());wrap.appendChild(single);return wrap;
  }



  function setTab(tab, skipRemember) {
    if(!skipRemember)rememberView();
    var openSheet=document.getElementById('modalWrap');if(openSheet&&openSheet.classList.contains('open')){dismissDialog();}
    if(tab==='buy')tab='radar';
    if(tab==='targets'){state.buyMode=buyPrefs.mode='targets';saveBuyPrefs();tab='radar';}
    if(tab==='drafts'){state.sellMode='drafts';tab='sell';}
    if(tab==='salesmap'){state.sellMode='plan';tab='sell';}
    state.tab=tab;
    document.querySelectorAll('.nav button').forEach(function(b){var on=b.dataset.tab===tab;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
    if(history.replaceState)history.replaceState(null,'','#tab='+tab);
    render(true);
  }

  function badges(c) {
    var out = "";
    if (c.sold) out += '<span class="badge b-soldtag">SOLD</span>';
    else if (c.listed) out += '<span class="badge b-listed">LISTED</span>';
    if (c.is_merch) {
      if (c.auto) out += '<span class="badge b-auto">AUTO</span>';
      if (c.authentication) out += '<span class="badge b-psa">' + esc(c.authentication) + " COA</span>";
      if (/fram/i.test(c.item_type)) out += '<span class="badge b-num">FRAMED</span>';
      return out ? '<span class="badges">' + out + "</span>" : "";
    }
    if (c.graded && c.grader && c.grade) out += '<span class="badge b-psa">' + esc(c.grader.toUpperCase() + " " + c.grade) + "</span>";
    if (c.rookie) out += '<span class="badge b-rc">RC</span>';
    if (c.auto) out += '<span class="badge b-auto">AUTO</span>';
    if (c.relic) out += '<span class="badge b-relic">RELIC</span>';
    if (c.serial_run) out += '<span class="badge b-num">/' + esc(c.serial_run) + "</span>";
    return out ? '<span class="badges">' + out + "</span>" : "";
  }

  // team colors [primary, secondary] for the smart placeholder gradient.
  var TEAM_COLORS = {
    // NFL
    "Texans": ["#03202F", "#A71930"], "Dolphins": ["#008E97", "#FC4C02"],
    "Giants": ["#0B2265", "#A71930"], "Ravens": ["#241773", "#9E7C0C"],
    "Commanders": ["#5A1414", "#FFB612"], "Bills": ["#00338D", "#C60C30"],
    "Falcons": ["#A71930", "#000000"], "Raiders": ["#0B0B0B", "#A5ACAF"],
    "Chiefs": ["#E31837", "#FFB81C"], "Cardinals": ["#97233F", "#000000"],
    "Lions": ["#0076B6", "#B0B7BC"], "Colts": ["#002C5F", "#A2AAAD"],
    "Cowboys": ["#041E42", "#869397"], "49ers": ["#AA0000", "#B3995D"],
    "Los Angeles Rams": ["#003594", "#FFA300"], "Rams": ["#003594", "#FFA300"],
    "Tampa Bay Buccaneers": ["#D50A0A", "#34302B"], "Buccaneers": ["#D50A0A", "#34302B"],
    // NBA
    "Warriors": ["#1D428A", "#FFC72C"], "Pistons": ["#C8102E", "#1D42BA"],
    // MLB
    "Reds": ["#C6011F", "#000000"],
    // NHL
    "Rangers": ["#0038A8", "#CE1126"],
    // Soccer / College
    "PSG": ["#004170", "#DA291C"], "Alabama": ["#9E1B32", "#828A8F"]
  };
  function initials(name) {
    if (!name) return "🃏";
    var parts = String(name).replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/);
    var s = (parts[0] ? parts[0][0] : "") + (parts[1] ? parts[1][0] : "");
    return s ? s.toUpperCase() : "🃏";
  }


  // price-basis pill: green REAL (sold prices the owner recorded), violet PSA
  // (PSA's own market estimate for this card+grade), blue EST (asking comps
  // haircut to estimate market — eBay denied us the sold-comp API), gold ASKING
  // (raw active listings).
  function basisPill(c) {
    if (c.sold) return "";   // the SOLD badge + real price say it better
    if (c.status !== "priced" || !c.price_basis) return "";
    // "REAL", not "SOLD": this pill says where the PRICE came from, and a
    // green SOLD here sat inches from the red SOLD status badge on cards the
    // owner still owns — which is exactly the "does it think I sold it?"
    // confusion. The status badge owns the word "sold".
    var map = { sold: ["b-sold", "REAL", "Priced from real sold prices you recorded"],
                psa: ["b-psaval", "PSA", "PSA’s own market estimate for this card at this grade"],
                est_sold: ["b-est", "EST", "Estimated: eBay asking prices, discounted toward sold"],
                asking: ["b-ask", "ASKING", "From what sellers are asking on eBay right now"] };
    var p = c.reviewed_price
      ? ["b-sold", "REVIEWED", "Reviewed median of source-reported sold prices"]
      : map[c.price_basis] || map.asking;
    return '<span class="basis ' + p[0] + '" title="' + p[2] + '">' + p[1] + "</span>";
  }

  // ▲/▼ week-over-week movement chip (needs a prior price from reprice runs)
  function changeChip(c) {
    var m = cardMovement(c);
    if (!m.available) return "";
    return '<span class="chg ' + m.direction + '" title="' + esc(state.valuePeriod + ' saved value change, ' + moveStamp(m)) + '">' + moveArrow(m) + movePct(m.pct) + ' <small>' + esc(state.valuePeriod) + '</small></span>';
  }


  // instant search: every word must hit somewhere in the card's text
  function matchQuery(c) {
    if (!state.q) return true;
    var hay = [c.player, c.team, c.set, c.brand, c.year, c.sku, c.parallel,
               c.insert, c.sport, c.item_type, c.grader, c.grade, c.card_number, c.line]
              .join(" ").toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
  }

  var SORTS = [["val-desc","Value: high to low"],["gain","Biggest rise %"],["drop","Biggest fall %"],["dollar-move","Biggest $ move"],["val-asc","Value: low to high"],["az","Player A–Z"],["cost-desc","Cost: high to low"],["listed","On eBay first"],["new","Recently added"]];
  function sortCards(arr,mode) {
    return arr.slice().sort(function(a,b){
      var result=0,av,bv;
      if(mode==='az')result=String(a.player).localeCompare(String(b.player));
      else if(mode==='gain'||mode==='drop'||mode==='dollar-move'){var am=cardMovement(a),bm=cardMovement(b);result=!am.available?(!bm.available?0:1):!bm.available?-1:mode==='dollar-move'?Math.abs(bm.delta)-Math.abs(am.delta):mode==='drop'?am.pct-bm.pct:bm.pct-am.pct;}
      else if(mode==='new')result=String(b.sku).localeCompare(String(a.sku),undefined,{numeric:true});
      else if(mode==='cost-desc'){av=Selling.cost(a);bv=Selling.cost(b);result=av===null?(bv===null?0:1):bv===null?-1:bv-av;}
      else if(mode==='listed')result=Number(Selling.listed(b))-Number(Selling.listed(a))||(Selling.reference(b)||0)-(Selling.reference(a)||0);
      else{av=Selling.reference(a);bv=Selling.reference(b);result=av===null?(bv===null?0:1):bv===null?-1:mode==='val-asc'?av-bv:bv-av;}
      return result||String(a.sku).localeCompare(String(b.sku));
    });
  }



  // ---------- readiness score (Results -> Collection map) ----------
  // A sorting aid built from fields already in data.json. It is never a
  // sale-timing forecast and never says "sell now".

  // % price move vs the prior weekly snapshot (null when we have no prior).
  function sellMomentum(c) {
    var cur = num(c.asking_price), prev = num(c.prev_price);
    if (!cur || !prev) return null;
    return (cur - prev) / prev * 100;
  }

  // Sell-readiness score 0–100 = value(34) + liquidity(36) + confidence(10) +
  // momentum(20, centred). Returns the score, 0–3 rating bars, and plain
  // reasons so a non-technical owner sees WHY a card ranks where it does.
  function sellScore(c) {
    var v = num(c.asking_price), reasons = [], score = 0;

    // 1) Value — bigger tickets are worth the listing effort (log scale).
    score += Math.max(0, Math.min(34, (Math.log(Math.max(v, 1)) / Math.log(1000)) * 34));
    if (v >= 100) reasons.push("premium value");

    // 2) Liquidity / desirability — what makes a card sell fast.
    var liq = 0;
    if (c.graded) { liq += 14; reasons.push(((c.grader || "graded").toUpperCase() + (c.grade ? " " + c.grade : "")).trim()); }
    if (c.auto) { liq += 10; reasons.push("auto"); }
    if (c.serial_run) { liq += 6; reasons.push("/" + c.serial_run); }
    if (c.rookie) { liq += 4; reasons.push("rookie"); }
    if (/football/i.test(c.sport || "")) { liq += 6; reasons.push("football"); }
    score += Math.min(36, liq);

    // 3) Price confidence — how much we trust the number we'd list at. The
    // owner's own tracked REAL sold prices are the strongest signal we have.
    if (mySold(c)) { score += 10; reasons.push("real sold ✓"); }
    else score += c.price_basis === "sold" ? 10 : c.price_basis === "psa" ? 9
      : c.price_basis === "est_sold" ? 6 : c.price_basis === "asking" ? 3 : 0;

    // 4) Momentum — rising price = sell into strength (neutral when unknown).
    var pct = sellMomentum(c);
    if (pct == null) { score += 10; }
    else {
      score += 10 + Math.max(-10, Math.min(10, pct));
      if (pct >= 3) reasons.push("▲ up " + Math.round(pct) + "% this wk");
      else if (pct <= -3) reasons.push("▼ down " + Math.abs(Math.round(pct)) + "% this wk");
    }

    score = Math.max(0, Math.min(100, Math.round(score)));
    var bars = score >= 70 ? 3 : score >= 45 ? 2 : score >= 22 ? 1 : 0;
    return { score: score, bars: bars, reasons: reasons };
  }

  // "Usually going for" — the asking-comps median reprice.py captured (with the
  // listing count it was based on). eBay denied us real SOLD comps, so this is
  // the typical ASKING price; our est_sold value already haircuts it. null when
  // we have no market read yet for this card.
  function goingFor(c) {
    return (c.market && num(c.market.median) > 0)
      ? { median: num(c.market.median), count: c.market.count | 0 } : null;
  }

  // Is the market read solid enough to suggest headroom? Needs a real sample
  // and our price sitting sensibly below the median (guards the noisy, thin
  // comps that reprice.py flags — e.g. a $189 card whose 3 comps median $885).
  function marketSolid(c, m) {
    var cur = num(c.asking_price);
    // Never suggest headroom against the asking median on a card priced from
    // real sold data (PSA's estimate, or sold prices the owner recorded). The
    // gap between the two is asking-price inflation, not money left on the
    // table — reading it as upside is how the collection got 51% overvalued.
    if (c.price_basis === "psa" || c.price_basis === "sold") return false;
    return m && m.count >= 5 && cur > 0 && cur < m.median && cur >= m.median * 0.5;
  }

  // value rating (like Alt's green bars): 3 Great / 2 Good / 1 Fair / 0 Over
  var RATINGS = { 3: ["Great Value", "great"], 2: ["Good Value", "good"],
                  1: ["Fair Price", "fair"], 0: ["Over Market", "over"] };
  function ratingBars(bars) {
    var n = Math.max(0, Math.min(3, bars | 0));
    var out = "";
    for (var i = 0; i < 3; i++) out += '<span class="vb' + (i < n ? " on" : "") + '"></span>';
    return '<span class="vbars">' + out + "</span>";
  }

  var BUY_CATEGORIES = { downtown_kaboom: "Downtown / Kaboom", autos: "Numbered & rookie autos", rookies: "Graded rookies", inserts: "Other chase inserts", established: "Stars & legends" };
  function radarMoney(n) { return typeof n === "number" ? money(n) : "Not established"; }
  function safeBuyLink(url) { return /^https:\/\//i.test(url || "") ? esc(url) : "#"; }
  function radarHasNumber(n) { return typeof n === "number" && isFinite(n); }
  function radarDisplayPrice(n, exact) {
    if (!radarHasNumber(n)) return '—';
    return exact && Math.abs(n - Math.round(n)) > .001 ? money(n) : money0(n);
  }
  function profitResearchRow(c) {
    var e = c.economics, ev = c.evidence || {}, specs = c.identity || {};
    var resale = e ? e.resale : ev.conservative_resale;
    var priced = radarHasNumber(resale), hasProfit = e && radarHasNumber(e.cash_margin);
    var supported = ev.confidence === 'medium';
    var status = {qualified:c.grade_scope === 'exception' ? '★ RARE EXCEPTION' : '✓ BUY CANDIDATE', research:'RESEARCH ONLY', pass:'✕ DO NOT BUY', excluded:'— REJECTED'}[c.status] || 'RESEARCH ONLY';
    var player = specs.player || c.label;
    var initials = player.split(/\s+/).filter(Boolean).slice(0,2).map(function(x){return x[0];}).join('');
    var specLine = [specs.year, specs.set, specs.number ? '#' + specs.number : '', specs.parallel && specs.parallel !== 'base' ? specs.parallel : '', specs.print_run && specs.print_run !== 'none' ? '/' + specs.print_run : ''].filter(Boolean).join(' · ');
    var grade = specs.grader && specs.grade ? specs.grader + ' ' + specs.grade : 'Grade unconfirmed';
    var unavailable = c.page_state === 'sold' || c.page_state === 'ended';
    var askLabel = c.buying_option === 'AUCTION' ? 'Current bid' : unavailable ? 'Past listing' : c.page_state === 'mismatch' ? 'Wrong-grade ask' : 'Listed for';
    var buyNote = c.buying_option === 'AUCTION' ? 'Auction · price can rise' : unavailable ? 'No longer available' : c.page_state === 'mismatch' ? 'Not the target card' : radarHasNumber(c.all_in) ? 'Est. total ' + money0(c.all_in) : 'Shipping / tax unknown';
    var resaleNote = priced ? (supported ? 'Based on sold comps' : 'Low-confidence estimate') : 'Need sold comps';
    var profitText = hasProfit ? signedBuyMoney(e.cash_margin) : '—';
    var profitTone = Buying.profitTone(c, hasProfit ? e.cash_margin : null);
    var profitLabel = 'Est. cash profit';
    var profitNote = hasProfit ? 'After time / risk / holding: ' + signedBuyMoney(e.adjusted_profit) : unavailable || c.page_state === 'mismatch' ? 'No eligible listing' : priced ? 'Purchase costs unknown' : 'Resale estimate needed';
    var shortReason = c.status === 'qualified' ? 'Clears your buying rules' : c.status === 'pass' ? 'Too expensive at this price' : c.page_state === 'mismatch' ? 'Wrong card or grade' : unavailable ? 'Unavailable' : c.buying_option === 'AUCTION' ? 'Auction · wait for final price' : c.all_in > 1000 ? 'Above your buying budget' : !priced ? 'Wait for sold comparisons' : 'Verify before buying';
    if (c.status === 'research' && c.page_state === 'unverified') shortReason = 'Availability needs a recheck';
    var soldRows = (ev.sales || []).map(function(s) {
      return '<a class="pr-sale" target="_blank" rel="noopener" href="' + safeBuyLink(s.url) + '"><span>' + esc(s.date) + ' · ' + esc(s.source_type) + '</span><b>' + money(s.price) + '</b></a>';
    }).join('');
    var math = e ? '<div class="pr-math">' + [
      ['Expected resale', e.resale], ['Your total purchase cost', -e.acquisition],
      ['eBay fees', -e.selling_fee], ['Promotion allowance', -e.promotion_reserve],
      ['Shipping + supplies', -e.outbound_shipping-e.supplies],
      ['Cash margin before reserves', e.cash_margin], ['Risk reserve', -e.contingency],
      ['Your time', -e.labor_allowance], ['Cost of holding cash', -e.capital_allowance],
      ['Adjusted profit · before income tax', e.adjusted_profit]
    ].map(function(x){return '<div><span>' + esc(x[0]) + '</span><b>' + money(x[1]) + '</b></div>';}).join('') +
      '<p class="muted">Your minimum: ' + money(e.minimum_profit) + ' profit AND ' + Math.round(e.minimum_roi*100) + '% return. This scenario: ' + Math.round(e.roi*100) + '% return. If resale drops 15% and the hold takes 60 days longer: ' + money(c.stress_profit) + ' profit.</p></div>' :
      '<p class="muted">We do not have enough sold-price evidence to estimate resale and profit. Asking prices and unverified guide values are not resale estimates.</p>';
    return '<article class="pr-card pr-decision pr-decision-' + esc(c.status) + '">' +
      '<div class="pr-cardhead"><span class="pr-status pr-' + esc(c.status) + '">' + status + '</span><span class="pr-grade">' + esc(grade) + '</span></div>' +
      '<div class="pr-identity">' + buyPhoto(c) + '<div><h3>' + esc(player) + '</h3><p class="pr-spec">' + esc(specLine || c.item_title) + (specs.autograph ? ' · AUTO' : '') + '</p></div></div>' +
      '<div class="pr-priceflow"><div class="pr-pricebox"><span>' + askLabel + '</span><strong>' + radarDisplayPrice(c.price,true) + '</strong><small>' + buyNote + '</small></div><span class="pr-flowarrow" aria-hidden="true">→</span>' +
      '<div class="pr-pricebox pr-resale ' + (!priced ? 'pr-unknown' : '') + '"><span>Expected resale</span><strong>' + (priced ? '~' : '') + radarDisplayPrice(resale) + '</strong><small>' + resaleNote + '</small></div></div>' +
      '<div class="pr-profit pr-profit-' + profitTone + '"><div><span>' + profitLabel + '</span><small>' + profitNote + '</small></div><strong>' + profitText + '</strong></div>' +
      '<div class="pr-bottomline"><span>' + shortReason + '</span><span>' + esc(c.hold_days) + '-day plan</span></div>' +
      '<details class="pr-detail"><summary>Price breakdown & sources</summary><p>' + esc(c.item_title) + '</p><p class="muted">' + esc(c.ceiling_label || '') + '. ' + ev.count + ' reported sales; ' + ev.primary_count + ' primary confirmations. Estimates are before income tax. Large figures are rounded; exact amounts are below.</p>' +
      '<div class="pr-math"><div><span>' + askLabel + '</span><b>' + radarMoney(c.price) + '</b></div><div><span>Incoming shipping</span><b>' + radarMoney(c.shipping) + '</b></div><div><span>Estimated total with tax</span><b>' + radarMoney(c.all_in) + '</b></div></div>' +
      '<p>' + esc(c.hold_days) + '-day hold: ' + esc(c.hold_basis) + '.</p>' +
      (radarHasNumber(c.max_all_in) ? '<p>Maximum total buy cost at this resale: <b>' + (c.max_all_in > 0 ? money(c.max_all_in) : 'No viable price') + '</b>.' + (!supported ? ' Unverified scenario only.' : '') + '</p>' : '') +
      (c.max_offer > 0 ? '<p>Item-price ceiling: <b>' + money(c.max_offer) + '</b>. Opening-offer scenario: ' + money(c.opening_offer) + '. No offer sent.</p>' : '') +
      math + '<ul>' + (c.reasons || []).map(function(r){return '<li>' + esc(r) + '</li>';}).join('') + '</ul>' + soldRows +
      '<p class="muted">Observed ' + esc(c.checked_at || 'unknown') + '. Recheck availability, checkout tax and shipping. Source-reported sales are not proof of settlement.</p>' + compResearchLinks(c.query||c.item_title||c.label,dealSearchUrl(c,true)) + '</details>' +
      '<a class="pr-listing" target="_blank" rel="noopener" href="' + safeBuyLink(c.url) + '">' + (unavailable || c.page_state === 'mismatch' ? 'View original source' : 'View listing') + ' <span aria-hidden="true">↗</span></a></article>';
  }
  function signedBuyMoney(n) { return radarHasNumber(n) ? (n < 0 ? '−' : '+') + money(Math.abs(n)) : '—'; }
  function buyPhoto(c, example) {
    var src=Buying.image(c), name=(c.identity||{}).player||c.label||'Card';
    return '<div class="buy-photo'+(example?' buy-example':'')+'"><span aria-hidden="true">'+esc(name.split(/\s+/).slice(0,2).map(function(w){return w[0];}).join(''))+'<small>No photo</small></span>'+(src?'<img src="'+esc(src)+'" alt="'+esc(example?'Example listing for '+name:name+' listing photo')+'" loading="lazy" decoding="async" referrerpolicy="no-referrer">':'')+'</div>';
  }
  function buyStatus(c) {
    return {qualified:c.grade_scope==='exception'?'Exceptional profit':'Buy candidate',research:'Needs research',pass:'Does not clear rules',excluded:'Unavailable / rejected'}[c.status]||'Needs research';
  }
  function buyCard(c) {
    var m=Buying.metrics(c), i=c.identity||{}, ev=c.evidence||{}, tracked=buyPrefs.tracked.indexOf(Buying.key(c))>=0;
    var spec=[i.year,i.set,i.number?'#'+i.number:'',i.parallel&&i.parallel!=='base'?i.parallel:'',i.print_run&&i.print_run!=='none'?'/'+i.print_run:''].filter(Boolean).join(' · ');
    var ask=c.buying_option==='AUCTION'?'Current bid':['sold','ended'].indexOf(c.page_state)>=0?'Past ask':c.page_state==='mismatch'?'Wrong-card ask':'Listed for';
    var reason=(c.reasons||[])[0]||'Clears your buying rules';
    return '<article class="buy-card" data-buy-key="'+esc(Buying.key(c))+'"><div class="buy-cardtop">'+buyPhoto(c)+'<div class="buy-cardidentity"><span class="pr-status pr-'+esc(c.status)+'">'+buyStatus(c)+'</span><h3>'+esc(i.player||c.label)+'</h3><p>'+esc(spec||c.item_title)+'</p><small>'+esc((i.grader||'Grade')+' '+(i.grade||'unconfirmed'))+' · '+(Buying.fresh(c)?'Checked '+esc(savedDate(c.checked_at)):'Recheck listing')+'</small></div></div>'+
      '<div class="buy-numbers"><div><span>'+ask+'</span><b>'+radarDisplayPrice(m.ask,true)+'</b></div><div><span>Est. total cost</span><b>'+radarDisplayPrice(m.total,true)+'</b></div><div><span>Resale estimate</span><b>'+radarDisplayPrice(m.resale,true)+'</b></div></div>'+
      '<div class="buy-profit"><div><span>Est. cash profit</span><small>After fees & shipping</small></div><strong class="'+{loss:'down-text',gain:'up-text',pending:'muted'}[Buying.profitTone(c,m.cash)]+'">'+signedBuyMoney(m.cash)+'</strong></div>'+
      '<div class="buy-secondary"><span>After time, risk & holding</span><b>'+signedBuyMoney(m.adjusted)+'</b></div>'+
      '<p class="buy-evidence">'+(ev.primary_count||0)+' primary comps · '+(m.resale==null?'Resale not established':ev.confidence==='medium'?'Sold-backed estimate':'Provisional estimate')+'</p>'+
      '<p class="buy-reason" title="'+esc(reason)+'">'+esc(reason)+'</p><div class="buy-actions"><button class="button" data-review type="button">Review card</button><button class="button secondary" data-track type="button" aria-pressed="'+tracked+'">'+(tracked?'Tracked ✓':'Track')+'</button></div></article>';
  }
  function bindBuyCards(container, rows, afterTrack) {
    container.querySelectorAll('[data-buy-key]').forEach(function(node){
      var c=rows.filter(function(x){return Buying.key(x)===node.dataset.buyKey;})[0]; if(!c)return;
      node.querySelector('[data-review]').onclick=function(){openBuyReview(c);};
      node.querySelector('[data-track]').onclick=function(){
        var k=Buying.key(c), index=buyPrefs.tracked.indexOf(k);
        if(index>=0)buyPrefs.tracked.splice(index,1);else buyPrefs.tracked.push(k);
        saveBuyPrefs();this.textContent=index>=0?'Track':'Tracked ✓';this.setAttribute('aria-pressed',String(index<0));
        toast(index>=0?'Removed from your shortlist.':'Tracked on this device. No purchase or inventory change.');
        if(afterTrack)afterTrack();
      };
    });
  }
  function openBuyReview(c) {
    var m=showWorkspaceModal('<h2 id="workspaceTitle">Review card</h2><p class="section-note">Verify the exact card and sources before deciding.</p>'+profitResearchRow(c));
    m.classList.add('buy-review');m.querySelector('.pr-detail').open=true;
  }
  function openTargetResearch(t) {
    rememberView();journey.positions['radar:radar']=0;buyPrefs.targetQuery=t.query;buyPrefs.status='all';buyPrefs.category='all';buyPrefs.q='';buyPrefs.mode=state.buyMode='radar';saveBuyPrefs();render();
  }

  // Radar inspection is a view over Buying.rows(). Never reclassify a listing here.
  var rdSelectedKey = '';
  function rdDate(value) {
    var d = new Date(value || '');
    return Number.isFinite(d.getTime()) ? d.toLocaleString('en-US', {timeZone:'America/New_York', month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'})+' ET' : 'Date unknown';
  }
  function rdLine(name, value, cls) {
    return '<div class="rd-line"><span>'+esc(name)+'</span><b class="'+(cls||'')+'">'+esc(value)+'</b></div>';
  }
  function rdCount(n) { return radarHasNumber(n) ? n : '—'; }
  function rdPct(n) { return radarHasNumber(n) ? Math.round(n*100)+'%' : '—'; }
  function rdCriteria(p, examples) {
    var days=p.default_hold_days;
    var tier=(p.hold_tiers||[]).find(function(t){return radarHasNumber(days)&&days<=t.through_days;});
    var rules=radarHasNumber(p.min_primary_sales)&&radarHasNumber(p.sales_window_days)?rdLine('Primary sales',p.min_primary_sales+' in '+p.sales_window_days+' days'):'';
    if(radarHasNumber(p.freshest_sale_days))rules+=rdLine('Newest matching sale','Within '+p.freshest_sale_days+' days');
    if(radarHasNumber(p.listing_max_age_hours))rules+=rdLine('Listing check','Within '+p.listing_max_age_hours+' hours');
    return '<div class="rd-caption">Buying criteria</div><h2>What would qualify?</h2>'+
      (tier?'<div class="rd-min"><div>Adjusted profit<b>'+radarDisplayPrice(tier.profit,true)+'</b></div><div>Return on cost<b>'+rdPct(tier.roi)+'</b></div></div><p>Both minimums apply after expenses, time and risk in the '+days+'-day scenario.</p>':'')+
      rules+rdLine('Identity and condition','Reviewed')+rdLine('Seller and shipping','Verified')+
      (examples?'<button class="button secondary" type="button" data-rd-example>Inspect a rejected price</button>':'');
  }
  function rdFull(c) {
    openBuyReview(c);
    if(Buying.fresh(c))return;
    var m=document.getElementById('modal'), hint=m.querySelector('.section-note');
    hint.classList.add('rd-note');
    hint.textContent='Observed '+rdDate(c.checked_at)+'. Historical research only. Recheck availability and the exact card.';
    var label=m.querySelector('.pr-pricebox span');
    if(label && (c.buying_option==='AUCTION'||c.page_state==='active')){
      var prior=label.textContent;
      label.textContent=c.buying_option==='AUCTION'?'Past bid':'Saved ask';
      var price=m.querySelector('.pr-math span');
      if(price&&price.textContent===prior)price.textContent=label.textContent;
    }
  }
  function rdInspect(c,p) {
    var ident=c.identity||{}, ev=c.evidence||{}, e=c.economics||{}, m=Buying.metrics(c), fresh=Buying.fresh(c);
    var name=ident.player||c.label||'Listing review';
    var spec=[ident.year,ident.set,ident.number?'#'+ident.number:'',ident.parallel,ident.print_run&&ident.print_run!=='none'?'/'+ident.print_run:'',ident.grader&&ident.grade?ident.grader+' '+ident.grade:'Grade unknown'].filter(Boolean).join(' · ');
    var archived=['sold','ended'].indexOf(c.page_state)>=0, mismatch=c.page_state==='mismatch', bid=c.buying_option==='AUCTION';
    var ask=archived?'Past price':mismatch?'Mismatched ask':bid?'Recorded bid':'Saved ask';
    var explanation=archived?'This listing ended. The displayed amount cannot confirm the final sale price.':
      mismatch?'The observed listing does not match the target card.':
      bid?'An auction bid cannot establish a buy-now price.':
      c.status==='pass'?'The modeled return falls short after costs.':
      c.status==='excluded'?'The scan rejected this record. Check the decision notes.':
      c.status==='qualified'?'This observation cleared the saved rules. Recheck the exact card, price and checkout costs.':
      m.resale==null?'Resale is unconfirmed. The asking price alone cannot establish a profit.':'The saved evaluation still needs supporting evidence.';
    var tone={gain:'up-text',loss:'down-text',pending:'muted'};
    var count=rdCount(ev.primary_count)+(radarHasNumber(p.min_primary_sales)?' of '+p.min_primary_sales+' required':'');
    var reports=(ev.sales||[]).map(function(s){
      return rdLine((s.date||'Undated')+' · '+(s.provenance_issue?'unverified':s.source_type||'source unknown'),radarDisplayPrice(s.price,true));
    }).join('');
    var omitted=(ev.excluded||[]).map(function(s){return '<li>'+esc(s.reason||'Outside the supported sample')+'</li>';}).join('');
    return '<div class="rd-caption">'+esc(buyStatus(c))+' · '+(fresh?'Recent check':'Recheck listing')+'</div>'+
      '<h2 aria-live="polite">'+esc(name)+'</h2><p>'+esc(spec||c.item_title)+'</p>'+
      '<div class="rd-prices">'+[[ask,m.ask],['All-in est.',m.total],['Resale est.',m.resale]].map(function(x){return '<div>'+x[0]+'<b>'+radarDisplayPrice(x[1],true)+'</b></div>';}).join('')+'</div>'+
      '<p class="rd-note">'+explanation+'</p>'+
      rdLine('Est. cash profit',signedBuyMoney(m.cash),tone[Buying.profitTone(c,m.cash)])+
      rdLine('After time, risk and holding',signedBuyMoney(m.adjusted),tone[Buying.profitTone(c,m.adjusted)])+
      (radarHasNumber(e.minimum_profit)?rdLine('Profit required',money(e.minimum_profit)):'')+
      (radarHasNumber(e.minimum_roi)?rdLine('Return / required',rdPct(e.roi)+' / '+rdPct(e.minimum_roi)):'')+
      (radarHasNumber(c.max_all_in)?rdLine('Modeled total limit',c.max_all_in>0?money(c.max_all_in):'No viable price'):'')+
      rdLine('Primary sales',count)+
      '<button type="button" data-rd-full class="button">Full review &amp; sources</button>'+
      '<details class="rd-sales"><summary>Reported sales · '+rdCount(ev.count)+'</summary><p>'+esc(ev.confidence||'Unknown')+' confidence at evaluation. Reports may be unverified. An asking price is separate from a sale.</p>'+
      (reports||'<p>No matching sale in the evaluated sample.</p>')+
      (omitted?'<p>Excluded · '+ev.excluded.length+'</p><ul>'+omitted+'</ul>':'')+'</details>'+
      rdLine('Identity',c.identity_reviewed?'Reviewed':'Needs review')+rdLine('Condition',c.condition_reviewed?'Reviewed':'Needs review')+
      '<p>Observed '+esc(rdDate(c.checked_at))+'</p>';
  }
  function viewProfitRadar(radar) {
    var wrap=el('<div class="view profit-radar buy-workspace"></div>'),allRows=radar.candidates||[],rows=Buying.rows(allRows),counts={},policy=radar.policy||{},coverage=radar.coverage||{};
    ['qualified','research','pass','excluded'].forEach(function(k){counts[k]=rows.filter(function(c){return c.status===k;}).length;});
    var targets=state.data.targets||[],target=targets.filter(function(t){return t.query===buyPrefs.targetQuery;})[0];
    var stamp=el('<div class="rd-stamp"><b class="pr-partial">PSA 10 focus · '+(coverage.complete_market_coverage===true?'Saved scan':'Partial scan')+'</b><span>Evaluated '+esc(rdDate(radar.as_of))+'</span></div>');
    wrap.appendChild(stamp);
    var summary=el('<div class="buy-summary rd-counts" role="group" aria-label="Radar results"></div>');
    wrap.appendChild(summary);
    var panes=el('<div class="rd-panes"><div class="rd-browse"></div><aside id="rdDetail" class="rd-detail" aria-label="Buying evidence"></aside></div>');
    var browse=panes.firstElementChild,detail=panes.lastElementChild;
    wrap.appendChild(panes);
    var diagnostic = radar.diagnostics || {};
    var rules = '<details class="pr-policy"><summary>Buying rules & scan details</summary><p><b>PSA 10s first.</b> Other grades only appear if fully verified with at least $300 adjusted profit AND 50% return, and a supported hold of 30 days or less. Otherwise they stay out of this view.</p><p>Both minimums must pass after all fees, costs, time and holding allowances.</p><div class="pr-tier">';
    (policy.hold_tiers || []).forEach(function(t,i){var prev=i?policy.hold_tiers[i-1].through_days+1:1;rules+='<div><span>'+prev+'–'+t.through_days+' days</span><b>'+money0(t.profit)+' AND '+Math.round(t.roi*100)+'% return</b></div>';});
    rules += '</div><p>Normal total buy budget: $500. $500–$1,000 needs individual review; above $1,000 is research only. Unknown hold: 90 days. Shorter holds need supporting evidence. Over 120 days: research only.</p><p class="muted">' + esc(policy.assumptions || '') + '</p><a target="_blank" rel="noopener" href="' + safeBuyLink(policy.fee_source) + '">eBay fee schedule ↗</a>' +
      '<p class="muted">' + esc(coverage.mode || 'Research snapshot') + ' · evaluated ' + esc((radar.as_of || '').slice(0,16).replace('T',' ')) + ' UTC. ' + esc(coverage.notes || 'Partial scan.') + '</p>';
    rules += '<p>' + (allRows.length-rows.length) + ' observations outside this PSA 10 view are hidden, including unverified grades. Original evidence is preserved.</p>';
    if(typeof diagnostic.sales_supported==='number') rules += '<p>' + diagnostic.sales_supported + ' of ' + radar.scanned + ' observations have the required primary sold records. ' + diagnostic.priced_scenarios + ' have a resale scenario.</p>';
    if((coverage.api_access||{}).browse==='credentials_unavailable') rules += '<p class="muted">This run used public pages. Live eBay API access was unavailable in this research runner.</p>';
    rules += '</details>';

    if(target){var focus=el('<div class="buy-focus"><span>Target: <b>'+esc(target.label)+'</b></span><button type="button" class="text-button">Back to targets</button></div>');focus.querySelector('button').onclick=function(){rememberView();state.buyMode=buyPrefs.mode='targets';saveBuyPrefs();render(true);};browse.appendChild(focus);}
    var toolbar=el('<div class="buy-toolbar"><label class="search"><input type="search" aria-label="Search Buy Radar" placeholder="Find a player, set or listing…" value="'+esc(buyPrefs.q)+'"></label><div class="buy-filterrow"><select aria-label="Radar view"><option value="qualified">Buy ('+counts.qualified+')</option><option value="research">Research ('+counts.research+')</option><option value="tracked">Tracked</option><option value="rejected">Rejected ('+(counts.pass+counts.excluded)+')</option><option value="all">All ('+rows.length+')</option></select><select aria-label="Radar sort"><option value="recent">Newest</option><option value="profit">Profit ↓</option><option value="cost">Cost ↑</option></select></div><details class="buy-morefilters"><summary>Category filter</summary><select aria-label="Radar category"><option value="all">All categories</option>'+Object.keys(BUY_CATEGORIES).map(function(k){return '<option value="'+k+'">'+BUY_CATEGORIES[k]+'</option>';}).join('')+'</select></details></div>');
    toolbar.querySelector('[aria-label="Radar view"]').value=buyPrefs.status;toolbar.querySelector('[aria-label="Radar sort"]').value=buyPrefs.sort;toolbar.querySelector('[aria-label="Radar category"]').value=buyPrefs.category;
    toolbar.querySelector('details').open=buyPrefs.category!=='all';browse.appendChild(toolbar);
    var label=el('<div class="buy-resultbar"><p role="status" aria-live="polite"></p><button type="button" class="text-button">Reset</button></div>');browse.appendChild(label);
    var list=el('<div class="buy-grid"></div>');browse.appendChild(list);
    var more=el('<button class="button secondary buy-load" type="button">Show more cards</button>');browse.appendChild(more);
    wrap.appendChild(el(rules));
    var limit=12;
    function switchGroup(key) {
      var control=toolbar.querySelector('[aria-label="Radar view"]');
      control.value=key;
      control.onchange();
    }
    function drawCounts(){
      // Counts follow the same target, search and category filters as the card list.
      var groups=[['qualified','Verified'],['research','Research'],['rejected','Rejected'],['tracked','Tracked']];
      var filtered=Buying.select(rows,Object.assign({},buyPrefs,{status:'all'}),buyPrefs.tracked,target);
      groups.forEach(function(g){
        var b=summary.querySelector('[data-rd-view="'+g[0]+'"]');
        if(!b){
          b=el('<button type="button" data-rd-view="'+g[0]+'"><b></b><span>'+g[1]+'</span><i aria-hidden="true"></i></button>');
          b.onclick=function(){ switchGroup(g[0]); };
          summary.appendChild(b);
        }
        var n=Buying.select(filtered,{status:g[0]},buyPrefs.tracked).length;
        b.querySelector('b').textContent=n;
        b.querySelector('i').style.setProperty('--rd-share',100*n/Math.max(1,filtered.length)+'%');
        b.setAttribute('aria-pressed',String(buyPrefs.status===g[0]));
      });
    }
    function inspect(c,fromTap) {
      rdSelectedKey=Buying.key(c);
      list.querySelectorAll('[data-rd-select]').forEach(function(b){b.setAttribute('aria-pressed',String(b.closest('[data-buy-key]').dataset.buyKey===rdSelectedKey));});
      detail.innerHTML=rdInspect(c,policy);
      detail.querySelector('[data-rd-full]').onclick=function(){rdFull(c);};
      detail.scrollTop=0;
      if(fromTap){
        var split=document.documentElement.dataset.split;
        if(split==='phone')rdFull(c);
        else if(split==='stack'||detail.getBoundingClientRect().top>innerHeight-140||detail.getBoundingClientRect().bottom<100)detail.scrollIntoView({block:'nearest'});
      }
    }
    function linkInspection(shown){
      drawCounts();
      var visible=shown.slice(0,limit);
      panes.classList.toggle('rd-has-list',!!visible.length);
      if(!visible.length){
        detail.scrollTop=0;
        var example=Buying.select(rows,Object.assign({},buyPrefs,{status:'rejected'}),buyPrefs.tracked,target).find(function(c){return c.status==='pass'&&c.economics;});
        detail.innerHTML=rdCriteria(policy,!!example);
        if(example)detail.querySelector('[data-rd-example]').onclick=function(){
          rdSelectedKey=Buying.key(example);
          switchGroup('rejected');
          if(rdSelectedKey===Buying.key(example))inspect(example,true);
          else rdFull(example);
        };
        return;
      }
      list.querySelectorAll('[data-buy-key]').forEach(function(card,i){
        var c=visible[i], top=card.querySelector('.buy-cardtop');
        var button=el('<button class="rd-pick" type="button" data-rd-select aria-controls="rdDetail" aria-label="Inspect '+esc((c.identity||{}).player||c.label)+'"></button>');
        card.querySelector('[data-review]').onclick=function(){inspect(c,false);rdFull(c);};
        top.appendChild(button);
        button.onclick=function(){inspect(c,true);};
        if(!Buying.fresh(c)){
          if(c.page_state==='active'||c.buying_option==='AUCTION')card.querySelector('.buy-numbers span').textContent=c.buying_option==='AUCTION'?'Past bid':'Saved ask';
          var note=card.querySelector('.buy-reason');
          note.textContent='Observed '+rdDate(c.checked_at)+' · '+note.textContent;
        }
      });
      inspect(visible.find(function(c){return Buying.key(c)===rdSelectedKey;})||visible[0],false);
    }
    function update(){
      var shown=Buying.select(rows,buyPrefs,buyPrefs.tracked,target),status=buyPrefs.status;
      label.querySelector('p').textContent=shown.length+' '+(status==='qualified'?'buy opportunities':status==='tracked'?'tracked · this device':'cards · research log')+(shown.length>limit?' · showing '+limit:'');
      list.innerHTML=shown.length?shown.slice(0,limit).map(buyCard).join(''):'<div class="pr-empty"><h3>'+(status==='qualified'&&counts.qualified===0?'No verified buys yet':status==='tracked'?'Your shortlist starts here':'No matching cards')+'</h3><p>'+(status==='qualified'&&counts.qualified===0?'The evidence and profit rules must both pass.':status==='qualified'?'No verified record matches these filters.':status==='tracked'?'Tap Track on a research card to keep it here.':'Try another search or reset your filters.')+'</p><div class="buy-emptyactions"><button class="button" type="button" data-research>Browse research</button><button class="button secondary" type="button" data-targets>Explore targets</button></div></div>';
      more.hidden=shown.length<=limit;more.textContent='Show '+Math.min(12,Math.max(0,shown.length-limit))+' more cards';
      bindBuyCards(list,shown,function(){if(buyPrefs.status==='tracked')update();else drawCounts();});
      linkInspection(shown);
      var research=list.querySelector('[data-research]');if(research)research.onclick=function(){buyPrefs.status='research';buyPrefs.q='';buyPrefs.category='all';toolbar.querySelector('input').value='';toolbar.querySelector('[aria-label="Radar view"]').value='research';toolbar.querySelector('[aria-label="Radar category"]').value='all';saveBuyPrefs();update();};
      var next=list.querySelector('[data-targets]');if(next)next.onclick=function(){state.buyMode=buyPrefs.mode='targets';saveBuyPrefs();render();};
    }
    label.querySelector('button').onclick=function(){buyPrefs.status='qualified';buyPrefs.category='all';buyPrefs.q='';buyPrefs.sort='recent';buyPrefs.targetQuery='';saveBuyPrefs();render();};
    [['Search Buy Radar','q'],['Radar view','status'],['Radar sort','sort'],['Radar category','category']].forEach(function(pair){var control=toolbar.querySelector('[aria-label="'+pair[0]+'"]');control[control.tagName==='INPUT'?'oninput':'onchange']=function(){buyPrefs[pair[1]]=this.value;limit=12;saveBuyPrefs();update();};});
    more.onclick=function(){limit+=12;update();};update();return wrap;
  }

  function viewRadar() {
    if ((state.data.radar || {}).schema_version === 2) return viewProfitRadar(state.data.radar);
    var wrap = el('<div class="view"></div>');
    var radar = state.data.radar || { as_of: "", watch_count: 0, deals: [] };
    var deals = radar.deals || [];
    wrap.appendChild(el('<div class="eyebrow">Buy Radar</div>'));
    var extra = (radar.scanned && radar.scanned > deals.length)
      ? " Showing the " + deals.length + " strongest of " + radar.scanned + " under-market finds."
      : "";
    var band = (radar.price_min && radar.price_max)
      ? " Focused on " + money0(radar.price_min) + "–" + money0(radar.price_max) +
        " cards, football first."
      : "";
    var sub = radar.as_of
      ? "Live eBay deals on your watchlist, priced under market. Rated Great / Good / Fair." +
        band + " Last checked " + esc(radar.as_of) + " · refreshes automatically." + extra
      : "Scans eBay for deals on your watchlist and rates them Great / Good / Fair." + band +
        " Runs on a schedule and refreshes here — nothing to do.";
    wrap.appendChild(el('<p class="muted" style="font-size:13px;margin:0 2px 12px">' + sub + "</p>"));

    if (!deals.length) {
      var msg = radar.as_of
        ? "No deals under your targets right now — inventory turns over fast, so Buy Radar re-checks on its next run."
        : "Buy Radar hasn’t run yet. Once it does (it’s scheduled), the best under-market deals on your watchlist show up here.";
      wrap.appendChild(el('<div class="card"><p class="muted" style="margin:0">' + msg +
        '</p></div>'));
      wrap.appendChild(el('<p class="muted" style="font-size:12px;margin:12px 2px">' +
        "Edit your watchlist in data/watchlist.csv (add a fair value or an alert-below price to sharpen the deals)." +
        "</p>"));
      return wrap;
    }

    // ---- Filter bar: Type (Downtown/Kaboom/Other), Sport, Graded, PSA grade.
    // Options are built from what's actually in the current deals, so we never
    // show an empty facet.
    var TYPE_LABEL = { downtown: "Downtown", kaboom: "Kaboom", other: "No Kaboom/Downtown" };
    var typesPresent = ["downtown", "kaboom", "other"].filter(function (t) {
      return deals.some(function (d) { return dealType(d) === t; });
    });
    var sportsPresent = deals.map(function (d) { return (d.sport || "").toLowerCase(); })
      .filter(function (s, i, a) { return s && a.indexOf(s) === i; });
    var gradesPresent = deals.map(dealGrade).filter(function (g, i, a) {
      return g && a.indexOf(g) === i;
    }).sort(function (a, b) { return parseFloat(b) - parseFloat(a); });
    var hasGraded = deals.some(function (d) { return dealGrader(d); });

    function sel(name, opts) {
      var cur = state.radarFilter[name];
      var o = opts.map(function (op) {
        return '<option value="' + op[0] + '"' + (cur === op[0] ? " selected" : "") +
          ">" + esc(op[1]) + "</option>";
      }).join("");
      return '<select class="sortsel" data-rf="' + name + '">' + o + "</select>";
    }

    var controls = "";
    controls += sel("type", [["all", "All types"]].concat(typesPresent.map(function (t) {
      return [t, TYPE_LABEL[t]]; })));
    if (sportsPresent.length) {
      controls += sel("sport", [["all", "All sports"]].concat(sportsPresent.map(function (s) {
        return [s, s.charAt(0).toUpperCase() + s.slice(1)]; })));
    }
    if (hasGraded) {
      controls += sel("graded", [["all", "Graded: all"], ["graded", "Graded only"], ["raw", "Raw only"]]);
    }
    if (gradesPresent.length) {
      controls += sel("grade", [["all", "Any PSA grade"]].concat(gradesPresent.map(function (g) {
        return [g, "PSA " + g]; })));
    }
    var bar = el('<div class="radartools">' + controls + "</div>");
    bar.querySelectorAll("select").forEach(function (s) {
      s.onchange = function () {
        state.radarFilter[s.getAttribute("data-rf")] = s.value;
        renderResults();
      };
    });
    wrap.appendChild(bar);

    var results = el("<div></div>");
    wrap.appendChild(results);

    function renderResults() {
      results.innerHTML = "";
      var f = state.radarFilter;
      var shown = deals.filter(function (d) { return matchRadar(d, f); });
      var active = f.type !== "all" || f.sport !== "all" || f.graded !== "all" || f.grade !== "all";
      var head = el('<div class="rescount">Showing ' + shown.length + " of " + deals.length +
        " deals" + (active ? ' · <a href="#" class="clearf">Clear filters</a>' : "") + "</div>");
      results.appendChild(head);
      var clr = head.querySelector(".clearf");
      if (clr) clr.onclick = function (e) {
        e.preventDefault();
        state.radarFilter = { type: "all", sport: "all", graded: "all", grade: "all" };
        render();
      };

      if (!shown.length) {
        results.appendChild(el('<div class="card"><p class="muted" style="margin:0">' +
          "No deals match these filters right now. Try clearing one — inventory changes on every scan." +
          "</p></div>"));
        return;
      }

      var list = el('<div class="list radar"></div>');
      shown.forEach(function (d) {
        var r = RATINGS[Math.max(0, Math.min(3, d.bars | 0))] || RATINGS[0];
        var auction = /AUCTION/i.test(d.buying_option || "");
        var kind = auction ? "Auction" : "Buy Now";
        var ph = { image: d.image, player: d.label, team: "" };
        var sportBadge = /^football$/i.test(d.sport || "") ? ' <span class="sportbadge">🏈</span>' : "";
        var premiumBadge = d.premium ? ' <span class="badge b-num">💥</span>' : "";
        var row = el('<div class="drow" role="button" tabindex="0">' +
          thumb(ph, "dthumb") +
          '<div class="dm">' +
            '<div class="dp">' + esc(d.label) + sportBadge + premiumBadge + "</div>" +
            '<div class="ds">' + esc(d.item_title) + "</div>" +
            '<div class="drate ' + r[1] + '">' + ratingBars(d.bars) +
              '<span class="rlabel">' + r[0] + "</span>" +
              (d.snipe ? '<span class="snipe">⏱ ENDS SOON</span>' : "") +
            "</div>" +
            '<div class="dmeta">' + kind + " · vs " + refLine(d) + thinChip(d) + "</div>" +
          "</div>" +
          '<div class="dr">' +
            '<div class="dprice tnum">' + money(d.price) + "</div>" +
            '<div class="ddisc tnum">▼ ' + Math.abs(Math.round(d.discount_pct)) + "% under</div>" +
          "</div></div>");
        row.onclick = function () { openDeal(d); };
        row.onkeydown = function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDeal(d); }
        };
        list.appendChild(row);
      });
      results.appendChild(list);
      results.appendChild(el('<p class="muted" style="font-size:12px;margin:14px 2px">' +
        "Tap a deal to see what’s on eBay now + recent sold prices, then open the listing. " +
        "Prices are live from eBay’s active listings; “mkt” is the market reference we compared against." + "</p>"));
    }

    renderResults();
    return wrap;
  }

  // ---- Honest reference labels: how many comps, which grade pool, thin-data --
  var POOL_LABEL = { psa10: "PSA 10 pool", psa9: "PSA 9 pool",
    graded_other: "graded pool", raw: "raw pool" };
  function poolLabel(d) {
    return POOL_LABEL[d.grade_key] || "";
  }
  // "~$980 · 7 comps · PSA 10 pool" — the reference, made honest.
  function refLine(d) {
    var out = "~" + money0(d.reference);
    if (d.ref_count) out += " · " + d.ref_count + " comp" + (d.ref_count === 1 ? "" : "s");
    var pool = poolLabel(d);
    if (pool) out += " · " + pool;
    return out;
  }
  // A small caution chip when the reference came from very few comps.
  function thinChip(d) {
    return (d.ref_count && d.ref_count < 5)
      ? ' <span class="thinchip" title="Market reference from few listings — treat as a rough guide">thin data</span>'
      : "";
  }

  // ---- Buy Radar deal facets, derived from each deal's title/query ----------
  function dealType(d) {
    var s = ((d.query || "") + " " + (d.item_title || "")).toLowerCase();
    if (s.indexOf("kaboom") >= 0) return "kaboom";
    if (s.indexOf("downtown") >= 0) return "downtown";
    return "other";
  }
  function dealGrader(d) {
    var m = (d.item_title || "").match(/\b(PSA|BGS|BVG|SGC|CGC|CSG|HGA)\b/i);
    return m ? m[1].toUpperCase() : "";
  }
  function dealGrade(d) {
    // PSA grade specifically (owner asked "what PSA grade").
    var m = (d.item_title || "").match(/\bPSA\s*(10|9\.5|9|8\.5|8|7|6|5)\b/i);
    return m ? m[1] : "";
  }
  function matchRadar(d, f) {
    if (f.type !== "all" && dealType(d) !== f.type) return false;
    if (f.sport !== "all" && (d.sport || "").toLowerCase() !== f.sport) return false;
    if (f.graded === "graded" && !dealGrader(d)) return false;
    if (f.graded === "raw" && dealGrader(d)) return false;
    if (f.grade !== "all" && dealGrade(d) !== f.grade) return false;
    return true;
  }

  // eBay public search URL for a deal — live listings, or completed/sold.
  function dealSearchUrl(d, soldOnly) {
    var q = d.query || d.item_title || d.label;
    return "https://www.ebay.com/sch/i.html?_nkw=" + encodeURIComponent(q) +
      (soldOnly ? "&LH_Sold=1&LH_Complete=1" : "&LH_BIN=1");
  }

  // "Currently on eBay" box — the cheapest live listings radar.py captured.
  function samplesBox(d) {
    if (!d.samples || !d.samples.length) return "";
    var rows = d.samples.map(function (s) {
      var inner = '<span class="ct">' + esc(s.t) + '</span><b class="tnum">' + money0(s.p) + "</b>";
      return s.u ? '<a class="comp" href="' + esc(s.u) + '" target="_blank" rel="noopener">' + inner + "</a>"
                 : '<span class="comp">' + inner + "</span>";
    }).join("");
    return '<div class="compsbox"><div class="lab">Currently on eBay · cheapest</div>' + rows +
      '<div class="cfoot">live active listings · tap one to open it on eBay</div></div>';
  }

  // Buy Radar deal popup: the listing, current market, what’s on eBay now, and
  // buttons to the listing / all live listings / recent sold prices.
  function openDeal(d) {
    var m = document.getElementById("modal");
    var r = RATINGS[Math.max(0, Math.min(3, d.bars | 0))] || RATINGS[0];
    var auction = /AUCTION/i.test(d.buying_option || "");
    var kind = auction ? "Auction" : "Buy Now";
    var ph = { image: d.image, player: d.label, team: "" };
    var sportBadge = /^football$/i.test(d.sport || "") ? ' <span class="sportbadge">🏈</span>' : "";
    var premiumBadge = d.premium ? ' <span class="badge b-num">💥 Premium insert</span>' : "";
    m.innerHTML =
      '<button class="close" id="mClose">✕</button>' +
      '<div class="mgrid">' +
        '<div class="mhero">' + thumb(ph, "big") + "</div>" +
        '<div class="mbody">' +
          "<h3>" + esc(d.label) + sportBadge + premiumBadge + "</h3>" +
          '<div class="muted" style="font-size:13px">' + esc(d.item_title) + "</div>" +
          '<div class="dealhead">' +
            '<span class="dhprice tnum">' + money(d.price) + "</span>" +
            '<span class="dhkind"> · ' + kind +
              (d.snipe ? " · ⏱ ends soon" : "") + "</span>" +
          "</div>" +
          '<div class="drate ' + r[1] + '" style="margin:2px 0 4px">' + ratingBars(d.bars) +
            '<span class="rlabel">' + r[0] + "</span>" +
            '<span class="dhdisc"> · ▼ ' + Math.abs(Math.round(d.discount_pct)) +
            "% under · vs " + refLine(d) + thinChip(d) + "</span>" +
          "</div>" +
          samplesBox(d) +
          '<div class="mbtns">' +
            '<a class="mbtn prime" href="' + esc(d.url) + '" target="_blank" rel="noopener">🛒 Open this listing on eBay</a>' +
            '<a class="mbtn" href="' + dealSearchUrl(d, false) + '" target="_blank" rel="noopener">🔎 All live listings</a>' +
            compResearchLinks(d.query || d.item_title || d.label,dealSearchUrl(d,true)) +
          "</div>" +
        "</div>" +
      "</div>";
    m.querySelector("#mClose").onclick = closeModal;
    document.getElementById("modalWrap").classList.add("open");
  }

  function openTargetSamples(t) {
    var rows=((state.data.radar||{}).candidates||[]).filter(function(c){return Buying.forTarget(c,t);}).sort(function(a,b){return(Date.parse(b.checked_at)||0)-(Date.parse(a.checked_at)||0);});
    var m=showWorkspaceModal('<h2 id="workspaceTitle">'+esc(t.label)+'</h2><p class="section-note">'+rows.length+' saved search observations. These have not passed exact-card, grade and sold-comp review.</p>'+compResearchLinks(t.query,dealSearchUrl(t,true))+'<div class="target-samples"></div><a class="button secondary" href="'+dealSearchUrl(t,false)+'" target="_blank" rel="noopener">Find current Buy It Now listings ↗</a>');
    var list=m.querySelector('.target-samples');
    rows.slice(0,6).forEach(function(c){list.appendChild(el('<article class="target-sample"><h3>'+esc(c.item_title||c.label)+'</h3><p>Observed ask '+radarDisplayPrice(c.price,true)+' · '+esc(savedDate(c.checked_at))+'</p><small>Identity / card grade unverified. Recheck availability.</small><a target="_blank" rel="noopener" href="'+safeBuyLink(c.url)+'">Review source listing ↗</a></article>'));});
    if(!rows.length)list.appendChild(emptyPanel('No saved matches yet','Start with Product Research, then check current listings.'));
    if(rows.length>6)list.appendChild(el('<p class="section-note">Showing the six newest saved examples. Use current listings for a fresh search.</p>'));
  }
  function viewTargets() {
    var targets=state.data.targets||[],rawRows=(state.data.radar||{}).candidates||[],rows=Buying.rows(rawRows),wrap=el('<div class="view target-workspace"></div>');
    var policy=(state.data.radar||{}).policy||{};
    wrap.appendChild(el('<div class="buy-summary"><div><b>'+targets.length+'</b><span>PSA 10 targets</span></div><div><b>'+money0(policy.default_max_all_in||500)+'</b><span>normal total budget</span></div></div>'));
    var controls=el('<div class="buy-toolbar"><label class="search"><input type="search" aria-label="Find a target" placeholder="Find a player or set…" value="'+esc(buyPrefs.targetSearch)+'"></label><div class="buy-filterrow"><select aria-label="Target category"><option value="all">All categories</option>'+Object.keys(BUY_CATEGORIES).map(function(k){return '<option value="'+k+'">'+BUY_CATEGORIES[k]+'</option>';}).join('')+'</select><select aria-label="Target sport"><option value="all">All sports</option><option value="football">Football</option><option value="basketball">Basketball</option><option value="baseball">Baseball</option></select></div></div>');
    controls.querySelector('[aria-label="Target category"]').value=buyPrefs.targetCategory;controls.querySelector('[aria-label="Target sport"]').value=buyPrefs.targetSport;wrap.appendChild(controls);
    var count=el('<div class="buy-resultbar"><p role="status" aria-live="polite"></p><button type="button" class="text-button">Reset</button></div>');wrap.appendChild(count);
    var grid=el('<div class="target-grid"></div>');wrap.appendChild(grid);
    function update(){
      var q=buyPrefs.targetSearch.toLowerCase().trim();
      var shown=targets.filter(function(t){return(buyPrefs.targetCategory==='all'||t.category===buyPrefs.targetCategory)&&(buyPrefs.targetSport==='all'||t.sport===buyPrefs.targetSport)&&q.split(/\s+/).every(function(w){return(t.label+' '+t.query).toLowerCase().indexOf(w)>=0;});});
      count.querySelector('p').textContent=shown.length+' targets · discovery, not buy recommendations';
      grid.innerHTML=shown.length?shown.map(function(t){
        var matches=rows.filter(function(c){return Buying.forTarget(c,t);}),samples=rawRows.filter(function(c){return Buying.forTarget(c,t);}),photo=rawRows.filter(function(c){return Buying.forTarget(c,t)&&Buying.image(c)&&c.page_state!=='mismatch'&&/PSA\s*10/i.test(c.item_title||'')&&!/AUTO(?:GRAPH)?\s*(?:GRADE\s*)?10/i.test(c.item_title||'');}).sort(function(a,b){return(Date.parse(b.checked_at)||0)-(Date.parse(a.checked_at)||0);})[0];
        return '<article class="target-card" data-target="'+esc(t.query)+'"><div class="target-top">'+buyPhoto(photo||{label:t.label},true)+'<div><span class="pr-grade">PSA 10</span><h3>'+esc(t.label.replace(/ PSA 10/g,''))+'</h3><p>'+esc(t.sport)+' · '+esc(BUY_CATEGORIES[t.category]||'Cards')+'</p><small>'+(photo?'Search sample · identity unverified':'Listing photo not available')+'</small></div></div><div class="target-coverage"><b>'+matches.length+'</b> PSA 10 research rows<span>'+samples.length+' saved search samples · identity & comps need review</span></div><div class="buy-actions"><button class="button" data-target-review type="button">Review research</button><a class="button secondary" target="_blank" rel="noopener" href="'+dealSearchUrl(t,false)+'">Find listings ↗</a></div><details class="target-details"><summary>Sold comps & search details</summary><p>'+esc(t.query)+'</p><p>Search ceiling '+money0(t.price_max)+'. This is a discovery filter, not a safe buy price.</p>'+compResearchLinks(t.query||t.label,dealSearchUrl(t,true))+'</details></article>';
      }).join(''):'<div class="pr-empty"><h3>No matching targets</h3><p>Try another player, sport or category.</p></div>';
      grid.querySelectorAll('[data-target-review]').forEach(function(b){b.onclick=function(){var query=this.closest('[data-target]').dataset.target;var t=targets.filter(function(x){return x.query===query;})[0];if(t){var reviewed=rows.filter(function(c){return Buying.forTarget(c,t);});if(reviewed.length)openTargetResearch(t);else openTargetSamples(t);}};});
    }
    [['Find a target','targetSearch'],['Target category','targetCategory'],['Target sport','targetSport']].forEach(function(pair){var control=controls.querySelector('[aria-label="'+pair[0]+'"]');control[control.tagName==='INPUT'?'oninput':'onchange']=function(){buyPrefs[pair[1]]=this.value;saveBuyPrefs();update();};});
    count.querySelector('button').onclick=function(){buyPrefs.targetSearch='';buyPrefs.targetCategory='all';buyPrefs.targetSport='all';saveBuyPrefs();render();};update();return wrap;
  }

  function viewDrafts() {
    var wrap = el('<div class="view"></div>');
    wrap.appendChild(el('<div class="eyebrow">eBay listing titles</div>'));
    wrap.appendChild(el('<p class="muted" style="font-size:13px;margin:0 2px 12px">Continue a saved draft, or prepare an individual listing. Prices are yours to set.</p>'));
    var list = el('<div class="list drafts"></div>');
    state.data.cards.filter(function(c){return !c.sold&&!Selling.listed(c);}).sort(function(a,b){return Number(!!(workspace.plans[b.sku]||{}).listingDraft)-Number(!!(workspace.plans[a.sku]||{}).listingDraft);}).forEach(function (c) {
      var saved=(workspace.plans[c.sku]||{}).listingDraft;
      var d = el('<div class="draft"><div class="t">' + esc(saved?saved.title:c.title) + "</div>" +
        '<div class="foot"><span class="len">' + ((workspace.plans[c.sku]||{}).listingDraft?'Saved draft · this device':c.title.length + '/80 chars') + "</span>" +
        '<button class="copybtn">'+(saved?'Continue draft':'Prepare listing')+'</button></div></div>');
      var btn = d.querySelector(".copybtn");
      btn.onclick = function () { openSingleDraft(c); };
      list.appendChild(d);
    });
    wrap.appendChild(list);
    return wrap;
  }


  // ---------- modal ----------
  // "Recent eBay comps" — the top matching listings saved by the weekly
  // comp run. Sold comps once eBay grants Marketplace Insights; asking today.
  function compsBox(c) {
    if (!c.comps || !c.comps.items || !c.comps.items.length) return "";
    var sold = c.comps.source === "sold";
    var rows = c.comps.items.map(function (it) {
      var inner = '<span class="ct">' + esc(it.t) + '</span><b class="tnum">' + money0(it.p) + "</b>";
      return it.u ? '<a class="comp" href="' + esc(it.u) + '" target="_blank" rel="noopener">' + inner + "</a>"
                  : '<span class="comp">' + inner + "</span>";
    }).join("");
    return '<div class="compsbox"><div class="lab">' +
      (sold ? "Saved eBay sales" : "Saved eBay listings") + "</div>" + rows +
      '<div class="cfoot">' + (sold ? "Real sold prices" : "Asking prices") + (c.comps.broad ? " from a broad search" : "") +
      (c.comps.as_of ? ", as of " + esc(savedDate(c.comps.as_of)) : "") + "." +
      (sold ? "" : " Asking prices are not sales.") + "</div></div>";
  }

  // How much to trust this card's number, from the comp tier that produced it.
  // Levels come from comps.get_comps' query ladder (see comps.py).
  var MATCH_TRUST = {
    exact:       ["good",  "Matched this exact card"],
    focused:     ["good",  "Matched this card (minus the card number, which sellers rarely list)"],
    focused_raw: ["weak",  "Matched ungraded copies of this card — a graded one is usually worth more"],
    broad:       ["weak",  "No listing of this exact card found — estimated from other cards of this player, so treat it as a ballpark"]
  };
  function trustNote(c) {
    // Entries still only on this phone haven't reached the price yet — the
    // value is set by the rebuild, so say where they are in that journey.
    var local = (c.my_sales_all || []).filter(function (s) { return s.local; }).length;
    if (local) {
      return '<div class="trust weak">⏳ ' + local + " comp" + (local === 1 ? "" : "s") +
        " added on this phone — save below and they set this card’s value in ~2 min</div>";
    }
    // A card-specific note outranks every generic line — including the green
    // "priced off real sold prices" one. It exists for the cases the basis
    // alone cannot describe honestly: PSA's only sale being a LOWER grade than
    // the card we own (CARD-0032), a single 20-month-old comp (CARD-0021), or
    // comps that are near-misses on the parallel (CARD-0018). Gold, not green:
    // the price is anchored to real data but the read is thin.
    if (c.basis_note) {
      return '<div class="trust weak">⚠ ' + esc(c.basis_note) + "</div>";
    }
    // A real sold price the owner recorded beats any asking comp — and since
    // build_web now prices the card off it, say so first.
    var mine = (c.my_sales || []).length;
    if (c.price_basis === "sold" && mine) {
      return '<div class="trust good">✓ Priced off ' + mine + " real sold price" +
        (mine === 1 ? "" : "s") + " you recorded for this card — the best data we have" +
        (mine === 1 ? " (add a couple more and it steadies out)" : "") + "</div>";
    }
    // PSA prices off their own recorded sales for this exact card AND grade —
    // better than anything our asking-comp ladder can reach, so it outranks
    // the match level.
    if (c.price_basis === "psa") {
      var slab = c.graded && c.grader && c.grade
        ? " in a " + esc((c.grader + " " + c.grade).toUpperCase()) + " holder" : "";
      return '<div class="trust good">✓ PSA’s own price for this card' + slab +
        " — from their recorded sales, not our eBay guess</div>";
    }
    var lv = (c.comps && c.comps.level) || "";
    var t = MATCH_TRUST[lv];
    var n = (c.market && c.market.count) || 0;
    if (!t) {
      return num(c.asking_price) > 0
        ? '<div class="trust weak">⚠ No eBay listings captured for this card — the price is hand-set, not measured.</div>' : "";
    }
    var thin = n && n < 5 ? " · only " + n + " listing" + (n === 1 ? "" : "s") + " to go on" : "";
    return '<div class="trust ' + t[0] + '">' + (t[0] === "good" ? "✓ " : "⚠ ") + t[1] + thin + "</div>";
  }

  function ebaySearchUrl(c, soldOnly) {
    return "https://www.ebay.com/sch/i.html?_nkw=" + encodeURIComponent(c.title) +
      (soldOnly ? "&LH_Sold=1&LH_Complete=1" : "&LH_BIN=1");
  }

  // Terapeak product research (eBay Seller Hub) pre-searched for this card —
  // Manual source lookup, not an automated or verified data import.
  // Start with a 90-day sold window; exact identity/date/accepted-price review
  // happens in the owner's authorized Seller Hub session.
  function terapeakUrl(q) {
    return "https://www.ebay.com/sh/research?marketplace=EBAY-US&tabName=SOLD&dayRange=90&keywords=" +
      encodeURIComponent(q);
  }


  // A ready-to-paste prompt for drafting the eBay listing in Claude chat.
  function listPrompt(c) {
    var d = [c.year, c.brand, c.set, c.player, c.card_number ? "#" + c.card_number : "",
             c.parallel, c.insert, c.graded ? (c.grader + " " + c.grade) : "",
             c.serial_run ? "/" + c.serial_run : "", c.team].filter(Boolean).join(" ");
    return "Help me create and post an eBay listing for this sports card.\n\n" +
      "Card: " + d + "\nSuggested title: " + c.title +
      (num(c.asking_price) > 0 ? "\nSaved reference value (not my listing price): " + money0(c.asking_price) : "") +
      "\n\nPlease give me an optimized 80-character title, eBay item specifics, and a short " +
      "description I can paste. Buy It Now with Best Offer only, no auctions. Verify exact sold comps and net profit, then remind me to add photos before publishing.";
  }

  // "What it's going for" box for the modal — the typical asking price, the
  // live range, our estimate, and (when the read is solid) the room up toward
  // typical. Honest about the ASKING-vs-SOLD gap eBay left us with.
  function marketBox(c) {
    var m = goingFor(c), ms = mySold(c);
    var soldRow = ms
      ? '<div class="mkrow up"><span>Real sold — comps you added</span><b class="tnum">~' + money(ms.median) +
        ' <small>· ' + ms.count + " tracked</small></b></div>"
      : "";
    if (!m) {
      // No comps captured. If the owner has tracked real sales, show those —
      // they're the truest read we have. Otherwise explain the gap (e.g. a
      // niche insert/auto the auto-pricer found zero matches for).
      if (ms) {
        return '<div class="compsbox market"><div class="lab">What it’s going for</div>' + soldRow +
          (num(c.asking_price) > 0
            ? '<div class="mkrow"><span>' + (c.sold ? "Was valued at" : "Saved value") +
              '</span><b class="tnum">' + money(num(c.asking_price)) + "</b></div>" : "") +
          '<div class="cfoot">Real sold prices you recorded in “My numbers” below — what other copies ' +
          "actually sold for, not what you got.</div></div>";
      }
      if (num(c.asking_price) <= 0) return "";
      return '<div class="compsbox nomarket"><div class="lab">What it’s going for</div>' +
        '<div class="addcostrow">No eBay comps captured for this exact card yet — the value here is hand-set.</div>' +
        '<div class="cfoot">Niche inserts/autos often return no match on the weekly auto-price run. ' +
        "Start with “Terapeak / Product Research” below to check actual sold comparisons — and record what it sold for in “My numbers” below.</div></div>";
    }
    var cur = num(c.asking_price);
    var prices = ((c.comps && c.comps.items) || []).map(function (it) { return num(it.p); })
      .filter(function (p) { return p > 0; });
    var range = prices.length >= 2
      ? money(Math.min.apply(null, prices)) + "–" + money(Math.max.apply(null, prices)) : "";
    var basisTxt = c.price_basis === "sold" ? "real eBay sold comps"
      : c.price_basis === "psa" ? "PSA’s own market estimate for this card at this grade"
      : c.price_basis === "est_sold" ? (c.basis_note ? "an estimate set by hand, explained above" : "estimated — typical asking, discounted toward real sold")
      : "active eBay listings";
    var rows =
      soldRow +
      '<div class="mkrow"><span>Usually going for</span><b class="tnum">~' + money(m.median) +
        (m.count ? ' <small>· ' + m.count + " listed</small>" : "") + "</b></div>" +
      (range ? '<div class="mkrow"><span>Saved asking range</span><b class="tnum">' + range + "</b></div>" : "") +
      '<div class="mkrow"><span>' + (c.sold ? "Was valued at" : "Saved value") +
        '</span><b class="tnum">' + money(cur) + "</b></div>" +
      (num(c.est_price) > 0 && num(c.est_price) !== cur
        ? '<div class="mkrow"><span>' +
          (c.est_basis === "psa" ? "PSA’s estimate was" : "Our comp estimate was") +
          '</span><b class="tnum">' + money(num(c.est_price)) + "</b></div>" : "");
    if (!c.sold && marketSolid(c, m)) {
      var pct = Math.round((m.median - cur) / cur * 100);
      rows += '<div class="mkrow up"><span>Room up to typical</span><b class="tnum">+' +
        money(m.median - cur) + " · " + pct + "%</b></div>";
    } else if (!c.sold && c.price_basis === "psa" && m.median > cur) {
      rows += '<div class="mkrow"><span>Sellers ask above this</span><b class="tnum">+' +
        Math.round((m.median - cur) / cur * 100) + "%</b></div>";
    }
    return '<div class="compsbox market"><div class="lab">What it’s going for</div>' + rows + trustNote(c) +
      '<div class="cfoot">Typical = eBay <b>asking</b> median. ' +
      (c.reviewed_price
        ? "Value uses the reviewed reported-sale median; older recorded comps remain as history."
        : (c.price_basis === "sold" && (c.my_sales || []).length)
        // priced off the owner's own recorded sales — don't nag about eBay
        // approval here, they already have better data than eBay would give us
        ? "This card’s value is your recorded sold prices, not our estimate."
        : c.price_basis === "psa"
        ? "This card’s value comes from the PSA app, not from these asking listings — " +
          "PSA reads real sales, so where the two disagree, trust PSA."
        : "This card’s value: " + basisTxt +
          ". Start with Terapeak / Product Research below for actual sold comparisons; eBay sold search is the fallback.") +
      "</div></div>";
  }

  function ownerListingBox(c) {
    var l = c.owner_listing;
    if (!l) return "";
    var paid = l.status === "sold_paid" && c.sold;
    var active = l.status === "listed" && c.listed && !c.sold;
    var label = paid ? "Your eBay sale · buyer paid" : active ? "Your eBay asking price" : "Previous eBay listing";
    var amount = paid ? l.sold_price : l.asking_price;
    var detail = paid ? "Gross sale; fees and shipping still need reconciliation. Payment confirmation is not payout settlement."
      : "Separate from the market estimate." + (l.confirmed_at ? " Last confirmed by email " + savedDate(l.confirmed_at) + "." : "");
    var validUrl = /^https:\/\/www\.ebay\.com\/itm\/[0-9]{12}$/.test(l.url || "");
    return '<div class="compsbox"><div class="lab">' + label + '</div>' +
      '<div class="val tnum">' + money(amount) + (active && l.best_offer ? " · Best Offer" : "") + '</div>' +
      '<div class="cfoot">' + esc(detail) + '</div>' +
      (validUrl ? '<a class="mbtn" href="' + esc(l.url) + '" target="_blank" rel="noopener">View eBay listing</a>' : "") + '</div>';
  }

  // "My numbers" — the owner's own data entry, right in the card popup: what
  // the card cost, and real prices it has sold for (look them up with the
  // Terapeak / Product Research first, then eBay sold search as fallback). Saves
  // instantly on this device; "Send to Claude" writes it into the sheet.
  function myNumbersBox(c) {
    var today = Selling.today();   // the owner's day: the UTC day is already tomorrow in the evening
    var sheetCost = num(c._csvCost) > 0;
    var sales = c.my_sales_all || [];
    var rows = sales.map(function (s, i) {
      return '<div class="myrow"><span class="tnum">' + money(s.p) + "</span>" +
        '<span class="myd">' + esc(savedDate(s.d)) + (s.n ? " · " + esc(s.n) : "") + "</span>" +
        (s.local ? '<button class="mydel" data-i="' + i + '" title="Remove">✕</button>'
                 : '<span class="myok" title="Saved in your sheet">✓ in sheet</span>') +
        "</div>";
    }).join("");
    var pend = pendingCount();
    var mineSold = myData.sold[c.sku];
    return '<div class="compsbox mydata"><div class="lab">Your numbers</div>' +
      compResearchLinks(c.title,ebaySearchUrl(c,true)) +
      '<div class="mdform"><label>What you paid ($)' +
        '<input type="number" inputmode="decimal" min="0" step="0.01" id="myCost" placeholder="e.g. 45" value="' +
        (num(c.cost) > 0 ? esc(num(c.cost)) : "") + '"' + (sheetCost ? " disabled" : "") + "></label>" +
        (sheetCost ? '<span class="myok">✓ in sheet</span>' : '<button class="mbtn sm" id="myCostSave">Save</button>') +
      "</div>" +
      // 1) what OTHERS got — a comp. Sets this card's value; you keep the card.
      '<div class="mysec">Prices other people got' +
        '<span class="myhint">Sets what this card is worth. You still own it.</span></div>' +
      '<div class="mdform"><label>Someone else sold one for ($)' +
        '<input type="number" inputmode="decimal" min="0" step="0.01" id="mySalePrice" placeholder="e.g. 120"></label>' +
        '<label>When<input type="date" id="mySaleDate" value="' + today + '"></label>' +
        '<button class="mbtn sm" id="mySaleAdd">Add comp</button>' +
      "</div>" +
      (rows ? '<div class="mylist">' + rows + "</div>" : "") +
      // 2) YOUR sale — retires the card into revenue.
      ((c.sold && !c.sold_local)
        ? '<div class="mysec sold">You sold this' + (c.sold_date ? " on " + esc(savedDate(c.sold_date)) : "") +
          " for " + money(num(c.sold_price)) +
          '<span class="myhint">It\u2019s out of your collection and counted in revenue.</span></div>'
        : (mineSold
            ? '<div class="mysec sold">Marked sold for ' + money(num(mineSold.p)) +
              (mineSold.d ? " on " + esc(savedDate(mineSold.d)) : "") +
              '<span class="myhint">Already out of your collection on this phone. ' +
              'Save below so every device sees it (~2 min). ' +
              '<a href="#" id="myUnsell">undo</a></span></div>'
            : '<div class="mysec mine">Did you sell this card?' +
              '<span class="myhint">Moves it out of your collection and into revenue.</span></div>' +
              '<div class="mdform"><label>I sold it for ($)' +
                '<input type="number" inputmode="decimal" min="0" step="0.01" id="myMinePrice" placeholder="what you got"></label>' +
                '<label>When<input type="date" id="myMineDate" value="' + today + '"></label>' +
                '<button class="mbtn sm warn" id="myMineAdd">Mark sold</button>' +
              "</div>")) +
      syncSection(pend) +
      '<div class="cfoot">Tap a lookup button above — Terapeak (in your eBay Seller Hub, free) shows real ' +
      "sold prices — then type what you see. Everything saves on this phone instantly" +
      (ghToken() ? "; “Save to my sheet” backs it up to every device." : "; sending backs it up to every device.") +
      " A sold price you record becomes this card’s value on the next rebuild (~2 min after saving)." +
      "</div></div>";
  }

  // The backup row of the My-numbers box. With one-tap save ON: a direct
  // 💾 save button. Without: the Send-to-Claude button + a setup link that
  // reveals the paste-your-GitHub-key form.
  function syncSection(pend) {
    var n = pend === 1 ? "1 entry" : pend + " entries";
    if (ghToken()) {
      // everything on this phone is already in the sheet (it just hasn't been
      // baked into data.json yet, which takes the site a couple of minutes)
      var saved = pend > 0 && myData.synced && myData.synced >= (myData.touched || 0);
      return (saved
        ? '<div class="mdsync mdsaved">Saved to your sheet. Every device picks it up in about 2 minutes. ' +
          '<a href="#" id="myGhAgain">Save again</a></div>'
        : (pend ? '<div class="mdsync"><button class="mbtn prime" id="myGhSave" type="button">Save ' + n +
                  " to my sheet</button></div>" : "")) +
        '<div class="mdsetup">One-tap save is on. <a href="#" id="ghTokenDrop">Turn it off</a></div>';
    }
    return (pend ? '<div class="mdsync"><button class="mbtn" id="mySync" type="button">Send ' + n +
                   " to Claude to save them</button></div>" : "") +
      '<div class="mdsetup"><a href="#" id="mdSetup">Set up one-tap save</a> to skip the Claude step.</div>' +
      '<div class="mdtoken" id="mdTokenForm" hidden><label>GitHub key' +
        '<input type="password" id="ghTokenInput" placeholder="github_pat_…" autocomplete="off"></label>' +
        '<button class="mbtn sm" id="ghTokenSave">Turn on</button>' +
        '<div class="cfoot">One-time setup — ask Claude for the 2-minute walkthrough. ' +
        "The key stays on this phone only (never in the sheet or the app).</div></div>";
  }

  function wireMyNumbers(m, c) {
    // A number typed into a box but never "Save"d/"Add"ed is invisible to the
    // sync — fold anything sitting in the boxes in first, so tapping save
    // means what the owner thinks it means.
    function flushTyped() {
      var costEl = m.querySelector("#myCost");
      if (costEl && !costEl.disabled) {
        var cv = num(costEl.value);
        if (cv > 0 && cv !== num(myData.costs[c.sku])) {
          myData.costs[c.sku] = Math.round(cv * 100) / 100;
          touchMyData();
        }
      }
      var mineEl = m.querySelector("#myMinePrice");
      var mv = mineEl ? num(mineEl.value) : 0;
      if (mv > 0) {
        var mdEl = m.querySelector("#myMineDate");
        myData.sold[c.sku] = { d: (mdEl && mdEl.value) || "", p: Math.round(mv * 100) / 100 };
        touchMyData();
      }
      var priceEl = m.querySelector("#mySalePrice");
      var pv = priceEl ? num(priceEl.value) : 0;
      if (pv > 0) {
        var dateEl = m.querySelector("#mySaleDate");
        var d = (dateEl && dateEl.value) || "";
        var p = Math.round(pv * 100) / 100;
        var have = (myData.sales[c.sku] = myData.sales[c.sku] || []);
        var dup = have.some(function (x) { return (x.d || "") === d && num(x.p) === p; });
        if (!dup) { have.push({ d: d, p: p }); touchMyData(); }
        priceEl.value = "";
      }
      recalcMyData();
    }
    // leaving the cost box also banks it — no lost typing if Save is missed
    var costBox = m.querySelector("#myCost");
    if (costBox && !costBox.disabled) costBox.onchange = flushTyped;
    // the money headline's "＋ add" jumps down to the cost field and focuses it
    var mhAdd = m.querySelector("#mhAddCost");
    if (mhAdd) mhAdd.onclick = function () {
      var input = m.querySelector("#myCost");
      if (!input) return;
      input.scrollIntoView({ block: "center" });
      input.focus();
    };
    var costSave = m.querySelector("#myCostSave");
    if (costSave) costSave.onclick = function () {
      var v = num(m.querySelector("#myCost").value);
      if (v > 0) myData.costs[c.sku] = Math.round(v * 100) / 100;
      else delete myData.costs[c.sku];
      touchMyData();
      refreshAfterMyData(c);
    };
    // "I sold it" — retires the card. Confirm, because it changes what the
    // collection is, not just what a number says.
    var mineAdd = m.querySelector("#myMineAdd");
    if (mineAdd) mineAdd.onclick = function () {
      var p = num(m.querySelector("#myMinePrice").value);
      if (p <= 0) { flashBtn(mineAdd, "How much?"); return; }
      if (!window.confirm("Mark this as SOLD for " + money(p) +
          "?\n\nIt leaves your collection value and moves into revenue.")) return;
      myData.sold[c.sku] = { d: m.querySelector("#myMineDate").value || "",
                             p: Math.round(p * 100) / 100 };
      touchMyData();
      refreshAfterMyData(c);
    };
    var unsell = m.querySelector("#myUnsell");
    if (unsell) unsell.onclick = function (e) {
      e.preventDefault();
      delete myData.sold[c.sku];
      touchMyData();
      refreshAfterMyData(c);
    };
    var add = m.querySelector("#mySaleAdd");
    if (add) add.onclick = function () {
      var p = num(m.querySelector("#mySalePrice").value);
      if (p <= 0) { flashBtn(add, "Price?"); return; }
      (myData.sales[c.sku] = myData.sales[c.sku] || []).push({
        d: m.querySelector("#mySaleDate").value || "", p: Math.round(p * 100) / 100 });
      touchMyData();
      refreshAfterMyData(c);
    };
    m.querySelectorAll(".mydel").forEach(function (b) {
      b.onclick = function () {
        var s = (c.my_sales_all || [])[Number(b.getAttribute("data-i"))];
        if (!s) return;
        var arr = (myData.sales[c.sku] || []).filter(function (x) {
          return !((x.d || "") === (s.d || "") && x.p === s.p);
        });
        if (arr.length) myData.sales[c.sku] = arr; else delete myData.sales[c.sku];
        touchMyData();
        refreshAfterMyData(c);
      };
    });
    var sync = m.querySelector("#mySync");
    if (sync) sync.onclick = function () {
      flushTyped();
      var q = syncMessage();
      copyText(q);
      window.open("https://claude.ai/new?q=" + encodeURIComponent(q), "_blank", "noopener");
      flashBtn(sync, "Copied. Paste it in Claude if it isn’t filled in.");
    };
    // one-tap GitHub save + its setup form
    var ghBtn = m.querySelector("#myGhSave");
    if (ghBtn) ghBtn.onclick = function () {
      var label = ghBtn.innerHTML;   // grab the REAL label before overwriting it
      flushTyped();
      ghBtn.disabled = true;
      ghBtn.textContent = "Saving…";
      ghSaveMyNumbers(function (err) {
        ghBtn.disabled = false;
        ghBtn.innerHTML = label;     // never leave it stuck reading "Saving…"
        if (err) flashBtn(ghBtn, "Couldn’t save. Check the key, or ask Claude.");
        else refreshAfterMyData(c);  // repaints the box as "✓ Saved to your sheet"
      });
    };
    var ghAgain = m.querySelector("#myGhAgain");
    if (ghAgain) ghAgain.onclick = function (e) {
      e.preventDefault();
      flushTyped();
      touchMyData();
      refreshAfterMyData(c);
    };
    var setup = m.querySelector("#mdSetup");
    if (setup) setup.onclick = function (e) {
      e.preventDefault();
      var f = m.querySelector("#mdTokenForm");
      f.hidden = !f.hidden;
      if (!f.hidden) f.querySelector("input").focus();
    };
    var tokSave = m.querySelector("#ghTokenSave");
    if (tokSave) tokSave.onclick = function () {
      var v = (m.querySelector("#ghTokenInput").value || "").trim();
      if (!v) { flashBtn(tokSave, "Paste it first"); return; }
      try { localStorage.setItem(GHTOKEN_KEY, v); } catch (e) {}
      refreshAfterMyData(c);
    };
    var tokDrop = m.querySelector("#ghTokenDrop");
    if (tokDrop) tokDrop.onclick = function (e) {
      e.preventDefault();
      try { localStorage.removeItem(GHTOKEN_KEY); } catch (err) {}
      refreshAfterMyData(c);
    };
  }

  // after any My-numbers edit: re-merge, repaint the view behind the popup
  // (profit tiles, Sales Map chips), and repaint the popup itself.
  function refreshAfterMyData(c) {
    recalcMyData();
    render();
    openModal(c);
  }

  function closeModal() {
    if(dialogClosing)return;
    var wasOpen=document.getElementById("modalWrap").classList.contains("open");
    // Keep the backdrop until Back completes so a quick second tap cannot
    // open another card that the pending popstate would immediately dismiss.
    if(wasOpen&&history.state&&history.state.cvDialog){dialogClosing=true;history.back();return;}
    dismissDialog();
    if(history.replaceState)history.replaceState(null,"","#tab="+state.tab);
  }

  function openFromHash(hash) {
    var m = (typeof hash==='string'?hash:location.hash).match(/^#sku=(.+)$/);
    if (!m || !state.data) return;
    var sku;try{sku=decodeURIComponent(m[1]);}catch(e){return;}
    var card = state.data.cards.filter(function (c) { return c.sku === sku; })[0];
    if (card) openModal(card);
  }

  // ---------- boot ----------
  // A shipped fix is worthless if the phone keeps serving the old build. The
  // service worker is network-first for data.json, so even a stale shell gets
  // the fresh file — and the version baked into it tells us the running app.js
  // is behind. One tap clears this app’s versioned caches and drops its old worker
  // and reloads, which is the thing that actually works on an installed iOS
  // PWA (a plain reload often doesn't).
  function updateBanner(want) {
    var bar = el('<div class="updbar" role="button" tabindex="0">' +
      "New version ready (" + esc(want) + "). Tap to load it." +
      '<span class="updsub">You’re on ' + APP_VERSION + "</span></div>");
    function go() {
      bar.textContent = "Updating…";
      var jobs = [];
      if (window.caches && caches.keys) {
        jobs.push(caches.keys().then(function (ks) {
          return Promise.all(ks.filter(function (k) { return /^card-vault-v\d+$/.test(k); }).map(function (k) { return caches.delete(k); }));
        }));
      }
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
          return Promise.all(rs.filter(function(r){return r.scope === new URL("./", location.href).href;}).map(function (r) { return r.unregister(); }));
        }));
      }
      Promise.all(jobs).catch(function () {}).then(function () {
        location.replace(location.pathname + "?u=" + Date.now() + location.hash);
      });
    }
    bar.onclick = go;
    bar.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") go(); };
    document.body.appendChild(bar);
    // Sit clear of the tab bar, whose height varies (it wraps to two rows on
    // narrow phones and becomes a side rail on desktop) — measure, don't guess.
    function place() {
      var nav = document.querySelector(".nav");
      // offsetHeight already includes the nav's safe-area padding — adding
      // env() again would float the bar a home-indicator's height too high.
      var h = nav && window.innerWidth < 1000 ? nav.offsetHeight : 0;
      bar.style.bottom = (h + 12) + "px";
    }
    place();
    window.addEventListener("resize", place);
  }

  function checkVersion(shipped) {
    if (shipped && shipped !== APP_VERSION && !document.querySelector(".updbar")) {
      updateBanner(shipped);
    }
  }

  // The tab bar's height isn't knowable from CSS: 7 tabs in a 4-wide grid wrap
  // to two rows on a phone, one row on a wide screen, and it carries the home
  // indicator inset. Publish the real height so the page can reserve exactly
  // that much room underneath.
  function measureNav() {
    var root=document.documentElement;
    var mode=preferredLayout(root.dataset.duo);
    var next=screenLayout(window.innerWidth, mode);
    syncLayoutLabels(mode);
    if(root.dataset.split!==next)root.dataset.split=next;
    var bar=document.getElementById("masthead");
    if(bar)root.style.setProperty("--cv-top",Math.ceil(bar.getBoundingClientRect().height)+"px");
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var pos = getComputedStyle(nav).position;
    var overlaysBottom = pos === "sticky" || (pos === "fixed" && window.innerWidth < 1000);   // fixed = the desktop side rail
    document.documentElement.style.setProperty("--navh", (overlaysBottom ? nav.offsetHeight : 0) + "px");
  }

  function boot(data) {
    data.generated = buildStamp(data.generated);
    state.data = data;
    recalcMyData();               // merge this device's costs + sold entries
    var root=document.documentElement, mode="auto";
    try { mode=localStorage.getItem("cv-duo-layout")||"auto"; } catch(e){}
    root.dataset.duo=preferredLayout(mode);
    shell();
    measureNav();
    if(window.ResizeObserver)new ResizeObserver(measureNav).observe(document.getElementById("masthead"));
    var initialHash=location.hash;
    try{var prefs=JSON.parse(localStorage.getItem("cv-view-v60")||"{}");["sort","inventoryStatus","inventorySport","inventoryType","inventoryTier"].forEach(function(k){if(typeof prefs[k]==="string")state[k]=prefs[k];});if((prefs.v===64||prefs.v===72)&&(prefs.inventoryLayout==="list"||prefs.inventoryLayout==="grid"))state.inventoryLayout=prefs.inventoryLayout;if(Movement.PERIODS.some(function(p){return p.key===prefs.valuePeriod;}))state.valuePeriod=prefs.valuePeriod;if(['all','up','down','flat','unavailable'].indexOf(prefs.inventoryMovement)>=0)state.inventoryMovement=prefs.inventoryMovement;if(['All','Cards','Merch'].indexOf(prefs.bucket)>=0)state.bucket=prefs.bucket;state.inventoryFilters=!!prefs.inventoryFilters;}catch(e){}
    if(!SORTS.some(function(s){return s[0]===state.sort;}))state.sort="val-desc";
    
    if(!initialHash) journey.positions.today=0;
    if(typeof journey.q==='string')state.q=journey.q;
    if(state.q && journey.player===state.q){
      caseFilter.player=journey.player;
      var filters=journey.playerFilters;
      if(filters&&filters.player===state.q){
        ["view","team","year","set","grade"].forEach(function(k){
          if(typeof filters[k]==="string")caseFilter[k]=filters[k];
        });
      }
      caseSelect(journey.playerSKU);
      exhibitSelection=journey.originSKU||'';
      exhibitMode='player';
    }
    if(['offers','plan','lots','listings','drafts'].indexOf(journey.sellMode)>=0)state.sellMode=journey.sellMode;
    if(typeof journey.planFilter==='string')state.planFilter=journey.planFilter;
    state.sellSearch=typeof journey.sellSearch==='string'?journey.sellSearch:'';
    var wanted=initialHash.match(/^#tab=(today|sell|collection|radar|buy|targets|value|about)$/);
    var cardRoute=initialHash.indexOf('#sku=')===0;
    var baseTab=cardRoute&&['today','sell','collection','radar','value'].indexOf(journey.tab)>=0?journey.tab:cardRoute?'collection':'today';
    restoringView=true;setTab(wanted?wanted[1]:baseTab);
    measureNav();
    window.addEventListener("resize", measureNav);
    window.addEventListener("orientationchange", measureNav);
    openFromHash(initialHash);    // shared card link keeps a real parent for Back
    window.addEventListener("popstate",goBack);
    window.addEventListener("pagehide",rememberView);
    window.addEventListener("hashchange", function(){var t=location.hash.match(/^#tab=(today|sell|collection|radar|buy|targets|value|about)$/);if(t){if(t[1]!==state.tab)setTab(t[1]);}else openFromHash();});
    checkVersion(data.app_version);
    // A phone app is resumed far more often than cold-started, and a ship that
    // lands while it sits in the background would otherwise go unnoticed until
    // the next full launch. Re-check whenever it comes back to the foreground.
    document.addEventListener("visibilitychange", function () {
      if (document.hidden || document.querySelector(".updbar")) return;
      fetch("./data.json?v=" + Date.now())
        .then(function (r) { return r.json(); })
        .then(function (d) { checkVersion(d && d.app_version); })
        .catch(function () {});
    });
  }

  // Always set the theme explicitly, so a host page that pre-sets data-theme
  // cannot override the owner’s choice. Dark unless they picked ivory.
  (function () { var t = ""; try { t = localStorage.getItem(THEME_KEY) || ""; } catch (e) {} document.documentElement.setAttribute("data-theme", t === "light" ? "light" : "dark"); })();

  if (window.__CARD_DATA__) {
    boot(window.__CARD_DATA__);
  } else {
    fetch("./data.json?v=" + Date.now()).then(function (r) { return r.json(); }).then(boot).catch(function () {
      document.body.innerHTML = '<main style="padding:40px;text-align:center;color:#c9bda2">Could not load your collection data. Check your connection and reopen the app.</main>';
    });
  }

  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("./sw.js").catch(function () {}); });
  }
})();
