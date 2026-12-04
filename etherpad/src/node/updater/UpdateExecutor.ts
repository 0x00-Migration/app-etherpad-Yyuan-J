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
var UpdateExecutor_exports = {};
__export(UpdateExecutor_exports, {
  executeUpdate: () => executeUpdate
});
module.exports = __toCommonJS(UpdateExecutor_exports);
var import_node_path = __toESM(require("node:path"));
var import_log4js = __toESM(require("log4js"));
var import_updateLog = require("./updateLog");
var import_refSafety = require("./refSafety");
const logger = import_log4js.default.getLogger("updater");
const runStep = /* @__PURE__ */ __name((spawnFn, repoDir, logPath, cmd, args) => new Promise((resolve) => {
  let stderr = "";
  let settled = false;
  const settle = /* @__PURE__ */ __name((v) => {
    if (settled) return;
    settled = true;
    resolve(v);
  }, "settle");
  const child = spawnFn(cmd, args, { cwd: repoDir, stdio: ["ignore", "pipe", "pipe"] });
  const tag = `${cmd} ${args.join(" ")}`;
  child.stdout.on("data", (chunk) => {
    const txt = chunk.toString().trimEnd();
    logger.info(`[${tag}] ${txt}`);
    (0, import_updateLog.appendLine)(logPath, `[${(/* @__PURE__ */ new Date()).toISOString()}] ${tag} | ${txt}`);
  });
  child.stderr.on("data", (chunk) => {
    const txt = chunk.toString();
    stderr += txt;
    const trimmed = txt.trimEnd();
    logger.warn(`[${tag}] ${trimmed}`);
    (0, import_updateLog.appendLine)(logPath, `[${(/* @__PURE__ */ new Date()).toISOString()}] ${tag} ERR | ${trimmed}`);
  });
  child.on("error", (err) => {
    logger.error(`[${tag}] spawn error: ${err.message}`);
    (0, import_updateLog.appendLine)(logPath, `[${(/* @__PURE__ */ new Date()).toISOString()}] ${tag} SPAWN_ERR | ${err.message}`);
    settle({ code: 1, stderr: stderr + err.message });
  });
  child.on("close", (code) => settle({ code, stderr }));
}), "runStep");
const executeUpdate = /* @__PURE__ */ __name(async (deps) => {
  const logPath = import_node_path.default.join(deps.repoDir, "var", "log", "update.log");
  let fromSha = "";
  try {
    const safeTag = (0, import_refSafety.assertValidTag)(deps.targetTag);
    fromSha = await deps.readSha();
    let s = {
      ...deps.initialState,
      execution: {
        status: "executing",
        targetTag: deps.targetTag,
        fromSha,
        startedAt: deps.now().toISOString()
      },
      bootCount: 0
    };
    await deps.saveState(s);
    await deps.copyFile(
      import_node_path.default.join(deps.repoDir, "pnpm-lock.yaml"),
      import_node_path.default.join(deps.backupDir, "pnpm-lock.yaml")
    );
    const fail = /* @__PURE__ */ __name(async (outcome, reason) => {
      s = {
        ...s,
        execution: {
          status: "rolling-back",
          reason,
          targetTag: deps.targetTag,
          fromSha,
          at: deps.now().toISOString()
        }
      };
      await deps.saveState(s);
      logger.error(`update step failed (${outcome}): ${reason}`);
      (0, import_updateLog.appendLine)(logPath, `[${deps.now().toISOString()}] FAIL ${outcome}: ${reason}`);
      return { outcome, reason };
    }, "fail");
    let r = await runStep(deps.spawnFn, deps.repoDir, logPath, "git", ["fetch", "--tags", "origin"]);
    if (r.code !== 0) return fail("failed-checkout", `git fetch exit ${r.code}: ${r.stderr.trim()}`);
    r = await runStep(
      deps.spawnFn,
      deps.repoDir,
      logPath,
      "git",
      ["checkout", (0, import_refSafety.refsTagsForm)(safeTag)]
    );
    if (r.code !== 0) return fail("failed-checkout", `git checkout exit ${r.code}: ${r.stderr.trim()}`);
    r = await runStep(deps.spawnFn, deps.repoDir, logPath, "pnpm", ["install", "--frozen-lockfile"]);
    if (r.code !== 0) return fail("failed-install", `pnpm install exit ${r.code}: ${r.stderr.trim()}`);
    r = await runStep(deps.spawnFn, deps.repoDir, logPath, "pnpm", ["run", "build:ui"]);
    if (r.code !== 0) return fail("failed-build", `pnpm run build:ui exit ${r.code}: ${r.stderr.trim()}`);
    s = {
      ...s,
      execution: {
        status: "pending-verification",
        targetTag: deps.targetTag,
        fromSha,
        // Real deadline is computed at next boot using rollbackHealthCheckSeconds.
        // We persist a placeholder here purely so the field is present.
        deadlineAt: deps.now().toISOString()
      },
      bootCount: 0
    };
    await deps.saveState(s);
    logger.info(`update executed: ${fromSha} -> ${deps.targetTag}; exiting 75 for supervisor restart`);
    void (0, import_updateLog.appendLine)(logPath, `[${deps.now().toISOString()}] OK pending-verification ${fromSha} -> ${deps.targetTag}; exiting 75`);
    deps.exit(75);
    return { outcome: "pending-verification" };
  } catch (err) {
    const reason = `executor exception: ${err.message}`;
    logger.error(reason);
    void (0, import_updateLog.appendLine)(logPath, `[${deps.now().toISOString()}] EXECUTOR_THROW ${reason}`);
    try {
      await deps.saveState({
        ...deps.initialState,
        execution: {
          status: "rolling-back",
          reason,
          targetTag: deps.targetTag,
          fromSha,
          at: deps.now().toISOString()
        },
        bootCount: 0
      });
    } catch (saveErr) {
      logger.error(`could not persist rolling-back: ${saveErr.message}`);
    }
    return { outcome: "failed-checkout", reason };
  }
}, "executeUpdate");
