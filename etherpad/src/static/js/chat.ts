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
var import_ChatMessage = __toESM(require("./ChatMessage"));
var import_pad_utils = __toESM(require("./pad_utils"));
var import_html10n = __toESM(require("./vendors/html10n"));
const padcookie = require("./pad_cookie").padcookie;
const Tinycon = require("tinycon/tinycon");
const hooks = require("./pluginfw/hooks");
const padeditor = require("./pad_editor").padeditor;
const normalize = /* @__PURE__ */ __name((s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), "normalize");
exports.chat = /* @__PURE__ */ (() => {
  let isStuck = false;
  let userAndChat = false;
  let chatMentions = 0;
  return {
    show() {
      if (pad.settings.hideChat) return;
      $("#chaticon").removeClass("visible");
      $("#chatbox").css("display", "").addClass("visible");
      this.scrollDown(true);
      chatMentions = 0;
      Tinycon.setBubble(0);
      $(".chat-gritter-msg").each(function() {
        $.gritter.remove(this.id);
      });
    },
    focus: /* @__PURE__ */ __name(() => {
      setTimeout(() => {
        $("#chatinput").trigger("focus");
      }, 100);
    }, "focus"),
    // Make chat stick to right hand side of screen
    stickToScreen(fromInitialCall, persistPreference = true) {
      if ($("#options-stickychat").prop("checked")) {
        $("#options-stickychat").prop("checked", false);
      }
      if (pad.settings.hideChat) {
        return;
      }
      this.show();
      isStuck = !isStuck || fromInitialCall;
      $("#chatbox").hide();
      setTimeout(() => {
        $("#chatbox, .sticky-container").toggleClass("stickyChat", isStuck);
        $("#chatbox").css("display", "flex");
      }, 0);
      if (persistPreference) padcookie.setPref("chatAlwaysVisible", isStuck);
      $("#options-stickychat").prop("checked", isStuck);
    },
    chatAndUsers(fromInitialCall, persistPreference = true) {
      const toEnable = $("#options-chatandusers").is(":checked");
      if (toEnable || !userAndChat || fromInitialCall) {
        this.stickToScreen(true, persistPreference);
        $("#options-stickychat").prop("checked", true);
        $("#options-chatandusers").prop("checked", true);
        $("#options-stickychat").prop("disabled", true);
        userAndChat = true;
      } else {
        $("#options-stickychat").prop("disabled", false);
        userAndChat = false;
      }
      if (persistPreference) padcookie.setPref("chatAndUsers", userAndChat);
      $("#users, .sticky-container").toggleClass("chatAndUsers popup-show stickyUsers", userAndChat);
      $("#chatbox").toggleClass("chatAndUsersChat", userAndChat);
    },
    hide() {
      if ($("#options-stickychat").prop("checked")) {
        this.stickToScreen();
        $("#options-stickychat").prop("checked", false);
      } else {
        $("#chatcounter").text("0");
        $("#chaticon").addClass("visible");
        $("#chatbox").removeClass("visible");
      }
    },
    scrollDown(force) {
      if ($("#chatbox").hasClass("visible")) {
        if (force || !this.lastMessage || !this.lastMessage.position() || this.lastMessage.position().top < $("#chattext").outerHeight() + 20) {
          $("#chattext").animate(
            { scrollTop: $("#chattext")[0].scrollHeight },
            { duration: 400, queue: false }
          );
          this.lastMessage = $("#chattext > p").eq(-1);
        }
      }
    },
    async send() {
      const text = $("#chatinput").val();
      if (text.replace(/\s+/, "").length === 0) return;
      const message = new import_ChatMessage.default(text);
      await hooks.aCallAll("chatSendMessage", Object.freeze({ message }));
      this._pad.collabClient.sendMessage({ type: "CHAT_MESSAGE", message });
      $("#chatinput").val("");
    },
    async addMessage(msg, increment, isHistoryAdd) {
      msg = import_ChatMessage.default.fromObject(msg);
      msg.time += this._pad.clientTimeOffset;
      if (!msg.authorId) {
        msg.authorId = "unknown";
        console.warn(
          'The "authorId" field of a chat message coming from the server was not present. Replacing with "unknown". This may be a bug or a database corruption.'
        );
      }
      const authorClass = /* @__PURE__ */ __name((authorId) => `author-${authorId.replace(/[^a-y0-9]/g, (c) => {
        if (c === ".") return "-";
        return `z${c.charCodeAt(0)}z`;
      })}`, "authorClass");
      const ctx = {
        authorName: msg.displayName != null ? msg.displayName : import_html10n.default.get("pad.userlist.unnamed"),
        author: msg.authorId,
        text: import_pad_utils.default.escapeHtmlWithClickableLinks(msg.text, "_blank"),
        message: msg,
        rendered: null,
        sticky: false,
        timestamp: msg.time,
        timeStr: (() => {
          let minutes = `${new Date(msg.time).getMinutes()}`;
          let hours = `${new Date(msg.time).getHours()}`;
          if (minutes.length === 1) minutes = `0${minutes}`;
          if (hours.length === 1) hours = `0${hours}`;
          return `${hours}:${minutes}`;
        })(),
        duration: 4e3
      };
      const alreadyFocused = $("#chatinput").is(":focus");
      const chatOpen = $("#chatbox").hasClass("visible");
      const wasMentioned = msg.authorId !== window.clientVars.userId && ctx.authorName !== import_html10n.default.get("pad.userlist.unnamed") && normalize(ctx.text).includes(normalize(ctx.authorName));
      if (wasMentioned && !alreadyFocused && !isHistoryAdd && !chatOpen) {
        chatMentions++;
        Tinycon.setBubble(chatMentions);
        ctx.sticky = true;
      }
      await hooks.aCallAll("chatNewMessage", ctx);
      const cls = authorClass(ctx.author);
      const chatMsg = ctx.rendered != null ? $(ctx.rendered) : $("<p>").attr("data-authorId", ctx.author).addClass(cls).append($("<b>").text(`${ctx.authorName}:`)).append($("<span>").addClass("time").addClass(cls).html(ctx.timeStr)).append(" ").append($("<div>").html(ctx.text).contents());
      chatMsg.attr("data-timestamp", String(msg.time));
      if (isHistoryAdd) chatMsg.insertAfter("#chatloadmessagesbutton");
      else $("#chattext").append(chatMsg);
      chatMsg.each((i, e) => import_html10n.default.translateElement(import_html10n.default.translations, e));
      if (increment && !isHistoryAdd) {
        let count = Number($("#chatcounter").text());
        count++;
        $("#chatcounter").text(count);
        if (!pad.settings.hideChat && !chatOpen && ctx.duration > 0) {
          const text = $("<p>").append($("<span>").addClass("author-name").text(ctx.authorName)).append($("<div>").html(ctx.text).contents());
          text.each((i, e) => import_html10n.default.translateElement(import_html10n.default.translations, e));
          $.gritter.add({
            text,
            sticky: ctx.sticky,
            time: ctx.duration,
            position: "bottom",
            class_name: "chat-gritter-msg"
          });
        }
      }
      if (!isHistoryAdd) this.scrollDown();
    },
    init(pad2) {
      this._pad = pad2;
      $("#chatinput").on("keydown", (evt) => {
        if (evt.altKey === true && evt.which === 67 || evt.which === 27) {
          $(":focus").trigger("blur");
          padeditor.ace.focus();
          evt.preventDefault();
          return false;
        }
      });
      $("#chatinput").on("click", () => {
        chatMentions = 0;
        Tinycon.setBubble(0);
      });
      const self = this;
      $("body:not(#chatinput)").on("keypress", function(evt) {
        if (evt.altKey && evt.which === 67) {
          $(this).trigger("blur");
          self.show();
          $("#chatinput").trigger("focus");
          evt.preventDefault();
        }
      });
      $("#chatinput").on("keypress", (evt) => {
        if (evt.key === "Enter" && !evt.shiftKey) {
          evt.preventDefault();
          this.send();
        }
      });
      $("#chaticon").on("click", (e) => {
        e.preventDefault();
        this.show();
      });
      $("#titlecross").on("click", (e) => {
        e.preventDefault();
        this.hide();
      });
      $("#titlesticky").on("click", (e) => {
        e.preventDefault();
        this.stickToScreen(true);
      });
      $("#chatcounter").text(0);
      $("#chatloadmessagesbutton").on("click", () => {
        const start = Math.max(this.historyPointer - 20, 0);
        const end = this.historyPointer;
        if (start === end) return;
        $("#chatloadmessagesbutton").css("display", "none");
        $("#chatloadmessagesball").css("display", "block");
        pad2.collabClient.sendMessage({ type: "GET_CHAT_MESSAGES", start, end });
        this.historyPointer = start;
      });
    }
  };
})();
