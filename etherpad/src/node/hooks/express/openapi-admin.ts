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
var openapi_admin_exports = {};
__export(openapi_admin_exports, {
  expressPreSession: () => expressPreSession,
  generateAdminDefinition: () => generateAdminDefinition
});
module.exports = __toCommonJS(openapi_admin_exports);
var import_Settings = __toESM(require("../../utils/Settings"));
const OPENAPI_VERSION = "3.0.2";
const generateAdminDefinition = /* @__PURE__ */ __name(() => ({
  openapi: OPENAPI_VERSION,
  info: {
    title: "Etherpad Admin API",
    description: "Authenticated administrative endpoints consumed by the Etherpad admin UI. Distinct from the public /api/{version}/* surface served by /api/openapi.json. For completeness this document also includes non-admin endpoints that are consumed by the pad UI itself (e.g. /api/version-status) since they share the same internal route registration.",
    version: (0, import_Settings.getEpVersion)()
  },
  paths: {
    "/admin-auth/": {
      post: {
        operationId: "verifyAdminAccess",
        summary: "Verify or establish an admin session",
        description: "POST with `Authorization: Basic <user:pass>` to log in as an admin (server sets a session cookie on success). POST with no auth header to verify an existing admin session cookie. The response body is always empty; the status code conveys the outcome.",
        security: [
          { basicAuth: [] },
          { sessionCookie: [] },
          {}
        ],
        responses: {
          "200": { description: "Caller is an authenticated admin." },
          "401": { description: "No authentication presented and no admin session exists." },
          "403": { description: "Authenticated, but the user is not an admin." }
        }
      }
    },
    "/admin-auth/socket-token": {
      get: {
        operationId: "getAdminSocketToken",
        summary: "Get the token for the admin socket.io handshake",
        description: "Returns a token bound to the caller's admin session. The admin UI passes it as `auth.adminSocketToken` when connecting to the /settings and /pluginfw/installer socket.io namespaces.",
        security: [
          { sessionCookie: [] }
        ],
        responses: {
          "200": {
            description: "Caller is an authenticated admin.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { token: { type: "string" } },
                  required: ["token"]
                }
              }
            }
          },
          "401": { description: "No authentication presented and no admin session exists." },
          "403": { description: "Authenticated, but the user is not an admin." }
        }
      }
    },
    "/api/version-status": {
      get: {
        operationId: "getVersionStatus",
        summary: "Outdated-version notice signal for the pad UI",
        description: "Returns a non-null `outdated` value only to the first author of the supplied pad, and only when the running server is at least one minor version behind the latest published release. Result is cached per (padId, authorId) for 60 s.",
        parameters: [
          {
            name: "padId",
            in: "query",
            required: false,
            schema: { type: "string" },
            description: "Pad whose first-author membership is being checked. Omitted padId always yields a null result."
          }
        ],
        responses: {
          "200": {
            description: "Outdated-notice signal.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["outdated", "isFirstAuthor"],
                  properties: {
                    outdated: { type: "string", enum: ["minor"], nullable: true },
                    isFirstAuthor: { type: "boolean" }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/admin/update/status": {
      get: {
        operationId: "getUpdateStatus",
        summary: "Fetch updater status for the admin UI banner and update page",
        description: "Returns the cached update state (current version, latest known release, install method, tier, policy verdict, execution state, lastResult, and lockHeld). Open by default; gated to authenticated admin sessions when updates.requireAdminForStatus=true in settings.",
        security: [
          { sessionCookie: [] },
          {}
        ],
        responses: {
          "200": {
            description: "Update status payload.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UpdateStatus" }
              }
            }
          },
          "401": {
            description: "requireAdminForStatus is set and no admin session exists."
          },
          "403": {
            description: "requireAdminForStatus is set and the session user is not an admin."
          }
        }
      }
    }
  },
  components: {
    schemas: {
      ReleaseInfo: {
        type: "object",
        required: ["version", "tag", "body", "publishedAt", "prerelease", "htmlUrl"],
        properties: {
          version: { type: "string", description: 'Semver string without leading "v".' },
          tag: { type: "string", description: 'Original GitHub tag_name (e.g. "v2.7.2").' },
          body: { type: "string", description: "Markdown body of the release." },
          publishedAt: { type: "string", format: "date-time" },
          prerelease: { type: "boolean" },
          htmlUrl: { type: "string", format: "uri" }
        }
      },
      PolicyResult: {
        type: "object",
        required: ["canNotify", "canManual", "canAuto", "canAutonomous", "reason"],
        properties: {
          canNotify: { type: "boolean" },
          canManual: { type: "boolean" },
          canAuto: { type: "boolean" },
          canAutonomous: { type: "boolean" },
          reason: { type: "string" }
        }
      },
      UpdateStatus: {
        type: "object",
        required: ["currentVersion", "installMethod", "tier"],
        properties: {
          currentVersion: { type: "string" },
          latest: {
            allOf: [{ $ref: "#/components/schemas/ReleaseInfo" }],
            nullable: true
          },
          lastCheckAt: { type: "string", format: "date-time", nullable: true },
          installMethod: {
            type: "string",
            enum: ["auto", "git", "docker", "npm", "managed"]
          },
          tier: {
            type: "string",
            enum: ["off", "notify", "manual", "auto", "autonomous"]
          },
          policy: {
            allOf: [{ $ref: "#/components/schemas/PolicyResult" }],
            nullable: true
          }
        }
      }
    },
    securitySchemes: {
      basicAuth: {
        type: "http",
        scheme: "basic"
      },
      sessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: "express_sid"
      }
    }
  }
}), "generateAdminDefinition");
exports.generateAdminDefinition = generateAdminDefinition;
const expressPreSession = /* @__PURE__ */ __name(async (_hookName, { app }) => {
  app.get("/admin/openapi.json", (_req, res) => {
    if (!import_Settings.default.adminOpenAPI?.enabled) {
      return res.status(404).type("application/json").send({ error: "Not Found" });
    }
    res.header("Access-Control-Allow-Origin", "*");
    res.json(generateAdminDefinition());
  });
}, "expressPreSession");
exports.expressPreSession = expressPreSession;
