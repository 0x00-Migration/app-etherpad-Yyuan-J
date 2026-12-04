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
var import_timesliderReturnUrl = require("./timesliderReturnUrl");
var import_pad_utils = __toESM(require("./pad_utils"));
const hooks = require("./pluginfw/hooks");
const padeditor = require("./pad_editor").padeditor;
const padsavedrevs = require("./pad_savedrevs");
const _ = require("underscore");
require("./vendors/nice-select");
class ToolbarItem {
  static {
    __name(this, "ToolbarItem");
  }
  constructor(element) {
    this.$el = element;
  }
  getCommand() {
    return this.$el.attr("data-key");
  }
  getValue() {
    if (this.isSelect()) {
      return this.$el.find("select").val();
    }
  }
  setValue(val) {
    if (this.isSelect()) {
      return this.$el.find("select").val(val);
    }
  }
  getType() {
    return this.$el.attr("data-type");
  }
  isSelect() {
    return this.getType() === "select";
  }
  isButton() {
    return this.getType() === "button";
  }
  bind(callback) {
    if (this.isButton()) {
      this.$el.on("click", (event) => {
        const cmd = this.getCommand();
        const isDropdownTrigger = exports.padeditbar.dropdowns.indexOf(cmd) !== -1;
        if (isDropdownTrigger) {
          const trigger = this.$el.find("button")[0] || this.$el[0];
          if (trigger) exports.padeditbar._lastTrigger = trigger;
        }
        $(":focus").trigger("blur");
        callback(cmd, this);
        event.preventDefault();
      });
    } else if (this.isSelect()) {
      this.$el.find("select").on("change", () => {
        callback(this.getCommand(), this);
      });
    }
  }
}
const syncAnimation = (() => {
  const SYNCING = -100;
  const DONE = 100;
  let state = DONE;
  const fps = 25;
  const step = 1 / fps;
  const T_START = -0.5;
  const T_FADE = 1;
  const T_GONE = 1.5;
  const animator = import_pad_utils.default.makeAnimationScheduler(() => {
    if (state === SYNCING || state === DONE) {
      return false;
    } else if (state >= T_GONE) {
      state = DONE;
      $("#syncstatussyncing").css("display", "none");
      $("#syncstatusdone").css("display", "none");
      return false;
    } else if (state < 0) {
      state += step;
      if (state >= 0) {
        $("#syncstatussyncing").css("display", "none");
        $("#syncstatusdone").css("display", "block").css("opacity", 1);
      }
      return true;
    } else {
      state += step;
      if (state >= T_FADE) {
        $("#syncstatusdone").css("opacity", (T_GONE - state) / (T_GONE - T_FADE));
      }
      return true;
    }
  }, step * 1e3);
  return {
    syncing: /* @__PURE__ */ __name(() => {
      state = SYNCING;
      $("#syncstatussyncing").css("display", "block");
      $("#syncstatusdone").css("display", "none");
    }, "syncing"),
    done: /* @__PURE__ */ __name(() => {
      state = T_START;
      animator.scheduleAnimation();
    }, "done")
  };
})();
exports.padeditbar = new class {
  constructor() {
    this._editbarPosition = 0;
    this.commands = {};
    this.dropdowns = [];
    this._lastTrigger = null;
    this._openedPopup = false;
  }
  init() {
    $("#editbar .editbarbutton").attr("unselectable", "on");
    this.enable();
    $("#editbar [data-key]").each((i, elt) => {
      $(elt).off("click");
      new ToolbarItem($(elt)).bind((command, item) => {
        this.triggerCommand(command, item);
      });
    });
    $("#editbar .menu_left > li, #editbar .menu_right > li, #history-controls > li").filter((_i, el) => !el.hasAttribute("role")).attr("role", "presentation");
    $("#editbar .menu_left > li > a, #editbar .menu_right > li > a, #history-controls > li > a").filter((_i, el) => !el.hasAttribute("role")).attr("role", "presentation");
    $("body:not(#editorcontainerbox)").on("keydown", (evt) => {
      this._bodyKeyEvent(evt);
    });
    $("#editbar").on("change", "select", () => {
      setTimeout(() => {
        if (padeditor.ace) padeditor.ace.focus();
      }, 0);
    });
    $(".show-more-icon-btn").on("click", () => {
      const expanded = $(".toolbar").toggleClass("full-icons").hasClass("full-icons");
      $(".show-more-icon-btn").attr("aria-expanded", String(expanded));
    });
    this.checkAllIconsAreDisplayedInToolbar();
    $(window).on("resize", _.debounce(() => this.checkAllIconsAreDisplayedInToolbar(), 100));
    this._registerDefaultCommands();
    hooks.callAll("postToolbarInit", {
      toolbar: this,
      ace: padeditor.ace
    });
    $("select").niceSelect();
    $('iframe[name="ace_outer"]').contents().on("scroll", (ev) => {
      $("#editbar").toggleClass("editor-scrolled", $(ev.currentTarget).scrollTop() > 2);
    });
  }
  isEnabled() {
    return true;
  }
  disable() {
    $("#editbar").addClass("disabledtoolbar").removeClass("enabledtoolbar");
  }
  enable() {
    $("#editbar").addClass("enabledtoolbar").removeClass("disabledtoolbar");
  }
  registerCommand(cmd, callback) {
    this.commands[cmd] = callback;
    return this;
  }
  registerDropdownCommand(cmd, dropdown) {
    dropdown = dropdown || cmd;
    this.dropdowns.push(dropdown);
    this.registerCommand(cmd, () => {
      this.toggleDropDown(dropdown);
    });
  }
  registerAceCommand(cmd, callback) {
    this.registerCommand(cmd, (cmd2, ace, item) => {
      ace.callWithAce((ace2) => {
        callback(cmd2, ace2, item);
      }, cmd2, true);
    });
  }
  triggerCommand(cmd, item) {
    this._openedPopup = false;
    if (this.isEnabled() && this.commands[cmd]) {
      this.commands[cmd](cmd, padeditor.ace, item);
    }
    if (padeditor.ace && !this._openedPopup) padeditor.ace.focus();
  }
  // cb is deprecated (this function is synchronous so a callback is unnecessary).
  toggleDropDown(moduleName, cb = null) {
    let cbErr = null;
    try {
      if (moduleName === "users" && $("#users").hasClass("stickyUsers")) {
        return;
      }
      $(".nice-select").removeClass("open");
      $(".toolbar-popup").removeClass("popup-show");
      const wasAnyOpen = $(".popup.popup-show").length > 0;
      if (!wasAnyOpen && moduleName !== "none" && !this._lastTrigger) {
        const active = document.activeElement;
        if (active && active !== document.body) this._lastTrigger = active;
      }
      let openedModule = null;
      if (moduleName === "none") {
        for (const thisModuleName of this.dropdowns) {
          if (thisModuleName === "users") continue;
          const module2 = $(`#${thisModuleName}`);
          const isAForceReconnectMessage = module2.find("button#forcereconnect:visible").length > 0;
          if (isAForceReconnectMessage) continue;
          if (module2.hasClass("popup-show")) {
            $(`li[data-key=${thisModuleName}] > a`).removeClass("selected");
            module2.removeClass("popup-show");
          }
        }
      } else {
        for (const thisModuleName of this.dropdowns) {
          const module2 = $(`#${thisModuleName}`);
          if (module2.hasClass("popup-show")) {
            $(`li[data-key=${thisModuleName}] > a`).removeClass("selected");
            module2.removeClass("popup-show");
          } else if (thisModuleName === moduleName) {
            $(`li[data-key=${thisModuleName}] > a`).addClass("selected");
            module2.addClass("popup-show");
            openedModule = module2;
          }
        }
      }
      if (openedModule) {
        this._openedPopup = true;
        const target = openedModule;
        requestAnimationFrame(() => {
          if (target[0].contains(document.activeElement)) return;
          if (!target.attr("tabindex")) target.attr("tabindex", "-1");
          target[0].focus();
        });
      } else if (wasAnyOpen && $(".popup.popup-show").length === 0 && this._lastTrigger) {
        const trigger = this._lastTrigger;
        this._lastTrigger = null;
        if (document.body.contains(trigger)) trigger.focus();
      }
    } catch (err) {
      cbErr = err || new Error(err);
    } finally {
      if (cb) Promise.resolve().then(() => cb(cbErr));
    }
  }
  setSyncStatus(status) {
    if (status === "syncing") {
      syncAnimation.syncing();
    } else if (status === "done") {
      syncAnimation.done();
    }
  }
  setEmbedLinks() {
    const padUrl = window.location.href.split("?")[0];
    const params = "?showControls=true&showChat=true&showLineNumbers=true&useMonospaceFont=false";
    const props = 'width="100%" height="600" frameborder="0"';
    if ($("#readonlyinput").is(":checked")) {
      const urlParts = padUrl.split("/");
      urlParts.pop();
      const readonlyLink = `${urlParts.join("/")}/${clientVars.readOnlyId}`;
      $("#embedinput").val(`<iframe name="embed_readonly" src="${readonlyLink}${params}" ${props}></iframe>`);
      $("#linkinput").val(readonlyLink);
    } else {
      $("#embedinput").val(`<iframe name="embed_readwrite" src="${padUrl}${params}" ${props}></iframe>`);
      $("#linkinput").val(padUrl);
    }
  }
  checkAllIconsAreDisplayedInToolbar() {
    $(".toolbar").removeClass("cropped");
    $("body").removeClass("mobile-layout");
    const menuLeft = $(".toolbar .menu_left")[0];
    const menuRightWidth = 280;
    if (menuLeft && menuLeft.scrollWidth > $(".toolbar").width() - menuRightWidth || $(".toolbar").width() < 1e3) {
      $("body").addClass("mobile-layout");
    }
    if (menuLeft && menuLeft.scrollWidth > $(".toolbar").width()) {
      $(".toolbar").addClass("cropped");
    }
  }
  _bodyKeyEvent(evt) {
    if (evt.keyCode === 27 && $(".popup.popup-show").length > 0) {
      const registered = this.dropdowns;
      $(".popup.popup-show").each((_2, el) => {
        const $p = $(el);
        const id = $p.attr("id") || "";
        if (id === "users" && $p.hasClass("stickyUsers")) return;
        if (id !== "users" && id !== "" && registered.indexOf(id) !== -1) return;
        $p.removeClass("popup-show");
        if (id) $(`li[data-key="${id}"] > a`).removeClass("selected");
      });
      this.toggleDropDown("none");
      evt.preventDefault();
      return;
    }
    if (evt.keyCode === 120 && evt.altKey || evt.keyCode === 27) {
      if ($(":focus").parents(".toolbar").length === 1) {
        this.toggleDropDown("none");
        $(":focus").trigger("blur");
        if (typeof pad === "undefined") {
          $("#editorcontainerbox").trigger("focus");
        } else {
          padeditor.ace.focus();
          evt.preventDefault();
        }
      } else {
        const firstEditbarElement = $("#editbar button").first();
        $(evt.currentTarget).trigger("blur");
        firstEditbarElement.trigger("focus");
        evt.preventDefault();
      }
    }
    if ($(":focus").parents(".toolbar").length === 1) {
      if (evt.keyCode !== 39 && evt.keyCode !== 37) return;
      const focusItems = $("#editbar").find("button, select");
      if (evt.keyCode === 37) {
        if ($(".popup").is(":visible") || evt.target.localName === "input") return;
        this._editbarPosition--;
        if (this._editbarPosition === -1) this._editbarPosition = focusItems.length - 1;
        $(focusItems[this._editbarPosition]).trigger("focus");
      }
      if (evt.keyCode === 39) {
        if ($(".popup").is(":visible") || evt.target.localName === "input") return;
        this._editbarPosition++;
        if (this._editbarPosition >= focusItems.length) this._editbarPosition = 0;
        $(focusItems[this._editbarPosition]).trigger("focus");
      }
    }
  }
  _registerDefaultCommands() {
    this.registerDropdownCommand("showusers", "users");
    this.registerDropdownCommand("settings");
    this.registerDropdownCommand("connectivity");
    this.registerDropdownCommand("import_export");
    this.registerDropdownCommand("embed");
    this.registerCommand("home", () => {
      window.location.href = (0, import_getHomeUrl.getHomeUrl)(window.location.href);
    });
    this.registerCommand("settings", () => {
      this.toggleDropDown("settings");
      $("#options-stickychat").trigger("focus");
    });
    this.registerCommand("import_export", () => {
      this.toggleDropDown("import_export");
      if ($("#importfileinput").length !== 0) {
        setTimeout(() => {
          $("#importfileinput").trigger("focus");
        }, 100);
      } else {
        $(".exportlink").first().trigger("focus");
      }
    });
    this.registerCommand("showusers", () => {
      this.toggleDropDown("users");
      $("#myusernameedit").trigger("focus");
    });
    this.registerCommand("embed", () => {
      this.setEmbedLinks();
      this.toggleDropDown("embed");
      $("#linkinput").trigger("focus").trigger("select");
    });
    this.registerCommand("savedRevision", () => {
      padsavedrevs.saveNow();
    });
    this.registerCommand("showTimeSlider", () => {
      try {
        require("./pad_mode").padMode.enterHistory();
      } catch (_e) {
        document.location = `${document.location.pathname}/timeslider`;
      }
    });
    const aceAttributeCommand = /* @__PURE__ */ __name((cmd, ace) => {
      ace.ace_toggleAttributeOnSelection(cmd);
    }, "aceAttributeCommand");
    this.registerAceCommand("bold", aceAttributeCommand);
    this.registerAceCommand("italic", aceAttributeCommand);
    this.registerAceCommand("underline", aceAttributeCommand);
    this.registerAceCommand("strikethrough", aceAttributeCommand);
    this.registerAceCommand("undo", (cmd, ace) => {
      ace.ace_doUndoRedo(cmd);
    });
    this.registerAceCommand("redo", (cmd, ace) => {
      ace.ace_doUndoRedo(cmd);
    });
    this.registerAceCommand("insertunorderedlist", (cmd, ace) => {
      ace.ace_doInsertUnorderedList();
    });
    this.registerAceCommand("insertorderedlist", (cmd, ace) => {
      ace.ace_doInsertOrderedList();
    });
    this.registerAceCommand("indent", (cmd, ace) => {
      if (!ace.ace_doIndentOutdent(false)) {
        ace.ace_doInsertUnorderedList();
      }
    });
    this.registerAceCommand("outdent", (cmd, ace) => {
      ace.ace_doIndentOutdent(true);
    });
    this.registerAceCommand("clearauthorship", (cmd, ace) => {
      const rep = ace.ace_getRep();
      let doPrompt = false;
      const lastChar = rep.lines.atIndex(rep.lines.length() - 1).width - 1;
      const lastLineIndex = rep.lines.length() - 1;
      if (rep.selStart[0] === 0 && rep.selStart[1] === 0) {
        if (rep.selEnd[0] === lastLineIndex && rep.selEnd[1] === lastChar) {
          doPrompt = true;
        }
      }
      if (!(rep.selStart && rep.selEnd) || ace.ace_isCaret() || doPrompt) {
        if (window.confirm(html10n.get("pad.editbar.clearcolors"))) {
          ace.ace_performDocumentApplyAttributesToCharRange(0, ace.ace_getRep().alltext.length, [
            ["author", ""]
          ]);
        }
      } else {
        ace.ace_setAttributeOnSelection("author", "");
      }
    });
    this.registerCommand("timeslider_returnToPad", (cmd) => {
      document.location = (0, import_timesliderReturnUrl.getReturnToPadUrl)(document.referrer, document.location.href);
    });
  }
}();
