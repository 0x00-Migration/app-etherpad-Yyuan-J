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
var import_Settings = __toESM(require("../../utils/Settings"));
var import_anonymizeIp = require("../../utils/anonymizeIp");
var import_ReadOnlyManager = __toESM(require("../../db/ReadOnlyManager"));
const hasPadAccess = require("../../padaccess");
const exportHandler = require("../../handler/ExportHandler");
const importHandler = require("../../handler/ImportHandler");
const padManager = require("../../db/PadManager");
const rateLimit = require("express-rate-limit");
const securityManager = require("../../db/SecurityManager");
const webaccess = require("./webaccess");
exports.expressCreateServer = (hookName, args, cb) => {
  const limiter = rateLimit({
    ...import_Settings.default.importExportRateLimiting,
    handler: /* @__PURE__ */ __name((request) => {
      if (request.rateLimit.current === request.rateLimit.limit + 1) {
        console.warn(`Import/Export rate limiter triggered on "${request.originalUrl}" for IP address ${(0, import_anonymizeIp.anonymizeIp)(request.ip, import_Settings.default.ipLogging)}`);
      }
    }, "handler")
  });
  args.app.use("/p/:pad{/:rev}/export/:type", limiter);
  args.app.get("/p/:pad{/:rev}/export/:type", (req, res, next) => {
    (async () => {
      const types = ["pdf", "doc", "docx", "txt", "html", "odt", "etherpad"];
      if (types.indexOf(req.params.type) === -1) {
        return next();
      }
      if ((0, import_Settings.exportAvailable)() === "no" && ["odt", "doc"].indexOf(req.params.type) !== -1) {
        console.error(`Impossible to export pad "${req.params.pad}" in ${req.params.type} format. There is no converter configured`);
        res.send("This export is not enabled at this Etherpad instance. Set the path to soffice (LibreOffice) in settings.json to enable this feature");
        return;
      }
      res.header("Access-Control-Allow-Origin", "*");
      if (await hasPadAccess(req, res)) {
        let padId = req.params.pad;
        let readOnlyId = null;
        if (import_ReadOnlyManager.default.isReadOnlyId(padId)) {
          readOnlyId = padId;
          padId = await import_ReadOnlyManager.default.getPadId(readOnlyId);
        }
        const exists = await padManager.doesPadExists(padId);
        if (!exists) {
          console.warn(`Someone tried to export a pad that doesn't exist (${padId})`);
          return next();
        }
        console.log(`Exporting pad "${req.params.pad}" in ${req.params.type} format`);
        await exportHandler.doExport(req, res, padId, readOnlyId, req.params.type);
      }
    })().catch((err) => {
      if (res.headersSent) return next(err || new Error(err));
      res.removeHeader("Content-Disposition");
      if (!err || err.name !== "apierror") console.error("Export error:", err);
      const msg = err && err.message || "Internal Server Error";
      return res.status(500).type("text/plain").send(msg);
    });
  });
  args.app.use("/p/:pad/import", limiter);
  args.app.post("/p/:pad/import", (req, res, next) => {
    (async () => {
      const { session: { user } = {} } = req;
      const p = import_Settings.default.cookie.prefix;
      const { accessStatus, authorID: authorId } = await securityManager.checkAccess(
        req.params.pad,
        req.cookies[`${p}sessionID`] || req.cookies.sessionID,
        req.cookies[`${p}token`] || req.cookies.token,
        user
      );
      if (accessStatus !== "grant" || !webaccess.userCanModify(req.params.pad, req)) {
        return res.status(403).send("Forbidden");
      }
      await importHandler.doImport(req, res, req.params.pad, authorId);
    })().catch((err) => next(err || new Error(err)));
  });
  return cb();
};
