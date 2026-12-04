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
var UpdateCheck_exports = {};
__export(UpdateCheck_exports, {
  check: () => check,
  getLatestVersion: () => getLatestVersion
});
module.exports = __toCommonJS(UpdateCheck_exports);
var import_semver = __toESM(require("semver"));
var import_Settings = __toESM(require("./Settings"));
const headers = {
  "User-Agent": "Etherpad/" + (0, import_Settings.getEpVersion)()
};
const updateInterval = 60 * 60 * 1e3;
let infos;
let lastLoadingTime = null;
let loggedDisabled = false;
const loadEtherpadInformations = /* @__PURE__ */ __name(() => {
  if (lastLoadingTime !== null && Date.now() - lastLoadingTime < updateInterval) {
    return infos;
  }
  return fetch(`${import_Settings.default.updateServer}/info.json`, { headers }).then(async (resp) => {
    if (!resp.ok) throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
    infos = await resp.json();
    if (infos === void 0 || infos === null) {
      await Promise.reject("Could not retrieve current version");
      return;
    }
    lastLoadingTime = Date.now();
    return infos;
  }).catch(async (err) => {
    throw err;
  });
}, "loadEtherpadInformations");
const getLatestVersion = /* @__PURE__ */ __name(() => {
  if (!import_Settings.default.privacy.updateCheck) return void 0;
  needsUpdate().catch();
  return infos?.latestVersion;
}, "getLatestVersion");
const needsUpdate = /* @__PURE__ */ __name(async (cb) => {
  try {
    const info = await loadEtherpadInformations();
    if (import_semver.default.gt(info.latestVersion, (0, import_Settings.getEpVersion)())) {
      if (cb) return cb(true);
    }
  } catch (err) {
    console.error(`Can not perform Etherpad update check: ${err}`);
    if (cb) return cb(false);
  }
}, "needsUpdate");
const check = /* @__PURE__ */ __name(() => {
  if (!import_Settings.default.privacy.updateCheck) {
    if (!loggedDisabled) {
      console.info("Update check disabled by privacy.updateCheck=false (see PRIVACY.md)");
      loggedDisabled = true;
    }
    return;
  }
  needsUpdate((needsUpdate2) => {
    if (needsUpdate2) {
      console.warn(`Update available: Download the actual version ${infos.latestVersion}`);
    }
  }).then(() => {
  });
}, "check");
