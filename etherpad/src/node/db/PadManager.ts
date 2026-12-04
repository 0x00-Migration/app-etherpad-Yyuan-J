"use strict";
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
var import_Settings = __toESM(require("../utils/Settings"));
const CustomError = require("../utils/customError");
const Pad = require("../db/Pad");
const db = require("./DB");
const globalPads = {
  get(name) {
    return this[`:${name}`];
  },
  set(name, value) {
    this[`:${name}`] = value;
  },
  remove(name) {
    delete this[`:${name}`];
  }
};
const padList = new class {
  _cachedList;
  _list;
  _loaded;
  constructor() {
    this._cachedList = null;
    this._list = /* @__PURE__ */ new Set();
    this._loaded = null;
  }
  /**
   * Returns all pads in alphabetical order as array.
   * @returns {Promise<string[]>} A promise that resolves to an array of pad IDs.
   */
  async getPads() {
    if (!this._loaded) {
      this._loaded = (async () => {
        const dbData = await db.findKeys("pad:*", "*:*:*");
        if (dbData == null) return;
        for (const val of dbData) this.addPad(val.replace(/^pad:/, ""));
      })();
    }
    await this._loaded;
    if (!this._cachedList) this._cachedList = [...this._list].sort();
    return this._cachedList;
  }
  addPad(name) {
    if (this._list.has(name)) return;
    this._list.add(name);
    this._cachedList = null;
  }
  removePad(name) {
    if (!this._list.has(name)) return;
    this._list.delete(name);
    this._cachedList = null;
  }
}();
exports.getPad = async (id, text, authorId = "") => {
  if (!exports.isValidPadId(id) && !await exports.doesPadExist(id)) {
    throw new CustomError(`${id} is not a valid padId`, "apierror");
  }
  if (text != null) {
    if (typeof text !== "string") {
      throw new CustomError("text is not a string", "apierror");
    }
    if (text.length > 1e5) {
      throw new CustomError("text must be less than 100k chars", "apierror");
    }
  }
  let pad = globalPads.get(id);
  if (pad != null) {
    return pad;
  }
  pad = new Pad.Pad(id);
  await pad.init(text, authorId);
  globalPads.set(id, pad);
  padList.addPad(id);
  return pad;
};
exports.listAllPads = async () => {
  const padIDs = await padList.getPads();
  return { padIDs };
};
exports.doesPadExist = async (padId) => {
  const value = await db.get(`pad:${padId}`);
  return value != null && value.atext;
};
exports.doesPadExists = exports.doesPadExist;
const padIdTransforms = [
  [/\s+/g, "_"],
  [/:+/g, "_"]
];
exports.sanitizePadId = async (padId) => {
  for (let i = 0, n = padIdTransforms.length; i < n; ++i) {
    const exists = await exports.doesPadExist(padId);
    if (exists) {
      return padId;
    }
    const [from, to] = padIdTransforms[i];
    padId = padId.replace(from, to);
  }
  if (import_Settings.default.lowerCasePadIds) padId = padId.toLowerCase();
  return padId;
};
const dotSegmentPadId = /^\.{1,2}$/;
exports.isValidPadId = (padId) => /^(g.[a-zA-Z0-9]{16}\$)?[^$:]{1,50}$/.test(padId) && !dotSegmentPadId.test(padId);
exports.removePad = async (padId) => {
  const p = db.remove(`pad:${padId}`);
  exports.unloadPad(padId);
  padList.removePad(padId);
  await p;
};
exports.unloadPad = (padId) => {
  globalPads.remove(padId);
};
