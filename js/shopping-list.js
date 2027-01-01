/* Store Run shared shopping list: the standing list you and your household shop from.
 *
 * An item: { id, name, qty, note, store, section, week, addedBy, addedAt, got }
 *   week is the title of the weekly list it was sent from, or "" when added by hand.
 *   got is null, or { by: "<first name>", at: <ms> } once someone ticks it.
 *
 * Pure logic, no page access, no network: it runs in the browser and in Node, which is
 * how tests/shopping-list.test.js exercises it. Plain ES5 to match index.html.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) { module.exports = factory(); }
  else { root.StoreRunShopping = factory(); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* "  Whole   Milk " and "whole milk" are the same item; "milk" is not. */
  function sameKey(name) {
    return String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function makeItem(fields, who, now) {
    return {
      id: fields.id || newId(),
      name: String(fields.name || "").trim(),
      qty: String(fields.qty || "").trim(),
      note: String(fields.note || "").trim(),
      store: String(fields.store || ""),
      section: String(fields.section || "OTHER"),
      week: String(fields.week || "").trim(),
      addedBy: who || "",
      addedAt: now || Date.now(),
      got: null
    };
  }

  /* Which of `incoming` to add to `list`. An incoming item is left out when the list
     already has an unticked item with the same name at the same store, so sending the
     week's list twice, or after someone added "Whole milk" by hand, never doubles it.
     Returns { add: [items], skipped: [names] }. */
  function planMerge(list, incoming) {
    var have = {};
    (list || []).forEach(function (i) { if (!i.got) have[i.store + "|" + sameKey(i.name)] = true; });
    var add = [], skipped = [];
    (incoming || []).forEach(function (i) {
      var k = i.store + "|" + sameKey(i.name);
      if (have[k]) { skipped.push(i.name); return; }
      have[k] = true;
      add.push(i);
    });
    return { add: add, skipped: skipped };
  }

  /* Copies of the unticked items on `list` that `incoming` asks for again, renamed to
     `week`: something left over from last week that this week also needs belongs to this
     week now. Items already under that name are left out. */
  function retag(list, incoming, week) {
    var want = {};
    (incoming || []).forEach(function (i) { want[i.store + "|" + sameKey(i.name)] = true; });
    return (list || []).filter(function (i) {
      return !i.got && (i.week || "") !== week && want[i.store + "|" + sameKey(i.name)];
    }).map(function (i) {
      var copy = JSON.parse(JSON.stringify(i));
      copy.week = week;
      return copy;
    });
  }

  /* The weekly lists still being shopped for, oldest first (by the newest
     item from each, since retag can give an old item a new week). Once everything
     is ticked, the ones the ticked items came from. */
  function weeksOn(list) {
    var need = (list || []).filter(function (i) { return !i.got; });
    var latest = {};
    (need.length ? need : (list || [])).forEach(function (i) {
      if (i.week && !(latest[i.week] >= i.addedAt)) latest[i.week] = i.addedAt;
    });
    return Object.keys(latest).sort(function (a, b) { return latest[a] - latest[b]; });
  }

  /* Store order: the library's own order first, then any other store an item names. */
  function storesFor(list, storeOrder) {
    var out = (storeOrder || []).slice();
    (list || []).forEach(function (i) { if (i.store && out.indexOf(i.store) === -1) out.push(i.store); });
    return out;
  }

  /* The key a remembered spot is saved under: the store plus the item's name. */
  function rankKey(store, name) { return store + "|" + sameKey(name); }

  /* One store's items in walking order. By default: aisle by aisle (that store's section
     order from routing.json, else the general section list), A to Z within an aisle.
     ranks ({rankKey: number}) are spots someone set by dragging; they win. An item nobody
     has placed goes in just after the last placed item from the same or an earlier aisle. */
  function sortStore(items, store, routing, ranks) {
    routing = routing || {};
    ranks = ranks || {};
    var order = (routing.sectionOrderByStore && routing.sectionOrderByStore[store]) || routing.sections || [];
    var all = routing.sections || [];
    function idx(sec) {
      var i = order.indexOf(sec);
      if (i !== -1) return i;
      var j = all.indexOf(sec);
      return order.length + (j === -1 ? all.length : j);
    }
    var byAisle = items.slice().sort(function (a, b) {
      return (idx(a.section) - idx(b.section)) ||
        a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    });
    function rankOf(i) { var r = ranks[rankKey(store, i.name)]; return typeof r === "number" ? r : null; }
    if (!byAisle.some(function (i) { return rankOf(i) !== null; })) return byAisle;
    var placed = byAisle.filter(function (i) { return rankOf(i) !== null; });
    var keyed = byAisle.map(function (it, n) {
      var r = rankOf(it);
      if (r !== null) return { it: it, k: r, n: n };
      var before = placed.filter(function (p) { return idx(p.section) <= idx(it.section); })
        .map(rankOf).sort(function (x, y) { return x - y; });
      return { it: it, k: before.length ? before[before.length - 1] + 0.5 : -0.5, n: n };
    });
    return keyed.sort(function (a, b) { return (a.k - b.k) || (a.n - b.n); }).map(function (x) { return x.it; });
  }

  /* After someone reorders a store: remember every item's spot there, 0, 1, 2… */
  function ranksFor(store, itemsInOrder) {
    var out = {};
    itemsInOrder.forEach(function (i, n) { out[rankKey(store, i.name)] = n; });
    return out;
  }

  /* [{ store, need: [items], got: [items] }] in store order, every store listed. */
  function group(list, storeOrder, routing, ranks) {
    return storesFor(list, storeOrder).map(function (store) {
      var xs = sortStore((list || []).filter(function (i) { return i.store === store; }), store, routing, ranks);
      return {
        store: store,
        need: xs.filter(function (i) { return !i.got; }),
        got: xs.filter(function (i) { return !!i.got; })
      };
    });
  }

  /* The Google Keep paste (data/keep-format.md): every store on its own ----LINE----, then
     the items still to get, one per line, no blank lines. */
  function keepText(list, storeOrder, routing, ranks) {
    var lines = [];
    group(list, storeOrder, routing, ranks).forEach(function (g) {
      lines.push("----" + g.store.toUpperCase() + "----");
      g.need.forEach(function (i) { lines.push(i.qty ? i.name + " (" + i.qty + ")" : i.name); });
    });
    return lines.join("\n");
  }

  return {
    sameKey: sameKey,
    makeItem: makeItem,
    planMerge: planMerge,
    retag: retag,
    weeksOn: weeksOn,
    storesFor: storesFor,
    sortStore: sortStore,
    rankKey: rankKey,
    ranksFor: ranksFor,
    group: group,
    keepText: keepText
  };
});
