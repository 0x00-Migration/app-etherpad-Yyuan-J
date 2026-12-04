"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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
var import_Settings = __toESM(require("../utils/Settings"));
var import_anonymizeIp = require("../utils/anonymizeIp");
const stats = require("../../node/stats");
const logger = import_log4js.default.getLogger("socket.io");
const components = {};
let io;
exports.addComponent = (moduleName, module2) => {
  if (module2 == null) return exports.deleteComponent(moduleName);
  components[moduleName] = module2;
  module2.setSocketIO(io);
};
exports.deleteComponent = (moduleName) => {
  delete components[moduleName];
};
exports.setSocketIO = (_io) => {
  io = _io;
  io.sockets.on("connection", (socket) => {
    const ip = (0, import_anonymizeIp.anonymizeIp)(socket.request.ip, import_Settings.default.ipLogging);
    logger.debug(`${socket.id} connected from IP ${ip}`);
    socket._send = socket.send;
    socket.send = (message) => {
      logger.debug(`to ${socket.id}: ${JSON.stringify(message)}`);
      socket._send(message);
    };
    for (const i of Object.keys(components)) {
      components[i].handleConnect(socket);
    }
    socket.on("message", (message, ack = () => {
    }) => (async () => {
      if (!message.component || !components[message.component]) {
        throw new Error(`unknown message component: ${message.component}`);
      }
      logger.debug(`from ${socket.id}:`, message);
      return await components[message.component].handleMessage(socket, message);
    })().then(
      (val) => ack(null, val),
      (err) => {
        logger.error(
          `Error handling ${message.component} message from ${socket.id}: ${err.stack || err}`
        );
        ack({ name: err.name, message: err.message });
      }
    ));
    socket.on("disconnect", (reason) => {
      logger.debug(`${socket.id} disconnected: ${reason}`);
      stats.gauge("lastDisconnect", () => Date.now());
      for (const i of Object.keys(components)) {
        components[i].handleDisconnect(socket);
      }
    });
  });
};
