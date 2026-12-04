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
var import_node_crypto = __toESM(require("node:crypto"));
var import_randomstring = __toESM(require("../utils/randomstring"));
const DB = require("./DB");
const getDeletionTokenKey = /* @__PURE__ */ __name((padId) => `pad:${padId}:deletionToken`, "getDeletionTokenKey");
const hashDeletionToken = /* @__PURE__ */ __name((deletionToken) => import_node_crypto.default.createHash("sha256").update(deletionToken, "utf8").digest(), "hashDeletionToken");
const inflight = /* @__PURE__ */ new Map();
const withPadTokenLock = /* @__PURE__ */ __name((padId, fn) => {
  const prior = inflight.get(padId);
  const next = (prior || Promise.resolve()).then(fn);
  const tracked = next.finally(() => {
    if (inflight.get(padId) === tracked) inflight.delete(padId);
  });
  inflight.set(padId, tracked);
  return next;
}, "withPadTokenLock");
exports.createDeletionTokenIfAbsent = async (padId) => await withPadTokenLock(padId, async () => {
  if (await DB.db.get(getDeletionTokenKey(padId)) != null) return null;
  const deletionToken = (0, import_randomstring.default)(32);
  await DB.db.set(getDeletionTokenKey(padId), {
    createdAt: Date.now(),
    hash: hashDeletionToken(deletionToken).toString("hex")
  });
  return deletionToken;
});
exports.isValidDeletionToken = async (padId, deletionToken) => {
  if (typeof deletionToken !== "string" || deletionToken === "") return false;
  const storedToken = await DB.db.get(getDeletionTokenKey(padId));
  if (storedToken == null || typeof storedToken.hash !== "string") return false;
  const expected = Buffer.from(storedToken.hash, "hex");
  const actual = hashDeletionToken(deletionToken);
  return expected.length === actual.length && import_node_crypto.default.timingSafeEqual(expected, actual);
};
exports.transferDeletionToken = async (srcPadId, dstPadId) => await withPadTokenLock(dstPadId, async () => {
  const stored = await DB.db.get(getDeletionTokenKey(srcPadId));
  if (stored == null) return;
  if (await DB.db.get(getDeletionTokenKey(dstPadId)) != null) return;
  await DB.db.set(getDeletionTokenKey(dstPadId), stored);
});
exports.removeDeletionToken = async (padId) => await DB.db.remove(getDeletionTokenKey(padId));
