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
var import_Changeset = require("../../static/js/Changeset");
var import_ChatMessage = __toESM(require("../../static/js/ChatMessage"));
var import_Builder = require("../../static/js/Builder");
var import_SystemAuthor = require("../utils/SystemAuthor");
var import_Settings = __toESM(require("../utils/Settings"));
var import_ReadOnlyManager = __toESM(require("./ReadOnlyManager"));
const CustomError = require("../utils/customError");
const padManager = require("./PadManager");
const padMessageHandler = require("../handler/PadMessageHandler");
const groupManager = require("./GroupManager");
const authorManager = require("./AuthorManager");
const sessionManager = require("./SessionManager");
const padDeletionManager = require("./PadDeletionManager");
const exportHtml = require("../utils/ExportHtml");
const exportTxt = require("../utils/ExportTxt");
const importHtml = require("../utils/ImportHtml");
const cleanText = require("./Pad").cleanText;
const PadDiff = require("../utils/padDiff");
const { checkValidRev, isInt } = require("../utils/checkValidRev");
exports.listAllGroups = groupManager.listAllGroups;
exports.createGroup = groupManager.createGroup;
exports.createGroupIfNotExistsFor = groupManager.createGroupIfNotExistsFor;
exports.deleteGroup = groupManager.deleteGroup;
exports.listPads = groupManager.listPads;
exports.createGroupPad = groupManager.createGroupPad;
exports.listAllPads = padManager.listAllPads;
exports.createAuthor = authorManager.createAuthor;
exports.createAuthorIfNotExistsFor = authorManager.createAuthorIfNotExistsFor;
exports.getAuthorName = authorManager.getAuthorName;
exports.anonymizeAuthor = async (authorID) => {
  if (!import_Settings.default.gdprAuthorErasure || !import_Settings.default.gdprAuthorErasure.enabled) {
    throw new CustomError(
      "anonymizeAuthor is disabled \u2014 set gdprAuthorErasure.enabled = true in settings.json to enable GDPR Art. 17 erasure",
      "apierror"
    );
  }
  if (!authorID || typeof authorID !== "string") {
    throw new CustomError("authorID is required", "apierror");
  }
  return await authorManager.anonymizeAuthor(authorID);
};
exports.listPadsOfAuthor = authorManager.listPadsOfAuthor;
exports.padUsers = padMessageHandler.padUsers;
exports.padUsersCount = padMessageHandler.padUsersCount;
exports.createSession = sessionManager.createSession;
exports.deleteSession = sessionManager.deleteSession;
exports.getSessionInfo = sessionManager.getSessionInfo;
exports.listSessionsOfGroup = sessionManager.listSessionsOfGroup;
exports.listSessionsOfAuthor = sessionManager.listSessionsOfAuthor;
exports.getAttributePool = async (padID) => {
  const pad = await getPadSafe(padID, true);
  return { pool: pad.pool };
};
exports.getRevisionChangeset = async (padID, rev) => {
  if (rev !== void 0) {
    rev = checkValidRev(rev);
  }
  const pad = await getPadSafe(padID, true);
  const head = pad.getHeadRevisionNumber();
  if (rev !== void 0) {
    if (rev > head) {
      throw new CustomError("rev is higher than the head revision of the pad", "apierror");
    }
    return await pad.getRevisionChangeset(rev);
  }
  return await pad.getRevisionChangeset(head);
};
exports.getText = async (padID, rev) => {
  if (rev !== void 0) {
    rev = checkValidRev(rev);
  }
  const pad = await getPadSafe(padID, true);
  const head = pad.getHeadRevisionNumber();
  if (rev !== void 0) {
    if (rev > head) {
      throw new CustomError("rev is higher than the head revision of the pad", "apierror");
    }
    const { text: text2 } = await pad.getInternalRevisionAText(rev);
    return { text: text2 };
  }
  const text = exportTxt.getTXTFromAtext(pad, pad.atext);
  return { text };
};
exports.setText = async (padID, text, authorId = "") => {
  if (typeof text !== "string") {
    throw new CustomError("text is not a string", "apierror");
  }
  const pad = await getPadSafe(padID, true);
  await pad.setText(text, authorId);
  await padMessageHandler.updatePadClients(pad);
};
exports.appendText = async (padID, text, authorId = "") => {
  if (typeof text !== "string") {
    throw new CustomError("text is not a string", "apierror");
  }
  const pad = await getPadSafe(padID, true);
  await pad.appendText(text, authorId);
  await padMessageHandler.updatePadClients(pad);
};
exports.getHTML = async (padID, rev) => {
  if (rev !== void 0) {
    rev = checkValidRev(rev);
  }
  const pad = await getPadSafe(padID, true);
  if (rev !== void 0) {
    const head = pad.getHeadRevisionNumber();
    if (rev > head) {
      throw new CustomError("rev is higher than the head revision of the pad", "apierror");
    }
  }
  let html = await exportHtml.getPadHTML(pad, rev);
  html = `<!DOCTYPE HTML><html><body>${html}</body></html>`;
  return { html };
};
exports.setHTML = async (padID, html, authorId = "") => {
  if (typeof html !== "string") {
    throw new CustomError("html is not a string", "apierror");
  }
  const pad = await getPadSafe(padID, true);
  try {
    await importHtml.setPadHTML(pad, cleanText(html), authorId);
  } catch (e) {
    throw new CustomError("HTML is malformed", "apierror");
  }
  padMessageHandler.updatePadClients(pad);
};
exports.getChatHistory = async (padID, start, end) => {
  if (start && end) {
    if (start < 0) {
      throw new CustomError("start is below zero", "apierror");
    }
    if (end < 0) {
      throw new CustomError("end is below zero", "apierror");
    }
    if (start > end) {
      throw new CustomError("start is higher than end", "apierror");
    }
  }
  const pad = await getPadSafe(padID, true);
  const chatHead = pad.chatHead;
  if (!start || !end) {
    start = 0;
    end = pad.chatHead;
  }
  if (start > chatHead) {
    throw new CustomError("start is higher than the current chatHead", "apierror");
  }
  if (end > chatHead) {
    throw new CustomError("end is higher than the current chatHead", "apierror");
  }
  const messages = await pad.getChatMessages(start, end);
  return { messages };
};
exports.appendChatMessage = async (padID, text, authorID, time) => {
  if (typeof text !== "string") {
    throw new CustomError("text is not a string", "apierror");
  }
  if (time === void 0 || !isInt(time)) {
    time = Date.now();
  }
  if (!await padManager.doesPadExists(padID)) {
    throw new CustomError("padID does not exist", "apierror");
  }
  await padMessageHandler.sendChatMessageToPadClients(new import_ChatMessage.default(text, authorID, time), padID);
};
exports.getRevisionsCount = async (padID) => {
  const pad = await getPadSafe(padID, true);
  return { revisions: pad.getHeadRevisionNumber() };
};
exports.getSavedRevisionsCount = async (padID) => {
  const pad = await getPadSafe(padID, true);
  return { savedRevisions: pad.getSavedRevisionsNumber() };
};
exports.listSavedRevisions = async (padID) => {
  const pad = await getPadSafe(padID, true);
  return { savedRevisions: pad.getSavedRevisionsList() };
};
exports.saveRevision = async (padID, rev) => {
  if (rev !== void 0) {
    rev = checkValidRev(rev);
  }
  const pad = await getPadSafe(padID, true);
  const head = pad.getHeadRevisionNumber();
  if (rev !== void 0) {
    if (rev > head) {
      throw new CustomError("rev is higher than the head revision of the pad", "apierror");
    }
  } else {
    rev = pad.getHeadRevisionNumber();
  }
  const author = await authorManager.createAuthor("API");
  await pad.addSavedRevision(rev, author.authorID, "Saved through API call");
};
exports.getLastEdited = async (padID) => {
  const pad = await getPadSafe(padID, true);
  const lastEdited = await pad.getLastEdit();
  return { lastEdited };
};
exports.createPad = async (padID, text, authorId = "") => {
  if (padID) {
    if (padID.indexOf("$") !== -1) {
      throw new CustomError("createPad can't create group pads", "apierror");
    }
    if (padID.match(/(\/|\?|&|#)/)) {
      throw new CustomError("malformed padID: Remove special characters", "apierror");
    }
  }
  await getPadSafe(padID, false, text, authorId);
  const deletionToken = import_Settings.default.requireAuthentication || import_Settings.default.allowPadDeletionByAllUsers ? null : await padDeletionManager.createDeletionTokenIfAbsent(padID);
  return { deletionToken };
};
exports.deletePad = async (padID, deletionToken) => {
  const pad = await getPadSafe(padID, true);
  if (deletionToken !== void 0 && deletionToken !== "" && !import_Settings.default.allowPadDeletionByAllUsers && !await padDeletionManager.isValidDeletionToken(padID, deletionToken)) {
    throw new CustomError("invalid deletionToken", "apierror");
  }
  await pad.remove();
};
exports.restoreRevision = async (padID, rev, authorId = "") => {
  if (rev === void 0) {
    throw new CustomError("rev is not defined", "apierror");
  }
  rev = checkValidRev(rev);
  const pad = await getPadSafe(padID, true);
  if (rev > pad.getHeadRevisionNumber()) {
    throw new CustomError("rev is higher than the head revision of the pad", "apierror");
  }
  const atext = await pad.getInternalRevisionAText(rev);
  const oldText = pad.text();
  atext.text += "\n";
  const eachAttribRun = /* @__PURE__ */ __name((attribs, func) => {
    let textIndex = 0;
    const newTextStart = 0;
    const newTextEnd = atext.text.length;
    for (const op of (0, import_Changeset.deserializeOps)(attribs)) {
      const nextIndex = textIndex + op.chars;
      if (!(nextIndex <= newTextStart || textIndex >= newTextEnd)) {
        func(Math.max(newTextStart, textIndex), Math.min(newTextEnd, nextIndex), op.attribs);
      }
      textIndex = nextIndex;
    }
  }, "eachAttribRun");
  const builder = new import_Builder.Builder(oldText.length);
  const replayAuthorId = authorId || import_SystemAuthor.SYSTEM_AUTHOR_ID;
  eachAttribRun(atext.attribs, (start, end, attribs) => {
    const map = import_AttributeMap.default.fromString(attribs, pad.pool);
    if (!map.get("author")) map.set("author", replayAuthorId);
    builder.insert(atext.text.substring(start, end), map.toString());
  });
  const lastNewlinePos = oldText.lastIndexOf("\n");
  if (lastNewlinePos < 0) {
    builder.remove(oldText.length - 1, 0);
  } else {
    builder.remove(lastNewlinePos, oldText.match(/\n/g).length - 1);
    builder.remove(oldText.length - lastNewlinePos - 1, 0);
  }
  const changeset = builder.toString();
  await pad.appendRevision(changeset, authorId);
  await padMessageHandler.updatePadClients(pad);
};
exports.copyPad = async (sourceID, destinationID, force) => {
  const pad = await getPadSafe(sourceID, true);
  await pad.copy(destinationID, force);
};
exports.copyPadWithoutHistory = async (sourceID, destinationID, force, authorId = "") => {
  const pad = await getPadSafe(sourceID, true);
  await pad.copyPadWithoutHistory(destinationID, force, authorId);
};
exports.compactPad = async (padID, keepRevisions = null) => {
  if (!import_Settings.default.cleanup.enabled) {
    throw new CustomError(
      "compactPad requires cleanup.enabled = true in settings.json",
      "apierror"
    );
  }
  const pad = await getPadSafe(padID, true);
  const cleanup = require("../utils/Cleanup");
  if (keepRevisions == null) {
    await cleanup.deleteAllRevisions(pad.id);
    return { ok: true, mode: "all" };
  }
  const keep = Number(keepRevisions);
  if (!Number.isInteger(keep) || keep < 0) {
    throw new CustomError("keepRevisions must be a non-negative integer", "apierror");
  }
  const ok = await cleanup.deleteRevisions(pad.id, keep);
  return { ok, mode: "keepLast", keepRevisions: keep };
};
exports.movePad = async (sourceID, destinationID, force) => {
  const pad = await getPadSafe(sourceID, true);
  await pad.copy(destinationID, force);
  await padDeletionManager.transferDeletionToken(sourceID, destinationID);
  await pad.remove();
};
exports.getReadOnlyID = async (padID) => {
  await getPadSafe(padID, true);
  const readOnlyID = await import_ReadOnlyManager.default.getReadOnlyId(padID);
  return { readOnlyID };
};
exports.getPadID = async (roID) => {
  const padID = await import_ReadOnlyManager.default.getPadId(roID);
  if (padID == null) {
    throw new CustomError("padID does not exist", "apierror");
  }
  return { padID };
};
exports.setPublicStatus = async (padID, publicStatus) => {
  checkGroupPad(padID, "publicStatus");
  const pad = await getPadSafe(padID, true);
  if (typeof publicStatus === "string") {
    publicStatus = publicStatus.toLowerCase() === "true";
  }
  await pad.setPublicStatus(publicStatus);
};
exports.getPublicStatus = async (padID) => {
  checkGroupPad(padID, "publicStatus");
  const pad = await getPadSafe(padID, true);
  return { publicStatus: pad.getPublicStatus() };
};
exports.listAuthorsOfPad = async (padID) => {
  const pad = await getPadSafe(padID, true);
  const authorIDs = pad.getAllAuthors().filter((id) => !(0, import_SystemAuthor.isSystemAuthor)(id));
  return { authorIDs };
};
exports.sendClientsMessage = async (padID, msg) => {
  await getPadSafe(padID, true);
  padMessageHandler.handleCustomMessage(padID, msg);
};
exports.checkToken = async () => {
};
exports.getChatHead = async (padID) => {
  const pad = await getPadSafe(padID, true);
  return { chatHead: pad.chatHead };
};
exports.createDiffHTML = async (padID, startRev, endRev) => {
  if (startRev !== void 0) {
    startRev = checkValidRev(startRev);
  }
  if (endRev !== void 0) {
    endRev = checkValidRev(endRev);
  }
  const pad = await getPadSafe(padID, true);
  const headRev = pad.getHeadRevisionNumber();
  if (startRev > headRev) startRev = headRev;
  if (endRev > headRev) endRev = headRev;
  let padDiff;
  try {
    padDiff = new PadDiff(pad, startRev, endRev);
  } catch (e) {
    throw { stop: e.message };
  }
  const html = await padDiff.getHtml();
  const authors = await padDiff.getAuthors();
  return { html, authors };
};
exports.getStats = async () => {
  const sessionInfos = padMessageHandler.sessioninfos;
  const sessionKeys = Object.keys(sessionInfos);
  const activePads = new Set(Object.entries(sessionInfos).map((k) => k[1].padId));
  const { padIDs } = await padManager.listAllPads();
  return {
    totalPads: padIDs.length,
    totalSessions: sessionKeys.length,
    totalActivePads: activePads.size
  };
};
const getPadSafe = /* @__PURE__ */ __name(async (padID, shouldExist, text, authorId = "") => {
  if (typeof padID !== "string") {
    throw new CustomError("padID is not a string", "apierror");
  }
  if (!padManager.isValidPadId(padID)) {
    throw new CustomError("padID did not match requirements", "apierror");
  }
  const exists = await padManager.doesPadExists(padID);
  if (!exists && shouldExist) {
    throw new CustomError("padID does not exist", "apierror");
  }
  if (exists && !shouldExist) {
    throw new CustomError("padID does already exist", "apierror");
  }
  return padManager.getPad(padID, text, authorId);
}, "getPadSafe");
const checkGroupPad = /* @__PURE__ */ __name((padID, field) => {
  if (padID && padID.indexOf("$") === -1) {
    throw new CustomError(
      `You can only get/set the ${field} of pads that belong to a group`,
      "apierror"
    );
  }
}, "checkGroupPad");
