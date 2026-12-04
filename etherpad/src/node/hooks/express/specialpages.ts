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
var import_node_path = __toESM(require("node:path"));
var import_node_fs = __toESM(require("node:fs"));
var import_Settings = __toESM(require("../../utils/Settings"));
var import_ensureAuthorTokenCookie = require("../../utils/ensureAuthorTokenCookie");
var import_node_util = __toESM(require("node:util"));
var import_socialMeta = require("../../utils/socialMeta");
var import_esbuild = require("esbuild");
var import_prometheus = __toESM(require("../../prometheus"));
var import_sanitizeProxyPath = require("../../utils/sanitizeProxyPath");
const eejs = require("../../eejs");
const fsp = import_node_fs.default.promises;
const toolbar = require("../../utils/toolbar");
const hooks = require("../../../static/js/pluginfw/hooks");
const webaccess = require("./webaccess");
const plugins = require("../../../static/js/pluginfw/plugin_defs");
const i18n = require("../i18n");
let ioI = null;
const varyOnProxyPath = /* @__PURE__ */ __name((res) => {
  res.vary("x-proxy-path");
  if (import_Settings.default.trustProxy) res.vary(["x-forwarded-prefix", "x-ingress-path"]);
}, "varyOnProxyPath");
exports.socketio = (hookName, { io }) => {
  ioI = io;
};
exports.expressPreSession = async (hookName, { app }) => {
  app.get("/health", (req, res) => {
    res.set("Content-Type", "application/health+json");
    res.json({
      status: "pass",
      releaseId: (0, import_Settings.getEpVersion)()
    });
  });
  if (import_Settings.default.enableMetrics) {
    app.get("/stats", (req, res) => {
      res.json(require("../../stats").toJSON());
    });
    app.get("/stats/prometheus", async (req, res) => {
      const metrics = await (0, import_prometheus.default)();
      res.setHeader("Content-Type", metrics.contentType);
      res.send(await metrics.metrics());
    });
  }
  app.get("/javascript", (req, res) => {
    res.send(eejs.require("ep_etherpad-lite/templates/javascript.html", { req }));
  });
  app.get("/robots.txt", (req, res) => {
    if (!import_Settings.default.skinName) {
      return res.sendFile(import_node_path.default.join(import_Settings.default.root, "src", "static", "robots.txt"));
    }
    let filePath = import_node_path.default.join(import_Settings.default.root, "src", "static", "skins", import_Settings.default.skinName, "robots.txt");
    res.sendFile(filePath, (err) => {
      if (err) {
        filePath = import_node_path.default.join(import_Settings.default.root, "src", "static", "robots.txt");
        res.sendFile(filePath);
      }
    });
  });
  app.get("/favicon.ico", (req, res, next) => {
    (async () => {
      if (import_Settings.default.favicon && import_Settings.default.favicon.startsWith("http")) {
        res.redirect(import_Settings.default.favicon);
        res.send();
        return;
      }
      const fns = [
        ...import_Settings.default.favicon ? [import_node_path.default.resolve(import_Settings.default.root, import_Settings.default.favicon)] : [],
        import_Settings.default.skinName && import_node_path.default.join(import_Settings.default.root, "src", "static", "skins", import_Settings.default.skinName, "favicon.ico"),
        import_node_path.default.join(import_Settings.default.root, "src", "static", "favicon.ico")
      ].filter((f) => f != null);
      for (const fn of fns) {
        try {
          await fsp.access(fn, import_node_fs.default.constants.R_OK);
        } catch (err) {
          continue;
        }
        res.setHeader("Cache-Control", `public, max-age=${import_Settings.default.maxAge}`);
        await import_node_util.default.promisify(res.sendFile.bind(res))(fn);
        return;
      }
      next();
    })().catch((err) => next(err || new Error(err)));
  });
};
const convertTypescript = /* @__PURE__ */ __name((content) => {
  const outputRaw = (0, import_esbuild.buildSync)({
    stdin: {
      contents: content,
      resolveDir: import_node_path.default.join(import_Settings.default.root, "var", "js"),
      loader: "js"
    },
    alias: {
      "ep_etherpad-lite/static/js/browser": "ep_etherpad-lite/static/js/vendors/browser",
      "ep_etherpad-lite/static/js/nice-select": "ep_etherpad-lite/static/js/vendors/nice-select",
      // Dopame OS: no node_modules/ep_etherpad-lite link in the package; Etherpad's own
      // client modules are in src/.
      "ep_etherpad-lite": import_node_path.default.join(import_Settings.default.root, "src")
    },
    bundle: true,
    // Bundle the files together
    minify: process.env.NODE_ENV === "production",
    // Minify the output
    sourcemap: !(process.env.NODE_ENV === "production"),
    // Generate source maps
    sourceRoot: import_Settings.default.root + "/src/static/js/",
    target: ["es2020"],
    // Target ECMAScript version
    metafile: true,
    write: false
    // Do not write to file system,
  });
  const output = outputRaw.outputFiles[0].text;
  return {
    output,
    hash: outputRaw.outputFiles[0].hash.replaceAll("/", "2").replaceAll("+", "5").replaceAll("^", "7")
  };
}, "convertTypescript");
const handleLiveReload = /* @__PURE__ */ __name(async (args, padString, timeSliderString, indexString) => {
  const chokidar = await import("chokidar");
  const watcher = chokidar.watch(import_node_path.default.join(import_Settings.default.root, "src", "static", "js"), {});
  let routeHandlers = {};
  const setRouteHandler = /* @__PURE__ */ __name((path2, newHandler) => {
    routeHandlers[path2] = newHandler;
  }, "setRouteHandler");
  args.app.use((req, res, next) => {
    if (req.path.startsWith("/p/") && req.path.split("/").length == 3) {
      req.params = {
        pad: req.path.split("/")[2]
      };
      routeHandlers["/p/:pad"](req, res);
    } else if (req.path.startsWith("/p/") && req.path.split("/").length == 4) {
      req.params = {
        pad: req.path.split("/")[2]
      };
      routeHandlers["/p/:pad/timeslider"](req, res);
    } else if (req.path == "/") {
      routeHandlers["/"](req, res);
    } else if (routeHandlers[req.path]) {
      routeHandlers[req.path](req, res);
    } else {
      next();
    }
  });
  function handleUpdate() {
    convertTypescriptWatched(indexString, (output, hash) => {
      setRouteHandler("/watch/index", (req, res) => {
        res.header("Content-Type", "application/javascript");
        res.send(output);
      });
      setRouteHandler("/", (req, res) => {
        const proxyPath = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
        varyOnProxyPath(res);
        const socialMetaHtml = (0, import_socialMeta.renderSocialMeta)({
          req,
          settings: import_Settings.default,
          availableLangs: i18n.availableLangs,
          locales: i18n.locales,
          kind: "home",
          proxyPath
        });
        res.send(eejs.require("ep_etherpad-lite/templates/index.html", { req, entrypoint: proxyPath + "/watch/index?hash=" + hash, settings: import_Settings.default, socialMetaHtml, proxyPath }));
      });
    });
    convertTypescriptWatched(padString, (output, hash) => {
      console.log("New pad hash is", hash);
      setRouteHandler("/watch/pad", (req, res) => {
        res.header("Content-Type", "application/javascript");
        res.send(output);
      });
      setRouteHandler("/p/:pad", (req, res, next) => {
        (0, import_ensureAuthorTokenCookie.ensureAuthorTokenCookie)(req, res, import_Settings.default);
        const isReadOnly = !webaccess.userCanModify(req.params.pad, req);
        hooks.callAll("padInitToolbar", {
          toolbar,
          isReadOnly
        });
        const proxyPath = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
        varyOnProxyPath(res);
        const socialMetaHtml = (0, import_socialMeta.renderSocialMeta)({
          req,
          settings: import_Settings.default,
          availableLangs: i18n.availableLangs,
          locales: i18n.locales,
          kind: "pad",
          padName: req.params.pad,
          proxyPath
        });
        const content = eejs.require("ep_etherpad-lite/templates/pad.html", {
          req,
          toolbar,
          isReadOnly,
          entrypoint: proxyPath + "/watch/pad?hash=" + hash,
          settings: import_Settings.default.getPublicSettings(),
          socialMetaHtml,
          proxyPath
        });
        res.send(content);
      });
      ioI.sockets.sockets.forEach((socket) => socket.emit("liveupdate"));
    });
    convertTypescriptWatched(timeSliderString, (output, hash) => {
      console.log("New timeslider hash is", hash);
      setRouteHandler("/watch/timeslider", (req, res) => {
        res.header("Content-Type", "application/javascript");
        res.send(output);
      });
      setRouteHandler("/p/:pad/timeslider", (req, res, next) => {
        if (req.query.embed !== "1") {
          return res.redirect(302, `../${encodeURIComponent(req.params.pad)}`);
        }
        (0, import_ensureAuthorTokenCookie.ensureAuthorTokenCookie)(req, res, import_Settings.default);
        const isReadOnly = !webaccess.userCanModify(req.params.pad, req);
        hooks.callAll("padInitToolbar", {
          toolbar,
          isReadOnly
        });
        const proxyPath = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
        varyOnProxyPath(res);
        const socialMetaHtml = (0, import_socialMeta.renderSocialMeta)({
          req,
          settings: import_Settings.default,
          availableLangs: i18n.availableLangs,
          locales: i18n.locales,
          kind: "timeslider",
          padName: req.params.pad,
          proxyPath
        });
        const content = eejs.require("ep_etherpad-lite/templates/timeslider.html", {
          req,
          toolbar,
          isReadOnly,
          embed: true,
          entrypoint: proxyPath + "/watch/timeslider?hash=" + hash,
          settings: import_Settings.default.getPublicSettings(),
          socialMetaHtml,
          proxyPath
        });
        res.send(content);
      });
    });
  }
  __name(handleUpdate, "handleUpdate");
  watcher.on("change", (path2) => {
    console.log(`File ${path2} has been changed`);
    handleUpdate();
  });
  handleUpdate();
}, "handleLiveReload");
const convertTypescriptWatched = /* @__PURE__ */ __name((content, cb) => {
  (0, import_esbuild.build)({
    stdin: {
      contents: content,
      resolveDir: import_node_path.default.join(import_Settings.default.root, "var", "js"),
      loader: "js"
    },
    alias: {
      "ep_etherpad-lite/static/js/browser": "ep_etherpad-lite/static/js/vendors/browser",
      "ep_etherpad-lite/static/js/nice-select": "ep_etherpad-lite/static/js/vendors/nice-select",
      // Dopame OS: no node_modules/ep_etherpad-lite link in the package; Etherpad's own
      // client modules are in src/.
      "ep_etherpad-lite": import_node_path.default.join(import_Settings.default.root, "src")
    },
    bundle: true,
    // Bundle the files together
    minify: process.env.NODE_ENV === "production",
    // Minify the output
    sourcemap: !(process.env.NODE_ENV === "production"),
    // Generate source maps
    sourceRoot: import_Settings.default.root + "/src/static/js/",
    target: ["es2020"],
    // Target ECMAScript version
    metafile: true,
    write: false
    // Do not write to file system,
  }).then((outputRaw) => {
    cb(
      outputRaw.outputFiles[0].text,
      outputRaw.outputFiles[0].hash.replaceAll("/", "2").replaceAll("+", "5").replaceAll("^", "7")
    );
  });
}, "convertTypescriptWatched");
exports.expressCreateServer = async (_hookName, args, cb) => {
  const padString = eejs.require("ep_etherpad-lite/templates/padBootstrap.js", {
    pluginModules: (() => {
      const pluginModules = /* @__PURE__ */ new Set();
      for (const part of plugins.parts) {
        for (const [, hookFnName] of Object.entries(part.client_hooks || {})) {
          pluginModules.add(hookFnName.split(":")[0]);
        }
      }
      return [...pluginModules];
    })(),
    settings: import_Settings.default
  });
  const indexString = eejs.require("ep_etherpad-lite/templates/indexBootstrap.js", {
    settings: import_Settings.default
  });
  const timeSliderString = eejs.require("ep_etherpad-lite/templates/timeSliderBootstrap.js", {
    pluginModules: (() => {
      const pluginModules = /* @__PURE__ */ new Set();
      for (const part of plugins.parts) {
        for (const [, hookFnName] of Object.entries(part.client_hooks || {})) {
          pluginModules.add(hookFnName.split(":")[0]);
        }
      }
      return [...pluginModules];
    })(),
    settings: import_Settings.default
  });
  const outdir = import_node_path.default.join(import_Settings.default.root, "var", "js");
  if (!import_node_fs.default.existsSync(outdir)) {
    import_node_fs.default.mkdirSync(outdir);
  }
  let fileNamePad;
  let fileNameTimeSlider;
  let fileNameIndex;
  if (process.env.NODE_ENV === "production") {
    const padSliderWrite = convertTypescript(padString);
    const timeSliderWrite = convertTypescript(timeSliderString);
    const indexWrite = convertTypescript(indexString);
    fileNamePad = `padbootstrap-${padSliderWrite.hash}.min.js`;
    fileNameTimeSlider = `timeSliderBootstrap-${timeSliderWrite.hash}.min.js`;
    fileNameIndex = `indexBootstrap-${indexWrite.hash}.min.js`;
    args.app.get("/" + fileNamePad, (_req, res) => {
      res.header("Content-Type", "application/javascript");
      res.send(padSliderWrite.output);
    });
    args.app.get("/" + fileNameIndex, (_req, res) => {
      res.header("Content-Type", "application/javascript");
      res.send(indexWrite.output);
    });
    args.app.get("/" + fileNameTimeSlider, (_req, res) => {
      res.header("Content-Type", "application/javascript");
      res.send(timeSliderWrite.output);
    });
    args.app.get("/", (req, res) => {
      const proxyPath = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
      varyOnProxyPath(res);
      const socialMetaHtml = (0, import_socialMeta.renderSocialMeta)({
        req,
        settings: import_Settings.default,
        availableLangs: i18n.availableLangs,
        locales: i18n.locales,
        kind: "home",
        proxyPath
      });
      res.send(eejs.require("ep_etherpad-lite/templates/index.html", { req, settings: import_Settings.default, entrypoint: "./" + fileNameIndex, socialMetaHtml, proxyPath }));
    });
    args.app.get("/p/:pad", (req, res, next) => {
      (0, import_ensureAuthorTokenCookie.ensureAuthorTokenCookie)(req, res, import_Settings.default);
      const isReadOnly = !webaccess.userCanModify(req.params.pad, req);
      hooks.callAll("padInitToolbar", {
        toolbar,
        isReadOnly
      });
      const proxyPath = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
      varyOnProxyPath(res);
      const socialMetaHtml = (0, import_socialMeta.renderSocialMeta)({
        req,
        settings: import_Settings.default,
        availableLangs: i18n.availableLangs,
        locales: i18n.locales,
        kind: "pad",
        padName: req.params.pad,
        proxyPath
      });
      const content = eejs.require("ep_etherpad-lite/templates/pad.html", {
        req,
        toolbar,
        isReadOnly,
        entrypoint: "../" + fileNamePad,
        settings: import_Settings.default.getPublicSettings(),
        socialMetaHtml,
        proxyPath
      });
      res.send(content);
    });
    args.app.get("/p/:pad/timeslider", (req, res, next) => {
      if (req.query.embed !== "1") {
        const proxyPath2 = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
        varyOnProxyPath(res);
        return res.redirect(302, `${proxyPath2}/p/${encodeURIComponent(req.params.pad)}`);
      }
      (0, import_ensureAuthorTokenCookie.ensureAuthorTokenCookie)(req, res, import_Settings.default);
      hooks.callAll("padInitToolbar", {
        toolbar
      });
      const proxyPath = (0, import_sanitizeProxyPath.sanitizeProxyPath)(req);
      varyOnProxyPath(res);
      const socialMetaHtml = (0, import_socialMeta.renderSocialMeta)({
        req,
        settings: import_Settings.default,
        availableLangs: i18n.availableLangs,
        locales: i18n.locales,
        kind: "timeslider",
        padName: req.params.pad,
        proxyPath
      });
      res.send(eejs.require("ep_etherpad-lite/templates/timeslider.html", {
        req,
        toolbar,
        embed: true,
        entrypoint: "../../" + fileNameTimeSlider,
        settings: import_Settings.default.getPublicSettings(),
        socialMetaHtml,
        proxyPath
      }));
    });
  } else {
    await handleLiveReload(args, padString, timeSliderString, indexString);
  }
  args.app.put("/_extendExpressSessionLifetime", (req, res) => {
    res.json({ status: "ok" });
  });
};
