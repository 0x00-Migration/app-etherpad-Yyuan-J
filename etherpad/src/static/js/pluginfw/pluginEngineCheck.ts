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
var pluginEngineCheck_exports = {};
__export(pluginEngineCheck_exports, {
  EngineIncompatibleError: () => EngineIncompatibleError,
  checkEngineCompatibility: () => checkEngineCompatibility
});
module.exports = __toCommonJS(pluginEngineCheck_exports);
var import_semver = __toESM(require("semver"));
const checkEngineCompatibility = /* @__PURE__ */ __name((pluginEnginesNode, currentNodeVersion) => {
  if (!pluginEnginesNode) return { compatible: true };
  const current = currentNodeVersion.replace(/^v/, "");
  if (!import_semver.default.validRange(pluginEnginesNode)) return { compatible: true };
  if (import_semver.default.satisfies(current, pluginEnginesNode, { includePrerelease: true })) {
    return { compatible: true };
  }
  return { compatible: false, required: pluginEnginesNode, current };
}, "checkEngineCompatibility");
class EngineIncompatibleError extends Error {
  constructor(pluginName, required, current) {
    super(
      `Plugin ${pluginName} requires a newer version of Etherpad. Please upgrade Etherpad and try again.`
    );
    this.pluginName = pluginName;
    this.required = required;
    this.current = current;
    this.name = "EngineIncompatibleError";
  }
  pluginName;
  required;
  current;
  static {
    __name(this, "EngineIncompatibleError");
  }
  code = "PLUGIN_REQUIRES_NEWER_ETHERPAD";
}
