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
var OAuth2Provider_exports = {};
__export(OAuth2Provider_exports, {
  expressCreateServer: () => expressCreateServer,
  privateKeyExported: () => privateKeyExported,
  publicKeyExported: () => publicKeyExported
});
module.exports = __toCommonJS(OAuth2Provider_exports);
var import_oidc_provider = __toESM(require("oidc-provider"));
var import_jose = require("jose");
var import_OIDCAdapter = __toESM(require("./OIDCAdapter"));
var import_path = __toESM(require("path"));
var import_Settings = __toESM(require("../utils/Settings"));
var import_formidable = require("formidable");
var import_express = __toESM(require("express"));
var import_url = require("url");
var import_OidcProviderSecurity = require("./OidcProviderSecurity");
var import_SecretRotator = __toESM(require("./SecretRotator"));
let oidcCookieSecretRotator = null;
const OAUTH_LOGIN_FAILURE_DELAY_MS = 1e3;
const configuration = {
  scopes: ["openid", "profile", "email"],
  findAccount: /* @__PURE__ */ __name(async (ctx, id) => {
    const users = import_Settings.default.users;
    const usersArray1 = Object.keys(users).map((username) => ({
      username,
      ...users[username]
    }));
    const account = usersArray1.find((user) => user.username === id);
    if (account === void 0) {
      return void 0;
    }
    if (account.is_admin) {
      return {
        accountId: id,
        claims: /* @__PURE__ */ __name(() => ({
          sub: id,
          admin: true
        }), "claims")
      };
    } else {
      return {
        accountId: id,
        claims: /* @__PURE__ */ __name(() => ({
          sub: id
        }), "claims")
      };
    }
  }, "findAccount"),
  ttl: import_Settings.default.ttl,
  claims: {
    openid: ["sub"],
    email: ["email"],
    profile: ["name"],
    admin: ["admin"]
  },
  // NOTE: cookies.keys is deliberately NOT set here. A committed literal key
  // (historically ['oidc']) lets anyone with the public source forge valid
  // OIDC provider `.sig` cookies. The real key material is resolved at
  // provider-construction time in expressCreateServer() via
  // resolveOidcCookieKeys(), which prefers an operator-supplied
  // settings.sso.cookieKeys and otherwise derives a secret, stable key from
  // the persisted session secret. See OidcProviderSecurity.ts.
  features: {
    devInteractions: { enabled: false }
  },
  adapter: import_OIDCAdapter.default
};
let publicKeyExported;
let privateKeyExported;
const expressCreateServer = /* @__PURE__ */ __name(async (hookName, args, cb) => {
  const { privateKey, publicKey } = await (0, import_jose.generateKeyPair)("RS256", {
    extractable: true
  });
  const privateKeyJWK = await (0, import_jose.exportJWK)(privateKey);
  publicKeyExported = publicKey;
  privateKeyExported = privateKey;
  const operatorCookieKeys = import_Settings.default.sso.cookieKeys;
  const hasOperatorKeys = Array.isArray(operatorCookieKeys) && operatorCookieKeys.some((k) => typeof k === "string" && k.length > 0);
  const { keyRotationInterval, sessionLifetime } = import_Settings.default.cookie;
  let rotatedSecrets = null;
  if (!hasOperatorKeys && keyRotationInterval && sessionLifetime) {
    if (oidcCookieSecretRotator == null) {
      oidcCookieSecretRotator = new import_SecretRotator.default(
        "oidcCookieSecrets",
        keyRotationInterval,
        sessionLifetime,
        import_Settings.default.sessionKey
      );
      await oidcCookieSecretRotator.start();
    }
    rotatedSecrets = oidcCookieSecretRotator.secrets;
  }
  const oidc = new import_oidc_provider.default(import_Settings.default.sso.issuer, {
    ...configuration,
    cookies: {
      // Secret, deployment-stable signing keys — never a committed literal.
      // See resolveOidcCookieKeys().
      keys: (0, import_OidcProviderSecurity.resolveOidcCookieKeys)({
        cookieKeys: operatorCookieKeys,
        rotatedSecrets,
        sessionKey: import_Settings.default.sessionKey
      })
    },
    jwks: {
      keys: [
        privateKeyJWK
      ]
    },
    conformIdTokenClaims: false,
    claims: {
      address: ["address"],
      email: ["email", "email_verified"],
      phone: ["phone_number", "phone_number_verified"],
      profile: [
        "birthdate",
        "family_name",
        "gender",
        "given_name",
        "locale",
        "middle_name",
        "name",
        "nickname",
        "picture",
        "preferred_username",
        "profile",
        "updated_at",
        "website",
        "zoneinfo"
      ]
    },
    features: {
      userinfo: { enabled: true },
      claimsParameter: { enabled: true },
      clientCredentials: { enabled: true },
      devInteractions: { enabled: false },
      resourceIndicators: {
        enabled: true,
        defaultResource(ctx) {
          return ctx.origin;
        },
        getResourceServerInfo(ctx, resourceIndicator, client) {
          return {
            scope: "openid",
            audience: "account",
            accessTokenFormat: "jwt"
          };
        },
        useGrantedResource(ctx, model) {
          return true;
        }
      },
      jwtResponseModes: { enabled: true }
    },
    clientBasedCORS: /* @__PURE__ */ __name((ctx, origin, client) => (
      // Only allow cross-origin reads from an origin registered as one of
      // the client's redirect URIs. Returning `true` unconditionally
      // reflected any Origin into Access-Control-Allow-Origin. See
      // isOriginAllowedForOidcClient().
      (0, import_OidcProviderSecurity.isOriginAllowedForOidcClient)(origin, client)
    ), "clientBasedCORS"),
    extraParams: [],
    extraTokenClaims: /* @__PURE__ */ __name(async (ctx, token) => {
      if (token.kind === "AccessToken") {
        const users = import_Settings.default.users;
        const usersArray1 = Object.keys(users).map((username) => ({
          username,
          ...users[username]
        }));
        const account = usersArray1.find((user) => user.username === token.accountId);
        return {
          admin: account?.is_admin
        };
      } else if (token.kind === "ClientCredentials") {
        return (0, import_OidcProviderSecurity.clientCredentialsClaims)(import_Settings.default.sso.clients, token.clientId);
      }
    }, "extraTokenClaims"),
    clients: import_Settings.default.sso.clients
  });
  args.app.post("/interaction/:uid", async (req, res, next) => {
    try {
      const fields = (0, import_OidcProviderSecurity.alreadyParsedBody)(req) ?? (await new import_formidable.IncomingForm().parse(req))[0];
      const { login, password } = fields;
      const { prompt, jti, session, cid, params, grantId } = await oidc.interactionDetails(req, res);
      const client = await oidc.Client.find(params.client_id);
      switch (prompt.name) {
        case "login": {
          const users = import_Settings.default.users;
          const account = (0, import_OidcProviderSecurity.verifyInteractiveLogin)(users, login, password);
          if (!account) {
            await new Promise((resolve) => setTimeout(resolve, OAUTH_LOGIN_FAILURE_DELAY_MS));
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: "Invalid login" }));
            break;
          }
          await oidc.interactionFinished(req, res, {
            login: { accountId: account.username }
          }, { mergeWithLastSubmission: false });
          break;
        }
        case "consent": {
          let grant;
          if (grantId) {
            grant = await oidc.Grant.find(grantId);
          } else {
            grant = new oidc.Grant({
              accountId: session.accountId,
              clientId: params.client_id
            });
          }
          if (prompt.details.missingOIDCScope) {
            grant.addOIDCScope(prompt.details.missingOIDCScope.join(" "));
          }
          if (prompt.details.missingOIDCClaims) {
            grant.addOIDCClaims(prompt.details.missingOIDCClaims);
          }
          if (prompt.details.missingResourceScopes) {
            for (const [indicator, scope] of Object.entries(prompt.details.missingResourceScopes)) {
              grant.addResourceScope(indicator, scope.join(" "));
            }
          }
          const result = { consent: { grantId: await grant.save() } };
          await oidc.interactionFinished(req, res, result, {
            mergeWithLastSubmission: true
          });
          break;
        }
      }
      await next();
    } catch (err) {
      return res.writeHead(500).end(err.message);
    }
  });
  args.app.get("/interaction/:uid", async (req, res, next) => {
    try {
      const {
        uid,
        prompt,
        params,
        session
      } = await oidc.interactionDetails(req, res);
      params["state"] = uid;
      switch (prompt.name) {
        case "login": {
          res.redirect((0, import_url.format)({
            pathname: "/views/login.html",
            query: params
          }));
          break;
        }
        case "consent": {
          res.redirect((0, import_url.format)({
            pathname: "/views/consent.html",
            query: params
          }));
          break;
        }
        default:
          return res.sendFile(import_path.default.join(import_Settings.default.root, "src", "static", "oidc", "login.html"));
      }
    } catch (err) {
      return next(err);
    }
  });
  args.app.use("/views/", import_express.default.static(import_path.default.join(import_Settings.default.root, "src", "static", "oidc"), { maxAge: 1e3 * 60 * 60 * 24 }));
  oidc.on("authorization.error", (ctx, error) => {
    console.log("authorization.error", error);
  });
  oidc.on("server_error", (ctx, error) => {
    console.log("server_error", error);
  });
  oidc.on("grant.error", (ctx, error) => {
    console.log("grant.error", error);
  });
  oidc.on("introspection.error", (ctx, error) => {
    console.log("introspection.error", error);
  });
  oidc.on("revocation.error", (ctx, error) => {
    console.log("revocation.error", error);
  });
  args.app.use("/oidc", oidc.callback());
}, "expressCreateServer");
