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
var Notifier_exports = {};
__export(Notifier_exports, {
  decideEmails: () => decideEmails,
  decideOutcomeEmail: () => decideOutcomeEmail
});
module.exports = __toCommonJS(Notifier_exports);
const DAY = 24 * 60 * 60 * 1e3;
const SEVERE_INTERVAL = 30 * DAY;
const sinceMs = /* @__PURE__ */ __name((iso, now) => iso ? now.getTime() - new Date(iso).getTime() : Infinity, "sinceMs");
const decideEmails = /* @__PURE__ */ __name((input) => {
  const { adminEmail, current, latest, isSevere, state, now } = input;
  if (!adminEmail) return { toSend: [], newState: state };
  const toSend = [];
  const newState = { ...state };
  if (isSevere) {
    const sinceSevere = sinceMs(state.severeAt, now);
    if (sinceSevere >= SEVERE_INTERVAL) {
      toSend.push({
        kind: "severe",
        subject: `[Etherpad] Your instance is outdated (${current})`,
        body: `Your Etherpad version (${current}) is at least one minor release behind the latest published version (${latest}). Consider scheduling an upgrade.`
      });
      newState.severeAt = now.toISOString();
    }
  }
  return { toSend, newState };
}, "decideEmails");
const decideOutcomeEmail = /* @__PURE__ */ __name((input) => {
  const { adminEmail, outcome, reason, targetTag, currentVersion, state } = input;
  if (!adminEmail) return { toSend: [], newState: state };
  const key = `${outcome}:${targetTag}`;
  const isTerminal = outcome === "rollback-failed";
  if (!isTerminal && state.lastFailureKey === key) {
    return { toSend: [], newState: state };
  }
  const kind = outcome === "preflight-failed" ? "update-preflight-failed" : outcome === "rolled-back" ? "update-rolled-back" : "update-rollback-failed";
  const titleByKind = {
    "update-preflight-failed": `[Etherpad] Auto-update to ${targetTag} blocked at preflight`,
    "update-rolled-back": `[Etherpad] Auto-update to ${targetTag} rolled back`,
    "update-rollback-failed": `[Etherpad] Auto-update FAILED and could not be rolled back \u2014 manual intervention required`
  };
  const bodyTail = isTerminal ? " Visit /admin/update and POST /admin/update/acknowledge after restoring a working install." : " Visit /admin/update for details.";
  const body = `Etherpad attempted to auto-update to ${targetTag} but failed: ${reason}.
The running version is ${currentVersion}.${bodyTail}`;
  return {
    toSend: [{ kind, subject: titleByKind[kind], body }],
    newState: { ...state, lastFailureKey: key }
  };
}, "decideOutcomeEmail");
