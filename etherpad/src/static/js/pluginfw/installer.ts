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
var installer_exports = {};
__export(installer_exports, {
  availablePlugins: () => availablePlugins,
  checkForMigration: () => checkForMigration,
  clearDeprecationCache: () => clearDeprecationCache,
  fetchPluginDeprecations: () => fetchPluginDeprecations,
  getAvailablePlugins: () => getAvailablePlugins,
  getInstalledPluginWarnings: () => getInstalledPluginWarnings,
  install: () => install,
  installedPluginsPath: () => installedPluginsPath,
  linkInstaller: () => linkInstaller,
  node_modules: () => node_modules,
  pluginInstallPath: () => pluginInstallPath,
  search: () => search,
  uninstall: () => uninstall
});
module.exports = __toCommonJS(installer_exports);
var import_log4js = __toESM(require("log4js"));
var import_path = __toESM(require("path"));
var import_fs = require("fs");
var import_Settings = __toESM(require("../../../node/utils/Settings"));
var import_LinkInstaller = require("./LinkInstaller");
var import_pluginCatalogGuard = require("./pluginCatalogGuard");
var import_pluginEngineCheck = require("./pluginEngineCheck");
var import_pluginCatalogFilter = require("./pluginCatalogFilter");
var import_installerTasks = require("./installerTasks");
var import_AbsolutePaths = require("../../../node/utils/AbsolutePaths");
const plugins = require("./plugins");
const hooks = require("./hooks");
const runCmd = require("../../../node/utils/run_cmd");
const logger = import_log4js.default.getLogger("plugins");
const npmRegistry = "https://registry.npmjs.org";
const pluginInstallPath = import_path.default.join(import_Settings.default.root, "src", "plugin_packages");
const node_modules = import_path.default.join((0, import_AbsolutePaths.findEtherpadRoot)(), "src", "node_modules");
const installedPluginsPath = import_path.default.join(import_Settings.default.root, "var/installed_plugins.json");
const onAllTasksFinished = /* @__PURE__ */ __name(async () => {
  await plugins.update();
  await persistInstalledPlugins();
  (0, import_Settings.reloadSettings)();
  await hooks.aCallAll("loadSettings", { settings: import_Settings.default });
  await hooks.aCallAll("restartServer");
}, "onAllTasksFinished");
const headers = {
  "User-Agent": `Etherpad/${(0, import_Settings.getEpVersion)()}`
};
const linkInstaller = new import_LinkInstaller.LinkInstaller();
const taskQueue = new import_installerTasks.InstallerTaskQueue(onAllTasksFinished);
const wrapTaskCb = /* @__PURE__ */ __name((cb) => taskQueue.wrap(cb), "wrapTaskCb");
const migratePluginsFromNodeModules = /* @__PURE__ */ __name(async () => {
  logger.info("start migration of plugins in node_modules");
  const cmd = ["pnpm", "ls", "--long", "--json", "--depth=0", "--no-prod"];
  const [{ dependencies = {} }] = JSON.parse(await runCmd(
    cmd,
    { stdio: [null, "string"] }
  ));
  await Promise.all(Object.entries(dependencies).filter(([pkg, info]) => pkg.startsWith(plugins.prefix) && pkg !== "ep_etherpad-lite").map(async ([pkg, info]) => {
    const _info = info;
    if (!_info.resolved) {
      await linkInstaller.installFromPath(`${(0, import_AbsolutePaths.findEtherpadRoot)()}/node_modules/${pkg}`);
    } else {
      await linkInstaller.installPlugin(pkg);
    }
  }));
  await persistInstalledPlugins();
}, "migratePluginsFromNodeModules");
const checkForMigration = /* @__PURE__ */ __name(async () => {
  logger.info("check installed plugins for migration");
  await linkInstaller.init();
  try {
    await import_fs.promises.access(installedPluginsPath, import_fs.promises.constants.F_OK);
  } catch (err) {
    await migratePluginsFromNodeModules();
  }
  import_fs.promises.stat(pluginInstallPath).then(async (err) => {
    const files = await import_fs.promises.readdir(pluginInstallPath);
    for (let file of files) {
      const moduleName = import_path.default.basename(file);
      if (moduleName === ".versions") {
        continue;
      }
      try {
        await import_fs.promises.access(import_path.default.join(node_modules, moduleName), import_fs.promises.constants.F_OK);
        logger.debug(`plugin ${moduleName} already exists in node_modules`);
      } catch (err2) {
        logger.debug(`create symlink for ${file} to ${import_path.default.join(node_modules, moduleName)}`);
        await import_fs.promises.symlink(import_path.default.join(pluginInstallPath, file), import_path.default.join(node_modules, moduleName), "dir");
      }
    }
  }).catch(() => {
    logger.debug("plugin directory does not exist");
  });
  const fileContent = await import_fs.promises.readFile(installedPluginsPath);
  const installedPlugins = JSON.parse(fileContent.toString());
  for (const plugin of installedPlugins.plugins) {
    if (plugin.name.startsWith(plugins.prefix) && plugin.name !== "ep_etherpad-lite") {
      try {
        await linkInstaller.installPlugin(plugin.name, plugin.version);
      } catch (e) {
        logger.error(`Error installing plugin ${plugin.name} with version ${plugin.version}: ${e}`);
      }
    }
  }
}, "checkForMigration");
const persistInstalledPlugins = /* @__PURE__ */ __name(async () => {
  const installedPlugins = { plugins: [] };
  for (const pkg of Object.values(await plugins.getPackages())) {
    installedPlugins.plugins.push({
      name: pkg.name,
      version: pkg.version
    });
  }
  installedPlugins.plugins = [...new Set(installedPlugins.plugins)];
  await import_fs.promises.writeFile(installedPluginsPath, JSON.stringify(installedPlugins));
}, "persistInstalledPlugins");
const uninstall = /* @__PURE__ */ __name(async (pluginName, cb = null) => {
  cb = wrapTaskCb(cb);
  logger.info(`Uninstalling plugin ${pluginName}...`);
  await linkInstaller.uninstallPlugin(pluginName);
  logger.info(`Successfully uninstalled plugin ${pluginName}`);
  await hooks.aCallAll("pluginUninstall", { pluginName });
  cb(null);
}, "uninstall");
const ENGINES_PREFLIGHT_TIMEOUT_MS = 5e3;
const fetchPluginVersionMeta = /* @__PURE__ */ __name(async (pluginName, version = "latest", signal) => {
  try {
    const res = await fetch(
      `${npmRegistry}/${encodeURIComponent(pluginName)}/${encodeURIComponent(version)}`,
      { headers, signal: signal ?? AbortSignal.timeout(ENGINES_PREFLIGHT_TIMEOUT_MS) }
    );
    if (!res.ok) return void 0;
    return await res.json();
  } catch (err) {
    logger.debug(`npm metadata lookup for ${pluginName}@${version} fell through: ${err}`);
    return void 0;
  }
}, "fetchPluginVersionMeta");
const DEPRECATION_TTL_MS = 12 * 60 * 60 * 1e3;
const DEPRECATION_SWEEP_BUDGET_MS = 15e3;
const DEPRECATION_CONCURRENCY = 8;
const DEPRECATION_CACHE_MAX = 1e3;
const deprecationCache = /* @__PURE__ */ new Map();
const deprecationInFlight = /* @__PURE__ */ new Map();
const clearDeprecationCache = /* @__PURE__ */ __name(() => deprecationCache.clear(), "clearDeprecationCache");
const fetchPluginDeprecations = /* @__PURE__ */ __name(async (pkgs) => {
  const result = /* @__PURE__ */ new Map();
  const pending = [];
  const now = Date.now();
  if (deprecationCache.size > DEPRECATION_CACHE_MAX) deprecationCache.clear();
  for (const pkg of pkgs) {
    if (!pkg || typeof pkg.name !== "string") continue;
    const version = typeof pkg.version === "string" && pkg.version ? pkg.version : "latest";
    const key = `${pkg.name}@${version}`;
    const cached = deprecationCache.get(key);
    if (cached && cached.expires > now) {
      result.set(pkg.name, cached.deprecated);
    } else {
      pending.push({ name: pkg.name, version, key });
    }
  }
  if (pending.length === 0) return result;
  const budget = AbortSignal.timeout(DEPRECATION_SWEEP_BUDGET_MS);
  const lookup = /* @__PURE__ */ __name((job) => {
    const started = deprecationInFlight.get(job.key);
    if (started) return started;
    const promise = (async () => {
      const meta = await fetchPluginVersionMeta(job.name, job.version, budget);
      if (meta === void 0) return void 0;
      const deprecated = (0, import_pluginCatalogFilter.normalizeDeprecation)(meta.deprecated);
      deprecationCache.set(job.key, { deprecated, expires: Date.now() + DEPRECATION_TTL_MS });
      return deprecated;
    })().finally(() => deprecationInFlight.delete(job.key));
    deprecationInFlight.set(job.key, promise);
    return promise;
  }, "lookup");
  let index = 0;
  const worker = /* @__PURE__ */ __name(async () => {
    while (index < pending.length) {
      if (budget.aborted) return;
      const job = pending[index++];
      const deprecated = await lookup(job);
      if (deprecated !== void 0) result.set(job.name, deprecated);
    }
  }, "worker");
  await Promise.all(
    Array.from({ length: Math.min(DEPRECATION_CONCURRENCY, pending.length) }, worker)
  );
  if (budget.aborted && result.size < pkgs.length) {
    logger.warn("Plugin catalog: npm deprecation lookup timed out; listing the plugins it could not check.");
  }
  return result;
}, "fetchPluginDeprecations");
const install = /* @__PURE__ */ __name(async (pluginName, cb = null) => {
  cb = wrapTaskCb(cb);
  logger.info(`Installing plugin ${pluginName}...`);
  try {
    const known = (0, import_pluginCatalogFilter.installBlockReason)(pluginName);
    if (known) throw new import_pluginCatalogFilter.PluginDeprecatedError(pluginName, known.detail);
    const meta = await fetchPluginVersionMeta(pluginName);
    const compat = (0, import_pluginEngineCheck.checkEngineCompatibility)(meta?.engines?.node, process.version);
    if (!compat.compatible) {
      throw new import_pluginEngineCheck.EngineIncompatibleError(pluginName, compat.required, compat.current);
    }
    const deprecated = (0, import_pluginCatalogFilter.installBlockReason)(pluginName, (0, import_pluginCatalogFilter.normalizeDeprecation)(meta?.deprecated));
    if (deprecated) throw new import_pluginCatalogFilter.PluginDeprecatedError(pluginName, deprecated.detail);
    await linkInstaller.installPlugin(pluginName);
    logger.info(`Successfully installed plugin ${pluginName}`);
    await hooks.aCallAll("pluginInstall", { pluginName });
    cb(null);
  } catch (err) {
    logger.warn(`Failed to install plugin ${pluginName}: ${err}`);
    cb(err);
  }
}, "install");
let availablePlugins = null;
let cacheTimestamp = 0;
let refreshInFlight = null;
const getAvailablePlugins = /* @__PURE__ */ __name(async (maxCacheAge) => {
  (0, import_pluginCatalogGuard.assertPluginCatalogEnabled)();
  const nowTimestamp = Math.round(Date.now() / 1e3);
  if (availablePlugins && maxCacheAge && nowTimestamp - cacheTimestamp <= maxCacheAge) {
    return availablePlugins;
  }
  if (refreshInFlight) return await refreshInFlight;
  refreshInFlight = refreshAvailablePlugins();
  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}, "getAvailablePlugins");
