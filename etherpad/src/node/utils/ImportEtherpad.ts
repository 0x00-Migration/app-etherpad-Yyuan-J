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
var import_AttributeMap = __toESM(require("../../static/js/AttributeMap"));
var import_AttributePool = __toESM(require("../../static/js/AttributePool"));
var import_Changeset = require("../../static/js/Changeset");
var import_SmartOpAssembler = require("../../static/js/SmartOpAssembler");
var import_log4js = __toESM(require("log4js"));
var import_SystemAuthor = require("./SystemAuthor");
const { Pad } = require("../db/Pad");
const Stream = require("./Stream");
const authorManager = require("../db/AuthorManager");
const db = require("../db/DB");
const hooks = require("../../static/js/pluginfw/hooks");
const supportedElems = require("../../static/js/contentcollector").supportedElems;
const logger = import_log4js.default.getLogger("ImportEtherpad");
const isValidColorId = /* @__PURE__ */ __name((colorId) => {
  if (typeof colorId === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(colorId)) return true;
  const index = typeof colorId === "string" && /^\d+$/.test(colorId) ? Number(colorId) : colorId;
  return Number.isInteger(index) && index >= 0 && index < authorManager.getColorPalette().length;
}, "isValidColorId");
const isPureNewlineInsert = /* @__PURE__ */ __name((op) => op.lines > 0 && op.chars === op.lines, "isPureNewlineInsert");
const sanitiseOpsString = /* @__PURE__ */ __name((opsStr, pool) => {
  const assem = new import_SmartOpAssembler.SmartOpAssembler();
  let rewrites = 0;
  let touched = false;
  for (const op of (0, import_Changeset.deserializeOps)(opsStr)) {
    if (op.opcode === "+" && !isPureNewlineInsert(op)) {
      const map = import_AttributeMap.default.fromString(op.attribs, pool);
      if (!map.get("author")) {
        map.set("author", import_SystemAuthor.SYSTEM_AUTHOR_ID);
        op.attribs = map.toString();
        rewrites++;
        touched = true;
      }
    }
    assem.append(op);
  }
  assem.endDocument();
  if (!touched) return { ops: opsStr, rewrites: 0 };
  return { ops: assem.toString(), rewrites };
}, "sanitiseOpsString");
const sanitiseChangeset = /* @__PURE__ */ __name((cs, pool) => {
  let unpacked;
  try {
    unpacked = (0, import_Changeset.unpack)(cs);
  } catch {
    return { cs, rewrites: 0 };
  }
  const { ops, rewrites } = sanitiseOpsString(unpacked.ops, pool);
  if (rewrites === 0) return { cs, rewrites: 0 };
  return { cs: (0, import_Changeset.pack)(unpacked.oldLen, unpacked.newLen, ops, unpacked.charBank), rewrites };
}, "sanitiseChangeset");
const sanitiseImportedRecords = /* @__PURE__ */ __name((records, srcPadId) => {
  const padKey = `pad:${srcPadId}`;
  const padRec = records[padKey];
  if (!padRec || !padRec.pool) return 0;
  const escPadId = srcPadId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const revKeyRe = new RegExp(`^pad:${escPadId}:revs:(\\d+)$`);
  const revs = [];
  for (const [k, v] of Object.entries(records)) {
    const m = k.match(revKeyRe);
    if (m && v) revs.push({ n: Number(m[1]), rec: v });
  }
  revs.sort((a, b) => a.n - b.n);
  if (revs.length === 0) return 0;
  const cumulativePool = new import_AttributePool.default().fromJsonable(padRec.pool);
  let runningAText = (0, import_Changeset.makeAText)("\n");
  let totalRewrites = 0;
  for (const { rec } of revs) {
    if (typeof rec.changeset !== "string") continue;
    const { cs, rewrites } = sanitiseChangeset(rec.changeset, cumulativePool);
    if (rewrites > 0) rec.changeset = cs;
    totalRewrites += rewrites;
    runningAText = (0, import_Changeset.applyToAText)(rec.changeset, runningAText, cumulativePool);
    if (rec.meta && (rec.meta.pool || rec.meta.atext)) {
      rec.meta.pool = cumulativePool.toJsonable();
      rec.meta.atext = (0, import_Changeset.cloneAText)(runningAText);
    }
  }
  if (totalRewrites > 0) {
    padRec.atext = (0, import_Changeset.cloneAText)(runningAText);
    padRec.pool = cumulativePool.toJsonable();
  }
  return totalRewrites;
}, "sanitiseImportedRecords");
exports.setPadRaw = async (padId, r, authorId = "") => {
  const { Database } = await import("ueberdb2");
  const records = JSON.parse(r);
  let srcPadId = null;
  for (const k of Object.keys(records)) {
    const parts = k.split(":");
    if (parts[0] === "pad" && parts.length >= 2) {
      srcPadId = parts[1];
      break;
    }
  }
  if (srcPadId != null) {
    const rewritten = sanitiseImportedRecords(records, srcPadId);
    if (rewritten > 0) {
      logger.warn(
        `(pad ${padId}) import contained ${rewritten} unattributed insert op(s); rewriting them with the system author to satisfy the appendRevision invariant. Source pad id: ${srcPadId}.`
      );
    }
  }
  hooks.callAll("ccRegisterBlockElements").forEach((element) => {
    supportedElems.add(element);
  });
  const padKeyPrefixes = [
    ...await hooks.aCallAll("exportEtherpadAdditionalContent"),
    "pad"
  ];
  let originalPadId = null;
  const checkOriginalPadId = /* @__PURE__ */ __name((padId2) => {
    if (originalPadId == null) originalPadId = padId2;
    if (originalPadId !== padId2) throw new Error("unexpected pad ID in record");
  }, "checkOriginalPadId");
  const targetPad = await db.get(`pad:${padId}`);
  const targetRev0 = await db.get(`pad:${padId}:revs:0`);
  const creatorId = targetRev0 != null ? targetRev0.meta?.author ?? "" : authorId;
  const importerIsCreator = targetPad == null || authorId !== "" && creatorId === authorId;
  if (!importerIsCreator && srcPadId != null) {
    const rev0 = records[`pad:${srcPadId}:revs:0`];
    const padRec = records[`pad:${srcPadId}`];
    if (rev0 != null && typeof rev0 === "object" && padRec != null && typeof padRec === "object" && (rev0.meta?.author ?? "") !== creatorId) {
      logger.info(`(pad ${padId}) import names a different creator; keeping the pad's creator`);
      rev0.meta = { ...rev0.meta ?? {}, author: creatorId };
      if (creatorId !== "") {
        const pool = new import_AttributePool.default().fromJsonable(padRec.pool ?? { numToAttrib: {}, nextNum: 0 });
        pool.putAttrib(["author", creatorId]);
        padRec.pool = pool.toJsonable();
      }
    }
  }
  const data = /* @__PURE__ */ new Map();
  const existingAuthors = /* @__PURE__ */ new Set();
  const padDb = new Database("memory", { data });
  await padDb.init();
  try {
    const processRecord = /* @__PURE__ */ __name(async (key, value) => {
      if (!value) return;
      const keyParts = key.split(":");
      const [prefix, id] = keyParts;
      if (prefix === "globalAuthor" && keyParts.length === 2) {
        if (typeof value.padIDs !== "string") {
          throw new TypeError("globalAuthor padIDs subkey is not a string");
        }
        checkOriginalPadId(value.padIDs);
        if (await authorManager.doesAuthorExist(id)) {
          existingAuthors.add(id);
          return;
        }
        value.padIDs = { [padId]: 1 };
        if (!isValidColorId(value.colorId)) {
          logger.warn(`(pad ${padId}) replacing malformed colorId on imported author ${id}`);
          value.colorId = Math.floor(Math.random() * authorManager.getColorPalette().length);
        }
      } else if (padKeyPrefixes.includes(prefix)) {
        checkOriginalPadId(id);
        if (prefix === "pad" && keyParts.length !== 2 && !(keyParts.length === 4 && ["revs", "chat"].includes(keyParts[2]) && /^\d+$/.test(keyParts[3]))) {
          logger.warn(`(pad ${padId}) ignoring unexpected pad record in import: ${key}`);
          return;
        }
        if (prefix === "pad" && keyParts[2] === "revs" && keyParts[3] === "0" && !importerIsCreator && (value.meta?.author ?? "") !== creatorId) {
          throw Object.assign(
            new Error("only the pad creator can import a file with a different creator"),
            { code: "ECREATOR" }
          );
        }
        if (prefix === "pad" && keyParts.length === 2) {
          const pool = new import_AttributePool.default().fromJsonable(value.pool);
          const unsupportedElements = /* @__PURE__ */ new Set();
          pool.eachAttrib((k, v) => {
            if (!supportedElems.has(k)) unsupportedElements.add(k);
          });
          if (unsupportedElements.size) {
            logger.warn(`(pad ${padId}) unsupported attributes (try installing a plugin): ${[...unsupportedElements].join(", ")}`);
          }
          const { atext, pool: rawPool, head, chatHead, savedRevisions, padSettings } = value;
          value = Object.fromEntries(Object.entries({
            atext,
            pool: rawPool,
            head,
            chatHead,
            savedRevisions,
            publicStatus: targetPad?.publicStatus === true,
            padSettings: importerIsCreator ? padSettings : targetPad?.padSettings
          }).filter(([, v]) => v !== void 0));
        }
        keyParts[1] = padId;
        key = keyParts.join(":");
      } else {
        logger.debug(`(pad ${padId}) The record with the following key will be ignored unless an importEtherpad hook function processes it: ${key}`);
        return;
      }
      await padDb.set(key, value);
    }, "processRecord");
    const readOps = new Stream(Object.entries(records)).map(([k, v]) => processRecord(k, v));
    for (const op of readOps.batch(100).buffer(99)) await op;
    const pad = new Pad(padId, padDb);
    await pad.init(null, authorId);
    await hooks.aCallAll("importEtherpad", {
      pad,
      // Shallow freeze meant to prevent accidental bugs. It would be better to deep freeze, but
      // it's not worth the added complexity.
      data: Object.freeze(records),
      srcPadId: originalPadId
    });
    await pad.check();
  } finally {
    await padDb.close();
  }
  const writeOps = (function* () {
    for (const [k, v] of data) yield db.set(k, v);
    for (const a of existingAuthors) yield authorManager.addPad(a, padId);
  })();
  for (const op of new Stream(writeOps).batch(100).buffer(99)) await op;
};
