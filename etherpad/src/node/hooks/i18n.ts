"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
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
var import_fs = __toESM(require("fs"));
var import_path = __toESM(require("path"));
var import_underscore = __toESM(require("underscore"));
var import_path_exists = __toESM(require("../utils/path_exists"));
var import_Settings = __toESM(require("../utils/Settings"));
const languages = require("languages4translatewiki");
const pluginDefs = require("../../static/js/pluginfw/plugin_defs");
const getAllLocales = /* @__PURE__ */ __name(() => {
  const locales2paths = {};
  const extractLangs = /* @__PURE__ */ __name((dir) => {
    if (!(0, import_path_exists.default)(dir)) return;
    let stat = import_fs.default.lstatSync(dir);
    if (!stat.isDirectory() || stat.isSymbolicLink()) return;
    import_fs.default.readdirSync(dir).forEach((file) => {
      file = import_path.default.resolve(dir, file);
      stat = import_fs.default.lstatSync(file);
      if (stat.isDirectory() || stat.isSymbolicLink()) return;
      const ext = import_path.default.extname(file);
      const locale = import_path.default.basename(file, ext).toLowerCase();
      if (ext === ".json" && languages.isValid(locale)) {
        if (!locales2paths[locale]) locales2paths[locale] = [];
        locales2paths[locale].push(file);
      }
    });
  }, "extractLangs");
  extractLangs(import_path.default.join(import_Settings.default.root, "src/locales"));
  for (const { package: { path: pluginPath } } of Object.values(pluginDefs.plugins)) {
    if (pluginPath.endsWith("/ep_etherpad-lite")) continue;
    extractLangs(import_path.default.join(pluginPath, "locales"));
  }
  const locales = {};
  import_underscore.default.each(locales2paths, (files, langcode) => {
    locales[langcode] = {};
    files.forEach((file) => {
      let fileContents;
      try {
        fileContents = JSON.parse(import_fs.default.readFileSync(file, "utf8"));
      } catch (err) {
        console.error(`failed to read JSON file ${file}: ${err}`);
        throw err;
      }
      import_underscore.default.extend(locales[langcode], fileContents);
    });
  });
  const wrongFormatErr = Error(
    "customLocaleStrings in wrong format. See documentation for Customization for Administrators, under Localization."
  );
  if (import_Settings.default.customLocaleStrings) {
    if (typeof import_Settings.default.customLocaleStrings !== "object") throw wrongFormatErr;
    import_underscore.default.each(import_Settings.default.customLocaleStrings, (overrides, langcode) => {
      if (typeof overrides !== "object") throw wrongFormatErr;
      import_underscore.default.each(overrides, (localeString, key) => {
        if (typeof localeString !== "string") throw wrongFormatErr;
        const locale = locales[langcode];
        if (locale === void 0) {
          const possibleMatches = [];
          let strippedLangcode = "";
          if (langcode.includes("-")) {
            strippedLangcode = langcode.split("-")[0];
          }
          for (const localeInEtherPad of Object.keys(locales)) {
            if (localeInEtherPad.includes(strippedLangcode)) {
              possibleMatches.push(localeInEtherPad);
            }
          }
          throw new Error(`Language code ${langcode} is unknown. Maybe you meant: ${possibleMatches}`);
        }
        locales[langcode][key] = localeString;
      });
    });
  }
  return locales;
}, "getAllLocales");
const getAvailableLangs = /* @__PURE__ */ __name((locales) => {
  const unsorted = {};
  for (const langcode of Object.keys(locales)) {
    unsorted[langcode] = languages.getLanguageInfo(langcode);
  }
  const sorted = Object.entries(unsorted).sort(
    ([, a], [, b]) => (a.nativeName || "").localeCompare(b.nativeName || "", void 0, { sensitivity: "base" })
  );
  const result = {};
  for (const [langcode, info] of sorted) {
    result[langcode] = info;
  }
  return result;
}, "getAvailableLangs");
const generateLocaleIndex = /* @__PURE__ */ __name((locales) => {
  const result = import_underscore.default.clone(locales);
  for (const langcode of Object.keys(locales)) {
    if (langcode !== "en") result[langcode] = `locales/${langcode}.json`;
  }
  return JSON.stringify(result);
}, "generateLocaleIndex");
exports.expressPreSession = async (hookName, { app }) => {
  const locales = getAllLocales();
  const localeIndex = generateLocaleIndex(locales);
  exports.availableLangs = getAvailableLangs(locales);
  exports.locales = locales;
  app.get("/locales/:locale", (req, res) => {
    const locale = req.params.locale.split(".")[0];
    if (Object.prototype.hasOwnProperty.call(exports.availableLangs, locale)) {
      res.setHeader("Cache-Control", `public, max-age=${import_Settings.default.maxAge}`);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.send(`{"${locale}":${JSON.stringify(locales[locale])}}`);
    } else {
      res.status(404).send("Language not available");
    }
  });
  app.get("/locales.json", (req, res) => {
    res.setHeader("Cache-Control", `public, max-age=${import_Settings.default.maxAge}`);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.send(localeIndex);
  });
};
