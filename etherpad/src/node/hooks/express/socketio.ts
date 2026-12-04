"use strict";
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
var socketio_exports = {};
__export(socketio_exports, {
  expressCloseServer: () => expressCloseServer,
  expressCreateServer: () => expressCreateServer,
  getIo: () => getIo,
  originCheckMiddleware: () => originCheckMiddleware,
  padOriginMiddleware: () => padOriginMiddleware
});
module.exports = __toCommonJS(socketio_exports);
var import_events = __toESM(require("events"));
var import_log4js = __toESM(require("log4js"));
var import_Settings = __toESM(require("../../utils/Settings"));
var import_socket = require("socket.io");
var import_socketOrigin = require("../../utils/socketOrigin");
const express = require("../express");
const proxyaddr = require("proxy-addr");
const socketIORouter = require("../../handler/SocketIORouter");
const hooks = require("../../../static/js/pluginfw/hooks");
const padMessageHandler = require("../../handler/PadMessageHandler");
let io;
const logger = import_log4js.default.getLogger("socket.io");
const getIo = /* @__PURE__ */ __name(() => io, "getIo");
const sockets = /* @__PURE__ */ new Set();
const socketsEvents = new import_events.default.EventEmitter();
const expressCloseServer = /* @__PURE__ */ __name(async () => {
  if (io == null) return;
  logger.info("Closing socket.io engine...");
  io.engine.close();
  let lastLogged = 0;
  while (sockets.size > 0 && !import_Settings.default.enableAdminUITests) {
    if (Date.now() - lastLogged > 1e3) {
      logger.info(`Waiting for ${sockets.size} socket.io clients to disconnect...`);
      lastLogged = Date.now();
    }
    await import_events.default.once(socketsEvents, "updated");
  }
  logger.info("All socket.io clients have disconnected");
}, "expressCloseServer");
const socketSessionMiddleware = /* @__PURE__ */ __name((args) => (socket, next) => {
  const req = socket.request;
  if (req.ip == null) {
    if (import_Settings.default.trustProxy) {
      req.ip = proxyaddr(req, args.app.get("trust proxy fn"));
    } else {
      req.ip = socket.handshake.address;
    }
  }
  if (!req.headers.cookie) {
    req.headers.cookie = socket.handshake.query.cookie;
  }
  express.sessionMiddleware(req, {}, next);
}, "socketSessionMiddleware");
const devOrigins = /* @__PURE__ */ __name(() => process.env.NODE_ENV === "development" ? ["http://localhost:5173"] : [], "devOrigins");
let lastOriginWarning = 0;
let expressApp = null;
const checkOrigin = /* @__PURE__ */ __name((socket, next) => {
  const decision = (0, import_socketOrigin.checkSocketOrigin)(socket.request, {
    trustProxy: import_Settings.default.trustProxy,
    publicURL: import_Settings.default.publicURL,
    allowedOrigins: import_Settings.default.socketIo?.allowedOrigins,
    extraOrigins: devOrigins(),
    tokenValid: (0, import_socketOrigin.isValidAdminSocketToken)(
      socket.request?.sessionID,
      socket.handshake?.auth?.adminSocketToken
    )
  });
  if (decision.allowed) return next();
  const isAdmin = !!socket.request?.session?.user?.is_admin;
  if (isAdmin && Date.now() - lastOriginWarning > 1e4) {
    lastOriginWarning = Date.now();
    const host = String(socket.request.headers.host ?? "").slice(0, 255).replace(/[\r\n]/g, "");
    logger.warn(`Rejected socket.io connection to ${socket.nsp?.name} from Origin ${JSON.stringify(String(decision.origin).slice(0, 255))} (Host: ${JSON.stringify(host)}): ${decision.reason}. If this origin should be allowed to use the admin UI, add it to "socketIo.allowedOrigins" in settings.json.`);
  } else if (!isAdmin) {
    logger.debug(`Rejected socket.io connection to ${socket.nsp?.name} without an admin session: ${decision.reason}`);
  }
  const err = new Error("origin not allowed");
  err.data = { code: "origin_not_allowed" };
  next(err);
}, "checkOrigin");
const originCheckMiddleware = /* @__PURE__ */ __name((socket, next) => {
  if (socket.request?.sessionID != null || expressApp == null) return checkOrigin(socket, next);
  socketSessionMiddleware({ app: expressApp })(socket, (err) => {
    if (err) return next(err);
    checkOrigin(socket, next);
  });
}, "originCheckMiddleware");
const asList = /* @__PURE__ */ __name((v) => {
  if (v == null) return [];
  return Array.isArray(v) ? v : String(v).split(",");
}, "asList");
let lastPadOriginLog = 0;
const padOriginMiddleware = /* @__PURE__ */ __name((socket, next) => {
  const policy = import_Settings.default.socketIo?.crossOriginPadSockets || "anonymous";
  if (socket.data == null) socket.data = {};
  if (policy === "allow") {
    socket.data.ambientCredentials = true;
    return next();
  }
  const decision = (0, import_socketOrigin.checkSocketOrigin)(socket.request, {
    trustProxy: import_Settings.default.trustProxy,
    publicURL: import_Settings.default.publicURL,
    allowedOrigins: [
      ...asList(import_Settings.default.socketIo?.allowedOrigins),
      ...asList(import_Settings.default.socketIo?.padAllowedOrigins)
    ],
    tokenValid: (0, import_socketOrigin.isValidPadSocketToken)(
      (0, import_socketOrigin.padCredentialBinding)(socket.request, import_Settings.default.cookie?.prefix || ""),
      socket.handshake?.auth?.padSocketToken
    )
  });
  socket.data.ambientCredentials = decision.allowed;
  if (decision.allowed) return next();
  if (Date.now() - lastPadOriginLog > 1e4) {
    lastPadOriginLog = Date.now();
    logger.info(`Pad socket.io connection from Origin ${JSON.stringify(String(decision.origin).slice(0, 255))} is not from this server (${decision.reason}); ` + (policy !== "anonymous" ? "rejected it. " : "ignoring its cookies (anonymous author). ") + `If this origin should act with the visitor's cookies, add it to "socketIo.padAllowedOrigins" in settings.json.`);
  }
  if (policy !== "anonymous") {
    const err = new Error("origin not allowed");
    err.data = { code: "origin_not_allowed" };
    return next(err);
  }
  stripAmbientCredentials(socket.request);
  next();
}, "padOriginMiddleware");
const stripAmbientCredentials = /* @__PURE__ */ __name((req) => {
  if (req == null) return;
  if (req.headers != null) delete req.headers.cookie;
  req.session = {};
  req.sessionID = void 0;
  req.sessionStore = void 0;
}, "stripAmbientCredentials");
const expressCreateServer = /* @__PURE__ */ __name((hookName, args, cb) => {
  expressApp = args.app;
  io = new import_socket.Server(args.server, {
    transports: import_Settings.default.socketTransportProtocols,
    cookie: false,
    maxHttpBufferSize: import_Settings.default.socketIo.maxHttpBufferSize
  });
  const handleConnection = /* @__PURE__ */ __name((socket) => {
    sockets.add(socket);
    socketsEvents.emit("updated");
    const session = socket.request.session;
    if (session != null && socket.data?.ambientCredentials !== false) {
      session.connections++;
      session.save();
    }
    socket.on("disconnect", () => {
      sockets.delete(socket);
      socketsEvents.emit("updated");
    });
  }, "handleConnection");
  const renewSession = /* @__PURE__ */ __name((socket, next) => {
    socket.conn.on("packet", (packet) => {
      if (socket.data?.ambientCredentials === false) return;
      if (socket.request.session != null) socket.request.session.touch();
    });
    next();
  }, "renewSession");
  io.on("connection", handleConnection);
  io.use(socketSessionMiddleware(args));
  io.of("/pluginfw/installer").on("connection", handleConnection).use(socketSessionMiddleware(args)).use(originCheckMiddleware).use(renewSession);
  io.of("/settings").on("connection", handleConnection).use(socketSessionMiddleware(args)).use(originCheckMiddleware).use(renewSession);
  io.use(padOriginMiddleware);
  io.use(renewSession);
  socketIORouter.setSocketIO(io);
  socketIORouter.addComponent("pad", padMessageHandler);
  hooks.callAll("socketio", { app: args.app, io, server: args.server });
  return cb();
}, "expressCreateServer");
