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
var prometheus_exports = {};
__export(prometheus_exports, {
  default: () => prometheus_default
});
module.exports = __toCommonJS(prometheus_exports);
var import_prom_client = __toESM(require("prom-client"));
var import_prom_instruments = require("./prom-instruments");
const db = require("./db/DB").db;
const PadMessageHandler = require("./handler/PadMessageHandler");
const register = new import_prom_client.default.Registry();
const gaugeDB = new import_prom_client.default.Gauge({
  name: "ueberdb_stats",
  help: "ueberdb stats",
  labelNames: ["type"]
});
register.registerMetric(gaugeDB);
const totalUsersGauge = new import_prom_client.default.Gauge({
  name: "etherpad_total_users",
  help: "Total number of users"
});
register.registerMetric(totalUsersGauge);
const activePadsGauge = new import_prom_client.default.Gauge({
  name: "etherpad_active_pads",
  help: "Total number of active pads"
});
register.registerMetric(activePadsGauge);
if ((0, import_prom_instruments.enabled)()) {
  register.registerMetric(import_prom_instruments.padUsersGauge);
  register.registerMetric(import_prom_instruments.changesetApplyDuration);
  register.registerMetric(import_prom_instruments.socketEmitsTotal);
}
import_prom_client.default.collectDefaultMetrics({ register });
const monitor = /* @__PURE__ */ __name(async function() {
  for (const [metric, value] of Object.entries(db.metrics)) {
    if (typeof value !== "number") continue;
    gaugeDB.set({ type: metric }, value);
  }
  activePadsGauge.set(PadMessageHandler.getActivePadCountFromSessionInfos());
  totalUsersGauge.set(PadMessageHandler.getTotalActiveUsers());
  if ((0, import_prom_instruments.enabled)()) {
    import_prom_instruments.padUsersGauge.reset();
    for (const [padId, count] of PadMessageHandler.getPadUsersMap()) {
      import_prom_instruments.padUsersGauge.set({ padId }, count);
    }
  }
  return register;
}, "monitor");
var prometheus_default = monitor;
