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
var pad_utils_exports = {};
__export(pad_utils_exports, {
  Cookies: () => Cookies,
  default: () => pad_utils_default,
  randomString: () => randomString
});
module.exports = __toCommonJS(pad_utils_exports);
var import_ace2_common = require("./ace2_common");
var Security = __toESM(require("./security"));
var import_js_cookie = __toESM(require("js-cookie"));
const randomString = /* @__PURE__ */ __name((len) => {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  len = len || 20;
  const maxUnbiased = 256 - 256 % chars.length;
  let randomstring = "";
  while (randomstring.length < len) {
    const bytes = new Uint8Array(len - randomstring.length);
    globalThis.crypto.getRandomValues(bytes);
    for (const b of bytes) {
      if (b >= maxUnbiased) continue;
      randomstring += chars[b % chars.length];
      if (randomstring.length === len) break;
    }
  }
  return randomstring;
}, "randomString");
const wordCharRegex = new RegExp(`[${[
  "0-9",
  "A-Z",
  "a-z",
  "\xC0-\xD6",
  "\xD8-\xF6",
  "\xF8-\xFF",
  "\u0100-\u1FFF",
  "\u3040-\u9FFF",
  "\uF900-\uFDFF",
  "\uFE70-\uFEFE",
  "\uFF10-\uFF19",
  "\uFF21-\uFF3A",
  "\uFF41-\uFF5A",
  "\uFF66-\uFFDC"
].join("")}]`);
const urlRegex = (() => {
  const urlChar = `[-:@_.,~%+/?=&#!;()\\[\\]$'*${wordCharRegex.source.slice(1, -1)}]`;
  const postUrlPunct = "[:.,;?!)\\]'*]";
  const withAuth = `(?:${[
    "(?:x-)?man",
    "afp",
    "file",
    "ftps?",
    "gopher",
    "https?",
    "nfs",
    "sftp",
    "smb",
    "txmt"
  ].join("|")})://`;
  const withoutAuth = `(?:${[
    "about",
    "geo",
    "mailto",
    "tel"
  ].join("|")}):`;
  return new RegExp(
    `(?:${withAuth}|${withoutAuth}|www\\.)${urlChar}*(?!${postUrlPunct})${urlChar}`,
    "g"
  );
})();
const base64url = /^(?=(?:.{4})*$)[A-Za-z0-9_-]*(?:[AQgw]==|[AEIMQUYcgkosw048]=)?$/;
class PadUtils {
  static {
    __name(this, "PadUtils");
  }
  urlRegex;
  wordCharRegex;
  warnDeprecatedFlags;
  globalExceptionHandler = null;
  constructor() {
    this.warnDeprecatedFlags = {
      disabledForTestingOnly: false
    };
    this.wordCharRegex = wordCharRegex;
    this.urlRegex = urlRegex;
  }
  /**
   * Prints a warning message followed by a stack trace (to make it easier to figure out what code
   * is using the deprecated function).
   *
   * Identical deprecation warnings (as determined by the stack trace, if available) are rate
   * limited to avoid log spam.
   *
   * Most browsers include UI widget to examine the stack at the time of the warning, but this
   * includes the stack in the log message for a couple of reasons:
   *   - This makes it possible to see the stack if the code runs in Node.js.
   *   - Users are more likely to paste the stack in bug reports they might file.
   *
   * @param {...*} args - Passed to `padutils.warnDeprecated.logger.warn` (or `console.warn` if no
   *     logger is set), with a stack trace appended if available.
   */
  warnDeprecated = /* @__PURE__ */ __name((...args) => {
    if (this.warnDeprecatedFlags.disabledForTestingOnly) return;
    const err = new Error();
    if (Error.captureStackTrace) Error.captureStackTrace(err, this.warnDeprecated);
    err.name = "";
    if (typeof err.stack === "string") {
      if (this.warnDeprecatedFlags._rl == null) {
        this.warnDeprecatedFlags._rl = { prevs: /* @__PURE__ */ new Map(), now: /* @__PURE__ */ __name(() => Date.now(), "now"), period: 10 * 60 * 1e3 };
      }
      const rl = this.warnDeprecatedFlags._rl;
      const now = rl.now();
      const prev = rl.prevs.get(err.stack);
      if (prev != null && now - prev < rl.period) return;
      rl.prevs.set(err.stack, now);
    }
    if (err.stack) args.push(err.stack);
    (this.warnDeprecatedFlags.logger || console).warn(...args);
  }, "warnDeprecated");
  escapeHtml = /* @__PURE__ */ __name((x) => Security.escapeHTML(String(x)), "escapeHtml");
  uniqueId = /* @__PURE__ */ __name(() => {
    const pad = require("./pad").pad;
    const encodeNum = /* @__PURE__ */ __name((n, width) => (Array(width + 1).join("0") + Number(n).toString(35)).slice(-width), "encodeNum");
    return [
      pad.getClientIp(),
      encodeNum(+/* @__PURE__ */ new Date(), 7),
      encodeNum(Math.floor(Math.random() * 1e9), 4)
    ].join(".");
  }, "uniqueId");
  // e.g. "Thu Jun 18 2009 13:09"
  simpleDateTime = /* @__PURE__ */ __name((date) => {
    const d = /* @__PURE__ */ new Date(+date);
    const dayOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
    const month = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec"
    ][d.getMonth()];
    const dayOfMonth = d.getDate();
    const year = d.getFullYear();
    const hourmin = `${d.getHours()}:${`0${d.getMinutes()}`.slice(-2)}`;
    return `${dayOfWeek} ${month} ${dayOfMonth} ${year} ${hourmin}`;
  }, "simpleDateTime");
  // returns null if no URLs, or [[startIndex1, url1], [startIndex2, url2], ...]
  findURLs = /* @__PURE__ */ __name((text) => {
    const urlRegex2 = new RegExp(this.urlRegex, "g");
    urlRegex2.lastIndex = 0;
    let urls = null;
    let execResult;
    while (execResult = urlRegex2.exec(text)) {
      urls = urls || [];
      const startIndex = execResult.index;
      const url = execResult[0];
      urls.push([startIndex, url]);
    }
    return urls;
  }, "findURLs");
  escapeHtmlWithClickableLinks = /* @__PURE__ */ __name((text, target) => {
    let idx = 0;
    const pieces = [];
    const urls = this.findURLs(text);
    const advanceTo = /* @__PURE__ */ __name((i) => {
      if (i > idx) {
        pieces.push(Security.escapeHTML(text.substring(idx, i)));
        idx = i;
      }
    }, "advanceTo");
    if (urls) {
      for (let j = 0; j < urls.length; j++) {
        const startIndex = urls[j][0];
        const href = urls[j][1];
        advanceTo(startIndex);
        pieces.push(
          "<a ",
          target ? `target="${Security.escapeHTMLAttribute(target)}" ` : "",
          'href="',
          Security.escapeHTMLAttribute(href),
          '" rel="noreferrer noopener">'
        );
        advanceTo(startIndex + href.length);
        pieces.push("</a>");
      }
    }
    advanceTo(text.length);
    return pieces.join("");
  }, "escapeHtmlWithClickableLinks");
  bindEnterAndEscape = /* @__PURE__ */ __name((node, onEnter, onEscape) => {
    if (onEnter) {
      node.on("keypress", (evt) => {
        if (evt.which === 13) {
          onEnter(evt);
        }
      });
    }
    if (onEscape) {
      node.on("keydown", (evt) => {
        if (evt.which === 27) {
          onEscape(evt);
        }
      });
    }
  }, "bindEnterAndEscape");
  timediff = /* @__PURE__ */ __name((d) => {
    const pad = require("./pad").pad;
    const format = /* @__PURE__ */ __name((n, word) => {
      n = Math.round(n);
      return `${n} ${word}${n !== 1 ? "s" : ""} ago`;
    }, "format");
    d = Math.max(0, (+/* @__PURE__ */ new Date() - +d - pad.clientTimeOffset) / 1e3);
    if (d < 60) {
      return format(d, "second");
    }
    d /= 60;
    if (d < 60) {
      return format(d, "minute");
    }
    d /= 60;
    if (d < 24) {
      return format(d, "hour");
    }
    d /= 24;
    return format(d, "day");
  }, "timediff");
  makeAnimationScheduler = /* @__PURE__ */ __name((funcToAnimateOneStep, stepTime, stepsAtOnce) => {
    if (stepsAtOnce === void 0) {
      stepsAtOnce = 1;
    }
    let animationTimer = null;
    const scheduleAnimation = /* @__PURE__ */ __name(() => {
      if (!animationTimer) {
        animationTimer = window.setTimeout(() => {
          animationTimer = null;
          let n = stepsAtOnce;
          let moreToDo = true;
          while (moreToDo && n > 0) {
            moreToDo = funcToAnimateOneStep();
            n--;
          }
          if (moreToDo) {
            scheduleAnimation();
          }
        }, stepTime * stepsAtOnce);
      }
    }, "scheduleAnimation");
    return { scheduleAnimation };
  }, "makeAnimationScheduler");
  makeFieldLabeledWhenEmpty = /* @__PURE__ */ __name((field, labelText) => {
    field = $(field);
    const clear = /* @__PURE__ */ __name(() => {
      field.addClass("editempty");
      field.val(labelText);
    }, "clear");
    field.focus(() => {
      if (field.hasClass("editempty")) {
        field.val("");
      }
      field.removeClass("editempty");
    });
    field.on("blur", () => {
      if (!field.val()) {
        clear();
      }
    });
    return {
      clear
    };
  }, "makeFieldLabeledWhenEmpty");
  getCheckbox = /* @__PURE__ */ __name((node) => $(node).is(":checked"), "getCheckbox");
  setCheckbox = /* @__PURE__ */ __name((node, value) => {
    $(node).prop("checked", !!value);
  }, "setCheckbox");
  bindCheckboxChange = /* @__PURE__ */ __name((node, func) => {
    $(node).on("change", func);
  }, "bindCheckboxChange");
  encodeUserId = /* @__PURE__ */ __name((userId) => userId.replace(/[^a-y0-9]/g, (c) => {
    if (c === ".") return "-";
    return `z${c.charCodeAt(0)}z`;
  }), "encodeUserId");
  decodeUserId = /* @__PURE__ */ __name((encodedUserId) => encodedUserId.replace(/[a-y0-9]+|-|z.+?z/g, (cc) => {
    if (cc === "-") {
      return ".";
    } else if (cc.charAt(0) === "z") {
      return String.fromCharCode(Number(cc.slice(1, -1)));
    } else {
      return cc;
    }
  }), "decodeUserId");
  /**
   * Returns whether a string has the expected format to be used as a secret token identifying an
   * author. The format is defined as: 't.' followed by a non-empty base64url string (RFC 4648
   * section 5 with padding).
   *
   * Being strict about what constitutes a valid token enables unambiguous extensibility (e.g.,
   * conditional transformation of a token to a database key in a way that does not allow a
   * malicious user to impersonate another user).
   */
  isValidAuthorToken = /* @__PURE__ */ __name((t) => {
    if (typeof t !== "string" || !t.startsWith("t.")) return false;
    const v = t.slice(2);
    return v.length > 0 && base64url.test(v);
  }, "isValidAuthorToken");
  /**
   * Returns a string that can be used in the `token` cookie as a secret that authenticates a
   * particular author.
   */
  generateAuthorToken = /* @__PURE__ */ __name(() => `t.${randomString()}`, "generateAuthorToken");
  _seenErrors = /* @__PURE__ */ new Set();
  setupGlobalExceptionHandler = /* @__PURE__ */ __name(() => {
    if (this.globalExceptionHandler == null) {
      this.globalExceptionHandler = (e) => {
        let type;
        let err;
        let msg, url, linenumber;
        if (e instanceof ErrorEvent) {
          type = "Uncaught exception";
          err = e.error || {};
          ({ message: msg, filename: url, lineno: linenumber } = e);
        } else if (e instanceof PromiseRejectionEvent) {
          type = "Unhandled Promise rejection";
          err = e.reason || {};
          ({ message: msg = "unknown", fileName: url = "unknown", lineNumber: linenumber = -1 } = err);
        } else {
          throw new Error(`unknown event: ${e.toString()}`);
        }
        if (err.name != null && msg !== err.name && !msg.startsWith(`${err.name}: `)) {
          msg = `${err.name}: ${msg}`;
        }
        const source = url || err.stack || "";
        if (/^(moz|chrome|safari)-extension:\/\//.test(source)) return;
        const errorId = randomString(20);
        const errorKey = `${type}:${msg}:${url}:${linenumber}`;
        const msgAlreadyVisible = this._seenErrors.has(errorKey);
        if (!msgAlreadyVisible) {
          this._seenErrors.add(errorKey);
          const isProduction = window.clientVars?.mode !== "development";
          const errorMsg = isProduction ? [
            $("<p>").append($("<b>").text("Please press and hold Ctrl and press F5 to reload this page")),
            $("<p>").text("If the problem persists, please contact your webmaster.").append($("<br>")).append($("<span>").css("font-size", ".8em").text(`ErrorId: ${errorId}`))
          ] : (() => {
            const txt = document.createTextNode.bind(document);
            return [
              $("<p>").append($("<b>").text("Please press and hold Ctrl and press F5 to reload this page")),
              $("<p>").text("If the problem persists, please send this error message to your webmaster:"),
              $("<div>").css("text-align", "left").css("font-size", ".8em").css("margin-top", "1em").append($("<b>").addClass("error-msg").text(msg)).append($("<br>")).append(txt(`at ${url} at line ${linenumber}`)).append($("<br>")).append(txt(`ErrorId: ${errorId}`)).append($("<br>")).append(txt(type)).append($("<br>")).append(txt(`URL: ${window.location.href}`)).append($("<br>")).append(txt(`UserAgent: ${navigator.userAgent}`)).append($("<br>"))
            ];
          })();
          $.gritter.add({
            title: "An error occurred",
            text: errorMsg,
            class_name: "error",
            position: "bottom",
            sticky: true
          });
        }
        $.post("../jserror", {
          errorInfo: JSON.stringify({
            errorId,
            type,
            msg,
            url: window.location.href,
            source: url,
            linenumber,
            userAgent: navigator.userAgent,
            stack: err.stack
          })
        });
      };
      window.onerror = null;
      window.addEventListener("error", this.globalExceptionHandler);
      window.addEventListener("unhandledrejection", this.globalExceptionHandler);
    }
  }, "setupGlobalExceptionHandler");
  binarySearch = import_ace2_common.binarySearch;
}
const inThirdPartyIframe = /* @__PURE__ */ __name(() => {
  try {
    return !window.top.location.hostname;
  } catch (e) {
    return true;
  }
}, "inThirdPartyIframe");
let Cookies;
if (typeof window !== "undefined") {
  Cookies = import_js_cookie.default.withAttributes({
    // Use `SameSite=Lax`, unless Etherpad is embedded in an iframe from another site in which case
    // use `SameSite=None`. For iframes from another site, only `None` has a chance of working
    // because the cookies are third-party (not same-site). Many browsers/users block third-party
    // cookies, but maybe blocked is better than definitely blocked (which would happen with `Lax`
    // or `Strict`). Note: `None` will not work unless secure is true.
    //
    // `Strict` is not used because it has few security benefits but significant usability drawbacks
    // vs. `Lax`. See https://stackoverflow.com/q/41841880 for discussion.
    sameSite: inThirdPartyIframe() ? "None" : "Lax",
    secure: window.location.protocol === "https:"
  });
}
var pad_utils_default = new PadUtils();
