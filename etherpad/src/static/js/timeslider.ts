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
var import_pad_utils = require("./pad_utils");
var import_pad_utils2 = __toESM(require("./pad_utils"));
var import_html10n = __toESM(require("../js/vendors/html10n"));
require("./vendors/jquery");
const hooks = require("./pluginfw/hooks");
const socketio = require("./socketio");
let padId, exportLinks, socket, changesetLoader, BroadcastSlider;
let cp = "";
const playbackSpeedCookie = "timesliderPlaybackSpeed";
const getPrefsCookieName = /* @__PURE__ */ __name(() => `${cp}${window.location.protocol === "https:" ? "prefs" : "prefsHttp"}`, "getPrefsCookieName");
const readPadPrefs = /* @__PURE__ */ __name(() => {
  try {
    let json = import_pad_utils.Cookies.get(getPrefsCookieName());
    if (json == null) {
      const unprefixed = window.location.protocol === "https:" ? "prefs" : "prefsHttp";
      if (unprefixed !== getPrefsCookieName()) json = import_pad_utils.Cookies.get(unprefixed);
    }
    return json == null ? {} : JSON.parse(json);
  } catch (err) {
    return {};
  }
}, "readPadPrefs");
const writePadPrefs = /* @__PURE__ */ __name((prefs) => {
  import_pad_utils.Cookies.set(getPrefsCookieName(), JSON.stringify(prefs), { expires: 365 * 100 });
}, "writePadPrefs");
const setPadPref = /* @__PURE__ */ __name((prefName, value) => {
  const prefs = readPadPrefs();
  prefs[prefName] = value;
  writePadPrefs(prefs);
}, "setPadPref");
const applyShowLineNumbers = /* @__PURE__ */ __name((showLineNumbers) => {
  import_pad_utils2.default.setCheckbox($("#options-linenoscheck"), showLineNumbers);
  $("body").toggleClass("line-numbers-hidden", !showLineNumbers);
  window.requestAnimationFrame(() => $(window).trigger("resize"));
}, "applyShowLineNumbers");
const applyShowAuthorColors = /* @__PURE__ */ __name((showAuthorColors) => {
  $("#innerdocbody").toggleClass("authorColors", showAuthorColors);
  $("#sidedivinner").toggleClass("authorColors", showAuthorColors);
}, "applyShowAuthorColors");
const applyPadFontFamily = /* @__PURE__ */ __name((fontFamily) => {
  $("#innerdocbody").css("font-family", fontFamily || "");
}, "applyPadFontFamily");
const init = /* @__PURE__ */ __name(() => {
  import_pad_utils2.default.setupGlobalExceptionHandler();
  $(document).ready(() => {
    if (typeof customStart === "function") customStart();
    try {
      if (window.parent !== window) {
        document.body.classList.add("iframe-mode");
        const parentClasses = window.parent.document.documentElement.className || "";
        const tokens = parentClasses.split(/\s+/).filter((c) => /^(super-light|light|dark|super-dark)-(toolbar|editor|background)$/.test(c) || c === "full-width-editor");
        if (tokens.length) {
          document.documentElement.classList.add(...tokens);
        }
      }
    } catch (_e) {
    }
    const urlParts = document.location.pathname.split("/");
    padId = decodeURIComponent(urlParts[urlParts.length - 2]);
    document.title = `${padId.replace(/_+/g, " ")} | ${document.title}`;
    cp = window.clientVars?.cookiePrefix || "";
    const embed = (() => {
      try {
        if (window.parent === window) return false;
        const params = new URLSearchParams(window.location.search);
        return params.get("embed") === "1";
      } catch (_e) {
        return false;
      }
    })();
    socket = socketio.connect(
      exports.baseURL,
      "/",
      { query: embed ? { padId, embed: "1" } : { padId } }
    );
    socket.on("connect", () => {
      sendSocketMsg("CLIENT_READY", {});
    });
    socket.on("disconnect", (reason) => {
      BroadcastSlider.showReconnectUI();
      if (reason === "io server disconnect") socket.connect();
    });
    socket.on("message", (message) => {
      if (message.type === "CLIENT_VARS") {
        handleClientVars(message);
      } else if (message.accessStatus) {
        $("body").html("<h2>You have no permission to access this pad</h2>");
      } else if (message.type === "CHANGESET_REQ" || message.type === "COLLABROOM") {
        changesetLoader.handleMessageFromServer(message);
      }
    });
    exportLinks = $("#export > .exportlink");
    $("button#forcereconnect").on("click", () => {
      window.location.reload();
    });
    exports.socket = socket;
    exports.BroadcastSlider = BroadcastSlider;
    hooks.aCallAll("postTimesliderInit");
  });
}, "init");
const sendSocketMsg = /* @__PURE__ */ __name((type, data) => {
  socket.emit("message", {
    component: "pad",
    // FIXME: Remove this stupidity!
    type,
    data,
    padId
  });
}, "sendSocketMsg");
const fireWhenAllScriptsAreLoaded = [];
const handleClientVars = /* @__PURE__ */ __name((message) => {
  window.clientVars = message.data;
  cp = window.clientVars?.cookiePrefix || "";
  if (window.clientVars.sessionRefreshInterval) {
    const ping = /* @__PURE__ */ __name(() => $.ajax("../../_extendExpressSessionLifetime", { method: "PUT" }).catch(() => {
    }), "ping");
    setInterval(ping, window.clientVars.sessionRefreshInterval);
  }
  if (window.clientVars.mode === "development") {
    console.warn("Enabling development mode with live update");
    socket.on("liveupdate", () => {
      console.log("Doing live reload");
      location.reload();
    });
  }
  BroadcastSlider = require("./broadcast_slider").loadBroadcastSliderJS(fireWhenAllScriptsAreLoaded);
  window.BroadcastSlider = BroadcastSlider;
  require("./broadcast_revisions").loadBroadcastRevisionsJS();
  changesetLoader = require("./broadcast").loadBroadcastJS(socket, sendSocketMsg, fireWhenAllScriptsAreLoaded, BroadcastSlider);
  require("./pad_impexp").padimpexp.init();
  const baseURI = document.location.pathname;
  BroadcastSlider.onSlider((revno) => {
    exportLinks.each(function() {
      if (this.href) {
        const type = this.href.split("export/")[1];
        let href = baseURI.split("timeslider")[0];
        href += `${revno}/export/${type}`;
        this.setAttribute("href", href);
      }
    });
  });
  for (let i = 0; i < fireWhenAllScriptsAreLoaded.length; i++) {
    fireWhenAllScriptsAreLoaded[i]();
  }
  $("#ui-slider-handle").css("left", $("#ui-slider-bar").width() - 2);
  $("#playpause_button_icon").attr("title", import_html10n.default.get("timeslider.playPause"));
  $("#leftstep").attr("title", import_html10n.default.get("timeslider.backRevision"));
  $("#rightstep").attr("title", import_html10n.default.get("timeslider.forwardRevision"));
  import_pad_utils2.default.bindCheckboxChange($("#options-linenoscheck"), () => {
    const showLineNumbers = import_pad_utils2.default.getCheckbox("#options-linenoscheck");
    setPadPref("showLineNumbers", showLineNumbers);
    applyShowLineNumbers(showLineNumbers);
  });
  applyShowLineNumbers(readPadPrefs().showLineNumbers !== false);
  applyShowAuthorColors(readPadPrefs().showAuthorshipColors !== false);
  const padFontFamily = readPadPrefs().padFontFamily;
  if (padFontFamily) $("#viewfontmenu").val(padFontFamily);
  applyPadFontFamily(padFontFamily);
  $("#viewfontmenu").on("change", function() {
    const fontFamily = $(this).val() || "";
    setPadPref("padFontFamily", fontFamily);
    applyPadFontFamily(fontFamily);
  });
  BroadcastSlider.setShowAuthorColors = (showAuthorColors) => {
    applyShowAuthorColors(showAuthorColors);
    setPadPref("showAuthorshipColors", showAuthorColors);
  };
  BroadcastSlider.setShowLineNumbers = (showLineNumbers) => {
    applyShowLineNumbers(showLineNumbers);
    setPadPref("showLineNumbers", showLineNumbers);
  };
  BroadcastSlider.setPadFontFamily = (fontFamily) => {
    applyPadFontFamily(fontFamily);
    setPadPref("padFontFamily", fontFamily);
  };
  const savedPlaybackSpeed = import_pad_utils.Cookies.get(`${cp}${playbackSpeedCookie}`) || "100";
  $("#playbackspeed").val(savedPlaybackSpeed);
  BroadcastSlider.setPlaybackSpeed(savedPlaybackSpeed);
  $("#playbackspeed").on("change", function() {
    const speed = String($(this).val() || "100");
    import_pad_utils.Cookies.set(`${cp}${playbackSpeedCookie}`, speed);
    BroadcastSlider.setPlaybackSpeed(speed);
  });
}, "handleClientVars");
exports.baseURL = "";
exports.init = init;
