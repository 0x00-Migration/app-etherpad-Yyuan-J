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
var state_exports = {};
__export(state_exports, {
  loadState: () => loadState,
  saveState: () => saveState
});
module.exports = __toCommonJS(state_exports);
var import_promises = __toESM(require("node:fs/promises"));
var import_node_path = __toESM(require("node:path"));
var import_types = require("./types");
const isPlainObject = /* @__PURE__ */ __name((v) => v !== null && typeof v === "object" && !Array.isArray(v), "isPlainObject");
const isStringOrNull = /* @__PURE__ */ __name((v) => v === null || typeof v === "string", "isStringOrNull");
const EXEC_REQUIRED_FIELDS = {
  "idle": [],
  "scheduled": ["targetTag", "scheduledFor", "startedAt"],
  "preflight": ["targetTag", "startedAt"],
  "preflight-failed": ["targetTag", "reason", "at"],
  "draining": ["targetTag", "drainEndsAt", "startedAt"],
  "executing": ["targetTag", "fromSha", "startedAt"],
  "pending-verification": ["targetTag", "fromSha", "deadlineAt"],
  "verified": ["targetTag", "verifiedAt"],
  "rolling-back": ["reason", "targetTag", "fromSha", "at"],
  "rolled-back": ["reason", "targetTag", "restoredSha", "at"],
  "rollback-failed": ["reason", "targetTag", "fromSha", "at"]
};
const EXEC_TIMESTAMP_FIELDS = /* @__PURE__ */ new Set([
  "scheduledFor",
  "startedAt",
  "drainEndsAt",
  "deadlineAt",
  "verifiedAt",
  "at"
]);
const isValidExecution = /* @__PURE__ */ __name((v) => {
  if (!isPlainObject(v)) return false;
  if (typeof v.status !== "string") return false;
  if (!import_types.EXECUTION_STATUSES.includes(v.status)) return false;
  const required = EXEC_REQUIRED_FIELDS[v.status];
  if (!required) return false;
  for (const field of required) {
    const value = v[field];
    if (typeof value !== "string") return false;
    if (value.length === 0) return false;
    if (EXEC_TIMESTAMP_FIELDS.has(field) && Number.isNaN(Date.parse(value))) return false;
  }
  return true;
}, "isValidExecution");
const VALID_OUTCOMES = /* @__PURE__ */ new Set([
  "verified",
  "rolled-back",
  "rollback-failed",
  "preflight-failed",
  "cancelled"
]);
const isValidLastResult = /* @__PURE__ */ __name((v) => {
  if (v === null) return true;
  if (!isPlainObject(v)) return false;
  return typeof v.targetTag === "string" && typeof v.fromSha === "string" && typeof v.outcome === "string" && VALID_OUTCOMES.has(v.outcome) && (v.reason === null || typeof v.reason === "string") && typeof v.at === "string";
}, "isValidLastResult");
const isValidLatest = /* @__PURE__ */ __name((v) => {
  if (v === null) return true;
  if (!isPlainObject(v)) return false;
  return typeof v.version === "string" && typeof v.tag === "string" && typeof v.body === "string" && typeof v.publishedAt === "string" && typeof v.htmlUrl === "string" && typeof v.prerelease === "boolean";
}, "isValidLatest");
const isValidEmail = /* @__PURE__ */ __name((v) => {
  if (!isPlainObject(v)) return false;
  const graceOk = v.graceStartTag === void 0 || isStringOrNull(v.graceStartTag);
  const failOk = v.lastFailureKey === void 0 || isStringOrNull(v.lastFailureKey);
  return isStringOrNull(v.severeAt) && graceOk && failOk;
}, "isValidEmail");
const isValid = /* @__PURE__ */ __name((raw) => {
  if (!isPlainObject(raw)) return false;
  if (raw.schemaVersion !== 1) return false;
  if (!isStringOrNull(raw.lastCheckAt)) return false;
  if (!isStringOrNull(raw.lastEtag)) return false;
  if (!isValidLatest(raw.latest)) return false;
  if (!isValidEmail(raw.email)) return false;
  if (raw.execution !== void 0 && !isValidExecution(raw.execution)) return false;
  if (raw.bootCount !== void 0 && typeof raw.bootCount !== "number") return false;
  if (raw.lastResult !== void 0 && !isValidLastResult(raw.lastResult)) return false;
  return true;
}, "isValid");
const loadState = /* @__PURE__ */ __name(async (filePath) => {
  let raw;
  try {
    raw = await import_promises.default.readFile(filePath, "utf8");
  } catch (err) {
    if (err.code === "ENOENT") return structuredClone(import_types.EMPTY_STATE);
    throw err;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return structuredClone(import_types.EMPTY_STATE);
  }
  if (!isValid(parsed)) return structuredClone(import_types.EMPTY_STATE);
  const partial = parsed;
  const email = partial.email ?? structuredClone(import_types.EMPTY_STATE.email);
  return {
    ...structuredClone(import_types.EMPTY_STATE),
    ...partial,
    email: {
      ...email,
      graceStartTag: email.graceStartTag ?? null,
      lastFailureKey: email.lastFailureKey ?? null
    },
    execution: partial.execution ?? structuredClone(import_types.EMPTY_STATE.execution),
    bootCount: partial.bootCount ?? 0,
    lastResult: partial.lastResult ?? null
  };
}, "loadState");
const writeQueues = /* @__PURE__ */ new Map();
const saveState = /* @__PURE__ */ __name((filePath, state) => {
  const body = JSON.stringify(state, null, 2);
  const prev = writeQueues.get(filePath) ?? Promise.resolve();
  const next = prev.catch(() => {
  }).then(async () => {
    await import_promises.default.mkdir(import_node_path.default.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    await import_promises.default.rm(tmp, { force: true });
    await import_promises.default.writeFile(tmp, body, { flag: "wx" });
    await import_promises.default.rename(tmp, filePath);
  });
  writeQueues.set(filePath, next);
  const cleanup = /* @__PURE__ */ __name(() => {
    if (writeQueues.get(filePath) === next) writeQueues.delete(filePath);
  }, "cleanup");
  next.then(cleanup, cleanup);
  return next;
}, "saveState");
