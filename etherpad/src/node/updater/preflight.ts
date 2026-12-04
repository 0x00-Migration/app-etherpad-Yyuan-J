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
var preflight_exports = {};
__export(preflight_exports, {
  UPDATER_OWNED_PATHS: () => UPDATER_OWNED_PATHS,
  gitWorkingTreeClean: () => gitWorkingTreeClean,
  isPorcelainClean: () => isPorcelainClean,
  runPreflight: () => runPreflight
});
module.exports = __toCommonJS(preflight_exports);
var import_node_child_process = require("node:child_process");
var import_semver = __toESM(require("semver"));
const UPDATER_OWNED_PATHS = [
  "var/update.lock",
  "var/update-state.json",
  "var/update-state.json.tmp",
  "var/update-backup/",
  "var/log/update.log"
];
const ROTATED_UPDATE_LOG = /^var\/log\/update\.log\.\d+$/;
const isUpdaterOwned = /* @__PURE__ */ __name((p) => ROTATED_UPDATE_LOG.test(p) || UPDATER_OWNED_PATHS.some(
  (owned) => owned.endsWith("/") ? p === owned || p.startsWith(owned) : p === owned
), "isUpdaterOwned");
const isPorcelainClean = /* @__PURE__ */ __name((porcelain) => porcelain.split("\n").map((l) => l.replace(/\r$/, "")).filter((l) => l.trim().length > 0).every((l) => isUpdaterOwned(l.slice(3))), "isPorcelainClean");
const gitWorkingTreeClean = /* @__PURE__ */ __name((repoDir) => new Promise((resolve) => {
  const c = (0, import_node_child_process.spawn)("git", ["status", "--porcelain"], { cwd: repoDir });
  let out = "";
  c.stdout.on("data", (b) => {
    out += b.toString();
  });
  c.on("close", (code) => resolve(code === 0 && isPorcelainClean(out)));
  c.on("error", () => resolve(false));
}), "gitWorkingTreeClean");
const WRITABLE_METHODS = /* @__PURE__ */ new Set(["git"]);
const runPreflight = /* @__PURE__ */ __name(async (input, deps) => {
  if (!WRITABLE_METHODS.has(deps.installMethod)) {
    return { ok: false, reason: "install-method-not-writable" };
  }
  if (!await deps.workingTreeClean()) return { ok: false, reason: "dirty-working-tree" };
  if (await deps.freeDiskMB() < input.diskSpaceMinMB) return { ok: false, reason: "low-disk-space" };
  if (!await deps.pnpmOnPath()) return { ok: false, reason: "pnpm-not-found" };
  if (await deps.lockHeld()) return { ok: false, reason: "lock-held" };
  if (!await deps.remoteHasTag(input.targetTag)) return { ok: false, reason: "remote-tag-missing" };
  const sig = await deps.verifyTag();
  if (!sig.ok) return { ok: false, reason: "signature-verification-failed" };
  const range = await deps.readTargetEnginesNode(input.targetTag);
  if (range && !import_semver.default.satisfies(input.currentNodeVersion, range, { includePrerelease: true })) {
    return {
      ok: false,
      reason: "node-engine-mismatch",
      detail: `target requires Node ${range}, running ${input.currentNodeVersion}`
    };
  }
  return { ok: true };
}, "runPreflight");
