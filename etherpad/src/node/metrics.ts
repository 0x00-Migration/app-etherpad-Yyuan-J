var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var metrics_exports = {};
__export(metrics_exports, {
  metrics: () => metrics
});
module.exports = __toCommonJS(metrics_exports);
var import_prom_client = __toESM(require("prom-client"));
const metrics = {
  "cpu": new import_prom_client.default.Gauge({ name: "nodejs_cpu_gauge", help: "gauge for nodejs cpu", labelNames: ["type"] }),
  "memory_process": new import_prom_client.default.Gauge({ name: "nodejs_memory_process_gauge", help: "gauge for nodejs memory_process", labelNames: ["type"] }),
  "memory_physical": new import_prom_client.default.Gauge({ name: "nodejs_memory_physical_gauge", help: "gauge for nodejs_memory_physical", labelNames: ["type"] }),
  "eventloop_latency": new import_prom_client.default.Gauge({ name: "nodejs_eventloop_latency_gauge", help: "gauge for nodejs_eventloop_latency", labelNames: ["type"] }),
  "gc": new import_prom_client.default.Gauge({ name: "nodejs_gc_gauge", help: "gause for nodejs_gc", labelNames: ["type"] }),
  "gc_duration": new import_prom_client.default.Summary({ name: "nodejs_gc_duration", help: "gause for nodejs_gc_duration", percentiles: [0.5, 0.75, 0.95] }),
  "http_duration": new import_prom_client.default.Summary({ name: "http_duration", help: "summary for http_duration", percentiles: [0.5, 0.75, 0.95], labelNames: ["url"] })
};
