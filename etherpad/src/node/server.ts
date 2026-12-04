#!/usr/bin/env node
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
var import_log4js = __toESM(require("log4js"));
var import_package = __toESM(require("../package.json"));
var import_installer = require("../static/js/pluginfw/installer");
var import_undici = require("undici");
var import_Settings = __toESM(require("./utils/Settings"));
var import_takeOverSignal = require("./utils/takeOverSignal");
var import_NodeVersion = require("./utils/NodeVersion");
var import_UpdateCheck = require("./utils/UpdateCheck");
var import_promises = require("./utils/promises");
let wtfnode;
if (import_Settings.default.dumpOnUncleanExit) {
  wtfnode = require("wtfnode");
}
const proxyUrl = process.env["https_proxy"] || process.env["http_proxy"];
if (proxyUrl) {
  console.log("Using proxy: " + proxyUrl);
  (0, import_undici.setGlobalDispatcher)(new import_undici.ProxyAgent(proxyUrl));
}
(0, import_NodeVersion.enforceMinNodeVersion)(import_package.default.engines.node.replace(">=", ""));
(0, import_NodeVersion.checkDeprecationStatus)(import_package.default.engines.node.replace(">=", ""), "2.1.0");
const db = require("./db/DB");
const express = require("./hooks/express");
const hooks = require("../static/js/pluginfw/hooks");
const pluginDefs = require("../static/js/pluginfw/plugin_defs");
const plugins = require("../static/js/pluginfw/plugins");
const stats = require("./stats");
const logger = import_log4js.default.getLogger("server");
const State = {
  INITIAL: 1,
  STARTING: 2,
  RUNNING: 3,
  STOPPING: 4,
  STOPPED: 5,
  EXITING: 6,
  WAITING_FOR_EXIT: 7,
  STATE_TRANSITION_FAILED: 8
};
let state = State.INITIAL;
const removeSignalListener = /* @__PURE__ */ __name((signal, listener) => {
  logger.debug(`Removing ${signal} listener because it might interfere with shutdown tasks. Function code:
${listener.toString()}
Current stack:
${new Error().stack.split("\n").slice(1).join("\n")}`);
  process.off(signal, listener);
}, "removeSignalListener");
let startDoneGate;
exports.start = async () => {
  switch (state) {
    case State.INITIAL:
      break;
    case State.STARTING:
      await startDoneGate;
      return await exports.start();
    case State.RUNNING:
      return express.server;
    case State.STOPPING:
    case State.STOPPED:
    case State.EXITING:
    case State.WAITING_FOR_EXIT:
    case State.STATE_TRANSITION_FAILED:
      throw new Error("restart not supported");
    default:
      throw new Error(`unknown State: ${state.toString()}`);
  }
  logger.info("Starting Etherpad...");
  startDoneGate = new import_promises.Gate();
  state = State.STARTING;
  try {
    (0, import_UpdateCheck.check)();
    stats.gauge("memoryUsage", () => process.memoryUsage().rss);
    stats.gauge("memoryUsageHeap", () => process.memoryUsage().heapUsed);
    if (require.main === module) {
      process.on("uncaughtException", (err) => {
        logger.debug(`uncaught exception: ${err.stack || err}`);
        exports.exit(err).catch((err2) => {
          logger.error("Error in process exit", err2);
          process.exit(1);
        });
      });
      process.on("unhandledRejection", (err) => {
        logger.debug(`unhandled rejection: ${err.stack || err}`);
        throw err;
      });
      for (const signal of ["SIGINT", "SIGTERM"]) {
        (0, import_takeOverSignal.takeOverSignal)(signal, exports.exit, removeSignalListener);
        process.on("newListener", (event, listener) => {
          if (event !== signal) return;
          removeSignalListener(signal, listener);
        });
      }
    }
    await db.init();
    await (0, import_installer.checkForMigration)();
    await plugins.update();
    const installedPlugins = Object.values(pluginDefs.plugins).filter((plugin) => plugin.package.name !== "ep_etherpad-lite").map((plugin) => `${plugin.package.name}@${plugin.package.version}`).join(", ");
    logger.info(`Installed plugins: ${installedPlugins}`);
    logger.debug(`Installed parts:
${plugins.formatParts()}`);
    logger.debug(`Installed server-side hooks:
${plugins.formatHooks("hooks", false)}`);
    await hooks.aCallAll("loadSettings", { settings: import_Settings.default });
    await hooks.aCallAll("createServer");
  } catch (err) {
    logger.error("Error occurred while starting Etherpad");
    state = State.STATE_TRANSITION_FAILED;
    startDoneGate.resolve();
    return await exports.exit(err);
  }
  logger.info("Etherpad is running");
  state = State.RUNNING;
  startDoneGate.resolve();
  try {
    const updater = require("./updater");
    if (typeof updater.markBootHealthy === "function") updater.markBootHealthy();
  } catch (err) {
    logger.debug(`markBootHealthy: ${err.message}`);
  }
  return express.server;
};
const stopDoneGate = new import_promises.Gate();
exports.stop = async () => {
  switch (state) {
    case State.STARTING:
      await exports.start();
      return await exports.stop();
    case State.RUNNING:
      break;
    case State.STOPPING:
      await stopDoneGate;
    // fall through
    case State.INITIAL:
    case State.STOPPED:
    case State.EXITING:
    case State.WAITING_FOR_EXIT:
    case State.STATE_TRANSITION_FAILED:
      return;
    default:
      throw new Error(`unknown State: ${state.toString()}`);
  }
  logger.info("Stopping Etherpad...");
  state = State.STOPPING;
  try {
    let timeout = null;
    await Promise.race([
      hooks.aCallAll("shutdown"),
      new Promise((resolve, reject) => {
        timeout = setTimeout(() => reject(new Error("Timed out waiting for shutdown tasks")), 3e3);
      })
    ]);
    clearTimeout(timeout);
  } catch (err) {
    logger.error("Error occurred while stopping Etherpad");
    state = State.STATE_TRANSITION_FAILED;
    stopDoneGate.resolve();
    return await exports.exit(err);
  }
  logger.info("Etherpad stopped");
  state = State.STOPPED;
  stopDoneGate.resolve();
};
let exitGate;
let exitCalled = false;
exports.exit = async (err = null) => {
  if (err === "SIGTERM") {
    logger.info("Received SIGTERM signal");
    err = null;
  } else if (typeof err == "object" && err != null) {
    logger.error(`Metrics at time of fatal error:
${JSON.stringify(stats.toJSON(), null, 2)}`);
    logger.error(err.stack || err.toString());
    process.exitCode = 1;
    if (exitCalled) {
      logger.error("Error occurred while waiting to exit. Forcing an immediate unclean exit...");
      process.exit(1);
    }
  }
  if (!exitCalled) logger.info("Exiting...");
  exitCalled = true;
  switch (state) {
    case State.STARTING:
    case State.RUNNING:
    case State.STOPPING:
      await exports.stop();
      return await exports.exit();
    case State.INITIAL:
    case State.STOPPED:
    case State.STATE_TRANSITION_FAILED:
      break;
    case State.EXITING:
      await exitGate;
    // fall through
    case State.WAITING_FOR_EXIT:
      return;
    default:
      throw new Error(`unknown State: ${state.toString()}`);
  }
  exitGate = new import_promises.Gate();
  state = State.EXITING;
  exitGate.resolve();
  setTimeout(() => {
    logger.error("Something that should have been cleaned up during the shutdown hook (such as a timer, worker thread, or open connection) is preventing Node.js from exiting");
    if (import_Settings.default.dumpOnUncleanExit) {
      wtfnode.dump();
    } else {
      logger.error("Enable `dumpOnUncleanExit` setting to get a dump of objects preventing a clean exit");
    }
    logger.error("Forcing an unclean exit...");
    process.exit(1);
  }, 5e3).unref();
  logger.info("Waiting for Node.js to exit...");
  state = State.WAITING_FOR_EXIT;
};
if (require.main === module) exports.start();
if (typeof PhusionPassenger !== "undefined") exports.start();
