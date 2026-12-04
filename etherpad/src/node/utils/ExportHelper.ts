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
var import_AttributeMap = __toESM(require("../../static/js/AttributeMap"));
var import_Changeset = require("../../static/js/Changeset");
const { checkValidRev } = require("./checkValidRev");
exports.getPadPlainText = (pad, revNum) => {
  const _analyzeLine = exports._analyzeLine;
  const atext = revNum !== void 0 ? pad.getInternalRevisionAText(checkValidRev(revNum)) : pad.atext;
  const textLines = atext.text.slice(0, -1).split("\n");
  const attribLines = (0, import_Changeset.splitAttributionLines)(atext.attribs, atext.text);
  const apool = pad.pool;
  const pieces = [];
  for (let i = 0; i < textLines.length; i++) {
    const line = _analyzeLine(textLines[i], attribLines[i], apool);
    if (line.listLevel) {
      const numSpaces = line.listLevel * 2 - 1;
      const bullet = "*";
      pieces.push(new Array(numSpaces + 1).join(" "), bullet, " ", line.text, "\n");
    } else {
      pieces.push(line.text, "\n");
    }
  }
  return pieces.join("");
};
exports._analyzeLine = (text, aline, apool) => {
  const line = {};
  let lineMarker = 0;
  line.listLevel = 0;
  if (aline) {
    const [op] = (0, import_Changeset.deserializeOps)(aline);
    if (op != null) {
      const attribs = import_AttributeMap.default.fromString(op.attribs, apool);
      let listType = attribs.get("list");
      if (listType) {
        lineMarker = 1;
        listType = /([a-z]+)([0-9]+)/.exec(listType);
        if (listType) {
          line.listTypeName = listType[1];
          line.listLevel = Number(listType[2]);
        }
      }
      const start = attribs.get("start");
      if (start) {
        line.start = start;
      }
    }
  }
  if (lineMarker) {
    line.text = text.substring(1);
    line.aline = (0, import_Changeset.subattribution)(aline, 1);
  } else {
    line.text = text;
    line.aline = aline;
  }
  return line;
};
exports._encodeWhitespace = (s) => s.replace(/[^\x21-\x7E\s\t\n\r]/gu, (c) => `&#${c.codePointAt(0)};`);
