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
var import_getHomeUrl = require("./getHomeUrl");
var import_pad_utils = __toESM(require("./pad_utils"));
var import_html10n = __toESM(require("../js/vendors/html10n"));
const Ace2Editor = require("./ace").Ace2Editor;
const skinVariants = require("./skin_variants");
const padeditor = /* @__PURE__ */ (() => {
  let pad = void 0;
  let settings = void 0;
  const self = {
    ace: null,
    // this is accessed directly from other files
    viewZoom: 100,
    init: /* @__PURE__ */ __name(async (initialViewOptions, _pad) => {
      pad = _pad;
      settings = pad.settings;
      self.ace = new Ace2Editor();
      await self.ace.init("editorcontainer", "");
      $("#editorloadingbox").hide();
      const $outerdoc = $('iframe[name="ace_outer"]').contents().find("#outerdocbody");
      $outerdoc.find("#sidedivinner").on("click", "div", function() {
        const targetLineNumber = $(this).index() + 1;
        window.location.hash = `L${targetLineNumber}`;
      });
      exports.focusOnLine(self.ace);
      self.ace.setProperty("wraps", true);
      self.initViewOptions();
      self.setViewOptions(initialViewOptions);
      $("#viewbarcontents").show();
    }, "init"),
    initViewOptions: /* @__PURE__ */ __name(() => {
      import_pad_utils.default.bindCheckboxChange($("#options-disablechat"), () => {
        pad.setMyViewOption("showChat", !import_pad_utils.default.getCheckbox($("#options-disablechat")));
      });
      import_pad_utils.default.bindCheckboxChange($("#options-stickychat"), () => {
        pad.setMyViewOption("alwaysShowChat", import_pad_utils.default.getCheckbox($("#options-stickychat")));
      });
      import_pad_utils.default.bindCheckboxChange($("#options-chatandusers"), () => {
        pad.setMyViewOption("chatAndUsers", import_pad_utils.default.getCheckbox($("#options-chatandusers")));
      });
      import_pad_utils.default.bindCheckboxChange($("#options-colorscheck"), () => {
        pad.setMyViewOption("showAuthorColors", import_pad_utils.default.getCheckbox($("#options-colorscheck")));
      });
      import_pad_utils.default.bindCheckboxChange($("#options-fadeauthorcheck"), () => {
        pad.setMyViewOption(
          "fadeInactiveAuthorColors",
          import_pad_utils.default.getCheckbox($("#options-fadeauthorcheck"))
        );
      });
      import_pad_utils.default.bindCheckboxChange($("#options-linenoscheck"), () => {
        pad.setMyViewOption("showLineNumbers", import_pad_utils.default.getCheckbox($("#options-linenoscheck")));
      });
      import_pad_utils.default.bindCheckboxChange($("#options-rtlcheck"), () => {
        pad.setMyViewOption("rtlIsTrue", import_pad_utils.default.getCheckbox($("#options-rtlcheck")));
      });
      $("#viewfontmenu").on("change", () => {
        pad.setMyViewOption("padFontFamily", $("#viewfontmenu").val());
      });
      $("#languagemenu").on("change", () => {
        pad.setMyViewLanguage($("#languagemenu").val());
      });
      import_pad_utils.default.bindCheckboxChange($("#padsettings-enforcecheck"), () => {
        pad.changePadOption("enforceSettings", import_pad_utils.default.getCheckbox($("#padsettings-enforcecheck")));
      });
      import_pad_utils.default.bindCheckboxChange($("#padsettings-options-disablechat"), () => {
        pad.changePadOption("showChat", !import_pad_utils.default.getCheckbox($("#padsettings-options-disablechat")));
      });
      import_pad_utils.default.bindCheckboxChange($("#padsettings-options-stickychat"), () => {
        pad.changePadOption(
          "alwaysShowChat",
          import_pad_utils.default.getCheckbox($("#padsettings-options-stickychat"))
        );
      });
      import_pad_utils.default.bindCheckboxChange($("#padsettings-options-chatandusers"), () => {
        pad.changePadOption(
          "chatAndUsers",
          import_pad_utils.default.getCheckbox($("#padsettings-options-chatandusers"))
        );
      });
      import_pad_utils.default.bindCheckboxChange($("#padsettings-options-linenoscheck"), () => {
        pad.changePadViewOption(
          "showLineNumbers",
          import_pad_utils.default.getCheckbox($("#padsettings-options-linenoscheck"))
        );
      });
      import_pad_utils.default.bindCheckboxChange($("#padsettings-options-colorscheck"), () => {
        pad.changePadViewOption(
          "showAuthorColors",
          import_pad_utils.default.getCheckbox("#padsettings-options-colorscheck")
        );
      });
      import_pad_utils.default.bindCheckboxChange($("#padsettings-options-fadeauthorcheck"), () => {
        pad.changePadViewOption(
          "fadeInactiveAuthorColors",
          import_pad_utils.default.getCheckbox("#padsettings-options-fadeauthorcheck")
        );
      });
      import_pad_utils.default.bindCheckboxChange($("#padsettings-options-rtlcheck"), () => {
        pad.changePadViewOption(
          "rtlIsTrue",
          import_pad_utils.default.getCheckbox($("#padsettings-options-rtlcheck"))
        );
      });
      import_html10n.default.bind("localized", () => {
        $("#languagemenu").val(import_html10n.default.getLanguage());
        $("#padsettings-languagemenu").val(import_html10n.default.getLanguage());
      });
      $("#padsettings-viewfontmenu").on("change", () => {
        pad.changePadViewOption("padFontFamily", $("#padsettings-viewfontmenu").val());
      });
      import_pad_utils.default.bindCheckboxChange($("#options-darkmode"), () => {
        const isDark = import_pad_utils.default.getCheckbox($("#options-darkmode"));
        skinVariants.setDarkModeInLocalStorage(isDark);
        if (isDark) {
          skinVariants.updateSkinVariantsClasses(
            ["super-dark-editor", "dark-background", "super-dark-toolbar"]
          );
        } else {
          skinVariants.updateSkinVariantsClasses(
            ["super-light-toolbar super-light-editor light-background"]
          );
        }
      });
      $("#delete-pad-with-token").prop(
        "hidden",
        !!window.clientVars?.canDeleteWithoutToken
      );
      $("#delete-pad").prop(
        "hidden",
        !window.clientVars?.canDeletePad
      );
      $("#delete-pad-token-submit").on("click", () => {
        const token = String($("#delete-pad-token-input").val() || "").trim();
        if (!token) return;
        if (!window.confirm(import_html10n.default.get("pad.delete.confirm"))) return;
        let handled = false;
        pad.socket.on("message", (data) => {
          if (data && data.disconnect === "deleted") {
            handled = true;
            window.location.href = (0, import_getHomeUrl.getHomeUrl)(window.location.href);
          }
        });
        pad.socket.on("shout", (data) => {
          handled = true;
          const payload = data?.data?.payload?.message;
          const msg = payload?.messageKey ? import_html10n.default.get(payload.messageKey) : payload?.message;
          if (msg) window.alert(msg);
        });
        pad.collabClient.sendMessage({
          type: "PAD_DELETE",
          data: { padId: pad.getPadId(), deletionToken: token }
        });
        setTimeout(() => {
          if (!handled) window.location.href = (0, import_getHomeUrl.getHomeUrl)(window.location.href);
        }, 5e3);
      });
      $("#delete-pad").on("click", () => {
        if (window.confirm(import_html10n.default.get("pad.delete.confirm"))) {
          let handled = false;
          pad.socket.on("message", (data) => {
            if (data && data.disconnect === "deleted") {
              handled = true;
              window.location.href = (0, import_getHomeUrl.getHomeUrl)(window.location.href);
            }
          });
          pad.socket.on("shout", (data) => {
            handled = true;
            const payload = data?.data?.payload?.message;
            const msg = payload?.messageKey ? import_html10n.default.get(payload.messageKey) : payload?.message;
            if (msg) window.alert(msg);
          });
          pad.collabClient.sendMessage({ type: "PAD_DELETE", data: { padId: pad.getPadId() } });
          setTimeout(() => {
            if (!handled) window.location.href = (0, import_getHomeUrl.getHomeUrl)(window.location.href);
          }, 5e3);
        }
      });
      import_html10n.default.bind("localized", () => {
        $("input[data-l10n-id]").each((key, input) => {
          input = $(input);
          if (input.hasClass("editempty")) {
            input.val(import_html10n.default.get(input.attr("data-l10n-id")));
          }
        });
      });
      $("#padsettings-languagemenu").val(import_html10n.default.getLanguage());
      $("#padsettings-languagemenu").on("change", () => {
        pad.changePadOption("lang", $("#padsettings-languagemenu").val());
      });
      if (pad.canEditPadSettings()) {
        $("#pad-settings-section").prop("hidden", false);
        $(".settings-sections").addClass("has-pad-settings");
      }
    }, "initViewOptions"),
    setViewOptions: /* @__PURE__ */ __name((newOptions) => {
      const getOption = /* @__PURE__ */ __name((key, defaultValue) => {
        const value = String(newOptions[key]);
        if (value === "true") return true;
        if (value === "false") return false;
        return defaultValue;
      }, "getOption");
      let v;
      v = getOption("rtlIsTrue", "rtl" === import_html10n.default.getDirection());
      self.ace.setProperty("rtlIsTrue", v);
      import_pad_utils.default.setCheckbox($("#options-rtlcheck"), v);
      v = getOption("showLineNumbers", true);
      self.ace.setProperty("showslinenumbers", v);
      import_pad_utils.default.setCheckbox($("#options-linenoscheck"), v);
      v = getOption("showAuthorColors", true);
      self.ace.setProperty("showsauthorcolors", v);
      $("#chattext").toggleClass("authorColors", v);
      $('iframe[name="ace_outer"]').contents().find("#sidedivinner").toggleClass("authorColors", v);
      import_pad_utils.default.setCheckbox($("#options-colorscheck"), v);
      v = getOption("fadeInactiveAuthorColors", true);
      self.ace.setProperty("fadeInactiveAuthorColors", v);
      import_pad_utils.default.setCheckbox($("#options-fadeauthorcheck"), v);
      if (settings.noColors !== false) {
        self.ace.setProperty("showsauthorcolors", !settings.noColors);
      }
      self.ace.setProperty("textface", newOptions.padFontFamily || "");
      $("#viewfontmenu").val(newOptions.padFontFamily || "");
      if ($("select").niceSelect) $("select").niceSelect("update");
    }, "setViewOptions"),
    dispose: /* @__PURE__ */ __name(() => {
      if (self.ace) {
        self.ace.destroy();
        self.ace = null;
      }
    }, "dispose"),
    enable: /* @__PURE__ */ __name(() => {
      if (self.ace) {
        self.ace.setEditable(true);
      }
    }, "enable"),
    disable: /* @__PURE__ */ __name(() => {
      if (self.ace) {
        self.ace.setEditable(false);
      }
    }, "disable"),
    restoreRevisionText: /* @__PURE__ */ __name((dataFromServer) => {
      pad.addHistoricalAuthors(dataFromServer.historicalAuthorData);
      self.ace.importAText(dataFromServer.atext, dataFromServer.apool, true);
    }, "restoreRevisionText")
  };
  return self;
})();
exports.padeditor = padeditor;
const getHashedLineNumber = /* @__PURE__ */ __name(() => {
  const lineNumber = window.location.hash.substr(1);
  if (!lineNumber || lineNumber[0] !== "L") return null;
  const lineNumberInt = parseInt(lineNumber.substr(1));
  return Number.isInteger(lineNumberInt) && lineNumberInt > 0 ? lineNumberInt : null;
}, "getHashedLineNumber");
const focusOnHashedLine = /* @__PURE__ */ __name((ace, lineNumberInt) => {
  const $aceOuter = $('iframe[name="ace_outer"]');
  const $outerdoc = $aceOuter.contents().find("#outerdocbody");
  const $inner = $aceOuter.contents().find("iframe").contents().find("#innerdocbody");
  const line = $inner.find(`div:nth-child(${lineNumberInt})`);
  if (line.length === 0) return false;
  let offsetTop = line.offset().top;
  offsetTop += parseInt($outerdoc.css("padding-top").replace("px", ""));
  const hasMobileLayout = $("body").hasClass("mobile-layout");
  if (!hasMobileLayout) offsetTop += parseInt($inner.css("padding-top").replace("px", ""));
  const $outerdocHTML = $aceOuter.contents().find("#outerdocbody").parent();
  $outerdoc.css({ top: `${offsetTop}px` });
  $outerdocHTML.scrollTop(offsetTop);
  const node = line[0];
  ace.callWithAce((ace2) => {
    const selection = {
      startPoint: {
        index: 0,
        focusAtStart: true,
        maxIndex: 1,
        node
      },
      endPoint: {
        index: 0,
        focusAtStart: true,
        maxIndex: 1,
        node
      }
    };
    ace2.ace_setSelection(selection);
  });
  return true;
}, "focusOnHashedLine");
exports.focusOnLine = (ace) => {
  const lineNumberInt = getHashedLineNumber();
  if (lineNumberInt == null) return;
  const $aceOuter = $('iframe[name="ace_outer"]');
  const getCurrentTargetOffset = /* @__PURE__ */ __name(() => {
    const $inner = $aceOuter.contents().find("iframe").contents().find("#innerdocbody");
    const line = $inner.find(`div:nth-child(${lineNumberInt})`);
    if (line.length === 0) return null;
    return line.offset().top;
  }, "getCurrentTargetOffset");
  const maxSettleDuration = 1e4;
  const minSettleDuration = 2e3;
  const settleInterval = 250;
  const stableTicksRequired = 4;
  const offsetEpsilon = 1;
  const missingTicksRequired = 8;
  const startTime = Date.now();
  let intervalId = null;
  let lastOffset = null;
  let stableTicks = 0;
  let missingTicks = 0;
  const userEventNames = ["wheel", "touchmove", "keydown", "mousedown"];
  const docs = [];
  const stop = /* @__PURE__ */ __name(() => {
    if (intervalId != null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
    for (const doc of docs) {
      for (const name of userEventNames) doc.removeEventListener(name, stop, true);
    }
    docs.length = 0;
  }, "stop");
  const focusUntilStable = /* @__PURE__ */ __name(() => {
    if (Date.now() - startTime >= maxSettleDuration) {
      stop();
      return;
    }
    const currentOffsetTop = getCurrentTargetOffset();
    if (currentOffsetTop == null) {
      missingTicks += 1;
      if (missingTicks >= missingTicksRequired) stop();
      return;
    }
    missingTicks = 0;
    focusOnHashedLine(ace, lineNumberInt);
    if (lastOffset != null && Math.abs(currentOffsetTop - lastOffset) < offsetEpsilon) {
      stableTicks += 1;
      if (stableTicks >= stableTicksRequired && Date.now() - startTime >= minSettleDuration) {
        stop();
      }
    } else {
      stableTicks = 0;
    }
    lastOffset = currentOffsetTop;
  }, "focusUntilStable");
  focusUntilStable();
  intervalId = window.setInterval(focusUntilStable, settleInterval);
  const outerDoc = $aceOuter.contents()[0];
  const innerIframe = $aceOuter.contents().find("iframe")[0];
  const innerDoc = innerIframe?.contentDocument;
  for (const doc of [outerDoc, innerDoc]) {
    if (!doc) continue;
    docs.push(doc);
    for (const name of userEventNames) doc.addEventListener(name, stop, true);
  }
};
