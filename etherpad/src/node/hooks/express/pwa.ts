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
var import_sanitizeProxyPath = require("../../utils/sanitizeProxyPath");
const buildManifest = /* @__PURE__ */ __name((proxyPath) => ({
  name: import_Settings.default.title || "Etherpad",
  short_name: import_Settings.default.title,
  description: "A collaborative online editor",
  icons: [
    {
      "src": `${proxyPath}/static/skins/colibris/images/fond.jpg`,
      "sizes": "512x512",
      "type": "image/png"
    },
    {
      "src": `${proxyPath}/favicon.ico`,
      "sizes": "64x64 32x32 24x24 16x16",
      type: "image/png"
    }
  ],
  start_url: `${proxyPath}/`,
  display: "fullscreen",
  theme_color: "#0f775b",
  background_color: "#0f775b"
}), "buildManifest");
exports.expressCreateServer = (hookName, args, cb) => {
  args.app.get("/manifest.json", (req, res) => {
    const proxyPath = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
    if (proxyPath) {
      res.setHeader("Vary", "x-proxy-path, x-forwarded-prefix, x-ingress-path");
      res.setHeader("Cache-Control", "private, no-store");
    }
    res.json(buildManifest(proxyPath));
  });
  return cb();
};
