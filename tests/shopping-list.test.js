/* Tests for js/shopping-list.js.
 *
 * Run in a terminal:   node tests/shopping-list.test.js
 */
(function (root) {
  "use strict";

  var S = (typeof module === "object" && module.exports && typeof require === "function")
    ? require("../js/shopping-list.js") : root.StoreRunShopping;

  var results = [];
  function eq(name, actual, expected) {
    var a = JSON.stringify(actual), e = JSON.stringify(expected);
    results.push({ name: name, ok: a === e, detail: a === e ? "" : "expected " + e + " but got " + a });
  }

  var ROUTING = {
    storeOrder: ["Lidl", "Trader Joe's", "Aldi"],
    sections: ["PRODUCE", "MEAT & SEAFOOD", "DAIRY & EGGS", "HOUSEHOLD", "OTHER"],
    sectionOrderByStore: { "Lidl": ["MEAT & SEAFOOD", "PRODUCE"] }
  };
  function it(name, store, section, extra) {
    var x = S.makeItem({ name: name, store: store, section: section }, "Richard", 1);
    x.id = name;
    for (var k in extra || {}) x[k] = extra[k];
    return x;
  }

  /* makeItem */
  var m = S.makeItem({ name: "  Bananas ", qty: "1 bunch", store: "Aldi" }, "Michele", 5);
  eq("makeItem trims the name", m.name, "Bananas");
  eq("makeItem starts unticked", m.got, null);
  eq("makeItem defaults the section", m.section, "OTHER");
  eq("makeItem records who added it", m.addedBy, "Michele");

  /* planMerge */
  var list = [it("Whole milk", "Aldi", "DAIRY & EGGS"), it("Eggs", "Aldi", "DAIRY & EGGS", { got: { by: "M", at: 1 } })];
  var plan = S.planMerge(list, [it("whole  milk", "Aldi", "DAIRY & EGGS"), it("Eggs", "Aldi", "DAIRY & EGGS"), it("Whole milk", "Lidl", "DAIRY & EGGS")]);
  eq("planMerge skips an unticked item already on the list", plan.skipped, ["whole  milk"]);
  eq("planMerge adds again an item that was already ticked, and the same name at another store", plan.add.map(function (i) { return i.store + ":" + i.name; }), ["Aldi:Eggs", "Lidl:Whole milk"]);
  eq("planMerge doesn't double within one send", S.planMerge([], [it("Kale", "Aldi"), it("kale", "Aldi")]).add.length, 1);
  eq("planMerge treats milk and whole milk as different", S.planMerge([it("Milk", "Aldi")], [it("Whole milk", "Aldi")]).add.length, 1);

  /* the week a list came from */
  eq("makeItem keeps the week's name", S.makeItem({ name: "Kale", week: " Week of Jan 4, 2027 " }).week, "Week of Jan 4, 2027");
  var old = it("Milk", "Aldi", "DAIRY & EGGS", { week: "Week 1", addedAt: 1 });
  var gone = it("Rice", "Aldi", "OTHER", { week: "Week 1", addedAt: 1, got: { by: "R", at: 2 } });
  var fresh = it("Kale", "Aldi", "PRODUCE", { week: "Week 2", addedAt: 9 });
  eq("weeksOn names each week once, oldest first, and ignores items added by hand",
    S.weeksOn([fresh, old, it("Soap", "Aldi", "HOUSEHOLD")]), ["Week 1", "Week 2"]);
  eq("weeksOn puts the new week last even when it took over an old item",
    S.weeksOn([it("Milk", "Aldi", "OTHER", { week: "Week 2", addedAt: 1 }), it("Oats", "Aldi", "OTHER", { week: "Week 1", addedAt: 2 }), fresh]), ["Week 1", "Week 2"]);
  eq("weeksOn drops a week once all of it is ticked", S.weeksOn([fresh, gone]), ["Week 2"]);
  eq("weeksOn still names the week when everything is ticked", S.weeksOn([gone]), ["Week 1"]);
  eq("retag moves only unticked items the new week also needs",
    S.retag([old, gone, fresh], [it("milk", "Aldi"), it("Rice", "Aldi"), it("Kale", "Aldi")], "Week 2").map(function (i) { return i.name + ":" + i.week; }), ["Milk:Week 2"]);
  eq("retag doesn't change the original", old.week, "Week 1");

  /* storesFor / sortStore / group */
  eq("storesFor keeps the library order and adds unknown stores at the end",
    S.storesFor([it("Kale", "Whole Foods")], ROUTING.storeOrder), ["Lidl", "Trader Joe's", "Aldi", "Whole Foods"]);
  var lidl = [it("Zucchini", "Lidl", "PRODUCE"), it("Apples", "Lidl", "PRODUCE"), it("Chuck roast", "Lidl", "MEAT & SEAFOOD"), it("Soap", "Lidl", "HOUSEHOLD")];
  eq("sortStore follows the store's aisle order, then the general list, A to Z within an aisle",
    S.sortStore(lidl, "Lidl", ROUTING).map(function (i) { return i.name; }), ["Chuck roast", "Apples", "Zucchini", "Soap"]);
  eq("sortStore uses the general section list for a store without its own",
    S.sortStore([it("Soap", "Aldi", "HOUSEHOLD"), it("Pears", "Aldi", "PRODUCE")], "Aldi", ROUTING).map(function (i) { return i.name; }), ["Pears", "Soap"]);
  var g = S.group([it("Pears", "Aldi", "PRODUCE"), it("Eggs", "Aldi", "DAIRY & EGGS", { got: { by: "R", at: 2 } })], ROUTING.storeOrder, ROUTING);
  eq("group lists every store", g.map(function (x) { return x.store; }), ["Lidl", "Trader Joe's", "Aldi"]);
  eq("group splits to-get and got", [g[2].need.length, g[2].got.length], [1, 1]);

  /* remembered spots */
  var tj = [it("Bananas", "TJ", "PRODUCE"), it("Apples", "TJ", "PRODUCE"), it("Milk", "TJ", "DAIRY & EGGS"), it("Soap", "TJ", "HOUSEHOLD")];
  var names = function (xs) { return xs.map(function (i) { return i.name; }); };
  var ranks = S.ranksFor("TJ", [tj[2], tj[0], tj[1]]);   /* Milk, Bananas, Apples */
  eq("sortStore puts remembered spots first and unplaced items after the last placed one from their aisle",
    names(S.sortStore(tj, "TJ", ROUTING, ranks)), ["Milk", "Bananas", "Apples", "Soap"]);
  var later = [it("Kiwi", "TJ", "PRODUCE"), it("Bananas", "TJ", "PRODUCE"), it("Milk", "TJ", "DAIRY & EGGS")];
  eq("an item that comes back on a later list returns to its spot; a new produce item sits after the last placed produce",
    names(S.sortStore(later, "TJ", ROUTING, ranks)), ["Milk", "Bananas", "Kiwi"]);
  eq("spots are per store", names(S.sortStore([it("Milk", "Aldi", "DAIRY & EGGS"), it("Apples", "Aldi", "PRODUCE")], "Aldi", ROUTING, ranks)), ["Apples", "Milk"]);
  eq("rank keys ignore case and spacing", S.rankKey("TJ", " Whole  Milk"), "TJ|whole milk");

  /* keepText */
  eq("keepText lists every store and only items still to get",
    S.keepText([it("Pears", "Aldi", "PRODUCE", { qty: "4" }), it("Eggs", "Aldi", "DAIRY & EGGS", { got: { by: "R", at: 2 } })], ROUTING.storeOrder, ROUTING),
    "----LIDL----\n----TRADER JOE'S----\n----ALDI----\nPears (4)");

  /* ---- report ---- */
  var failed = results.filter(function (r) { return !r.ok; });
  var report = {
    results: results, passed: results.length - failed.length, failed: failed.length,
    text: function () {
      return results.map(function (r) { return (r.ok ? "PASS " : "FAIL ") + r.name + (r.detail ? "\n    " + r.detail : ""); }).join("\n") +
        "\n\n" + (results.length - failed.length) + " passed, " + failed.length + " failed";
    }
  };
  if (typeof module === "object" && module.exports) {
    if (require.main === module) { console.log(report.text()); process.exit(failed.length ? 1 : 0); }
    module.exports = report;
  } else { root.StoreRunTestReport = report; }
})(typeof self !== "undefined" ? self : this);
