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
var timesliderReturnUrl_exports = {};
__export(timesliderReturnUrl_exports, {
  getReturnToPadUrl: () => getReturnToPadUrl
});
module.exports = __toCommonJS(timesliderReturnUrl_exports);
const getReturnToPadUrl = /* @__PURE__ */ __name((referrer, timesliderHref) => {
  const pad = new URL(timesliderHref);
  pad.pathname = pad.pathname.substring(0, pad.pathname.lastIndexOf("/"));
  pad.search = "";
  pad.hash = "";
  try {
    const ref = new URL(referrer);
    if (ref.origin === pad.origin && ref.pathname === pad.pathname) return ref.href;
  } catch {
  }
  return pad.href;
}, "getReturnToPadUrl");
