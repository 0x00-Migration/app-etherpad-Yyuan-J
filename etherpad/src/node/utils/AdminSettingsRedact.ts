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
var AdminSettingsRedact_exports = {};
__export(AdminSettingsRedact_exports, {
  redactSettings: () => redactSettings
});
module.exports = __toCommonJS(AdminSettingsRedact_exports);
const SENTINEL = "[REDACTED]";
const REDACT_PATHS = [
  ["users", "*", "password"],
  ["users", "*", "passwordHash"],
  ["users", "*", "hash"],
  ["dbSettings", "password"],
  ["dbSettings", "user"],
  ["sso", "clients", "*", "client_secret"],
  ["sso", "clients", "*", "secret"],
  ["sessionKey"]
];
const pathMatches = /* @__PURE__ */ __name((path) => {
  for (const pattern of REDACT_PATHS) {
    if (pattern.length !== path.length) continue;
    let ok = true;
    for (let i = 0; i < pattern.length; i++) {
      if (pattern[i] !== "*" && pattern[i] !== path[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}, "pathMatches");
const walk = /* @__PURE__ */ __name((value, path) => {
  if (pathMatches(path)) return SENTINEL;
  if (value === null || value === void 0) return value;
  if (typeof value === "function") return void 0;
  if (Array.isArray(value)) {
    return value.map((v, i) => walk(v, [...path, String(i)]));
  }
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const child = walk(v, [...path, k]);
      if (child !== void 0) out[k] = child;
    }
    return out;
  }
  return value;
}, "walk");
const redactSettings = /* @__PURE__ */ __name((settings) => walk(settings, []), "redactSettings");
