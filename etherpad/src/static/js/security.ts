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
var security_exports = {};
__export(security_exports, {
  encodeCSSIdentifier: () => encodeCSSIdentifier,
  encodeCSSString: () => encodeCSSString,
  encodeJavaScriptData: () => encodeJavaScriptData,
  encodeJavaScriptIdentifier: () => encodeJavaScriptIdentifier,
  encodeJavaScriptString: () => encodeJavaScriptString,
  escapeHTML: () => escapeHTML,
  escapeHTMLAttribute: () => escapeHTMLAttribute
});
module.exports = __toCommonJS(security_exports);
const HTML_ENTITY_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
  "/": "&#x2F;"
};
const HTML_CHARACTERS_EXPRESSION = /[&"'<>/]/gm;
const escapeHTML = /* @__PURE__ */ __name((text) => text && text.replace(
  HTML_CHARACTERS_EXPRESSION,
  (c) => HTML_ENTITY_MAP[c] || c
), "escapeHTML");
const HTML_ATTRIBUTE_CHARACTERS_EXPRESSION = /[\x00-\x2F\x3A-\x40\x5B-\x60\x7B-\xFF]/gm;
const escapeHTMLAttribute = /* @__PURE__ */ __name((text) => text && text.replace(
  HTML_ATTRIBUTE_CHARACTERS_EXPRESSION,
  (c) => HTML_ENTITY_MAP[c] || `&#x${`00${c.charCodeAt(0).toString(16)}`.slice(-2)};`
), "escapeHTMLAttribute");
const JAVASCRIPT_CHARACTERS_EXPRESSION = /[\x00-\x2F\x3A-\x40\x5B-\x60\x7B-\xFF\u2028\u2029]/gm;
const encodeJavaScriptIdentifier = /* @__PURE__ */ __name((text) => text && text.replace(
  JAVASCRIPT_CHARACTERS_EXPRESSION,
  (c) => `\\u${`0000${c.charCodeAt(0).toString(16)}`.slice(-4)}`
), "encodeJavaScriptIdentifier");
const encodeJavaScriptString = /* @__PURE__ */ __name((text) => text && `"${encodeJavaScriptIdentifier(text)}"`, "encodeJavaScriptString");
const JSON_STRING_LITERAL_EXPRESSION = /"(?:[^"\\]|\\.)*"/gm;
const encodeJavaScriptData = /* @__PURE__ */ __name((object) => JSON.stringify(object).replace(
  JSON_STRING_LITERAL_EXPRESSION,
  (string) => encodeJavaScriptString(JSON.parse(string))
), "encodeJavaScriptData");
const CSS_CHARACTERS_EXPRESSION = /[\x00-\x2F\x3A-\x40\x5B-\x60\x7B-\xFF]/gm;
const encodeCSSIdentifier = /* @__PURE__ */ __name((text) => text && text.replace(
  CSS_CHARACTERS_EXPRESSION,
  (c) => `\\${`000000${c.charCodeAt(0).toString(16)}`.slice(-6)}`
), "encodeCSSIdentifier");
const encodeCSSString = /* @__PURE__ */ __name((text) => text && `"${encodeCSSIdentifier(text)}"`, "encodeCSSString");
