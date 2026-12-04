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
var PadRetention_exports = {};
__export(PadRetention_exports, {
  checkOnOpen: () => checkOnOpen,
  checkPad: () => checkPad,
  expirePad: () => expirePad,
  expressCreateServer: () => expressCreateServer,
  parseConfig: () => parseConfig,
  shutdown: () => shutdown,
  start: () => start,
  stop: () => stop,
  sweep: () => sweep
});
module.exports = __toCommonJS(PadRetention_exports);
var import_log4js = __toESM(require("log4js"));
var import_Settings = __toESM(require("./Settings"));
const db = require("../db/DB");
const padManager = require("../db/PadManager");
const logger = import_log4js.default.getLogger("padRetention");
const DAY_MS = 24 * 60 * 60 * 1e3;
const HOUR_MS = 60 * 60 * 1e3;
const FIRST_SWEEP_DELAY_MS = 60 * 1e3;
const isPositive = /* @__PURE__ */ __name((n) => typeof n === "number" && Number.isFinite(n) && n > 0, "isPositive");
const parseConfig = /* @__PURE__ */ __name((raw = import_Settings.default.padRetention) => {
  if (raw == null || raw.enabled !== true) return null;
  if (!isPositive(raw.deleteAfterDays)) {
    throw new Error(`padRetention.deleteAfterDays must be a positive number, got ${JSON.stringify(raw.deleteAfterDays)}`);
  }
  const warnBeforeDays = raw.warnBeforeDays ?? 0;
  if (typeof warnBeforeDays !== "number" || !Number.isFinite(warnBeforeDays) || warnBeforeDays < 0) {
    throw new Error(`padRetention.warnBeforeDays must be 0 or more, got ${JSON.stringify(raw.warnBeforeDays)}`);
  }
  const sweepIntervalHours = raw.sweepIntervalHours ?? 1;
  if (!isPositive(sweepIntervalHours)) {
    throw new Error(`padRetention.sweepIntervalHours must be a positive number, got ${JSON.stringify(raw.sweepIntervalHours)}`);
  }
  let excludePattern = null;
  if (raw.excludePattern != null && raw.excludePattern !== "") {
    if (typeof raw.excludePattern !== "string") {
      throw new Error("padRetention.excludePattern must be a string or null");
    }
    try {
      excludePattern = new RegExp(raw.excludePattern);
    } catch (err) {
      throw new Error(`padRetention.excludePattern is not a valid regex: ${err.message}`);
    }
  }
  return {
    dryRun: raw.dryRun !== false,
    deleteAfterMs: raw.deleteAfterDays * DAY_MS,
    deleteAfterDays: raw.deleteAfterDays,
    warnBeforeMs: warnBeforeDays * DAY_MS,
    sweepIntervalMs: sweepIntervalHours * HOUR_MS,
    excludeGroupPads: raw.excludeGroupPads !== false,
    excludePattern
  };
}, "parseConfig");
let active = null;
const checkPad = /* @__PURE__ */ __name(async (padId, cfg, now = Date.now()) => {
  if (cfg.excludeGroupPads && padId.includes("$")) return { action: "skip", reason: "group pad" };
  if (cfg.excludePattern != null && cfg.excludePattern.test(padId)) {
    return { action: "skip", reason: "excludePattern" };
  }
  const padRecord = await db.get(`pad:${padId}`);
  if (padRecord == null || padRecord.atext == null) return { action: "skip", reason: "missing" };
  const head = padRecord.head;
  if (typeof head !== "number" || head < 0) return { action: "skip", reason: "no head revision" };
  const lastEdited = await db.getSub(`pad:${padId}:revs:${head}`, ["meta", "timestamp"]);
  if (typeof lastEdited !== "number" || !Number.isFinite(lastEdited)) {
    return { action: "skip", reason: "no timestamp on head revision" };
  }
  const expiresAt = lastEdited + cfg.deleteAfterMs;
  if (lastEdited > now || expiresAt > now) return { action: "keep", expiresAt };
  return { action: "expire", lastEdited };
}, "checkPad");
const inFlight = /* @__PURE__ */ new Map();
const expirePad = /* @__PURE__ */ __name(async (padId, cfg) => {
  const running = inFlight.get(padId);
  if (running != null) return await running;
  const p = (async () => {
    const result = await checkPad(padId, cfg);
    if (result.action !== "expire") return false;
    const lastEdited = new Date(result.lastEdited).toISOString();
    if (cfg.dryRun) {
      logger.info(`dry run: would delete pad ${padId} (last edited ${lastEdited})`);
      return true;
    }
    const pad = await padManager.getPad(padId);
    await pad.remove();
    logger.info(`deleted pad ${padId}: last edited ${lastEdited}, older than deleteAfterDays=${cfg.deleteAfterDays}`);
    return true;
  })();
  inFlight.set(padId, p);
  try {
    return await p;
  } finally {
    inFlight.delete(padId);
  }
}, "expirePad");
const sweep = /* @__PURE__ */ __name(async (cfg, cancelled = () => false) => {
  const started = Date.now();
  const report = { checked: 0, deleted: 0, skipped: 0, errors: 0, durationMs: 0 };
  const { padIDs } = await padManager.listAllPads();
  for (const padId of padIDs) {
    if (cancelled()) break;
    report.checked++;
    try {
      if (await expirePad(padId, cfg)) report.deleted++;
      else report.skipped++;
    } catch (err) {
      report.errors++;
      logger.warn(`could not check pad ${padId}: ${err.stack || err}`);
    }
    await new Promise((resolve) => setImmediate(resolve));
  }
  report.durationMs = Date.now() - started;
  logger.info(`sweep${cfg.dryRun ? " (dry run)" : ""}: checked ${report.checked}, ${cfg.dryRun ? "would delete" : "deleted"} ${report.deleted}, kept or skipped ${report.skipped}, errors ${report.errors}, took ${report.durationMs}ms`);
  return report;
}, "sweep");
const checkOnOpen = /* @__PURE__ */ __name(async (padId, now = Date.now()) => {
  const cfg = active;
  if (cfg == null || cfg.dryRun) return null;
  try {
    const result = await checkPad(padId, cfg, now);
    if (result.action === "expire") {
      if (await expirePad(padId, cfg)) return { state: "expired", deleteAfterDays: cfg.deleteAfterDays };
      return null;
    }
    if (result.action === "keep" && cfg.warnBeforeMs > 0) {
      const msRemaining = result.expiresAt - now;
      if (msRemaining <= cfg.warnBeforeMs) return { state: "expiring", msRemaining };
    }
  } catch (err) {
    logger.warn(`could not check pad ${padId} on open: ${err.stack || err}`);
  }
  return null;
}, "checkOnOpen");
let timer = null;
let sweepRunning = null;
const schedule = /* @__PURE__ */ __name((cfg, delay) => {
  timer = setTimeout(async () => {
    sweepRunning = sweep(cfg, () => active !== cfg).catch((err) => logger.error(`sweep failed: ${err.stack || err}`));
    await sweepRunning;
    sweepRunning = null;
    if (active === cfg) schedule(cfg, cfg.sweepIntervalMs);
  }, delay);
  timer.unref();
}, "schedule");
const start = /* @__PURE__ */ __name(() => {
  stop();
  let cfg;
  try {
    cfg = parseConfig();
  } catch (err) {
    logger.error(`${err.message}. Pad retention is OFF until this is fixed.`);
    return;
  }
  if (cfg == null) return;
  active = cfg;
  logger.info(`pad retention ${cfg.dryRun ? "in DRY RUN (nothing is deleted)" : "ON"}: pads unedited for ${cfg.deleteAfterDays} day(s) ${cfg.dryRun ? "would be" : "are"} deleted`);
  schedule(cfg, FIRST_SWEEP_DELAY_MS);
}, "start");
const stop = /* @__PURE__ */ __name(() => {
  active = null;
  if (timer != null) clearTimeout(timer);
  timer = null;
}, "stop");
const expressCreateServer = /* @__PURE__ */ __name(() => {
  start();
}, "expressCreateServer");
const shutdown = /* @__PURE__ */ __name(async () => {
  stop();
  if (sweepRunning != null) await sweepRunning;
}, "shutdown");
