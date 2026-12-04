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
var InstallMethodDetector_exports = {};
__export(InstallMethodDetector_exports, {
  detectInstallMethod: () => detectInstallMethod
});
module.exports = __toCommonJS(InstallMethodDetector_exports);
var import_promises = __toESM(require("node:fs/promises"));
var import_node_fs = require("node:fs");
var import_node_path = __toESM(require("node:path"));
const exists = /* @__PURE__ */ __name(async (p) => {
  try {
    await import_promises.default.access(p, import_node_fs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
}, "exists");
const writable = /* @__PURE__ */ __name(async (p) => {
  try {
    await import_promises.default.access(p, import_node_fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}, "writable");
const detectInstallMethod = /* @__PURE__ */ __name(async (opts) => {
  if (opts.override !== "auto") return opts.override;
  const dockerEnv = opts.dockerEnvPath ?? "/.dockerenv";
  if (await exists(dockerEnv)) return "docker";
  const gitDir = import_node_path.default.join(opts.rootDir, ".git");
  if (await exists(gitDir) && await writable(opts.rootDir)) return "git";
  const lockfile = import_node_path.default.join(opts.rootDir, "package-lock.json");
  if (await exists(lockfile) && await writable(lockfile)) return "npm";
  return "managed";
}, "detectInstallMethod");
