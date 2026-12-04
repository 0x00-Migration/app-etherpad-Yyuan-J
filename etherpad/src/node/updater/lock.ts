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
var lock_exports = {};
__export(lock_exports, {
  acquireLock: () => acquireLock,
  isHeld: () => isHeld,
  releaseLock: () => releaseLock
});
module.exports = __toCommonJS(lock_exports);
var import_promises = __toESM(require("node:fs/promises"));
var import_node_path = __toESM(require("node:path"));
const isPidLive = /* @__PURE__ */ __name((pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code !== "ESRCH";
  }
}, "isPidLive");
const readIfPresent = /* @__PURE__ */ __name(async (lockPath) => {
  let raw;
  try {
    raw = await import_promises.default.readFile(lockPath, "utf8");
  } catch (err) {
    if (err.code === "ENOENT") return null;
    return null;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const p = parsed;
  if (typeof p.pid !== "number" || typeof p.at !== "string") return null;
  return { pid: p.pid, at: p.at };
}, "readIfPresent");
const acquireLock = /* @__PURE__ */ __name(async (lockPath) => {
  await import_promises.default.mkdir(import_node_path.default.dirname(lockPath), { recursive: true });
  const payload = JSON.stringify({ pid: process.pid, at: (/* @__PURE__ */ new Date()).toISOString() });
  const tryCreate = /* @__PURE__ */ __name(async () => {
    try {
      const fh = await import_promises.default.open(lockPath, "wx");
      try {
        await fh.writeFile(payload);
      } finally {
        await fh.close();
      }
      return true;
    } catch (err) {
      if (err.code === "EEXIST") return false;
      throw err;
    }
  }, "tryCreate");
  if (await tryCreate()) return true;
  const existing = await readIfPresent(lockPath);
  if (existing && isPidLive(existing.pid)) return false;
  try {
    await import_promises.default.unlink(lockPath);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
  return tryCreate();
}, "acquireLock");
const releaseLock = /* @__PURE__ */ __name(async (lockPath) => {
  try {
    await import_promises.default.unlink(lockPath);
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
  }
}, "releaseLock");
const isHeld = /* @__PURE__ */ __name(async (lockPath) => {
  const f = await readIfPresent(lockPath);
  return !!f && isPidLive(f.pid);
}, "isHeld");
