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
var import_assert = require("assert");
var import_log4js = __toESM(require("log4js"));
var import_Settings = __toESM(require("../../utils/Settings"));
var import_anonymizeIp = require("../../utils/anonymizeIp");
var import_socketOrigin = require("../../utils/socketOrigin");
var import_ReadOnlyManager = __toESM(require("../../db/ReadOnlyManager"));
const httpLogger = import_log4js.default.getLogger("http");
const hooks = require("../../../static/js/pluginfw/hooks");
hooks.deprecationNotices.authFailure = "use the authnFailure and authzFailure hooks instead";
const aCallFirst = /* @__PURE__ */ __name((hookName, context, pred = null) => new Promise((resolve, reject) => {
  hooks.aCallFirst(hookName, context, (err, r) => err != null ? reject(err) : resolve(r), pred);
}), "aCallFirst");
const aCallFirst0 = (
  // @ts-ignore
  /* @__PURE__ */ __name(async (hookName, context, pred = null) => (await aCallFirst(hookName, context, pred))[0], "aCallFirst0")
);
const regenerateSessionPreservingData = /* @__PURE__ */ __name((req) => new Promise((resolve, reject) => {
  const { cookie, ...data } = req.session;
  req.session.regenerate((err) => {
    if (err) return reject(err);
    Object.assign(req.session, data);
    req.session.save((saveErr) => saveErr != null ? reject(saveErr) : resolve());
  });
}), "regenerateSessionPreservingData");
exports.normalizeAuthzLevel = (level) => {
  if (!level) return false;
  switch (level) {
    case true:
      return "create";
    case "readOnly":
    case "modify":
    case "create":
      return level;
    default:
      httpLogger.warn(`Unknown authorization level '${level}', denying access`);
  }
  return false;
};
exports.userCanModify = (padId, req) => {
  if (import_ReadOnlyManager.default.isReadOnlyId(padId)) return false;
  if (!import_Settings.default.requireAuthentication) return true;
  const { session: { user } = {} } = req;
  if (!user || user.readOnly) return false;
  (0, import_assert.strict)(user.padAuthorizations);
  const level = exports.normalizeAuthzLevel(user.padAuthorizations[padId]);
  return level && level !== "readOnly";
};
exports.authnFailureDelayMs = 1e3;
const staticResources = [
  /^\/padbootstrap-[a-zA-Z0-9]+\.min\.js$/,
  /^\/timeSliderBootstrap-[a-zA-Z0-9]+\.min\.js$/,
  /^\/manifest.json$/
];
const sendAdminAuthorized = /* @__PURE__ */ __name((req, res) => {
  if (req.method === "GET" && req.path.toLowerCase() === "/admin-auth/socket-token") {
    res.set("Cache-Control", "no-store");
    res.json({ token: (0, import_socketOrigin.adminSocketToken)(req.sessionID) });
    return;
  }
  res.status(200).send("Authorized");
}, "sendAdminAuthorized");
const sendPadSocketToken = /* @__PURE__ */ __name((req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ token: (0, import_socketOrigin.padSocketToken)((0, import_socketOrigin.padCredentialBinding)(req, import_Settings.default.cookie?.prefix || "")) });
}, "sendPadSocketToken");
const checkAccess = /* @__PURE__ */ __name(async (req, res, next) => {
  if (req.method === "GET" && req.path === "/pad-socket-token") return sendPadSocketToken(req, res);
  const requireAdmin = req.path.toLowerCase().startsWith("/admin-auth");
  for (const staticResource of staticResources) {
    if (req.path.match(staticResource)) {
      console.log(`Loading [${staticResource}] ${req.path}`);
      return next();
    }
  }
  let results;
  let skip = false;
  const preAuthorizeNext = /* @__PURE__ */ __name((...args) => {
    skip = true;
    next(...args);
  }, "preAuthorizeNext");
  try {
    results = await aCallFirst(
      "preAuthorize",
      { req, res, next: preAuthorizeNext },
      // This predicate will cause aCallFirst to call the hook functions one at a time until one
      // of them returns a non-empty list, with an exception: If the request is for an /admin
      // page, truthy entries are filtered out before checking to see whether the list is empty.
      // This prevents plugin authors from accidentally granting admin privileges to the general
      // public.
      // @ts-ignore
      (r) => skip || r != null && r.filter((x) => !requireAdmin || !x).length > 0
    );
  } catch (err) {
    httpLogger.error(`Error in preAuthorize hook: ${err.stack || err.toString()}`);
    if (!skip) res.status(500).send("Internal Server Error");
    return;
  }
  if (skip) return;
  if (requireAdmin) {
    results = results.filter((x) => !x);
  }
  if (results.length > 0) {
    if (results.every((x) => x)) return next();
    if (await aCallFirst0("preAuthzFailure", { req, res })) return;
    return res.status(403).send("Forbidden");
  }
  const authorize = /* @__PURE__ */ __name(async () => {
    const grant = /* @__PURE__ */ __name(async (level) => {
      level = exports.normalizeAuthzLevel(level);
      if (!level) return false;
      const user = req.session.user;
      if (user == null) return true;
      const encodedPadId = (req.path.match(/^\/p\/([^/]*)/) || [])[1];
      if (encodedPadId == null) return true;
      let padId = decodeURIComponent(encodedPadId);
      if (import_ReadOnlyManager.default.isReadOnlyId(padId)) {
        padId = await import_ReadOnlyManager.default.getPadId(padId);
        if (padId == null) return false;
      }
      if (user.padAuthorizations == null) user.padAuthorizations = {};
      user.padAuthorizations[padId] = level;
      return true;
    }, "grant");
    const isAuthenticated = req.session && req.session.user;
    if (isAuthenticated && req.session.user.is_admin) return await grant("create");
    const requireAuthn = requireAdmin || import_Settings.default.requireAuthentication;
    if (!requireAuthn) return await grant("create");
    if (!isAuthenticated) return await grant(false);
    if (requireAdmin && !req.session.user.is_admin) return await grant(false);
    if (!import_Settings.default.requireAuthorization) return await grant("create");
    return await grant(await aCallFirst0("authorize", { req, res, next, resource: req.path }));
  }, "authorize");
  if (await authorize()) {
    if (requireAdmin) return sendAdminAuthorized(req, res);
    return next();
  }
  if (import_Settings.default.users == null) import_Settings.default.users = {};
  const ctx = { req, res, users: import_Settings.default.users, next };
  const prevUser = req.session != null ? req.session.user : null;
  const httpBasicAuth = req.headers.authorization && req.headers.authorization.startsWith("Basic ");
  if (httpBasicAuth) {
    const userpass = Buffer.from(req.headers.authorization.split(" ")[1], "base64").toString().split(":");
    ctx.username = userpass.shift();
    if (ctx.username === "__proto__") ctx.username = null;
    ctx.password = userpass.join(":");
  }
  if (!await aCallFirst0("authenticate", ctx)) {
    const { [ctx.username]: { password } = {} } = import_Settings.default.users;
    if (!httpBasicAuth || !ctx.username || password == null || password.toString() === "" || password.toString() !== ctx.password) {
      httpLogger.info(
        `Failed authentication from IP ${(0, import_anonymizeIp.anonymizeIp)(req.ip, import_Settings.default.ipLogging)}`
      );
      if (await aCallFirst0("authnFailure", { req, res })) return;
      if (await aCallFirst0("authFailure", { req, res, next })) return;
      if (!requireAdmin) {
        res.header("WWW-Authenticate", 'Basic realm="Protected Area"');
      }
      await new Promise((resolve) => setTimeout(resolve, exports.authnFailureDelayMs));
      res.status(401).send("Authentication Required");
      return;
    }
    if (ctx.username === "__proto__" || ctx.username === "constructor" || ctx.username === "prototype") {
      res.end(403);
      return;
    }
    import_Settings.default.users[ctx.username].username = ctx.username;
    req.session.user = { ...import_Settings.default.users[ctx.username] };
    delete req.session.user.password;
  }
  if (req.session.user == null) {
    httpLogger.error("authenticate hook failed to add user settings to session");
    return res.status(500).send("Internal Server Error");
  }
  const identityChanged = prevUser == null || prevUser.username !== req.session.user.username || !!prevUser.is_admin !== !!req.session.user.is_admin;
  if (identityChanged && typeof req.session.regenerate === "function") {
    try {
      await regenerateSessionPreservingData(req);
    } catch (err) {
      httpLogger.error(`failed to regenerate session on authentication: ${err}`);
      return res.status(500).send("Internal Server Error");
    }
  }
  const { username = "<no username>" } = req.session.user;
  httpLogger.info(
    `Successful authentication from IP ${(0, import_anonymizeIp.anonymizeIp)(req.ip, import_Settings.default.ipLogging)} for user ${username}`
  );
  const auth = await authorize();
  if (auth && !requireAdmin) return next();
  if (auth && requireAdmin) return sendAdminAuthorized(req, res);
  if (await aCallFirst0("authzFailure", { req, res })) return;
  if (await aCallFirst0("authFailure", { req, res, next })) return;
  res.status(403).send("Forbidden");
}, "checkAccess");
exports.checkAccess = (req, res, next) => {
  checkAccess(req, res, next).catch((err) => next(err || new Error(err)));
};
