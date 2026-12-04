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
var updateActions_exports = {};
__export(updateActions_exports, {
  expressCreateServer: () => expressCreateServer
});
module.exports = __toCommonJS(updateActions_exports);
var import_node_path = __toESM(require("node:path"));
var import_promises = __toESM(require("node:fs/promises"));
var import_node_child_process = require("node:child_process");
var import_cross_spawn = __toESM(require("cross-spawn"));
var import_log4js = __toESM(require("log4js"));
var import_Settings = __toESM(require("../../utils/Settings"));
var import_updater = require("../../updater");
var import_UpdatePolicy = require("../../updater/UpdatePolicy");
var import_state = require("../../updater/state");
var import_lock = require("../../updater/lock");
var import_UpdateExecutor = require("../../updater/UpdateExecutor");
var import_SessionDrainer = require("../../updater/SessionDrainer");
var import_preflight = require("../../updater/preflight");
var import_trustedKeys = require("../../updater/trustedKeys");
var import_updateLog = require("../../updater/updateLog");
var import_RollbackHandler = require("../../updater/RollbackHandler");
var import_refSafety = require("../../updater/refSafety");
var import_applyPipeline = require("../../updater/applyPipeline");
var import_updater2 = require("../../updater");
var import_socketio = require("./socketio");
const logger = import_log4js.default.getLogger("updater");
const lockPath = /* @__PURE__ */ __name(() => import_node_path.default.join(import_Settings.default.root, "var", "update.lock"), "lockPath");
const logPath = /* @__PURE__ */ __name(() => import_node_path.default.join(import_Settings.default.root, "var", "log", "update.log"), "logPath");
const backupDir = /* @__PURE__ */ __name(() => import_node_path.default.join(import_Settings.default.root, "var", "update-backup"), "backupDir");
let drainer = null;
const requireAdmin = /* @__PURE__ */ __name((req, res) => {
  const u = req.session?.user;
  if (!u) {
    res.status(401).send("Authentication required");
    return false;
  }
  if (!u.is_admin) {
    res.status(403).send("Forbidden");
    return false;
  }
  return true;
}, "requireAdmin");
const ADMIN_ACTION_HEADER = "x-requested-with";
const isBrowserRequest = /* @__PURE__ */ __name((req) => req.headers["sec-fetch-site"] != null || req.headers.origin != null, "isBrowserRequest");
const requireAdminAction = /* @__PURE__ */ __name((req, res) => {
  if (!requireAdmin(req, res)) return false;
  if (isBrowserRequest(req) && !req.headers[ADMIN_ACTION_HEADER]) {
    res.status(403).json({ error: "missing-admin-action-header" });
    return false;
  }
  return true;
}, "requireAdminAction");
const wrapAsync = /* @__PURE__ */ __name((fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch((err) => next(err)), "wrapAsync");
const broadcastShout = /* @__PURE__ */ __name((key, values) => {
  try {
    const io = (0, import_socketio.getIo)();
    if (!io) return;
    const message = {
      type: "COLLABROOM",
      data: {
        type: "shoutMessage",
        payload: {
          message: { messageKey: key, values, sticky: false },
          timestamp: Date.now()
        }
      }
    };
    io.sockets.emit("shout", message);
  } catch (err) {
    logger.warn(`broadcastShout: ${err.message}`);
  }
}, "broadcastShout");
const buildPreflightDeps = /* @__PURE__ */ __name((installMethod) => ({
  installMethod,
  workingTreeClean: /* @__PURE__ */ __name(() => (0, import_preflight.gitWorkingTreeClean)(import_Settings.default.root), "workingTreeClean"),
  freeDiskMB: /* @__PURE__ */ __name(async () => {
    try {
      const s = await import_promises.default.statfs?.(import_Settings.default.root);
      if (!s) return Number.POSITIVE_INFINITY;
      return Math.floor(Number(s.bavail) * Number(s.bsize) / (1024 * 1024));
    } catch {
      return Number.POSITIVE_INFINITY;
    }
  }, "freeDiskMB"),
  pnpmOnPath: /* @__PURE__ */ __name(() => new Promise((resolve) => {
    const c = (0, import_cross_spawn.default)(
      "pnpm",
      ["--version"],
      { stdio: "ignore", env: { ...process.env, pnpm_config_pm_on_fail: "ignore" } }
    );
    c.on("close", (code) => resolve(code === 0));
    c.on("error", () => resolve(false));
  }), "pnpmOnPath"),
  // We just acquired the lock in the apply endpoint, so don't double-check it here.
  lockHeld: /* @__PURE__ */ __name(async () => false, "lockHeld"),
  remoteHasTag: /* @__PURE__ */ __name((tag) => new Promise((resolve) => {
    const c = (0, import_node_child_process.spawn)(
      "git",
      ["ls-remote", "--tags", "origin", tag],
      { cwd: import_Settings.default.root, stdio: ["ignore", "pipe", "ignore"] }
    );
    let out = "";
    c.stdout.on("data", (b) => {
      out += b.toString();
    });
    c.on("close", () => resolve(out.trim().length > 0));
    c.on("error", () => resolve(false));
  }), "remoteHasTag"),
  verifyTag: /* @__PURE__ */ __name(() => (0, import_trustedKeys.verifyReleaseTag)({
    tag: "",
    // overridden below — we close over targetTag
    repoDir: import_Settings.default.root,
    requireSignature: import_Settings.default.updates.requireSignature,
    trustedKeysPath: import_Settings.default.updates.trustedKeysPath
  }), "verifyTag"),
  readTargetEnginesNode: /* @__PURE__ */ __name((tag) => new Promise((resolve) => {
    const c = (0, import_node_child_process.spawn)(
      "git",
      ["show", `${tag}:package.json`],
      { cwd: import_Settings.default.root, stdio: ["ignore", "pipe", "ignore"] }
    );
    let out = "";
    c.stdout.on("data", (b) => {
      out += b.toString();
    });
    c.on("close", () => {
      try {
        const pkg = JSON.parse(out);
        const range = pkg?.engines?.node;
        resolve(typeof range === "string" && range.trim().length > 0 ? range : null);
      } catch {
        resolve(null);
      }
    });
    c.on("error", () => resolve(null));
  }), "readTargetEnginesNode")
}), "buildPreflightDeps");
const TIER2_TIERS = /* @__PURE__ */ new Set(["manual", "auto", "autonomous"]);
const tierAllowsActions = /* @__PURE__ */ __name(() => TIER2_TIERS.has(import_Settings.default.updates.tier), "tierAllowsActions");
const expressCreateServer = /* @__PURE__ */ __name((_hookName, { app }, cb) => {
  const tierGate = /* @__PURE__ */ __name((req, res, next) => {
    if (!tierAllowsActions()) return res.status(404).send("Not found");
    next();
  }, "tierGate");
  app.use(["/admin/update/apply", "/admin/update/cancel", "/admin/update/acknowledge", "/admin/update/log"], tierGate);
  app.post("/admin/update/apply", wrapAsync(async (req, res) => {
    if (!requireAdminAction(req, res)) return;
    const state = await (0, import_state.loadState)((0, import_updater.stateFilePath)());
    if (!state.latest) return res.status(409).json({ error: "no-known-latest" });
    if (!(0, import_refSafety.isValidTag)(state.latest.tag)) {
      return res.status(409).json({ error: "invalid-tag-in-state" });
    }
    const allowedEntry = ["idle", "verified", "preflight-failed", "rolled-back", "scheduled"];
    if (!allowedEntry.includes(state.execution.status)) {
      return res.status(409).json({ error: `execution-busy:${state.execution.status}` });
    }
    const installMethod = (0, import_updater.getDetectedInstallMethod)();
    const policy = (0, import_UpdatePolicy.evaluatePolicy)({
      installMethod,
      tier: import_Settings.default.updates.tier,
      current: (0, import_Settings.getEpVersion)(),
      latest: state.latest.version,
      executionStatus: state.execution.status
    });
    if (!policy.canManual) {
      return res.status(409).json({ error: "policy-denied", reason: policy.reason });
    }
    if (state.execution.status === "scheduled") (0, import_updater2.cancelScheduler)();
    const targetTag = state.latest.tag;
    let responded = false;
    try {
      const result = await (0, import_applyPipeline.applyUpdate)({
        targetTag,
        deps: {
          loadState: /* @__PURE__ */ __name(() => (0, import_state.loadState)((0, import_updater.stateFilePath)()), "loadState"),
          saveState: /* @__PURE__ */ __name((s) => (0, import_state.saveState)((0, import_updater.stateFilePath)(), s), "saveState"),
          acquireLock: /* @__PURE__ */ __name(() => (0, import_lock.acquireLock)(lockPath()), "acquireLock"),
          releaseLock: /* @__PURE__ */ __name(async () => {
            try {
              await (0, import_lock.releaseLock)(lockPath());
            } catch (err) {
              logger.warn(`releaseLock: ${err.message}`);
            }
          }, "releaseLock"),
          isValidTag: import_refSafety.isValidTag,
          runPreflight: /* @__PURE__ */ __name(async (tag) => {
            const baseDeps = buildPreflightDeps(installMethod);
            return (0, import_preflight.runPreflight)(
              {
                targetTag: tag,
                diskSpaceMinMB: Number(import_Settings.default.updates.diskSpaceMinMB) || 500,
                requireSignature: import_Settings.default.updates.requireSignature,
                trustedKeysPath: import_Settings.default.updates.trustedKeysPath,
                currentNodeVersion: process.versions.node
              },
              {
                ...baseDeps,
                verifyTag: /* @__PURE__ */ __name(() => (0, import_trustedKeys.verifyReleaseTag)({
                  tag,
                  repoDir: import_Settings.default.root,
                  requireSignature: import_Settings.default.updates.requireSignature,
                  trustedKeysPath: import_Settings.default.updates.trustedKeysPath
                }), "verifyTag")
              }
            );
          }, "runPreflight"),
          createDrainer: /* @__PURE__ */ __name((opts) => {
            drainer = (0, import_SessionDrainer.createDrainer)(opts);
            return drainer;
          }, "createDrainer"),
          executeUpdate: /* @__PURE__ */ __name(async ({ targetTag: tag, initialState }) => (0, import_UpdateExecutor.executeUpdate)({
            repoDir: import_Settings.default.root,
            backupDir: backupDir(),
            spawnFn: import_cross_spawn.default,
            readSha: /* @__PURE__ */ __name(() => new Promise((resolve, reject) => {
              const c = (0, import_node_child_process.spawn)(
                "git",
                ["rev-parse", "HEAD"],
                { cwd: import_Settings.default.root, stdio: ["ignore", "pipe", "ignore"] }
              );
              let out = "";
              c.stdout.on("data", (b) => {
                out += b.toString();
              });
              c.on("close", (code) => code === 0 ? resolve(out.trim()) : reject(new Error(`git rev-parse exit ${code}`)));
              c.on("error", reject);
            }), "readSha"),
            copyFile: /* @__PURE__ */ __name(async (src, dst) => {
              await import_promises.default.mkdir(import_node_path.default.dirname(dst), { recursive: true });
              await import_promises.default.copyFile(src, dst);
            }, "copyFile"),
            saveState: /* @__PURE__ */ __name((s) => (0, import_state.saveState)((0, import_updater.stateFilePath)(), s), "saveState"),
            initialState,
            targetTag: tag,
            now: /* @__PURE__ */ __name(() => /* @__PURE__ */ new Date(), "now"),
            exit: /* @__PURE__ */ __name((code) => process.exit(code), "exit")
          }), "executeUpdate"),
          performRollback: /* @__PURE__ */ __name((s) => (0, import_RollbackHandler.performRollback)(s, (0, import_updater.getRollbackDeps)()), "performRollback"),
          appendLog: /* @__PURE__ */ __name((line) => (0, import_updateLog.appendLine)(logPath(), line), "appendLog"),
          broadcast: /* @__PURE__ */ __name((key, values) => broadcastShout(key, values), "broadcast"),
          onAccepted: /* @__PURE__ */ __name(({ drainEndsAt }) => {
            if (!responded) {
              responded = true;
              res.status(202).json({ accepted: true, drainEndsAt });
            }
          }, "onAccepted"),
          now: /* @__PURE__ */ __name(() => /* @__PURE__ */ new Date(), "now"),
          installMethod,
          settings: {
            tier: import_Settings.default.updates.tier,
            drainSeconds: Number(import_Settings.default.updates.drainSeconds) || 60,
            diskSpaceMinMB: Number(import_Settings.default.updates.diskSpaceMinMB) || 500,
            requireSignature: import_Settings.default.updates.requireSignature,
            trustedKeysPath: import_Settings.default.updates.trustedKeysPath,
            adminEmail: import_Settings.default.adminEmail
          }
        }
      });
      drainer = null;
      if (result.outcome === "preflight-failed") {
        void (0, import_updater.notifyApplyFailure)({
          outcome: "preflight-failed",
          targetTag,
          reason: result.reason
        });
      } else if (result.outcome === "rolled-back") {
        void (0, import_updater.notifyApplyFailure)({
          outcome: "rolled-back",
          targetTag,
          reason: "rolled-back"
        });
      }
      if (responded) return;
      switch (result.outcome) {
        case "no-known-latest":
          return res.status(409).json({ error: "no-known-latest" });
        case "invalid-tag":
          return res.status(409).json({ error: "invalid-tag-in-state" });
        case "busy":
          return res.status(409).json({ error: `execution-busy:${result.status}` });
        case "lock-held":
          return res.status(409).json({ error: "lock-held" });
        case "preflight-failed":
          return res.status(409).json({ error: "preflight-failed", reason: result.reason });
        case "cancelled":
          return res.status(409).json({ error: "cancelled-during-preflight" });
        case "pending-verification":
        case "rolled-back":
        default:
          return res.json({ outcome: result.outcome });
      }
    } catch (err) {
      logger.error(`apply failed: ${err.stack || err}`);
      (0, import_updateLog.appendLine)(logPath(), `[${(/* @__PURE__ */ new Date()).toISOString()}] APPLY_ERROR ${err.message}`);
      if (!res.headersSent) res.status(500).json({ error: "internal" });
    }
  }));
  app.post("/admin/update/cancel", wrapAsync(async (req, res) => {
    if (!requireAdminAction(req, res)) return;
    const state = await (0, import_state.loadState)((0, import_updater.stateFilePath)());
    const cancellable = /* @__PURE__ */ new Set(["scheduled", "preflight", "draining"]);
    if (!cancellable.has(state.execution.status)) {
      return res.status(409).json({ error: "not-cancellable", status: state.execution.status });
    }
    if (state.execution.status === "scheduled") (0, import_updater2.cancelScheduler)();
    if (drainer) drainer.cancel();
    const at = (/* @__PURE__ */ new Date()).toISOString();
    await (0, import_state.saveState)((0, import_updater.stateFilePath)(), {
      ...state,
      execution: { status: "idle" },
      lastResult: {
        targetTag: state.execution.targetTag ?? "",
        fromSha: "",
        outcome: "cancelled",
        reason: "admin-cancelled",
        at
      }
    });
    (0, import_updateLog.appendLine)(logPath(), `[${at}] CANCEL by admin during status=${state.execution.status}`);
    res.json({ cancelled: true });
  }));
  app.post("/admin/update/acknowledge", wrapAsync(async (req, res) => {
    if (!requireAdminAction(req, res)) return;
    const state = await (0, import_state.loadState)((0, import_updater.stateFilePath)());
    const terminal = /* @__PURE__ */ new Set(["rollback-failed", "preflight-failed", "rolled-back"]);
    const stalePending = state.execution.status === "pending-verification" && !(0, import_updater.isVerificationArmed)();
    if (!terminal.has(state.execution.status) && !stalePending) {
      return res.status(409).json({ error: "not-terminal", status: state.execution.status });
    }
    await (0, import_state.saveState)((0, import_updater.stateFilePath)(), { ...state, execution: { status: "idle" }, bootCount: 0 });
    (0, import_updateLog.appendLine)(logPath(), `[${(/* @__PURE__ */ new Date()).toISOString()}] ACKNOWLEDGE ${state.execution.status} -> idle`);
    res.json({ acknowledged: true });
  }));
  app.get("/admin/update/log", wrapAsync(async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const lines = await (0, import_updateLog.tailLines)(logPath(), 200);
    res.set("Content-Type", "text/plain; charset=utf-8");
    res.send(lines.join("\n"));
  }));
  cb();
}, "expressCreateServer");
