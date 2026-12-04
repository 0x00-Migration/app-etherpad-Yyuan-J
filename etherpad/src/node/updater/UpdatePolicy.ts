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
var UpdatePolicy_exports = {};
__export(UpdatePolicy_exports, {
  evaluatePolicy: () => evaluatePolicy
});
module.exports = __toCommonJS(UpdatePolicy_exports);
var import_versionCompare = require("./versionCompare");
var import_MaintenanceWindow = require("./MaintenanceWindow");
const WRITABLE_METHODS = /* @__PURE__ */ new Set(["git"]);
const evaluatePolicy = /* @__PURE__ */ __name(({
  installMethod,
  tier,
  current,
  latest,
  executionStatus,
  maintenanceWindow
}) => {
  if (tier === "off") {
    return { canNotify: false, canManual: false, canAuto: false, canAutonomous: false, reason: "tier-off" };
  }
  if ((0, import_versionCompare.compareSemver)(current, latest) >= 0) {
    return { canNotify: false, canManual: false, canAuto: false, canAutonomous: false, reason: "up-to-date" };
  }
  const canNotify = true;
  const writable = WRITABLE_METHODS.has(installMethod);
  if (!writable) {
    return { canNotify, canManual: false, canAuto: false, canAutonomous: false, reason: "install-method-not-writable" };
  }
  const terminal = executionStatus === "rollback-failed";
  const canManual = tier === "manual" || tier === "auto" || tier === "autonomous";
  const canAuto = !terminal && (tier === "auto" || tier === "autonomous");
  let canAutonomous = false;
  let windowReason = null;
  if (!terminal && tier === "autonomous") {
    if (maintenanceWindow == null) {
      windowReason = "maintenance-window-missing";
    } else if ((0, import_MaintenanceWindow.parseWindow)(maintenanceWindow) == null) {
      windowReason = "maintenance-window-invalid";
    } else {
      canAutonomous = true;
    }
  }
  const reason = terminal ? "rollback-failed-terminal" : windowReason ?? "ok";
  return { canNotify, canManual, canAuto, canAutonomous, reason };
}, "evaluatePolicy");
