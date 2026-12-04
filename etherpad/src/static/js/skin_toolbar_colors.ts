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
var skin_toolbar_colors_exports = {};
__export(skin_toolbar_colors_exports, {
  COLIBRIS_DEFAULT_TOOLBAR_COLOR: () => COLIBRIS_DEFAULT_TOOLBAR_COLOR,
  TOOLBAR_COLORS_IN_CSS_ORDER: () => TOOLBAR_COLORS_IN_CSS_ORDER,
  toolbarColorForTokens: () => toolbarColorForTokens
});
module.exports = __toCommonJS(skin_toolbar_colors_exports);
const TOOLBAR_COLORS_IN_CSS_ORDER = [
  ["super-light-toolbar", "#ffffff"],
  ["light-toolbar", "#f2f3f4"],
  ["super-dark-toolbar", "#485365"],
  ["dark-toolbar", "#576273"]
];
const COLIBRIS_DEFAULT_TOOLBAR_COLOR = "#ffffff";
const toolbarColorForTokens = /* @__PURE__ */ __name((tokens) => {
  const set = new Set(tokens);
  let color = COLIBRIS_DEFAULT_TOOLBAR_COLOR;
  for (const [variant, c] of TOOLBAR_COLORS_IN_CSS_ORDER) {
    if (set.has(variant)) color = c;
  }
  return color;
}, "toolbarColorForTokens");
