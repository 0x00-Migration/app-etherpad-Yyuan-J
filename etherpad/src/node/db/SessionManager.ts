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
var import_promises = require("../utils/promises");
var import_randomstring = __toESM(require("../utils/randomstring"));
const CustomError = require("../utils/customError");
const db = require("./DB");
const groupManager = require("./GroupManager");
const authorManager = require("./AuthorManager");
exports.findAuthorID = async (groupID, sessionCookie) => {
  if (!sessionCookie) return void 0;
  const sessionIDs = sessionCookie.replace(/^"|"$/g, "").split(",");
  const sessionInfoPromises = sessionIDs.map(async (id) => await getSessionInfoOrNull(id) || void 0);
  const now = Math.floor(Date.now() / 1e3);
  const isMatch = /* @__PURE__ */ __name((si) => si != null && si.groupID === groupID && now < si.validUntil, "isMatch");
  const sessionInfo = await (0, import_promises.firstSatisfies)(sessionInfoPromises, isMatch);
  if (sessionInfo == null) return void 0;
  return sessionInfo.authorID;
};
exports.doesSessionExist = async (sessionID) => {
  const session = await db.get(`session:${sessionID}`);
  return session != null;
};
exports.createSession = async (groupID, authorID, validUntil) => {
  const groupExists = await groupManager.doesGroupExist(groupID);
  if (!groupExists) {
    throw new CustomError("groupID does not exist", "apierror");
  }
  const authorExists = await authorManager.doesAuthorExist(authorID);
  if (!authorExists) {
    throw new CustomError("authorID does not exist", "apierror");
  }
  if (typeof validUntil !== "number") {
    validUntil = parseInt(validUntil);
  }
  if (isNaN(validUntil)) {
    throw new CustomError("validUntil is not a number", "apierror");
  }
  if (validUntil < 0) {
    throw new CustomError("validUntil is a negative number", "apierror");
  }
  if (!isInt(validUntil)) {
    throw new CustomError("validUntil is a float value", "apierror");
  }
  if (validUntil < Math.floor(Date.now() / 1e3)) {
    throw new CustomError("validUntil is in the past", "apierror");
  }
  const sessionID = `s.${(0, import_randomstring.default)(16)}`;
  await db.set(`session:${sessionID}`, { groupID, authorID, validUntil });
  await Promise.all([
    // UeberDB's setSub() method atomically reads the record, updates the appropriate (sub)object
    // property, and writes the result.
    db.setSub(`group2sessions:${groupID}`, ["sessionIDs", sessionID], 1),
    db.setSub(`author2sessions:${authorID}`, ["sessionIDs", sessionID], 1)
  ]);
  return { sessionID };
};
const getSessionInfoOrNull = /* @__PURE__ */ __name(async (sessionID) => await db.get(`session:${sessionID}`), "getSessionInfoOrNull");
exports.getSessionInfo = async (sessionID) => {
  const session = await getSessionInfoOrNull(sessionID);
  if (session == null) {
    throw new CustomError("sessionID does not exist", "apierror");
  }
  return session;
};
exports.deleteSession = async (sessionID) => {
  const session = await db.get(`session:${sessionID}`);
  if (session == null) {
    throw new CustomError("sessionID does not exist", "apierror");
  }
  const groupID = session.groupID;
  const authorID = session.authorID;
  await Promise.all([
    // UeberDB's setSub() method atomically reads the record, updates the appropriate (sub)object
    // property, and writes the result. Setting a property to `undefined` deletes that property
    // (JSON.stringify() ignores such properties).
    db.setSub(`group2sessions:${groupID}`, ["sessionIDs", sessionID], void 0),
    db.setSub(`author2sessions:${authorID}`, ["sessionIDs", sessionID], void 0)
  ]);
  await db.remove(`session:${sessionID}`);
};
exports.listSessionsOfGroup = async (groupID) => {
  const exists = await groupManager.doesGroupExist(groupID);
  if (!exists) {
    throw new CustomError("groupID does not exist", "apierror");
  }
  const sessions = await listSessionsWithDBKey(`group2sessions:${groupID}`);
  return sessions;
};
exports.listSessionsOfAuthor = async (authorID) => {
  const exists = await authorManager.doesAuthorExist(authorID);
  if (!exists) {
    throw new CustomError("authorID does not exist", "apierror");
  }
  return await listSessionsWithDBKey(`author2sessions:${authorID}`);
};
const listSessionsWithDBKey = /* @__PURE__ */ __name(async (dbkey) => {
  const sessionObject = await db.get(dbkey);
  const sessions = sessionObject ? sessionObject.sessionIDs : null;
  for (const sessionID of Object.keys(sessions || {})) {
    const info = await getSessionInfoOrNull(sessionID);
    if (info == null) {
      console.warn(`Found bad session ${sessionID} in ${dbkey}`);
      sessions[sessionID] = null;
    } else {
      sessions[sessionID] = info;
    }
  }
  return sessions;
}, "listSessionsWithDBKey");
const isInt = /* @__PURE__ */ __name((value) => parseFloat(value) === parseInt(value) && !isNaN(value), "isInt");
