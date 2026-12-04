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
var Cleanup_exports = {};
__export(Cleanup_exports, {
  checkTodos: () => checkTodos,
  deleteAllRevisions: () => deleteAllRevisions,
  deleteRevisions: () => deleteRevisions
});
module.exports = __toCommonJS(Cleanup_exports);
var import_promises = require("./promises");
var import_log4js = __toESM(require("log4js"));
const padManager = require("ep_etherpad-lite/node/db/PadManager");
const db = require("ep_etherpad-lite/node/db/DB");
const Changeset = require("ep_etherpad-lite/static/js/Changeset");
const padMessageHandler = require("ep_etherpad-lite/node/handler/PadMessageHandler");
const logger = import_log4js.default.getLogger("cleanup");
const deleteAllRevisions = /* @__PURE__ */ __name(async (padID) => {
  const randomPadId = padID + "aertdfdf" + Math.random().toString(10);
  let pad = await padManager.getPad(padID);
  await pad.copyPadWithoutHistory(randomPadId, false);
  pad = await padManager.getPad(randomPadId);
  await pad.copyPadWithoutHistory(padID, true);
  await pad.remove();
}, "deleteAllRevisions");
const createRevision = /* @__PURE__ */ __name(async (aChangeset, timestamp, isKeyRev, authorId, atext, pool) => {
  if (authorId !== "") pool.putAttrib(["author", authorId]);
  return {
    changeset: aChangeset,
    meta: {
      author: authorId,
      timestamp,
      ...isKeyRev ? {
        pool,
        atext
      } : {}
    }
  };
}, "createRevision");
const deleteRevisions = /* @__PURE__ */ __name(async (padId, keepRevisions) => {
  logger.debug("Start cleanup revisions", padId);
  let pad = await padManager.getPad(padId);
  const missing = await pad.findMissingRevisions();
  if (missing.length > 0) {
    throw new Error(
      `Pad ${padId} is missing revision(s) ${missing.join(", ")}${missing.length >= 20 ? " (and possibly more)" : ""}. Its history cannot be replayed, so revisions cannot be cleaned up. The pad's current text is unaffected. Rebuild the history with a full compaction (compactPad with no keepRevisions) to make the pad cleanable again.`
    );
  }
  await pad.check();
  logger.debug("Initial pad is valid");
  if (pad.head <= keepRevisions) {
    logger.debug("Pad has not enough revisions");
    return false;
  }
  padMessageHandler.kickSessionsFromPad(padId);
  try {
    return await rebuildHistory(pad, padId, keepRevisions);
  } finally {
    padManager.unloadPad(padId);
  }
}, "deleteRevisions");
const rebuildHistory = /* @__PURE__ */ __name(async (pad, padId, keepRevisions) => {
  const cleanupUntilRevision = pad.head - keepRevisions;
  logger.debug("Composing changesets: ", cleanupUntilRevision);
  const changeset = await padMessageHandler.composePadChangesets(pad, 0, cleanupUntilRevision + 1);
  const revisions = [];
  await (0, import_promises.timesLimit)(keepRevisions + 1, 500, async (i) => {
    const rev = i + cleanupUntilRevision;
    revisions[rev] = await pad.getRevision(rev);
  });
  logger.debug("Loaded revisions: ", revisions.length);
  const oldHead = pad.head;
  let newAText = Changeset.makeAText("\n");
  let pool = pad.apool();
  newAText = Changeset.applyToAText(changeset, newAText, pool);
  const revision = await createRevision(
    changeset,
    revisions[cleanupUntilRevision].meta.timestamp,
    0 === pad.getKeyRevisionNumber(0),
    "",
    newAText,
    pool
  );
  const p = [];
  p.push(db.set(`pad:${padId}:revs:0`, revision));
  p.push((0, import_promises.timesLimit)(keepRevisions, 500, async (i) => {
    const rev = i + cleanupUntilRevision + 1;
    const newRev = rev - cleanupUntilRevision;
    newAText = Changeset.applyToAText(revisions[rev].changeset, newAText, pool);
    const revision2 = await createRevision(
      revisions[rev].changeset,
      revisions[rev].meta.timestamp,
      newRev === pad.getKeyRevisionNumber(newRev),
      revisions[rev].meta.author,
      newAText,
      pool
    );
    await db.set(`pad:${padId}:revs:${newRev}`, revision2);
  }));
  await Promise.all(p);
  let padContent = await db.get(`pad:${padId}`);
  padContent.head = keepRevisions;
  if (padContent.savedRevisions) {
    let newSavedRevisions = [];
    for (let i = 0; i < padContent.savedRevisions.length; i++) {
      if (padContent.savedRevisions[i].revNum > cleanupUntilRevision) {
        padContent.savedRevisions[i].revNum = padContent.savedRevisions[i].revNum - cleanupUntilRevision;
        newSavedRevisions.push(padContent.savedRevisions[i]);
      }
    }
    padContent.savedRevisions = newSavedRevisions;
  }
  await db.set(`pad:${padId}`, padContent);
  if (oldHead > keepRevisions) {
    await (0, import_promises.timesLimit)(oldHead - keepRevisions, 500, async (i) => {
      await db.remove(`pad:${padId}:revs:${keepRevisions + 1 + i}`, null);
    });
  }
  logger.debug("Finished migration. Checking pad now");
  padManager.unloadPad(padId);
  let newPad = await padManager.getPad(padId);
  await newPad.check();
  return true;
}, "rebuildHistory");
const checkTodos = /* @__PURE__ */ __name(async () => {
  await new Promise((resolve) => setTimeout(resolve, 5e3));
  const settings = {
    minHead: 100,
    keepRevisions: 100,
    minAge: 1
    //1000 * 60 * 60 * 24,
  };
  await Promise.all((await padManager.listAllPads()).padIDs.map(async (padId) => {
    const pad = await padManager.getPad(padId);
    const revisionDate = await pad.getRevisionDate(pad.getHeadRevisionNumber());
    if (pad.head < settings.minHead || padMessageHandler.padUsersCount(padId) > 0 || Date.now() < revisionDate + settings.minAge) {
      return;
    }
    try {
      const result = await deleteRevisions(padId, settings.keepRevisions);
      if (result) {
        logger.info("successful cleaned up pad: ", padId);
      }
    } catch (err) {
      logger.error(`Error in pad ${padId}: ${err.stack || err}`);
      return;
    }
  }));
}, "checkTodos");
