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
var import_Settings = __toESM(require("./Settings"));
const async = require("async");
const fs = require("fs").promises;
const log4js = require("log4js");
const os = require("os");
const path = require("path");
const runCmd = require("./run_cmd");
const logger = log4js.getLogger("LibreOffice");
const doConvertTask = /* @__PURE__ */ __name(async (task) => {
  const tmpDir = os.tmpdir();
  const p = runCmd([
    import_Settings.default.soffice,
    "--headless",
    "--invisible",
    "--nologo",
    "--nolockcheck",
    "--writer",
    "--convert-to",
    task.type,
    task.srcFile,
    "--outdir",
    tmpDir
  ], { stdio: [
    null,
    // @ts-ignore
    (line) => logger.info(`[${p.child.pid}] stdout: ${line}`),
    // @ts-ignore
    (line) => logger.error(`[${p.child.pid}] stderr: ${line}`)
  ] });
  logger.info(`[${p.child.pid}] Converting ${task.srcFile} to ${task.type} in ${tmpDir}`);
  const hangTimeout = setTimeout(() => {
    logger.error(`[${p.child.pid}] Conversion timed out; killing LibreOffice...`);
    p.child.kill();
  }, 12e4);
  try {
    await p;
  } catch (err) {
    logger.error(`[${p.child.pid}] Conversion failed: ${err.stack || err}`);
    throw err;
  } finally {
    clearTimeout(hangTimeout);
  }
  logger.info(`[${p.child.pid}] Conversion done.`);
  const filename = path.basename(task.srcFile);
  const sourceFile = `${filename.substr(0, filename.lastIndexOf("."))}.${task.fileExtension}`;
  const sourcePath = path.join(tmpDir, sourceFile);
  logger.debug(`Renaming ${sourcePath} to ${task.destFile}`);
  await fs.rename(sourcePath, task.destFile);
}, "doConvertTask");
const queue = async.queue(doConvertTask, 1);
exports.convertFile = async (srcFile, destFile, type) => {
  const fileExtension = type;
  if (type === "html") {
    if (path.extname(srcFile).toLowerCase() === ".doc") {
      type = "html";
    }
    if (path.extname(srcFile).toLowerCase() === ".pdf") {
      type = "html:XHTML Draw File";
    }
  }
  if (type === "doc") {
    const intermediateFile = destFile.replace(/\.doc$/, ".odt");
    await queue.pushAsync({ srcFile, destFile: intermediateFile, type: "odt", fileExtension: "odt" });
    await queue.pushAsync({ srcFile: intermediateFile, destFile, type, fileExtension });
  } else {
    await queue.pushAsync({ srcFile, destFile, type, fileExtension });
  }
};
