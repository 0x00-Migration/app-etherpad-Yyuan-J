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
var import_pad_utils = require("./pad_utils");
var import_pad_utils2 = __toESM(require("./pad_utils"));
var import_pad_utils3 = require("./pad_utils");
var import_privacy_banner = require("./privacy_banner");
var import_pad_outdated_notice = require("./pad_outdated_notice");
var import_pad_retention_notice = require("./pad_retention_notice");
const skinVariants = require("./skin_variants");
let socket;
require("./vendors/jquery");
require("./vendors/farbtastic");
require("./vendors/gritter");
const chat = require("./chat").chat;
const getCollabClient = require("./collab_client").getCollabClient;
const padconnectionstatus = require("./pad_connectionstatus").padconnectionstatus;
const padcookie = require("./pad_cookie").padcookie;
const padeditbar = require("./pad_editbar").padeditbar;
const padMode = require("./pad_mode").padMode;
const padeditor = require("./pad_editor").padeditor;
const padimpexp = require("./pad_impexp").padimpexp;
const padmodals = require("./pad_modals").padmodals;
const padsavedrevs = require("./pad_savedrevs");
const paduserlist = require("./pad_userlist").paduserlist;
const colorutils = require("./colorutils").colorutils;
const socketio = require("./socketio");
const hooks = require("./pluginfw/hooks");
const getParameters = [
  {
    name: "noColors",
    checkVal: "true",
    callback: /* @__PURE__ */ __name((val) => {
      settings.noColors = true;
      $("#clearAuthorship").hide();
    }, "callback")
  },
  {
    name: "fadeInactiveAuthorColors",
    checkVal: "false",
    callback: /* @__PURE__ */ __name((val) => {
      if (!clientVars.initialOptions) return;
      if (!clientVars.initialOptions.view) clientVars.initialOptions.view = {};
      clientVars.initialOptions.view.fadeInactiveAuthorColors = false;
    }, "callback")
  },
  {
    name: "showControls",
    checkVal: "true",
    callback: /* @__PURE__ */ __name((val) => {
      $("#editbar").css("display", "flex");
    }, "callback")
  },
  {
    // showMenuRight accepts 'true' or 'false'. Explicit 'false' hides the
    // right-side toolbar (import/export/timeslider/settings/embed/home/
    // users) — useful for iframe-embedded readonly pads where the menu
    // is just chrome (issue #5182). Explicit 'true' forces the menu
    // visible (a no-op against the default, kept for symmetry and for
    // overriding any future caller-applied hide). Any other value is a
    // no-op — the menu stays in its default state.
    name: "showMenuRight",
    checkVal: null,
    callback: /* @__PURE__ */ __name((val) => {
      if (val === "false") {
        $("#editbar .menu_right").hide();
      } else if (val === "true") {
        $("#editbar .menu_right").show();
      }
    }, "callback")
  },
  {
    name: "showChat",
    checkVal: null,
    callback: /* @__PURE__ */ __name((val) => {
      clientVars.initialOptions.showChat = val !== "false";
      if (val === "false") {
        settings.hideChat = true;
        chat.hide();
        $("#chaticon").hide();
      } else {
        settings.hideChat = false;
      }
    }, "callback")
  },
  {
    name: "showLineNumbers",
    checkVal: "false",
    callback: /* @__PURE__ */ __name((val) => {
      settings.LineNumbersDisabled = true;
    }, "callback")
  },
  {
    name: "useMonospaceFont",
    checkVal: "true",
    callback: /* @__PURE__ */ __name((val) => {
      settings.useMonospaceFontGlobal = true;
    }, "callback")
  },
  {
    name: "userName",
    checkVal: null,
    callback: /* @__PURE__ */ __name((val) => {
      if (!val || val === "false") return;
      settings.globalUserName = val;
      clientVars.userName = val;
    }, "callback")
  },
  {
    name: "userColor",
    checkVal: null,
    callback: /* @__PURE__ */ __name((val) => {
      if (!val || val === "false") return;
      settings.globalUserColor = val;
      clientVars.userColor = val;
    }, "callback")
  },
  {
    name: "rtl",
    checkVal: null,
    callback: /* @__PURE__ */ __name((val, fromUrl) => {
      settings.rtlIsTrue = val === "true";
      if (fromUrl) settings.rtlIsExplicit = true;
    }, "callback")
  },
  {
    name: "alwaysShowChat",
    checkVal: "true",
    callback: /* @__PURE__ */ __name((val) => {
      if (!settings.hideChat) chat.stickToScreen();
    }, "callback")
  },
  {
    name: "chatAndUsers",
    checkVal: "true",
    callback: /* @__PURE__ */ __name((val) => {
      chat.chatAndUsers();
    }, "callback")
  },
  {
    name: "lang",
    checkVal: null,
    callback: /* @__PURE__ */ __name((val) => {
      console.log("Val is", val);
      import_html10n.default.localize([val, "en"]);
      const prefix = window.clientVars?.cookiePrefix || "";
      import_pad_utils.Cookies.set(`${prefix}language`, val);
    }, "callback")
  }
];
const getParams = /* @__PURE__ */ __name(() => {
  const params = getUrlVars();
  for (const setting of getParameters) {
    const urlValue = params.get(setting.name);
    if (urlValue && (urlValue === setting.checkVal || setting.checkVal == null)) {
      setting.callback(urlValue, true);
      continue;
    }
    let serverValue = clientVars.padOptions[setting.name];
    if (serverValue == null) continue;
    serverValue = serverValue.toString();
    if (serverValue === setting.checkVal || setting.checkVal == null) {
      setting.callback(serverValue, false);
    }
  }
}, "getParams");
const getUrlVars = /* @__PURE__ */ __name(() => new URL(window.location.href).searchParams, "getUrlVars");
const getCookieLanguage = /* @__PURE__ */ __name(() => {
  const cp = window.clientVars?.cookiePrefix || "";
  return import_pad_utils.Cookies.get(`${cp}language`) || import_pad_utils.Cookies.get("language");
}, "getCookieLanguage");
const getMyViewOverrides = /* @__PURE__ */ __name(() => {
  const language = getCookieLanguage();
  const overrides = {
    showChat: padcookie.getPref("showChat"),
    alwaysShowChat: padcookie.getPref("chatAlwaysVisible"),
    chatAndUsers: padcookie.getPref("chatAndUsers"),
    lang: language,
    view: {
      showAuthorColors: padcookie.getPref("showAuthorshipColors"),
      showLineNumbers: padcookie.getPref("showLineNumbers"),
      rtlIsTrue: padcookie.getPref("rtlIsTrue"),
      padFontFamily: padcookie.getPref("padFontFamily"),
      fadeInactiveAuthorColors: padcookie.getPref("fadeInactiveAuthorColors")
    }
  };
  if (language == null) delete overrides.lang;
  return overrides;
}, "getMyViewOverrides");
const normalizeChatOptions = /* @__PURE__ */ __name((options) => {
  if (options.showChat === false) {
    options.alwaysShowChat = false;
    options.chatAndUsers = false;
  }
  if (options.chatAndUsers === true) {
    options.showChat = true;
    options.alwaysShowChat = true;
  } else if (options.alwaysShowChat === true) {
    options.showChat = true;
  }
  return options;
}, "normalizeChatOptions");
const revealDeletionTokenInSettings = /* @__PURE__ */ __name((token) => {
  const $row = $("#delete-pad-token-reveal");
  if ($row.length === 0) return;
  const $toggle = $("#delete-pad-token-toggle");
  const $panel = $("#delete-pad-token-reveal-panel");
  const $input = $("#delete-pad-token-reveal-value");
  const $status = $("#delete-pad-token-reveal-status");
  $row.prop("hidden", false);
  $toggle.prop("checked", false).off("change.gdpr").on("change.gdpr", async () => {
    $status.text("");
    if (!$toggle.prop("checked")) {
      $input.val("");
      $panel.prop("hidden", true);
      return;
    }
    $input.val(token);
    $panel.prop("hidden", false);
    const input = $input[0];
    input.select();
    let copied = false;
    try {
      await navigator.clipboard.writeText(token);
      copied = true;
    } catch (_e) {
      input.select();
      copied = document.execCommand("copy");
    }
    if (copied) $status.text(import_html10n.default.get("pad.deletionToken.copied"));
  });
}, "revealDeletionTokenInSettings");
const deletionTokenStorageKey = /* @__PURE__ */ __name(() => `padDeletionToken:${clientVars.padId}`, "deletionTokenStorageKey");
const saveDeletionToken = /* @__PURE__ */ __name((token) => {
  try {
    localStorage.setItem(deletionTokenStorageKey(), token);
  } catch (_e) {
  }
}, "saveDeletionToken");
const savedDeletionToken = /* @__PURE__ */ __name(() => {
  try {
    return localStorage.getItem(deletionTokenStorageKey());
  } catch (_e) {
    return null;
  }
}, "savedDeletionToken");
const forgetDeletionToken = /* @__PURE__ */ __name(() => {
  try {
    localStorage.removeItem(deletionTokenStorageKey());
  } catch (_e) {
  }
}, "forgetDeletionToken");
const showDeletionTokenModalIfPresent = /* @__PURE__ */ __name(() => {
  const cv = window.clientVars;
  if (cv?.suppressPadDeletionTokenModal) {
    if (cv.padDeletionToken) saveDeletionToken(cv.padDeletionToken);
    const saved = cv.padDeletionToken || savedDeletionToken();
    if (saved && cv.canDeletePad) revealDeletionTokenInSettings(saved);
    return;
  }
  const token = cv?.padDeletionToken;
  if (!token) return;
  const $modal = $("#deletiontoken-modal");
  const $input = $("#deletiontoken-value");
  const $copy = $("#deletiontoken-copy");
  const $ack = $("#deletiontoken-ack");
  if ($modal.length === 0) return;
  $input.val(token);
  const previouslyFocused = document.activeElement;
  $modal.prop("hidden", false).addClass("popup-show");
  setTimeout(() => $input[0]?.focus(), 0);
  $copy.off("click.gdpr").on("click.gdpr", async () => {
    try {
      await navigator.clipboard.writeText(token);
    } catch (_e) {
      $input[0].select();
      document.execCommand("copy");
    }
    $copy.text(import_html10n.default.get("pad.deletionToken.copied"));
  });
  $ack.off("click.gdpr").on("click.gdpr", () => {
    $input.val("");
    $modal.prop("hidden", true).removeClass("popup-show");
    window.clientVars.padDeletionToken = null;
    if (previouslyFocused && document.body.contains(previouslyFocused)) {
      previouslyFocused.focus();
    }
  });
}, "showDeletionTokenModalIfPresent");
const forgetRecentPad = /* @__PURE__ */ __name(() => {
  try {
    const stored = localStorage.getItem("recentPads");
    if (stored == null) return;
    const pathSegments = window.location.pathname.split("/");
    const padName = decodeURIComponent(pathSegments[pathSegments.length - 1]);
    const recentPads = JSON.parse(stored);
    if (!Array.isArray(recentPads)) return;
    const deleted = /* @__PURE__ */ new Set([padName, pad.getPadId()]);
    const decodeName = /* @__PURE__ */ __name((name) => {
      try {
        return decodeURIComponent(name);
      } catch {
        return name;
      }
    }, "decodeName");
    localStorage.setItem("recentPads", JSON.stringify(recentPads.filter(
      (p) => p == null || !(deleted.has(p.name) || deleted.has(decodeName(p.name)))
    )));
  } catch (err) {
    console.warn("Unable to update recent pads after pad deletion", err);
  }
}, "forgetRecentPad");
const sendClientReady = /* @__PURE__ */ __name((isReconnect) => {
  let padId = document.location.pathname.substring(document.location.pathname.lastIndexOf("/") + 1);
  padId = decodeURIComponent(padId);
  if (!isReconnect) {
    const titleArray = document.title.split("|");
    const title = titleArray[titleArray.length - 1];
    document.title = `${padId.replace(/_+/g, " ")} | ${title}`;
  }
  const params = getUrlVars();
  const userInfo = {
    colorId: params.get("userColor"),
    name: params.get("userName")
  };
  const msg = {
    component: "pad",
    type: "CLIENT_READY",
    padId,
    userInfo
  };
  const overrides = getMyViewOverrides();
  const viewOverrides = Object.fromEntries(
    Object.entries(overrides.view || {}).filter(([, v]) => v != null)
  );
  const hasTopLevelOverrides = ["showChat", "alwaysShowChat", "chatAndUsers", "lang"].some((k) => overrides[k] != null);
  if (Object.keys(viewOverrides).length > 0 || hasTopLevelOverrides) {
    if (Object.keys(viewOverrides).length > 0) overrides.view = viewOverrides;
    else delete overrides.view;
    msg.padSettingsDefaults = overrides;
  }
  if (isReconnect) {
    msg.client_rev = pad.collabClient.getCurrentRevisionNumber();
    msg.reconnect = true;
  }
  socket.emit("message", msg);
}, "sendClientReady");
const handshake = /* @__PURE__ */ __name(async () => {
  let receivedClientVars = false;
  let padId = document.location.pathname.substring(document.location.pathname.lastIndexOf("/") + 1);
  padId = decodeURIComponent(padId);
  socket = pad.socket = socketio.connect(exports.baseURL, "/", {
    query: { padId },
    reconnectionAttempts: 5,
    reconnection: true,
    reconnectionDelay: 1e3,
    reconnectionDelayMax: 5e3
  });
  socket.once("connect", () => {
    sendClientReady(false);
  });
  socket.io.on("reconnect", () => {
    if (pad.collabClient != null) {
      pad.collabClient.setChannelState("CONNECTED");
    }
    sendClientReady(receivedClientVars);
  });
  const socketReconnecting = /* @__PURE__ */ __name(() => {
    if (pad.collabClient != null) {
      pad.collabClient.setStateIdle();
      pad.collabClient.setIsPendingRevision(true);
      pad.collabClient.setChannelState("RECONNECTING");
    }
  }, "socketReconnecting");
  socket.on("disconnect", (reason) => {
    console.log(`Socket disconnected: ${reason}`);
    socketReconnecting();
  });
  socket.on("shout", (obj) => {
    if (obj.type === "COLLABROOM") {
      const payload = obj.data.payload;
      const msgObj = payload?.message || {};
      if (typeof msgObj.messageKey === "string" && msgObj.messageKey.startsWith("pad.deletionToken.")) return;
      const isUpdate = typeof msgObj.messageKey === "string" && msgObj.messageKey.startsWith("update.drain.");
      const text = msgObj.messageKey ? import_html10n.default.get(msgObj.messageKey, msgObj.values || {}) : msgObj.message;
      if (!text) return;
      const date = new Date(payload.timestamp);
      $.gritter.add({
        title: isUpdate ? import_html10n.default.get("update.banner.title") : "Admin message",
        text: "[" + date.toLocaleTimeString() + "]: " + text,
        sticky: !!msgObj.sticky
      });
    }
  });
  socket.io.on("reconnect_attempt", socketReconnecting);
  socket.io.on("reconnect_failed", (error) => {
    if (pad.collabClient != null) {
      pad.collabClient.setChannelState("DISCONNECTED", "reconnect_timeout");
    } else {
      throw new Error("Reconnect timed out");
    }
  });
  socket.on("error", (error) => {
    if (pad.collabClient != null) {
      pad.collabClient.setStateIdle();
      pad.collabClient.setIsPendingRevision(true);
    }
  });
  socket.on("message", (obj) => {
    if (obj.accessStatus) {
      if (obj.accessStatus === "deny") {
        $("#loading").hide();
        $("#permissionDenied").show();
        if (receivedClientVars) {
          $("#editorcontainer").hide();
          $("#editorloadingbox").show();
        }
      }
    } else if (!receivedClientVars && obj.type === "CLIENT_VARS") {
      receivedClientVars = true;
      window.clientVars = obj.data;
      if (window.clientVars.sessionRefreshInterval) {
        const ping = /* @__PURE__ */ __name(() => $.ajax("../_extendExpressSessionLifetime", { method: "PUT" }).catch(() => {
        }), "ping");
        setInterval(ping, window.clientVars.sessionRefreshInterval);
      }
      if (window.clientVars.mode === "development") {
        console.warn("Enabling development mode with live update");
        socket.on("liveupdate", () => {
          console.log("Live reload update received");
          location.reload();
        });
      }
    } else if (obj.disconnect) {
      if (obj.disconnect === "deleted") {
        forgetRecentPad();
        forgetDeletionToken();
      }
      padconnectionstatus.disconnected(obj.disconnect);
      socket.disconnect();
      padeditor.disable();
      padeditbar.disable();
      padimpexp.disable();
      return;
    } else {
      pad._messageQ.enqueue(obj);
    }
  });
  await Promise.all([
    new Promise((resolve) => {
      const h = /* @__PURE__ */ __name((obj) => {
        if (obj.accessStatus || obj.type !== "CLIENT_VARS") return;
        socket.off("message", h);
        resolve();
      }, "h");
      socket.on("message", h);
    }),
    // This hook is only intended to be used by test code. If a plugin would like to use this hook,
    // the hook must first be promoted to officially supported by deleting the leading underscore
    // from the name, adding documentation to `doc/api/hooks_client-side.md`, and deleting this
    // comment.
    hooks.aCallAll("_socketCreated", { socket })
  ]);
}, "handshake");
class MessageQueue {
  static {
    __name(this, "MessageQueue");
  }
  constructor() {
    this._q = [];
    this._cc = null;
  }
  setCollabClient(cc) {
    this._cc = cc;
    this.enqueue();
  }
  enqueue(...msgs) {
    if (this._cc == null) {
      this._q.push(...msgs);
    } else {
      while (this._q.length > 0) this._cc.handleMessageFromServer(this._q.shift());
      for (const msg of msgs) this._cc.handleMessageFromServer(msg);
    }
  }
}
const pad = {
  // don't access these directly from outside this file, except
  // for debugging
  collabClient: null,
  myUserInfo: null,
  diagnosticInfo: {},
  initTime: 0,
  clientTimeOffset: null,
  padOptions: {},
  _messageQ: new MessageQueue(),
  // these don't require init; clientVars should all go through here
  getPadId: /* @__PURE__ */ __name(() => clientVars.padId, "getPadId"),
  // Retained as a plugin-compat shim. The server no longer populates
  // clientIp on clientVars (value was always '127.0.0.1'; see #6701 /
  // privacy audit). pad_utils.uniqueId still consumes this as a prefix.
  getClientIp: /* @__PURE__ */ __name(() => "127.0.0.1", "getClientIp"),
  getColorPalette: /* @__PURE__ */ __name(() => clientVars.colorPalette, "getColorPalette"),
  getPrivilege: /* @__PURE__ */ __name((name) => clientVars.accountPrivs[name], "getPrivilege"),
  canEditPadSettings: /* @__PURE__ */ __name(() => !!clientVars.canEditPadSettings, "canEditPadSettings"),
  getUserId: /* @__PURE__ */ __name(() => pad.myUserInfo.userId, "getUserId"),
  getUserName: /* @__PURE__ */ __name(() => pad.myUserInfo.name, "getUserName"),
  userList: /* @__PURE__ */ __name(() => paduserlist.users(), "userList"),
  isPadSettingsEnforcedForMe: /* @__PURE__ */ __name(() => !!pad.padOptions.enforceSettings && !pad.canEditPadSettings(), "isPadSettingsEnforcedForMe"),
  sendClientMessage: /* @__PURE__ */ __name((msg) => {
    pad.collabClient.sendClientMessage(msg);
  }, "sendClientMessage"),
  getEffectivePadOptions: /* @__PURE__ */ __name(() => {
    const effectiveOptions = $.extend(true, {}, pad.padOptions);
    if (pad.isPadSettingsEnforcedForMe()) return normalizeChatOptions(effectiveOptions);
    const overrides = getMyViewOverrides();
    for (const key of ["showChat", "alwaysShowChat", "chatAndUsers", "lang"]) {
      if (overrides[key] != null) effectiveOptions[key] = overrides[key];
    }
    if (!effectiveOptions.view) effectiveOptions.view = {};
    for (const [key, value] of Object.entries(overrides.view)) {
      if (value != null) effectiveOptions.view[key] = value;
    }
    return normalizeChatOptions(effectiveOptions);
  }, "getEffectivePadOptions"),
  refreshPadSettingsControls: /* @__PURE__ */ __name(() => {
    const padOptions = normalizeChatOptions($.extend(true, {}, pad.padOptions || {}));
    const view = padOptions.view || {};
    $("#padsettings-options-disablechat").prop("checked", padOptions.showChat === false);
    $("#padsettings-options-stickychat").prop("checked", !!padOptions.alwaysShowChat);
    $("#padsettings-options-chatandusers").prop("checked", !!padOptions.chatAndUsers);
    $("#padsettings-options-colorscheck").prop("checked", view.showAuthorColors !== false);
    $("#padsettings-options-fadeauthorcheck").prop("checked", view.fadeInactiveAuthorColors !== false);
    $("#padsettings-options-linenoscheck").prop("checked", view.showLineNumbers !== false);
    $("#padsettings-options-rtlcheck").prop("checked", !!view.rtlIsTrue);
    $("#padsettings-viewfontmenu").val(view.padFontFamily || "");
    $("#padsettings-languagemenu").val(padOptions.lang || import_html10n.default.getLanguage() || "en");
    $("#padsettings-enforcecheck").prop("checked", !!padOptions.enforceSettings);
    $("#padsettings-options-stickychat, #padsettings-options-chatandusers").prop("disabled", padOptions.showChat === false);
    if ($("select").niceSelect) $("select").niceSelect("update");
  }, "refreshPadSettingsControls"),
  refreshMyViewControls: /* @__PURE__ */ __name(() => {
    const effectiveOptions = pad.getEffectivePadOptions();
    const disabled = pad.isPadSettingsEnforcedForMe();
    $("#options-disablechat").prop("checked", effectiveOptions.showChat === false);
    $("#options-stickychat").prop("checked", !!effectiveOptions.alwaysShowChat);
    $("#options-chatandusers").prop("checked", !!effectiveOptions.chatAndUsers);
    $("#options-colorscheck").prop("checked", effectiveOptions.view?.showAuthorColors !== false);
    $("#options-fadeauthorcheck").prop("checked", effectiveOptions.view?.fadeInactiveAuthorColors !== false);
    $("#options-linenoscheck").prop("checked", effectiveOptions.view?.showLineNumbers !== false);
    $("#options-rtlcheck").prop("checked", !!effectiveOptions.view?.rtlIsTrue);
    $("#viewfontmenu").val(effectiveOptions.view?.padFontFamily || "");
    $("#languagemenu").val(effectiveOptions.lang || import_html10n.default.getLanguage() || "en");
    $('#settings input[id^="options-"]').prop("disabled", disabled);
    $("#viewfontmenu, #languagemenu").prop("disabled", disabled);
    $("#options-stickychat, #options-chatandusers").prop("disabled", disabled || effectiveOptions.showChat === false);
    $("#enforce-settings-notice").prop("hidden", !disabled);
    if ($("select").niceSelect) $("select").niceSelect("update");
  }, "refreshMyViewControls"),
  setMyViewOption: /* @__PURE__ */ __name((key, value) => {
    switch (key) {
      case "showChat":
        padcookie.setPref("showChat", value);
        if (!value) {
          padcookie.setPref("chatAlwaysVisible", false);
          padcookie.setPref("chatAndUsers", false);
        }
        break;
      case "alwaysShowChat":
        padcookie.setPref("chatAlwaysVisible", value);
        if (value) padcookie.setPref("showChat", true);
        break;
      case "chatAndUsers":
        padcookie.setPref("chatAndUsers", value);
        if (value) padcookie.setPref("chatAlwaysVisible", true);
        if (value) padcookie.setPref("showChat", true);
        break;
      case "showAuthorColors":
        padcookie.setPref("showAuthorshipColors", value);
        break;
      default:
        padcookie.setPref(key, value);
        break;
    }
    pad.refreshMyViewControls();
    pad.applyOptionsChange();
  }, "setMyViewOption"),
  setMyViewLanguage: /* @__PURE__ */ __name((lang) => {
    const cp = window.clientVars?.cookiePrefix || "";
    import_pad_utils.Cookies.set(`${cp}language`, lang);
    pad.refreshMyViewControls();
    pad.applyOptionsChange();
  }, "setMyViewLanguage"),
  applyShowChat: /* @__PURE__ */ __name((enabled) => {
    settings.hideChat = !enabled;
    if (enabled) {
      if (!window.clientVars.readonly) $("#chaticon").show();
    } else {
      $("#users, .sticky-container").removeClass("chatAndUsers popup-show stickyUsers");
      $("#chatbox").removeClass("chatAndUsersChat stickyChat visible").hide();
      $("#options-stickychat, #options-chatandusers").prop("checked", false);
      $("#chaticon").hide();
    }
  }, "applyShowChat"),
  applyStickyChat: /* @__PURE__ */ __name((enabled) => {
    const isSticky = $("#chatbox").hasClass("stickyChat");
    $("#options-stickychat").prop("checked", enabled);
    if (enabled !== isSticky) chat.stickToScreen(enabled, false);
    if (!enabled) $("#options-stickychat").prop("disabled", false);
  }, "applyStickyChat"),
  applyChatAndUsers: /* @__PURE__ */ __name((enabled) => {
    const isEnabled = $("#users").hasClass("chatAndUsers");
    $("#options-chatandusers").prop("checked", enabled);
    if (enabled !== isEnabled) chat.chatAndUsers(enabled, false);
    if (!enabled) $("#options-stickychat").prop("disabled", false);
  }, "applyChatAndUsers"),
  applyLanguage: /* @__PURE__ */ __name((lang) => {
    import_html10n.default.localize([lang, "en"]);
    $("#languagemenu").val(lang);
    if ($("select").niceSelect) $("select").niceSelect("update");
  }, "applyLanguage"),
  init() {
    import_pad_utils2.default.setupGlobalExceptionHandler();
    $(() => (async () => {
      if (window.customStart != null) window.customStart();
      $("#colorpicker").farbtastic({ callback: "#mycolorpickerpreview", width: 220 });
      $("#readonlyinput").on("click", () => {
        padeditbar.setEmbedLinks();
      });
      padcookie.init();
      padMode.init();
      await handshake();
      this._afterHandshake();
    })());
  },
  _afterHandshake() {
    pad.clientTimeOffset = Date.now() - clientVars.serverTimestamp;
    chat.init(this);
    getParams();
    padcookie.init();
    pad.initTime = +/* @__PURE__ */ new Date();
    pad.padOptions = clientVars.initialOptions;
    pad.myUserInfo = {
      userId: clientVars.userId,
      name: clientVars.userName,
      ip: pad.getClientIp(),
      colorId: clientVars.userColor
    };
    const postAceInit = /* @__PURE__ */ __name(() => {
      padeditbar.init();
      $("#skip-to-content").on("click", (e) => {
        e.preventDefault();
        padeditor.ace.focus();
      });
      pad.refreshPadSettingsControls();
      pad.applyOptionsChange();
      pad.refreshMyViewControls();
      if (settings.rtlIsExplicit) {
        pad.changeViewOption("rtlIsTrue", settings.rtlIsTrue === true);
      }
      if (settings.LineNumbersDisabled === true) {
        pad.changeViewOption("showLineNumbers", false);
      }
      if (settings.noColors === true) {
        pad.changeViewOption("noColors", true);
      }
      if (settings.useMonospaceFontGlobal === true) {
        pad.changeViewOption("padFontFamily", "RobotoMono");
      }
      const checkChatAndUsersVisibility = /* @__PURE__ */ __name((x) => {
        if (x.matches) {
          $("#options-chatandusers:checked").trigger("click");
          $("#options-stickychat:checked").trigger("click");
        }
      }, "checkChatAndUsersVisibility");
      const mobileMatch = window.matchMedia("(max-width: 800px)");
      mobileMatch.addListener(checkChatAndUsersVisibility);
      setTimeout(() => {
        checkChatAndUsersVisibility(mobileMatch);
      }, 0);
      $("#editorcontainer").addClass("initialized");
      if (window.location.hash.toLowerCase() !== "#skinvariantsbuilder" && window.clientVars.enableDarkMode && (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) && !skinVariants.isWhiteModeEnabledInLocalStorage()) {
        skinVariants.updateSkinVariantsClasses(["super-dark-editor", "dark-background", "super-dark-toolbar"]);
      }
      if (window.clientVars.enableDarkMode) {
        $("#theme-toggle-row").prop("hidden", false);
        $("#options-darkmode").prop("checked", skinVariants.isDarkMode());
      }
      showDeletionTokenModalIfPresent();
      (0, import_privacy_banner.showPrivacyBannerIfEnabled)(clientVars.privacyBanner);
      (0, import_pad_retention_notice.showPadRetentionNotice)(clientVars.padRetention);
      void (0, import_pad_outdated_notice.maybeShowOutdatedNotice)();
      hooks.aCallAll("postAceInit", { ace: padeditor.ace, clientVars, pad });
    }, "postAceInit");
    padimpexp.init(this);
    padsavedrevs.init(this);
    padeditor.init(pad.getEffectivePadOptions().view || {}, this).then(postAceInit);
    paduserlist.init(pad.myUserInfo, this);
    padconnectionstatus.init();
    padmodals.init(this);
    pad.collabClient = getCollabClient(
      padeditor.ace,
      clientVars.collab_client_vars,
      pad.myUserInfo,
      { colorPalette: pad.getColorPalette() },
      pad
    );
    this._messageQ.setCollabClient(this.collabClient);
    pad.collabClient.setOnUserJoin(pad.handleUserJoin);
    pad.collabClient.setOnUpdateUserInfo(pad.handleUserUpdate);
    pad.collabClient.setOnUserLeave(pad.handleUserLeave);
    pad.collabClient.setOnClientMessage(pad.handleClientMessage);
    pad.collabClient.setOnChannelStateChange(pad.handleChannelStateChange);
    pad.collabClient.setOnInternalAction(pad.handleCollabAction);
    if (clientVars.chatHead !== -1) {
      const chatHead = clientVars.chatHead;
      const start = Math.max(chatHead - 100, 0);
      pad.collabClient.sendMessage({ type: "GET_CHAT_MESSAGES", start, end: chatHead });
    } else {
      $("#chatloadmessagesbutton").css("display", "none");
    }
    if (window.clientVars.readonly) {
      chat.hide();
      $("#myusernameedit").attr("disabled", true);
      $("#chatinput").attr("disabled", true);
      $("#chaticon").hide();
      $("#options-chatandusers").parent().hide();
      $("#options-stickychat").parent().hide();
    } else if (!settings.hideChat) {
      $("#chaticon").show();
    }
    $("body").addClass(window.clientVars.readonly ? "readonly" : "readwrite");
    padeditor.ace.callWithAce((ace) => {
      ace.ace_setEditable(!window.clientVars.readonly);
    });
    if (settings.globalUserName !== false) {
      this.notifyChangeName(settings.globalUserName);
      this.myUserInfo.name = settings.globalUserName;
      $("#myusernameedit").val(settings.globalUserName);
    }
    if (settings.globalUserColor !== false && colorutils.isCssHex(settings.globalUserColor)) {
      this.myUserInfo.globalUserColor = settings.globalUserColor;
      this.notifyChangeColor(settings.globalUserColor);
      paduserlist.setMyUserInfo(this.myUserInfo);
    }
  },
  dispose: /* @__PURE__ */ __name(() => {
    padeditor.dispose();
  }, "dispose"),
  notifyChangeName: /* @__PURE__ */ __name((newName) => {
    pad.myUserInfo.name = newName;
    pad.collabClient.updateUserInfo(pad.myUserInfo);
  }, "notifyChangeName"),
  notifyChangeColor: /* @__PURE__ */ __name((newColorId) => {
    pad.myUserInfo.colorId = newColorId;
    pad.collabClient.updateUserInfo(pad.myUserInfo);
  }, "notifyChangeColor"),
  changePadOption: /* @__PURE__ */ __name((key, value) => {
    const options = {};
    options[key] = value;
    pad.applyPadSettings(options);
    pad.collabClient.sendClientMessage(
      {
        type: "padoptions",
        options,
        changedBy: pad.myUserInfo.name || "unnamed"
      }
    );
  }, "changePadOption"),
  changePadViewOption: /* @__PURE__ */ __name((key, value) => {
    const options = {
      view: {}
    };
    options.view[key] = value;
    pad.applyPadSettings(options);
    pad.collabClient.sendClientMessage(
      {
        type: "padoptions",
        options,
        changedBy: pad.myUserInfo.name || "unnamed"
      }
    );
    pad.setMyViewOption(key, value);
  }, "changePadViewOption"),
  changeViewOption: /* @__PURE__ */ __name((key, value) => {
    const effectiveOptions = pad.getEffectivePadOptions();
    if (!effectiveOptions.view) effectiveOptions.view = {};
    effectiveOptions.view[key] = value;
    padeditor.setViewOptions(effectiveOptions.view);
  }, "changeViewOption"),
  applyPadSettings: /* @__PURE__ */ __name((opts = {}) => {
    for (const key of ["enforceSettings", "showChat", "alwaysShowChat", "chatAndUsers", "lang"]) {
      if (opts[key] == null) continue;
      pad.padOptions[key] = key === "lang" ? opts[key] : `${opts[key]}` === "true";
    }
    if (opts.view) {
      if (!pad.padOptions.view) {
        pad.padOptions.view = {};
      }
      for (const [k, v] of Object.entries(opts.view)) {
        pad.padOptions.view[k] = v;
      }
    }
    if (clientVars.enablePluginPadOptions) {
      for (const [k, v] of Object.entries(opts)) {
        if (/^ep_[a-z0-9_]+$/.test(k)) pad.padOptions[k] = v;
      }
    }
    normalizeChatOptions(pad.padOptions);
    pad.refreshPadSettingsControls();
    pad.applyOptionsChange();
  }, "applyPadSettings"),
  applyOptionsChange: /* @__PURE__ */ __name(() => {
    const effectiveOptions = pad.getEffectivePadOptions();
    padeditor.setViewOptions(effectiveOptions.view || {});
    pad.applyShowChat(effectiveOptions.showChat !== false);
    if (effectiveOptions.showChat !== false) {
      if (effectiveOptions.lang) pad.applyLanguage(effectiveOptions.lang);
      pad.applyChatAndUsers(!!effectiveOptions.chatAndUsers);
      if (!effectiveOptions.chatAndUsers) pad.applyStickyChat(!!effectiveOptions.alwaysShowChat);
    }
    pad.refreshMyViewControls();
  }, "applyOptionsChange"),
  handleOptionsChange: /* @__PURE__ */ __name((opts) => {
    pad.applyPadSettings(opts);
  }, "handleOptionsChange"),
  // caller shouldn't mutate the object
  getPadOptions: /* @__PURE__ */ __name(() => pad.padOptions, "getPadOptions"),
  suggestUserName: /* @__PURE__ */ __name((userId, name) => {
    pad.collabClient.sendClientMessage(
      {
        type: "suggestUserName",
        unnamedId: userId,
        newName: name
      }
    );
  }, "suggestUserName"),
  handleUserJoin: /* @__PURE__ */ __name((userInfo) => {
    paduserlist.userJoinOrUpdate(userInfo);
  }, "handleUserJoin"),
  handleUserUpdate: /* @__PURE__ */ __name((userInfo) => {
    paduserlist.userJoinOrUpdate(userInfo);
  }, "handleUserUpdate"),
  handleUserLeave: /* @__PURE__ */ __name((userInfo) => {
    paduserlist.userLeave(userInfo);
  }, "handleUserLeave"),
  handleClientMessage: /* @__PURE__ */ __name((msg) => {
    if (msg.type === "suggestUserName") {
      if (msg.unnamedId === pad.myUserInfo.userId && msg.newName && !pad.myUserInfo.name) {
        pad.notifyChangeName(msg.newName);
        paduserlist.setMyUserInfo(pad.myUserInfo);
      }
    } else if (msg.type === "newRevisionList") {
      padsavedrevs.newRevisionList(msg.revisionList);
    } else if (msg.type === "revisionLabel") {
      padsavedrevs.newRevisionList(msg.revisionList);
    } else if (msg.type === "padoptions") {
      const opts = msg.options;
      pad.handleOptionsChange(opts);
    }
  }, "handleClientMessage"),
  showUnacceptedCommitWarning: /* @__PURE__ */ __name(() => {
    $.gritter.add({
      title: import_html10n.default.get("pad.gritter.unacceptedCommit.title"),
      text: import_html10n.default.get("pad.gritter.unacceptedCommit.text"),
      sticky: true,
      class_name: "disconnected unsaved-warning"
    });
  }, "showUnacceptedCommitWarning"),
  handleChannelStateChange: /* @__PURE__ */ __name((newState, message) => {
    const oldFullyConnected = !!padconnectionstatus.isFullyConnected();
    const wasConnecting = padconnectionstatus.getStatus().what === "connecting";
    if (newState === "CONNECTED") {
      padeditor.enable();
      padeditbar.enable();
      padimpexp.enable();
      padconnectionstatus.connected();
    } else if (newState === "RECONNECTING") {
      padeditor.disable();
      padeditbar.disable();
      padimpexp.disable();
      padconnectionstatus.reconnecting();
    } else if (newState === "DISCONNECTED") {
      pad.diagnosticInfo.disconnectedMessage = message;
      pad.diagnosticInfo.padId = pad.getPadId();
      pad.diagnosticInfo.socket = {};
      for (const [i, value] of Object.entries(socket.socket || {})) {
        const type = typeof value;
        if (type === "string" || type === "number") {
          pad.diagnosticInfo.socket[i] = value;
        }
      }
      pad.asyncSendDiagnosticInfo();
      if (typeof window.ajlog === "string") {
        window.ajlog += `Disconnected: ${message}
`;
      }
      padeditor.disable();
      padeditbar.disable();
      padimpexp.disable();
      padconnectionstatus.disconnected(message);
      if (pad.collabClient.hasUnacceptedCommit()) pad.showUnacceptedCommitWarning();
    }
    const newFullyConnected = !!padconnectionstatus.isFullyConnected();
    if (newFullyConnected !== oldFullyConnected) {
      pad.handleIsFullyConnected(newFullyConnected, wasConnecting);
    }
  }, "handleChannelStateChange"),
  handleIsFullyConnected: /* @__PURE__ */ __name((isConnected, isInitialConnect) => {
    pad.refreshMyViewControls();
    setTimeout(() => {
      padeditbar.toggleDropDown("none");
    }, 1e3);
  }, "handleIsFullyConnected"),
  determineChatVisibility: /* @__PURE__ */ __name((asNowConnectedFeedback) => {
    pad.refreshMyViewControls();
  }, "determineChatVisibility"),
  determineChatAndUsersVisibility: /* @__PURE__ */ __name((asNowConnectedFeedback) => {
    pad.refreshMyViewControls();
  }, "determineChatAndUsersVisibility"),
  determineAuthorshipColorsVisibility: /* @__PURE__ */ __name(() => {
    pad.refreshMyViewControls();
  }, "determineAuthorshipColorsVisibility"),
  handleCollabAction: /* @__PURE__ */ __name((action) => {
    if (action === "commitPerformed") {
      padeditbar.setSyncStatus("syncing");
    } else if (action === "newlyIdle") {
      padeditbar.setSyncStatus("done");
    }
  }, "handleCollabAction"),
  asyncSendDiagnosticInfo: /* @__PURE__ */ __name(() => {
    const currentUrl = window.location.href;
    fetch(`${exports.baseURL}ep/pad/connection-diagnostic-info`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        diagnosticInfo: pad.diagnosticInfo
      })
    }).catch((error) => {
      console.error("Error sending diagnostic info:", error);
    });
  }, "asyncSendDiagnosticInfo"),
  forceReconnect: /* @__PURE__ */ __name(() => {
    $("form#reconnectform input.padId").val(pad.getPadId());
    pad.diagnosticInfo.collabDiagnosticInfo = pad.collabClient.getDiagnosticInfo();
    $("form#reconnectform input.diagnosticInfo").val(JSON.stringify(pad.diagnosticInfo));
    $("form#reconnectform input.missedChanges").val(JSON.stringify(pad.collabClient.getMissedChanges()));
    $("form#reconnectform").trigger("submit");
  }, "forceReconnect"),
  callWhenNotCommitting: /* @__PURE__ */ __name((f) => {
    pad.collabClient.callWhenNotCommitting(f);
  }, "callWhenNotCommitting"),
  getCollabRevisionNumber: /* @__PURE__ */ __name(() => pad.collabClient.getCurrentRevisionNumber(), "getCollabRevisionNumber"),
  isFullyConnected: /* @__PURE__ */ __name(() => padconnectionstatus.isFullyConnected(), "isFullyConnected"),
  addHistoricalAuthors: /* @__PURE__ */ __name((data) => {
    if (!pad.collabClient) {
      window.setTimeout(() => {
        pad.addHistoricalAuthors(data);
      }, 1e3);
    } else {
      pad.collabClient.addHistoricalAuthors(data);
    }
  }, "addHistoricalAuthors")
};
const init = /* @__PURE__ */ __name(() => pad.init(), "init");
const settings = {
  LineNumbersDisabled: false,
  noColors: false,
  useMonospaceFontGlobal: false,
  globalUserName: false,
  globalUserColor: false,
  rtlIsTrue: false,
  rtlIsExplicit: false
};
pad.settings = settings;
exports.baseURL = "";
exports.settings = settings;
exports.randomString = import_pad_utils3.randomString;
exports.getParams = getParams;
exports.pad = pad;
exports.init = init;
