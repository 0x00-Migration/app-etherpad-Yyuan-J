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
var import_underscore = __toESM(require("underscore"));
var import_cookie_parser = __toESM(require("cookie-parser"));
var import_events = __toESM(require("events"));
var import_express = __toESM(require("express"));
var import_express_session = __toESM(require("express-session"));
var import_fs = __toESM(require("fs"));
var import_log4js = __toESM(require("log4js"));
var import_Settings = __toESM(require("../utils/Settings"));
var import_util = __toESM(require("util"));
var import_SecretRotator = __toESM(require("../security/SecretRotator"));
var import_socketOrigin = require("../utils/socketOrigin");
var import_adminFramePolicy = require("../utils/adminFramePolicy");
const hooks = require("../../static/js/pluginfw/hooks");
const SessionStore = require("../db/SessionStore");
const stats = require("../stats");
const webaccess = require("./express/webaccess");
let secretRotator = null;
const logger = import_log4js.default.getLogger("http");
let serverName;
let sessionStore;
const sockets = /* @__PURE__ */ new Set();
const socketsEvents = new import_events.default.EventEmitter();
const startTime = stats.settableGauge("httpStartTime");
exports.server = null;
const closeServer = /* @__PURE__ */ __name(async () => {
  if (exports.server != null) {
    logger.info("Closing HTTP server...");
    const p = import_util.default.promisify(exports.server.close.bind(exports.server))();
    await hooks.aCallAll("expressCloseServer");
    const timeout = setTimeout(async () => {
      logger.info(`Forcibly terminating remaining ${sockets.size} HTTP connections...`);
      for (const socket of sockets) socket.destroy(new Error("HTTP server is closing"));
    }, 5e3);
    let lastLogged = 0;
    while (sockets.size > 0 && !import_Settings.default.enableAdminUITests) {
      if (Date.now() - lastLogged > 1e3) {
        logger.info(`Waiting for ${sockets.size} HTTP clients to disconnect...`);
        lastLogged = Date.now();
      }
      await import_events.default.once(socketsEvents, "updated");
    }
    await p;
    clearTimeout(timeout);
    exports.server = null;
    startTime.setValue(0);
    logger.info("HTTP server closed");
  }
  if (sessionStore) sessionStore.shutdown();
  sessionStore = null;
  if (secretRotator) secretRotator.stop();
  secretRotator = null;
}, "closeServer");
exports.createServer = async () => {
  console.log("Report bugs at https://github.com/ether/etherpad/issues");
  serverName = `Etherpad ${(0, import_Settings.getGitCommit)()} (https://etherpad.org)`;
  console.log(`Your Etherpad version is ${(0, import_Settings.getEpVersion)()} (${(0, import_Settings.getGitCommit)()})`);
  await exports.restartServer();
  if (import_Settings.default.ip === "") {
    console.log(`You can access your Etherpad instance using the Unix socket at ${import_Settings.default.port}`);
  } else {
    console.log(`You can access your Etherpad instance at http://${import_Settings.default.ip}:${import_Settings.default.port}/`);
  }
  if (!import_underscore.default.isEmpty(import_Settings.default.users)) {
    console.log(`The plugin admin page is at http://${import_Settings.default.ip}:${import_Settings.default.port}/admin/plugins`);
  } else {
    console.warn('Admin username and password not set in settings.json. To access admin please uncomment and edit "users" in settings.json');
  }
  const env = process.env.NODE_ENV || "development";
  if (env !== "production") {
    console.warn("Etherpad is running in Development mode. This mode is slower for users and less secure than production mode. You should set the NODE_ENV environment variable to production by using: export NODE_ENV=production");
  }
};
exports.restartServer = async () => {
  await closeServer();
  const app = (0, import_express.default)();
  if (import_Settings.default.ssl) {
    console.log("SSL -- enabled");
    console.log(`SSL -- server key file: ${import_Settings.default.ssl.key}`);
    console.log(`SSL -- Certificate Authority's certificate file: ${import_Settings.default.ssl.cert}`);
    const options = {
      key: import_fs.default.readFileSync(import_Settings.default.ssl.key),
      cert: import_fs.default.readFileSync(import_Settings.default.ssl.cert)
    };
    if (import_Settings.default.ssl.ca) {
      options.ca = [];
      for (let i = 0; i < import_Settings.default.ssl.ca.length; i++) {
        const caFileName = import_Settings.default.ssl.ca[i];
        options.ca.push(import_fs.default.readFileSync(caFileName));
      }
    }
    const https = require("https");
    exports.server = https.createServer(options, app);
  } else {
    const http = require("http");
    exports.server = http.createServer(app);
  }
  app.use((req, res, next) => {
    if ((0, import_adminFramePolicy.isAdminPath)(req.path)) {
      for (const [name, value] of Object.entries((0, import_adminFramePolicy.adminFrameHeaders)(import_Settings.default.adminFrameAncestors))) {
        res.header(name, value);
      }
    }
    if (import_Settings.default.ssl) {
      res.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    res.header("X-UA-Compatible", "IE=Edge,chrome=1");
    res.header("Referrer-Policy", "same-origin");
    if (import_Settings.default.exposeVersion) {
      res.header("Server", serverName);
    }
    next();
  });
  if (import_Settings.default.trustProxy) {
    app.enable("trust proxy");
  }
  app.use((req, res, next) => {
    const stopWatch = stats.timer("httpRequests").start();
    const sendFn = res.send.bind(res);
    res.send = (...args) => {
      stopWatch.end();
      return sendFn(...args);
    };
    next();
  });
  if (!(import_Settings.default.loglevel === "WARN" || import_Settings.default.loglevel === "ERROR")) {
    app.use(import_log4js.default.connectLogger(logger, {
      level: import_log4js.default.levels.DEBUG.levelStr,
      format: ":status, :method :url"
    }));
  }
  const { keyRotationInterval, sessionLifetime } = import_Settings.default.cookie;
  let secret = import_Settings.default.sessionKey;
  if (keyRotationInterval && sessionLifetime) {
    secretRotator = new import_SecretRotator.default(
      "expressSessionSecrets",
      keyRotationInterval,
      sessionLifetime,
      import_Settings.default.sessionKey
    );
    await secretRotator.start();
    const secrets = secretRotator.secrets;
    if (Array.isArray(secrets)) {
      secret = secrets[0];
    } else {
      secret = secretRotator.secrets;
    }
  }
  if (!secret) throw new Error("missing cookie signing secret");
  const staticSecret = secret;
  (0, import_socketOrigin.setAdminSocketTokenSecrets)(() => {
    const rotated = secretRotator?.secrets;
    return Array.isArray(rotated) && rotated.length > 0 ? rotated : [staticSecret];
  });
  app.use((0, import_cookie_parser.default)(secret, {}));
  const store = new SessionStore(import_Settings.default.cookie.sessionRefreshInterval);
  if (import_Settings.default.cookie.sessionCleanup !== false) {
    store.startCleanup();
  }
  sessionStore = store;
  exports.sessionMiddleware = (0, import_express_session.default)({
    rolling: true,
    secret,
    store: sessionStore ?? void 0,
    resave: false,
    saveUninitialized: false,
    // Set the cookie name to a javascript identifier compatible string. Makes code handling it
    // cleaner :)
    name: `${import_Settings.default.cookie.prefix}express_sid`,
    cookie: {
      maxAge: sessionLifetime || void 0,
      // Convert 0 to null.
      sameSite: import_Settings.default.cookie.sameSite,
      // The automatic express-session mechanism for determining if the application is being served
      // over ssl is similar to the one used for setting the language cookie, which check if one of
      // these conditions is true:
      //
      //   1. we are directly serving the nodejs application over SSL, using the "ssl" options in
      //      settings.json
      //
      //   2. we are serving the nodejs application in plaintext, but we are using a reverse proxy
      //      that terminates SSL for us. In this case, the user has to set trustProxy = true in
      //      settings.json, and the information wheter the application is over SSL or not will be
      //      extracted from the X-Forwarded-Proto HTTP header
      //
      // Please note that this will not be compatible with applications being served over http and
      // https at the same time.
      //
      // reference: https://github.com/expressjs/session/blob/v1.17.0/README.md#cookiesecure
      secure: "auto"
    }
  });
  await hooks.aCallAll("expressPreSession", { app, settings: import_Settings.default });
  app.use(exports.sessionMiddleware);
  app.use(webaccess.checkAccess);
  await Promise.all([
    hooks.aCallAll("expressConfigure", { app }),
    hooks.aCallAll("expressCreateServer", { app, server: exports.server })
  ]);
  exports.server.on("connection", (socket) => {
    sockets.add(socket);
    socketsEvents.emit("updated");
    socket.on("close", () => {
      sockets.delete(socket);
      socketsEvents.emit("updated");
    });
  });
  await import_util.default.promisify(exports.server.listen).bind(exports.server)(import_Settings.default.port, import_Settings.default.ip);
  startTime.setValue(Date.now());
  logger.info("HTTP server listening for connections");
};
exports.shutdown = async (hookName, context) => {
  await closeServer();
};
