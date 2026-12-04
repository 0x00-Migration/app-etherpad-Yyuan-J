"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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
var import_Settings = __toESM(require("../utils/Settings"));
var import_log4js = __toESM(require("log4js"));
const stats = require("../stats");
const logger = import_log4js.default.getLogger("ueberDB");
exports.db = null;
exports.init = async () => {
  const { Database } = await import("ueberdb2");
  exports.db = new Database(import_Settings.default.dbType, import_Settings.default.dbSettings, null, logger);
  await exports.db.init();
  if (exports.db.metrics != null) {
    for (const [metric, value] of Object.entries(exports.db.metrics)) {
      if (typeof value !== "number") continue;
      stats.gauge(`ueberdb_${metric}`, () => exports.db.metrics[metric]);
    }
  }
  for (const fn of ["get", "set", "findKeys", "findKeysPaged", "getSub", "setSub", "remove"]) {
    const f = exports.db[fn];
    if (typeof f !== "function") {
      throw new Error(
        `ueberdb2 ${exports.db.constructor.name} is missing required method ${fn}; check that ueberdb2 is at the minimum version pinned in package.json`
      );
    }
    exports[fn] = async (...args) => await f.call(exports.db, ...args);
    Object.setPrototypeOf(exports[fn], Object.getPrototypeOf(f));
    Object.defineProperties(exports[fn], Object.getOwnPropertyDescriptors(f));
  }
};
exports.shutdown = async (hookName, context) => {
  if (exports.db != null) await exports.db.close();
  exports.db = null;
  logger.log("Database closed");
};
