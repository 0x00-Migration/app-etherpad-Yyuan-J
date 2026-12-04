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
var updateStatus_exports = {};
__export(updateStatus_exports, {
  _resetBadgeCacheForTests: () => _resetBadgeCacheForTests,
  _setBadgeCacheCapForTests: () => _setBadgeCacheCapForTests,
  expressCreateServer: () => expressCreateServer,
  firstAuthorOf: () => firstAuthorOf,
  resolveRequestAuthor: () => resolveRequestAuthor
});
module.exports = __toCommonJS(updateStatus_exports);
var import_node_path = __toESM(require("node:path"));
var import_lru_cache = require("lru-cache");
var import_Settings = __toESM(require("../../utils/Settings"));
var import_updater = require("../../updater");
var import_UpdatePolicy = require("../../updater/UpdatePolicy");
var import_versionCompare = require("../../updater/versionCompare");
var import_state = require("../../updater/state");
var import_lock = require("../../updater/lock");
var import_MaintenanceWindow = require("../../updater/MaintenanceWindow");
const firstAuthorOf = /* @__PURE__ */ __name((pad) => {
  const num2attrib = pad?.pool?.numToAttrib;
  if (!num2attrib) return null;
  const keys = Object.keys(num2attrib).map(Number).sort((a, b) => a - b);
  for (const k of keys) {
    const a = num2attrib[k];
    if (Array.isArray(a) && a[0] === "author" && typeof a[1] === "string" && a[1] !== "") {
      return a[1];
    }
  }
  return null;
}, "firstAuthorOf");
const resolveRequestAuthor = /* @__PURE__ */ __name(async (req) => {
  try {
    const cookiePrefix = import_Settings.default.cookie?.prefix ?? "";
    const token = req?.cookies?.[`${cookiePrefix}token`];
    if (typeof token !== "string" || token === "") return null;
    const authorManagerMod = await import("../../db/AuthorManager");
    const authorManager = authorManagerMod.default ?? authorManagerMod;
    if (typeof authorManager.getAuthorId !== "function") return null;
    const authorId = await authorManager.getAuthorId(token, req?.session?.user);
    return typeof authorId === "string" && authorId !== "" ? authorId : null;
  } catch {
    return null;
  }
}, "resolveRequestAuthor");
const EMPTY = { outdated: null, isFirstAuthor: false };
const TTL_MS = 60 * 1e3;
let cache = new import_lru_cache.LRUCache({ max: 1e3 });
const inFlight = /* @__PURE__ */ new Map();
const _setBadgeCacheCapForTests = /* @__PURE__ */ __name((max) => {
  cache = new import_lru_cache.LRUCache({ max });
}, "_setBadgeCacheCapForTests");
const _resetBadgeCacheForTests = /* @__PURE__ */ __name(() => {
  cache.clear();
  inFlight.clear();
}, "_resetBadgeCacheForTests");
const computeOutdated = /* @__PURE__ */ __name(async (padId, authorId) => {
  const state = await (0, import_state.loadState)((0, import_updater.stateFilePath)());
  if (!state.latest) return EMPTY;
  const current = (0, import_Settings.getEpVersion)();
  if (!(0, import_versionCompare.isMinorOrMoreBehind)(current, state.latest.version)) return EMPTY;
  if (!padId || !authorId) return EMPTY;
  const padManagerMod = await import("../../db/PadManager");
  const padManager = padManagerMod.default ?? padManagerMod;
  if (typeof padManager.isValidPadId !== "function" || !padManager.isValidPadId(padId)) return EMPTY;
  if (!await padManager.doesPadExist(padId)) return EMPTY;
  const pad = await padManager.getPad(padId);
  if (firstAuthorOf(pad) !== authorId) return EMPTY;
  return { outdated: "minor", isFirstAuthor: true };
}, "computeOutdated");
const wrapAsync = /* @__PURE__ */ __name((fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch((err) => next(err));
}, "wrapAsync");
const sanitizeExecution = /* @__PURE__ */ __name((e) => {
  if (!e || typeof e !== "object" || typeof e.status !== "string") return { status: "idle" };
  return { status: e.status };
}, "sanitizeExecution");
const sanitizeLastResult = /* @__PURE__ */ __name((r) => {
  if (r === null) return null;
  if (!r || typeof r !== "object" || typeof r.outcome !== "string") return null;
  return { outcome: r.outcome, at: typeof r.at === "string" ? r.at : null };
}, "sanitizeLastResult");
const expressCreateServer = /* @__PURE__ */ __name((_hookName, { app }, cb) => {
  if (import_Settings.default.updates.tier === "off") return cb();
  app.get("/api/version-status", wrapAsync(async (req, res) => {
    const padId = typeof req.query.padId === "string" ? req.query.padId : null;
    const authorId = await resolveRequestAuthor(req);
    const key = `${padId ?? ""}|${authorId ?? ""}`;
    const now = Date.now();
    const hit = cache.get(key);
    if (hit && now - hit.at <= TTL_MS) {
      res.json(hit.value);
      return;
    }
    let flight = inFlight.get(key);
    if (!flight) {
      flight = computeOutdated(padId, authorId).finally(() => {
        inFlight.delete(key);
      });
      inFlight.set(key, flight);
    }
    const value = await flight;
    cache.set(key, { value, at: now });
    res.json(value);
  }));
  app.get("/admin/update/status", wrapAsync(async (req, res) => {
    const isAdmin = !!req.session?.user?.is_admin;
    if (import_Settings.default.updates.requireAdminForStatus) {
      const user = req.session?.user;
      if (!user) return res.status(401).send("Authentication required");
      if (!user.is_admin) return res.status(403).send("Forbidden");
    }
    const state = await (0, import_updater.resolveStalePendingVerification)();
    const current = (0, import_Settings.getEpVersion)();
    const installMethod = (0, import_updater.getDetectedInstallMethod)();
    const policy = state.latest ? (0, import_UpdatePolicy.evaluatePolicy)({
      installMethod,
      tier: import_Settings.default.updates.tier,
      current,
      latest: state.latest.version,
      executionStatus: state.execution.status,
      maintenanceWindow: import_Settings.default.updates.maintenanceWindow
    }) : null;
    const lockHeld = await (0, import_lock.isHeld)(import_node_path.default.join(import_Settings.default.root, "var", "update.lock"));
    const parsedWindow = (0, import_MaintenanceWindow.parseWindow)(import_Settings.default.updates.maintenanceWindow);
    const maintenanceWindow = isAdmin ? parsedWindow : null;
    const nextWindowOpensAt = isAdmin && parsedWindow && import_Settings.default.updates.tier === "autonomous" ? (0, import_MaintenanceWindow.nextWindowStart)(/* @__PURE__ */ new Date(), parsedWindow).toISOString() : null;
    const execution = isAdmin ? state.execution : sanitizeExecution(state.execution);
    const lastResult = isAdmin ? state.lastResult : sanitizeLastResult(state.lastResult);
    res.json({
      currentVersion: current,
      latest: state.latest,
      lastCheckAt: state.lastCheckAt,
      installMethod,
      tier: import_Settings.default.updates.tier,
      policy,
      // PR 2 additions:
      execution,
      lastResult,
      lockHeld,
      // PR 4 additions:
      maintenanceWindow,
      nextWindowOpensAt
    });
  }));
  cb();
}, "expressCreateServer");
