"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var ChangesetUtils_exports = {};
__export(ChangesetUtils_exports, {
  buildKeepRange: () => buildKeepRange,
  buildKeepToStartOfRange: () => buildKeepToStartOfRange,
  buildRemoveRange: () => buildRemoveRange,
  numToString: () => numToString,
  parseNum: () => parseNum
});
module.exports = __toCommonJS(ChangesetUtils_exports);
const buildRemoveRange = /* @__PURE__ */ __name((rep, builder, start, end) => {
  const startLineOffset = rep.lines.offsetOfIndex(start[0]);
  const endLineOffset = rep.lines.offsetOfIndex(end[0]);
  if (end[0] > start[0]) {
    builder.remove(endLineOffset - startLineOffset - start[1], end[0] - start[0]);
    builder.remove(end[1]);
  } else {
    builder.remove(end[1] - start[1]);
  }
}, "buildRemoveRange");
const buildKeepRange = /* @__PURE__ */ __name((rep, builder, start, end, attribs, pool) => {
  const startLineOffset = rep.lines.offsetOfIndex(start[0]);
  const endLineOffset = rep.lines.offsetOfIndex(end[0]);
  if (end[0] > start[0]) {
    builder.keep(endLineOffset - startLineOffset - start[1], end[0] - start[0], attribs, pool);
    builder.keep(end[1], 0, attribs, pool);
  } else {
    builder.keep(end[1] - start[1], 0, attribs, pool);
  }
}, "buildKeepRange");
const buildKeepToStartOfRange = /* @__PURE__ */ __name((rep, builder, start) => {
  const startLineOffset = rep.lines.offsetOfIndex(start[0]);
  builder.keep(startLineOffset, start[0]);
  builder.keep(start[1]);
}, "buildKeepToStartOfRange");
const parseNum = /* @__PURE__ */ __name((str) => parseInt(str, 36), "parseNum");
const numToString = /* @__PURE__ */ __name((num) => num.toString(36).toLowerCase(), "numToString");
