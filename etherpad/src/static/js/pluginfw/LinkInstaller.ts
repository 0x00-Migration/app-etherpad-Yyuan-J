var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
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
var LinkInstaller_exports = {};
__export(LinkInstaller_exports, {
  LinkInstaller: () => LinkInstaller
});
module.exports = __toCommonJS(LinkInstaller_exports);
var import_live_plugin_manager = require("live-plugin-manager");
var import_path = __toESM(require("path"));
var import_installer = require("./installer");
var import_node_fs = require("node:fs");
var import_package = require("../../../package.json");
var import_Settings = __toESM(require("../../../node/utils/Settings"));
var import_fs = require("fs");
var import_dependencyPath = require("./dependencyPath");
const coreDependencies = new Set(Object.keys(import_package.dependencies));
const isInside = /* @__PURE__ */ __name((parent, child) => {
  const rel = import_path.default.relative(parent, child);
  return rel !== "" && !rel.startsWith("..") && !import_path.default.isAbsolute(rel);
}, "isInside");
class LinkInstaller {
  static {
    __name(this, "LinkInstaller");
  }
  livePluginManager;
  loadedPlugins = [];
  /*
  * A map of dependencies to their dependents
  *
  */
  dependenciesMap;
  constructor() {
    this.livePluginManager = new import_live_plugin_manager.PluginManager({
      pluginsPath: import_installer.pluginInstallPath,
      hostRequire: void 0,
      cwd: import_path.default.join(import_Settings.default.root, "src")
    });
    this.dependenciesMap = /* @__PURE__ */ new Map();
  }
  async init() {
    for (let [dependency] of Object.entries(import_package.dependencies)) {
      if (this.dependenciesMap.has(dependency)) {
        this.dependenciesMap.get(dependency)?.add(import_package.name);
      } else {
        this.dependenciesMap.set(dependency, /* @__PURE__ */ new Set([import_package.name]));
      }
    }
  }
  async installFromPath(path2) {
    const installedPlugin = await this.livePluginManager.installFromPath(path2);
    this.linkDependency(installedPlugin.name);
    await this.checkLinkedDependencies(installedPlugin);
  }
  async installFromGitHub(repository) {
    const installedPlugin = await this.livePluginManager.installFromGithub(repository);
    this.linkDependency(installedPlugin.name);
    await this.checkLinkedDependencies(installedPlugin);
  }
  async installPlugin(pluginName, version) {
    if (version) {
      const installedPlugin = await this.livePluginManager.install(pluginName, version);
      this.linkDependency(pluginName);
      await this.checkLinkedDependencies(installedPlugin);
    } else {
      const installedPlugin = await this.livePluginManager.install(pluginName);
      this.linkDependency(pluginName);
      await this.checkLinkedDependencies(installedPlugin);
    }
  }
  async listPlugins() {
    const plugins = this.livePluginManager.list();
    if (plugins && plugins.length > 0 && this.loadedPlugins.length == 0) {
      this.loadedPlugins = plugins;
      for (let plugin of plugins) {
        await this.checkLinkedDependencies(plugin);
      }
    }
    return plugins;
  }
  async uninstallPlugin(pluginName) {
    const installedPlugin = this.livePluginManager.getInfo(pluginName);
    if (installedPlugin) {
      console.debug(`Uninstalling plugin ${pluginName}`);
      await this.removeSymlink(installedPlugin);
      await this.livePluginManager.uninstall(pluginName);
      await this.removeSubDependencies(installedPlugin);
    }
  }
  async removeSubDependencies(plugin) {
    const pluginDependencies = Object.keys(plugin.dependencies);
    console.debug("Removing sub dependencies", pluginDependencies);
    for (let dependency of pluginDependencies) {
      await this.removeSubDependency(plugin.name, dependency);
    }
  }
  async removeSubDependency(_name, dependency) {
    const dependencyPath = (0, import_dependencyPath.resolveDependencyPath)(import_installer.pluginInstallPath, dependency);
    if (dependencyPath == null) {
      console.error(`Skipping plugin dependency with invalid name: ${dependency}`);
      return;
    }
    if (coreDependencies.has(dependency) || this.dependenciesMap.has(dependency)) {
      console.debug(`Dependency ${dependency} is still being used by core or other plugins`);
      return;
    }
    try {
      const json = JSON.parse(
        (0, import_fs.readFileSync)(import_path.default.join(dependencyPath, "package.json"), "utf-8")
      );
      if (json.dependencies) {
        for (let [subDependency] of Object.entries(json.dependencies)) {
          await this.removeSubDependency(dependency, subDependency);
        }
      }
    } catch (e) {
    }
    this.uninstallDependency(dependency);
  }
  uninstallDependency(dependency) {
    const dependencyPath = (0, import_dependencyPath.resolveDependencyPath)(import_installer.pluginInstallPath, dependency);
    if (dependencyPath == null) {
      console.error(`Skipping plugin dependency with invalid name: ${dependency}`);
      return;
    }
    try {
      console.debug(`Uninstalling dependency ${dependency}`);
      (0, import_node_fs.accessSync)(dependencyPath, import_node_fs.constants.F_OK);
      (0, import_node_fs.rmSync)(dependencyPath, {
        force: true,
        recursive: true
      });
    } catch (err) {
    }
  }
  async removeSymlink(plugin) {
    try {
      (0, import_node_fs.accessSync)(import_path.default.join(import_installer.node_modules, plugin.name), import_node_fs.constants.F_OK);
      await this.unlinkSubDependencies(plugin);
      this.unlinkDependency(plugin.name);
    } catch (err) {
      console.error(`Symlink for ${plugin.name} does not exist`);
    }
  }
  async unlinkSubDependencies(plugin) {
    const pluginDependencies = Object.keys(plugin.dependencies);
    for (let dependency of pluginDependencies) {
      this.dependenciesMap.get(dependency)?.delete(plugin.name);
      await this.unlinkSubDependency(plugin.name, dependency);
    }
  }
  async unlinkSubDependency(plugin, dependency) {
    const dependencyPath = (0, import_dependencyPath.resolveDependencyPath)(import_installer.pluginInstallPath, dependency);
    if (dependencyPath == null) {
      console.error(`Skipping plugin dependency with invalid name: ${dependency}`);
      return;
    }
    if (coreDependencies.has(dependency)) {
      this.dependenciesMap.get(dependency)?.delete(plugin);
      return;
    }
    if (this.dependenciesMap.has(dependency)) {
      this.dependenciesMap.get(dependency)?.delete(plugin);
      if (this.dependenciesMap.get(dependency).size > 0) {
        return;
      }
    }
    this.unlinkDependency(dependency);
    try {
      const json = JSON.parse(
        (0, import_fs.readFileSync)(import_path.default.join(dependencyPath, "package.json"), "utf-8")
      );
      if (json.dependencies) {
        for (let [subDependency] of Object.entries(json.dependencies)) {
          await this.unlinkSubDependency(dependency, subDependency);
        }
      }
    } catch (e) {
    }
    console.debug("Unlinking sub dependency", dependency);
    this.dependenciesMap.delete(dependency);
  }
  async addSubDependencies(plugin) {
    const pluginDependencies = Object.keys(plugin.dependencies);
    for (let dependency of pluginDependencies) {
      await this.addSubDependency(plugin.name, dependency);
    }
  }
  async addSubDependency(plugin, dependency) {
    if (!(0, import_dependencyPath.isValidDependencyName)(dependency)) {
      console.error(`Skipping plugin dependency with invalid name: ${dependency}`);
      return;
    }
    if (this.dependenciesMap.has(dependency)) {
      this.dependenciesMap.get(dependency)?.add(plugin);
    } else {
      try {
        this.linkDependency(dependency);
        const json = JSON.parse(
          (0, import_fs.readFileSync)(import_path.default.join(import_installer.pluginInstallPath, dependency, "package.json"), "utf-8")
        );
        if (json.dependencies) {
          Object.keys(json.dependencies).forEach((subDependency) => {
            this.addSubDependency(dependency, subDependency);
          });
        }
        this.dependenciesMap.set(dependency, /* @__PURE__ */ new Set([plugin]));
      } catch (err) {
        console.error(`Error reading package.json ${err} for ${import_path.default.join(import_installer.pluginInstallPath, dependency, "package.json")}`);
      }
    }
  }
  linkDependency(dependency) {
    if (!(0, import_dependencyPath.isValidDependencyName)(dependency)) {
      console.error(`Skipping plugin dependency with invalid name: ${dependency}`);
      return;
    }
    try {
      (0, import_node_fs.accessSync)(import_path.default.join(import_installer.node_modules, dependency), import_node_fs.constants.F_OK);
    } catch (err) {
      try {
        if (dependency.startsWith("@")) {
          const newDependency = dependency.split("@")[0];
          (0, import_node_fs.symlinkSync)(import_path.default.join(import_installer.pluginInstallPath, dependency), import_path.default.join(import_installer.node_modules, newDependency), "dir");
        } else {
          (0, import_node_fs.symlinkSync)(import_path.default.join(import_installer.pluginInstallPath, dependency), import_path.default.join(import_installer.node_modules, dependency), "dir");
        }
      } catch (e) {
      }
    }
  }
  unlinkDependency(dependency) {
    const linkPath = (0, import_dependencyPath.resolveDependencyPath)(import_installer.node_modules, dependency);
    if (linkPath == null) {
      console.error(`Skipping plugin dependency with invalid name: ${dependency}`);
      return;
    }
    try {
      (0, import_node_fs.accessSync)(linkPath, import_node_fs.constants.F_OK);
      if (!this.isPluginLink(linkPath)) {
        console.debug(`Not unlinking ${dependency}: ${linkPath} is not a plugin link`);
        return;
      }
      (0, import_node_fs.unlinkSync)(linkPath);
    } catch (err) {
    }
  }
  // True only for a symlink in node_modules that points into
  // pluginInstallPath, i.e. one that linkDependency() or checkForMigration()
  // made. Everything else in node_modules (pnpm's links for core's own
  // dependencies, real directories) belongs to core and is left alone.
  isPluginLink(linkPath) {
    try {
      if (!(0, import_node_fs.lstatSync)(linkPath).isSymbolicLink()) return false;
      const target = import_path.default.resolve(import_path.default.dirname(linkPath), (0, import_node_fs.readlinkSync)(linkPath));
      if (isInside(import_path.default.resolve(import_installer.pluginInstallPath), target)) return true;
      return isInside((0, import_node_fs.realpathSync)(import_installer.pluginInstallPath), (0, import_node_fs.realpathSync)(linkPath));
    } catch (err) {
      return false;
    }
  }
  async checkLinkedDependencies(plugin) {
    try {
      (0, import_node_fs.accessSync)(import_path.default.join(import_installer.pluginInstallPath, plugin.name), import_node_fs.constants.F_OK);
    } catch (err) {
      console.debug(`Plugin ${plugin.name} is not installed`);
    }
    await this.addSubDependencies(plugin);
    if (!this.dependenciesMap.has(plugin.name)) {
      this.dependenciesMap.set(plugin.name, /* @__PURE__ */ new Set());
    }
  }
}
