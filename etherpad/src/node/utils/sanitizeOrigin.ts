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
var sanitizeOrigin_exports = {};
__export(sanitizeOrigin_exports, {
  sanitizeHost: () => sanitizeHost,
  sanitizePublicURL: () => sanitizePublicURL
});
module.exports = __toCommonJS(sanitizeOrigin_exports);
const HOST_RE = /^[a-z0-9]([a-z0-9.-]{0,253}[a-z0-9])?(:\d{1,5})?$/i;
const sanitizeHost = /* @__PURE__ */ __name((host) => {
  if (!host || host.length > 255) return null;
  return HOST_RE.test(host) ? host : null;
}, "sanitizeHost");
const sanitizePublicURL = /* @__PURE__ */ __name((raw) => {
  if (!raw || typeof raw !== "string") return null;
  const m = raw.replace(/\/+$/, "").match(/^(https?):\/\/([^/?#]+)$/i);
  if (!m) return null;
  return sanitizeHost(m[2]) ? `${m[1].toLowerCase()}://${m[2]}` : null;
}, "sanitizePublicURL");
