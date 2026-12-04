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
var import_Settings = __toESM(require("../../utils/Settings"));
var import_sanitizeOrigin = require("../../utils/sanitizeOrigin");
var import_log4js = __toESM(require("log4js"));
const OpenAPIBackend = require("openapi-backend").default;
const IncomingForm = require("formidable").IncomingForm;
const cloneDeep = require("lodash.clonedeep");
const createHTTPError = require("http-errors");
const apiHandler = require("../../handler/APIHandler");
const logger = import_log4js.default.getLogger("API");
const OPENAPI_VERSION = "3.0.2";
const info = {
  title: "Etherpad API",
  description: "Etherpad is a real-time collaborative editor scalable to thousands of simultaneous real time users. It provides full data export capabilities, and runs on your server, under your control.",
  termsOfService: "https://etherpad.org/",
  contact: {
    name: "The Etherpad Foundation",
    url: "https://etherpad.org/",
    email: "support@example.com"
  },
  license: {
    name: "Apache 2.0",
    url: "https://www.apache.org/licenses/LICENSE-2.0.html"
  },
  version: apiHandler.latestApiVersion
};
const APIPathStyle = {
  FLAT: "api",
  // flat paths e.g. /api/createGroup
  REST: "rest"
  // restful paths e.g. /rest/group/create
};
const resources = {
  // Group
  group: {
    create: {
      operationId: "createGroup",
      summary: "creates a new group",
      responseSchema: { groupID: { type: "string" } }
    },
    createIfNotExistsFor: {
      operationId: "createGroupIfNotExistsFor",
      summary: "this functions helps you to map your application group ids to Etherpad group ids",
      responseSchema: { groupID: { type: "string" } }
    },
    delete: {
      operationId: "deleteGroup",
      summary: "deletes a group"
    },
    listPads: {
      operationId: "listPads",
      summary: "returns all pads of this group",
      responseSchema: { padIDs: { type: "array", items: { type: "string" } } }
    },
    createPad: {
      operationId: "createGroupPad",
      summary: "creates a new pad in this group"
    },
    listSessions: {
      operationId: "listSessionsOfGroup",
      summary: "returns all sessions of a group",
      responseSchema: {
        sessions: { type: "array", items: { $ref: "#/components/schemas/SessionInfo" } }
      }
    },
    list: {
      operationId: "listAllGroups",
      summary: "returns the IDs of all groups on this server",
      responseSchema: { groupIDs: { type: "array", items: { type: "string" } } }
    }
  },
  // Author
  author: {
    create: {
      operationId: "createAuthor",
      summary: "creates a new author",
      responseSchema: { authorID: { type: "string" } }
    },
    createIfNotExistsFor: {
      operationId: "createAuthorIfNotExistsFor",
      summary: "this functions helps you to map your application author ids to Etherpad author ids",
      responseSchema: { authorID: { type: "string" } }
    },
    listPads: {
      operationId: "listPadsOfAuthor",
      summary: "returns an array of all pads this author contributed to",
      responseSchema: { padIDs: { type: "array", items: { type: "string" } } }
    },
    listSessions: {
      operationId: "listSessionsOfAuthor",
      summary: "returns all sessions of an author",
      responseSchema: {
        sessions: { type: "array", items: { $ref: "#/components/schemas/SessionInfo" } }
      }
    },
    // We need an operation that return a UserInfo so it can be picked up by the codegen :(
    getName: {
      operationId: "getAuthorName",
      summary: "Returns the Author Name of the author",
      responseSchema: { info: { $ref: "#/components/schemas/UserInfo" } }
    },
    anonymize: {
      operationId: "anonymizeAuthor",
      summary: "anonymizes an author across all their edits"
    }
  },
  // Session
  session: {
    create: {
      operationId: "createSession",
      summary: "creates a new session. validUntil is an unix timestamp in seconds",
      responseSchema: { sessionID: { type: "string" } }
    },
    delete: {
      operationId: "deleteSession",
      summary: "deletes a session"
    },
    // We need an operation that returns a SessionInfo so it can be picked up by the codegen :(
    info: {
      operationId: "getSessionInfo",
      summary: "returns information about a session",
      responseSchema: { info: { $ref: "#/components/schemas/SessionInfo" } }
    }
  },
  // Pad
  pad: {
    listAll: {
      operationId: "listAllPads",
      summary: "list all the pads",
      responseSchema: { padIDs: { type: "array", items: { type: "string" } } }
    },
    createDiffHTML: {
      operationId: "createDiffHTML",
      summary: "returns an HTML diff between two revisions of a pad",
      responseSchema: {}
    },
    create: {
      operationId: "createPad",
      summary: "creates a new (non-group) pad",
      description: "creates a new (non-group) pad. Note that if you need to create a group Pad, you should call createGroupPad"
    },
    getText: {
      operationId: "getText",
      summary: "returns the text of a pad",
      responseSchema: { text: { type: "string" } }
    },
    setText: {
      operationId: "setText",
      summary: "sets the text of a pad"
    },
    getHTML: {
      operationId: "getHTML",
      summary: "returns the text of a pad formatted as HTML",
      responseSchema: { html: { type: "string" } }
    },
    setHTML: {
      operationId: "setHTML",
      summary: "sets the text of a pad with HTML"
    },
    getRevisionsCount: {
      operationId: "getRevisionsCount",
      summary: "returns the number of revisions of this pad",
      responseSchema: { revisions: { type: "integer" } }
    },
    getLastEdited: {
      operationId: "getLastEdited",
      summary: "returns the timestamp of the last revision of the pad",
      responseSchema: { lastEdited: { type: "integer" } }
    },
    delete: {
      operationId: "deletePad",
      summary: "deletes a pad"
    },
    getReadOnlyID: {
      operationId: "getReadOnlyID",
      summary: "returns the read only link of a pad",
      responseSchema: { readOnlyID: { type: "string" } }
    },
    setPublicStatus: {
      operationId: "setPublicStatus",
      summary: "sets a boolean for the public status of a pad"
    },
    getPublicStatus: {
      operationId: "getPublicStatus",
      summary: "return true of false",
      responseSchema: { publicStatus: { type: "boolean" } }
    },
    authors: {
      operationId: "listAuthorsOfPad",
      summary: "returns an array of authors who contributed to this pad",
      responseSchema: { authorIDs: { type: "array", items: { type: "string" } } }
    },
    usersCount: {
      operationId: "padUsersCount",
      summary: "returns the number of user that are currently editing this pad",
      responseSchema: { padUsersCount: { type: "integer" } }
    },
    users: {
      operationId: "padUsers",
      summary: "returns the list of users that are currently editing this pad",
      responseSchema: { padUsers: { type: "array", items: { $ref: "#/components/schemas/UserInfo" } } }
    },
    sendClientsMessage: {
      operationId: "sendClientsMessage",
      summary: "sends a custom message of type msg to the pad"
    },
    checkToken: {
      operationId: "checkToken",
      summary: "returns ok when the current API token is valid",
      tags: ["server"]
    },
    getChatHistory: {
      operationId: "getChatHistory",
      summary: "returns the chat history",
      tags: ["chat"],
      responseSchema: { messages: { type: "array", items: { $ref: "#/components/schemas/Message" } } }
    },
    // We need an operation that returns a Message so it can be picked up by the codegen :(
    getChatHead: {
      operationId: "getChatHead",
      summary: "returns the chatHead (chat-message) of the pad",
      tags: ["chat"],
      responseSchema: { chatHead: { $ref: "#/components/schemas/Message" } }
    },
    appendChatMessage: {
      operationId: "appendChatMessage",
      summary: "appends a chat message",
      tags: ["chat"]
    },
    getAttributePool: {
      operationId: "getAttributePool",
      summary: "returns the attribute pool of a pad"
    },
    getRevisionChangeset: {
      operationId: "getRevisionChangeset",
      summary: "returns the changeset at a given revision of a pad"
    },
    copyPad: {
      operationId: "copyPad",
      summary: "copies a pad with full history and chat"
    },
    movePad: {
      operationId: "movePad",
      summary: "moves a pad \u2014 copy then delete the original"
    },
    getPadID: {
      operationId: "getPadID",
      summary: "returns the read-write pad ID for a given read-only pad ID"
    },
    getSavedRevisionsCount: {
      operationId: "getSavedRevisionsCount",
      summary: "returns the number of saved revisions of a pad"
    },
    listSavedRevisions: {
      operationId: "listSavedRevisions",
      summary: "returns the list of saved revisions of a pad"
    },
    saveRevision: {
      operationId: "saveRevision",
      summary: "saves a revision of a pad"
    },
    restoreRevision: {
      operationId: "restoreRevision",
      summary: "restores a pad to a specific revision"
    },
    appendText: {
      operationId: "appendText",
      summary: "appends text to a pad"
    },
    copyPadWithoutHistory: {
      operationId: "copyPadWithoutHistory",
      summary: "copies a pad without history or chat"
    },
    compactPad: {
      operationId: "compactPad",
      summary: "compacts a pad's revision history, keeping recent revisions only"
    }
  },
  // Server
  server: {
    getStats: {
      operationId: "getStats",
      summary: "returns server-wide statistics"
    }
  }
};
const defaultResponses = {
  Success: {
    description: "ok (code 0)",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            code: {
              type: "integer",
              example: 0
            },
            message: {
              type: "string",
              example: "ok"
            },
            data: {
              type: "object",
              example: null
            }
          }
        }
      }
    }
  },
  ApiError: {
    description: "generic api error (code 1)",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            code: {
              type: "integer",
              example: 1
            },
            message: {
              type: "string",
              example: "error message"
            },
            data: {
              type: "object",
              example: null
            }
          }
        }
      }
    }
  },
  InternalError: {
    description: "internal api error (code 2)",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            code: {
              type: "integer",
              example: 2
            },
            message: {
              type: "string",
              example: "internal error"
            },
            data: {
              type: "object",
              example: null
            }
          }
        }
      }
    }
  },
  NotFound: {
    description: "no such function (code 4)",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            code: {
              type: "integer",
              example: 3
            },
            message: {
              type: "string",
              example: "no such function"
            },
            data: {
              type: "object",
              example: null
            }
          }
        }
      }
    }
  },
  Unauthorized: {
    description: "no or wrong API key (code 4)",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            code: {
              type: "integer",
              example: 4
            },
            message: {
              type: "string",
              example: "no or wrong API key"
            },
            data: {
              type: "object",
              example: null
            }
          }
        }
      }
    }
  }
};
const defaultResponseRefs = {
  200: {
    $ref: "#/components/responses/Success"
  },
  400: {
    $ref: "#/components/responses/ApiError"
  },
  401: {
    $ref: "#/components/responses/Unauthorized"
  },
  500: {
    $ref: "#/components/responses/InternalError"
  }
};
const operations = {};
for (const [resource, actions] of Object.entries(resources)) {
  for (const [action, spec] of Object.entries(actions)) {
    const { operationId, responseSchema, tags: customTags, ...operation } = spec;
    const responses = { ...defaultResponseRefs };
    if (responseSchema) {
      responses[200] = cloneDeep(defaultResponses.Success);
      responses[200].content["application/json"].schema.properties.data = {
        type: "object",
        properties: responseSchema
      };
    }
    operations[operationId] = {
      operationId,
      ...operation,
      responses,
      tags: customTags || [resource],
      _restPath: `/${resource}/${action}`
    };
  }
}
const generateDefinitionForVersion = /* @__PURE__ */ __name((version, style = APIPathStyle.FLAT, { public: isPublic = false } = {}) => {
  const definition = {
    openapi: OPENAPI_VERSION,
    info,
    tags: [
      { name: "pad", description: "Pad lifecycle, content, revisions, attributes" },
      { name: "author", description: "Authors and authorship" },
      { name: "session", description: "Group sessions" },
      { name: "group", description: "Groups (multi-tenant pads)" },
      { name: "chat", description: "In-pad chat history" },
      { name: "server", description: "Server-level operations (stats, token check)" }
    ],
    paths: {},
    components: {
      parameters: {},
      schemas: {
        SessionInfo: {
          type: "object",
          properties: {
            id: {
              type: "string"
            },
            authorID: {
              type: "string"
            },
            groupID: {
              type: "string"
            },
            validUntil: {
              type: "integer"
            }
          }
        },
        UserInfo: {
          type: "object",
          properties: {
            id: {
              type: "string"
            },
            colorId: {
              type: "string"
            },
            name: {
              type: "string"
            },
            timestamp: {
              type: "integer"
            }
          }
        },
        Message: {
          type: "object",
          properties: {
            text: {
              type: "string"
            },
            userId: {
              type: "string"
            },
            userName: {
              type: "string"
            },
            time: {
              type: "integer"
            }
          }
        }
      },
      responses: {
        ...defaultResponses
      },
      securitySchemes: {}
    },
    security: []
  };
  if (import_Settings.default.authenticationMethod === "apikey") {
    definition.components.securitySchemes.apiKey = {
      type: "apiKey",
      name: "apikey",
      in: "query"
    };
    definition.components.securitySchemes.apiKeyAlias = {
      type: "apiKey",
      name: "api_key",
      in: "query"
    };
    definition.components.securitySchemes.apiKeyHeader = {
      type: "apiKey",
      name: "apikey",
      in: "header"
    };
    definition.security = [
      { apiKey: [] },
      { apiKeyAlias: [] },
      { apiKeyHeader: [] }
    ];
  } else {
    definition.components.securitySchemes.openid = {
      type: "oauth2",
      flows: {
        authorizationCode: {
          authorizationUrl: import_Settings.default.sso.issuer + "/oidc/auth",
          tokenUrl: import_Settings.default.sso.issuer + "/oidc/token",
          scopes: {
            openid: "openid",
            profile: "profile",
            email: "email",
            admin: "admin"
          }
        }
      }
    };
    definition.security = [{ openid: [] }];
  }
  for (const funcName of Object.keys(apiHandler.version[version])) {
    let operation = {};
    if (operations[funcName]) {
      operation = { ...operations[funcName] };
    } else {
      operation = {
        operationId: funcName,
        responses: defaultResponseRefs
      };
    }
    operation.parameters = operation.parameters || [];
    for (const paramName of apiHandler.version[version][funcName]) {
      operation.parameters.push({ $ref: `#/components/parameters/${paramName}` });
      if (!definition.components.parameters[paramName]) {
        definition.components.parameters[paramName] = {
          name: paramName,
          in: "query",
          schema: {
            type: "string"
          }
        };
      }
    }
    let path = `/${operation.operationId}`;
    if (style === APIPathStyle.REST && operation._restPath) {
      path = operation._restPath;
    }
    delete operation._restPath;
    if (isPublic) {
      definition.paths[path] = {
        post: {
          ...operation,
          operationId: `${operation.operationId}UsingPOST`
        }
      };
    } else {
      definition.paths[path] = {
        get: {
          ...operation,
          operationId: `${operation.operationId}UsingGET`
        },
        post: {
          ...operation,
          operationId: `${operation.operationId}UsingPOST`
        }
      };
    }
  }
  return definition;
}, "generateDefinitionForVersion");
exports.expressPreSession = async (hookName, { app }) => {
  for (const version of Object.keys(apiHandler.version)) {
    for (const style of [APIPathStyle.FLAT, APIPathStyle.REST]) {
      const apiRoot = getApiRootForVersion(version, style);
      const definition = generateDefinitionForVersion(version, style);
      app.get(`${apiRoot}/openapi.json`, (req, res) => {
        res.header("Access-Control-Allow-Origin", "*");
        const liveDefinition = generateDefinitionForVersion(version, style, { public: true });
        res.json({ ...liveDefinition, servers: [generateServerForApiVersion(apiRoot, req)] });
      });
      const isLatestAPIVersion = version === apiHandler.latestApiVersion;
      if (isLatestAPIVersion) {
        app.get(`/${style}/openapi.json`, (req, res) => {
          res.header("Access-Control-Allow-Origin", "*");
          const liveDefinition = generateDefinitionForVersion(version, style, { public: true });
          res.json({ ...liveDefinition, servers: [generateServerForApiVersion(apiRoot, req)] });
        });
      }
      const api = new OpenAPIBackend({
        definition,
        validate: false,
        // for a small optimisation, we can run the quick startup for older
        // API versions since they are subsets of the latest api definition
        quick: !isLatestAPIVersion
      });
      api.register({
        notFound: /* @__PURE__ */ __name(() => {
          throw new createHTTPError.NotFound("no such function");
        }, "notFound"),
        notImplemented: /* @__PURE__ */ __name(() => {
          throw new createHTTPError.NotImplemented("function not implemented");
        }, "notImplemented")
      });
      for (const funcName of Object.keys(apiHandler.version[version])) {
        const handler = /* @__PURE__ */ __name(async (c, req, res) => {
          const { headers, params, query } = c.request;
          let formData = {};
          if ((c.request.method || "").toLowerCase() === "post") {
            if (req.body && typeof req.body === "object") {
              formData = req.body;
            } else {
              const form = new IncomingForm();
              formData = (await form.parse(req))[0];
              for (const k of Object.keys(formData)) {
                if (formData[k] instanceof Array) {
                  formData[k] = formData[k][0];
                }
              }
            }
          }
          const fields = Object.assign({}, params, query, formData);
          if (headers.authorization) {
            fields.authorization = fields.authorization || headers.authorization;
          }
          if (logger.isDebugEnabled()) {
            logger.debug(`REQUEST, v${version}:${funcName}, ${JSON.stringify(fields)}`);
          }
          let data;
          try {
            data = await apiHandler.handle(version, funcName, fields, req, res);
          } catch (err) {
            const errCaused = err;
            if (createHTTPError.isHttpError(err)) {
              throw err;
            } else if (errCaused.name === "apierror") {
              throw new createHTTPError.BadRequest(errCaused.message);
            } else {
              logger.error(errCaused.stack || errCaused.toString());
              throw new createHTTPError.InternalError("internal error");
            }
          }
          const response = { code: 0, message: "ok", data: data || null };
          if (logger.isDebugEnabled()) {
            logger.debug(`RESPONSE, ${funcName}, ${JSON.stringify(response)}`);
          }
          return response;
        }, "handler");
        api.register(`${funcName}UsingGET`, handler);
        api.register(`${funcName}UsingPOST`, handler);
      }
      await api.init();
      app.use(apiRoot, async (req, res) => {
        let response = null;
        try {
          if (style === APIPathStyle.REST) {
            res.header("Access-Control-Allow-Origin", "*");
          }
          response = await api.handleRequest(req, req, res);
        } catch (err) {
          const errCaused = err;
          res.statusCode = errCaused.statusCode || 500;
          switch (res.statusCode) {
            case 403:
              response = { code: 4, message: errCaused.message, data: null };
              break;
            case 401:
              response = { code: 4, message: errCaused.message, data: null };
              break;
            case 404:
              response = { code: 3, message: errCaused.message, data: null };
              break;
            case 500:
              response = { code: 2, message: errCaused.message, data: null };
              break;
            case 400:
              res.statusCode = 200;
              response = { code: 1, message: errCaused.message, data: null };
              break;
            default:
              response = { code: 1, message: errCaused.message, data: null };
              break;
          }
        }
        return res.send(response);
      });
    }
  }
};
const getApiRootForVersion = /* @__PURE__ */ __name((version, style = APIPathStyle.FLAT) => `/${style}/${version}`, "getApiRootForVersion");
const generateServerForApiVersion = /* @__PURE__ */ __name((apiRoot, req) => {
  const publicURL = (0, import_sanitizeOrigin.sanitizePublicURL)(import_Settings.default.publicURL);
  if (publicURL) return { url: `${publicURL}${apiRoot}` };
  const proto = req.protocol === "https" ? "https" : "http";
  const host = (0, import_sanitizeOrigin.sanitizeHost)(req.get && req.get("host")) || "localhost";
  return { url: `${proto}://${host}${apiRoot}` };
}, "generateServerForApiVersion");
exports.generateDefinitionForVersion = generateDefinitionForVersion;
exports.APIPathStyle = APIPathStyle;
exports.generateServerForApiVersion = generateServerForApiVersion;
