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
var SkinColors_exports = {};
__export(SkinColors_exports, {
  configuredToolbarColor: () => configuredToolbarColor,
  darkToolbarColor: () => darkToolbarColor
});
module.exports = __toCommonJS(SkinColors_exports);
var import_skin_toolbar_colors = require("../../static/js/skin_toolbar_colors");
const configuredToolbarColor = /* @__PURE__ */ __name((skinName, skinVariants) => {
  if (skinName !== "colibris") return null;
  return (0, import_skin_toolbar_colors.toolbarColorForTokens)((skinVariants || "").split(/\s+/).filter(Boolean));
}, "configuredToolbarColor");
const darkToolbarColor = /* @__PURE__ */ __name((skinName) => {
  if (skinName !== "colibris") return null;
  return (0, import_skin_toolbar_colors.toolbarColorForTokens)(["super-dark-toolbar"]);
}, "darkToolbarColor");
