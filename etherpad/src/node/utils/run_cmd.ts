"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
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
var import_cross_spawn = __toESM(require("cross-spawn"));
var import_log4js = __toESM(require("log4js"));
var import_path = __toESM(require("path"));
var import_Settings = __toESM(require("./Settings"));
const logger = import_log4js.default.getLogger("runCmd");
const logLines = /* @__PURE__ */ __name((readable, logLineFn) => {
  readable.setEncoding("utf8");
  let leftovers = "";
  readable.on("data", (chunk) => {
    const lines = chunk.split("\n");
    if (lines.length === 0) return;
    lines[0] = leftovers + lines[0];
    leftovers = lines.pop();
    for (const line of lines) {
      logLineFn(line);
    }
  });
  readable.on("end", () => {
    if (leftovers !== "") logLineFn(leftovers);
    leftovers = "";
  });
}, "logLines");
module.exports = exports = /* @__PURE__ */ __name((args, opts = {}) => {
  logger.debug(`Executing command: ${args.join(" ")}`);
  opts = { cwd: import_Settings.default.root, ...opts };
  logger.debug(`cwd: ${opts.cwd}`);
  const stdio = Array.isArray(opts.stdio) ? opts.stdio.slice() : typeof opts.stdio === "function" ? [null, opts.stdio, opts.stdio] : opts.stdio === "string" ? [null, "string", "string"] : Array(3).fill(opts.stdio);
  const cmdLogger = import_log4js.default.getLogger(`runCmd|${args[0]}`);
  if (stdio[1] == null) stdio[1] = (line) => cmdLogger.info(line);
  if (stdio[2] == null) stdio[2] = (line) => cmdLogger.error(line);
  const stdioLoggers = [];
  const stdioSaveString = [];
  for (const fd of [1, 2]) {
    if (typeof stdio[fd] === "function") {
      stdioLoggers[fd] = stdio[fd];
      stdio[fd] = "pipe";
    } else if (stdio[fd] === "string") {
      stdioSaveString[fd] = true;
      stdio[fd] = "pipe";
    }
  }
  opts.stdio = stdio;
  const pathVarName = Object.keys(process.env).filter((k) => k.toUpperCase() === "PATH")[0] || "PATH";
  const { env = process.env } = opts;
  const { [pathVarName]: PATH } = env;
  opts.env = {
    ...env,
    // Copy env to avoid modifying process.env or the caller's supplied env.
    [pathVarName]: [
      import_path.default.join(import_Settings.default.root, "src", "node_modules", ".bin"),
      import_path.default.join(import_Settings.default.root, "node_modules", ".bin"),
      ...PATH ? PATH.split(import_path.default.delimiter) : []
    ].join(import_path.default.delimiter)
  };
  logger.debug(`${pathVarName}=${opts.env[pathVarName]}`);
  const procFailedErr = new Error();
  const proc = (0, import_cross_spawn.default)(args[0], args.slice(1), opts);
  const streams = [void 0, proc.stdout, proc.stderr];
  let px;
  const p = new Promise((resolve, reject) => {
    px = { resolve, reject };
  });
  [, p.stdout, p.stderr] = streams;
  p.child = proc;
  const stdioStringPromises = [void 0, Promise.resolve(), Promise.resolve()];
  for (const fd of [1, 2]) {
    if (streams[fd] == null) continue;
    if (stdioLoggers[fd] != null) {
      logLines(streams[fd], stdioLoggers[fd]);
    } else if (stdioSaveString[fd]) {
      p[[null, "stdout", "stderr"][fd]] = stdioStringPromises[fd] = (async () => {
        const chunks = [];
        for await (const chunk of streams[fd]) chunks.push(chunk);
        return Buffer.concat(chunks).toString().replace(/\n+$/g, "");
      })();
    }
  }
  proc.on("error", (err) => {
    procFailedErr.message = `Failed to spawn ${args[0]}: ${err.message}`;
    procFailedErr.code = err.code;
    logger.debug(procFailedErr.stack);
    px.reject(procFailedErr);
  });
  proc.on("exit", async (code, signal) => {
    const [, stdout] = await Promise.all(stdioStringPromises);
    if (code !== 0) {
      procFailedErr.message = `Command exited ${code ? `with code ${code}` : `on signal ${signal}`}: ${args.join(" ")}`;
      procFailedErr.code = code;
      procFailedErr.signal = signal;
      logger.debug(procFailedErr.stack);
      return px.reject(procFailedErr);
    }
    logger.debug(`Command returned successfully: ${args.join(" ")}`);
    px.resolve(stdout);
  });
  return p;
}, "exports");
