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
var ensureAuthorTokenCookie_exports = {};
__export(ensureAuthorTokenCookie_exports, {
  ensureAuthorTokenCookie: () => ensureAuthorTokenCookie
});
module.exports = __toCommonJS(ensureAuthorTokenCookie_exports);
var import_pad_utils = __toESM(require("../../static/js/pad_utils"));
const isCrossSiteEmbed = /* @__PURE__ */ __name((req) => {
  const fetchSite = req.headers?.["sec-fetch-site"];
  return fetchSite === "cross-site";
}, "isCrossSiteEmbed");
const ensureAuthorTokenCookie = /* @__PURE__ */ __name((req, res, settings) => {
  const prefix = settings.cookie?.prefix || "";
  const cookieName = `${prefix}token`;
  const existing = req.cookies?.[cookieName];
  if (typeof existing === "string" && import_pad_utils.default.isValidAuthorToken(existing)) {
    return existing;
  }
  const token = import_pad_utils.default.generateAuthorToken();
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: Boolean(req.secure),
    sameSite: isCrossSiteEmbed(req) ? "none" : "lax",
    maxAge: 60 * 24 * 60 * 60 * 1e3,
    // 60 days — matches the pre-PR3 client default
    path: "/"
  });
  return token;
}, "ensureAuthorTokenCookie");
