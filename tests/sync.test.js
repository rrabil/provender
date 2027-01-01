/* Tests for how js/sync.js signs in (full page or popup).
 *
 * Run in a terminal:   node tests/sync.test.js
 */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var src = fs.readFileSync(path.join(__dirname, "../js/sync.js"), "utf8");

var ANDROID = "Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile";
var IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)";

function run(o) {
  var calls = [], errors = [];
  var auth = {
    getRedirectResult: function () { return o.redirectError ? Promise.reject(new Error("x")) : Promise.resolve(null); },
    onAuthStateChanged: function () {},
    signInWithPopup: function () {
      calls.push("popup");
      return o.popupError ? Promise.reject({ code: o.popupError }) : Promise.resolve();
    },
    signInWithRedirect: function () { calls.push("redirect"); return Promise.resolve(); }
  };
  var authFn = function () { return auth; };
  authFn.GoogleAuthProvider = function () {};
  var win = {
    STORERUN_FIREBASE: { apiKey: "k", authDomain: o.authDomain || "auth.getprovender.app" },
    matchMedia: function () { return { matches: !!o.installed }; }
  };
  var ctx = {
    window: win, navigator: { userAgent: o.ua }, location: { hostname: o.host || "getprovender.app" },
    firebase: {
      initializeApp: function () {}, auth: authFn,
      firestore: function () { return { enablePersistence: function () { return Promise.resolve(); } }; }
    },
    document: { createElement: function () { return {}; }, head: { appendChild: function (s) { s.onload(); } } },
    Promise: Promise
  };
  vm.runInNewContext(src, ctx);
  var sync = win.StoreRunSync || ctx.StoreRunSync;
  sync.onSignInError(function () { errors.push(1); });
  return sync.signIn().then(function () { return calls.join(",") + (errors.length ? " error" : ""); });
}

var CASES = [
  ["installed Android app uses the full page", { ua: ANDROID, installed: true }, "redirect"],
  ["Android browser tab uses the popup", { ua: ANDROID }, "popup"],
  ["installed iPhone app keeps the popup", { ua: IPHONE, installed: true }, "popup"],
  ["a sign-in address on another site keeps the popup", { ua: ANDROID, installed: true, authDomain: "x.firebaseapp.com" }, "popup"],
  ["a lookalike address is another site", { ua: ANDROID, installed: true, authDomain: "notgetprovender.app" }, "popup"],
  ["a blocked popup falls back to the full page", { ua: IPHONE, popupError: "auth/popup-blocked" }, "popup,redirect"],
  ["a failed full-page sign-in is reported", { ua: ANDROID, installed: true, redirectError: true }, "redirect error"]
];

Promise.all(CASES.map(function (c) {
  return run(c[1]).then(function (got) {
    var ok = got === c[2];
    console.log((ok ? "ok   " : "FAIL ") + c[0] + (ok ? "" : ": expected " + c[2] + " but got " + got));
    return ok;
  });
})).then(function (r) { if (r.indexOf(false) >= 0) process.exitCode = 1; });
