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
var ace2_common_exports = {};
__export(ace2_common_exports, {
  binarySearch: () => binarySearch,
  binarySearchInfinite: () => binarySearchInfinite,
  getAssoc: () => getAssoc,
  isNodeText: () => isNodeText,
  noop: () => noop,
  setAssoc: () => setAssoc
});
module.exports = __toCommonJS(ace2_common_exports);
const isNodeText = /* @__PURE__ */ __name((node) => node.nodeType === 3, "isNodeText");
const getAssoc = /* @__PURE__ */ __name((obj, name) => obj[`_magicdom_${name}`], "getAssoc");
const setAssoc = /* @__PURE__ */ __name((obj, name, value) => {
  obj[`_magicdom_${name}`] = value;
}, "setAssoc");
const binarySearch = /* @__PURE__ */ __name((numItems, func) => {
  if (numItems < 1) return 0;
  if (func(0)) return 0;
  if (!func(numItems - 1)) return numItems;
  let low = 0;
  let high = numItems - 1;
  while (high - low > 1) {
    const x = Math.floor((low + high) / 2);
    if (func(x)) high = x;
    else low = x;
  }
  return high;
}, "binarySearch");
const binarySearchInfinite = /* @__PURE__ */ __name((expectedLength, func) => {
  let i = 0;
  while (!func(i)) i += expectedLength;
  return binarySearch(i, func);
}, "binarySearchInfinite");
const noop = /* @__PURE__ */ __name(() => {
}, "noop");
