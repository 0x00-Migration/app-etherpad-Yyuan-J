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
var dependencyPath_exports = {};
__export(dependencyPath_exports, {
  isValidDependencyName: () => isValidDependencyName,
  resolveDependencyPath: () => resolveDependencyPath
});
module.exports = __toCommonJS(dependencyPath_exports);
var import_path = __toESM(require("path"));
const isValidDependencyName = /* @__PURE__ */ __name((dependency) => typeof dependency === "string" && !dependency.includes("..") && /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/i.test(dependency), "isValidDependencyName");
const resolveDependencyPath = /* @__PURE__ */ __name((base, dependency) => {
  if (!isValidDependencyName(dependency)) return null;
  const root = import_path.default.resolve(base);
  const resolved = import_path.default.resolve(root, dependency);
  if (!resolved.startsWith(root + import_path.default.sep)) return null;
  return resolved;
}, "resolveDependencyPath");
