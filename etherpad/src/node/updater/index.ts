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
var updater_exports = {};
__export(updater_exports, {
  _internal: () => _internal,
  cancelScheduler: () => cancelScheduler,
  expressCreateServer: () => expressCreateServer,
  getCurrentState: () => getCurrentState,
  getDetectedInstallMethod: () => getDetectedInstallMethod,
  getRollbackDeps: () => getRollbackDeps,
  isVerificationArmed: () => isVerificationArmed,
  markBootHealthy: () => markBootHealthy,
  notifyApplyFailure: () => notifyApplyFailure,
  resolveStalePendingVerification: () => resolveStalePendingVerification,
  shutdown: () => shutdown,
  smtpTransportKey: () => smtpTransportKey,
  stateFilePath: () => stateFilePath
});
module.exports = __toCommonJS(updater_exports);
var import_node_path = __toESM(require("node:path"));
var import_node_child_process = require("node:child_process");
var import_cross_spawn = __toESM(require("cross-spawn"));
var import_promises = __toESM(require("node:fs/promises"));
var import_log4js = __toESM(require("log4js"));
var import_Settings = __toESM(require("../utils/Settings"));
var import_InstallMethodDetector = require("./InstallMethodDetector");
var import_VersionChecker = require("./VersionChecker");
var import_state = require("./state");
var import_versionCompare = require("./versionCompare");
var import_UpdatePolicy = require("./UpdatePolicy");
var import_Notifier = require("./Notifier");
var import_RollbackHandler = require("./RollbackHandler");
var import_UpdateExecutor = require("./UpdateExecutor");
var import_Scheduler = require("./Scheduler");
var import_MaintenanceWindow = require("./MaintenanceWindow");
var import_applyPipeline = require("./applyPipeline");
var import_lock = require("./lock");
var import_preflight = require("./preflight");
var import_trustedKeys = require("./trustedKeys");
var import_SessionDrainer = require("./SessionDrainer");
var import_updateLog = require("./updateLog");
var import_refSafety = require("./refSafety");
const logger = import_log4js.default.getLogger("updater");
let detectedMethod = "managed";
let timer = null;
let initialTimer = null;
let checkInFlight = false;
let pendingVerification = null;
let bootRollbackInFlight = false;
let scheduler = null;
const stateFilePath = /* @__PURE__ */ __name(() => import_node_path.default.join(import_Settings.default.root, "var", "update-state.json"), "stateFilePath");
const getCurrentState = /* @__PURE__ */ __name(() => (0, import_state.loadState)(stateFilePath()), "getCurrentState");
const isVerificationArmed = /* @__PURE__ */ __name(() => bootRollbackInFlight || pendingVerification?.armed === true, "isVerificationArmed");
const resolveStalePendingVerification = /* @__PURE__ */ __name(async () => {
  const state = await getCurrentState();
  const exec = state.execution;
  if (exec.status !== "pending-verification" || isVerificationArmed() || exec.targetTag.replace(/^v/, "") !== (0, import_Settings.getEpVersion)()) {
    return state;
  }
  const at = (/* @__PURE__ */ new Date()).toISOString();
  const verified = {
    ...state,
    execution: { status: "verified", targetTag: exec.targetTag, verifiedAt: at },
    lastResult: {
      targetTag: exec.targetTag,
      fromSha: exec.fromSha,
      outcome: "verified",
      reason: null,
      at
    },
    bootCount: 0
  };
  await (0, import_state.saveState)(stateFilePath(), verified);
  logger.info(`updater: ${exec.targetTag} is running; marked the stale pending verification as verified`);
  return verified;
}, "resolveStalePendingVerification");
const getDetectedInstallMethod = /* @__PURE__ */ __name(() => detectedMethod, "getDetectedInstallMethod");
let transportCache = null;
const smtpTransportKey = /* @__PURE__ */ __name((mail) => JSON.stringify({
  host: mail.host ?? null,
  port: Number(mail.port) || 587,
  secure: !!mail.secure,
  auth: mail.auth ?? null
}), "smtpTransportKey");
const buildTransport = /* @__PURE__ */ __name(async (host) => {
  const { default: nodemailer } = await import("nodemailer");
  return nodemailer.createTransport({
    host,
    port: Number(import_Settings.default.mail.port) || 587,
    secure: !!import_Settings.default.mail.secure,
    auth: import_Settings.default.mail.auth ?? void 0
  });
}, "buildTransport");
const sendEmailViaSmtp = /* @__PURE__ */ __name(async (to, subject, body) => {
  const host = import_Settings.default.mail.host;
  if (!host || !import_Settings.default.mail.from) {
    logger.info(`(would send email) to=${to} subject="${subject}"`);
    return;
  }
  const key = smtpTransportKey(import_Settings.default.mail);
  if (!transportCache || transportCache.key !== key) {
    transportCache = { key, transporter: await buildTransport(host) };
  }
  try {
    await transportCache.transporter.sendMail({
      from: import_Settings.default.mail.from,
      to,
      subject,
      text: body
    });
    logger.info(`email sent to=${to} subject="${subject}"`);
  } catch (err) {
    logger.warn(`email send failed: ${err.message}`);
  }
}, "sendEmailViaSmtp");
const performCheck = /* @__PURE__ */ __name(async () => {
  if (import_Settings.default.updates.tier === "off") return;
  if (checkInFlight) return;
  checkInFlight = true;
  try {
    const before = await resolveStalePendingVerification();
    const result = await (0, import_VersionChecker.checkLatestRelease)({
      fetcher: import_VersionChecker.realFetcher,
      prevEtag: before.lastEtag,
      repo: import_Settings.default.updates.githubRepo
    });
    const state = await getCurrentState();
    const now = /* @__PURE__ */ new Date();
    state.lastCheckAt = now.toISOString();
    if (result.kind === "updated") {
      state.latest = result.release;
      state.lastEtag = result.etag;
    } else if (result.kind === "skipped-prerelease") {
      state.lastEtag = result.etag;
    } else if (result.kind === "notmodified") {
    } else if (result.kind === "ratelimited") {
      logger.warn("GitHub rate-limited; will retry at next interval");
    } else if (result.kind === "error") {
      logger.warn(`GitHub fetch error status=${result.status}`);
    }
    if (state.latest && import_Settings.default.adminEmail) {
      const current = (0, import_Settings.getEpVersion)();
      const policy = (0, import_UpdatePolicy.evaluatePolicy)({
        installMethod: detectedMethod,
        tier: import_Settings.default.updates.tier,
        current,
        latest: state.latest.version,
        maintenanceWindow: import_Settings.default.updates.maintenanceWindow
      });
      if (policy.canNotify) {
        const decision = (0, import_Notifier.decideEmails)({
          adminEmail: import_Settings.default.adminEmail,
          current,
          latest: state.latest.version,
          latestTag: state.latest.tag,
          isSevere: (0, import_versionCompare.isMinorOrMoreBehind)(current, state.latest.version),
          state: state.email,
          now
        });
        for (const email of decision.toSend) {
          await sendEmailViaSmtp(import_Settings.default.adminEmail, email.subject, email.body);
        }
        state.email = decision.newState;
      }
    }
    let executionDecidedFrom = null;
    if (state.latest && scheduler) {
      const current = (0, import_Settings.getEpVersion)();
      const policy = (0, import_UpdatePolicy.evaluatePolicy)({
        installMethod: detectedMethod,
        tier: import_Settings.default.updates.tier,
        current,
        latest: state.latest.version,
        executionStatus: state.execution.status,
        maintenanceWindow: import_Settings.default.updates.maintenanceWindow
      });
      const decision = (0, import_Scheduler.decideSchedule)({
        state,
        now,
        policy,
        latest: state.latest,
        current,
        preApplyGraceMinutes: Number(import_Settings.default.updates.preApplyGraceMinutes) || 0,
        adminEmail: import_Settings.default.adminEmail,
        maintenanceWindow: policy.canAutonomous ? (0, import_MaintenanceWindow.parseWindow)(import_Settings.default.updates.maintenanceWindow) : null
      });
      if (decision.action === "schedule") {
        executionDecidedFrom = state.execution.status;
        state.execution = decision.newExecution;
        state.email = decision.newEmailState;
        for (const e of decision.emails) {
          if (import_Settings.default.adminEmail) {
            await sendEmailViaSmtp(import_Settings.default.adminEmail, e.subject, e.body);
          }
        }
        scheduler.arm({
          targetTag: decision.newExecution.targetTag,
          scheduledFor: decision.newExecution.scheduledFor
        });
      } else if (decision.action === "cancel-schedule") {
        executionDecidedFrom = state.execution.status;
        state.execution = { status: "idle" };
        scheduler.cancel();
        logger.info(`updater: cancelled pending schedule (${decision.reason})`);
      }
    }
    const fresh = await getCurrentState();
    const merged = {
      ...fresh,
      lastCheckAt: state.lastCheckAt,
      latest: state.latest,
      lastEtag: state.lastEtag,
      email: state.email
    };
    if (executionDecidedFrom != null && fresh.execution.status === executionDecidedFrom) {
      merged.execution = state.execution;
    }
    await (0, import_state.saveState)(stateFilePath(), merged);
  } catch (err) {
    logger.warn(`Updater check failed: ${err.message}`);
  } finally {
    checkInFlight = false;
  }
}, "performCheck");
const startPolling = /* @__PURE__ */ __name(() => {
  const rawHours = Number(import_Settings.default.updates.checkIntervalHours);
  const safeHours = Number.isFinite(rawHours) ? Math.min(168, Math.max(1, rawHours)) : 6;
  if (safeHours !== rawHours) {
    logger.warn(`updates.checkIntervalHours invalid (${import_Settings.default.updates.checkIntervalHours}); using ${safeHours}h`);
  }
  const intervalMs = safeHours * 60 * 60 * 1e3;
  if (timer) clearInterval(timer);
  if (initialTimer) clearTimeout(initialTimer);
  timer = setInterval(() => {
    void performCheck();
  }, intervalMs);
  initialTimer = setTimeout(() => {
    initialTimer = null;
    void performCheck();
  }, 5e3);
}, "startPolling");
const getRollbackDeps = /* @__PURE__ */ __name(() => ({
  repoDir: import_Settings.default.root,
  backupDir: import_node_path.default.join(import_Settings.default.root, "var", "update-backup"),
  spawnFn: import_cross_spawn.default,
  copyFile: /* @__PURE__ */ __name(async (src, dst) => {
    await import_promises.default.mkdir(import_node_path.default.dirname(dst), { recursive: true });
    await import_promises.default.copyFile(src, dst);
  }, "copyFile"),
  saveState: /* @__PURE__ */ __name((s) => (0, import_state.saveState)(stateFilePath(), s), "saveState"),
  exit: /* @__PURE__ */ __name((code) => process.exit(code), "exit"),
  now: /* @__PURE__ */ __name(() => /* @__PURE__ */ new Date(), "now"),
  rollbackHealthCheckSeconds: Number(import_Settings.default.updates.rollbackHealthCheckSeconds) || 60
}), "getRollbackDeps");
const lockPath = /* @__PURE__ */ __name(() => import_node_path.default.join(import_Settings.default.root, "var", "update.lock"), "lockPath");
const logPath = /* @__PURE__ */ __name(() => import_node_path.default.join(import_Settings.default.root, "var", "log", "update.log"), "logPath");
const buildSchedulerApplyDeps = /* @__PURE__ */ __name(() => ({
  loadState: /* @__PURE__ */ __name(() => (0, import_state.loadState)(stateFilePath()), "loadState"),
  saveState: /* @__PURE__ */ __name((s) => (0, import_state.saveState)(stateFilePath(), s), "saveState"),
  acquireLock: /* @__PURE__ */ __name(() => (0, import_lock.acquireLock)(lockPath()), "acquireLock"),
  releaseLock: /* @__PURE__ */ __name(async () => {
    try {
      await (0, import_lock.releaseLock)(lockPath());
    } catch (err) {
      logger.warn(`releaseLock: ${err.message}`);
    }
  }, "releaseLock"),
  isValidTag: import_refSafety.isValidTag,
  runPreflight: /* @__PURE__ */ __name(async (tag) => (0, import_preflight.runPreflight)(
    {
      targetTag: tag,
      diskSpaceMinMB: Number(import_Settings.default.updates.diskSpaceMinMB) || 500,
      requireSignature: import_Settings.default.updates.requireSignature,
      trustedKeysPath: import_Settings.default.updates.trustedKeysPath,
      currentNodeVersion: process.versions.node
    },
    {
      installMethod: detectedMethod,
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
      lockHeld: /* @__PURE__ */ __name(async () => false, "lockHeld"),
      // pipeline already holds the lock here
      remoteHasTag: /* @__PURE__ */ __name((tagName) => new Promise((resolve) => {
        const c = (0, import_node_child_process.spawn)(
          "git",
          ["ls-remote", "--tags", "origin", tagName],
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
        tag,
        repoDir: import_Settings.default.root,
        requireSignature: import_Settings.default.updates.requireSignature,
        trustedKeysPath: import_Settings.default.updates.trustedKeysPath
      }), "verifyTag"),
      readTargetEnginesNode: /* @__PURE__ */ __name((tagName) => new Promise((resolve) => {
        const c = (0, import_node_child_process.spawn)(
          "git",
          ["show", `${tagName}:package.json`],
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
    }
  ), "runPreflight"),
  createDrainer: /* @__PURE__ */ __name((opts) => (0, import_SessionDrainer.createDrainer)(opts), "createDrainer"),
  executeUpdate: /* @__PURE__ */ __name(async ({ targetTag, initialState }) => (0, import_UpdateExecutor.executeUpdate)({
    repoDir: import_Settings.default.root,
    backupDir: import_node_path.default.join(import_Settings.default.root, "var", "update-backup"),
    spawnFn: import_cross_spawn.default,
    readSha: /* @__PURE__ */ __name(() => new Promise((resolve, reject) => {
      const c = (0, import_node_child_process.spawn)("git", ["rev-parse", "HEAD"], { cwd: import_Settings.default.root, stdio: ["ignore", "pipe", "ignore"] });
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
    saveState: /* @__PURE__ */ __name((s) => (0, import_state.saveState)(stateFilePath(), s), "saveState"),
    initialState,
    targetTag,
    now: /* @__PURE__ */ __name(() => /* @__PURE__ */ new Date(), "now"),
    exit: /* @__PURE__ */ __name((code) => process.exit(code), "exit")
  }), "executeUpdate"),
  performRollback: /* @__PURE__ */ __name((s) => (0, import_RollbackHandler.performRollback)(s, getRollbackDeps()), "performRollback"),
  appendLog: /* @__PURE__ */ __name((line) => (0, import_updateLog.appendLine)(logPath(), line), "appendLog"),
  now: /* @__PURE__ */ __name(() => /* @__PURE__ */ new Date(), "now"),
  installMethod: detectedMethod,
  settings: {
    tier: import_Settings.default.updates.tier,
    drainSeconds: Number(import_Settings.default.updates.drainSeconds) || 60,
    diskSpaceMinMB: Number(import_Settings.default.updates.diskSpaceMinMB) || 500,
    requireSignature: import_Settings.default.updates.requireSignature,
    trustedKeysPath: import_Settings.default.updates.trustedKeysPath,
    adminEmail: import_Settings.default.adminEmail
  }
}), "buildSchedulerApplyDeps");
const cancelScheduler = /* @__PURE__ */ __name(() => {
  scheduler?.cancel();
}, "cancelScheduler");
const failureOutcomeFromApplyResult = /* @__PURE__ */ __name((outcome) => {
  if (outcome === "preflight-failed") return "preflight-failed";
  if (outcome === "rolled-back") return "rolled-back";
  return null;
}, "failureOutcomeFromApplyResult");
const notifyApplyFailure = /* @__PURE__ */ __name(async (params) => {
  try {
    const state = await (0, import_state.loadState)(stateFilePath());
    const decision = (0, import_Notifier.decideOutcomeEmail)({
      adminEmail: import_Settings.default.adminEmail,
      outcome: params.outcome,
      reason: params.reason,
      targetTag: params.targetTag,
      currentVersion: (0, import_Settings.getEpVersion)(),
      state: state.email
    });
    if (decision.toSend.length === 0) return;
    for (const e of decision.toSend) {
      if (import_Settings.default.adminEmail) {
        await sendEmailViaSmtp(import_Settings.default.adminEmail, e.subject, e.body);
      }
    }
    await (0, import_state.saveState)(stateFilePath(), { ...state, email: decision.newState });
  } catch (err) {
    logger.warn(`notifyApplyFailure: ${err.message}`);
  }
}, "notifyApplyFailure");
const schedulerTriggerApply = /* @__PURE__ */ __name(async (targetTag) => {
  try {
    const state = await (0, import_state.loadState)(stateFilePath());
    const policy = state.latest ? (0, import_UpdatePolicy.evaluatePolicy)({
      installMethod: detectedMethod,
      tier: import_Settings.default.updates.tier,
      current: (0, import_Settings.getEpVersion)(),
      latest: state.latest.version,
      executionStatus: state.execution.status,
      maintenanceWindow: import_Settings.default.updates.maintenanceWindow
    }) : { canNotify: false, canManual: false, canAuto: false, canAutonomous: false, reason: "no-latest" };
    const window = policy.canAutonomous ? (0, import_MaintenanceWindow.parseWindow)(import_Settings.default.updates.maintenanceWindow) : null;
    const decision = (0, import_Scheduler.decideTriggerApply)({
      state,
      targetTag,
      policy,
      now: /* @__PURE__ */ new Date(),
      maintenanceWindow: window
    });
    if (decision.action === "abort") {
      logger.info(`scheduler fired for ${targetTag} but aborting (${decision.reason})`);
      return;
    }
    if (decision.action === "clear-schedule") {
      logger.info(
        `scheduler fired for ${targetTag} but policy denies auto (${decision.reason}); clearing schedule`
      );
      await (0, import_state.saveState)(stateFilePath(), { ...state, execution: { status: "idle" } });
      return;
    }
    if (decision.action === "defer") {
      logger.info(`scheduler deferred ${targetTag} to next maintenance window at ${decision.nextStart}`);
      const sched = state.execution.status === "scheduled" ? state.execution : null;
      if (sched) {
        await (0, import_state.saveState)(stateFilePath(), {
          ...state,
          execution: { ...sched, scheduledFor: decision.nextStart }
        });
        scheduler?.arm({ targetTag, scheduledFor: decision.nextStart });
      }
      return;
    }
    const result = await (0, import_applyPipeline.applyUpdate)({ targetTag, deps: buildSchedulerApplyDeps() });
    logger.info(`scheduler apply finished: ${result.outcome}`);
    const failureKind = failureOutcomeFromApplyResult(result.outcome);
    if (failureKind) {
      const reason = result.reason ?? failureKind;
      await notifyApplyFailure({ outcome: failureKind, reason, targetTag });
    }
  } catch (err) {
    logger.warn(`scheduler apply failed: ${err.message}`);
  }
}, "schedulerTriggerApply");
const expressCreateServer = /* @__PURE__ */ __name(async () => {
  detectedMethod = await (0, import_InstallMethodDetector.detectInstallMethod)({
    override: import_Settings.default.updates.installMethod,
    rootDir: import_Settings.default.root
  });
  logger.info(`updater: install method = ${detectedMethod}, tier = ${import_Settings.default.updates.tier}`);
  const state = await getCurrentState();
  pendingVerification = (0, import_RollbackHandler.checkPendingVerification)(state, getRollbackDeps());
  if (pendingVerification.rollingBack) bootRollbackInFlight = true;
  const failureOutcome = state.lastResult?.outcome === "rolled-back" ? "rolled-back" : state.lastResult?.outcome === "rollback-failed" ? "rollback-failed" : state.lastResult?.outcome === "preflight-failed" ? "preflight-failed" : null;
  if (failureOutcome && state.lastResult) {
    void notifyApplyFailure({
      outcome: failureOutcome,
      targetTag: state.lastResult.targetTag,
      reason: state.lastResult.reason ?? failureOutcome
    });
  }
  if (import_Settings.default.updates.tier === "off") {
    if (state.execution.status === "scheduled") {
      logger.info(
        `updater: discarding pending Tier 3 schedule for ${state.execution.targetTag} because updates.tier="off"`
      );
      state.execution = { status: "idle" };
      await (0, import_state.saveState)(stateFilePath(), state);
    }
  } else {
    scheduler = (0, import_Scheduler.createSchedulerRunner)({
      now: /* @__PURE__ */ __name(() => /* @__PURE__ */ new Date(), "now"),
      setTimer: /* @__PURE__ */ __name((cb, ms) => setTimeout(cb, ms), "setTimer"),
      clearTimer: clearTimeout,
      triggerApply: schedulerTriggerApply
    });
    if (state.execution.status === "scheduled") {
      logger.info(`updater: rehydrating Tier 3 schedule for ${state.execution.targetTag} at ${state.execution.scheduledFor}`);
      scheduler.arm({
        targetTag: state.execution.targetTag,
        scheduledFor: state.execution.scheduledFor
      });
    }
  }
  if (import_Settings.default.updates.tier !== "off") startPolling();
}, "expressCreateServer");
const markBootHealthy = /* @__PURE__ */ __name(() => {
  if (pendingVerification) {
    pendingVerification.markVerified();
    pendingVerification = null;
  }
}, "markBootHealthy");
const shutdown = /* @__PURE__ */ __name(async () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (initialTimer) {
    clearTimeout(initialTimer);
    initialTimer = null;
  }
  if (scheduler) {
    scheduler.cancel();
    scheduler = null;
  }
}, "shutdown");
const _internal = {
  performCheck,
  stateFilePath
};
