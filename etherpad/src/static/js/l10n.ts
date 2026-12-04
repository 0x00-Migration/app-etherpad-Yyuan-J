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
var import_html10n = __toESM(require("../js/vendors/html10n"));
let regexpLang;
const cp = (window.clientVars?.cookiePrefix || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
let language = document.cookie.match(new RegExp(`${cp}language=((\\w{2,3})(-\\w+)?)`)) || document.cookie.match(/language=((\w{2,3})(-\w+)?)/);
if (language) regexpLang = language[1];
import_html10n.default.mt.bind("indexed", () => {
  import_html10n.default.localize([regexpLang, navigator.language, "en"]);
});
import_html10n.default.mt.bind("localized", () => {
  document.documentElement.lang = import_html10n.default.getLanguage();
  document.documentElement.dir = import_html10n.default.getDirection();
});
