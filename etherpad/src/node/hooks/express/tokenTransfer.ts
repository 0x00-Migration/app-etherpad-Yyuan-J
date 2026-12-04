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
var tokenTransfer_exports = {};
__export(tokenTransfer_exports, {
  expressCreateServer: () => expressCreateServer
});
module.exports = __toCommonJS(tokenTransfer_exports);
var import_crypto = __toESM(require("crypto"));
var import_Settings = __toESM(require("../../utils/Settings"));
const db = require("../../db/DB");
const tokenTransferKey = /* @__PURE__ */ __name((id) => `tokenTransfer::${id}`, "tokenTransferKey");
const TRANSFER_TTL_MS = 5 * 60 * 1e3;
const prefsCookieName = /* @__PURE__ */ __name((secure) => secure ? "prefs" : "prefsHttp", "prefsCookieName");
const parsePrefsObject = /* @__PURE__ */ __name((text) => {
  try {
    const parsed = JSON.parse(text);
    if (parsed != null && typeof parsed === "object" && !Array.isArray(parsed)) {
      return JSON.stringify(parsed);
    }
  } catch (err) {
  }
  return "";
}, "parsePrefsObject");
const normalizePrefs = /* @__PURE__ */ __name((value) => {
  if (typeof value !== "string" || value === "") return "";
  const direct = parsePrefsObject(value);
  if (direct) return direct;
  try {
    return parsePrefsObject(decodeURIComponent(value));
  } catch (err) {
    return "";
  }
}, "normalizePrefs");
const expressCreateServer = /* @__PURE__ */ __name((hookName, { app }) => {
  app.post("/tokenTransfer", async (req, res) => {
    const cp = import_Settings.default.cookie.prefix || "";
    const authorToken = req.cookies?.[`${cp}token`] || req.cookies?.token;
    const body = req.body || {};
    if (!authorToken) {
      return res.status(400).send({ error: "No author cookie to transfer" });
    }
    const secure = Boolean(req.secure);
    const cookieCandidates = [prefsCookieName(secure), prefsCookieName(!secure)].flatMap((name) => [`${cp}${name}`, name]).map((name) => req.cookies?.[name]);
    const prefs = [...cookieCandidates, body.prefsHttp].map(normalizePrefs).find((v) => v !== "") || "";
    const id = import_crypto.default.randomUUID();
    const token = {
      token: authorToken,
      prefsHttp: prefs,
      createdAt: Date.now()
    };
    await db.set(tokenTransferKey(id), token);
    res.send({ id });
  });
  app.get("/tokenTransfer/:token", async (req, res) => {
    const id = req.params.token;
    if (!id) {
      return res.status(400).send({ error: "Invalid request" });
    }
    const key = tokenTransferKey(id);
    const tokenData = await db.get(key);
    if (!tokenData) {
      return res.status(404).send({ error: "Token not found" });
    }
    await db.remove(key);
    const createdAt = typeof tokenData.createdAt === "number" ? tokenData.createdAt : 0;
    if (Date.now() - createdAt > TRANSFER_TTL_MS) {
      return res.status(410).send({ error: "Token expired" });
    }
    const p = import_Settings.default.cookie.prefix;
    res.cookie(`${p}token`, tokenData.token, {
      path: "/",
      maxAge: 1e3 * 60 * 60 * 24 * 365,
      httpOnly: true,
      secure: Boolean(req.secure),
      sameSite: "lax"
    });
    const prefs = normalizePrefs(tokenData.prefsHttp);
    if (prefs) {
      res.cookie(`${p}${prefsCookieName(Boolean(req.secure))}`, prefs, {
        path: "/",
        maxAge: 1e3 * 60 * 60 * 24 * 365,
        secure: Boolean(req.secure),
        sameSite: "lax"
      });
    }
    res.send({ ok: true, prefsHttp: prefs });
  });
}, "expressCreateServer");
