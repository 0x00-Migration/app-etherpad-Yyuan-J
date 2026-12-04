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
var import_pad_utils = __toESM(require("../../static/js/pad_utils"));
const db = require("./DB");
const CustomError = require("../utils/customError");
const hooks = require("../../static/js/pluginfw/hooks");
const MAX_AUTHOR_NAME_LENGTH = 128;
exports.MAX_AUTHOR_NAME_LENGTH = MAX_AUTHOR_NAME_LENGTH;
const sanitizeAuthorName = /* @__PURE__ */ __name((name) => {
  if (typeof name !== "string") return null;
  let s = name.trimStart().slice(0, MAX_AUTHOR_NAME_LENGTH * 2 + 2).trim();
  const cps = Array.from(s);
  if (cps.length > MAX_AUTHOR_NAME_LENGTH) s = cps.slice(0, MAX_AUTHOR_NAME_LENGTH).join("").trim();
  return s === "" ? null : s;
}, "sanitizeAuthorName");
exports.sanitizeAuthorName = sanitizeAuthorName;
exports.getColorPalette = () => [
  "#ffc7c7",
  "#fff1c7",
  "#e3ffc7",
  "#c7ffd5",
  "#c7ffff",
  "#c7d5ff",
  "#e3c7ff",
  "#ffc7f1",
  "#ffa8a8",
  "#ffe699",
  "#cfff9e",
  "#99ffb3",
  "#a3ffff",
  "#99b3ff",
  "#cc99ff",
  "#ff99e5",
  "#e7b1b1",
  "#e9dcAf",
  "#cde9af",
  "#bfedcc",
  "#b1e7e7",
  "#c3cdee",
  "#d2b8ea",
  "#eec3e6",
  "#e9cece",
  "#e7e0ca",
  "#d3e5c7",
  "#bce1c5",
  "#c1e2e2",
  "#c1c9e2",
  "#cfc1e2",
  "#e0bdd9",
  "#baded3",
  "#a0f8eb",
  "#b1e7e0",
  "#c3c8e4",
  "#cec5e2",
  "#b1d5e7",
  "#cda8f0",
  "#f0f0a8",
  "#f2f2a6",
  "#f5a8eb",
  "#c5f9a9",
  "#ececbb",
  "#e7c4bc",
  "#daf0b2",
  "#b0a0fd",
  "#bce2e7",
  "#cce2bb",
  "#ec9afe",
  "#edabbd",
  "#aeaeea",
  "#c4e7b1",
  "#d722bb",
  "#f3a5e7",
  "#ffa8a8",
  "#d8c0c5",
  "#eaaedd",
  "#adc6eb",
  "#bedad1",
  "#dee9af",
  "#e9afc2",
  "#f8d2a0",
  "#b3b3e6"
];
exports.doesAuthorExist = async (authorID) => {
  const author = await db.get(`globalAuthor:${authorID}`);
  return author != null;
};
exports.doesAuthorExists = exports.doesAuthorExist;
const mapAuthorWithDBKey = /* @__PURE__ */ __name(async (mapperkey, mapper) => {
  const author = await db.get(`${mapperkey}:${mapper}`);
  if (author == null) {
    const author2 = await exports.createAuthor(null);
    await db.set(`${mapperkey}:${mapper}`, author2.authorID);
    return author2;
  }
  const now = Date.now();
  await db.setSub(`globalAuthor:${author}`, ["timestamp"], now);
  await db.setSub(`globalAuthor:${author}`, ["lastSeen"], now);
  return { authorID: author };
}, "mapAuthorWithDBKey");
const getAuthor4Token = /* @__PURE__ */ __name(async (token) => {
  const author = await mapAuthorWithDBKey("token2author", token);
  return author ? author.authorID : author;
}, "getAuthor4Token");
exports.getAuthorId = async (token, user) => {
  const context = { dbKey: token, token, user };
  let [authorId] = await hooks.aCallFirst("getAuthorId", context);
  if (!authorId) {
    authorId = await getAuthor4Token(context.dbKey ?? import_pad_utils.default.generateAuthorToken());
  }
  return authorId;
};
exports.getAuthor4Token = async (token) => {
  import_pad_utils.default.warnDeprecated(
    "AuthorManager.getAuthor4Token() is deprecated; use AuthorManager.getAuthorId() instead"
  );
  return await getAuthor4Token(token);
};
exports.createAuthorIfNotExistsFor = async (authorMapper, name) => {
  const author = await mapAuthorWithDBKey("mapper2author", authorMapper);
  if (name) {
    await exports.setAuthorName(author.authorID, name);
  }
  return author;
};
exports.createAuthor = async (name) => {
  const author = `a.${(0, import_pad_utils.randomString)(16)}`;
  const now = Date.now();
  const authorObj = {
    colorId: Math.floor(Math.random() * exports.getColorPalette().length),
    name: sanitizeAuthorName(name),
    timestamp: now,
    lastSeen: now
  };
  await db.set(`globalAuthor:${author}`, authorObj);
  return { authorID: author };
};
exports.getAuthor = async (author) => await db.get(`globalAuthor:${author}`);
exports.getAuthorColorId = async (author) => await db.getSub(`globalAuthor:${author}`, ["colorId"]);
exports.setAuthorColorId = async (author, colorId) => {
  await db.setSub(`globalAuthor:${author}`, ["colorId"], colorId);
  await db.setSub(`globalAuthor:${author}`, ["lastSeen"], Date.now());
};
exports.getAuthorName = async (author) => sanitizeAuthorName(await db.getSub(`globalAuthor:${author}`, ["name"]));
exports.setAuthorName = async (author, name) => {
  await db.setSub(`globalAuthor:${author}`, ["name"], sanitizeAuthorName(name));
  await db.setSub(`globalAuthor:${author}`, ["lastSeen"], Date.now());
};
exports.listPadsOfAuthor = async (authorID) => {
  const author = await db.get(`globalAuthor:${authorID}`);
  if (author == null) {
    throw new CustomError("authorID does not exist", "apierror");
  }
  const padIDs = Object.keys(author.padIDs || {});
  return { padIDs };
};
exports.addPad = async (authorID, padID) => {
  const author = await db.get(`globalAuthor:${authorID}`);
  if (author == null) return;
  if (!author.padIDs) {
    author.padIDs = {};
  }
  author.padIDs[padID] = 1;
  await db.set(`globalAuthor:${authorID}`, author);
};
exports.removePad = async (authorID, padID) => {
  const author = await db.get(`globalAuthor:${authorID}`);
  if (author == null) return;
  if (author.padIDs != null) {
    delete author.padIDs[padID];
    await db.set(`globalAuthor:${authorID}`, author);
  }
};
exports.anonymizeAuthor = async (authorID, opts = {}) => {
  const dryRun = opts.dryRun === true;
  const padManager = require("./PadManager");
  const existing = await db.get(`globalAuthor:${authorID}`);
  if (existing == null || existing.erased) {
    return {
      affectedPads: 0,
      removedTokenMappings: 0,
      removedExternalMappings: 0,
      clearedChatMessages: 0
    };
  }
  let removedTokenMappings = 0;
  const tokenKeys = await db.findKeys("token2author:*", null);
  for (const key of tokenKeys) {
    if (await db.get(key) === authorID) {
      if (!dryRun) await db.remove(key);
      removedTokenMappings++;
    }
  }
  let removedExternalMappings = 0;
  const mapperKeys = await db.findKeys("mapper2author:*", null);
  for (const key of mapperKeys) {
    if (await db.get(key) === authorID) {
      if (!dryRun) await db.remove(key);
      removedExternalMappings++;
    }
  }
  if (!dryRun) {
    await db.set(`globalAuthor:${authorID}`, {
      colorId: 0,
      name: null,
      timestamp: Date.now(),
      lastSeen: existing.lastSeen ?? existing.timestamp ?? null,
      padIDs: existing.padIDs || {}
    });
  }
  const padIDs = Object.keys(existing.padIDs || {});
  let clearedChatMessages = 0;
  for (const padID of padIDs) {
    if (!await padManager.doesPadExist(padID)) continue;
    const pad = await padManager.getPad(padID);
    const chatHead = pad.chatHead;
    if (typeof chatHead !== "number" || chatHead < 0) continue;
    for (let i = 0; i <= chatHead; i++) {
      const chatKey = `pad:${padID}:chat:${i}`;
      const msg = await db.get(chatKey);
      if (msg != null && msg.authorId === authorID) {
        if (!dryRun) {
          msg.authorId = null;
          await db.set(chatKey, msg);
        }
        clearedChatMessages++;
      }
    }
  }
  if (!dryRun) {
    await db.set(`globalAuthor:${authorID}`, {
      colorId: 0,
      name: null,
      timestamp: Date.now(),
      lastSeen: existing.lastSeen ?? existing.timestamp ?? null,
      padIDs: existing.padIDs || {},
      erased: true,
      erasedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
  return {
    affectedPads: padIDs.length,
    removedTokenMappings,
    removedExternalMappings,
    clearedChatMessages
  };
};
exports.searchAuthors = async (query) => {
  const mapperByAuthor = /* @__PURE__ */ new Map();
  const mapperKeys = await db.findKeys("mapper2author:*", null);
  for (const key of mapperKeys) {
    const v = await db.get(key);
    const authorID = typeof v === "string" ? v : v && v.authorID || null;
    if (!authorID) continue;
    const mapper = key.substring("mapper2author:".length);
    if (!mapperByAuthor.has(authorID)) mapperByAuthor.set(authorID, []);
    mapperByAuthor.get(authorID).push(mapper);
  }
  const authorKeys = await db.findKeys("globalAuthor:*", null);
  const pattern = (query.pattern || "").toLowerCase();
  const rows = [];
  for (const key of authorKeys) {
    const rec = await db.get(key);
    if (rec == null) continue;
    const erased = rec.erased === true;
    if (erased && !query.includeErased) continue;
    const authorID = key.substring("globalAuthor:".length);
    const mappers = mapperByAuthor.get(authorID) || [];
    const name = typeof rec.name === "string" ? rec.name : null;
    if (pattern) {
      const nameMatch = (name || "").toLowerCase().includes(pattern);
      const mapperMatch = mappers.some((m) => m.toLowerCase().includes(pattern));
      const idMatch = authorID.toLowerCase().includes(pattern);
      if (!nameMatch && !mapperMatch && !idMatch) continue;
    }
    rows.push({
      authorID,
      name,
      colorId: rec.colorId ?? null,
      mapper: mappers,
      // Prefer lastSeen; fall back to timestamp for legacy records that
      // pre-date the new field so the admin /authors column isn't blank.
      lastSeen: typeof rec.lastSeen === "number" ? rec.lastSeen : typeof rec.timestamp === "number" ? rec.timestamp : null,
      erased
    });
  }
  rows.sort((a, b) => {
    let av;
    let bv;
    if (query.sortBy === "lastSeen") {
      av = a.lastSeen ?? 0;
      bv = b.lastSeen ?? 0;
    } else {
      av = (a.name || "").toLowerCase();
      bv = (b.name || "").toLowerCase();
    }
    if (av < bv) return query.ascending ? -1 : 1;
    if (av > bv) return query.ascending ? 1 : -1;
    if (a.authorID < b.authorID) return -1;
    if (a.authorID > b.authorID) return 1;
    return 0;
  });
  const CAP = 1e3;
  let cappedAt;
  let working = rows;
  if (working.length > CAP) {
    working = working.slice(0, CAP);
    cappedAt = CAP;
  }
  const total = working.length;
  const page = working.slice(query.offset, query.offset + query.limit);
  const out = { total, results: page };
  if (cappedAt != null) out.cappedAt = cappedAt;
  return out;
};
