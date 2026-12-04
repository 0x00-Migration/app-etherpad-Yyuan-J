"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var pad_retention_notice_exports = {};
__export(pad_retention_notice_exports, {
  showPadRetentionNotice: () => showPadRetentionNotice
});
module.exports = __toCommonJS(pad_retention_notice_exports);
var import_html10n = __toESM(require("./vendors/html10n"));
const DAY_MS = 24 * 60 * 60 * 1e3;
const HOUR_MS = 60 * 60 * 1e3;
const expiringText = /* @__PURE__ */ __name((msRemaining) => {
  if (msRemaining >= DAY_MS) {
    return import_html10n.default.get("pad.retention.expiring.days", { count: Math.ceil(msRemaining / DAY_MS) });
  }
  return import_html10n.default.get(
    "pad.retention.expiring.hours",
    { count: Math.max(1, Math.ceil(msRemaining / HOUR_MS)) }
  );
}, "expiringText");
const showPadRetentionNotice = /* @__PURE__ */ __name((info) => {
  if (info == null) return;
  const $ = window.$;
  if (!$ || !$.gritter || typeof $.gritter.add !== "function") return;
  if (info.state === "expiring") {
    $.gritter.add({
      title: import_html10n.default.get("pad.retention.expiring.title"),
      text: expiringText(info.msRemaining),
      sticky: true,
      position: "bottom",
      class_name: "pad-retention-notice"
    });
  } else if (info.state === "expired") {
    $.gritter.add({
      title: import_html10n.default.get("pad.retention.expired.title"),
      text: import_html10n.default.get("pad.retention.expired.text", { count: info.deleteAfterDays }),
      sticky: false,
      position: "bottom",
      class_name: "pad-retention-notice",
      time: 15e3
    });
  }
}, "showPadRetentionNotice");
if (typeof navigator !== "undefined" && navigator.webdriver) {
  globalThis.__etherpad_padRetention__ = { show: showPadRetentionNotice };
}
