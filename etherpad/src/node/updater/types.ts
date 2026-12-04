var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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
var types_exports = {};
__export(types_exports, {
  EMPTY_STATE: () => EMPTY_STATE,
  EXECUTION_STATUSES: () => EXECUTION_STATUSES
});
module.exports = __toCommonJS(types_exports);
const EXECUTION_STATUSES = [
  "idle",
  "scheduled",
  "preflight",
  "preflight-failed",
  "draining",
  "executing",
  "pending-verification",
  "verified",
  "rolling-back",
  "rolled-back",
  "rollback-failed"
];
const EMPTY_STATE = {
  schemaVersion: 1,
  lastCheckAt: null,
  lastEtag: null,
  latest: null,
  email: {
    severeAt: null,
    graceStartTag: null,
    lastFailureKey: null
  },
  execution: { status: "idle" },
  bootCount: 0,
  lastResult: null
};
