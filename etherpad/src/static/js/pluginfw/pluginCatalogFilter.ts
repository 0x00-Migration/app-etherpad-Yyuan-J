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
var pluginCatalogFilter_exports = {};
__export(pluginCatalogFilter_exports, {
  COMPATIBILITY_MAX_FAILED_SHARE: () => COMPATIBILITY_MAX_FAILED_SHARE,
  COMPATIBILITY_MIN_SAMPLE: () => COMPATIBILITY_MIN_SAMPLE,
  PluginDeprecatedError: () => PluginDeprecatedError,
  catalogExclusion: () => catalogExclusion,
  filterCatalogEntries: () => filterCatalogEntries,
  installBlockReason: () => installBlockReason,
  isCompatibilitySignalPlausible: () => isCompatibilitySignalPlausible,
  normalizeDeprecation: () => normalizeDeprecation,
  supersededPlugins: () => supersededPlugins
});
module.exports = __toCommonJS(pluginCatalogFilter_exports);
const supersededPlugins = /* @__PURE__ */ new Map([
  [
    "ep_adminpads2",
    "Archived upstream and replaced by the built-in Manage pads page. It registers /admin/pads ahead of the core route and its template loads scripts core no longer ships, so installing it breaks the admin UI (ether/etherpad#8246)."
  ]
]);
const normalizeDeprecation = /* @__PURE__ */ __name((raw) => {
  if (raw === true) return "Deprecated on npm.";
  if (typeof raw !== "string") return null;
  const msg = raw.trim();
  return msg === "" ? null : msg;
}, "normalizeDeprecation");
const catalogExclusion = /* @__PURE__ */ __name((entry, npmDeprecation, { trustCompatibility = true } = {}) => {
  if (!entry || typeof entry.name !== "string") return null;
  const superseded = supersededPlugins.get(entry.name);
  if (superseded) return { cause: "superseded", detail: superseded };
  const deprecation = normalizeDeprecation(npmDeprecation);
  if (deprecation) return { cause: "deprecated", detail: deprecation };
  if (trustCompatibility && entry.compatibility === "failed") {
    return {
      cause: "incompatible",
      detail: "The plugin registry could not get this plugin working with the current Etherpad release."
    };
  }
  return null;
}, "catalogExclusion");
const installBlockReason = /* @__PURE__ */ __name((pluginName, npmDeprecation) => catalogExclusion({ name: pluginName }, npmDeprecation), "installBlockReason");
class PluginDeprecatedError extends Error {
  constructor(pluginName, detail) {
    super(`Plugin ${pluginName} is no longer maintained and is not offered by the plugin catalog: ${detail}`);
    this.pluginName = pluginName;
    this.detail = detail;
    this.name = "PluginDeprecatedError";
  }
  pluginName;
  detail;
  static {
    __name(this, "PluginDeprecatedError");
  }
  code = "PLUGIN_DEPRECATED";
}
const COMPATIBILITY_MIN_SAMPLE = 20;
const COMPATIBILITY_MAX_FAILED_SHARE = 0.5;
const isCompatibilitySignalPlausible = /* @__PURE__ */ __name((entries) => {
  const valid = entries.filter((e) => !!e && typeof e.name === "string");
  if (valid.length < COMPATIBILITY_MIN_SAMPLE) return true;
  const failed = valid.filter((e) => e.compatibility === "failed").length;
  return failed / valid.length <= COMPATIBILITY_MAX_FAILED_SHARE;
}, "isCompatibilitySignalPlausible");
const filterCatalogEntries = /* @__PURE__ */ __name((entries, deprecations = /* @__PURE__ */ new Map()) => {
  const kept = {};
  const excluded = /* @__PURE__ */ new Map();
  const trustCompatibility = isCompatibilitySignalPlausible(Object.values(entries));
  for (const key of Object.keys(entries)) {
    const entry = entries[key];
    const exclusion = entry ? catalogExclusion(entry, deprecations.get(entry.name), { trustCompatibility }) : null;
    if (exclusion) {
      excluded.set(key, exclusion);
    } else {
      kept[key] = entry;
    }
  }
  return { kept, excluded, compatibilityIgnored: !trustCompatibility };
}, "filterCatalogEntries");
