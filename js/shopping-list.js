/* Store Run shared shopping list: the standing list you and your household shop from.
 *
 * An item: { id, name, qty, note, store, section, addedBy, addedAt, got }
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

  /* Store order: the library's own order first, then any other store an item names. */
  function storesFor(list, storeOrder) {
    var out = (storeOrder || []).slice();
    (list || []).forEach(function (i) { if (i.store && out.indexOf(i.store) === -1) out.push(i.store); });
    return out;
  }

  /* One store's items in walking order: aisle by aisle (that store's section order from
     routing.json, else the general section list), A to Z within an aisle. */
  function sortStore(items, store, routing) {
    routing = routing || {};
    var order = (routing.sectionOrderByStore && routing.sectionOrderByStore[store]) || routing.sections || [];
    var all = routing.sections || [];
    function idx(sec) {
      var i = order.indexOf(sec);
      if (i !== -1) return i;
      var j = all.indexOf(sec);
      return order.length + (j === -1 ? all.length : j);
    }
    return items.slice().sort(function (a, b) {
      return (idx(a.section) - idx(b.section)) ||
        a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    });
  }

  /* [{ store, need: [items], got: [items] }] in store order, every store listed. */
  function group(list, storeOrder, routing) {
    return storesFor(list, storeOrder).map(function (store) {
      var xs = sortStore((list || []).filter(function (i) { return i.store === store; }), store, routing);
      return {
        store: store,
        need: xs.filter(function (i) { return !i.got; }),
        got: xs.filter(function (i) { return !!i.got; })
      };
    });
  }

  /* The Google Keep paste (data/keep-format.md): every store on its own ----LINE----, then
     the items still to get, one per line, no blank lines. */
  function keepText(list, storeOrder, routing) {
    var lines = [];
    group(list, storeOrder, routing).forEach(function (g) {
      lines.push("----" + g.store.toUpperCase() + "----");
      g.need.forEach(function (i) { lines.push(i.qty ? i.name + " (" + i.qty + ")" : i.name); });
    });
    return lines.join("\n");
  }

  return {
    sameKey: sameKey,
    makeItem: makeItem,
    planMerge: planMerge,
    storesFor: storesFor,
    sortStore: sortStore,
    group: group,
    keepText: keepText
  };
});
