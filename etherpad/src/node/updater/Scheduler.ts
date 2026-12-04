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
var Scheduler_exports = {};
__export(Scheduler_exports, {
  createSchedulerRunner: () => createSchedulerRunner,
  decideSchedule: () => decideSchedule,
  decideTriggerApply: () => decideTriggerApply
});
module.exports = __toCommonJS(Scheduler_exports);
var import_MaintenanceWindow = require("./MaintenanceWindow");
const IN_FLIGHT = /* @__PURE__ */ new Set([
  "preflight",
  "draining",
  "executing",
  "pending-verification",
  "rolling-back"
]);
const TERMINAL = /* @__PURE__ */ new Set([
  "preflight-failed",
  "rolled-back",
  "rollback-failed"
]);
const MAX_GRACE_MINUTES = 7 * 24 * 60;
const clampGrace = /* @__PURE__ */ __name((m) => {
  if (!Number.isFinite(m) || m <= 0) return 0;
  return Math.min(MAX_GRACE_MINUTES, Math.floor(m));
}, "clampGrace");
const decideSchedule = /* @__PURE__ */ __name((input) => {
  const {
    state,
    now,
    policy,
    latest,
    current,
    preApplyGraceMinutes,
    adminEmail,
    maintenanceWindow
  } = input;
  const status = state.execution.status;
  if (!latest) return { action: "nothing" };
  if (!policy.canAuto) {
    if (status === "scheduled") return { action: "cancel-schedule", reason: "policy-denied" };
    return { action: "nothing" };
  }
  if (IN_FLIGHT.has(status) || TERMINAL.has(status)) return { action: "nothing" };
  if (status === "scheduled" && state.execution.targetTag === latest.tag) {
    return { action: "nothing" };
  }
  const graceMs = clampGrace(preApplyGraceMinutes) * 60 * 1e3;
  let scheduledForDate = new Date(now.getTime() + graceMs);
  if (policy.canAutonomous && maintenanceWindow) {
    if (!(0, import_MaintenanceWindow.inWindow)(scheduledForDate, maintenanceWindow)) {
      scheduledForDate = (0, import_MaintenanceWindow.nextWindowStart)(scheduledForDate, maintenanceWindow);
    }
  }
  const scheduledFor = scheduledForDate.toISOString();
  const newExecution = {
    status: "scheduled",
    targetTag: latest.tag,
    scheduledFor,
    startedAt: now.toISOString()
  };
  const emails = [];
  const newEmailState = { ...state.email };
  if (adminEmail && state.email.graceStartTag !== latest.tag) {
    emails.push({
      kind: "grace-start",
      subject: `[Etherpad] Auto-update scheduled for ${latest.version}`,
      body: `Etherpad will auto-update to ${latest.tag} at ${scheduledFor}. Your version is ${current}. To cancel, visit /admin/update.`
    });
    newEmailState.graceStartTag = latest.tag;
  }
  return { action: "schedule", newExecution, emails, newEmailState };
}, "decideSchedule");
const decideTriggerApply = /* @__PURE__ */ __name(({
  state,
  targetTag,
  policy,
  now,
  maintenanceWindow
}) => {
  if (state.execution.status !== "scheduled") {
    return { action: "abort", reason: `state=${state.execution.status}` };
  }
  if (state.execution.targetTag !== targetTag) {
    return { action: "abort", reason: `tag=${state.execution.targetTag}` };
  }
  if (!state.latest) return { action: "abort", reason: "no-latest" };
  if (!policy.canAuto) return { action: "clear-schedule", reason: policy.reason || "policy-denied" };
  if (policy.canAutonomous && maintenanceWindow && now && !(0, import_MaintenanceWindow.inWindow)(now, maintenanceWindow)) {
    return {
      action: "defer",
      nextStart: (0, import_MaintenanceWindow.nextWindowStart)(now, maintenanceWindow).toISOString(),
      reason: "outside-maintenance-window"
    };
  }
  return { action: "fire" };
}, "decideTriggerApply");
const createSchedulerRunner = /* @__PURE__ */ __name(({
  now,
  setTimer,
  clearTimer,
  triggerApply
}) => {
  let timer = null;
  let armedFor = null;
  return {
    arm: /* @__PURE__ */ __name(({ targetTag, scheduledFor }) => {
      if (timer) {
        clearTimer(timer);
        timer = null;
      }
      armedFor = targetTag;
      const delay = Math.max(0, new Date(scheduledFor).getTime() - now().getTime());
      timer = setTimer(() => {
        timer = null;
        const tag = armedFor;
        armedFor = null;
        if (!tag) return;
        void triggerApply(tag);
      }, delay);
    }, "arm"),
    cancel: /* @__PURE__ */ __name(() => {
      if (timer) {
        clearTimer(timer);
        timer = null;
      }
      armedFor = null;
    }, "cancel")
  };
}, "createSchedulerRunner");
