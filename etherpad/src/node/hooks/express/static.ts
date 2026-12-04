"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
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
var import_Minify = require("../../utils/Minify");
var import_node_path = __toESM(require("node:path"));
var import_Settings = __toESM(require("../../utils/Settings"));
const fs = require("fs").promises;
const plugins = require("../../../static/js/pluginfw/plugin_defs");
const getTar = /* @__PURE__ */ __name(async () => {
  const prefixLocalLibraryPath = /* @__PURE__ */ __name((path2) => {
    if (path2.charAt(0) === "$") {
      return path2.slice(1);
    } else {
      return `ep_etherpad-lite/static/js/${path2}`;
    }
  }, "prefixLocalLibraryPath");
  const tarJson = await fs.readFile(import_node_path.default.join(import_Settings.default.root, "src/node/utils/tar.json"), "utf8");
  const tar = {};
  for (const [key, relativeFiles] of Object.entries(JSON.parse(tarJson))) {
    const files = relativeFiles.map(prefixLocalLibraryPath);
    tar[prefixLocalLibraryPath(key)] = files.concat(files.map((p) => p.replace(/\.js$/, ""))).concat(files.map((p) => `${p.replace(/\.js$/, "")}/index.js`));
  }
  return tar;
}, "getTar");
exports.expressPreSession = async (hookName, { app }) => {
  app.all("/static/*filename", import_Minify.minify);
  app.get("/pluginfw/plugin-definitions.json", (_req, res) => {
    const clientParts = plugins.parts.filter((part) => part.client_hooks != null);
    const clientPlugins = {};
    for (const name of new Set(clientParts.map((part) => part.plugin))) {
      clientPlugins[name] = { ...plugins.plugins[name] };
      delete clientPlugins[name].package;
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", `public, max-age=${import_Settings.default.maxAge}`);
    res.write(JSON.stringify({ plugins: clientPlugins, parts: clientParts }));
    res.end();
  });
};
