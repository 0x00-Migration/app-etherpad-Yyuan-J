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
var trustedKeys_exports = {};
__export(trustedKeys_exports, {
  verifyReleaseTag: () => verifyReleaseTag
});
module.exports = __toCommonJS(trustedKeys_exports);
var import_node_child_process = require("node:child_process");
var import_log4js = __toESM(require("log4js"));
var import_refSafety = require("./refSafety");
const logger = import_log4js.default.getLogger("updater");
const verifyReleaseTag = /* @__PURE__ */ __name(async (args) => {
  if (!args.requireSignature) {
    logger.warn(
      `verifyReleaseTag: signature check skipped (updates.requireSignature=false) for ${args.tag}`
    );
    return { ok: true, reason: "signature-not-required" };
  }
  if (!(0, import_refSafety.isValidTag)(args.tag)) {
    logger.error(`verifyReleaseTag: refused unsafe tag ${JSON.stringify(args.tag)}`);
    return { ok: false, reason: "signature-verification-failed" };
  }
  const spawnFn = args.spawnFn ?? import_node_child_process.spawn;
  const env = { ...process.env };
  if (args.trustedKeysPath) env.GNUPGHOME = args.trustedKeysPath;
  const child = spawnFn("git", ["verify-tag", "--", args.tag], {
    cwd: args.repoDir,
    env,
    stdio: "ignore"
  });
  const code = await new Promise((resolve) => {
    let settled = false;
    const settle = /* @__PURE__ */ __name((c) => {
      if (settled) return;
      settled = true;
      resolve(c);
    }, "settle");
    child.on("close", settle);
    child.on("error", (err) => {
      logger.error(`verifyReleaseTag: git verify-tag spawn error: ${err.message}`);
      settle(1);
    });
  });
  if (code === 0) return { ok: true, reason: "signature-verified" };
  logger.error(`verifyReleaseTag: git verify-tag ${args.tag} exited ${code}`);
  return { ok: false, reason: "signature-verification-failed" };
}, "verifyReleaseTag");
