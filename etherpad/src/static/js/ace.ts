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
var import_html10n = __toESM(require("./vendors/html10n"));
const hooks = require("./pluginfw/hooks");
const makeCSSManager = require("./cssmanager").makeCSSManager;
const pluginUtils = require("./pluginfw/shared");
const ace2_inner = require("ep_etherpad-lite/static/js/ace2_inner");
const debugLog = /* @__PURE__ */ __name((...args) => {
}, "debugLog");
const cl_plugins = require("ep_etherpad-lite/static/js/pluginfw/client_plugins");
const rJQuery = require("ep_etherpad-lite/static/js/rjquery");
const absUrl = /* @__PURE__ */ __name((url) => new URL(url, window.location.href).href, "absUrl");
const eventFired = /* @__PURE__ */ __name(async (obj, event, cleanups = [], predicate = () => true) => {
  if (typeof cleanups === "function") {
    predicate = cleanups;
    cleanups = [];
  }
  if (typeof obj?.addEventListener !== "function" || typeof obj?.removeEventListener !== "function") {
    return new Promise(() => {
    });
  }
  await new Promise((resolve, reject) => {
    let cleanup;
    const successCb = /* @__PURE__ */ __name(() => {
      if (!predicate()) return;
      debugLog(`Ace2Editor.init() ${event} event on`, obj);
      cleanup();
      resolve();
    }, "successCb");
    const errorCb = /* @__PURE__ */ __name((evt) => {
      const src = evt?.target?.src || evt?.filename || "";
      if (/^(moz|chrome|safari)-extension:\/\//.test(src)) {
        debugLog("Ace2Editor.init() ignoring error from browser extension:", src);
        return;
      }
      const err = new Error(`Ace2Editor.init() error event while waiting for ${event} event`);
      debugLog(`${err} on object`, obj);
      cleanup();
      reject(err);
    }, "errorCb");
    cleanup = /* @__PURE__ */ __name(() => {
      cleanup = /* @__PURE__ */ __name(() => {
      }, "cleanup");
      obj.removeEventListener(event, successCb);
      obj.removeEventListener("error", errorCb);
    }, "cleanup");
    cleanups.push(cleanup);
    obj.addEventListener(event, successCb);
    obj.addEventListener("error", errorCb);
  });
}, "eventFired");
const frameReady = /* @__PURE__ */ __name(async (frame) => {
  const doc = /* @__PURE__ */ __name(() => frame.contentDocument, "doc");
  const cleanups = [];
  try {
    await Promise.race([
      eventFired(frame, "load", cleanups),
      eventFired(frame.contentWindow, "load", cleanups),
      eventFired(doc(), "load", cleanups),
      eventFired(doc(), "DOMContentLoaded", cleanups),
      eventFired(doc(), "readystatechange", cleanups, () => doc.readyState === "complete")
    ]);
  } finally {
    for (const cleanup of cleanups) cleanup();
  }
}, "frameReady");
const Ace2Editor = /* @__PURE__ */ __name(function() {
  let info = { editor: this };
  let loaded = false;
  let actionsPendingInit = [];
  const pendingInit = /* @__PURE__ */ __name((func) => function(...args) {
    const action = /* @__PURE__ */ __name(() => func.apply(this, args), "action");
    if (loaded) return action();
    actionsPendingInit.push(action);
  }, "pendingInit");
  const doActionsPendingInit = /* @__PURE__ */ __name(() => {
    for (const fn of actionsPendingInit) fn();
    actionsPendingInit = [];
  }, "doActionsPendingInit");
  const aceFunctionsPendingInit = [
    "importText",
    "importAText",
    "focus",
    "setEditable",
    "setOnKeyPress",
    "setOnKeyDown",
    "setNotifyDirty",
    "setProperty",
    "setBaseText",
    "setBaseAttributedText",
    "applyChangesToBase",
    "applyPreparedChangesetToBase",
    "setUserChangeNotificationCallback",
    "setAuthorInfo",
    "callWithAce",
    "execCommand",
    "replaceRange"
  ];
  for (const fnName of aceFunctionsPendingInit) {
    this[fnName] = pendingInit(function(...args) {
      info[`ace_${fnName}`].apply(this, args);
    });
  }
  this.exportText = () => loaded ? info.ace_exportText() : "(awaiting init)\n";
  this.getInInternationalComposition = () => loaded ? info.ace_getInInternationalComposition() : null;
  this.prepareUserChangeset = () => loaded ? info.ace_prepareUserChangeset() : null;
  const addStyleTagsFor = /* @__PURE__ */ __name((doc, files) => {
    for (const file of files) {
      const link = doc.createElement("link");
      link.rel = "stylesheet";
      link.type = "text/css";
      link.href = absUrl(encodeURI(file));
      doc.head.appendChild(link);
    }
  }, "addStyleTagsFor");
  this.destroy = pendingInit(() => {
    info.ace_dispose();
    info.frame.parentNode.removeChild(info.frame);
    info = null;
  });
  this.init = async function(containerId, initialCode) {
    debugLog("Ace2Editor.init()");
    this.importText(initialCode);
    const includedCSS = [
      `../static/css/iframe_editor.css?v=${clientVars.randomVersionString}`,
      `../static/css/pad.css?v=${clientVars.randomVersionString}`,
      ...hooks.callAll("aceEditorCSS").map(
        // Allow urls to external CSS - http(s):// and //some/path.css
        (p) => /\/\//.test(p) ? p : `../static/plugins/${p}`
      ),
      `../static/skins/${clientVars.skinName}/pad.css?v=${clientVars.randomVersionString}`
    ];
    const skinVariants = clientVars.skinVariants.split(" ").filter((x) => x !== "");
    const outerFrame = document.createElement("iframe");
    outerFrame.name = "ace_outer";
    outerFrame.frameBorder = 0;
    outerFrame.title = "Ether";
    outerFrame.src = "../static/empty.html";
    info.frame = outerFrame;
    document.getElementById(containerId).appendChild(outerFrame);
    const outerWindow = outerFrame.contentWindow;
    debugLog("Ace2Editor.init() waiting for outer frame");
    await frameReady(outerFrame);
    debugLog("Ace2Editor.init() outer frame ready");
    const outerDocument = outerWindow.document;
    outerDocument.documentElement.classList.add("outer-editor", "outerdoc", ...skinVariants);
    addStyleTagsFor(outerDocument, includedCSS);
    const outerStyle = outerDocument.createElement("style");
    outerStyle.type = "text/css";
    outerStyle.title = "dynamicsyntax";
    outerDocument.head.appendChild(outerStyle);
    outerDocument.body.id = "outerdocbody";
    outerDocument.body.classList.add("outerdocbody", ...pluginUtils.clientPluginNames());
    const sideDiv = outerDocument.createElement("div");
    sideDiv.id = "sidediv";
    sideDiv.classList.add("sidediv");
    sideDiv.setAttribute("aria-hidden", "true");
    outerDocument.body.appendChild(sideDiv);
    const sideDivInner = outerDocument.createElement("div");
    sideDivInner.id = "sidedivinner";
    sideDivInner.classList.add("sidedivinner");
    sideDiv.appendChild(sideDivInner);
    const lineMetricsDiv = outerDocument.createElement("div");
    lineMetricsDiv.id = "linemetricsdiv";
    lineMetricsDiv.setAttribute("aria-hidden", "true");
    lineMetricsDiv.appendChild(outerDocument.createTextNode("x"));
    outerDocument.body.appendChild(lineMetricsDiv);
    const innerFrame = outerDocument.createElement("iframe");
    innerFrame.name = "ace_inner";
    innerFrame.title = "pad";
    innerFrame.scrolling = "no";
    innerFrame.frameBorder = 0;
    innerFrame.allowTransparency = true;
    innerFrame.src = "empty.html";
    outerDocument.body.insertBefore(innerFrame, outerDocument.body.firstChild);
    const innerWindow = innerFrame.contentWindow;
    debugLog("Ace2Editor.init() waiting for inner frame");
    await frameReady(innerFrame);
    debugLog("Ace2Editor.init() inner frame ready");
    const innerDocument = innerWindow.document;
    innerDocument.documentElement.classList.add("inner-editor", ...skinVariants);
    addStyleTagsFor(innerDocument, includedCSS);
    const innerStyle = innerDocument.createElement("style");
    innerStyle.type = "text/css";
    innerStyle.title = "dynamicsyntax";
    innerDocument.head.appendChild(innerStyle);
    const headLines = [];
    hooks.callAll("aceInitInnerdocbodyHead", { iframeHTML: headLines });
    innerDocument.head.appendChild(
      innerDocument.createRange().createContextualFragment(headLines.join("\n"))
    );
    innerDocument.body.id = "innerdocbody";
    innerDocument.body.classList.add("innerdocbody");
    innerDocument.body.setAttribute("aria-label", "Pad content");
    innerDocument.body.setAttribute("aria-describedby", "editor-keyboard-hint");
    innerDocument.body.setAttribute("spellcheck", "false");
    innerDocument.body.appendChild(innerDocument.createTextNode("\xA0"));
    innerWindow.Ace2Inner = ace2_inner;
    innerWindow.plugins = cl_plugins;
    innerWindow.$ = innerWindow.jQuery = rJQuery.jQuery;
    debugLog("Ace2Editor.init() waiting for plugins");
    debugLog("Ace2Editor.init() waiting for Ace2Inner.init()");
    await innerWindow.Ace2Inner.init(info, {
      inner: makeCSSManager(innerStyle.sheet),
      outer: makeCSSManager(outerStyle.sheet),
      parent: makeCSSManager(document.querySelector('style[title="dynamicsyntax"]').sheet)
    });
    debugLog("Ace2Editor.init() Ace2Inner.init() returned");
    const HINT_FALLBACK_EN = "Press Escape to exit the editor. Press Alt+F9 to access the toolbar.";
    const hint = innerDocument.createElement("div");
    hint.id = "editor-keyboard-hint";
    const refreshHint = /* @__PURE__ */ __name(() => {
      const localized = import_html10n.default.get("pad.editor.keyboardHint");
      hint.textContent = typeof localized === "string" && localized ? localized : HINT_FALLBACK_EN;
    }, "refreshHint");
    refreshHint();
    innerDocument.head.appendChild(hint);
    if (import_html10n.default && typeof import_html10n.default.bind === "function") {
      import_html10n.default.bind("localized", refreshHint);
    }
    loaded = true;
    doActionsPendingInit();
    debugLog("Ace2Editor.init() done");
  };
}, "Ace2Editor");
exports.Ace2Editor = Ace2Editor;
