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
var RollbackHandler_exports = {};
__export(RollbackHandler_exports, {
  checkPendingVerification: () => checkPendingVerification,
  performRollback: () => performRollback
});
module.exports = __toCommonJS(RollbackHandler_exports);
var import_node_path = __toESM(require("node:path"));
var import_log4js = __toESM(require("log4js"));
var import_updateLog = require("./updateLog");
const logger = import_log4js.default.getLogger("updater");
const runStep = /* @__PURE__ */ __name((spawnFn, cwd, logPath, cmd, args) => new Promise((resolve) => {
  let settled = false;
  const settle = /* @__PURE__ */ __name((c) => {
    if (settled) return;
    settled = true;
    resolve(c);
  }, "settle");
  const child = spawnFn(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
  const tag = `${cmd} ${args.join(" ")}`;
  child.stdout.on("data", (b) => {
    const t = b.toString().trimEnd();
    logger.info(`[rollback ${tag}] ${t}`);
    (0, import_updateLog.appendLine)(logPath, `[${(/* @__PURE__ */ new Date()).toISOString()}] rollback ${tag} | ${t}`);
  });
  child.stderr.on("data", (b) => {
    const t = b.toString().trimEnd();
    logger.warn(`[rollback ${tag}] ${t}`);
    (0, import_updateLog.appendLine)(logPath, `[${(/* @__PURE__ */ new Date()).toISOString()}] rollback ${tag} ERR | ${t}`);
  });
  child.on("error", (err) => {
    logger.error(`[rollback ${tag}] spawn error: ${err.message}`);
    (0, import_updateLog.appendLine)(logPath, `[${(/* @__PURE__ */ new Date()).toISOString()}] rollback ${tag} SPAWN_ERR | ${err.message}`);
    settle(1);
  });
  child.on("close", (c) => settle(c));
}), "runStep");
const performRollback = /* @__PURE__ */ __name(async (state, deps) => {
  const exec = state.execution;
  if (exec.status !== "rolling-back" && exec.status !== "pending-verification") {
    throw new Error(`performRollback called from unexpected status: ${exec.status}`);
  }
  const fromSha = exec.fromSha;
  const targetTag = exec.targetTag;
  const reason = exec.status === "rolling-back" ? exec.reason : "health-check-failed-or-crash-loop";
  const logPath = import_node_path.default.join(deps.repoDir, "var", "log", "update.log");
  const failTerminal = /* @__PURE__ */ __name(async (subReason) => {
    const at2 = deps.now().toISOString();
    await deps.saveState({
      ...state,
      execution: {
        status: "rollback-failed",
        reason: `${reason}; rollback also failed: ${subReason}`,
        targetTag,
        fromSha,
        at: at2
      },
      lastResult: {
        targetTag,
        fromSha,
        outcome: "rollback-failed",
        reason: `${reason}; rollback failed: ${subReason}`,
        at: at2
      },
      bootCount: 0
    });
    logger.error(
      `rollback FAILED: ${subReason}; manual intervention required (POST /admin/update/acknowledge after fixing)`
    );
    (0, import_updateLog.appendLine)(logPath, `[${at2}] ROLLBACK_FAILED ${subReason}`);
    deps.exit(75);
  }, "failTerminal");
  const checkoutCode = await runStep(
    deps.spawnFn,
    deps.repoDir,
    logPath,
    "git",
    ["checkout", "-f", fromSha]
  );
  if (checkoutCode !== 0) return failTerminal(`git checkout -f ${fromSha} exit ${checkoutCode}`);
  try {
    await deps.copyFile(
      import_node_path.default.join(deps.backupDir, "pnpm-lock.yaml"),
      import_node_path.default.join(deps.repoDir, "pnpm-lock.yaml")
    );
  } catch (err) {
    if (err?.code !== "ENOENT") {
      return failTerminal(`copy lockfile: ${err.message}`);
    }
  }
  const installCode = await runStep(deps.spawnFn, deps.repoDir, logPath, "pnpm", ["install", "--frozen-lockfile"]);
  if (installCode !== 0) return failTerminal(`pnpm install exit ${installCode}`);
  const at = deps.now().toISOString();
  await deps.saveState({
    ...state,
    execution: { status: "rolled-back", reason, targetTag, restoredSha: fromSha, at },
    lastResult: { targetTag, fromSha, outcome: "rolled-back", reason, at },
    bootCount: 0
  });
  logger.warn(`rolled back to ${fromSha} (reason: ${reason})`);
  (0, import_updateLog.appendLine)(logPath, `[${at}] ROLLED_BACK to ${fromSha}; reason=${reason}; exiting 75`);
  deps.exit(75);
}, "performRollback");
const checkPendingVerification = /* @__PURE__ */ __name((state, deps) => {
  const exec = state.execution;
  if (exec.status !== "pending-verification") return { armed: false, markVerified: /* @__PURE__ */ __name(() => {
  }, "markVerified") };
  const fireRollback = /* @__PURE__ */ __name((s) => {
    void performRollback(s, deps).catch((err) => {
      logger.error(`performRollback unhandled rejection: ${err.message}`);
      const fb = {
        ...s,
        execution: {
          status: "rollback-failed",
          reason: `unhandled rollback rejection: ${err.message}`,
          targetTag: s.execution.targetTag ?? "",
          fromSha: s.execution.fromSha ?? "",
          at: deps.now().toISOString()
        },
        bootCount: 0
      };
      void deps.saveState(fb).catch((saveErr) => {
        logger.error(`fallback saveState rejected: ${saveErr.message}`);
      }).finally(() => deps.exit(75));
    });
  }, "fireRollback");
  const fireSaveState = /* @__PURE__ */ __name((s, ctx) => {
    void deps.saveState(s).catch((err) => {
      logger.warn(`saveState (${ctx}) rejected: ${err.message}`);
    });
  }, "fireSaveState");
  if (state.bootCount > 2) {
    fireRollback(state);
    return { armed: false, markVerified: /* @__PURE__ */ __name(() => {
    }, "markVerified"), rollingBack: true };
  }
  const incremented = { ...state, bootCount: state.bootCount + 1 };
  fireSaveState(incremented, "bootCount-increment");
  let cleared = false;
  const timer = setTimeout(() => {
    if (cleared) return;
    fireRollback({
      ...incremented,
      execution: {
        status: "rolling-back",
        reason: "health-check-timeout",
        targetTag: exec.targetTag,
        fromSha: exec.fromSha,
        at: deps.now().toISOString()
      }
    });
  }, deps.rollbackHealthCheckSeconds * 1e3);
  return {
    armed: true,
    markVerified: /* @__PURE__ */ __name(() => {
      if (cleared) return;
      cleared = true;
      clearTimeout(timer);
      const at = deps.now().toISOString();
      fireSaveState({
        ...incremented,
        execution: { status: "verified", targetTag: exec.targetTag, verifiedAt: at },
        lastResult: {
          targetTag: exec.targetTag,
          fromSha: exec.fromSha,
          outcome: "verified",
          reason: null,
          at
        },
        bootCount: 0
      }, "mark-verified");
      logger.info(`update verified after restart: ${exec.fromSha} -> ${exec.targetTag}`);
    }, "markVerified")
  };
}, "checkPendingVerification");
