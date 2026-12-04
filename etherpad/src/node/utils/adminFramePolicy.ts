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
var adminFramePolicy_exports = {};
__export(adminFramePolicy_exports, {
  adminFrameHeaders: () => adminFrameHeaders,
  isAdminPath: () => isAdminPath,
  normalizeFrameAncestors: () => normalizeFrameAncestors
});
module.exports = __toCommonJS(adminFramePolicy_exports);
var import_log4js = __toESM(require("log4js"));
const logger = import_log4js.default.getLogger("adminFramePolicy");
const isAdminPath = /* @__PURE__ */ __name((pathname) => {
  const p = String(pathname || "").toLowerCase();
  return p === "/admin" || p.startsWith("/admin/") || p === "/admin-auth" || p.startsWith("/admin-auth/");
}, "isAdminPath");
const SCHEME_SOURCE = /^[a-z][a-z0-9+.-]*:$/i;
const HOST_SOURCE = new RegExp(
  "^(?:[a-z][a-z0-9+.-]*://)?(?:\\*|(?:\\*\\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*)(?::(?:[0-9]{1,5}|\\*))?(?:/[A-Za-z0-9._~!$&()*+=:@%/-]*)?$",
  "i"
);
const validSource = /* @__PURE__ */ __name((s) => s === "*" || SCHEME_SOURCE.test(s) || HOST_SOURCE.test(s), "validSource");
let lastWarned = "";
const normalizeFrameAncestors = /* @__PURE__ */ __name((value) => {
  let list;
  if (Array.isArray(value)) list = value;
  else if (typeof value === "string") list = value.split(/[\s,]+/);
  else list = [];
  const out = [];
  const bad = [];
  for (const entry of list) {
    if (typeof entry !== "string") {
      bad.push(String(entry));
      continue;
    }
    const s = entry.trim();
    if (s === "") continue;
    if (validSource(s)) out.push(s);
    else bad.push(s);
  }
  if (bad.length > 0) {
    const msg = `Ignoring invalid adminFrameAncestors entries: ${JSON.stringify(bad).slice(0, 255)}`;
    if (msg !== lastWarned) {
      lastWarned = msg;
      logger.warn(msg);
    }
  }
  return out;
}, "normalizeFrameAncestors");
const adminFrameHeaders = /* @__PURE__ */ __name((ancestorsSetting) => {
  const extra = normalizeFrameAncestors(ancestorsSetting);
  if (extra.length === 0) {
    return {
      "Content-Security-Policy": "frame-ancestors 'self'",
      "X-Frame-Options": "SAMEORIGIN"
    };
  }
  return { "Content-Security-Policy": `frame-ancestors 'self' ${extra.join(" ")}` };
}, "adminFrameHeaders");
