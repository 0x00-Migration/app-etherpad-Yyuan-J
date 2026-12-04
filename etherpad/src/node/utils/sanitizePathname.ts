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
var sanitizePathname_exports = {};
__export(sanitizePathname_exports, {
  default: () => sanitizePathname_default,
  isPathInside: () => isPathInside
});
module.exports = __toCommonJS(sanitizePathname_exports);
var import_path = __toESM(require("path"));
const isPathInside = /* @__PURE__ */ __name((base, target, pathApi = import_path.default) => {
  const rel = pathApi.relative(base, target);
  if (rel === "") return true;
  if (pathApi.isAbsolute(rel)) return false;
  return !rel.split(pathApi.sep).includes("..");
}, "isPathInside");
const sanitizeRoot = /* @__PURE__ */ __name((p, pathApi = import_path.default) => {
  if (p.includes("\0")) throw new Error(`NUL bytes are forbidden: ${JSON.stringify(p)}`);
  const raw = p;
  p = pathApi.normalize(p);
  if (pathApi.isAbsolute(p)) throw new Error(`absolute paths are forbidden: ${p}`);
  if (pathApi.sep === "\\") {
    if (raw.includes(":")) throw new Error(`drive designators and colons are forbidden: ${p}`);
  }
  if (p.split(pathApi.sep).includes("..")) throw new Error(`directory traversal: ${p}`);
  const sentinel = pathApi.sep === "\\" ? "Z:\\sanitize-root" : "/sanitize-root";
  if (!isPathInside(sentinel, pathApi.resolve(sentinel, p), pathApi)) {
    throw new Error(`directory traversal: ${p}`);
  }
  if (pathApi.sep === "\\") p = p.replace(/\\/g, "/");
  return p;
}, "sanitizeRoot");
var sanitizePathname_default = sanitizeRoot;
