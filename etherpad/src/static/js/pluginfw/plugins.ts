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
var import_Settings = __toESM(require("../../../node/utils/Settings"));
const fs = require("fs").promises;
const hooks = require("./hooks");
const log4js = require("log4js");
const path = require("path");
const runCmd = require("../../../node/utils/run_cmd");
const tsort = require("./tsort");
const pluginUtils = require("./shared");
const defs = require("./plugin_defs");
const logger = log4js.getLogger("plugins");
(async () => {
  try {
    const version = await runCmd(
      ["pnpm", "--version"],
      { stdio: [null, "string"], env: { ...process.env, pnpm_config_pm_on_fail: "ignore" } }
    );
    logger.info(`pnpm --version: ${version}`);
  } catch (err) {
    if (err.code === "ENOENT") {
      logger.debug("pnpm not found on PATH (only needed for dev workflows)");
    } else {
      logger.warn(`Failed to get pnpm version: ${err.stack || err}`);
    }
  }
})();
exports.prefix = "ep_";
exports.formatPlugins = () => Object.keys(defs.plugins).join(", ");
exports.getPlugins = () => Object.keys(defs.plugins);
exports.formatParts = () => defs.parts.map((part) => part.full_name).join("\n");
exports.getParts = () => defs.parts.map((part) => part.full_name);
const sortHooks = /* @__PURE__ */ __name((hookSetName, hooks2) => {
  for (const [pluginName, def] of Object.entries(defs.plugins)) {
    for (const part of def.parts) {
      for (const [hookName, hookFnName] of Object.entries(part[hookSetName] || {})) {
        let hookEntry = hooks2.get(hookName);
        if (!hookEntry) {
          hookEntry = /* @__PURE__ */ new Map();
          hooks2.set(hookName, hookEntry);
        }
        let pluginEntry = hookEntry.get(pluginName);
        if (!pluginEntry) {
          pluginEntry = /* @__PURE__ */ new Map();
          hookEntry.set(pluginName, pluginEntry);
        }
        pluginEntry.set(part.name, hookFnName);
      }
    }
  }
}, "sortHooks");
exports.getHooks = (hookSetName) => {
  const hooks2 = /* @__PURE__ */ new Map();
  sortHooks(hookSetName, hooks2);
  return hooks2;
};
exports.formatHooks = (hookSetName, html) => {
  let hooks2 = /* @__PURE__ */ new Map();
  sortHooks(hookSetName, hooks2);
  const lines = [];
  const sortStringKeys = /* @__PURE__ */ __name((a, b) => String(a[0]).localeCompare(b[0]), "sortStringKeys");
  if (html) lines.push("<dl>");
  hooks2 = new Map([...hooks2].sort(sortStringKeys));
  for (const [hookName, hookEntry] of hooks2) {
    lines.push(html ? `  <dt>${hookName}:</dt><dd><dl>` : `  ${hookName}:`);
    const sortedHookEntry = new Map([...hookEntry].sort(sortStringKeys));
    hooks2.set(hookName, sortedHookEntry);
    for (const [pluginName, pluginEntry] of sortedHookEntry) {
      lines.push(html ? `    <dt>${pluginName}:</dt><dd><dl>` : `    ${pluginName}:`);
      const sortedPluginEntry = new Map([...pluginEntry].sort(sortStringKeys));
      sortedHookEntry.set(pluginName, sortedPluginEntry);
      for (const [partName, hookFnName] of sortedPluginEntry) {
        lines.push(html ? `      <dt>${partName}:</dt><dd>${hookFnName}</dd>` : `      ${partName}: ${hookFnName}`);
      }
      if (html) lines.push("    </dl></dd>");
    }
    if (html) lines.push("  </dl></dd>");
  }
  if (html) lines.push("</dl>");
  return lines.join("\n");
};
exports.pathNormalization = (part, hookFnName, hookName) => {
  const tmp = hookFnName.split(":");
  const functionName = (tmp.length > 1 ? tmp.pop() : null) || hookName;
  const moduleName = tmp.join(":") || part.plugin;
  const pkg = defs.plugins[part.plugin].package;
  const fileName = moduleName.startsWith(`${pkg.name}/`) && pkg.realPath ? path.join(pkg.realPath, moduleName.slice(pkg.name.length + 1)) : path.join(path.dirname(pkg.path), moduleName);
  return `${fileName}:${functionName}`;
};
exports.update = async () => {
  const packages = await exports.getPackages();
  const parts = {};
  const plugins = {};
  await Promise.all(Object.keys(packages).map(async (pluginName) => {
    logger.info(`Loading plugin ${pluginName}...`);
    await loadPlugin(packages, pluginName, plugins, parts);
  }));
  logger.info(`Loaded ${Object.keys(packages).length} plugins`);
  defs.plugins = plugins;
  defs.parts = sortParts(parts);
  defs.hooks = pluginUtils.extractHooks(defs.parts, "hooks", exports.pathNormalization);
  defs.loaded = true;
  await Promise.all(Object.keys(defs.plugins).map(async (p) => {
    const logger2 = log4js.getLogger(`plugin:${p}`);
    await hooks.aCallAll(`init_${p}`, { logger: logger2 });
  }));
};
exports.getPackages = async () => {
  const { linkInstaller } = require("./installer");
  const plugins = await linkInstaller.listPlugins();
  const newDependencies = {};
  for (const plugin of plugins) {
    if (!plugin.name.startsWith(exports.prefix)) {
      continue;
    }
    plugin.path = plugin.realPath = plugin.location;
    newDependencies[plugin.name] = plugin;
  }
  newDependencies["ep_etherpad-lite"] = {
    name: "ep_etherpad-lite",
    version: (0, import_Settings.getEpVersion)(),
    // Dopame OS: the package has no node_modules/ep_etherpad-lite link (it would point
    // outside the package); Etherpad's own files are in src/.
    path: path.join(import_Settings.default.root, "src"),
    realPath: path.join(import_Settings.default.root, "src")
  };
  return newDependencies;
};
const loadPlugin = /* @__PURE__ */ __name(async (packages, pluginName, plugins, parts) => {
  const pluginPath = path.resolve(packages[pluginName].path, "ep.json");
  try {
    const data = await fs.readFile(pluginPath);
    try {
      const plugin = JSON.parse(data);
      plugin.package = packages[pluginName];
      plugins[pluginName] = plugin;
      for (const part of plugin.parts) {
        part.plugin = pluginName;
        part.full_name = `${pluginName}/${part.name}`;
        parts[part.full_name] = part;
      }
    } catch (err) {
      logger.error(`Unable to parse plugin definition file ${pluginPath}: ${err.stack || err}`);
    }
  } catch (err) {
    logger.error(`Unable to load plugin definition file ${pluginPath}: ${err.stack || err}`);
  }
}, "loadPlugin");
const partsToParentChildList = /* @__PURE__ */ __name((parts) => {
  const res = [];
  for (const name of Object.keys(parts)) {
    for (const childName of parts[name].post || []) {
      res.push([name, childName]);
    }
    for (const parentName of parts[name].pre || []) {
      res.push([parentName, name]);
    }
    if (!parts[name].pre && !parts[name].post) {
      res.push([name, `:${name}`]);
    }
  }
  return res;
}, "partsToParentChildList");
const sortParts = /* @__PURE__ */ __name((parts) => tsort(partsToParentChildList(parts)).filter((name) => parts[name] !== void 0).map((name) => parts[name]), "sortParts");
