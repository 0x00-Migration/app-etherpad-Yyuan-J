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
var import_Settings = __toESM(require("../utils/Settings"));
var import_http_errors = __toESM(require("http-errors"));
var import_OAuth2Provider = require("../security/OAuth2Provider");
var import_OidcProviderSecurity = require("../security/OidcProviderSecurity");
var import_jose = require("jose");
var import_APIKeyHandler = require("./APIKeyHandler");
var import_node_crypto = __toESM(require("node:crypto"));
const api = require("../db/API");
const padManager = require("../db/PadManager");
const version = {};
version["1"] = {
  createGroup: [],
  createGroupIfNotExistsFor: ["groupMapper"],
  deleteGroup: ["groupID"],
  listPads: ["groupID"],
  createPad: ["padID", "text"],
  createGroupPad: ["groupID", "padName", "text"],
  createAuthor: ["name"],
  createAuthorIfNotExistsFor: ["authorMapper", "name"],
  listPadsOfAuthor: ["authorID"],
  createSession: ["groupID", "authorID", "validUntil"],
  deleteSession: ["sessionID"],
  getSessionInfo: ["sessionID"],
  listSessionsOfGroup: ["groupID"],
  listSessionsOfAuthor: ["authorID"],
  getText: ["padID", "rev"],
  setText: ["padID", "text"],
  getHTML: ["padID", "rev"],
  setHTML: ["padID", "html"],
  getRevisionsCount: ["padID"],
  getLastEdited: ["padID"],
  deletePad: ["padID", "deletionToken"],
  getReadOnlyID: ["padID"],
  setPublicStatus: ["padID", "publicStatus"],
  getPublicStatus: ["padID"],
  listAuthorsOfPad: ["padID"],
  padUsersCount: ["padID"]
};
version["1.1"] = {
  ...version["1"],
  getAuthorName: ["authorID"],
  padUsers: ["padID"],
  sendClientsMessage: ["padID", "msg"],
  listAllGroups: []
};
version["1.2"] = {
  ...version["1.1"],
  checkToken: []
};
version["1.2.1"] = {
  ...version["1.2"],
  listAllPads: []
};
version["1.2.7"] = {
  ...version["1.2.1"],
  createDiffHTML: ["padID", "startRev", "endRev"],
  getChatHistory: ["padID", "start", "end"],
  getChatHead: ["padID"]
};
version["1.2.8"] = {
  ...version["1.2.7"],
  getAttributePool: ["padID"],
  getRevisionChangeset: ["padID", "rev"]
};
version["1.2.9"] = {
  ...version["1.2.8"],
  copyPad: ["sourceID", "destinationID", "force"],
  movePad: ["sourceID", "destinationID", "force"]
};
version["1.2.10"] = {
  ...version["1.2.9"],
  getPadID: ["roID"]
};
version["1.2.11"] = {
  ...version["1.2.10"],
  getSavedRevisionsCount: ["padID"],
  listSavedRevisions: ["padID"],
  saveRevision: ["padID", "rev"],
  restoreRevision: ["padID", "rev"]
};
version["1.2.12"] = {
  ...version["1.2.11"],
  appendChatMessage: ["padID", "text", "authorID", "time"]
};
version["1.2.13"] = {
  ...version["1.2.12"],
  appendText: ["padID", "text"]
};
version["1.2.14"] = {
  ...version["1.2.13"],
  getStats: []
};
version["1.2.15"] = {
  ...version["1.2.14"],
  copyPadWithoutHistory: ["sourceID", "destinationID", "force"]
};
version["1.3.0"] = {
  ...version["1.2.15"],
  appendText: ["padID", "text", "authorId"],
  copyPadWithoutHistory: ["sourceID", "destinationID", "force", "authorId"],
  createGroupPad: ["groupID", "padName", "text", "authorId"],
  createPad: ["padID", "text", "authorId"],
  restoreRevision: ["padID", "rev", "authorId"],
  setHTML: ["padID", "html", "authorId"],
  setText: ["padID", "text", "authorId"]
};
version["1.3.1"] = {
  ...version["1.3.0"],
  compactPad: ["padID", "keepRevisions"],
  anonymizeAuthor: ["authorID"]
};
exports.latestApiVersion = "1.3.1";
exports.version = version;
exports.handle = async function(apiVersion, functionName, fields, req) {
  if (!(apiVersion in version)) {
    throw new import_http_errors.default.NotFound("no such api version");
  }
  if (!(functionName in version[apiVersion])) {
    throw new import_http_errors.default.NotFound("no such function");
  }
  if (import_APIKeyHandler.apikey !== null && import_APIKeyHandler.apikey.trim().length > 0) {
    fields.apikey = fields.apikey || fields.api_key || fields.authorization;
    const provided = Buffer.from(String(fields.apikey ?? ""), "utf8");
    const want = Buffer.from(import_APIKeyHandler.apikey.trim(), "utf8");
    const ok = provided.length === want.length && import_node_crypto.default.timingSafeEqual(provided, want);
    if (!ok) {
      throw new import_http_errors.default.Unauthorized("no or wrong API Key");
    }
  } else {
    if (!req.headers.authorization) {
      throw new import_http_errors.default.Unauthorized("no or wrong API Key");
    }
    try {
      const clientIds = import_Settings.default.sso.clients?.map(
        (client) => client.client_id
      ) ?? [];
      const jwtToCheck = req.headers.authorization.replace("Bearer ", "");
      const { payload: verified } = await (0, import_jose.jwtVerify)(
        jwtToCheck,
        import_OAuth2Provider.publicKeyExported,
        { algorithms: ["RS256"] }
      );
      if (!(0, import_OidcProviderSecurity.isApiTokenAuthorized)(verified, clientIds)) {
        throw new import_http_errors.default.Unauthorized(
          "admin claim missing or not true"
        );
      }
    } catch (e) {
      throw new import_http_errors.default.Unauthorized("no or wrong OAuth token");
    }
  }
  if (fields.padID) {
    fields.padID = await padManager.sanitizePadId(fields.padID);
  }
  if (fields.padName) {
    fields.padName = await padManager.sanitizePadId(fields.padName);
  }
  const functionParams = version[apiVersion][functionName].map((field) => fields[field]);
  return api[functionName].apply(this, functionParams);
};
