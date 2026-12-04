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
var objectAsString_exports = {};
__export(objectAsString_exports, {
  MAX_DEPTH: () => MAX_DEPTH,
  MAX_LENGTH: () => MAX_LENGTH,
  objectAsString: () => objectAsString
});
module.exports = __toCommonJS(objectAsString_exports);
const MAX_DEPTH = 8;
const MAX_LENGTH = 4096;
const renderValue = /* @__PURE__ */ __name((value, depth, budget) => {
  if (Array.isArray(value)) {
    if (depth >= MAX_DEPTH) return "[...]";
    const parts = [];
    for (const item of value) {
      if (budget.left <= 0) {
        parts.push("...");
        break;
      }
      const part = renderValue(item, depth + 1, budget);
      budget.left -= part.length + 1;
      parts.push(part);
    }
    return parts.join(",");
  }
  if (typeof value === "object" && value !== null) {
    return depth >= MAX_DEPTH ? "{...}" : `{${renderObject(value, depth + 1, budget)}}`;
  }
  return `${value}`;
}, "renderValue");
const renderObject = /* @__PURE__ */ __name((obj, depth, budget) => {
  let output = "";
  for (const property in obj) {
    if (budget.left <= 0) return `${output}...`;
    if (!Object.prototype.hasOwnProperty.call(obj, property)) continue;
    const value = obj[property];
    if (typeof value === "function") continue;
    const part = `${property}: ${renderValue(value, depth, budget)}; `;
    budget.left -= part.length;
    output += part;
  }
  return output;
}, "renderObject");
const objectAsString = /* @__PURE__ */ __name((obj) => {
  const output = renderObject(obj, 0, { left: MAX_LENGTH });
  return output.length > MAX_LENGTH ? `${output.slice(0, MAX_LENGTH)}...` : output;
}, "objectAsString");
