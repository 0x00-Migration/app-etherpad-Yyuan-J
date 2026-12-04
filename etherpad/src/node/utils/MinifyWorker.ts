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
var MinifyWorker_exports = {};
__export(MinifyWorker_exports, {
  compressCSS: () => compressCSS,
  compressJS: () => compressJS
});
module.exports = __toCommonJS(MinifyWorker_exports);
var import_promises = require("node:fs/promises");
var import_node_path = __toESM(require("node:path"));
var import_esbuild = require("esbuild");
const compressJS = /* @__PURE__ */ __name(async (content) => {
  return await (0, import_esbuild.transform)(content, { minify: true });
}, "compressJS");
const fontUrlPattern = /\.(ttf|otf|woff2?|eot)(\?.*)?$/i;
const externalFonts = /* @__PURE__ */ __name((entryDir) => ({
  name: "external-fonts",
  setup: /* @__PURE__ */ __name((b) => {
    const root = new URL("http://url.invalid/");
    b.onResolve({ filter: fontUrlPattern }, (args) => {
      const url = URL.parse(args.path, root);
      if (url == null || url.origin !== root.origin || import_node_path.default.isAbsolute(args.path)) {
        return { path: args.path, external: true };
      }
      const rebased = import_node_path.default.relative(entryDir, import_node_path.default.resolve(args.resolveDir, args.path)).split(import_node_path.default.sep).join("/");
      return { path: rebased, external: true };
    });
  }, "setup")
}), "externalFonts");
const compressCSS = /* @__PURE__ */ __name(async (filename) => {
  const entry = await (0, import_promises.realpath)(import_node_path.default.resolve(filename));
  const transformedCSS = await (0, import_esbuild.build)(
    {
      entryPoints: [entry],
      minify: true,
      bundle: true,
      plugins: [externalFonts(import_node_path.default.dirname(entry))],
      loader: {
        ".jpg": "dataurl",
        ".png": "dataurl",
        ".gif": "dataurl",
        ".svg": "dataurl"
      },
      write: false
    }
  );
  return transformedCSS.outputFiles[0].text;
}, "compressCSS");
