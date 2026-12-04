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
var import_PadSearchQuery = require("../../types/PadSearchQuery");
var import_log4js = __toESM(require("log4js"));
var import_Settings = __toESM(require("../../utils/Settings"));
var import_UpdateCheck = require("../../utils/UpdateCheck");
var import_AdminSettingsRedact = require("../../utils/AdminSettingsRedact");
var import_Cleanup = require("../../utils/Cleanup");
const fsp = require("fs").promises;
const hooks = require("../../../static/js/pluginfw/hooks");
const plugins = require("../../../static/js/pluginfw/plugins");
const padManager = require("../../db/PadManager");
const db = require("../../db/DB");
const api = require("../../db/API");
const queryPadLimit = 12;
const PAD_HYDRATE_CONCURRENCY = 16;
const logger = import_log4js.default.getLogger("adminSettings");
const safeErr = /* @__PURE__ */ __name((err) => {
  const e = err;
  const name = e && typeof e.name === "string" && e.name || "Error";
  const msg = String((e && e.message) ?? err ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, 120);
  return `${name}: ${msg}`;
}, "safeErr");
async function mapWithConcurrency(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = /* @__PURE__ */ __name(async () => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      out[i] = await fn(items[i]);
    }
  }, "worker");
  const workers = Array.from({ length: Math.min(limit, items.length) }, worker);
  await Promise.all(workers);
  return out;
}
__name(mapWithConcurrency, "mapWithConcurrency");
exports.socketio = (hookName, { io }) => {
  io.of("/settings").on("connection", (socket) => {
    const { session: { user: { is_admin: isAdmin } = {} } = {} } = socket.conn.request;
    if (!isAdmin) {
      socket.emit(
        "admin_auth_error",
        { message: "Not authenticated as admin. Re-authenticate and retry." }
      );
      socket.disconnect(true);
      return;
    }
    socket.on("load", async (query) => {
      let data;
      try {
        data = await fsp.readFile(import_Settings.default.settingsFilename, "utf8");
      } catch (err) {
        return logger.error(`Error loading settings: ${err}`);
      }
      const flags = {
        gdprAuthorErasure: !!(import_Settings.default.gdprAuthorErasure && import_Settings.default.gdprAuthorErasure.enabled)
      };
      if (import_Settings.default.showSettingsInAdminPage === false) {
        socket.emit("settings", { results: "NOT_ALLOWED", flags });
      } else {
        const resolved = (0, import_AdminSettingsRedact.redactSettings)(import_Settings.default);
        socket.emit("settings", { results: data, resolved, flags });
      }
    });
    socket.on("saveSettings", async (newSettings) => {
      logger.info("Admin request to save settings through a socket on /admin/settings");
      try {
        await fsp.writeFile(import_Settings.default.settingsFilename, newSettings);
        socket.emit("saveprogress", "saved");
      } catch (err) {
        logger.error(`Error saving settings: ${err}`);
        socket.emit("saveprogress", "error", { message: String(err) });
      }
    });
    socket.on("shout", (message) => {
      const messageToSend = {
        type: "COLLABROOM",
        data: {
          type: "shoutMessage",
          payload: {
            message,
            timestamp: Date.now()
          }
        }
      };
      io.of("/settings").emit("shout", messageToSend);
      io.sockets.emit("shout", messageToSend);
    });
    socket.on("help", () => {
      const gitCommit = (0, import_Settings.getGitCommit)();
      const epVersion = (0, import_Settings.getEpVersion)();
      const hooks2 = plugins.getHooks("hooks", false);
      const clientHooks = plugins.getHooks("client_hooks", false);
      function mapToObject(map) {
        let obj = /* @__PURE__ */ Object.create(null);
        for (let [k, v] of map) {
          if (v instanceof Map) {
            obj[k] = mapToObject(v);
          } else {
            obj[k] = v;
          }
        }
        return obj;
      }
      __name(mapToObject, "mapToObject");
      socket.emit("reply:help", {
        gitCommit,
        epVersion,
        installedPlugins: plugins.getPlugins(),
        installedParts: plugins.getParts(),
        installedServerHooks: mapToObject(hooks2),
        installedClientHooks: mapToObject(clientHooks),
        latestVersion: (0, import_UpdateCheck.getLatestVersion)()
      });
    });
    socket.on("padLoad", async (query) => {
      try {
        const { padIDs } = await padManager.listAllPads();
        let candidateNames = padIDs;
        if (query.pattern) {
          candidateNames = candidateNames.filter(
            (padName) => padName.includes(query.pattern)
          );
        }
        const filter = query.filter && import_PadSearchQuery.PAD_FILTERS.includes(query.filter) ? query.filter : "all";
        const needsFullScan = filter !== "all" || query.sortBy !== "padName";
        const loadMeta = /* @__PURE__ */ __name(async (padName) => {
          try {
            const pad = await padManager.getPad(padName);
            return {
              padName,
              lastEdited: await pad.getLastEdit(),
              userCount: api.padUsersCount(padName).padUsersCount,
              revisionNumber: pad.getHeadRevisionNumber()
            };
          } catch (err) {
            logger.warn(`padLoad: skipping unreadable pad "${padName}": ${safeErr(err)}`);
            return { padName, lastEdited: 0, userCount: 0, revisionNumber: 0 };
          }
        }, "loadMeta");
        let hydrated = null;
        const hydrateAll = /* @__PURE__ */ __name(async () => {
          if (hydrated == null) {
            hydrated = await mapWithConcurrency(
              candidateNames,
              PAD_HYDRATE_CONCURRENCY,
              loadMeta
            );
          }
          return hydrated;
        }, "hydrateAll");
        const now = Date.now();
        const isRecent = /* @__PURE__ */ __name((lastEdited) => now - lastEdited < 864e5 * 7, "isRecent");
        const isStale = /* @__PURE__ */ __name((lastEdited) => now - lastEdited > 864e5 * 365, "isStale");
        const matchesFilter = /* @__PURE__ */ __name((m) => {
          switch (filter) {
            case "active":
              return m.userCount > 0;
            case "recent":
              return isRecent(Number(m.lastEdited));
            case "empty":
              return m.revisionNumber === 0;
            case "stale":
              return isStale(Number(m.lastEdited));
            default:
              return true;
          }
        }, "matchesFilter");
        let totalNames = needsFullScan ? null : candidateNames;
        let postFilterMetas = null;
        if (needsFullScan) {
          postFilterMetas = (await hydrateAll()).filter(matchesFilter);
        }
        const total = needsFullScan ? postFilterMetas.length : totalNames.length;
        const maxOffset = Math.max(total - 1, 0);
        if (query.offset && query.offset < 0) {
          query.offset = 0;
        } else if (query.offset > maxOffset) {
          query.offset = maxOffset;
        }
        if (query.limit && query.limit < 0) {
          query.limit = 0;
        } else if (query.limit > queryPadLimit) {
          query.limit = queryPadLimit;
        }
        const dir = query.ascending ? 1 : -1;
        const cmpStr = /* @__PURE__ */ __name((a, b) => a < b ? -dir : a > b ? dir : 0, "cmpStr");
        const cmpNum = /* @__PURE__ */ __name((a, b) => a < b ? -dir : a > b ? dir : 0, "cmpNum");
        let results;
        if (needsFullScan) {
          const sorted = postFilterMetas.sort((a, b) => {
            switch (query.sortBy) {
              case "padName":
                return cmpStr(a.padName, b.padName);
              case "revisionNumber":
                return cmpNum(a.revisionNumber, b.revisionNumber);
              case "userCount":
                return cmpNum(a.userCount, b.userCount);
              case "lastEdited":
                return cmpStr(String(a.lastEdited), String(b.lastEdited));
              default:
                return 0;
            }
          });
          results = sorted.slice(query.offset, query.offset + query.limit);
        } else {
          const sliceNames = totalNames.sort(cmpStr).slice(query.offset, query.offset + query.limit);
          results = await Promise.all(sliceNames.map(loadMeta));
        }
        const data = { total, results };
        socket.emit("results:padLoad", data);
      } catch (err) {
        logger.error(`padLoad failed: ${safeErr(err)}`);
        socket.emit(
          "results:padLoad",
          { total: 0, results: [], error: safeErr(err) }
        );
      }
    });
    socket.on("deletePad", async (padId) => {
      try {
        if (await padManager.doesPadExists(padId)) {
          try {
            logger.info(`Deleting pad: ${padId}`);
            const pad = await padManager.getPad(padId);
            await pad.remove();
            socket.emit("results:deletePad", padId);
            return;
          } catch (err) {
            logger.warn(`Relational cleanup failed for "${padId}" (${safeErr(err)}); falling back to raw key purge`);
          }
        }
        const raw = await db.get(`pad:${padId}`);
        if (raw != null) {
          logger.info(`Deleting unreadable pad record via raw key purge: ${padId}`);
          const subKeys = await db.findKeys(`pad:${padId}:*`, null) || [];
          await Promise.all(subKeys.map((k) => db.remove(k)));
          await db.remove(`pad2readonly:${padId}`);
          await padManager.removePad(padId);
        }
        socket.emit("results:deletePad", padId);
      } catch (err) {
        logger.error(`deletePad failed for "${padId}": ${safeErr(err)}`);
      }
    });
    socket.on("createPad", async ({ padName }) => {
      const padExists = await padManager.doesPadExists(padName);
      if (padExists) {
        socket.emit("results:createPad", {
          error: "Pad already exists"
        });
        return;
      }
      padManager.getPad(padName);
      socket.emit("results:createPad", {
        success: `Pad created ${padName}`
      });
      return;
    });
    socket.on("cleanupPadRevisions", async (padId) => {
      if (!import_Settings.default.cleanup.enabled) {
        socket.emit("results:cleanupPadRevisions", {
          error: "Cleanup disabled. Enable cleanup in settings.json: cleanup.enabled => true"
        });
        return;
      }
      const padExists = await padManager.doesPadExists(padId);
      if (padExists) {
        logger.info(`Cleanup pad revisions: ${padId}`);
        try {
          const result = await (0, import_Cleanup.deleteRevisions)(padId, import_Settings.default.cleanup.keepRevisions);
          if (result) {
            socket.emit("results:cleanupPadRevisions", {
              padId,
              keepRevisions: import_Settings.default.cleanup.keepRevisions
            });
            logger.info("successful cleaned up pad: ", padId);
          } else {
            socket.emit("results:cleanupPadRevisions", {
              error: "Error cleaning up pad"
            });
          }
        } catch (err) {
          logger.error(`Error in pad ${padId}: ${err.stack || err}`);
          socket.emit("results:cleanupPadRevisions", {
            error: err.toString()
          });
          return;
        }
      }
    });
    const authorManager = require("../../db/AuthorManager");
    const erasureEnabled = /* @__PURE__ */ __name(() => !!(import_Settings.default.gdprAuthorErasure && import_Settings.default.gdprAuthorErasure.enabled), "erasureEnabled");
    socket.on("authorLoad", async (payload) => {
      try {
        if (!erasureEnabled()) {
          socket.emit(
            "results:authorLoad",
            { total: 0, results: [], error: "disabled" }
          );
          return;
        }
        const query = payload || {};
        const data = await authorManager.searchAuthors({
          pattern: query.pattern || "",
          offset: query.offset || 0,
          limit: query.limit || 12,
          sortBy: query.sortBy === "lastSeen" ? "lastSeen" : "name",
          ascending: query.ascending !== false,
          includeErased: query.includeErased === true
        });
        socket.emit("results:authorLoad", data);
      } catch (err) {
        logger.error(`authorLoad failed: ${err.stack || err}`);
        socket.emit(
          "results:authorLoad",
          { total: 0, results: [], error: String(err.message || err) }
        );
      }
    });
    socket.on("anonymizeAuthorPreview", async (payload) => {
      const authorID = payload?.authorID;
      try {
        if (!erasureEnabled()) {
          socket.emit(
            "results:anonymizeAuthorPreview",
            { authorID, error: "disabled" }
          );
          return;
        }
        if (!authorID) {
          socket.emit(
            "results:anonymizeAuthorPreview",
            { authorID, error: "authorID is required" }
          );
          return;
        }
        const rec = await authorManager.getAuthor(authorID);
        const counters = await authorManager.anonymizeAuthor(authorID, { dryRun: true });
        socket.emit(
          "results:anonymizeAuthorPreview",
          { authorID, name: rec ? rec.name : null, ...counters }
        );
      } catch (err) {
        logger.error(`anonymizeAuthorPreview failed: ${err.stack || err}`);
        socket.emit(
          "results:anonymizeAuthorPreview",
          { authorID, error: String(err.message || err) }
        );
      }
    });
    socket.on("anonymizeAuthor", async (payload) => {
      const authorID = payload?.authorID;
      try {
        if (!erasureEnabled()) {
          socket.emit("results:anonymizeAuthor", { authorID, error: "disabled" });
          return;
        }
        if (!authorID) {
          socket.emit(
            "results:anonymizeAuthor",
            { authorID, error: "authorID is required" }
          );
          return;
        }
        const counters = await authorManager.anonymizeAuthor(authorID);
        logger.info(`anonymizeAuthor (admin socket): ${authorID}`);
        socket.emit("results:anonymizeAuthor", { authorID, ...counters });
      } catch (err) {
        logger.error(`anonymizeAuthor failed: ${err.stack || err}`);
        socket.emit(
          "results:anonymizeAuthor",
          { authorID, error: String(err.message || err) }
        );
      }
    });
    socket.on("restartServer", async () => {
      logger.info("Admin request to restart server through a socket on /admin/settings");
      (0, import_Settings.reloadSettings)();
      await plugins.update();
      await hooks.aCallAll("loadSettings", { settings: import_Settings.default });
      await hooks.aCallAll("restartServer");
    });
  });
};
const searchPad = /* @__PURE__ */ __name(async (query) => {
}, "searchPad");
