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
var updateLog_exports = {};
__export(updateLog_exports, {
  appendLine: () => appendLine,
  appendLineStrict: () => appendLineStrict,
  rotateIfNeeded: () => rotateIfNeeded,
  tailLines: () => tailLines
});
module.exports = __toCommonJS(updateLog_exports);
var import_promises = __toESM(require("node:fs/promises"));
var import_node_path = __toESM(require("node:path"));
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024;
const DEFAULT_BACKUPS = 5;
const rotateIfNeeded = /* @__PURE__ */ __name(async (logPath, maxBytes = DEFAULT_MAX_BYTES, backups = DEFAULT_BACKUPS) => {
  let size = 0;
  try {
    size = (await import_promises.default.stat(logPath)).size;
  } catch (err) {
    if (err.code === "ENOENT") return;
    throw err;
  }
  if (size < maxBytes) return;
  for (let i = backups - 1; i >= 1; i--) {
    const src = `${logPath}.${i}`;
    const dst = `${logPath}.${i + 1}`;
    try {
      await import_promises.default.rename(src, dst);
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
    }
  }
  try {
    await import_promises.default.rename(logPath, `${logPath}.1`);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
}, "rotateIfNeeded");
const appendLine = /* @__PURE__ */ __name(async (logPath, line, maxBytes = DEFAULT_MAX_BYTES, backups = DEFAULT_BACKUPS) => {
  try {
    await import_promises.default.mkdir(import_node_path.default.dirname(logPath), { recursive: true });
    await rotateIfNeeded(logPath, maxBytes, backups);
    await import_promises.default.appendFile(logPath, `${line}
`);
  } catch {
  }
}, "appendLine");
const appendLineStrict = /* @__PURE__ */ __name(async (logPath, line, maxBytes = DEFAULT_MAX_BYTES, backups = DEFAULT_BACKUPS) => {
  await import_promises.default.mkdir(import_node_path.default.dirname(logPath), { recursive: true });
  await rotateIfNeeded(logPath, maxBytes, backups);
  await import_promises.default.appendFile(logPath, `${line}
`);
}, "appendLineStrict");
const tailLines = /* @__PURE__ */ __name(async (logPath, n) => {
  if (n <= 0) return [];
  let raw;
  try {
    raw = await import_promises.default.readFile(logPath, "utf8");
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  const stripped = raw.endsWith("\n") ? raw.slice(0, -1) : raw;
  if (stripped.length === 0) return [];
  const all = stripped.split("\n");
  return all.slice(Math.max(0, all.length - n));
}, "tailLines");
