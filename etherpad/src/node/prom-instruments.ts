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
var prom_instruments_exports = {};
__export(prom_instruments_exports, {
  changesetApplyDuration: () => changesetApplyDuration,
  enabled: () => enabled,
  padUsersGauge: () => padUsersGauge,
  recordChangesetApply: () => recordChangesetApply,
  recordSocketEmit: () => recordSocketEmit,
  socketEmitsTotal: () => socketEmitsTotal
});
module.exports = __toCommonJS(prom_instruments_exports);
var import_prom_client = __toESM(require("prom-client"));
var import_Settings = __toESM(require("./utils/Settings"));
const enabled = /* @__PURE__ */ __name(() => import_Settings.default.scalingDiveMetrics === true, "enabled");
const changesetApplyDuration = new import_prom_client.default.Histogram({
  name: "etherpad_changeset_apply_duration_seconds",
  help: "Time spent applying an incoming USER_CHANGES message on the server (apply path only, excludes fan-out to other clients)",
  buckets: [1e-3, 5e-3, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 5]
});
const socketEmitsTotal = new import_prom_client.default.Counter({
  name: "etherpad_socket_emits_total",
  help: "Number of socket.io broadcast emits, bucketed by message type",
  labelNames: ["type"]
});
const padUsersGauge = new import_prom_client.default.Gauge({
  name: "etherpad_pad_users",
  help: "Active users connected to a pad, keyed by padId",
  labelNames: ["padId"]
});
const KNOWN_TYPES = /* @__PURE__ */ new Set([
  "NEW_CHANGES",
  "ACCEPT_COMMIT",
  "CHAT_MESSAGE",
  "CLIENT_VARS",
  "CLIENT_MESSAGE",
  "CUSTOM",
  "USER_NEWINFO",
  "USERINFO_UPDATE",
  "USER_LEAVE"
]);
const recordChangesetApply = /* @__PURE__ */ __name(() => {
  if (!enabled()) return () => {
  };
  return changesetApplyDuration.startTimer();
}, "recordChangesetApply");
const recordSocketEmit = /* @__PURE__ */ __name((type) => {
  if (!enabled()) return;
  const label = type && KNOWN_TYPES.has(type) ? type : "other";
  socketEmitsTotal.labels(label).inc();
}, "recordSocketEmit");
