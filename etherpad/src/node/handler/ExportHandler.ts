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
var import_node_crypto = __toESM(require("node:crypto"));
var import_fs = __toESM(require("fs"));
var import_os = __toESM(require("os"));
var import_util = __toESM(require("util"));
const exporthtml = require("../utils/ExportHtml");
const exporttxt = require("../utils/ExportTxt");
const exportEtherpad = require("../utils/ExportEtherpad");
const hooks = require("../../static/js/pluginfw/hooks");
const { checkValidRev } = require("../utils/checkValidRev");
const fsp_writeFile = import_util.default.promisify(import_fs.default.writeFile);
const fsp_unlink = import_util.default.promisify(import_fs.default.unlink);
const tempDirectory = import_os.default.tmpdir();
exports.doExport = async (req, res, padId, readOnlyId, type) => {
  if (req.params.rev !== void 0) {
    req.params.rev = checkValidRev(req.params.rev);
  }
  let fileName = readOnlyId ? readOnlyId : padId;
  const hookFileName = await hooks.aCallFirst("exportFileName", padId);
  if (hookFileName.length) {
    fileName = hookFileName;
  }
  res.attachment(`${fileName}.${type}`);
  if (type === "etherpad") {
    const pad = await exportEtherpad.getPadRaw(padId, readOnlyId, req.params.rev);
    res.send(pad);
  } else if (type === "txt") {
    const txt = await exporttxt.getPadTXTDocument(padId, req.params.rev);
    res.send(txt);
  } else {
    let html = await exporthtml.getPadHTMLDocument(padId, req.params.rev, readOnlyId);
    if (type === "html") {
      const newHTML = await hooks.aCallFirst("exportHTMLSend", html);
      if (newHTML.length) html = newHTML;
      res.send(html);
      return;
    }
    const { sofficeAvailable } = require("../utils/Settings");
    const sofState = sofficeAvailable();
    const goNative = sofState === "no" || sofState === "withoutPDF" && type === "pdf";
    if (goNative) {
      const {
        sanitizeExportHtml: sanitizeExportHtml2,
        extractBody,
        wrapLooseLines,
        dropEmptyBlocks,
        applyMonospaceToCode
      } = require("../utils/ExportSanitizeHtml");
      const bodyHtml = dropEmptyBlocks(sanitizeExportHtml2(extractBody(html)));
      html = null;
      try {
        if (type === "docx") {
          const docxHtml = wrapLooseLines(applyMonospaceToCode(bodyHtml));
          const htmlToDocx = require("html-to-docx");
          const buf = await htmlToDocx(docxHtml);
          res.contentType(
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          );
          res.send(buf);
          return;
        }
        if (type === "pdf") {
          const { htmlToPdfBuffer } = require("../utils/ExportPdfNative");
          const buf = await htmlToPdfBuffer(bodyHtml);
          res.contentType("application/pdf");
          res.send(buf);
          return;
        }
        res.status(500).send(`Cannot export ${type} without soffice configured`);
        return;
      } catch (err) {
        console.error(
          `native ${type} export failed for pad "${padId}":`,
          err && err.stack ? err.stack : err
        );
        res.status(500).send(`Failed to export pad as ${type}.`);
        return;
      }
    }
    const randNum = import_node_crypto.default.randomBytes(16).toString("hex");
    const srcFile = `${tempDirectory}/etherpad_export_${randNum}.html`;
    const { sanitizeExportHtml } = require("../utils/ExportSanitizeHtml");
    await fsp_writeFile(srcFile, sanitizeExportHtml(html));
    html = null;
    const destFile = `${tempDirectory}/etherpad_export_${randNum}.${type}`;
    const result = await hooks.aCallAll("exportConvert", { srcFile, destFile, req, res });
    if (result.length > 0) {
    } else {
      const converter = require("../utils/LibreOffice");
      await converter.convertFile(srcFile, destFile, type);
    }
    try {
      await new Promise((resolve, reject) => {
        res.sendFile(destFile, (err) => err ? reject(err) : resolve());
      });
    } finally {
      const removeTemp = /* @__PURE__ */ __name((file) => fsp_unlink(file).catch((err) => {
        if (err?.code !== "ENOENT") {
          console.warn(`Could not remove export temp file ${file}: ${err?.message || err}`);
        }
      }), "removeTemp");
      await removeTemp(srcFile);
      if (import_os.default.type().indexOf("Windows") > -1) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      await removeTemp(destFile);
    }
  }
};
