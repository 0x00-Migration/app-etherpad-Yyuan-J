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
var import_express = __toESM(require("express"));
var import_objectAsString = require("../../utils/objectAsString");
const log4js = require("log4js");
const clientLogger = log4js.getLogger("client");
const { Formidable } = require("formidable");
const apiHandler = require("../../handler/APIHandler");
const util = require("util");
exports.expressPreSession = async (hookName, { app }) => {
  app.use(import_express.default.json());
  app.post("/ep/pad/connection-diagnostic-info", async (req, res) => {
    if (!req.body || !req.body.diagnosticInfo || typeof req.body.diagnosticInfo !== "object") {
      clientLogger.warn("DIAGNOSTIC-INFO: No diagnostic info provided");
      res.status(400).end("No diagnostic info provided");
      return;
    }
    clientLogger.info(`DIAGNOSTIC-INFO: ${(0, import_objectAsString.objectAsString)(req.body.diagnosticInfo)}`);
    res.end("OK");
  });
  const parseJserrorForm = /* @__PURE__ */ __name(async (req) => {
    const form = new Formidable({
      maxFileSize: 1,
      // Files are not expected. Not sure if 0 means unlimited, so 1 is used.
      // Same limit as express.json(). A real client error report is a few KB;
      // the 20MB formidable default let one unauthenticated request stall the
      // event loop for seconds and write tens of MB to the log.
      maxFieldsSize: 100 * 1024
    });
    const [fields, files] = await form.parse(req);
    return fields.errorInfo;
  }, "parseJserrorForm");
  app.post("/jserror", (req, res, next) => {
    (async () => {
      let errorInfo;
      try {
        errorInfo = await parseJserrorForm(req);
      } catch (err) {
        if (err?.httpCode === 413) {
          clientLogger.warn("Rejected oversized client error report");
          res.status(413).end("Error report too large");
          return;
        }
        throw err;
      }
      const data = JSON.parse(errorInfo);
      clientLogger.warn(`${data.msg} --`, {
        [util.inspect.custom]: (depth, options) => {
          options = Object.assign({}, options, { depth: 10, colors: true });
          return util.inspect(data, options);
        }
      });
      res.end("OK");
    })().catch((err) => next(err || new Error(err)));
  });
  app.get("/api", (req, res) => {
    res.json({ currentVersion: apiHandler.latestApiVersion });
  });
};
