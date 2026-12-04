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
var import_log4js = __toESM(require("log4js"));
var import_AttributeMap = __toESM(require("../../static/js/AttributeMap"));
var import_Changeset = require("../../static/js/Changeset");
var import_jsdom = __toESM(require("jsdom"));
var import_Builder = require("../../static/js/Builder");
var import_SystemAuthor = require("./SystemAuthor");
const contentcollector = require("../../static/js/contentcollector");
const apiLogger = import_log4js.default.getLogger("ImportHtml");
let processor;
exports.setPadHTML = async (pad, html, authorId = "") => {
  if (processor == null) {
    const [{ rehype }, { default: minifyWhitespace }] = await Promise.all([import("rehype"), import("rehype-minify-whitespace")]);
    processor = rehype().use(minifyWhitespace, { newlines: false });
  }
  html = String(await processor.process(html));
  const { window: { document } } = new import_jsdom.default.JSDOM(html);
  document.body.appendChild(document.createElement("p"));
  apiLogger.debug("html:");
  apiLogger.debug(html);
  const cc = contentcollector.makeContentCollector(true, null, pad.pool);
  try {
    cc.collectContent(document.body);
  } catch (err) {
    apiLogger.warn(`Error processing HTML: ${err.stack || err}`);
    throw err;
  }
  const result = cc.finish();
  apiLogger.debug("Lines:");
  let i;
  for (i = 0; i < result.lines.length; i++) {
    apiLogger.debug(`Line ${i + 1} text: ${result.lines[i]}`);
    apiLogger.debug(`Line ${i + 1} attributes: ${result.lineAttribs[i]}`);
  }
  const newText = result.lines.join("\n");
  apiLogger.debug("newText:");
  apiLogger.debug(newText);
  const newAttribs = `${result.lineAttribs.join("|1+1")}|1+1`;
  const builder = new import_Builder.Builder(1);
  const effectiveAuthorId = newText.length > 0 && !authorId ? import_SystemAuthor.SYSTEM_AUTHOR_ID : authorId;
  let textIndex = 0;
  const newTextStart = 0;
  const newTextEnd = newText.length;
  for (const op of (0, import_Changeset.deserializeOps)(newAttribs)) {
    const nextIndex = textIndex + op.chars;
    if (!(nextIndex <= newTextStart || textIndex >= newTextEnd)) {
      const start = Math.max(newTextStart, textIndex);
      const end = Math.min(newTextEnd, nextIndex);
      let mergedAttribs = op.attribs;
      if (effectiveAuthorId) {
        mergedAttribs = import_AttributeMap.default.fromString(op.attribs, pad.pool).set("author", effectiveAuthorId).toString();
      }
      builder.insert(newText.substring(start, end), mergedAttribs);
    }
    textIndex = nextIndex;
  }
  const theChangeset = builder.toString();
  apiLogger.debug(`The changeset: ${theChangeset}`);
  await pad.setText("\n", effectiveAuthorId);
  await pad.appendRevision(theChangeset, effectiveAuthorId);
};
