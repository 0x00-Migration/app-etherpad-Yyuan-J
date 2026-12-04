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
var AbsolutePaths_exports = {};
__export(AbsolutePaths_exports, {
  findEtherpadRoot: () => findEtherpadRoot,
  isSubdir: () => isSubdir,
  makeAbsolute: () => makeAbsolute
});
module.exports = __toCommonJS(AbsolutePaths_exports);
var import_log4js = __toESM(require("log4js"));
var import_fs = __toESM(require("fs"));
var import_path = __toESM(require("path"));
var import_underscore = __toESM(require("underscore"));
const absPathLogger = import_log4js.default.getLogger("AbsolutePaths");
let etherpadRoot = null;
const findRoot = /* @__PURE__ */ __name((start) => {
  let dir = start;
  for (; ; ) {
    if (import_fs.default.existsSync(import_path.default.join(dir, "package.json"))) return dir;
    const parent = import_path.default.dirname(dir);
    if (parent === dir) throw new Error("package.json not found in path");
    dir = parent;
  }
}, "findRoot");
const popIfEndsWith = /* @__PURE__ */ __name((stringArray, lastDesiredElements) => {
  if (stringArray.length <= lastDesiredElements.length) {
    absPathLogger.debug(`In order to pop "${lastDesiredElements.join(import_path.default.sep)}" from "${stringArray.join(import_path.default.sep)}", it should contain at least ${lastDesiredElements.length + 1} elements`);
    return false;
  }
  const lastElementsFound = import_underscore.default.last(stringArray, lastDesiredElements.length);
  if (import_underscore.default.isEqual(lastElementsFound, lastDesiredElements)) {
    return import_underscore.default.initial(stringArray, lastDesiredElements.length);
  }
  absPathLogger.debug(
    `${stringArray.join(import_path.default.sep)} does not end with "${lastDesiredElements.join(import_path.default.sep)}"`
  );
  return false;
}, "popIfEndsWith");
const findEtherpadRoot = /* @__PURE__ */ __name(() => {
  if (etherpadRoot != null) {
    return etherpadRoot;
  }
  const foundRoot = findRoot(__dirname);
  const splitFoundRoot = foundRoot.split(import_path.default.sep);
  let maybeEtherpadRoot = popIfEndsWith(splitFoundRoot, ["src"]);
  if (maybeEtherpadRoot === false && process.platform === "win32") {
    maybeEtherpadRoot = popIfEndsWith(splitFoundRoot, ["node_modules", "ep_etherpad-lite"]);
  }
  if (maybeEtherpadRoot === false) {
    absPathLogger.error(`Could not identity Etherpad base path in this ${process.platform} installation in "${foundRoot}"`);
    process.exit(1);
  }
  etherpadRoot = maybeEtherpadRoot.join(import_path.default.sep);
  if (import_path.default.isAbsolute(etherpadRoot)) {
    return etherpadRoot;
  }
  absPathLogger.error(
    `To run, Etherpad has to identify an absolute base path. This is not: "${etherpadRoot}"`
  );
  process.exit(1);
}, "findEtherpadRoot");
const makeAbsolute = /* @__PURE__ */ __name((somePath) => {
  if (import_path.default.isAbsolute(somePath)) {
    return somePath;
  }
  const rewrittenPath = import_path.default.join(findEtherpadRoot(), somePath);
  absPathLogger.debug(`Relative path "${somePath}" can be rewritten to "${rewrittenPath}"`);
  return rewrittenPath;
}, "makeAbsolute");
const isSubdir = /* @__PURE__ */ __name((parent, arbitraryDir) => {
  const relative = import_path.default.relative(parent, arbitraryDir);
  return !!relative && !relative.startsWith("..") && !import_path.default.isAbsolute(relative);
}, "isSubdir");
