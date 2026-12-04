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
var refSafety_exports = {};
__export(refSafety_exports, {
  assertValidTag: () => assertValidTag,
  isValidTag: () => isValidTag,
  refsTagsForm: () => refsTagsForm
});
module.exports = __toCommonJS(refSafety_exports);
const FORBIDDEN_CHARS = /[\s\x00~^:?*\[\\]/;
const isValidTag = /* @__PURE__ */ __name((tag) => {
  if (typeof tag !== "string") return false;
  if (tag.length === 0 || tag.length > 200) return false;
  if (tag.startsWith("-") || tag.startsWith(".")) return false;
  if (FORBIDDEN_CHARS.test(tag)) return false;
  if (tag.includes("..")) return false;
  return true;
}, "isValidTag");
const assertValidTag = /* @__PURE__ */ __name((tag) => {
  if (!isValidTag(tag)) throw new Error(`unsafe release tag: ${JSON.stringify(tag)}`);
  return tag;
}, "assertValidTag");
const refsTagsForm = /* @__PURE__ */ __name((tag) => `refs/tags/${tag}`, "refsTagsForm");
