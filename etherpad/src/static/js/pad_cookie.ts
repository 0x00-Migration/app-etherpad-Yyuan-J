"use strict";
var import_pad_utils = require("./pad_utils");
exports.padcookie = new class {
  constructor() {
    const prefix = window.clientVars?.cookiePrefix || "";
    this.cookieName_ = prefix + (window.location.protocol === "https:" ? "prefs" : "prefsHttp");
    this.prefs_ = {};
    this.memoryOnly_ = false;
  }
  init() {
    const prefs = this.getPrefs_();
    delete prefs.userId;
    delete prefs.name;
    delete prefs.colorId;
    this.writePrefs_(prefs);
    if (this.readPrefs_() == null) {
      $.gritter.add({
        title: "Error",
        text: html10n.get("pad.noCookie"),
        sticky: true,
        class_name: "error"
      });
    }
  }
  readPrefs_() {
    try {
      let json = import_pad_utils.Cookies.get(this.cookieName_);
      if (json == null) {
        const unprefixed = window.location.protocol === "https:" ? "prefs" : "prefsHttp";
        if (unprefixed !== this.cookieName_) json = import_pad_utils.Cookies.get(unprefixed);
      }
      if (json == null) return null;
      return JSON.parse(json);
    } catch (e) {
      return null;
    }
  }
  writePrefs_(prefs) {
    this.prefs_ = { ...prefs };
    const json = JSON.stringify(prefs);
    try {
      import_pad_utils.Cookies.set(this.cookieName_, json, { expires: 365 * 100 });
      if (import_pad_utils.Cookies.get(this.cookieName_) !== json) this.memoryOnly_ = true;
    } catch (e) {
      this.memoryOnly_ = true;
    }
  }
  getPrefs_() {
    if (this.memoryOnly_) return { ...this.prefs_ };
    return this.readPrefs_() || { ...this.prefs_ };
  }
  getPref(prefName) {
    return this.getPrefs_()[prefName];
  }
  setPref(prefName, value) {
    const prefs = this.getPrefs_();
    prefs[prefName] = value;
    this.writePrefs_(prefs);
  }
  clear() {
    this.writePrefs_({});
  }
}();
