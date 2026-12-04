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
var sanitizeProxyPath_exports = {};
__export(sanitizeProxyPath_exports, {
  sanitizeProxyPath: () => sanitizeProxyPath
});
module.exports = __toCommonJS(sanitizeProxyPath_exports);
var import_Settings = __toESM(require("./Settings"));
const HEADER_NAMES = [
  // [headerName, requiresTrustProxy]
  ["x-proxy-path", false],
  ["x-forwarded-prefix", true],
  ["x-ingress-path", true]
];
const cleanOne = /* @__PURE__ */ __name((raw) => {
  let cleaned = raw.replace(/[^a-zA-Z0-9\-_\/\.]/g, "");
  if (!cleaned) return "";
  cleaned = cleaned.replace(/^\/{2,}/, "/");
  if (cleaned[0] !== "/") cleaned = "/" + cleaned;
  if (/(?:^|\/)\.\.(?:\/|$)/.test(cleaned)) return "";
  return cleaned;
}, "cleanOne");
const sanitizeProxyPath = /* @__PURE__ */ __name((req, opts = {}) => {
  if (typeof req === "string") return cleanOne(req);
  if (!req || typeof req.header !== "function") return "";
  const trustProxy = opts.trustProxy ?? !!import_Settings.default.trustProxy;
  for (const [name, requiresTrust] of HEADER_NAMES) {
    if (requiresTrust && !trustProxy) continue;
    const raw = req.header(name) || "";
    const cleaned = cleanOne(raw);
    if (cleaned) return cleaned;
  }
  return "";
}, "sanitizeProxyPath");
