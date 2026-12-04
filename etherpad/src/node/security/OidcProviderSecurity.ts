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
var OidcProviderSecurity_exports = {};
__export(OidcProviderSecurity_exports, {
  CLIENT_CREDENTIALS_GRANT: () => CLIENT_CREDENTIALS_GRANT,
  COOKIE_KEY_DERIVATION_LABEL: () => COOKIE_KEY_DERIVATION_LABEL,
  GRANT_CLAIM: () => GRANT_CLAIM,
  alreadyParsedBody: () => alreadyParsedBody,
  clientCredentialsClaims: () => clientCredentialsClaims,
  isApiTokenAuthorized: () => isApiTokenAuthorized,
  isOriginAllowedForOidcClient: () => isOriginAllowedForOidcClient,
  resolveOidcCookieKeys: () => resolveOidcCookieKeys,
  verifyInteractiveLogin: () => verifyInteractiveLogin
});
module.exports = __toCommonJS(OidcProviderSecurity_exports);
var import_node_crypto = __toESM(require("node:crypto"));
const COOKIE_KEY_DERIVATION_LABEL = "etherpad-oidc-provider-cookie-signing-key\0";
const resolveOidcCookieKeys = /* @__PURE__ */ __name((opts) => {
  const { cookieKeys, rotatedSecrets, sessionKey } = opts;
  if (Array.isArray(cookieKeys)) {
    const usable = cookieKeys.filter((k) => typeof k === "string" && k.length > 0);
    if (usable.length > 0) return usable;
  }
  if (Array.isArray(rotatedSecrets) && rotatedSecrets.some((k) => typeof k === "string" && k.length > 0)) {
    return rotatedSecrets;
  }
  if (typeof sessionKey === "string" && sessionKey.length > 0) {
    const derived = import_node_crypto.default.createHash("sha256").update(COOKIE_KEY_DERIVATION_LABEL).update(sessionKey).digest("hex");
    return [derived];
  }
  return [import_node_crypto.default.randomBytes(32).toString("hex")];
}, "resolveOidcCookieKeys");
const isOriginAllowedForOidcClient = /* @__PURE__ */ __name((origin, client) => {
  if (!origin || !client) return false;
  const uris = client.redirectUris;
  if (!Array.isArray(uris)) return false;
  return uris.some((uri) => {
    if (typeof uri !== "string") return false;
    try {
      return new URL(uri).origin === origin;
    } catch {
      return false;
    }
  });
}, "isOriginAllowedForOidcClient");
const constantTimeEquals = /* @__PURE__ */ __name((a, b) => {
  const ba = Buffer.from(String(a), "utf8");
  const bb = Buffer.from(String(b), "utf8");
  return ba.length === bb.length && import_node_crypto.default.timingSafeEqual(ba, bb);
}, "constantTimeEquals");
const verifyInteractiveLogin = /* @__PURE__ */ __name((users, login, password) => {
  if (users == null) return null;
  const loginStr = String(login ?? "");
  const passwordStr = String(password ?? "");
  if (!Object.prototype.hasOwnProperty.call(users, loginStr)) return null;
  const user = users[loginStr];
  if (user == null) return null;
  const stored = user.password;
  const storedOk = typeof stored === "string" || typeof stored === "boolean" || typeof stored === "number" && Number.isFinite(stored);
  if (!storedOk || String(stored) === "") return null;
  if (!constantTimeEquals(passwordStr, String(stored))) return null;
  return { ...user, username: loginStr };
}, "verifyInteractiveLogin");
const alreadyParsedBody = /* @__PURE__ */ __name((req) => {
  if (req.body != null && typeof req.body === "object") {
    return req.body;
  }
  if (req.readableEnded) return {};
  return null;
}, "alreadyParsedBody");
const GRANT_CLAIM = "etherpad_grant";
const CLIENT_CREDENTIALS_GRANT = "client_credentials";
const clientCredentialsClaims = /* @__PURE__ */ __name((clients, clientId) => {
  const claims = {};
  if (Array.isArray(clients)) {
    for (const client of clients) {
      if (client == null || client.client_id !== clientId) continue;
      if (!Array.isArray(client.extraParams)) continue;
      for (const param of client.extraParams) {
        if (param == null || param.name === GRANT_CLAIM) continue;
        claims[param.name] = param.value;
      }
    }
  }
  claims[GRANT_CLAIM] = CLIENT_CREDENTIALS_GRANT;
  return claims;
}, "clientCredentialsClaims");
const isApiTokenAuthorized = /* @__PURE__ */ __name((payload, clientIds) => {
  if (payload == null) return false;
  if (payload[GRANT_CLAIM] === CLIENT_CREDENTIALS_GRANT) {
    return typeof payload.sub === "string" && clientIds.includes(payload.sub);
  }
  return payload.admin === true;
}, "isApiTokenAuthorized");
