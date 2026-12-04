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
var NodeVersion_exports = {};
__export(NodeVersion_exports, {
  checkDeprecationStatus: () => checkDeprecationStatus,
  enforceMinNodeVersion: () => enforceMinNodeVersion
});
module.exports = __toCommonJS(NodeVersion_exports);
const semver = require("semver");
const enforceMinNodeVersion = /* @__PURE__ */ __name((minNodeVersion) => {
  const currentNodeVersion = process.version;
  if (semver.lt(currentNodeVersion, minNodeVersion)) {
    console.error(`Running Etherpad on Node ${currentNodeVersion} is not supported. Please upgrade at least to Node ${minNodeVersion}`);
    process.exit(1);
  }
  console.debug(`Running on Node ${currentNodeVersion} (minimum required Node version: ${minNodeVersion})`);
}, "enforceMinNodeVersion");
const checkDeprecationStatus = /* @__PURE__ */ __name((lowestNonDeprecatedNodeVersion, epRemovalVersion) => {
  const currentNodeVersion = process.version;
  if (semver.lt(currentNodeVersion, lowestNonDeprecatedNodeVersion)) {
    console.warn(
      `Support for Node ${currentNodeVersion} will be removed in Etherpad ${epRemovalVersion}. Please consider updating at least to Node ${lowestNonDeprecatedNodeVersion}`
    );
  }
}, "checkDeprecationStatus");