const refreshAvailablePlugins = /* @__PURE__ */ __name(async () => {
  const nowTimestamp = Math.round(Date.now() / 1e3);
  const pluginsLoaded = await fetch(`${import_Settings.default.updateServer}/plugins.json`, { headers });
  if (!pluginsLoaded.ok) {
    throw new Error(`HTTP ${pluginsLoaded.status} ${pluginsLoaded.statusText}`);
  }
  const data = await pluginsLoaded.json();
  const normalized = {};
  for (const key in data) {
    const entry = data[key];
    if (entry && entry.name) {
      normalized[entry.name] = entry;
    } else {
      normalized[key] = entry;
    }
  }
  availablePlugins = await hideUninstallablePlugins(normalized);
  cacheTimestamp = nowTimestamp;
  return availablePlugins;
}, "refreshAvailablePlugins");
const hideUninstallablePlugins = /* @__PURE__ */ __name(async (entries) => {
  const list = Object.values(entries);
  let deprecations = /* @__PURE__ */ new Map();
  try {
    deprecations = await fetchPluginDeprecations(list);
  } catch (err) {
    logger.warn(`Plugin catalog: could not check npm deprecations (${err}); listing all plugins.`);
  }
  const { kept, excluded, compatibilityIgnored } = (0, import_pluginCatalogFilter.filterCatalogEntries)(
    entries,
    deprecations
  );
  if (compatibilityIgnored) {
    logger.warn("Plugin catalog: the plugin feed marks most plugins as failing its compatibility check, which points at a broken registry run; ignoring its compatibility verdicts for this refresh.");
  }
  if (excluded.size > 0) {
    logger.info(`Plugin catalog: hiding ${excluded.size} plugin(s) that cannot be installed safely.`);
    for (const [name, exclusion] of excluded) {
      logger.debug(`Plugin catalog: hiding ${name} (${exclusion.cause}): ${exclusion.detail}`);
    }
  }
  return kept;
}, "hideUninstallablePlugins");
const getInstalledPluginWarnings = /* @__PURE__ */ __name(async (pkgs) => {
  const warnings = /* @__PURE__ */ new Map();
  pkgs = pkgs.filter((pkg) => pkg && pkg.name && pkg.name !== "ep_etherpad-lite");
  if (pkgs.length === 0) return warnings;
  let deprecations = /* @__PURE__ */ new Map();
  try {
    deprecations = await fetchPluginDeprecations(pkgs);
  } catch (err) {
    logger.warn(`Could not check npm deprecations for installed plugins: ${err}`);
  }
  const entries = {};
  for (const pkg of pkgs) if (pkg && pkg.name) entries[pkg.name] = pkg;
  const { excluded } = (0, import_pluginCatalogFilter.filterCatalogEntries)(entries, deprecations);
  for (const [name, exclusion] of excluded) warnings.set(name, exclusion.detail);
  return warnings;
}, "getInstalledPluginWarnings");
const search = /* @__PURE__ */ __name((searchTerm, maxCacheAge) => getAvailablePlugins(maxCacheAge).then(
  (results) => {
    const res = {};
    if (searchTerm) {
      searchTerm = searchTerm.toLowerCase();
    }
    for (const pluginName in results) {
      if (pluginName.indexOf(plugins.prefix) !== 0) continue;
      if (searchTerm && !~results[pluginName].name.toLowerCase().indexOf(searchTerm) && (typeof results[pluginName].description !== "undefined" && !~results[pluginName].description.toLowerCase().indexOf(searchTerm))) {
        if (typeof results[pluginName].description === "undefined") {
          logger.debug(`plugin without Description: ${results[pluginName].name}`);
        }
        continue;
      }
      res[pluginName] = results[pluginName];
    }
    return res;
  }
).catch((err) => {
  logger.error(`Error searching plugins: ${err}`);
  return {};
}), "search");
