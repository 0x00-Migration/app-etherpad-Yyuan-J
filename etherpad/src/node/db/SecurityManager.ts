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
var import_ReadOnlyManager = __toESM(require("./ReadOnlyManager"));
var import_Settings = __toESM(require("../utils/Settings"));
var import_pad_utils = __toESM(require("../../static/js/pad_utils"));
const authorManager = require("./AuthorManager");
const hooks = require("../../static/js/pluginfw/hooks");
const padManager = require("./PadManager");
const sessionManager = require("./SessionManager");
const webaccess = require("../hooks/express/webaccess");
const log4js = require("log4js");
const authLogger = log4js.getLogger("auth");
const DENY = Object.freeze({ accessStatus: "deny" });
exports.checkAccess = async (padID, sessionCookie, token, userSettings) => {
  if (!padID) {
    authLogger.debug("access denied: missing padID");
    return DENY;
  }
  let canCreate = !import_Settings.default.editOnly;
  if (import_ReadOnlyManager.default.isReadOnlyId(padID)) {
    canCreate = false;
    padID = await import_ReadOnlyManager.default.getPadId(padID);
    if (padID == null) {
      authLogger.debug("access denied: read-only pad ID for a pad that does not exist");
      return DENY;
    }
  }
  if (!import_Settings.default.loadTest && import_Settings.default.requireAuthentication) {
    if (userSettings == null) {
      authLogger.debug("access denied: authentication is required");
      return DENY;
    }
    if (userSettings.canCreate != null && !userSettings.canCreate) canCreate = false;
    if (userSettings.readOnly) canCreate = false;
    const padAuthzs = userSettings.padAuthorizations || {};
    const level = webaccess.normalizeAuthzLevel(padAuthzs[padID]);
    if (!level) {
      authLogger.debug("access denied: unauthorized");
      return DENY;
    }
    if (level !== "create") canCreate = false;
  }
  const isFalse = /* @__PURE__ */ __name((x) => x === false, "isFalse");
  if (hooks.callAll("onAccessCheck", { padID, token, sessionCookie }).some(isFalse)) {
    authLogger.debug("access denied: an onAccessCheck hook function returned false");
    return DENY;
  }
  const padExists = await padManager.doesPadExist(padID);
  if (!padExists && !canCreate) {
    authLogger.debug("access denied: user attempted to create a pad, which is prohibited");
    return DENY;
  }
  const sessionAuthorID = await sessionManager.findAuthorID(padID.split("$")[0], sessionCookie);
  if (import_Settings.default.requireSession && !sessionAuthorID) {
    authLogger.debug("access denied: HTTP API session is required");
    return DENY;
  }
  if (!sessionAuthorID && token != null && !import_pad_utils.default.isValidAuthorToken(token)) {
    authLogger.debug("access denied: invalid author token");
    return DENY;
  }
  const grant = /* @__PURE__ */ __name(async () => ({
    accessStatus: "grant",
    authorID: sessionAuthorID || await authorManager.getAuthorId(token, userSettings)
  }), "grant");
  if (!padID.includes("$")) {
    return await grant();
  }
  if (!padExists) {
    if (sessionAuthorID == null) {
      authLogger.debug("access denied: must have an HTTP API session to create a group pad");
      return DENY;
    }
    return await grant();
  }
  const pad = await padManager.getPad(padID);
  if (!pad.getPublicStatus() && sessionAuthorID == null) {
    authLogger.debug("access denied: must have an HTTP API session to access private group pads");
    return DENY;
  }
  return await grant();
};
