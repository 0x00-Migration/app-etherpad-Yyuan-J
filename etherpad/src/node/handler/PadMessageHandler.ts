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
var import_AttributeMap = __toESM(require("../../static/js/AttributeMap"));
var import_Changeset = require("../../static/js/Changeset");
var import_ChatMessage = __toESM(require("../../static/js/ChatMessage"));
var import_AttributePool = __toESM(require("../../static/js/AttributePool"));
var import_pad_utils = __toESM(require("../../static/js/pad_utils"));
var import_ReadOnlyManager = __toESM(require("../db/ReadOnlyManager"));
var import_Settings = __toESM(require("../utils/Settings"));
var import_anonymizeIp = require("../utils/anonymizeIp");
var import_SessionDrainer = require("../updater/SessionDrainer");
var import_SystemAuthor = require("../utils/SystemAuthor");
var import_PadRetention = require("../utils/PadRetention");
var import_log4js = __toESM(require("log4js"));
var import_prom_instruments = require("../prom-instruments");
var import_rate_limiter_flexible = require("rate-limiter-flexible");
var import_Builder = require("../../static/js/Builder");
var import_socketOrigin = require("../utils/socketOrigin");
const padManager = require("../db/PadManager");
const padDeletionManager = require("../db/PadDeletionManager");
const AttributeManager = require("../../static/js/AttributeManager");
const authorManager = require("../db/AuthorManager");
const logIp = /* @__PURE__ */ __name((ip) => (0, import_anonymizeIp.anonymizeIp)(ip, import_Settings.default.ipLogging), "logIp");
const securityManager = require("../db/SecurityManager");
const plugins = require("../../static/js/pluginfw/plugin_defs");
const messageLogger = import_log4js.default.getLogger("message");
const accessLogger = import_log4js.default.getLogger("access");
const hooks = require("../../static/js/pluginfw/hooks");
const stats = require("../stats");
const assert = require("assert").strict;
const webaccess = require("../hooks/express/webaccess");
const ambientCredentialsTrusted = /* @__PURE__ */ __name((socket) => socket?.data?.ambientCredentials !== false, "ambientCredentialsTrusted");
const NO_CREDENTIALS = Object.freeze({ session: Object.freeze({}), headers: Object.freeze({}) });
const credentialRequest = /* @__PURE__ */ __name((socket) => ambientCredentialsTrusted(socket) ? socket.client.request : NO_CREDENTIALS, "credentialRequest");
const { checkValidRev } = require("../utils/checkValidRev");
let rateLimiter;
let socketio = null;
hooks.deprecationNotices.clientReady = "use the userJoin hook instead";
const addContextToError = /* @__PURE__ */ __name((err, pfx) => {
  const newErr = new Error(`${pfx}${err.message}`, { cause: err });
  if (Error.captureStackTrace) Error.captureStackTrace(newErr, addContextToError);
  if (newErr.cause === err) return newErr;
  err.message = `${pfx}${err.message}`;
  return err;
}, "addContextToError");
exports.socketio = () => {
  const { burstPoints = 50, burstDuration = 10, ...steady } = import_Settings.default.commitRateLimiting;
  rateLimiter = new import_rate_limiter_flexible.BurstyRateLimiter(
    new import_rate_limiter_flexible.RateLimiterMemory(steady),
    new import_rate_limiter_flexible.RateLimiterMemory({ keyPrefix: "commitBurst", duration: burstDuration, points: burstPoints })
  );
};
const sessioninfos = {};
exports.sessioninfos = sessioninfos;
function getTotalActiveUsers() {
  return socketio ? socketio.engine.clientsCount : 0;
}
__name(getTotalActiveUsers, "getTotalActiveUsers");
exports.getTotalActiveUsers = getTotalActiveUsers;
function getActivePadCountFromSessionInfos() {
  const padIds = /* @__PURE__ */ new Set();
  for (const { padId } of Object.values(sessioninfos)) {
    if (!padId) continue;
    padIds.add(padId);
  }
  return padIds.size;
}
__name(getActivePadCountFromSessionInfos, "getActivePadCountFromSessionInfos");
exports.getActivePadCountFromSessionInfos = getActivePadCountFromSessionInfos;
function getPadUsersMap() {
  const out = /* @__PURE__ */ new Map();
  for (const { padId } of Object.values(sessioninfos)) {
    if (!padId) continue;
    out.set(padId, (out.get(padId) ?? 0) + 1);
  }
  return out;
}
__name(getPadUsersMap, "getPadUsersMap");
exports.getPadUsersMap = getPadUsersMap;
const sanitizePluginsForWire = /* @__PURE__ */ __name((pluginsRegistry) => {
  const out = {};
  for (const [name, plugin] of Object.entries(pluginsRegistry)) {
    const p = plugin.package;
    out[name] = {
      ...plugin,
      package: { name: p.name, version: p.version }
    };
  }
  return out;
}, "sanitizePluginsForWire");
exports.sanitizePluginsForWire = sanitizePluginsForWire;
stats.gauge("totalUsers", () => getTotalActiveUsers());
stats.gauge("activePads", () => {
  return getActivePadCountFromSessionInfos();
});
class Channels {
  static {
    __name(this, "Channels");
  }
  _exec;
  _promiseChains;
  /**
   * @param {(ch, task) => any} [exec] - Task executor. If omitted, tasks are assumed to be
   *     functions that will be executed with the channel as the only argument.
   */
  constructor(exec = (ch, task) => task(ch)) {
    this._exec = exec;
    this._promiseChains = /* @__PURE__ */ new Map();
  }
  /**
   * Schedules a task for execution. The task will be executed once all previously enqueued tasks
   * for the named channel have completed.
   *
   * @param {any} ch - Identifies the channel.
   * @param {any} task - The task to give to the executor.
   * @returns {Promise<any>} The value returned by the executor.
   */
  async enqueue(ch, task) {
    const p = (this._promiseChains.get(ch) || Promise.resolve()).then(() => this._exec(ch, task));
    const pc = p.catch(() => {
    }).then(() => {
      if (this._promiseChains.get(ch) === pc) this._promiseChains.delete(ch);
    });
    this._promiseChains.set(ch, pc);
    return await p;
  }
}
const padChannels = new Channels((ch, { socket, message }) => handleUserChanges(socket, message, ch));
exports.setSocketIO = (socket_io) => {
  socketio = socket_io;
};
exports.handleConnect = (socket) => {
  stats.meter("connects").mark();
  sessioninfos[socket.id] = {};
};
exports.kickSessionsFromPad = (padID) => {
  if (socketio.sockets == null) return;
  if (_getRoomSockets(padID).length === 0) return;
  socketio.in(padID).emit("message", { disconnect: "deleted" });
};
exports.handleDisconnect = async (socket) => {
  stats.meter("disconnects").mark();
  const session = sessioninfos[socket.id];
  delete sessioninfos[socket.id];
  await notifyUserLeave(socket, session);
};
const notifyUserLeave = /* @__PURE__ */ __name(async (socket, session) => {
  if (!session || !session.author || !session.padId) return;
  const { session: { user } = {} } = credentialRequest(socket);
  accessLogger.info(`[LEAVE] pad:${session.padId} socket:${socket.id} IP:${logIp(socket.request.ip)} authorID:${session.author}` + (user && user.username ? ` username:${user.username}` : ""));
  const hasAuthorSocket = /* @__PURE__ */ __name(() => _getRoomSockets(session.padId).some(
    (s) => sessioninfos[s.id]?.author === session.author
  ), "hasAuthorSocket");
  if (!hasAuthorSocket()) {
    const colorId = await authorManager.getAuthorColorId(session.author);
    if (hasAuthorSocket()) return;
    socket.broadcast.to(session.padId).emit("message", {
      type: "COLLABROOM",
      data: {
        type: "USER_LEAVE",
        userInfo: {
          colorId,
          userId: session.author
        }
      }
    });
    await hooks.aCallAll("userLeave", {
      ...session,
      // For backwards compatibility.
      authorId: session.author,
      readOnly: session.readonly,
      socket
    });
  }
}, "notifyUserLeave");
const handlePadDelete = /* @__PURE__ */ __name(async (socket, padDeleteMessage, ctx) => {
  if (!ctx.author || !ctx.padId) throw new Error("session not ready");
  const padId = padDeleteMessage.data.padId;
  if (ctx.padId !== padId) throw new Error("refusing cross-pad delete");
  if (!await padManager.doesPadExist(padId)) return;
  const retrievedPad = await padManager.getPad(padId);
  const firstContributor = await retrievedPad.getRevisionAuthor(0);
  const isCreator = ctx.author === firstContributor;
  const suppliedToken = padDeleteMessage.data.deletionToken;
  const tokenSupplied = typeof suppliedToken === "string" && suppliedToken !== "";
  const tokenOk = tokenSupplied && await padDeletionManager.isValidDeletionToken(padId, suppliedToken);
  const writable = !ctx.readonly;
  const creatorOk = !tokenSupplied && isCreator && writable;
  const flagOk = !tokenSupplied && !isCreator && import_Settings.default.allowPadDeletionByAllUsers && writable;
  if (creatorOk || tokenOk || flagOk) {
    await retrievedPad.remove();
    return;
  }
  const messageKey = tokenSupplied ? "pad.deletionToken.invalid" : "pad.deletionToken.notCreator";
  socket.emit("shout", {
    type: "COLLABROOM",
    data: {
      type: "shoutMessage",
      payload: {
        message: {
          messageKey,
          sticky: false
        },
        timestamp: Date.now()
      }
    }
  });
}, "handlePadDelete");
const isPadCreator = /* @__PURE__ */ __name(async (pad, authorId) => authorId === await pad.getRevisionAuthor(0), "isPadCreator");
const handlePadOptionsMessage = /* @__PURE__ */ __name(async (socket, message, ctx) => {
  if (!ctx.author || !ctx.padId) throw new Error("session not ready");
  if (!import_Settings.default.enablePadWideSettings) return;
  if (!await padManager.doesPadExist(ctx.padId)) {
    messageLogger.warn(`Ignoring padoptions for missing pad ${ctx.padId}`);
    return;
  }
  const pad = await padManager.getPad(ctx.padId, null, ctx.author);
  if (!await isPadCreator(pad, ctx.author)) {
    socket.emit("shout", {
      type: "COLLABROOM",
      data: {
        type: "shoutMessage",
        payload: {
          message: {
            message: "Only the pad creator can change pad settings",
            sticky: false
          },
          timestamp: Date.now()
        }
      }
    });
    return;
  }
  pad.setPadSettings(message.data.payload.options);
  await pad.saveToDatabase();
  _getRoomSockets(ctx.padId).forEach((socket2) => {
    socket2.emit("message", message);
  });
}, "handlePadOptionsMessage");
exports.handleMessage = async (socket, message) => {
  const thisSession = sessioninfos[socket.id];
  const joinGeneration = message?.type === "CLIENT_READY" && thisSession ? thisSession.nextJoinGeneration = (thisSession.nextJoinGeneration || 0) + 1 : void 0;
  const env = process.env.NODE_ENV || "development";
  if (env === "production") {
    try {
      await rateLimiter.consume(socket.id);
    } catch (err) {
      messageLogger.warn(`Rate limited connection ${socket.id} from IP ${logIp(socket.request.ip)}. To reduce the amount of rate limiting that happens edit the commitRateLimiting values in settings.json`);
      stats.meter("rateLimited").mark();
      socket.emit("message", { disconnect: "rateLimited" });
      throw err;
    }
  }
  if (message == null) throw new Error("message is null");
  if (!message.type) throw new Error("message type missing");
  if (!thisSession) throw new Error("message from an unknown connection");
  const isCurrentJoin = /* @__PURE__ */ __name(() => sessioninfos[socket.id] === thisSession && thisSession.joinGeneration === joinGeneration, "isCurrentJoin");
  let pending = null;
  if (message.type === "CLIENT_READY") {
    if (!(0, import_SessionDrainer.isAcceptingConnections)()) {
      socket.emit("message", { disconnect: "updateInProgress" });
      socket.disconnect(true);
      return;
    }
    const cookiePrefix = import_Settings.default.cookie?.prefix || "";
    const cookieHeader = ambientCredentialsTrusted(socket) ? socket.request?.headers?.cookie || "" : "";
    const readCookie = /* @__PURE__ */ __name((name) => (0, import_socketOrigin.readCookieFromHeader)(cookieHeader, name), "readCookie");
    const cookieToken = readCookie(`${cookiePrefix}token`);
    const legacyToken = typeof message.token === "string" ? message.token : null;
    const resolvedToken = cookieToken || legacyToken || import_pad_utils.default.generateAuthorToken();
    if (!cookieToken && legacyToken && !thisSession.legacyTokenWarned) {
      messageLogger.warn(
        "client sent author token via CLIENT_READY message; cookie migration will take effect on next HTTP response. See docs/superpowers/specs/2026-04-19-gdpr-pr3-anon-identity-design.md"
      );
      thisSession.legacyTokenWarned = true;
    }
    const cookieSessionID = readCookie(`${cookiePrefix}sessionID`) || readCookie("sessionID");
    const legacySessionID = typeof message.sessionID === "string" ? message.sessionID : null;
    const resolvedSessionID = cookieSessionID || legacySessionID;
    if (!cookieSessionID && legacySessionID && !thisSession.legacySessionIdWarned) {
      messageLogger.warn(
        "client sent sessionID via CLIENT_READY message; integrators should set the sessionID cookie as HttpOnly (issue #7045). The in-message field is deprecated and will be removed in a future release."
      );
      thisSession.legacySessionIdWarned = true;
    }
    const pendingAuth = {
      sessionID: resolvedSessionID,
      padID: message.padId,
      token: resolvedToken
    };
    const embed = socket.handshake?.query?.embed === "1";
    if (!await padManager.doesPadExist(pendingAuth.padID)) {
      pendingAuth.padID = await padManager.sanitizePadId(pendingAuth.padID);
    }
    const padIds = await import_ReadOnlyManager.default.getIds(pendingAuth.padID);
    pending = {
      auth: pendingAuth,
      embed,
      padId: padIds.padId,
      readOnlyPadId: padIds.readOnlyPadId,
      readonly: padIds.readonly || !webaccess.userCanModify(pendingAuth.padID, credentialRequest(socket))
    };
  }
  Object.defineProperty(message, "padId", { get: /* @__PURE__ */ __name(() => {
    throw new Error("message.padId must not be accessed (for security reasons)");
  }, "get") });
  const auth = pending ? pending.auth : thisSession.auth;
  if (!auth) {
    const ip = logIp(socket.request.ip);
    const msg = JSON.stringify(message, null, 2);
    throw new Error(`pre-CLIENT_READY message from IP ${ip}: ${msg}`);
  }
  const messagePadId = pending ? pending.padId : thisSession.padId;
  const messageReadOnlyPadId = pending ? pending.readOnlyPadId : thisSession.readOnlyPadId;
  const messageReadonly = pending ? pending.readonly : thisSession.readonly;
  const { session: { user } = {} } = credentialRequest(socket);
  const { accessStatus, authorID } = await securityManager.checkAccess(auth.padID, auth.sessionID, auth.token, user);
  if (accessStatus !== "grant") {
    socket.emit("message", { accessStatus });
    throw new Error("access denied");
  }
  if (sessioninfos[socket.id] !== thisSession) throw new Error("client disconnected");
  if (pending && joinGeneration < (thisSession.joinGeneration || 0)) return;
  if (thisSession.author != null && thisSession.author !== authorID) {
    socket.emit("message", { disconnect: "rejected" });
    throw new Error([
      "Author ID changed mid-session. Bad or missing token or sessionID?",
      `socket:${socket.id}`,
      `IP:${logIp(socket.request.ip)}`,
      `originalAuthorID:${thisSession.author}`,
      `newAuthorID:${authorID}`,
      ...user && user.username ? [`username:${user.username}`] : [],
      `message:${message}`
    ].join(" "));
  }
  thisSession.author = authorID;
  if (pending) {
    const previousSession = thisSession.padId && socket.rooms.has(thisSession.padId) ? { ...thisSession } : null;
    if (previousSession) socket.leave(previousSession.padId);
    thisSession.joinGeneration = joinGeneration;
    thisSession.auth = pending.auth;
    thisSession.embed = pending.embed;
    thisSession.padId = pending.padId;
    thisSession.readOnlyPadId = pending.readOnlyPadId;
    thisSession.readonly = pending.readonly;
    if (previousSession && previousSession.padId !== pending.padId) {
      try {
        await notifyUserLeave(socket, previousSession);
      } catch (err) {
        messageLogger.error(
          `Failed to notify pad ${previousSession.padId} that socket ${socket.id} left: ${err.stack || err}`
        );
      }
      if (!isCurrentJoin()) return;
    }
  }
  let readOnly = messageReadonly;
  let sessionReadonly = messageReadonly;
  const context = {
    message,
    sessionInfo: {
      authorId: thisSession.author,
      padId: messagePadId,
      readOnly: messageReadonly
    },
    socket,
    get client() {
      import_pad_utils.default.warnDeprecated(
        "the `client` context property for the handleMessageSecurity and handleMessage hooks is deprecated; use the `socket` property instead"
      );
      return this.socket;
    }
  };
  const securityResults = await hooks.aCallAll("handleMessageSecurity", context);
  if (pending && !isCurrentJoin()) return;
  for (const res of securityResults) {
    switch (res) {
      case true:
        import_pad_utils.default.warnDeprecated(
          'returning `true` from a `handleMessageSecurity` hook function is deprecated; return "permitOnce" instead'
        );
        if (thisSession.padId === messagePadId) thisSession.readonly = false;
        sessionReadonly = false;
      // Fall through:
      case "permitOnce":
        readOnly = false;
        break;
      default:
        messageLogger.warn(
          "Ignoring unsupported return value from handleMessageSecurity hook function:",
          res
        );
    }
  }
  if ((await hooks.aCallAll("handleMessage", context)).some((m) => m == null)) {
    return;
  }
  if (sessioninfos[socket.id] !== thisSession) throw new Error("client disconnected");
  if (pending && !isCurrentJoin()) return;
  const msgCtx = {
    auth,
    author: authorID,
    padId: messagePadId,
    readOnlyPadId: messageReadOnlyPadId,
    readonly: sessionReadonly
  };
  const { type } = message;
  try {
    switch (type) {
      case "CLIENT_READY":
        await handleClientReady(socket, message, msgCtx, isCurrentJoin);
        break;
      case "CHANGESET_REQ":
        await handleChangesetRequest(socket, message, msgCtx);
        break;
      case "COLLABROOM": {
        if (readOnly) throw new Error("write attempt on read-only pad");
        const { type: type2 } = message.data;
        try {
          switch (type2) {
            case "USER_CHANGES":
              stats.counter("pendingEdits").inc();
              await padChannels.enqueue(messagePadId, { socket, message });
              break;
            case "PAD_DELETE":
              await handlePadDelete(socket, message.data, msgCtx);
              break;
            case "USERINFO_UPDATE":
              await handleUserInfoUpdate(socket, message, msgCtx);
              break;
            case "CHAT_MESSAGE":
              await handleChatMessage(socket, message, msgCtx);
              break;
            case "GET_CHAT_MESSAGES":
              await handleGetChatMessages(socket, message, msgCtx);
              break;
            case "SAVE_REVISION":
              await handleSaveRevisionMessage(socket, message, msgCtx);
              break;
            case "CLIENT_MESSAGE": {
              const { type: type3 } = message.data.payload;
              try {
                switch (type3) {
                  case "suggestUserName":
                    handleSuggestUserName(socket, message, msgCtx);
                    break;
                  case "padoptions":
                    await handlePadOptionsMessage(
                      socket,
                      message,
                      msgCtx
                    );
                    break;
                  default:
                    throw new Error("unknown message type");
                }
              } catch (err) {
                throw addContextToError(err, `${type3}: `);
              }
              break;
            }
            default:
              throw new Error("unknown message type");
          }
        } catch (err) {
          throw addContextToError(err, `${type2}: `);
        }
        break;
      }
      default:
        throw new Error("unknown message type");
    }
  } catch (err) {
    throw addContextToError(err, `${type}: `);
  }
};
const handleSaveRevisionMessage = /* @__PURE__ */ __name(async (socket, message, ctx) => {
  const { padId, author: authorId } = ctx;
  const pad = await padManager.getPad(padId, null, authorId);
  const savedRevision = await pad.addSavedRevision(pad.head, authorId);
  if (savedRevision) {
    socketio.sockets.in(padId).emit("message", {
      type: "COLLABROOM",
      data: { type: "NEW_SAVEDREV", savedRev: savedRevision }
    });
  }
}, "handleSaveRevisionMessage");
exports.handleCustomObjectMessage = (msg, sessionID) => {
  if (msg.data.type === "CUSTOM") {
    if (sessionID) {
      socketio.sockets.socket(sessionID).emit("message", msg);
    } else {
      socketio.sockets.in(msg.data.payload.padId).emit("message", msg);
      (0, import_prom_instruments.recordSocketEmit)(msg.data.type);
    }
  }
};
exports.handleCustomMessage = (padID, msgString) => {
  const time = Date.now();
  const msg = {
    type: "COLLABROOM",
    data: {
      type: msgString,
      time
    }
  };
  socketio.sockets.in(padID).emit("message", msg);
  (0, import_prom_instruments.recordSocketEmit)(msg.data.type);
};
const handleChatMessage = /* @__PURE__ */ __name(async (socket, message, ctx) => {
  const chatMessage = import_ChatMessage.default.fromObject(message.data.message);
  const { padId, author: authorId } = ctx;
  chatMessage.time = Date.now();
  chatMessage.authorId = authorId;
  await exports.sendChatMessageToPadClients(chatMessage, padId);
}, "handleChatMessage");
exports.sendChatMessageToPadClients = async (mt, puId, text = null, padId = null) => {
  const message = mt instanceof import_ChatMessage.default ? mt : new import_ChatMessage.default(text, puId, mt);
  padId = mt instanceof import_ChatMessage.default ? puId : padId;
  const pad = await padManager.getPad(padId, null, message.authorId);
  await hooks.aCallAll("chatNewMessage", { message, pad, padId });
  const promise = pad.appendChatMessage(message);
  message.displayName = await authorManager.getAuthorName(message.authorId);
  socketio.sockets.in(padId).emit("message", {
    type: "COLLABROOM",
    data: { type: "CHAT_MESSAGE", message }
  });
  (0, import_prom_instruments.recordSocketEmit)("CHAT_MESSAGE");
  await promise;
};
const handleGetChatMessages = /* @__PURE__ */ __name(async (socket, { data: { start, end } }, ctx) => {
  if (!Number.isInteger(start)) throw new Error(`missing or invalid start: ${start}`);
  if (!Number.isInteger(end)) throw new Error(`missing or invalid end: ${end}`);
  const count = end - start;
  if (count < 0 || count > 100) throw new Error(`invalid number of messages: ${count}`);
  const { padId, author: authorId } = ctx;
  const pad = await padManager.getPad(padId, null, authorId);
  const chatMessages = await pad.getChatMessages(start, end);
  const infoMsg = {
    type: "COLLABROOM",
    data: {
      type: "CHAT_MESSAGES",
      messages: chatMessages
    }
  };
  socket.emit("message", infoMsg);
}, "handleGetChatMessages");
const handleSuggestUserName = /* @__PURE__ */ __name((socket, message, ctx) => {
  const { unnamedId } = message.data.payload;
  const newName = authorManager.sanitizeAuthorName(message.data.payload.newName);
  if (newName == null) throw new Error("missing newName");
  message.data.payload.newName = newName;
  if (unnamedId == null) throw new Error("missing unnamedId");
  const padId = ctx.padId;
  _getRoomSockets(padId).forEach((socket2) => {
    const session = sessioninfos[socket2.id];
    if (session && session.author === unnamedId) {
      socket2.emit("message", message);
    }
  });
}, "handleSuggestUserName");
const handleUserInfoUpdate = /* @__PURE__ */ __name(async (socket, { data: { userInfo: { name, colorId } } }, ctx) => {
  if (colorId == null) throw new Error("missing colorId");
  name = authorManager.sanitizeAuthorName(name);
  if (!ctx.author || !ctx.padId) throw new Error("session not ready");
  const author = ctx.author;
  if (!/(^#[0-9A-F]{6}$)|(^#[0-9A-F]{3}$)/i.test(colorId)) {
    throw new Error(`malformed color: ${colorId}`);
  }
  const p = Promise.all([
    authorManager.setAuthorColorId(author, colorId),
    authorManager.setAuthorName(author, name)
  ]);
  const padId = ctx.padId;
  const infoMsg = {
    type: "COLLABROOM",
    data: {
      // The Client doesn't know about USERINFO_UPDATE, use USER_NEWINFO
      type: "USER_NEWINFO",
      userInfo: { userId: author, name, colorId }
    }
  };
  socket.broadcast.to(padId).emit("message", infoMsg);
  await p;
}, "handleUserInfoUpdate");
const handleUserChanges = /* @__PURE__ */ __name(async (socket, message, authorizedPadId) => {
  stats.counter("pendingEdits").dec();
  const thisSession = sessioninfos[socket.id];
  if (!thisSession) throw new Error("client disconnected");
  const stopWatch = stats.timer("edits").start();
  const stopApplyHistogram = (0, import_prom_instruments.recordChangesetApply)();
  try {
    const { data: { baseRev, apool, changeset } } = message;
    if (baseRev == null) throw new Error("missing baseRev");
    if (apool == null) throw new Error("missing apool");
    if (changeset == null) throw new Error("missing changeset");
    const wireApool = new import_AttributePool.default().fromJsonable(apool);
    const pad = await padManager.getPad(authorizedPadId, null, thisSession.author);
    (0, import_Changeset.checkRep)(changeset);
    for (const op of (0, import_Changeset.deserializeOps)((0, import_Changeset.unpack)(changeset).ops)) {
      const opAuthorId = import_AttributeMap.default.fromString(op.attribs, wireApool).get("author");
      if (opAuthorId && opAuthorId !== thisSession.author) {
        if (op.opcode === "=") {
          const knownAuthor = pad.pool.putAttrib(["author", opAuthorId], true) !== -1;
          if (!knownAuthor) {
            throw new Error(`Author ${thisSession.author} tried to set unknown author ${opAuthorId} on existing text in changeset ${changeset}`);
          }
        } else {
          throw new Error(`Author ${thisSession.author} tried to submit changes as author ${opAuthorId} in changeset ${changeset}`);
        }
      }
      if (op.opcode === "+" && !opAuthorId) {
        throw new Error(`Author ${thisSession.author} submitted an insert without an author attribute in changeset ${changeset}`);
      }
      if (opAuthorId === import_SystemAuthor.SYSTEM_AUTHOR_ID) {
        throw new Error(`Author ${thisSession.author} attempted to submit changes as the reserved system author ${opAuthorId} in changeset ${changeset}`);
      }
    }
    let rebasedChangeset = (0, import_Changeset.moveOpsToNewPool)(changeset, wireApool, pad.pool);
    const canonicalCs = rebasedChangeset;
    let r = baseRev;
    while (r < pad.getHeadRevisionNumber()) {
      r++;
      const { changeset: c, meta: { author: authorId } } = await pad.getRevision(r);
      if (thisSession.author === authorId && (0, import_Changeset.equalIgnoringLineSplits)(canonicalCs, c)) {
        rebasedChangeset = (0, import_Changeset.identity)((0, import_Changeset.unpack)(canonicalCs).oldLen);
      }
      rebasedChangeset = (0, import_Changeset.follow)(c, rebasedChangeset, false, pad.pool);
    }
    const prevText = pad.text();
    if ((0, import_Changeset.oldLen)(rebasedChangeset) !== prevText.length) {
      throw new Error(
        `Can't apply changeset ${rebasedChangeset} with oldLen ${(0, import_Changeset.oldLen)(rebasedChangeset)} to document of length ${prevText.length}`
      );
    }
    const projectedText = (0, import_Changeset.applyToText)(rebasedChangeset, prevText);
    rebasedChangeset = (0, import_Changeset.splitOpsAtLineBoundaries)(rebasedChangeset, prevText);
    if (!projectedText.endsWith("\n")) {
      throw new Error(
        `Rejected USER_CHANGES whose application would leave the pad without a trailing '\\n' (length ${projectedText.length}). Every USER_CHANGES must preserve the "doc ends with \\n" invariant.`
      );
    }
    const newRev = await pad.appendRevision(rebasedChangeset, thisSession.author);
    assert([r, r + 1].includes(newRev));
    const correctionChangeset = _correctMarkersInPad(pad.atext, pad.pool);
    if (correctionChangeset) {
      await pad.appendRevision(correctionChangeset, thisSession.author);
    }
    assert.equal(thisSession.rev, r);
    stopApplyHistogram();
    socket.emit("message", { type: "COLLABROOM", data: { type: "ACCEPT_COMMIT", newRev } });
    thisSession.rev = newRev;
    if (newRev !== r) thisSession.time = await pad.getRevisionDate(newRev);
    await exports.updatePadClients(pad);
  } catch (err) {
    socket.emit("message", { disconnect: "badChangeset" });
    stats.meter("failedChangesets").mark();
    messageLogger.warn(`Failed to apply USER_CHANGES from author ${thisSession.author} (socket ${socket.id}) on pad ${authorizedPadId}: ${err.stack || err}`);
  } finally {
    stopWatch.end();
  }
}, "handleUserChanges");
exports.updatePadClients = async (pad, onlySocketId) => {
  let roomSockets = _getRoomSockets(pad.id);
  if (onlySocketId != null) roomSockets = roomSockets.filter((socket) => socket.id === onlySocketId);
  if (roomSockets.length === 0) return;
  const revCache = {};
  await Promise.all(roomSockets.map(async (socket) => {
    const sessioninfo = sessioninfos[socket.id];
    if (sessioninfo == null || sessioninfo.padId !== pad.id) return;
    const joinGeneration = sessioninfo.joinGeneration;
    while (sessioninfo.rev < pad.getHeadRevisionNumber()) {
      const r = sessioninfo.rev + 1;
      let revision = revCache[r];
      if (!revision) {
        revision = await pad.getRevision(r);
        revCache[r] = revision;
      }
      if (sessioninfos[socket.id] !== sessioninfo || sessioninfo.padId !== pad.id || sessioninfo.joinGeneration !== joinGeneration) return;
      const author = revision.meta.author;
      const revChangeset = revision.changeset;
      const currentTime = revision.meta.timestamp;
      const forWire = (0, import_Changeset.prepareForWire)(revChangeset, pad.pool);
      const msg = {
        type: "COLLABROOM",
        data: {
          type: "NEW_CHANGES",
          newRev: r,
          changeset: forWire.translated,
          apool: forWire.pool,
          author,
          currentTime,
          timeDelta: currentTime - sessioninfo.time
        }
      };
      try {
        socket.emit("message", msg);
        (0, import_prom_instruments.recordSocketEmit)("NEW_CHANGES");
      } catch (err) {
        messageLogger.error(`Failed to notify user of new revision: ${err.stack || err}`);
        return;
      }
      sessioninfo.time = currentTime;
      sessioninfo.rev = r;
    }
  }));
};
const _correctMarkersInPad = /* @__PURE__ */ __name((atext, apool) => {
  const text = atext.text;
  const badMarkers = [];
  let offset = 0;
  for (const op of (0, import_Changeset.deserializeOps)(atext.attribs)) {
    const attribs = import_AttributeMap.default.fromString(op.attribs, apool);
    const hasMarker = AttributeManager.lineAttributes.some((a) => attribs.has(a));
    if (hasMarker) {
      for (let i = 0; i < op.chars; i++) {
        if (offset > 0 && text.charAt(offset - 1) !== "\n") {
          badMarkers.push(offset);
        }
        offset++;
      }
    } else {
      offset += op.chars;
    }
  }
  if (badMarkers.length === 0) {
    return null;
  }
  offset = 0;
  const builder = new import_Builder.Builder(text.length);
  badMarkers.forEach((pos) => {
    builder.keepText(text.substring(offset, pos));
    builder.remove(1);
    offset = pos + 1;
  });
  return builder.toString();
}, "_correctMarkersInPad");
const handleClientReady = /* @__PURE__ */ __name(async (socket, message, ctx, isCurrentJoin) => {
  const sessionInfo = sessioninfos[socket.id];
  if (sessionInfo == null) throw new Error("client disconnected");
  assert(sessionInfo.author);
  await hooks.aCallAll("clientReady", message);
  if (!isCurrentJoin()) return;
  let { colorId: authorColorId, name: authorName } = message.userInfo || {};
  authorName = authorManager.sanitizeAuthorName(authorName);
  if (authorColorId && !/^#(?:[0-9A-F]{3}){1,2}$/i.test(authorColorId)) {
    messageLogger.warn(`Ignoring invalid colorId in CLIENT_READY message: ${authorColorId}`);
    authorColorId = null;
  }
  await Promise.all([
    authorName && authorManager.setAuthorName(sessionInfo.author, authorName),
    authorColorId && authorManager.setAuthorColorId(sessionInfo.author, authorColorId)
  ]);
  ({ colorId: authorColorId, name: authorName } = await authorManager.getAuthor(sessionInfo.author));
  authorName = authorManager.sanitizeAuthorName(authorName);
  const padRetention = await (0, import_PadRetention.checkOnOpen)(ctx.padId);
  const padExisted = await padManager.doesPadExist(ctx.padId);
  const pad = await padManager.getPad(ctx.padId, null, sessionInfo.author);
  if (!isCurrentJoin()) return;
  if (import_Settings.default.enablePadWideSettings && !padExisted && message.padSettingsDefaults) {
    pad.setPadSettings(message.padSettingsDefaults);
    await pad.saveToDatabase();
  }
  const authors = pad.getAllAuthors().filter((id) => !(0, import_SystemAuthor.isSystemAuthor)(id));
  const currentTime = await pad.getRevisionDate(pad.getHeadRevisionNumber());
  const historicalAuthorData = {};
  await Promise.all(authors.map(async (authorId) => {
    const author = await authorManager.getAuthor(authorId);
    if (!author) {
      messageLogger.error(`There is no author for authorId: ${authorId}. This is possibly related to https://github.com/ether/etherpad-lite/issues/2802`);
    } else {
      historicalAuthorData[authorId] = {
        name: authorManager.sanitizeAuthorName(author.name),
        colorId: author.colorId
      };
    }
  }));
  if (!isCurrentJoin()) return;
  const { session: { user } = {} } = credentialRequest(socket);
  const roomSockets = _getRoomSockets(pad.id);
  if (user == null && !sessionInfo.embed) {
    for (const otherSocket of roomSockets) {
      if (otherSocket.id === socket.id) continue;
      const sinfo = sessioninfos[otherSocket.id];
      const windowOf = /* @__PURE__ */ __name((s) => s?.handshake?.headers?.["acde-window"], "windowOf");
      const otherWindow = windowOf(otherSocket) != null && windowOf(socket) != null && windowOf(otherSocket) !== windowOf(socket);
      if (sinfo && sinfo.author === sessionInfo.author && !sinfo.embed && !otherWindow) {
        sessioninfos[otherSocket.id] = {};
        otherSocket.leave(ctx.padId);
        otherSocket.emit("message", { disconnect: "userdup" });
      }
    }
  }
  accessLogger.info(`[${pad.head > 0 ? "ENTER" : "CREATE"}] pad:${ctx.padId} socket:${socket.id} IP:${logIp(socket.request.ip)} authorID:${sessionInfo.author}` + (user && user.username ? ` username:${user.username}` : ""));
  if (message.reconnect) {
    socket.join(ctx.padId);
    sessionInfo.rev = message.client_rev;
    const revisionsNeeded = [];
    const changesets = {};
    let startNum = message.client_rev + 1;
    let endNum = pad.getHeadRevisionNumber() + 1;
    const headNum = pad.getHeadRevisionNumber();
    if (endNum > headNum + 1) {
      endNum = headNum + 1;
    }
    if (startNum < 0) {
      startNum = 0;
    }
    for (let r = startNum; r < endNum; r++) {
      revisionsNeeded.push(r);
      changesets[r] = {};
    }
    await Promise.all(revisionsNeeded.map(async (revNum) => {
      const cs = changesets[revNum];
      [cs.changeset, cs.author, cs.timestamp] = await Promise.all([
        pad.getRevisionChangeset(revNum),
        pad.getRevisionAuthor(revNum),
        pad.getRevisionDate(revNum)
      ]);
    }));
    if (!isCurrentJoin()) return;
    for (const r of revisionsNeeded) {
      const forWire = (0, import_Changeset.prepareForWire)(changesets[r].changeset, pad.pool);
      const wireMsg = {
        type: "COLLABROOM",
        data: {
          type: "CLIENT_RECONNECT",
          headRev: pad.getHeadRevisionNumber(),
          newRev: r,
          changeset: forWire.translated,
          apool: forWire.pool,
          author: changesets[r].author,
          currentTime: changesets[r].timestamp
        }
      };
      socket.emit("message", wireMsg);
    }
    if (startNum === endNum) {
      const Msg = {
        type: "COLLABROOM",
        data: {
          type: "CLIENT_RECONNECT",
          noChanges: true,
          newRev: pad.getHeadRevisionNumber()
        }
      };
      socket.emit("message", Msg);
    }
  } else {
    let atext;
    let apool;
    let headRev;
    try {
      headRev = pad.getHeadRevisionNumber();
      atext = (0, import_Changeset.cloneAText)(pad.atext);
      const attribsForWire = (0, import_Changeset.prepareForWire)(atext.attribs, pad.pool);
      apool = attribsForWire.pool.toJsonable();
      atext.attribs = attribsForWire.translated;
    } catch (e) {
      messageLogger.error(e.stack || e);
      socket.emit("message", { disconnect: "corruptPad" });
      throw new Error("corrupt pad");
    }
    const pluginsSanitized = sanitizePluginsForWire(plugins.plugins);
    const isCreator = !ctx.readonly && sessionInfo.author === await pad.getRevisionAuthor(0);
    const hasGetAuthorIdHook = (plugins.hooks.getAuthorId || []).length > 0;
    const hasDurableIdentity = hasGetAuthorIdHook && !!(user && user.username);
    const canDeleteWithoutToken = import_Settings.default.allowPadDeletionByAllUsers || hasDurableIdentity;
    const canDeletePad = !ctx.readonly && (isCreator || import_Settings.default.allowPadDeletionByAllUsers);
    const padDeletionToken = isCreator && !canDeleteWithoutToken ? await padDeletionManager.createDeletionTokenIfAbsent(ctx.padId) : null;
    const canEditPadSettings = import_Settings.default.enablePadWideSettings && !ctx.readonly && await isPadCreator(pad, sessionInfo.author);
    const clientVars = {
      skinName: import_Settings.default.skinName,
      skinVariants: import_Settings.default.skinVariants,
      randomVersionString: import_Settings.default.randomVersionString,
      accountPrivs: {
        maxRevisions: 100
      },
      enableDarkMode: import_Settings.default.enableDarkMode,
      enablePadWideSettings: import_Settings.default.enablePadWideSettings,
      enablePluginPadOptions: import_Settings.default.enablePluginPadOptions,
      padDeletionToken,
      // Drives the deletion-button label/visibility in pad settings: when the
      // user can already delete without a token the recovery-token disclosure is
      // redundant, so the client labels the action "Delete Pad" instead of
      // "Delete with token" (issue #7926). See showDeletionTokenModalIfPresent.
      canDeleteWithoutToken,
      canDeletePad,
      // When true the client skips the one-time "Save your pad deletion token"
      // modal even though a token was issued (issue #7996). The token stays in
      // padDeletionToken below so a client that wants to surface it elsewhere
      // (e.g. a settings panel) still can; only the interrupting modal is
      // suppressed.
      suppressPadDeletionTokenModal: import_Settings.default.suppressPadDeletionTokenModal,
      // Allow-listed copy — settings.privacyBanner could carry extra nested
      // keys from a hand-edited settings.json; sending those by reference
      // would leak them to every browser. See getPublicPrivacyBanner().
      privacyBanner: (0, import_Settings.getPublicPrivacyBanner)(),
      padRetention,
      automaticReconnectionTimeout: import_Settings.default.automaticReconnectionTimeout,
      initialRevisionList: [],
      initialOptions: pad.getPadSettings(),
      savedRevisions: pad.getSavedRevisions(),
      collab_client_vars: {
        initialAttributedText: atext,
        padId: ctx.auth.padID,
        historicalAuthorData,
        apool,
        rev: headRev,
        time: currentTime
      },
      colorPalette: authorManager.getColorPalette(),
      userColor: authorColorId,
      padId: ctx.auth.padID,
      padOptions: import_Settings.default.padOptions,
      padShortcutEnabled: import_Settings.default.padShortcutEnabled,
      initialTitle: `Pad: ${ctx.auth.padID}`,
      opts: {},
      // tell the client the number of the latest chat-message, which will be
      // used to request the latest 100 chat-messages later (GET_CHAT_MESSAGES)
      chatHead: pad.chatHead,
      numConnectedUsers: roomSockets.length + 1,
      // +1 for this user (not yet in room)
      readOnlyId: ctx.readOnlyPadId,
      readonly: ctx.readonly,
      canEditPadSettings,
      serverTimestamp: Date.now(),
      sessionRefreshInterval: import_Settings.default.cookie.sessionRefreshInterval,
      userId: sessionInfo.author,
      sofficeAvailable: (0, import_Settings.sofficeAvailable)(),
      exportAvailable: (0, import_Settings.exportAvailable)(),
      docxExport: import_Settings.default.docxExport,
      plugins: {
        plugins: pluginsSanitized,
        parts: plugins.parts
      },
      indentationOnNewLine: import_Settings.default.indentationOnNewLine,
      scrollWhenFocusLineIsOutOfViewport: {
        percentage: {
          editionAboveViewport: import_Settings.default.scrollWhenFocusLineIsOutOfViewport.percentage.editionAboveViewport,
          editionBelowViewport: import_Settings.default.scrollWhenFocusLineIsOutOfViewport.percentage.editionBelowViewport
        },
        duration: import_Settings.default.scrollWhenFocusLineIsOutOfViewport.duration,
        scrollWhenCaretIsInTheLastLineOfViewport: import_Settings.default.scrollWhenFocusLineIsOutOfViewport.scrollWhenCaretIsInTheLastLineOfViewport,
        percentageToScrollWhenUserPressesArrowUp: import_Settings.default.scrollWhenFocusLineIsOutOfViewport.percentageToScrollWhenUserPressesArrowUp
      },
      initialChangesets: [],
      // FIXME: REMOVE THIS SHIT,
      cookiePrefix: import_Settings.default.cookie.prefix,
      mode: process.env.NODE_ENV
    };
    if (authorName != null) {
      clientVars.userName = authorName;
    }
    const messages = await hooks.aCallAll("clientVars", { clientVars, pad, socket });
    if (!isCurrentJoin()) return;
    for (const msg of messages) {
      Object.assign(clientVars, msg);
    }
    let snapshotTime;
    try {
      snapshotTime = await pad.getRevisionDate(headRev);
    } catch (err) {
      snapshotTime = Date.now();
    }
    if (!isCurrentJoin()) return;
    socket.join(ctx.padId);
    socket.emit("message", { type: "CLIENT_VARS", data: clientVars });
    sessionInfo.rev = headRev;
    sessionInfo.time = snapshotTime;
    await exports.updatePadClients(pad, socket.id);
  }
  if (!isCurrentJoin()) return;
  socket.broadcast.to(ctx.padId).emit("message", {
    type: "COLLABROOM",
    data: {
      type: "USER_NEWINFO",
      userInfo: {
        colorId: authorColorId,
        name: authorName,
        userId: sessionInfo.author
      }
    }
  });
  await Promise.all(_getRoomSockets(pad.id).map(async (roomSocket) => {
    if (roomSocket.id === socket.id) return;
    const sessionInfo2 = sessioninfos[roomSocket.id];
    if (sessionInfo2 == null) return;
    const authorId = sessionInfo2.author;
    if (authorId == null) return;
    const authorInfo = historicalAuthorData[authorId] || await authorManager.getAuthor(authorId);
    if (!isCurrentJoin()) return;
    if (authorInfo == null) {
      messageLogger.error(
        `Author ${authorId} connected via socket.io session ${roomSocket.id} is missing from the global author database. This should never happen because the author ID is generated by the same code that adds the author to the database.`
      );
      return;
    }
    const msg = {
      type: "COLLABROOM",
      data: {
        type: "USER_NEWINFO",
        userInfo: {
          colorId: authorInfo.colorId,
          name: authorManager.sanitizeAuthorName(authorInfo.name),
          userId: authorId
        }
      }
    };
    socket.emit("message", msg);
  }));
  if (!isCurrentJoin()) return;
  await hooks.aCallAll("userJoin", {
    authorId: sessionInfo.author,
    displayName: authorName,
    padId: ctx.padId,
    readOnly: ctx.readonly,
    readOnlyPadId: ctx.readOnlyPadId,
    socket
  });
}, "handleClientReady");
const handleChangesetRequest = /* @__PURE__ */ __name(async (socket, { data: { granularity, start, requestID } }, ctx) => {
  if (granularity == null) throw new Error("missing granularity");
  if (!Number.isInteger(granularity)) throw new Error("granularity is not an integer");
  if (start == null) throw new Error("missing start");
  start = checkValidRev(start);
  if (requestID == null) throw new Error("mising requestID");
  const end = start + 100 * granularity;
  const { padId, author: authorId } = ctx;
  const pad = await padManager.getPad(padId, null, authorId);
  const headRev = pad.getHeadRevisionNumber();
  if (start > headRev)
    start = headRev;
  const data = await getChangesetInfo(pad, start, end, granularity);
  data.requestID = requestID;
  socket.emit("message", { type: "CHANGESET_REQ", data });
}, "handleChangesetRequest");
const getChangesetInfo = /* @__PURE__ */ __name(async (pad, startNum, endNum, granularity) => {
  const headRevision = pad.getHeadRevisionNumber();
  if (endNum > headRevision + 1) endNum = headRevision + 1;
  endNum = Math.floor(endNum / granularity) * granularity;
  const compositesChangesetNeeded = [];
  const revTimesNeeded = [];
  for (let start = startNum; start < endNum; start += granularity) {
    const end = start + granularity;
    compositesChangesetNeeded.push({ start, end });
    revTimesNeeded.push(start === 0 ? 0 : start - 1);
    revTimesNeeded.push(end - 1);
  }
  const composedChangesets = {};
  const revisionDate = [];
  const [lines] = await Promise.all([
    getPadLines(pad, startNum - 1),
    // Get all needed composite Changesets.
    ...compositesChangesetNeeded.map(async (item) => {
      const changeset = await exports.composePadChangesets(pad, item.start, item.end);
      composedChangesets[`${item.start}/${item.end}`] = changeset;
    }),
    // Get all needed revision Dates.
    ...revTimesNeeded.map(async (revNum) => {
      const revDate = await pad.getRevisionDate(revNum);
      revisionDate[revNum] = revDate;
    })
  ]);
  const timeDeltas = [];
  const forwardsChangesets = [];
  const backwardsChangesets = [];
  const apool = new import_AttributePool.default();
  for (let compositeStart = startNum; compositeStart < endNum; compositeStart += granularity) {
    const compositeEnd = compositeStart + granularity;
    if (compositeEnd > endNum || compositeEnd > headRevision + 1) break;
    const forwards = composedChangesets[`${compositeStart}/${compositeEnd}`];
    const backwards = (0, import_Changeset.inverse)(forwards, lines.textlines, lines.alines, pad.apool());
    (0, import_Changeset.mutateAttributionLines)(forwards, lines.alines, pad.apool());
    (0, import_Changeset.mutateTextLines)(forwards, lines.textlines);
    const forwards2 = (0, import_Changeset.moveOpsToNewPool)(forwards, pad.apool(), apool);
    const backwards2 = (0, import_Changeset.moveOpsToNewPool)(backwards, pad.apool(), apool);
    const t1 = compositeStart === 0 ? revisionDate[0] : revisionDate[compositeStart - 1];
    const t2 = revisionDate[compositeEnd - 1];
    timeDeltas.push(t2 - t1);
    forwardsChangesets.push(forwards2);
    backwardsChangesets.push(backwards2);
  }
  return {
    forwardsChangesets,
    backwardsChangesets,
    apool: apool.toJsonable(),
    actualEndNum: endNum,
    timeDeltas,
    start: startNum,
    granularity
  };
}, "getChangesetInfo");
const getPadLines = /* @__PURE__ */ __name(async (pad, revNum) => {
  let atext;
  if (revNum >= 0) {
    atext = await pad.getInternalRevisionAText(revNum);
  } else {
    atext = (0, import_Changeset.makeAText)("\n");
  }
  return {
    textlines: (0, import_Changeset.splitTextLines)(atext.text),
    alines: (0, import_Changeset.splitAttributionLines)(atext.attribs, atext.text)
  };
}, "getPadLines");
exports.composePadChangesets = async (pad, startNum, endNum) => {
  const headNum = pad.getHeadRevisionNumber();
  endNum = Math.min(endNum, headNum + 1);
  startNum = Math.max(startNum, 0);
  const changesetsNeeded = [];
  for (let r2 = startNum; r2 < endNum; r2++) {
    changesetsNeeded.push(r2);
  }
  const changesets = {};
  await Promise.all(changesetsNeeded.map(
    (revNum) => pad.getRevisionChangeset(revNum).then((changeset) => changesets[revNum] = changeset)
  ));
  let r;
  try {
    let changeset = changesets[startNum];
    const pool = pad.apool();
    for (r = startNum + 1; r < endNum; r++) {
      const cs = changesets[r];
      changeset = (0, import_Changeset.compose)(changeset, cs, pool);
    }
    return changeset;
  } catch (e) {
    messageLogger.warn(
      `failed to compose cs in pad: ${pad.id} startrev: ${startNum} current rev: ${r}`
    );
    throw e;
  }
};
const _getRoomSockets = /* @__PURE__ */ __name((padID) => {
  const ns = socketio.sockets;
  const room = ns.adapter.rooms?.get(padID);
  if (!room) return [];
  return Array.from(room).map((socketId) => ns.sockets.get(socketId)).filter((socket) => socket);
}, "_getRoomSockets");
exports.padUsersCount = (padID) => ({
  padUsersCount: _getRoomSockets(padID).length
});
exports.padUsers = async (padID) => {
  const padUsers = [];
  await Promise.all(_getRoomSockets(padID).map(async (roomSocket) => {
    const s = sessioninfos[roomSocket.id];
    if (s) {
      const author = await authorManager.getAuthor(s.author);
      if (author) {
        author.id = s.author;
        padUsers.push(author);
      }
    }
  }));
  return { padUsers };
};
exports.sessioninfos = sessioninfos;
