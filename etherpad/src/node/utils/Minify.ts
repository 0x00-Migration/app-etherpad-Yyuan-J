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
var Minify_exports = {};
__export(Minify_exports, {
  minify: () => minify,
  requestURIs: () => requestURIs,
  shutdown: () => shutdown
});
module.exports = __toCommonJS(Minify_exports);
var import_mime_types = __toESM(require("mime-types"));
var import_log4js = __toESM(require("log4js"));
var import_MinifyWorker = require("./MinifyWorker");
var import_Settings = __toESM(require("./Settings"));
var import_fs = require("fs");
var import_node_path = __toESM(require("node:path"));
var import_sanitizePathname = __toESM(require("./sanitizePathname"));
const plugins = require("../../static/js/pluginfw/plugin_defs");
const logger = import_log4js.default.getLogger("Minify");
const ROOT_DIR = import_node_path.default.join(import_Settings.default.root, "src/static/");
const LIBRARY_WHITELIST = [
  "async",
  "js-cookie",
  "split-grid",
  "tinycon",
  "underscore"
];
const requestURI = /* @__PURE__ */ __name(async (url, method, headers) => {
  const parsedUrl = new URL(url);
  let status = 500;
  const content = [];
  const mockRequest = {
    url,
    method,
    params: { filename: (parsedUrl.pathname + parsedUrl.search).replace(/^\/static\//, "") },
    headers
  };
  let mockResponse;
  const p = new Promise((resolve) => {
    mockResponse = {
      writeHead: /* @__PURE__ */ __name((_status, _headers) => {
        status = _status;
        for (const header in _headers) {
          if (Object.prototype.hasOwnProperty.call(_headers, header)) {
            headers[header] = _headers[header];
          }
        }
      }, "writeHead"),
      setHeader: /* @__PURE__ */ __name((header, value) => {
        headers[header.toLowerCase()] = value.toString();
      }, "setHeader"),
      header: /* @__PURE__ */ __name((header, value) => {
        headers[header.toLowerCase()] = value.toString();
      }, "header"),
      write: /* @__PURE__ */ __name((_content) => {
        _content && content.push(_content);
      }, "write"),
      end: /* @__PURE__ */ __name((_content) => {
        _content && content.push(_content);
        resolve([status, headers, content.join("")]);
      }, "end")
    };
  });
  await _minify(mockRequest, mockResponse);
  return await p;
}, "requestURI");
const _requestURIs = /* @__PURE__ */ __name((locations, method, headers, callback) => {
  Promise.all(locations.map(async (loc) => {
    try {
      return await requestURI(loc, method, headers);
    } catch (err) {
      logger.debug(`requestURI(${JSON.stringify(loc)}, ${JSON.stringify(method)}, ${JSON.stringify(headers)}) failed: ${err.stack || err}`);
      return [500, headers, ""];
    }
  })).then((responses) => {
    const statuss = responses.map((x) => x[0]);
    const headerss = responses.map((x) => x[1]);
    const contentss = responses.map((x) => x[2]);
    callback(statuss, headerss, contentss);
  });
}, "_requestURIs");
const compatPaths = {
  "js/browser.js": "js/vendors/browser.js",
  "js/farbtastic.js": "js/vendors/farbtastic.js",
  "js/gritter.js": "js/vendors/gritter.js",
  "js/html10n.js": "js/vendors/html10n.js",
  "js/jquery.js": "js/vendors/jquery.js",
  "js/nice-select.js": "js/vendors/nice-select.js"
};
const _minify = /* @__PURE__ */ __name(async (req, res) => {
  let filename = req.params.filename.join("/");
  try {
    filename = (0, import_sanitizePathname.default)(filename);
  } catch (err) {
    logger.error(`sanitization of pathname "${filename}" failed: ${err.stack || err}`);
    res.writeHead(404, {});
    res.end();
    return;
  }
  const newLocation = compatPaths[filename.replace(/^plugins\/ep_etherpad-lite\/static\//, "")];
  if (newLocation != null) {
    logger.warn(`request for deprecated path "${filename}", replacing with "${newLocation}"`);
    filename = newLocation;
  }
  let baseDir = ROOT_DIR;
  const match = filename.match(/^plugins\/([^/]+)(\/(?:(static\/.*)|.*))?$/);
  if (match) {
    const library = match[1];
    const libraryPath = match[2] || "";
    if (plugins.plugins[library] && match[3]) {
      const plugin = plugins.plugins[library];
      const pluginPath = plugin.package.realPath;
      filename = import_node_path.default.join(pluginPath, libraryPath);
      baseDir = import_node_path.default.join(pluginPath, "static");
      if (import_node_path.default.sep === "\\") filename = filename.replace(/\\/g, "/");
    } else if (LIBRARY_WHITELIST.indexOf(library) !== -1) {
      filename = import_node_path.default.join("../node_modules/", library, libraryPath);
      baseDir = import_node_path.default.join(ROOT_DIR, "../node_modules/", library);
    }
  }
  const [, testf] = /^plugins\/ep_etherpad-lite\/(tests\/frontend\/.*)/.exec(filename) || [];
  if (testf != null) {
    filename = `../${testf}`;
    baseDir = import_node_path.default.join(ROOT_DIR, "../tests/frontend");
  }
  if (!(0, import_sanitizePathname.isPathInside)(baseDir, import_node_path.default.resolve(ROOT_DIR, filename))) {
    logger.error(`refusing to serve "${filename}": resolves outside of "${baseDir}"`);
    res.writeHead(404, {});
    res.end();
    return;
  }
  const contentType = import_mime_types.default.lookup(filename);
  const [date, exists] = await statFile(filename, 3);
  if (date) {
    date.setMilliseconds(0);
    res.setHeader("last-modified", date.toUTCString());
    res.setHeader("date", (/* @__PURE__ */ new Date()).toUTCString());
    if (import_Settings.default.maxAge !== void 0) {
      const expiresDate = new Date(Date.now() + import_Settings.default.maxAge * 1e3);
      res.setHeader("expires", expiresDate.toUTCString());
      res.setHeader("cache-control", `max-age=${import_Settings.default.maxAge}`);
    }
  }
  if (!exists) {
    res.writeHead(404, {});
    res.end();
  } else if (new Date(req.headers["if-modified-since"]) >= date) {
    res.writeHead(304, {});
    res.end();
  } else if (req.method === "HEAD") {
    res.header("Content-Type", contentType);
    res.writeHead(200, {});
    res.end();
  } else if (req.method === "GET") {
    const content = await getFileCompressed(filename, contentType);
    res.header("Content-Type", contentType);
    res.writeHead(200, {});
    res.write(content);
    res.end();
  } else {
    res.writeHead(405, { allow: "HEAD, GET" });
    res.end();
  }
}, "_minify");
const statFile = /* @__PURE__ */ __name(async (filename, dirStatLimit) => {
  if (typeof dirStatLimit === "undefined") {
    dirStatLimit = 3;
  }
  if (dirStatLimit < 1 || filename === "" || filename === "/") {
    return [null, false];
  } else {
    let stats;
    try {
      stats = await import_fs.promises.stat(import_node_path.default.resolve(ROOT_DIR, filename));
    } catch (err) {
      if (["ENOENT", "ENOTDIR"].includes(err.code)) {
        const [date] = await statFile(import_node_path.default.dirname(filename), dirStatLimit - 1);
        return [date, false];
      }
      throw err;
    }
    return [stats.mtime, stats.isFile()];
  }
}, "statFile");
let contentCache = /* @__PURE__ */ new Map();
const getFileCompressed = /* @__PURE__ */ __name(async (filename, contentType) => {
  if (contentCache.has(filename)) {
    return contentCache.get(filename);
  }
  let content = await getFile(filename);
  if (!content || !import_Settings.default.minify) {
    return content;
  } else if (contentType === "application/javascript") {
    return await new Promise(async (resolve) => {
      try {
        logger.info("Compress JS file %s.", filename);
        content = content.toString();
        try {
          let compressResult;
          compressResult = await (0, import_MinifyWorker.compressJS)(content);
          content = compressResult.code.toString();
        } catch (error) {
          console.error(`Error compressing JS (${filename}) using esbuild`, error);
        }
      } catch (error) {
        console.error(`getFile() returned an error in getFileCompressed(${filename}, ${contentType}): ${error}`);
      }
      contentCache.set(filename, content);
      resolve(content);
    });
  } else if (contentType === "text/css") {
    return await new Promise(async (resolve) => {
      try {
        logger.info("Compress CSS file %s.", filename);
        try {
          content = await (0, import_MinifyWorker.compressCSS)(import_node_path.default.resolve(ROOT_DIR, filename));
        } catch (error) {
          console.error(`CleanCSS.minify() returned an error on ${filename}: ${error}`);
        }
        contentCache.set(filename, content);
        resolve(content);
      } catch (e) {
        console.error(`getFile() returned an error in getFileCompressed(${filename}, ${contentType}): ${e}`);
      }
    });
  } else {
    contentCache.set(filename, content);
    return content;
  }
}, "getFileCompressed");
const getFile = /* @__PURE__ */ __name(async (filename) => {
  return await import_fs.promises.readFile(import_node_path.default.resolve(ROOT_DIR, filename));
}, "getFile");
const minify = /* @__PURE__ */ __name((req, res, next) => _minify(req, res).catch((err) => next(err || new Error(err))), "minify");
const requestURIs = _requestURIs;
const shutdown = /* @__PURE__ */ __name(async (hookName, context) => {
  contentCache = /* @__PURE__ */ new Map();
}, "shutdown");
