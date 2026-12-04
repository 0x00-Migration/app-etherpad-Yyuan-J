"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var ReadOnlyManager_exports = {};
__export(ReadOnlyManager_exports, {
  default: () => ReadOnlyManager_default
});
module.exports = __toCommonJS(ReadOnlyManager_exports);
var import_randomstring = __toESM(require("../utils/randomstring"));
const db = require("./DB");
const isReadOnlyId = /* @__PURE__ */ __name((id) => id.startsWith("r."), "isReadOnlyId");
const getReadOnlyId = /* @__PURE__ */ __name(async (padId) => {
  let readOnlyId = await db.get(`pad2readonly:${padId}`);
  if (readOnlyId == null) {
    readOnlyId = `r.${(0, import_randomstring.default)(16)}`;
    await Promise.all([
      db.set(`pad2readonly:${padId}`, readOnlyId),
      db.set(`readonly2pad:${readOnlyId}`, padId)
    ]);
  }
  return readOnlyId;
}, "getReadOnlyId");
const getPadId = /* @__PURE__ */ __name(async (readOnlyId) => await db.get(`readonly2pad:${readOnlyId}`), "getPadId");
const getIds = /* @__PURE__ */ __name(async (id) => {
  const readonly = isReadOnlyId(id);
  const readOnlyPadId = readonly ? id : await getReadOnlyId(id);
  const padId = readonly ? await getPadId(id) : id;
  return { readOnlyPadId, padId, readonly };
}, "getIds");
var ReadOnlyManager_default = {
  isReadOnlyId,
  getReadOnlyId,
  getPadId,
  getIds,
  // Export for testing purposes
  __getReadOnlyId: getReadOnlyId,
  // eslint-disable-line no-underscore-dangle
  __getPadId: getPadId
  // eslint-disable-line no-underscore-dangle
};
