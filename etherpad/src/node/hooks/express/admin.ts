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
var import_path = __toESM(require("path"));
var import_fs = __toESM(require("fs"));
var import_Settings = __toESM(require("ep_etherpad-lite/node/utils/Settings"));
var import_sanitizeProxyPath = require("../../utils/sanitizeProxyPath");
const ADMIN_PATH = import_path.default.join(import_Settings.default.root, "src", "templates");
const PROXY_HEADER = "x-proxy-path";
exports.expressCreateServer = (hookName, args, cb) => {
  if (!import_fs.default.existsSync(ADMIN_PATH)) {
    console.error("admin template not found, skipping admin interface. You need to rebuild it in /admin with pnpm run build-copy");
    return cb();
  }
  args.app.get("/admin/{*filename}", (req, res) => {
    let pathname = import_path.default.join(ADMIN_PATH, req.url);
    pathname = import_path.default.normalize(pathname);
    if (!pathname.startsWith(ADMIN_PATH)) {
      res.statusCode = 403;
      return res.end("Forbidden");
    }
    let ext = import_path.default.parse(pathname).ext;
    const map = {
      ".ico": "image/x-icon",
      ".html": "text/html",
      ".js": "text/javascript",
      ".json": "application/json",
      ".css": "text/css",
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".wav": "audio/wav",
      ".mp3": "audio/mpeg",
      ".svg": "image/svg+xml",
      ".pdf": "application/pdf",
      ".doc": "application/msword"
    };
    import_fs.default.exists(pathname, function(exist) {
      if (!exist) {
        res.statusCode = 200;
        pathname = ADMIN_PATH + "/admin/index.html";
        ext = import_path.default.parse(pathname).ext;
      }
      if (exist && import_fs.default.statSync(pathname).isDirectory()) {
        pathname = pathname + "/index.html";
        ext = import_path.default.parse(pathname).ext;
      }
      import_fs.default.readFile(pathname, function(err, data) {
        if (err) {
          console.error(`admin: error reading ${pathname}: ${err}`);
          res.statusCode = 500;
          res.end("Error getting the file.");
        } else {
          let dataToSend = data;
          res.setHeader("Content-type", map[ext] || "text/plain");
          if (ext === ".html" || ext === ".js" || ext === ".css") {
            const proxyPath = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
            if (proxyPath) {
              let string = data.toString();
              dataToSend = string.replaceAll("/admin", proxyPath + "/admin");
              dataToSend = dataToSend.replaceAll(
                "/socket.io",
                proxyPath + "/socket.io"
              );
            }
            res.setHeader("Vary", "x-proxy-path");
            res.setHeader("Cache-Control", "private, no-store");
          }
          res.end(dataToSend);
        }
      });
    });
  });
  args.app.get("/admin", (req, res, next) => {
    if ("/" !== req.path[req.path.length - 1]) return res.redirect("./admin/");
  });
  return cb();
};
