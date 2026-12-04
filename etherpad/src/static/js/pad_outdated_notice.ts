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
var pad_outdated_notice_exports = {};
__export(pad_outdated_notice_exports, {
  maybeShowOutdatedNotice: () => maybeShowOutdatedNotice
});
module.exports = __toCommonJS(pad_outdated_notice_exports);
const apiBasePath = /* @__PURE__ */ __name(() => {
  if (typeof window === "undefined") return "/";
  return new URL("..", window.location.href).pathname;
}, "apiBasePath");
const currentPadId = /* @__PURE__ */ __name(() => {
  const id = window.clientVars?.padId;
  return typeof id === "string" && id.length > 0 ? id : null;
}, "currentPadId");
const maybeShowOutdatedNotice = /* @__PURE__ */ __name(async () => {
  const padId = currentPadId();
  if (!padId) return;
  const $ = window.$;
  if (!$ || !$.gritter || typeof $.gritter.add !== "function") return;
  try {
    const url = `${apiBasePath()}api/version-status?padId=${encodeURIComponent(padId)}`;
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) return;
    const data = await res.json();
    if (data.outdated !== "minor" || !data.isFirstAuthor) return;
    $.gritter.add({
      title: "Etherpad update available",
      text: "A newer version of Etherpad has been released. Consider updating this server.",
      sticky: false,
      position: "bottom",
      class_name: "outdated-notice",
      time: 8e3
    });
  } catch {
  }
}, "maybeShowOutdatedNotice");
