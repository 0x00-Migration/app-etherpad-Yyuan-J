var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var applyPipeline_exports = {};
__export(applyPipeline_exports, {
  applyUpdate: () => applyUpdate
});
module.exports = __toCommonJS(applyPipeline_exports);
const ALLOWED_ENTRY = /* @__PURE__ */ new Set([
  "idle",
  "verified",
  "preflight-failed",
  "rolled-back",
  "scheduled"
]);
const applyUpdate = /* @__PURE__ */ __name(async ({ targetTag, deps }) => {
  const state = await deps.loadState();
  if (!state.latest) return { outcome: "no-known-latest" };
  if (!deps.isValidTag(state.latest.tag) || state.latest.tag !== targetTag) {
    return { outcome: "invalid-tag" };
  }
  if (!ALLOWED_ENTRY.has(state.execution.status)) {
    return { outcome: "busy", status: state.execution.status };
  }
  if (!await deps.acquireLock()) return { outcome: "lock-held" };
  let releaseLock = true;
  try {
    const startedAt = deps.now().toISOString();
    const preState = {
      ...state,
      execution: { status: "preflight", targetTag, startedAt }
    };
    await deps.saveState(preState);
    deps.appendLog(`[${startedAt}] PREFLIGHT target=${targetTag}`);
    const pf = await deps.runPreflight(targetTag);
    if (!pf.ok) {
      const at = deps.now().toISOString();
      const reasonStr = pf.detail ? `${pf.reason}: ${pf.detail}` : pf.reason;
      await deps.saveState({
        ...preState,
        execution: { status: "preflight-failed", targetTag, reason: reasonStr, at },
        lastResult: { targetTag, fromSha: "", outcome: "preflight-failed", reason: reasonStr, at }
      });
      deps.appendLog(`[${at}] PREFLIGHT_FAILED ${reasonStr}`);
      return { outcome: "preflight-failed", reason: reasonStr };
    }
    const afterPreflight = await deps.loadState();
    if (afterPreflight.execution.status !== "preflight" || afterPreflight.execution.targetTag !== targetTag) {
      deps.appendLog(
        `[${deps.now().toISOString()}] APPLY aborted post-preflight (status=${afterPreflight.execution.status})`
      );
      return { outcome: "cancelled" };
    }
    const drainSeconds = deps.settings.drainSeconds;
    const drainer = deps.createDrainer({
      drainSeconds,
      broadcast: deps.broadcast ?? (() => {
      })
    });
    const drainEndsAt = new Date(deps.now().getTime() + drainSeconds * 1e3).toISOString();
    await deps.saveState({
      ...preState,
      execution: { status: "draining", targetTag, drainEndsAt, startedAt: deps.now().toISOString() }
    });
    deps.appendLog(`[${deps.now().toISOString()}] DRAIN start drainSeconds=${drainSeconds}`);
    deps.onAccepted?.({ drainEndsAt });
    const drainResult = await drainer.start();
    if (drainResult.outcome === "cancelled") {
      deps.appendLog(`[${deps.now().toISOString()}] DRAIN cancelled by admin`);
      return { outcome: "cancelled" };
    }
    const fresh = await deps.loadState();
    const r = await deps.executeUpdate({ targetTag, initialState: fresh });
    if (r.outcome !== "pending-verification") {
      const after = await deps.loadState();
      if (after.execution.status === "rolling-back") {
        releaseLock = false;
        await deps.performRollback(after);
        return { outcome: "rolled-back" };
      }
    }
    return { outcome: "pending-verification" };
  } finally {
    if (releaseLock) {
      try {
        await deps.releaseLock();
      } catch {
      }
    }
  }
}, "applyUpdate");
