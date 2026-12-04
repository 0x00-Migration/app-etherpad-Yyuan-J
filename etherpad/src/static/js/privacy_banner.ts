"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var privacy_banner_exports = {};
__export(privacy_banner_exports, {
  showPrivacyBannerIfEnabled: () => showPrivacyBannerIfEnabled
});
module.exports = __toCommonJS(privacy_banner_exports);
const storageKey = /* @__PURE__ */ __name((url) => {
  try {
    return `etherpad.privacyBanner.dismissed:${new URL(url).origin}`;
  } catch (_e) {
    return "etherpad.privacyBanner.dismissed";
  }
}, "storageKey");
const SAFE_URL_SCHEMES = /* @__PURE__ */ new Set(["http:", "https:", "mailto:"]);
const safeUrl = /* @__PURE__ */ __name((href) => {
  if (typeof href !== "string" || href === "") return null;
  let parsed;
  try {
    parsed = new URL(href, location.href);
  } catch (_e) {
    return null;
  }
  if (!SAFE_URL_SCHEMES.has(parsed.protocol)) return null;
  return parsed.href;
}, "safeUrl");
const buildBody = /* @__PURE__ */ __name((config) => {
  const $ = window.$;
  const wrap = $("<div>");
  for (const line of (config.body || "").split(/\r?\n/)) {
    wrap.append($("<p>").text(line));
  }
  const safeHref = safeUrl(config.learnMoreUrl);
  if (safeHref != null) {
    wrap.append($("<p>").append(
      $("<a>").attr("href", safeHref).attr("target", "_blank").attr("rel", "noreferrer noopener").text("Learn more")
    ));
  }
  return wrap;
}, "buildBody");
const showPrivacyBannerIfEnabled = /* @__PURE__ */ __name((config) => {
  if (!config || !config.enabled) return;
  const $ = window.$;
  if (!$ || !$.gritter || typeof $.gritter.add !== "function") return;
  const dismissal = config.dismissal === "sticky" ? "sticky" : "dismissible";
  if (dismissal === "dismissible") {
    try {
      if (localStorage.getItem(storageKey(location.href)) === "1") return;
    } catch (_e) {
    }
  }
  $.gritter.add({
    title: config.title || "",
    text: buildBody(config),
    sticky: true,
    position: "bottom",
    class_name: "privacy-notice",
    before_close: /* @__PURE__ */ __name(() => {
      if (dismissal !== "dismissible") return;
      try {
        localStorage.setItem(storageKey(location.href), "1");
      } catch (_e) {
      }
    }, "before_close")
  });
}, "showPrivacyBannerIfEnabled");
if (typeof navigator !== "undefined" && navigator.webdriver) {
  globalThis.__etherpad_privacyBanner__ = { show: showPrivacyBannerIfEnabled };
}
