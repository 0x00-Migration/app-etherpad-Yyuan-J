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
var import_installer = require("../../../static/js/pluginfw/installer");
var import_semver = __toESM(require("semver"));
var import_log4js = __toESM(require("log4js"));
var import_Settings = __toESM(require("../../utils/Settings"));
const pluginDefs = require("../../../static/js/pluginfw/plugin_defs");
const logger = import_log4js.default.getLogger("adminPlugins");
exports.socketio = (hookName, args, cb) => {
  const io = args.io.of("/pluginfw/installer");
  io.on("connection", (socket) => {
    const { session: { user: { is_admin: isAdmin } = {} } = {} } = socket.conn.request;
    if (!isAdmin) return;
    const checkPluginForUpdates = /* @__PURE__ */ __name(async () => {
      let results;
      try {
        results = await (0, import_installer.getAvailablePlugins)(
          /* maxCacheAge:*/
          60 * 10
        );
      } catch (error) {
        console.error("Error checking for plugin updates:", error);
        return [];
      }
      return Object.keys(pluginDefs.plugins).filter((plugin) => {
        if (!results[plugin]) return false;
        const latestVersion = results[plugin].version;
        const currentVersion = pluginDefs.plugins[plugin].package.version;
        return import_semver.default.gt(latestVersion, currentVersion);
      });
    }, "checkPluginForUpdates");
    socket.on("getStats", () => {
      console.log("Getting stats for admin plugins");
      socket.emit("results:stats", require("../../stats").toJSON());
    });
    socket.on("getInstalled", async (query) => {
      const installed = Object.keys(pluginDefs.plugins).map((plugin) => ({ ...pluginDefs.plugins[plugin].package }));
      if (import_Settings.default.privacy.pluginCatalog) {
        const updatable = await checkPluginForUpdates();
        let deprecated = /* @__PURE__ */ new Map();
        try {
          deprecated = await (0, import_installer.getInstalledPluginWarnings)(installed);
        } catch (err) {
          logger.warn(`Could not check installed plugins for deprecation: ${err}`);
        }
        installed.forEach((plugin) => {
          plugin.updatable = updatable.includes(plugin.name);
          plugin.deprecated = deprecated.get(plugin.name);
        });
      }
      socket.emit("results:installed", { installed });
    });
    socket.on("checkUpdates", async () => {
      if (!import_Settings.default.privacy.pluginCatalog) {
        socket.emit("results:catalogDisabled");
        return;
      }
      try {
        const updatable = await checkPluginForUpdates();
        socket.emit("results:updatable", { updatable });
      } catch (err) {
        const errc = err;
        console.warn(errc.stack || errc.toString());
        socket.emit("results:updatable", { updatable: [] });
      }
    });
    socket.on("getAvailable", async (query) => {
      if (!import_Settings.default.privacy.pluginCatalog) {
        socket.emit("results:catalogDisabled");
        return;
      }
      try {
        const results = await (0, import_installer.getAvailablePlugins)(
          /* maxCacheAge:*/
          false
        );
        socket.emit("results:available", results);
      } catch (er) {
        console.error(er);
        socket.emit("results:available", {});
      }
    });
    socket.on("search", async (query) => {
      if (!import_Settings.default.privacy.pluginCatalog) {
        socket.emit("results:catalogDisabled");
        return;
      }
      try {
        if (query.searchTerm) logger.info(`Plugin search: ${query.searchTerm}'`);
        const results = await (0, import_installer.search)(
          query.searchTerm,
          /* maxCacheAge:*/
          60 * 10
        );
        let res = Object.keys(results).map((pluginName) => results[pluginName]).filter((plugin) => !pluginDefs.plugins[plugin.name]);
        res = sortPluginList(res, query.sortBy, query.sortDir).slice(query.offset, query.offset + query.limit);
        socket.emit("results:search", { results: res, query });
      } catch (err) {
        logger.error(`Error searching plugins: ${err}`);
        socket.emit("results:searcherror", { error: err.message, query });
      }
    });
    socket.on("install", (pluginName) => {
      (0, import_installer.install)(pluginName, (err) => {
        if (err) console.warn(err.stack || err.toString());
        socket.emit("finished:install", {
          plugin: pluginName,
          code: err ? err.code : null,
          error: err ? err.message : null
        });
      });
    });
    socket.on("uninstall", (pluginName) => {
      (0, import_installer.uninstall)(pluginName, (err) => {
        if (err) console.warn(err.stack || err.toString());
        socket.emit("finished:uninstall", { plugin: pluginName, error: err ? err.message : null });
      });
    });
  });
  return cb();
};
const sortPluginList = /* @__PURE__ */ __name((plugins, property, dir) => plugins.sort((a, b) => {
  if (a[property] < b[property]) {
    return dir ? -1 : 1;
  }
  if (a[property] > b[property]) {
    return dir ? 1 : -1;
  }
  return 0;
}), "sortPluginList");
