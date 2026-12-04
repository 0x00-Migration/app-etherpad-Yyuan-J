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
var socketOrigin_exports = {};
__export(socketOrigin_exports, {
  adminSocketToken: () => adminSocketToken,
  checkSocketOrigin: () => checkSocketOrigin,
  isValidAdminSocketToken: () => isValidAdminSocketToken,
  isValidPadSocketToken: () => isValidPadSocketToken,
  normalizeOrigin: () => normalizeOrigin,
  padCredentialBinding: () => padCredentialBinding,
  padSocketToken: () => padSocketToken,
  readCookieFromHeader: () => readCookieFromHeader,
  setAdminSocketTokenSecrets: () => setAdminSocketTokenSecrets
});
module.exports = __toCommonJS(socketOrigin_exports);
var import_node_crypto = __toESM(require("node:crypto"));
var import_sanitizeOrigin = require("./sanitizeOrigin");
const firstHeader = /* @__PURE__ */ __name((v) => {
  if (Array.isArray(v)) v = v[0];
  if (typeof v !== "string") return void 0;
  const first = v.split(",")[0].trim();
  return first === "" ? void 0 : first;
}, "firstHeader");
const normalizeOrigin = /* @__PURE__ */ __name((raw) => {
  if (typeof raw !== "string" || raw === "" || raw === "null") return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password || url.search || url.hash) return null;
  if (url.pathname !== "/" && url.pathname !== "") return null;
  return url.origin;
}, "normalizeOrigin");
const parseAllowList = /* @__PURE__ */ __name((list) => {
  if (list == null) return [];
  const items = Array.isArray(list) ? list : String(list).split(",");
  const out = [];
  for (const item of items) {
    const o = normalizeOrigin(typeof item === "string" ? item.trim().replace(/\/+$/, "") : item);
    if (o != null) out.push(o);
  }
  return out;
}, "parseAllowList");
const hostMatches = /* @__PURE__ */ __name((origin, host) => {
  if (!host || host.length > 255) return false;
  if ((0, import_sanitizeOrigin.sanitizeHost)(host) == null && !/^\[[0-9a-f:.]+\](:\d{1,5})?$/i.test(host)) return false;
  try {
    return new URL(`${origin.protocol}//${host}`).host === origin.host;
  } catch {
    return false;
  }
}, "hostMatches");
const checkSocketOrigin = /* @__PURE__ */ __name((req, opts) => {
  const rawOrigin = firstHeader(req.headers.origin);
  const origin = rawOrigin === void 0 ? null : normalizeOrigin(rawOrigin);
  if (origin != null) {
    const allowList = [...parseAllowList(opts.allowedOrigins), ...parseAllowList(opts.extraOrigins)];
    if (allowList.includes(origin)) {
      return { allowed: true, origin, reason: "listed in socketIo.allowedOrigins" };
    }
  }
  const secFetchSite = firstHeader(req.headers["sec-fetch-site"])?.toLowerCase();
  if (secFetchSite !== void 0) {
    if (secFetchSite === "same-origin" || secFetchSite === "none") {
      return { allowed: true, origin: rawOrigin ?? null, reason: `Sec-Fetch-Site: ${secFetchSite}` };
    }
    return {
      allowed: false,
      origin: rawOrigin ?? null,
      reason: `Sec-Fetch-Site: ${secFetchSite.slice(0, 32)}`
    };
  }
  if (opts.tokenValid) return { allowed: true, origin: rawOrigin ?? null, reason: "valid token" };
  if (rawOrigin === void 0) {
    return { allowed: true, origin: null, reason: "no Origin header (same-origin or non-browser)" };
  }
  if (origin == null) {
    return { allowed: false, origin: rawOrigin, reason: "malformed or null Origin" };
  }
  const originUrl = new URL(origin);
  if (hostMatches(originUrl, firstHeader(req.headers.host))) {
    return { allowed: true, origin, reason: "matches Host" };
  }
  if (opts.trustProxy && hostMatches(originUrl, firstHeader(req.headers["x-forwarded-host"]))) {
    return { allowed: true, origin, reason: "matches X-Forwarded-Host" };
  }
  const publicOrigin = (0, import_sanitizeOrigin.sanitizePublicURL)(opts.publicURL ?? null);
  if (publicOrigin != null && normalizeOrigin(publicOrigin) === origin) {
    return { allowed: true, origin, reason: "matches publicURL" };
  }
  return { allowed: false, origin, reason: "Origin does not match this server" };
}, "checkSocketOrigin");
const fallbackKey = import_node_crypto.default.randomBytes(32).toString("hex");
let getSecrets = /* @__PURE__ */ __name(() => [fallbackKey], "getSecrets");
const setAdminSocketTokenSecrets = /* @__PURE__ */ __name((fn) => {
  const prev = getSecrets;
  getSecrets = fn;
  return prev;
}, "setAdminSocketTokenSecrets");
const currentSecrets = /* @__PURE__ */ __name(() => {
  const secrets = (getSecrets() || []).filter((s) => typeof s === "string" && s !== "");
  return secrets.length > 0 ? secrets : [fallbackKey];
}, "currentSecrets");
const mac = /* @__PURE__ */ __name((secret, sessionID) => import_node_crypto.default.createHmac("sha256", secret).update(`etherpad admin socket token\0${sessionID}`).digest("base64url"), "mac");
const adminSocketToken = /* @__PURE__ */ __name((sessionID) => mac(currentSecrets()[0], sessionID), "adminSocketToken");
const isValidAdminSocketToken = /* @__PURE__ */ __name((sessionID, token) => {
  if (typeof sessionID !== "string" || sessionID === "" || typeof token !== "string") return false;
  const actual = Buffer.from(token);
  let ok = false;
  for (const secret of currentSecrets()) {
    const expected = Buffer.from(mac(secret, sessionID));
    if (actual.length === expected.length && import_node_crypto.default.timingSafeEqual(actual, expected)) ok = true;
  }
  return ok;
}, "isValidAdminSocketToken");
const readCookieFromHeader = /* @__PURE__ */ __name((cookieHeader, name) => {
  if (typeof cookieHeader !== "string" || cookieHeader === "") return null;
  const match = cookieHeader.split(/;\s*/).find((c) => c.split("=")[0] === name);
  if (!match) return null;
  const raw = match.split("=").slice(1).join("=");
  try {
    return decodeURIComponent(raw);
  } catch (err) {
    if (err instanceof URIError) return null;
    throw err;
  }
}, "readCookieFromHeader");
const padCredentialBinding = /* @__PURE__ */ __name((req, cookiePrefix) => {
  const cookieHeader = Array.isArray(req.headers?.cookie) ? req.headers.cookie.join("; ") : req.headers?.cookie;
  const authorToken = readCookieFromHeader(cookieHeader, `${cookiePrefix}token`) || "";
  const groupSession = readCookieFromHeader(cookieHeader, `${cookiePrefix}sessionID`) || readCookieFromHeader(cookieHeader, "sessionID") || "";
  const loginSession = req.session?.user != null && typeof req.sessionID === "string" ? req.sessionID : "";
  return JSON.stringify([authorToken, groupSession, loginSession]);
}, "padCredentialBinding");
const padMac = /* @__PURE__ */ __name((secret, binding) => import_node_crypto.default.createHmac("sha256", secret).update(`etherpad pad socket token\0${binding}`).digest("base64url"), "padMac");
const padSocketToken = /* @__PURE__ */ __name((binding) => padMac(currentSecrets()[0], binding), "padSocketToken");
const isValidPadSocketToken = /* @__PURE__ */ __name((binding, token) => {
  if (typeof token !== "string" || token === "" || token.length > 128) return false;
  const actual = Buffer.from(token);
  let ok = false;
  for (const secret of currentSecrets()) {
    const expected = Buffer.from(padMac(secret, binding));
    if (actual.length === expected.length && import_node_crypto.default.timingSafeEqual(actual, expected)) ok = true;
  }
  return ok;
}, "isValidPadSocketToken");
