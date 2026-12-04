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
var import_fs = require("fs");
var import_path = __toESM(require("path"));
var import_Settings = __toESM(require("../utils/Settings"));
var import_os = __toESM(require("os"));
var import_log4js = __toESM(require("log4js"));
const padManager = require("../db/PadManager");
const padMessageHandler = require("./PadMessageHandler");
const { Formidable } = require("formidable");
const importHtml = require("../utils/ImportHtml");
const importEtherpad = require("../utils/ImportEtherpad");
const hooks = require("../../static/js/pluginfw/hooks");
const logger = import_log4js.default.getLogger("ImportHandler");
class ImportError extends Error {
  static {
    __name(this, "ImportError");
  }
  status;
  constructor(status, ...args) {
    super(...args);
    if (Error.captureStackTrace) Error.captureStackTrace(this, ImportError);
    this.name = "ImportError";
    this.status = status;
    const msg = this.message == null ? "" : String(this.message);
    if (status !== "") this.message = msg === "" ? status : `${status}: ${msg}`;
  }
}
const rm = /* @__PURE__ */ __name(async (path2) => {
  try {
    await import_fs.promises.unlink(path2);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
}, "rm");
let converter = null;
let exportExtension = "htm";
if (import_Settings.default.soffice != null) {
  converter = require("../utils/LibreOffice");
  exportExtension = "html";
}
const SOFFICE_ONLY_IMPORT_FORMATS = /* @__PURE__ */ new Set([".pdf", ".odt", ".doc", ".rtf"]);
const tmpDirectory = import_os.default.tmpdir();
const doImport = /* @__PURE__ */ __name(async (req, res, padId, authorId) => {
  const randNum = import_node_crypto.default.randomBytes(16).toString("hex");
  let useConverter = converter != null;
  const form = new Formidable({
    keepExtensions: true,
    uploadDir: tmpDirectory,
    maxFileSize: import_Settings.default.importMaxFileSize
  });
  let srcFile;
  let files;
  let fields;
  try {
    [fields, files] = await form.parse(req);
  } catch (err) {
    logger.warn(`Import failed due to form error: ${err.stack || err}`);
    if (err.code === Formidable.formidableErrors.biggerThanMaxFileSize) {
      throw new ImportError("maxFileSize");
    }
    throw new ImportError("uploadFailed");
  }
  if (!files.file) {
    logger.warn("Import failed because form had no file");
    throw new ImportError("uploadFailed");
  } else {
    srcFile = files.file[0].filepath;
  }
  const fileEnding = import_path.default.extname(files.file[0].originalFilename).toLowerCase();
  const knownFileEndings = [".txt", ".doc", ".docx", ".pdf", ".odt", ".html", ".htm", ".etherpad", ".rtf"];
  const fileEndingUnknown = knownFileEndings.indexOf(fileEnding) < 0;
  if (fileEndingUnknown) {
    if (import_Settings.default.allowUnknownFileEnds === true) {
      const oldSrcFile = srcFile;
      srcFile = import_path.default.join(import_path.default.dirname(srcFile), `${import_path.default.basename(srcFile, fileEnding)}.txt`);
      await import_fs.promises.rename(oldSrcFile, srcFile);
    } else {
      logger.warn(`Not allowing unknown file type to be imported: ${fileEnding}`);
      throw new ImportError("uploadFailed");
    }
  }
  const ccBlockElems = [].concat(...hooks.callAll("ccRegisterBlockElements") || []);
  const ccBlockSet = new Set(ccBlockElems.map((t) => t.toLowerCase()));
  const headingsAreBlocks = ccBlockSet.has("h1");
  if (import_Settings.default.soffice == null && fileEnding === ".docx") {
    const buf = await import_fs.promises.readFile(srcFile);
    const { docxBufferToHtml } = require("../utils/ImportDocxNative");
    const { separateAdjacentHeadingBlocks } = require("../utils/ExportSanitizeHtml");
    let nativeHtml;
    try {
      nativeHtml = await docxBufferToHtml(buf);
      if (!headingsAreBlocks) {
        nativeHtml = separateAdjacentHeadingBlocks(nativeHtml);
      }
    } catch (err) {
      logger.warn(`Native DOCX import failed: ${err.stack || err}`);
      throw new ImportError("convertFailed");
    }
    const pad2 = await padManager.getPad(padId, "\n", authorId);
    try {
      await importHtml.setPadHTML(pad2, nativeHtml, authorId);
    } catch (err) {
      logger.warn(`Error importing native DOCX HTML: ${err.stack || err}`);
      throw new ImportError("convertFailed");
    }
    padManager.unloadPad(padId);
    const reloaded = await padManager.getPad(padId, "\n", authorId);
    padManager.unloadPad(padId);
    await padMessageHandler.updatePadClients(reloaded);
    rm(srcFile);
    return false;
  }
  if (import_Settings.default.soffice == null && SOFFICE_ONLY_IMPORT_FORMATS.has(fileEnding)) {
    logger.warn(`Cannot import ${fileEnding} without soffice configured`);
    throw new ImportError("uploadFailed");
  }
  const destFile = import_path.default.join(tmpDirectory, `etherpad_import_${randNum}.${exportExtension}`);
  const context = { srcFile, destFile, fileEnding, padId, ImportError };
  const importHandledByPlugin = (await hooks.aCallAll("import", context)).some((x) => x);
  const fileIsEtherpad = fileEnding === ".etherpad";
  const fileIsHTML = fileEnding === ".html" || fileEnding === ".htm";
  const fileIsTXT = fileEnding === ".txt";
  let directDatabaseAccess = false;
  if (fileIsEtherpad) {
    const pad2 = await padManager.getPad(padId, "\n", authorId);
    const headCount = pad2.head;
    try {
      if (headCount >= 10) {
        logger.warn("Aborting direct database import attempt of a pad that already has content");
        throw new ImportError("padHasData");
      }
      const text2 = await import_fs.promises.readFile(srcFile, "utf8");
      directDatabaseAccess = true;
      await importEtherpad.setPadRaw(padId, text2, authorId);
    } catch (err) {
      await rm(srcFile);
      if (err.code === "ECREATOR") throw new ImportError("permission", err.message);
      throw err;
    }
  }
  if (!importHandledByPlugin && !directDatabaseAccess) {
    if (fileIsTXT) {
      useConverter = false;
    }
    if (fileIsHTML || !useConverter) {
      await import_fs.promises.rename(srcFile, destFile);
    } else {
      try {
        await converter.convertFile(srcFile, destFile, exportExtension);
      } catch (err) {
        logger.warn(`Converting Error: ${err.stack || err}`);
        throw new ImportError("convertFailed");
      }
    }
  }
  if (!useConverter && !directDatabaseAccess) {
    const buf = await import_fs.promises.readFile(destFile);
    const isAscii = !Array.prototype.some.call(buf, (c) => c > 240);
    if (!isAscii) {
      logger.warn("Attempt to import non-ASCII file");
      throw new ImportError("uploadFailed");
    }
  }
  let pad = await padManager.getPad(padId, "\n", authorId);
  let text;
  if (!directDatabaseAccess) {
    text = await import_fs.promises.readFile(destFile, "utf8");
    if (import_os.default.type().indexOf("Windows") > -1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  if (!directDatabaseAccess) {
    if (importHandledByPlugin || useConverter || fileIsHTML) {
      try {
        const { collapseRedundantBrAfterBlocks } = require("../utils/ExportSanitizeHtml");
        const cleaned = fileIsHTML || useConverter ? collapseRedundantBrAfterBlocks(text) : text;
        await importHtml.setPadHTML(pad, cleaned, authorId);
      } catch (err) {
        logger.warn(`Error importing, possibly caused by malformed HTML: ${err.stack || err}`);
      }
    } else {
      await pad.setText(text, authorId);
    }
  }
  padManager.unloadPad(padId);
  pad = await padManager.getPad(padId, "\n", authorId);
  padManager.unloadPad(padId);
  if (directDatabaseAccess) return true;
  await padMessageHandler.updatePadClients(pad);
  rm(srcFile);
  rm(destFile);
  return false;
}, "doImport");
exports.doImport = async (req, res, padId, authorId = "") => {
  let httpStatus = 200;
  let code = 0;
  let message = "ok";
  let directDatabaseAccess;
  try {
    directDatabaseAccess = await doImport(req, res, padId, authorId);
  } catch (err) {
    const known = err instanceof ImportError && err.status;
    if (!known) logger.error(`Internal error during import: ${err.stack || err}`);
    httpStatus = known ? 400 : 500;
    code = known ? 1 : 2;
    message = known ? err.status : "internalError";
  }
  res.status(httpStatus).json({ code, message, data: { directDatabaseAccess } });
};
