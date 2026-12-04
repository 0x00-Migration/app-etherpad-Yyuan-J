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
var import_Builder = require("./Builder");
var import_AttributeMap = __toESM(require("./AttributeMap"));
var import_pad_utils = __toESM(require("./pad_utils"));
var import_Changeset = require("./Changeset");
var import_skiplist = __toESM(require("./skiplist"));
var import_scroll = __toESM(require("./scroll"));
var import_AttributePool = __toESM(require("./AttributePool"));
var import_SmartOpAssembler = require("./SmartOpAssembler");
var import_Op = __toESM(require("./Op"));
var import_ChangesetUtils = require("./ChangesetUtils");
let documentAttributeManager;
const browser = require("./vendors/browser");
const Ace2Common = require("./ace2_common");
const $ = require("./rjquery").$;
const isNodeText = Ace2Common.isNodeText;
const getAssoc = Ace2Common.getAssoc;
const setAssoc = Ace2Common.setAssoc;
const noop = Ace2Common.noop;
const hooks = require("./pluginfw/hooks");
function Ace2Inner(editorInfo, cssManagers) {
  const makeChangesetTracker = require("./changesettracker").makeChangesetTracker;
  const colorutils = require("./colorutils").colorutils;
  const makeContentCollector = require("./contentcollector").makeContentCollector;
  const domline = require("./domline").domline;
  const linestylefilter = require("./linestylefilter").linestylefilter;
  const undoModule = require("./undomodule").undoModule;
  const AttributeManager = require("./AttributeManager");
  const DEBUG = false;
  const THE_TAB = "    ";
  const MAX_LIST_LEVEL = 16;
  const FORMATTING_STYLES = ["bold", "italic", "underline", "strikethrough"];
  const SELECT_BUTTON_CLASS = "selected";
  let thisAuthor = "";
  let disposed = false;
  const outerWin = document.getElementsByName("ace_outer")[0];
  const targetDoc = outerWin.contentWindow.document.getElementsByName("ace_inner")[0].contentWindow.document;
  const targetBody = targetDoc.body;
  const focus = /* @__PURE__ */ __name(() => {
    targetBody.focus();
  }, "focus");
  const outerDoc = outerWin.contentWindow.document;
  const sideDiv = outerDoc.getElementById("sidediv");
  const lineMetricsDiv = outerDoc.getElementById("linemetricsdiv");
  const sideDivInner = outerDoc.getElementById("sidedivinner");
  const appendNewSideDivLine = /* @__PURE__ */ __name(() => {
    const lineDiv = outerDoc.createElement("div");
    sideDivInner.appendChild(lineDiv);
    const lineSpan = outerDoc.createElement("span");
    lineSpan.classList.add("line-number");
    lineSpan.appendChild(outerDoc.createTextNode(sideDivInner.children.length));
    lineDiv.appendChild(lineSpan);
  }, "appendNewSideDivLine");
  appendNewSideDivLine();
  const scroll = new import_scroll.default(outerWin);
  let outsideKeyDown = noop;
  let outsideKeyPress = /* @__PURE__ */ __name((e) => true, "outsideKeyPress");
  let outsideNotifyDirty = noop;
  const rep = {
    /**
     * The contents of the document. Each entry in this skip list is an object representing a
     * line (actually paragraph) of text. The line objects are created by createDomLineEntry().
     */
    lines: new import_skiplist.default(),
    /**
     * Start of the selection. Represented as an array of two non-negative numbers that point to the
     * first character of the selection: [zeroBasedLineNumber, zeroBasedColumnNumber]. Notes:
     *   - There is an implicit newline character (not actually stored) at the end of every line.
     *     Because of this, a selection that starts at the end of a line (column number equals the
     *     number of characters in the line, not including the implicit newline) is not equivalent
     *     to a selection that starts at the beginning of the next line. The same goes for the
     *     selection end.
     *   - If there are N lines, [N, 0] is valid for the start of the selection. [N, 0] indicates
     *     that the selection starts just after the implicit newline at the end of the document's
     *     last line (if the document has any lines). The same goes for the end of the selection.
     *   - If a line starts with a line marker, a selection that starts at the beginning of the line
     *     may start either immediately before (column = 0) or immediately after (column = 1) the
     *     line marker, and the two are considered to be semantically equivalent. For safety, all
     *     code should be written to accept either but only produce selections that start after the
     *     line marker (the column number should be 1, not 0, when there is a line marker). The same
     *     goes for the end of the selection.
     */
    selStart: null,
    /**
     * End of the selection. Represented as an array of two non-negative numbers that point to the
     * character just after the end of the selection: [zeroBasedLineNumber, zeroBasedColumnNumber].
     * See the above notes for selStart.
     */
    selEnd: null,
    /**
     * Whether the selection extends "backwards", so that the focus point (controlled with the arrow
     * keys) is at the beginning. This is not supported in IE, though native IE selections have that
     * behavior (which we try not to interfere with). Must be false if selection is collapsed!
     */
    selFocusAtStart: false,
    alltext: "",
    alines: [],
    apool: new import_AttributePool.default()
  };
  if (undoModule.enabled) {
    undoModule.apool = rep.apool;
  }
  let isEditable = true;
  let doesWrap = true;
  let hasLineNumbers = true;
  let isStyled = true;
  let fadeInactiveAuthorColors = window.clientVars?.padOptions?.fadeInactiveAuthorColors !== false;
  let console = DEBUG && window.console;
  if (!window.console) {
    const names = [
      "log",
      "debug",
      "info",
      "warn",
      "error",
      "assert",
      "dir",
      "dirxml",
      "group",
      "groupEnd",
      "time",
      "timeEnd",
      "count",
      "trace",
      "profile",
      "profileEnd"
    ];
    console = {};
    for (const name of names) console[name] = noop;
  }
  const scheduler = window;
  const performDocumentReplaceRange = /* @__PURE__ */ __name((start, end, newText) => {
    if (start === void 0) start = rep.selStart;
    if (end === void 0) end = rep.selEnd;
    const builder = new import_Builder.Builder(rep.lines.totalWidth());
    (0, import_ChangesetUtils.buildKeepToStartOfRange)(rep, builder, start);
    (0, import_ChangesetUtils.buildRemoveRange)(rep, builder, start, end);
    builder.insert(newText, [
      ["author", thisAuthor]
    ], rep.apool);
    const cs = builder.toString();
    performDocumentApplyChangeset(cs);
  }, "performDocumentReplaceRange");
  const changesetTracker = makeChangesetTracker(scheduler, rep.apool, {
    withCallbacks: /* @__PURE__ */ __name((operationName, f) => {
      inCallStackIfNecessary(operationName, () => {
        fastIncorp(1);
        f(
          {
            setDocumentAttributedText: /* @__PURE__ */ __name((atext) => {
              setDocAText(atext);
            }, "setDocumentAttributedText"),
            applyChangesetToDocument: /* @__PURE__ */ __name((changeset, preferInsertionAfterCaret) => {
              const oldEventType = currentCallStack.editEvent.eventType;
              currentCallStack.startNewEvent("nonundoable");
              performDocumentApplyChangeset(changeset, preferInsertionAfterCaret);
              currentCallStack.startNewEvent(oldEventType);
            }, "applyChangesetToDocument")
          }
        );
      });
    }, "withCallbacks")
  });
  const authorInfos = {};
  const getAuthorInfos = /* @__PURE__ */ __name(() => authorInfos, "getAuthorInfos");
  editorInfo.ace_getAuthorInfos = getAuthorInfos;
  const setAuthorStyle = /* @__PURE__ */ __name((author, info) => {
    const authorSelector = getAuthorColorClassSelector(getAuthorClassName(author));
    const authorStyleSet = hooks.callAll("aceSetAuthorStyle", {
      dynamicCSS: cssManagers.inner,
      outerDynamicCSS: cssManagers.outer,
      parentDynamicCSS: cssManagers.parent,
      info,
      author,
      authorSelector
    });
    if (authorStyleSet.some((it) => it)) {
      return;
    }
    if (!info) {
      cssManagers.inner.removeSelectorStyle(authorSelector);
      cssManagers.parent.removeSelectorStyle(authorSelector);
    } else if (info.bgcolor) {
      let bgcolor = info.bgcolor;
      if (fadeInactiveAuthorColors && typeof info.fade === "number") {
        bgcolor = fadeColor(bgcolor, info.fade);
      }
      const enforceReadable = window.clientVars.padOptions == null || window.clientVars.padOptions.enforceReadableAuthorColors !== false;
      if (enforceReadable) {
        bgcolor = colorutils.ensureReadableBackground(bgcolor, window.clientVars.skinName);
      }
      const textColor = colorutils.textColorFromBackgroundColor(bgcolor, window.clientVars.skinName);
      const styles = [
        cssManagers.inner.selectorStyle(authorSelector),
        cssManagers.parent.selectorStyle(authorSelector)
      ];
      for (const style of styles) {
        style.backgroundColor = bgcolor;
        style.color = textColor;
        style["padding-top"] = "3px";
        style["padding-bottom"] = "4px";
      }
    }
  }, "setAuthorStyle");
  const setAuthorInfo = /* @__PURE__ */ __name((author, info) => {
    if (!author) return;
    if (typeof author !== "string") {
      throw new Error(`setAuthorInfo: author (${author}) is not a string`);
    }
    if (!info) {
      delete authorInfos[author];
    } else {
      authorInfos[author] = info;
    }
    setAuthorStyle(author, info);
  }, "setAuthorInfo");
  const getAuthorClassName = /* @__PURE__ */ __name((author) => `author-${author.replace(/[^a-y0-9]/g, (c) => {
    if (c === ".") return "-";
    return `z${c.charCodeAt(0)}z`;
  })}`, "getAuthorClassName");
  const className2Author = /* @__PURE__ */ __name((className) => {
    if (className.substring(0, 7) === "author-") {
      return className.substring(7).replace(/[a-y0-9]+|-|z.+?z/g, (cc) => {
        if (cc === "-") {
          return ".";
        } else if (cc.charAt(0) === "z") {
          return String.fromCharCode(Number(cc.slice(1, -1)));
        } else {
          return cc;
        }
      });
    }
    return null;
  }, "className2Author");
  const getAuthorColorClassSelector = /* @__PURE__ */ __name((oneClassName) => `.authorColors .${oneClassName}`, "getAuthorColorClassSelector");
  const fadeColor = /* @__PURE__ */ __name((colorCSS, fadeFrac) => {
    let color = colorutils.css2triple(colorCSS);
    color = colorutils.blend(color, [1, 1, 1], fadeFrac);
    return colorutils.triple2css(color);
  }, "fadeColor");
  editorInfo.ace_getRep = () => rep;
  editorInfo.ace_getAuthor = () => thisAuthor;
  const _nonScrollableEditEvents = {
    applyChangesToBase: 1
  };
  for (const eventType of hooks.callAll("aceRegisterNonScrollableEditEvents")) {
    _nonScrollableEditEvents[eventType] = 1;
  }
  const isScrollableEditEvent = /* @__PURE__ */ __name((eventType) => !_nonScrollableEditEvents[eventType], "isScrollableEditEvent");
  let currentCallStack = null;
  const inCallStack = /* @__PURE__ */ __name((type, action) => {
    if (disposed) return;
    const newEditEvent = /* @__PURE__ */ __name((eventType) => ({
      eventType,
      backset: null
    }), "newEditEvent");
    const submitOldEvent = /* @__PURE__ */ __name((evt) => {
      if (rep.selStart && rep.selEnd) {
        const selStartChar = rep.lines.offsetOfIndex(rep.selStart[0]) + rep.selStart[1];
        const selEndChar = rep.lines.offsetOfIndex(rep.selEnd[0]) + rep.selEnd[1];
        evt.selStart = selStartChar;
        evt.selEnd = selEndChar;
        evt.selFocusAtStart = rep.selFocusAtStart;
      }
      if (undoModule.enabled) {
        let undoWorked = false;
        try {
          if (isPadLoading(evt.eventType)) {
            undoModule.clearHistory();
          } else if (evt.eventType === "nonundoable") {
            if (evt.changeset) {
              undoModule.reportExternalChange(evt.changeset);
            }
          } else {
            undoModule.reportEvent(evt);
          }
          undoWorked = true;
        } finally {
          if (!undoWorked) {
            undoModule.enabled = false;
          }
        }
      }
    }, "submitOldEvent");
    const startNewEvent = /* @__PURE__ */ __name((eventType, dontSubmitOld) => {
      const oldEvent = currentCallStack.editEvent;
      if (!dontSubmitOld) {
        submitOldEvent(oldEvent);
      }
      currentCallStack.editEvent = newEditEvent(eventType);
      return oldEvent;
    }, "startNewEvent");
    currentCallStack = {
      type,
      docTextChanged: false,
      selectionAffected: false,
      userChangedSelection: false,
      domClean: false,
      isUserChange: false,
      // is this a "user change" type of call-stack
      repChanged: false,
      editEvent: newEditEvent(type),
      startNewEvent
    };
    let cleanExit = false;
    let result;
    try {
      result = action();
      hooks.callAll("aceEditEvent", {
        callstack: currentCallStack,
        editorInfo,
        rep,
        documentAttributeManager
      });
      cleanExit = true;
    } finally {
      const cs = currentCallStack;
      if (cleanExit) {
        submitOldEvent(cs.editEvent);
        if (cs.domClean && cs.type !== "setup") {
          if (cs.selectionAffected) {
            updateBrowserSelectionFromRep();
          }
          if ((cs.docTextChanged || cs.userChangedSelection) && isScrollableEditEvent(cs.type)) {
            scrollSelectionIntoView();
          }
          if (cs.docTextChanged && cs.type.indexOf("importText") < 0) {
            outsideNotifyDirty();
          }
        }
      } else if (currentCallStack.type === "idleWorkTimer") {
        idleWorkTimer.atLeast(1e3);
      }
      currentCallStack = null;
    }
    return result;
  }, "inCallStack");
  editorInfo.ace_inCallStack = inCallStack;
  const inCallStackIfNecessary = /* @__PURE__ */ __name((type, action) => {
    if (!currentCallStack) {
      inCallStack(type, action);
    } else {
      action();
    }
  }, "inCallStackIfNecessary");
  editorInfo.ace_inCallStackIfNecessary = inCallStackIfNecessary;
  const dispose = /* @__PURE__ */ __name(() => {
    disposed = true;
    if (idleWorkTimer) idleWorkTimer.never();
    teardown();
  }, "dispose");
  const setWraps = /* @__PURE__ */ __name((newVal) => {
    doesWrap = newVal;
    targetBody.classList.toggle("doesWrap", doesWrap);
    scheduler.setTimeout(() => {
      inCallStackIfNecessary("setWraps", () => {
        fastIncorp(7);
        recreateDOM();
        fixView();
      });
    }, 0);
  }, "setWraps");
  const setStyled = /* @__PURE__ */ __name((newVal) => {
    const oldVal = isStyled;
    isStyled = !!newVal;
    if (newVal !== oldVal) {
      if (!newVal) {
        inCallStackIfNecessary("setStyled", () => {
          fastIncorp(12);
          const clearStyles = [];
          for (const k of Object.keys(STYLE_ATTRIBS)) {
            clearStyles.push([k, ""]);
          }
          performDocumentApplyAttributesToCharRange(0, rep.alltext.length, clearStyles);
        });
      }
    }
  }, "setStyled");
  const setTextFace = /* @__PURE__ */ __name((face) => {
    targetBody.style.fontFamily = face;
    lineMetricsDiv.style.fontFamily = face;
  }, "setTextFace");
  const recreateDOM = /* @__PURE__ */ __name(() => {
    recolorLinesInRange(0, rep.alltext.length);
  }, "recreateDOM");
  const setEditable = /* @__PURE__ */ __name((newVal) => {
    isEditable = newVal;
    targetBody.contentEditable = isEditable ? "true" : "false";
    targetBody.setAttribute("aria-readonly", isEditable ? "false" : "true");
    targetBody.classList.toggle("static", !isEditable);
  }, "setEditable");
  const enforceEditability = /* @__PURE__ */ __name(() => setEditable(isEditable), "enforceEditability");
  const importText = /* @__PURE__ */ __name((text, undoable, dontProcess) => {
    let lines;
    if (dontProcess) {
      if (text.charAt(text.length - 1) !== "\n") {
        throw new Error("new raw text must end with newline");
      }
      if (/[\r\t]/.exec(text)) {
        throw new Error("new raw text must not contain CR or tab");
      }
      lines = text.substring(0, text.length - 1).split("\n");
    } else {
      lines = text.split("\n").map(textify);
    }
    let newText = "\n";
    if (lines.length > 0) {
      newText = `${lines.join("\n")}
`;
    }
    inCallStackIfNecessary(`importText${undoable ? "Undoable" : ""}`, () => {
      setDocText(newText);
    });
    if (dontProcess && rep.alltext !== text) {
      throw new Error("mismatch error setting raw text in importText");
    }
  }, "importText");
  const importAText = /* @__PURE__ */ __name((atext, apoolJsonObj, undoable) => {
    atext = (0, import_Changeset.cloneAText)(atext);
    if (apoolJsonObj) {
      const wireApool = new import_AttributePool.default().fromJsonable(apoolJsonObj);
      atext.attribs = (0, import_Changeset.moveOpsToNewPool)(atext.attribs, wireApool, rep.apool);
    }
    inCallStackIfNecessary(`importText${undoable ? "Undoable" : ""}`, () => {
      setDocAText(atext);
    });
  }, "importAText");
  const setDocAText = /* @__PURE__ */ __name((atext) => {
    if (atext.text === "") {
      atext.text = "\n";
    }
    fastIncorp(8);
    const oldLen2 = rep.lines.totalWidth();
    const numLines = rep.lines.length();
    const upToLastLine = rep.lines.offsetOfIndex(numLines - 1);
    const lastLineLength = rep.lines.atIndex(numLines - 1).text.length;
    const assem = new import_SmartOpAssembler.SmartOpAssembler();
    const o = new import_Op.default("-");
    o.chars = upToLastLine;
    o.lines = numLines - 1;
    assem.append(o);
    o.chars = lastLineLength;
    o.lines = 0;
    assem.append(o);
    for (const op of (0, import_Changeset.opsFromAText)(atext)) assem.append(op);
    const newLen = oldLen2 + assem.getLengthChange();
    const changeset = (0, import_Changeset.checkRep)(
      (0, import_Changeset.pack)(oldLen2, newLen, assem.toString(), atext.text.slice(0, -1))
    );
    performDocumentApplyChangeset(changeset);
    performSelectionChange(
      [0, rep.lines.atIndex(0).lineMarker],
      [0, rep.lines.atIndex(0).lineMarker]
    );
    idleWorkTimer.atMost(100);
    if (rep.alltext !== atext.text) {
      throw new Error("mismatch error setting raw text in setDocAText");
    }
  }, "setDocAText");
  const setDocText = /* @__PURE__ */ __name((text) => {
    setDocAText((0, import_Changeset.makeAText)(text));
  }, "setDocText");
  const getDocText = /* @__PURE__ */ __name(() => {
    const alltext = rep.alltext;
    let len = alltext.length;
    if (len > 0) len--;
    return alltext.substring(0, len);
  }, "getDocText");
  const exportText = /* @__PURE__ */ __name(() => {
    if (currentCallStack && !currentCallStack.domClean) {
      inCallStackIfNecessary("exportText", () => {
        fastIncorp(2);
      });
    }
    return getDocText();
  }, "exportText");
  const editorChangedSize = /* @__PURE__ */ __name(() => fixView(), "editorChangedSize");
  const setOnKeyPress = /* @__PURE__ */ __name((handler) => {
    outsideKeyPress = handler;
  }, "setOnKeyPress");
  const setOnKeyDown = /* @__PURE__ */ __name((handler) => {
    outsideKeyDown = handler;
  }, "setOnKeyDown");
  const setNotifyDirty = /* @__PURE__ */ __name((handler) => {
    outsideNotifyDirty = handler;
  }, "setNotifyDirty");
  const CMDS = {
    clearauthorship: /* @__PURE__ */ __name((prompt) => {
      if (!(rep.selStart && rep.selEnd) || isCaret()) {
        if (prompt) {
          prompt();
        } else {
          performDocumentApplyAttributesToCharRange(0, rep.alltext.length, [
            ["author", ""]
          ]);
        }
      } else {
        setAttributeOnSelection("author", "");
      }
    }, "clearauthorship")
  };
  const execCommand = /* @__PURE__ */ __name((cmd, ...args) => {
    cmd = cmd.toLowerCase();
    if (CMDS[cmd]) {
      inCallStackIfNecessary(cmd, () => {
        fastIncorp(9);
        CMDS[cmd](...args);
      });
    }
  }, "execCommand");
  const replaceRange = /* @__PURE__ */ __name((start, end, text) => {
    inCallStackIfNecessary("replaceRange", () => {
      fastIncorp(9);
      performDocumentReplaceRange(start, end, text);
    });
  }, "replaceRange");
  editorInfo.ace_callWithAce = (fn, callStack, normalize) => {
    let wrapper = /* @__PURE__ */ __name(() => fn(editorInfo), "wrapper");
    if (normalize !== void 0) {
      const wrapper1 = wrapper;
      wrapper = /* @__PURE__ */ __name(() => {
        editorInfo.ace_fastIncorp(9);
        wrapper1();
      }, "wrapper");
    }
    if (callStack !== void 0) {
      return editorInfo.ace_inCallStack(callStack, wrapper);
    } else {
      return wrapper();
    }
  };
  editorInfo.ace_setProperty = (key, value) => {
    const setters = {
      wraps: setWraps,
      showsauthorcolors: /* @__PURE__ */ __name((val) => targetBody.classList.toggle("authorColors", !!val), "showsauthorcolors"),
      showsuserselections: /* @__PURE__ */ __name((val) => targetBody.classList.toggle("userSelections", !!val), "showsuserselections"),
      showslinenumbers: /* @__PURE__ */ __name((value2) => {
        hasLineNumbers = !!value2;
        sideDiv.parentNode.classList.toggle("line-numbers-hidden", !hasLineNumbers);
        fixView();
      }, "showslinenumbers"),
      userauthor: /* @__PURE__ */ __name((value2) => {
        thisAuthor = String(value2);
        documentAttributeManager.author = thisAuthor;
      }, "userauthor"),
      styled: setStyled,
      textface: setTextFace,
      rtlistrue: /* @__PURE__ */ __name((value2) => {
        targetBody.classList.toggle("rtl", value2);
        targetBody.classList.toggle("ltr", !value2);
        targetDoc.documentElement.dir = value2 ? "rtl" : "ltr";
      }, "rtlistrue"),
      fadeinactiveauthorcolors: /* @__PURE__ */ __name((value2) => {
        fadeInactiveAuthorColors = `${value2}` !== "false";
        for (const [author, info] of Object.entries(authorInfos)) {
          if (info) setAuthorStyle(author, info);
        }
      }, "fadeinactiveauthorcolors")
    };
    const setter = setters[key.toLowerCase()];
    if (setter !== void 0) {
      setter(value);
    }
  };
  editorInfo.ace_setBaseText = (txt) => {
    changesetTracker.setBaseText(txt);
  };
  editorInfo.ace_setBaseAttributedText = (atxt, apoolJsonObj) => {
    changesetTracker.setBaseAttributedText(atxt, apoolJsonObj);
  };
  editorInfo.ace_applyChangesToBase = (c, optAuthor, apoolJsonObj) => {
    changesetTracker.applyChangesToBase(c, optAuthor, apoolJsonObj);
  };
  editorInfo.ace_prepareUserChangeset = () => changesetTracker.prepareUserChangeset();
  editorInfo.ace_applyPreparedChangesetToBase = () => {
    changesetTracker.applyPreparedChangesetToBase();
  };
  editorInfo.ace_setUserChangeNotificationCallback = (f) => {
    changesetTracker.setUserChangeNotificationCallback(f);
  };
  editorInfo.ace_setAuthorInfo = (author, info) => {
    setAuthorInfo(author, info);
  };
  editorInfo.ace_getDocument = () => document;
  const now = /* @__PURE__ */ __name(() => Date.now(), "now");
  const newTimeLimit = /* @__PURE__ */ __name((ms) => {
    const startTime = now();
    let exceededAlready = false;
    let printedTrace = false;
    const isTimeUp = /* @__PURE__ */ __name(() => {
      if (exceededAlready) {
        if (!printedTrace) {
          printedTrace = true;
        }
        return true;
      }
      const elapsed = now() - startTime;
      if (elapsed > ms) {
        exceededAlready = true;
        return true;
      } else {
        return false;
      }
    }, "isTimeUp");
    isTimeUp.elapsed = () => now() - startTime;
    return isTimeUp;
  }, "newTimeLimit");
  const makeIdleAction = /* @__PURE__ */ __name((func) => {
    let scheduledTimeout = null;
    let scheduledTime = 0;
    const unschedule = /* @__PURE__ */ __name(() => {
      if (scheduledTimeout) {
        scheduler.clearTimeout(scheduledTimeout);
        scheduledTimeout = null;
      }
    }, "unschedule");
    const reschedule = /* @__PURE__ */ __name((time) => {
      unschedule();
      scheduledTime = time;
      let delay = time - now();
      if (delay < 0) delay = 0;
      scheduledTimeout = scheduler.setTimeout(callback, delay);
    }, "reschedule");
    const callback = /* @__PURE__ */ __name(() => {
      scheduledTimeout = null;
      func();
    }, "callback");
    return {
      atMost: /* @__PURE__ */ __name((ms) => {
        const latestTime = now() + ms;
        if (!scheduledTimeout || scheduledTime > latestTime) {
          reschedule(latestTime);
        }
      }, "atMost"),
      // atLeast(ms) will schedule the action if not scheduled yet.
      // In other words, "infinity" is replaced by ms, even though
      // it is technically larger.
      atLeast: /* @__PURE__ */ __name((ms) => {
        const earliestTime = now() + ms;
        if (!scheduledTimeout || scheduledTime < earliestTime) {
          reschedule(earliestTime);
        }
      }, "atLeast"),
      never: /* @__PURE__ */ __name(() => {
        unschedule();
      }, "never")
    };
  }, "makeIdleAction");
  const fastIncorp = /* @__PURE__ */ __name((n) => {
    incorporateUserChanges();
  }, "fastIncorp");
  editorInfo.ace_fastIncorp = fastIncorp;
  const idleWorkTimer = makeIdleAction(() => {
    if (inInternationalComposition) {
      idleWorkTimer.atLeast(500);
      return;
    }
    inCallStackIfNecessary("idleWorkTimer", () => {
      const isTimeUp = newTimeLimit(250);
      let finishedImportantWork = false;
      let finishedWork = false;
      try {
        incorporateUserChanges();
        if (isTimeUp()) return;
        updateLineNumbers();
        if (isTimeUp()) return;
        finishedImportantWork = true;
        finishedWork = true;
      } finally {
        if (finishedWork) {
          idleWorkTimer.atMost(1e3);
        } else if (finishedImportantWork) {
          idleWorkTimer.atMost(500);
        } else {
          let timeToWait = Math.round(isTimeUp.elapsed() / 2);
          if (timeToWait < 100) timeToWait = 100;
          idleWorkTimer.atMost(timeToWait);
        }
      }
    });
  });
  let _nextId = 1;
  const uniqueId = /* @__PURE__ */ __name((n) => {
    const nid = n.id;
    if (nid) return nid;
    return n.id = `magicdomid${_nextId++}`;
  }, "uniqueId");
  const recolorLinesInRange = /* @__PURE__ */ __name((startChar, endChar) => {
    if (endChar <= startChar) return;
    if (startChar < 0 || startChar >= rep.lines.totalWidth()) return;
    let lineEntry = rep.lines.atOffset(startChar);
    let lineStart = rep.lines.offsetOfEntry(lineEntry);
    let lineIndex = rep.lines.indexOfEntry(lineEntry);
    let selectionNeedsResetting = false;
    let firstLine = null;
    const tokenFunc = /* @__PURE__ */ __name((tokenText, tokenClass) => {
      lineEntry.domInfo.appendSpan(tokenText, tokenClass);
    }, "tokenFunc");
    while (lineEntry && lineStart < endChar) {
      const lineEnd = lineStart + lineEntry.width;
      lineEntry.domInfo.clearSpans();
      getSpansForLine(lineEntry, tokenFunc, lineStart);
      lineEntry.domInfo.finishUpdate();
      markNodeClean(lineEntry.lineNode);
      if (rep.selStart && rep.selStart[0] === lineIndex || rep.selEnd && rep.selEnd[0] === lineIndex) {
        selectionNeedsResetting = true;
      }
      if (firstLine == null) firstLine = lineIndex;
      lineStart = lineEnd;
      lineEntry = rep.lines.next(lineEntry);
      lineIndex++;
    }
    if (selectionNeedsResetting) {
      currentCallStack.selectionAffected = true;
    }
  }, "recolorLinesInRange");
  const getSpansForLine = /* @__PURE__ */ __name((lineEntry, textAndClassFunc, lineEntryOffsetHint) => {
    let lineEntryOffset = lineEntryOffsetHint;
    if (typeof lineEntryOffset !== "number") {
      lineEntryOffset = rep.lines.offsetOfEntry(lineEntry);
    }
    const text = lineEntry.text;
    if (text.length === 0) {
      const func = linestylefilter.getLineStyleFilter(
        0,
        "",
        textAndClassFunc,
        rep.apool
      );
      func("", "");
    } else {
      let filteredFunc = linestylefilter.getFilterStack(text, textAndClassFunc, browser);
      const lineNum = rep.lines.indexOfEntry(lineEntry);
      const aline = rep.alines[lineNum];
      filteredFunc = linestylefilter.getLineStyleFilter(
        text.length,
        aline,
        filteredFunc,
        rep.apool
      );
      filteredFunc(text, "");
    }
  }, "getSpansForLine");
  let observedChanges;
  const clearObservedChanges = /* @__PURE__ */ __name(() => {
    observedChanges = {
      cleanNodesNearChanges: {}
    };
  }, "clearObservedChanges");
  clearObservedChanges();
  const getCleanNodeByKey = /* @__PURE__ */ __name((key) => {
    let n = targetDoc.getElementById(key);
    while (n && isNodeDirty(n)) {
      n.id = "";
      n = targetDoc.getElementById(key);
    }
    return n;
  }, "getCleanNodeByKey");
  const observeChangesAroundNode = /* @__PURE__ */ __name((node) => {
    let cleanNode;
    let hasAdjacentDirtyness;
    if (!isNodeDirty(node)) {
      cleanNode = node;
      const prevSib = cleanNode.previousSibling;
      const nextSib = cleanNode.nextSibling;
      hasAdjacentDirtyness = prevSib && isNodeDirty(prevSib) || nextSib && isNodeDirty(nextSib);
    } else {
      let upNode = node.previousSibling;
      while (upNode && isNodeDirty(upNode)) {
        upNode = upNode.previousSibling;
      }
      if (upNode) {
        cleanNode = upNode;
      } else {
        let downNode = node.nextSibling;
        while (downNode && isNodeDirty(downNode)) {
          downNode = downNode.nextSibling;
        }
        if (downNode) {
          cleanNode = downNode;
        }
      }
      if (!cleanNode) {
        return;
      }
      hasAdjacentDirtyness = true;
    }
    if (hasAdjacentDirtyness) {
      observedChanges.cleanNodesNearChanges[`$${uniqueId(cleanNode)}`] = true;
    } else {
      const lineKey = uniqueId(cleanNode);
      const prevSib = cleanNode.previousSibling;
      const nextSib = cleanNode.nextSibling;
      const actualPrevKey = prevSib && uniqueId(prevSib) || null;
      const actualNextKey = nextSib && uniqueId(nextSib) || null;
      const repPrevEntry = rep.lines.prev(rep.lines.atKey(lineKey));
      const repNextEntry = rep.lines.next(rep.lines.atKey(lineKey));
      const repPrevKey = repPrevEntry && repPrevEntry.key || null;
      const repNextKey = repNextEntry && repNextEntry.key || null;
      if (actualPrevKey !== repPrevKey || actualNextKey !== repNextKey) {
        observedChanges.cleanNodesNearChanges[`$${uniqueId(cleanNode)}`] = true;
      }
    }
  }, "observeChangesAroundNode");
  const observeChangesAroundSelection = /* @__PURE__ */ __name(() => {
    if (currentCallStack.observedSelection) return;
    currentCallStack.observedSelection = true;
    const selection = getSelection();
    if (selection) {
      const node1 = topLevel(selection.startPoint.node);
      const node2 = topLevel(selection.endPoint.node);
      if (node1) observeChangesAroundNode(node1);
      if (node2 && node1 !== node2) {
        observeChangesAroundNode(node2);
      }
    }
  }, "observeChangesAroundSelection");
  const observeSuspiciousNodes = /* @__PURE__ */ __name(() => {
    if (targetBody.getElementsByTagName) {
      const elts = targetBody.getElementsByTagName("style");
      for (const elt of elts) {
        const n = topLevel(elt);
        if (n && n.parentNode === targetBody) {
          observeChangesAroundNode(n);
        }
      }
    }
  }, "observeSuspiciousNodes");
  const incorporateUserChanges = /* @__PURE__ */ __name(() => {
    if (currentCallStack.domClean) return false;
    currentCallStack.isUserChange = true;
    if (DEBUG && window.DONT_INCORP || window.DEBUG_DONT_INCORP) return false;
    if (!targetBody.firstChild) {
      targetBody.innerHTML = "<div><!-- --></div>";
    }
    observeChangesAroundSelection();
    observeSuspiciousNodes();
    let dirtyRanges = getDirtyRanges();
    let dirtyRangesCheckOut = true;
    let j = 0;
    let a, b;
    let scrollToTheLeftNeeded = false;
    while (j < dirtyRanges.length) {
      a = dirtyRanges[j][0];
      b = dirtyRanges[j][1];
      if (!((a === 0 || getCleanNodeByKey(rep.lines.atIndex(a - 1).key)) && (b === rep.lines.length() || getCleanNodeByKey(rep.lines.atIndex(b).key)))) {
        dirtyRangesCheckOut = false;
        break;
      }
      j++;
    }
    if (!dirtyRangesCheckOut) {
      for (const bodyNode of targetBody.childNodes) {
        if (bodyNode.tagName && (!bodyNode.id || !rep.lines.containsKey(bodyNode.id))) {
          observeChangesAroundNode(bodyNode);
        }
      }
      dirtyRanges = getDirtyRanges();
    }
    clearObservedChanges();
    const selection = getSelection();
    let selStart, selEnd;
    let i = 0;
    const splicesToDo = [];
    let netNumLinesChangeSoFar = 0;
    const toDeleteAtEnd = [];
    const domInsertsNeeded = [];
    while (i < dirtyRanges.length) {
      const range = dirtyRanges[i];
      a = range[0];
      b = range[1];
      let firstDirtyNode = a === 0 && targetBody.firstChild || getCleanNodeByKey(rep.lines.atIndex(a - 1).key).nextSibling;
      firstDirtyNode = firstDirtyNode && isNodeDirty(firstDirtyNode) && firstDirtyNode;
      let lastDirtyNode = b === rep.lines.length() && targetBody.lastChild || getCleanNodeByKey(rep.lines.atIndex(b).key).previousSibling;
      lastDirtyNode = lastDirtyNode && isNodeDirty(lastDirtyNode) && lastDirtyNode;
      if (firstDirtyNode && lastDirtyNode) {
        const cc = makeContentCollector(isStyled, browser, rep.apool, className2Author);
        cc.notifySelection(selection);
        const dirtyNodes = [];
        for (let n = firstDirtyNode; n && !(n.previousSibling && n.previousSibling === lastDirtyNode); n = n.nextSibling) {
          cc.collectContent(n);
          dirtyNodes.push(n);
        }
        cc.notifyNextNode(lastDirtyNode.nextSibling);
        let lines = cc.getLines();
        if ((lines.length <= 1 || lines[lines.length - 1] !== "") && lastDirtyNode.nextSibling) {
          b++;
          const cleanLine = lastDirtyNode.nextSibling;
          cc.collectContent(cleanLine);
          toDeleteAtEnd.push(cleanLine);
          cc.notifyNextNode(cleanLine.nextSibling);
        }
        const ccData = cc.finish();
        const ss = ccData.selStart;
        const se = ccData.selEnd;
        lines = ccData.lines;
        const lineAttribs = ccData.lineAttribs;
        const linesWrapped = ccData.linesWrapped;
        if (linesWrapped > 0) {
          scrollToTheLeftNeeded = true;
        }
        if (ss[0] >= 0) selStart = [ss[0] + a + netNumLinesChangeSoFar, ss[1]];
        if (se[0] >= 0) selEnd = [se[0] + a + netNumLinesChangeSoFar, se[1]];
        const entries = [];
        const nodeToAddAfter = lastDirtyNode;
        const lineNodeInfos = [];
        for (const lineString of lines) {
          const newEntry = createDomLineEntry(lineString);
          entries.push(newEntry);
          lineNodeInfos.push(newEntry.domInfo);
        }
        domInsertsNeeded.push([nodeToAddAfter, lineNodeInfos]);
        for (const n of dirtyNodes) toDeleteAtEnd.push(n);
        const spliceHints = {};
        if (selStart) spliceHints.selStart = selStart;
        if (selEnd) spliceHints.selEnd = selEnd;
        splicesToDo.push([a + netNumLinesChangeSoFar, b - a, entries, lineAttribs, spliceHints]);
        netNumLinesChangeSoFar += lines.length - (b - a);
      } else if (b > a) {
        splicesToDo.push([a + netNumLinesChangeSoFar, b - a, [], []]);
      }
      i++;
    }
    const domChanges = splicesToDo.length > 0;
    for (const splice of splicesToDo) doIncorpLineSplice(...splice);
    for (const ins of domInsertsNeeded) insertDomLines(...ins);
    for (const n of toDeleteAtEnd) n.remove();
    if (scrollToTheLeftNeeded) {
      $("#innerdocbody").scrollLeft(0);
    }
    if (selection && !selStart) {
      const selStartFromHook = hooks.callAll("aceStartLineAndCharForPoint", {
        callstack: currentCallStack,
        editorInfo,
        rep,
        root: targetBody,
        point: selection.startPoint,
        documentAttributeManager
      });
      selStart = selStartFromHook == null || selStartFromHook.length === 0 ? getLineAndCharForPoint(selection.startPoint) : selStartFromHook;
    }
    if (selection && !selEnd) {
      const selEndFromHook = hooks.callAll("aceEndLineAndCharForPoint", {
        callstack: currentCallStack,
        editorInfo,
        rep,
        root: targetBody,
        point: selection.endPoint,
        documentAttributeManager
      });
      selEnd = selEndFromHook == null || selEndFromHook.length === 0 ? getLineAndCharForPoint(selection.endPoint) : selEndFromHook;
    }
    const numLines = rep.lines.length();
    if (selStart && selStart[0] >= numLines) {
      selStart[0] = numLines - 1;
      selStart[1] = rep.lines.atIndex(selStart[0]).text.length;
    }
    if (selEnd && selEnd[0] >= numLines) {
      selEnd[0] = numLines - 1;
      selEnd[1] = rep.lines.atIndex(selEnd[0]).text.length;
    }
    if (selection) repSelectionChange(selStart, selEnd, selection && selection.focusAtStart);
    if (selection && (domChanges || isCaret())) {
      currentCallStack.selectionAffected = true;
    }
    currentCallStack.domClean = true;
    fixView();
    return domChanges;
  }, "incorporateUserChanges");
  const STYLE_ATTRIBS = {
    bold: true,
    italic: true,
    underline: true,
    strikethrough: true,
    list: true
  };
  const isStyleAttribute = /* @__PURE__ */ __name((aname) => !!STYLE_ATTRIBS[aname], "isStyleAttribute");
  const isDefaultLineAttribute = /* @__PURE__ */ __name((aname) => AttributeManager.DEFAULT_LINE_ATTRIBUTES.indexOf(aname) !== -1, "isDefaultLineAttribute");
  const insertDomLines = /* @__PURE__ */ __name((nodeToAddAfter, infoStructs) => {
    let lastEntry;
    let lineStartOffset;
    for (const info of infoStructs) {
      const node = info.node;
      const key = uniqueId(node);
      let entry;
      if (lastEntry) {
        const next = rep.lines.next(lastEntry);
        if (next && next.key === key) {
          entry = next;
          lineStartOffset += lastEntry.width;
        }
      }
      if (!entry) {
        entry = rep.lines.atKey(key);
        lineStartOffset = rep.lines.offsetOfKey(key);
      }
      lastEntry = entry;
      getSpansForLine(entry, (tokenText, tokenClass) => {
        info.appendSpan(tokenText, tokenClass);
      }, lineStartOffset);
      info.prepareForAdd();
      entry.lineMarker = info.lineMarker;
      if (!nodeToAddAfter) {
        targetBody.insertBefore(node, targetBody.firstChild);
      } else {
        targetBody.insertBefore(node, nodeToAddAfter.nextSibling);
      }
      nodeToAddAfter = node;
      info.notifyAdded();
      markNodeClean(node);
    }
  }, "insertDomLines");
  const isCaret = /* @__PURE__ */ __name(() => rep.selStart && rep.selEnd && rep.selStart[0] === rep.selEnd[0] && rep.selStart[1] === rep.selEnd[1], "isCaret");
  editorInfo.ace_isCaret = isCaret;
  const caretLine = /* @__PURE__ */ __name(() => rep.selStart[0], "caretLine");
  editorInfo.ace_caretLine = caretLine;
  const caretColumn = /* @__PURE__ */ __name(() => rep.selStart[1], "caretColumn");
  editorInfo.ace_caretColumn = caretColumn;
  const caretDocChar = /* @__PURE__ */ __name(() => rep.lines.offsetOfIndex(caretLine()) + caretColumn(), "caretDocChar");
  editorInfo.ace_caretDocChar = caretDocChar;
  const handleReturnIndentation = /* @__PURE__ */ __name(() => {
    if (isCaret() && caretColumn() === 0 && caretLine() > 0) {
      const lineNum = caretLine();
      const thisLine = rep.lines.atIndex(lineNum);
      const prevLine = rep.lines.prev(thisLine);
      const prevLineText = prevLine.text;
      let theIndent = /^ *(?:)/.exec(prevLineText)[0];
      const shouldIndent = window.clientVars.indentationOnNewLine;
      if (shouldIndent && /[[(:{]\s*$/.exec(prevLineText)) {
        theIndent += THE_TAB;
      }
      const cs = new import_Builder.Builder(rep.lines.totalWidth()).keep(
        rep.lines.offsetOfIndex(lineNum),
        lineNum
      ).insert(
        theIndent,
        [
          ["author", thisAuthor]
        ],
        rep.apool
      ).toString();
      performDocumentApplyChangeset(cs);
      performSelectionChange([lineNum, theIndent.length], [lineNum, theIndent.length]);
    }
  }, "handleReturnIndentation");
  const getPointForLineAndChar = /* @__PURE__ */ __name((lineAndChar) => {
    const line = lineAndChar[0];
    let charsLeft = lineAndChar[1];
    const lineEntry = rep.lines.atIndex(line);
    charsLeft -= lineEntry.lineMarker;
    if (charsLeft < 0) {
      charsLeft = 0;
    }
    const lineNode = lineEntry.lineNode;
    let n = lineNode;
    let after = false;
    if (charsLeft === 0) {
      return {
        node: lineNode,
        index: 0,
        maxIndex: 1
      };
    }
    while (!(n === lineNode && after)) {
      if (after) {
        if (n.nextSibling) {
          n = n.nextSibling;
          after = false;
        } else {
          n = n.parentNode;
        }
      } else if (isNodeText(n)) {
        const len = n.nodeValue.length;
        if (charsLeft <= len) {
          return {
            node: n,
            index: charsLeft,
            maxIndex: len
          };
        }
        charsLeft -= len;
        after = true;
      } else if (n.firstChild) {
        n = n.firstChild;
      } else {
        after = true;
      }
    }
    return {
      node: lineNode,
      index: 1,
      maxIndex: 1
    };
  }, "getPointForLineAndChar");
  const nodeText = /* @__PURE__ */ __name((n) => n.textContent || n.nodeValue || "", "nodeText");
  const getLineAndCharForPoint = /* @__PURE__ */ __name((point) => {
    if (point.node === targetBody) {
      if (point.index === 0) {
        return [0, 0];
      } else {
        const N = rep.lines.length();
        const ln = rep.lines.atIndex(N - 1);
        return [N - 1, ln.text.length];
      }
    } else {
      let n = point.node;
      let col = 0;
      if (isNodeText(n)) {
        col = point.index;
      } else if (point.index > 0) {
        col = nodeText(n).length;
      }
      let parNode, prevSib;
      while ((parNode = n.parentNode) !== targetBody) {
        if (prevSib = n.previousSibling) {
          n = prevSib;
          col += nodeText(n).length;
        } else {
          n = parNode;
        }
      }
      if (n.firstChild && isBlockElement(n.firstChild)) {
        col += 1;
      }
      const lineEntry = rep.lines.atKey(n.id);
      const lineNum = rep.lines.indexOfEntry(lineEntry);
      return [lineNum, col];
    }
  }, "getLineAndCharForPoint");
  editorInfo.ace_getLineAndCharForPoint = getLineAndCharForPoint;
  const createDomLineEntry = /* @__PURE__ */ __name((lineString) => {
    const info = doCreateDomLine(lineString.length > 0);
    const newNode = info.node;
    return {
      key: uniqueId(newNode),
      text: lineString,
      lineNode: newNode,
      domInfo: info,
      lineMarker: 0
    };
  }, "createDomLineEntry");
  const performDocumentApplyChangeset = /* @__PURE__ */ __name((changes, insertsAfterSelection) => {
    const domAndRepSplice = /* @__PURE__ */ __name((startLine, deleteCount, newLineStrings) => {
      const keysToDelete = [];
      if (deleteCount > 0) {
        let entryToDelete = rep.lines.atIndex(startLine);
        for (let i = 0; i < deleteCount; i++) {
          keysToDelete.push(entryToDelete.key);
          entryToDelete = rep.lines.next(entryToDelete);
        }
      }
      const lineEntries = newLineStrings.map(createDomLineEntry);
      doRepLineSplice(startLine, deleteCount, lineEntries);
      let nodeToAddAfter;
      if (startLine > 0) {
        nodeToAddAfter = getCleanNodeByKey(rep.lines.atIndex(startLine - 1).key);
      } else {
        nodeToAddAfter = null;
      }
      insertDomLines(nodeToAddAfter, lineEntries.map((entry) => entry.domInfo));
      for (const k of keysToDelete) {
        const n = targetDoc.getElementById(k);
        n.parentNode.removeChild(n);
      }
      if (rep.selStart && rep.selStart[0] >= startLine && rep.selStart[0] <= startLine + deleteCount || rep.selEnd && rep.selEnd[0] >= startLine && rep.selEnd[0] <= startLine + deleteCount) {
        currentCallStack.selectionAffected = true;
      }
    }, "domAndRepSplice");
    doRepApplyChangeset(changes, insertsAfterSelection);
    let requiredSelectionSetting = null;
    if (rep.selStart && rep.selEnd) {
      const selStartChar = rep.lines.offsetOfIndex(rep.selStart[0]) + rep.selStart[1];
      const selEndChar = rep.lines.offsetOfIndex(rep.selEnd[0]) + rep.selEnd[1];
      const result = (0, import_Changeset.characterRangeFollow)(changes, selStartChar, selEndChar, insertsAfterSelection);
      requiredSelectionSetting = [result[0], result[1], rep.selFocusAtStart];
    }
    const linesMutatee = {
      splice: /* @__PURE__ */ __name((start, numRemoved, ...args) => {
        domAndRepSplice(start, numRemoved, args.map((s) => s.slice(0, -1)));
      }, "splice"),
      get: /* @__PURE__ */ __name((i) => `${rep.lines.atIndex(i).text}
`, "get"),
      length: /* @__PURE__ */ __name(() => rep.lines.length(), "length")
    };
    (0, import_Changeset.mutateTextLines)(changes, linesMutatee);
    if (requiredSelectionSetting) {
      performSelectionChange(
        lineAndColumnFromChar(requiredSelectionSetting[0]),
        lineAndColumnFromChar(requiredSelectionSetting[1]),
        requiredSelectionSetting[2]
      );
    }
  }, "performDocumentApplyChangeset");
  const doRepApplyChangeset = /* @__PURE__ */ __name((changes, insertsAfterSelection) => {
    (0, import_Changeset.checkRep)(changes);
    if ((0, import_Changeset.oldLen)(changes) !== rep.alltext.length) {
      const errMsg = `${(0, import_Changeset.oldLen)(changes)}/${rep.alltext.length}`;
      throw new Error(`doRepApplyChangeset length mismatch: ${errMsg}`);
    }
    const editEvent = currentCallStack.editEvent;
    if (editEvent.eventType === "nonundoable") {
      if (!editEvent.changeset) {
        editEvent.changeset = changes;
      } else {
        editEvent.changeset = (0, import_Changeset.compose)(editEvent.changeset, changes, rep.apool);
      }
    } else {
      const inverseChangeset = (0, import_Changeset.inverse)(changes, {
        get: /* @__PURE__ */ __name((i) => `${rep.lines.atIndex(i).text}
`, "get"),
        length: /* @__PURE__ */ __name(() => rep.lines.length(), "length")
      }, rep.alines, rep.apool);
      if (!editEvent.backset) {
        editEvent.backset = inverseChangeset;
      } else {
        editEvent.backset = (0, import_Changeset.compose)(inverseChangeset, editEvent.backset, rep.apool);
      }
    }
    (0, import_Changeset.mutateAttributionLines)(changes, rep.alines, rep.apool);
    if (changesetTracker.isTracking()) {
      changesetTracker.composeUserChangeset(changes);
    }
  }, "doRepApplyChangeset");
  const lineAndColumnFromChar = /* @__PURE__ */ __name((x) => {
    const lineEntry = rep.lines.atOffset(x);
    const lineStart = rep.lines.offsetOfEntry(lineEntry);
    const lineNum = rep.lines.indexOfEntry(lineEntry);
    return [lineNum, x - lineStart];
  }, "lineAndColumnFromChar");
  const performDocumentReplaceCharRange = /* @__PURE__ */ __name((startChar, endChar, newText) => {
    if (startChar === endChar && newText.length === 0) {
      return;
    }
    if (endChar === rep.alltext.length) {
      if (startChar === endChar) {
        startChar--;
        endChar--;
        newText = `
${newText.substring(0, newText.length - 1)}`;
      } else if (newText.length === 0) {
        startChar--;
        endChar--;
      } else {
        endChar--;
        newText = newText.substring(0, newText.length - 1);
      }
    }
    performDocumentReplaceRange(
      lineAndColumnFromChar(startChar),
      lineAndColumnFromChar(endChar),
      newText
    );
  }, "performDocumentReplaceCharRange");
  const performDocumentApplyAttributesToCharRange = /* @__PURE__ */ __name((start, end, attribs) => {
    end = Math.min(end, rep.alltext.length - 1);
    documentAttributeManager.setAttributesOnRange(
      lineAndColumnFromChar(start),
      lineAndColumnFromChar(end),
      attribs
    );
  }, "performDocumentApplyAttributesToCharRange");
  editorInfo.ace_performDocumentApplyAttributesToCharRange = performDocumentApplyAttributesToCharRange;
  const setAttributeOnSelection = /* @__PURE__ */ __name((attributeName, attributeValue) => {
    if (!(rep.selStart && rep.selEnd)) return;
    documentAttributeManager.setAttributesOnRange(rep.selStart, rep.selEnd, [
      [attributeName, attributeValue]
    ]);
  }, "setAttributeOnSelection");
  editorInfo.ace_setAttributeOnSelection = setAttributeOnSelection;
  const getAttributeOnSelection = /* @__PURE__ */ __name((attributeName, prevChar) => {
    if (!(rep.selStart && rep.selEnd)) return;
    const isNotSelection = rep.selStart[0] === rep.selEnd[0] && rep.selEnd[1] === rep.selStart[1];
    if (isNotSelection) {
      if (prevChar) {
        if (rep.selStart[1] !== 0) {
          rep.selStart[1]--;
        }
      }
    }
    const withIt = new import_AttributeMap.default(rep.apool).set(attributeName, "true").toString();
    const withItRegex = new RegExp(`${withIt.replace(/\*/g, "\\*")}(\\*|$)`);
    const hasIt = /* @__PURE__ */ __name((attribs) => withItRegex.test(attribs), "hasIt");
    const rangeHasAttrib = /* @__PURE__ */ __name((selStart, selEnd) => {
      if (selStart[1] === selEnd[1] && selStart[0] === selEnd[0]) return false;
      if (selStart[0] !== selEnd[0]) {
        let hasAttrib2 = true;
        hasAttrib2 = hasAttrib2 && rangeHasAttrib(selStart, [selStart[0], rep.lines.atIndex(selStart[0]).text.length]);
        for (let n = selStart[0] + 1; n < selEnd[0]; n++) {
          hasAttrib2 = hasAttrib2 && rangeHasAttrib([n, 0], [n, rep.lines.atIndex(n).text.length]);
        }
        hasAttrib2 = hasAttrib2 && rangeHasAttrib([selEnd[0], 0], [selEnd[0], selEnd[1]]);
        return hasAttrib2;
      }
      const lineNum = selStart[0];
      const start = selStart[1];
      const end = selEnd[1];
      let hasAttrib = true;
      let indexIntoLine = 0;
      for (const op of (0, import_Changeset.deserializeOps)(rep.alines[lineNum])) {
        const opStartInLine = indexIntoLine;
        const opEndInLine = opStartInLine + op.chars;
        if (!hasIt(op.attribs)) {
          if (!(opEndInLine <= start || opStartInLine >= end)) {
            hasAttrib = false;
            break;
          }
        }
        indexIntoLine = opEndInLine;
      }
      return hasAttrib;
    }, "rangeHasAttrib");
    return rangeHasAttrib(rep.selStart, rep.selEnd);
  }, "getAttributeOnSelection");
  editorInfo.ace_getAttributeOnSelection = getAttributeOnSelection;
  const toggleAttributeOnSelection = /* @__PURE__ */ __name((attributeName) => {
    if (!(rep.selStart && rep.selEnd)) return;
    let selectionAllHasIt = true;
    const withIt = new import_AttributeMap.default(rep.apool).set(attributeName, "true").toString();
    const withItRegex = new RegExp(`${withIt.replace(/\*/g, "\\*")}(\\*|$)`);
    const hasIt = /* @__PURE__ */ __name((attribs) => withItRegex.test(attribs), "hasIt");
    const selStartLine = rep.selStart[0];
    const selEndLine = rep.selEnd[0];
    for (let n = selStartLine; n <= selEndLine; n++) {
      let indexIntoLine = 0;
      let selectionStartInLine = 0;
      if (documentAttributeManager.lineHasMarker(n)) {
        selectionStartInLine = 1;
      }
      let selectionEndInLine = rep.lines.atIndex(n).text.length;
      if (n === selStartLine) {
        selectionStartInLine = rep.selStart[1];
      }
      if (n === selEndLine) {
        selectionEndInLine = rep.selEnd[1];
      }
      for (const op of (0, import_Changeset.deserializeOps)(rep.alines[n])) {
        const opStartInLine = indexIntoLine;
        const opEndInLine = opStartInLine + op.chars;
        if (!hasIt(op.attribs)) {
          if (!(opEndInLine <= selectionStartInLine || opStartInLine >= selectionEndInLine)) {
            selectionAllHasIt = false;
            break;
          }
        }
        indexIntoLine = opEndInLine;
      }
      if (!selectionAllHasIt) {
        break;
      }
    }
    const attributeValue = selectionAllHasIt ? "" : "true";
    documentAttributeManager.setAttributesOnRange(
      rep.selStart,
      rep.selEnd,
      [[attributeName, attributeValue]]
    );
    if (attribIsFormattingStyle(attributeName)) {
      updateStyleButtonState(attributeName, !selectionAllHasIt);
    }
  }, "toggleAttributeOnSelection");
  editorInfo.ace_toggleAttributeOnSelection = toggleAttributeOnSelection;
  const performDocumentReplaceSelection = /* @__PURE__ */ __name((newText) => {
    if (!(rep.selStart && rep.selEnd)) return;
    performDocumentReplaceRange(rep.selStart, rep.selEnd, newText);
  }, "performDocumentReplaceSelection");
  const doRepLineSplice = /* @__PURE__ */ __name((startLine, deleteCount, newLineEntries) => {
    for (const entry of newLineEntries) entry.width = entry.text.length + 1;
    const startOldChar = rep.lines.offsetOfIndex(startLine);
    const endOldChar = rep.lines.offsetOfIndex(startLine + deleteCount);
    rep.lines.splice(startLine, deleteCount, newLineEntries);
    currentCallStack.docTextChanged = true;
    currentCallStack.repChanged = true;
    const newText = newLineEntries.map((e) => `${e.text}
`).join("");
    rep.alltext = rep.alltext.substring(0, startOldChar) + newText + rep.alltext.substring(endOldChar, rep.alltext.length);
  }, "doRepLineSplice");
  const doIncorpLineSplice = /* @__PURE__ */ __name((startLine, deleteCount, newLineEntries, lineAttribs, hints) => {
    const startOldChar = rep.lines.offsetOfIndex(startLine);
    const endOldChar = rep.lines.offsetOfIndex(startLine + deleteCount);
    const oldRegionStart = rep.lines.offsetOfIndex(startLine);
    let selStartHintChar, selEndHintChar;
    if (hints && hints.selStart) {
      selStartHintChar = rep.lines.offsetOfIndex(hints.selStart[0]) + hints.selStart[1] - oldRegionStart;
    }
    if (hints && hints.selEnd) {
      selEndHintChar = rep.lines.offsetOfIndex(hints.selEnd[0]) + hints.selEnd[1] - oldRegionStart;
    }
    const newText = newLineEntries.map((e) => `${e.text}
`).join("");
    const oldText = rep.alltext.substring(startOldChar, endOldChar);
    const oldAttribs = rep.alines.slice(startLine, startLine + deleteCount).join("");
    const newAttribs = `${lineAttribs.join("|1+1")}|1+1`;
    const analysis = analyzeChange(oldText, newText, oldAttribs, newAttribs, selStartHintChar, selEndHintChar);
    const commonStart = analysis[0];
    let commonEnd = analysis[1];
    let shortOldText = oldText.substring(commonStart, oldText.length - commonEnd);
    let shortNewText = newText.substring(commonStart, newText.length - commonEnd);
    let spliceStart = startOldChar + commonStart;
    let spliceEnd = endOldChar - commonEnd;
    let shiftFinalNewlineToBeforeNewText = false;
    if (shortOldText.charAt(shortOldText.length - 1) === "\n" && shortNewText.charAt(shortNewText.length - 1) === "\n") {
      shortOldText = shortOldText.slice(0, -1);
      shortNewText = shortNewText.slice(0, -1);
      spliceEnd--;
      commonEnd++;
    }
    if (shortOldText.length === 0 && spliceStart === rep.alltext.length && shortNewText.length > 0) {
      spliceStart--;
      spliceEnd--;
      shortNewText = `
${shortNewText.slice(0, -1)}`;
      shiftFinalNewlineToBeforeNewText = true;
    }
    if (spliceEnd === rep.alltext.length && shortOldText.length > 0 && shortNewText.length === 0) {
      if (rep.alltext.charAt(spliceStart - 1) === "\n") {
        spliceStart--;
        spliceEnd--;
      }
    }
    if (!(shortOldText.length === 0 && shortNewText.length === 0)) {
      const oldDocText = rep.alltext;
      const oldLen2 = oldDocText.length;
      const spliceStartLine = rep.lines.indexOfOffset(spliceStart);
      const spliceStartLineStart = rep.lines.offsetOfIndex(spliceStartLine);
      const startBuilder = /* @__PURE__ */ __name(() => {
        const builder = new import_Builder.Builder(oldLen2);
        builder.keep(spliceStartLineStart, spliceStartLine);
        builder.keep(spliceStart - spliceStartLineStart);
        return builder;
      }, "startBuilder");
      const eachAttribRun = /* @__PURE__ */ __name((attribs, func) => {
        let textIndex = 0;
        const newTextStart = commonStart;
        const newTextEnd = newText.length - commonEnd - (shiftFinalNewlineToBeforeNewText ? 1 : 0);
        for (const op of (0, import_Changeset.deserializeOps)(attribs)) {
          const nextIndex = textIndex + op.chars;
          if (!(nextIndex <= newTextStart || textIndex >= newTextEnd)) {
            func(Math.max(newTextStart, textIndex), Math.min(newTextEnd, nextIndex), op.attribs);
          }
          textIndex = nextIndex;
        }
      }, "eachAttribRun");
      const justApplyStyles = shortNewText === shortOldText;
      let theChangeset;
      if (justApplyStyles) {
        const incorpedAttribClearer = cachedStrFunc(
          (oldAtts) => (0, import_Changeset.mapAttribNumbers)(oldAtts, (n) => {
            const k = rep.apool.getAttribKey(n);
            if (isStyleAttribute(k)) {
              return rep.apool.putAttrib([k, ""]);
            }
            return false;
          })
        );
        const builder1 = startBuilder();
        if (shiftFinalNewlineToBeforeNewText) {
          builder1.keep(1, 1);
        }
        eachAttribRun(oldAttribs, (start, end, attribs) => {
          builder1.keepText(newText.substring(start, end), incorpedAttribClearer(attribs));
        });
        const clearer = builder1.toString();
        const builder2 = startBuilder();
        if (shiftFinalNewlineToBeforeNewText) {
          builder2.keep(1, 1);
        }
        eachAttribRun(newAttribs, (start, end, attribs) => {
          builder2.keepText(newText.substring(start, end), attribs);
        });
        const styler = builder2.toString();
        theChangeset = (0, import_Changeset.compose)(clearer, styler, rep.apool);
      } else {
        const builder = startBuilder();
        const spliceEndLine = rep.lines.indexOfOffset(spliceEnd);
        const spliceEndLineStart = rep.lines.offsetOfIndex(spliceEndLine);
        if (spliceEndLineStart > spliceStart) {
          builder.remove(spliceEndLineStart - spliceStart, spliceEndLine - spliceStartLine);
          builder.remove(spliceEnd - spliceEndLineStart);
        } else {
          builder.remove(spliceEnd - spliceStart);
        }
        let isNewTextMultiauthor = false;
        const authorizer = cachedStrFunc((oldAtts) => {
          const attribs = import_AttributeMap.default.fromString(oldAtts, rep.apool);
          if (!isNewTextMultiauthor || !attribs.has("author")) attribs.set("author", thisAuthor);
          return attribs.toString();
        });
        let foundDomAuthor = "";
        eachAttribRun(newAttribs, (start, end, attribs) => {
          const a = import_AttributeMap.default.fromString(attribs, rep.apool).get("author");
          if (a && a !== foundDomAuthor) {
            if (!foundDomAuthor) {
              foundDomAuthor = a;
            } else {
              isNewTextMultiauthor = true;
            }
          }
        });
        if (shiftFinalNewlineToBeforeNewText) {
          builder.insert("\n", authorizer(""));
        }
        eachAttribRun(newAttribs, (start, end, attribs) => {
          builder.insert(newText.substring(start, end), authorizer(attribs));
        });
        theChangeset = builder.toString();
      }
      doRepApplyChangeset(theChangeset);
    }
    doRepLineSplice(startLine, deleteCount, newLineEntries);
  }, "doIncorpLineSplice");
  const cachedStrFunc = /* @__PURE__ */ __name((func) => {
    const cache = {};
    return (s) => {
      if (!cache[s]) {
        cache[s] = func(s);
      }
      return cache[s];
    };
  }, "cachedStrFunc");
  const analyzeChange = /* @__PURE__ */ __name((oldText, newText, oldAttribs, newAttribs, optSelStartHint, optSelEndHint) => {
    const incorpedAttribFilter = /* @__PURE__ */ __name((anum) => !isDefaultLineAttribute(rep.apool.getAttribKey(anum)), "incorpedAttribFilter");
    const attribRuns = /* @__PURE__ */ __name((attribs) => {
      const lengs = [];
      const atts = [];
      for (const op of (0, import_Changeset.deserializeOps)(attribs)) {
        lengs.push(op.chars);
        atts.push(op.attribs);
      }
      return [lengs, atts];
    }, "attribRuns");
    const attribIterator = /* @__PURE__ */ __name((runs, backward) => {
      const lengs = runs[0];
      const atts = runs[1];
      let i = backward ? lengs.length - 1 : 0;
      let j = 0;
      const next = /* @__PURE__ */ __name(() => {
        while (j >= lengs[i]) {
          if (backward) i--;
          else i++;
          j = 0;
        }
        const a = atts[i];
        j++;
        return a;
      }, "next");
      return next;
    }, "attribIterator");
    const oldLen2 = oldText.length;
    const newLen = newText.length;
    const minLen = Math.min(oldLen2, newLen);
    const oldARuns = attribRuns((0, import_Changeset.filterAttribNumbers)(oldAttribs, incorpedAttribFilter));
    const newARuns = attribRuns((0, import_Changeset.filterAttribNumbers)(newAttribs, incorpedAttribFilter));
    let commonStart = 0;
    const oldStartIter = attribIterator(oldARuns, false);
    const newStartIter = attribIterator(newARuns, false);
    while (commonStart < minLen) {
      if (oldText.charAt(commonStart) === newText.charAt(commonStart) && oldStartIter() === newStartIter()) {
        commonStart++;
      } else {
        break;
      }
    }
    let commonEnd = 0;
    const oldEndIter = attribIterator(oldARuns, true);
    const newEndIter = attribIterator(newARuns, true);
    while (commonEnd < minLen) {
      if (commonEnd === 0) {
        oldEndIter();
        newEndIter();
        commonEnd++;
      } else if (oldText.charAt(oldLen2 - 1 - commonEnd) === newText.charAt(newLen - 1 - commonEnd) && oldEndIter() === newEndIter()) {
        commonEnd++;
      } else {
        break;
      }
    }
    let hintedCommonEnd = -1;
    if (typeof optSelEndHint === "number") {
      hintedCommonEnd = newLen - optSelEndHint;
    }
    if (commonStart + commonEnd > oldLen2) {
      const minCommonEnd = oldLen2 - commonStart;
      const maxCommonEnd = commonEnd;
      if (hintedCommonEnd >= minCommonEnd && hintedCommonEnd <= maxCommonEnd) {
        commonEnd = hintedCommonEnd;
      } else {
        commonEnd = minCommonEnd;
      }
      commonStart = oldLen2 - commonEnd;
    }
    if (commonStart + commonEnd > newLen) {
      const minCommonEnd = newLen - commonStart;
      const maxCommonEnd = commonEnd;
      if (hintedCommonEnd >= minCommonEnd && hintedCommonEnd <= maxCommonEnd) {
        commonEnd = hintedCommonEnd;
      } else {
        commonEnd = minCommonEnd;
      }
      commonStart = newLen - commonEnd;
    }
    return [commonStart, commonEnd];
  }, "analyzeChange");
  const equalLineAndChars = /* @__PURE__ */ __name((a, b) => {
    if (!a) return !b;
    if (!b) return !a;
    return a[0] === b[0] && a[1] === b[1];
  }, "equalLineAndChars");
  const performSelectionChange = /* @__PURE__ */ __name((selectStart, selectEnd, focusAtStart) => {
    if (repSelectionChange(selectStart, selectEnd, focusAtStart)) {
      currentCallStack.selectionAffected = true;
    }
  }, "performSelectionChange");
  editorInfo.ace_performSelectionChange = performSelectionChange;
  const repSelectionChange = /* @__PURE__ */ __name((selectStart, selectEnd, focusAtStart) => {
    focusAtStart = !!focusAtStart;
    const newSelFocusAtStart = focusAtStart && (!selectStart || !selectEnd || selectStart[0] !== selectEnd[0] || selectStart[1] !== selectEnd[1]);
    if (!equalLineAndChars(rep.selStart, selectStart) || !equalLineAndChars(rep.selEnd, selectEnd) || rep.selFocusAtStart !== newSelFocusAtStart) {
      rep.selStart = selectStart;
      rep.selEnd = selectEnd;
      rep.selFocusAtStart = newSelFocusAtStart;
      currentCallStack.repChanged = true;
      selectFormattingButtonIfLineHasStyleApplied(rep);
      hooks.callAll("aceSelectionChanged", {
        rep,
        callstack: currentCallStack,
        documentAttributeManager
      });
      const docTextChanged = currentCallStack.docTextChanged;
      if (!docTextChanged) {
        const isScrollableEvent = !isPadLoading(currentCallStack.type) && isScrollableEditEvent(currentCallStack.type);
        const innerHeight = getInnerHeight();
        scroll.scrollWhenCaretIsInTheLastLineOfViewportWhenNecessary(
          rep,
          isScrollableEvent,
          innerHeight * 2
        );
      }
      return true;
    }
    return false;
  }, "repSelectionChange");
  const isPadLoading = /* @__PURE__ */ __name((t) => t === "setup" || t === "setBaseText" || t === "importText", "isPadLoading");
  const updateStyleButtonState = /* @__PURE__ */ __name((attribName, hasStyleOnRepSelection) => {
    const $formattingButton = window.$(`[data-key="${attribName}"]`).find("a");
    $formattingButton.toggleClass(SELECT_BUTTON_CLASS, hasStyleOnRepSelection);
  }, "updateStyleButtonState");
  const attribIsFormattingStyle = /* @__PURE__ */ __name((attribName) => FORMATTING_STYLES.indexOf(attribName) !== -1, "attribIsFormattingStyle");
  const selectFormattingButtonIfLineHasStyleApplied = /* @__PURE__ */ __name((rep2) => {
    for (const style of FORMATTING_STYLES) {
      const hasStyleOnRepSelection = documentAttributeManager.hasAttributeOnSelectionOrCaretPosition(style);
      updateStyleButtonState(style, hasStyleOnRepSelection);
    }
  }, "selectFormattingButtonIfLineHasStyleApplied");
  const doCreateDomLine = /* @__PURE__ */ __name((nonEmpty) => domline.createDomLine(nonEmpty, doesWrap, browser, document), "doCreateDomLine");
  const textify = /* @__PURE__ */ __name((str) => str.replace(/[\n\r ]/g, " ").replace(/\t/g, "        "), "textify");
  const _blockElems = {
    div: 1,
    p: 1,
    pre: 1,
    li: 1,
    ol: 1,
    ul: 1
  };
  for (const element of hooks.callAll("aceRegisterBlockElements")) _blockElems[element] = 1;
  const isBlockElement = /* @__PURE__ */ __name((n) => !!_blockElems[(n.tagName || "").toLowerCase()], "isBlockElement");
  editorInfo.ace_isBlockElement = isBlockElement;
  const getDirtyRanges = /* @__PURE__ */ __name(() => {
    const cleanNodeForIndexCache = {};
    const N = rep.lines.length();
    const cleanNodeForIndex = /* @__PURE__ */ __name((i) => {
      if (cleanNodeForIndexCache[i] === void 0) {
        let result;
        if (i < 0 || i >= N) {
          result = true;
        } else {
          const key = rep.lines.atIndex(i).key;
          result = getCleanNodeByKey(key) || false;
        }
        cleanNodeForIndexCache[i] = result;
      }
      return cleanNodeForIndexCache[i];
    }, "cleanNodeForIndex");
    const isConsecutiveCache = {};
    const isConsecutive = /* @__PURE__ */ __name((i) => {
      if (isConsecutiveCache[i] === void 0) {
        isConsecutiveCache[i] = (() => {
          const a = cleanNodeForIndex(i - 1);
          const b = cleanNodeForIndex(i);
          if (!a || !b) return false;
          if (a === true && b === true) return !targetBody.firstChild;
          if (a === true && b.previousSibling) return false;
          if (b === true && a.nextSibling) return false;
          if (a === true || b === true) return true;
          return a.nextSibling === b;
        })();
      }
      return isConsecutiveCache[i];
    }, "isConsecutive");
    const isClean = /* @__PURE__ */ __name((i) => !!cleanNodeForIndex(i), "isClean");
    const cleanRanges = [
      [-1, N + 1]
    ];
    const rangeForLine = /* @__PURE__ */ __name((i) => {
      for (const [idx, r] of cleanRanges.entries()) {
        if (i < r[0]) return -1;
        if (i < r[1]) return idx;
      }
      return -1;
    }, "rangeForLine");
    const removeLineFromRange = /* @__PURE__ */ __name((rng, line) => {
      const a = cleanRanges[rng][0];
      const b = cleanRanges[rng][1];
      if (a + 1 === b) cleanRanges.splice(rng, 1);
      else if (line === a) cleanRanges[rng][0]++;
      else if (line === b - 1) cleanRanges[rng][1]--;
      else cleanRanges.splice(rng, 1, [a, line], [line + 1, b]);
    }, "removeLineFromRange");
    const splitRange = /* @__PURE__ */ __name((rng, pt) => {
      const a = cleanRanges[rng][0];
      const b = cleanRanges[rng][1];
      cleanRanges.splice(rng, 1, [a, pt], [pt, b]);
    }, "splitRange");
    const correctedLines = {};
    const correctlyAssignLine = /* @__PURE__ */ __name((line) => {
      if (correctedLines[line]) return true;
      correctedLines[line] = true;
      const rng = rangeForLine(line);
      const lineClean = isClean(line);
      if (rng < 0) {
        if (lineClean) {
        }
        return true;
      }
      if (!lineClean) {
        removeLineFromRange(rng, line);
        return false;
      } else {
        const a = cleanRanges[rng][0];
        const b = cleanRanges[rng][1];
        let didSomething = false;
        if (a < line && isClean(line - 1) && !isConsecutive(line)) {
          splitRange(rng, line);
          didSomething = true;
        }
        if (b > line + 1 && isClean(line + 1) && !isConsecutive(line + 1)) {
          splitRange(rng, line + 1);
          didSomething = true;
        }
        return !didSomething;
      }
    }, "correctlyAssignLine");
    const detectChangesAroundLine = /* @__PURE__ */ __name((line, reqInARow) => {
      let correctInARow = 0;
      let currentIndex = line;
      while (correctInARow < reqInARow && currentIndex >= 0) {
        if (correctlyAssignLine(currentIndex)) {
          correctInARow++;
        } else {
          correctInARow = 0;
        }
        currentIndex--;
      }
      correctInARow = 0;
      currentIndex = line;
      while (correctInARow < reqInARow && currentIndex < N) {
        if (correctlyAssignLine(currentIndex)) {
          correctInARow++;
        } else {
          correctInARow = 0;
        }
        currentIndex++;
      }
    }, "detectChangesAroundLine");
    if (N === 0) {
      if (!isConsecutive(0)) {
        splitRange(0, 0);
      }
    } else {
      detectChangesAroundLine(0, 1);
      detectChangesAroundLine(N - 1, 1);
      for (const k of Object.keys(observedChanges.cleanNodesNearChanges)) {
        const key = k.substring(1);
        if (rep.lines.containsKey(key)) {
          const line = rep.lines.indexOfKey(key);
          detectChangesAroundLine(line, 2);
        }
      }
    }
    const dirtyRanges = [];
    for (let r = 0; r < cleanRanges.length - 1; r++) {
      dirtyRanges.push([cleanRanges[r][1], cleanRanges[r + 1][0]]);
    }
    return dirtyRanges;
  }, "getDirtyRanges");
  const markNodeClean = /* @__PURE__ */ __name((n) => {
    setAssoc(n, "dirtiness", { nodeId: uniqueId(n), knownHTML: n.innerHTML });
  }, "markNodeClean");
  const isNodeDirty = /* @__PURE__ */ __name((n) => {
    if (n.parentNode !== targetBody) return true;
    const data = getAssoc(n, "dirtiness");
    if (!data) return true;
    if (n.id !== data.nodeId) return true;
    if (n.innerHTML !== data.knownHTML) return true;
    return false;
  }, "isNodeDirty");
  const handleClick = /* @__PURE__ */ __name((evt) => {
    inCallStackIfNecessary("handleClick", () => {
      idleWorkTimer.atMost(200);
    });
    const isLink = /* @__PURE__ */ __name((n) => (n.tagName || "").toLowerCase() === "a" && n.href, "isLink");
    if (evt.button !== 2 && evt.button !== 3) {
      let n = evt.target;
      while (n && n.parentNode && !isLink(n)) {
        n = n.parentNode;
      }
      if (n && isLink(n)) {
        try {
          window.open(n.href, "_blank", "noopener,noreferrer");
          if (evt.ctrlKey) window.focus();
        } catch (e) {
        }
        evt.preventDefault();
      }
    }
    hideEditBarDropdowns();
  }, "handleClick");
  const hideEditBarDropdowns = /* @__PURE__ */ __name(() => {
    window.padeditbar.toggleDropDown("none");
  }, "hideEditBarDropdowns");
  const renumberList = /* @__PURE__ */ __name((lineNum) => {
    let type = getLineListType(lineNum);
    if (!type) {
      return null;
    }
    type = /([a-z]+)[0-9]+/.exec(type);
    if (type[1] === "indent") {
      return null;
    }
    while (lineNum - 1 >= 0 && (type = getLineListType(lineNum - 1))) {
      type = /([a-z]+)[0-9]+/.exec(type);
      if (type[1] === "indent") break;
      lineNum--;
    }
    const builder = new import_Builder.Builder(rep.lines.totalWidth());
    let loc = [0, 0];
    const applyNumberList = /* @__PURE__ */ __name((line, level) => {
      let position = 1;
      let curLevel = level;
      let listType;
      let prevType = "";
      while (listType = getLineListType(line)) {
        listType = /([a-z]+)([0-9]+)/.exec(listType);
        curLevel = Number(listType[2]);
        const curType = listType[1];
        if (isNaN(curLevel) || listType[1] === "indent") {
          return line;
        } else if (curLevel === level) {
          if (prevType && prevType !== curType) {
            position = 1;
          }
          prevType = curType;
          (0, import_ChangesetUtils.buildKeepRange)(rep, builder, loc, loc = [line, 0]);
          (0, import_ChangesetUtils.buildKeepRange)(rep, builder, loc, loc = [line, 1], [
            ["start", position]
          ], rep.apool);
          position++;
          line++;
        } else if (curLevel < level) {
          return line;
        } else {
          line = applyNumberList(line, level + 1);
        }
      }
      return line;
    }, "applyNumberList");
    applyNumberList(lineNum, 1);
    const cs = builder.toString();
    if (!(0, import_Changeset.isIdentity)(cs)) {
      performDocumentApplyChangeset(cs);
    }
  }, "renumberList");
  editorInfo.ace_renumberList = renumberList;
  let _skipRenumber = false;
  const setLineListType = /* @__PURE__ */ __name((lineNum, listType) => {
    if (listType === "") {
      documentAttributeManager.removeAttributeOnLine(lineNum, listAttributeName);
      documentAttributeManager.removeAttributeOnLine(lineNum, "start");
    } else {
      documentAttributeManager.setAttributeOnLine(lineNum, listAttributeName, listType);
    }
    if (_skipRenumber) return;
    if (renumberList(lineNum + 1) == null) {
      renumberList(lineNum);
    }
  }, "setLineListType");
  const doReturnKey = /* @__PURE__ */ __name(() => {
    if (!(rep.selStart && rep.selEnd)) {
      return;
    }
    const lineNum = rep.selStart[0];
    let listType = getLineListType(lineNum);
    if (listType) {
      const text = rep.lines.atIndex(lineNum).text;
      listType = /([a-z]+)([0-9]+)/.exec(listType);
      const type = listType[1];
      const level = Number(listType[2]);
      if (text === "*" && type !== "indent") {
        if (level > 1) {
          setLineListType(lineNum, type + (level - 1));
        } else {
          setLineListType(lineNum, "");
          renumberList(lineNum + 1);
        }
      } else if (lineNum + 1 <= rep.lines.length()) {
        performDocumentReplaceSelection("\n");
        setLineListType(lineNum + 1, type + level);
      }
    } else {
      const caretColumn2 = rep.selStart[1];
      performDocumentReplaceSelection("\n");
      handleReturnIndentation();
      const lineAttrs = hooks.callAll("aceRegisterLineAttributes");
      if (lineAttrs.length > 0) {
        for (const attrName of lineAttrs) {
          const value = documentAttributeManager.getAttributeOnLine(lineNum, attrName);
          if (!value) continue;
          if (caretColumn2 === 0) {
            documentAttributeManager.removeAttributeOnLine(lineNum, attrName);
            documentAttributeManager.setAttributeOnLine(lineNum + 1, attrName, value);
          } else {
            documentAttributeManager.setAttributeOnLine(lineNum + 1, attrName, value);
          }
        }
      }
    }
  }, "doReturnKey");
  editorInfo.ace_doReturnKey = doReturnKey;
  const doIndentOutdent = /* @__PURE__ */ __name((isOut) => {
    if (!(rep.selStart && rep.selEnd || rep.selStart[0] === rep.selEnd[0] && rep.selStart[1] === rep.selEnd[1] && rep.selEnd[1] > 1) && isOut !== true) {
      return false;
    }
    const firstLine = rep.selStart[0];
    const lastLine = Math.max(firstLine, rep.selEnd[0] - (rep.selEnd[1] === 0 ? 1 : 0));
    const mods = [];
    for (let n = firstLine; n <= lastLine; n++) {
      let listType = getLineListType(n);
      let t = "indent";
      let level = 0;
      if (listType) {
        listType = /([a-z]+)([0-9]+)/.exec(listType);
        if (listType) {
          t = listType[1];
          level = Number(listType[2]);
        }
      }
      const newLevel = Math.max(0, Math.min(MAX_LIST_LEVEL, level + (isOut ? -1 : 1)));
      if (level !== newLevel) {
        mods.push([n, newLevel > 0 ? t + newLevel : ""]);
      }
    }
    _skipRenumber = true;
    try {
      for (const mod of mods) setLineListType(mod[0], mod[1]);
    } finally {
      _skipRenumber = false;
    }
    if (renumberList(firstLine + 1) == null) {
      renumberList(firstLine);
    }
    return true;
  }, "doIndentOutdent");
  editorInfo.ace_doIndentOutdent = doIndentOutdent;
  const doTabKey = /* @__PURE__ */ __name((shiftDown) => {
    if (!doIndentOutdent(shiftDown)) {
      performDocumentReplaceSelection(THE_TAB);
    }
  }, "doTabKey");
  const selectedLineRange = /* @__PURE__ */ __name(() => {
    if (!rep.selStart || !rep.selEnd) return [0, 0];
    return [
      Math.min(rep.selStart[0], rep.selEnd[0]),
      Math.max(rep.selStart[0], rep.selEnd[0])
    ];
  }, "selectedLineRange");
  const doDuplicateSelectedLines = /* @__PURE__ */ __name(() => {
    if (!rep.selStart || !rep.selEnd) return;
    const [start, end] = selectedLineRange();
    const lineTexts = [];
    for (let i = start; i <= end; i++) {
      lineTexts.push(rep.lines.atIndex(i).text);
    }
    const inserted = `${lineTexts.join("\n")}
`;
    performDocumentReplaceRange([end + 1, 0], [end + 1, 0], inserted);
  }, "doDuplicateSelectedLines");
  const doDeleteSelectedLines = /* @__PURE__ */ __name(() => {
    if (!rep.selStart || !rep.selEnd) return;
    const [start, end] = selectedLineRange();
    const numLines = rep.lines.length();
    if (end + 1 < numLines) {
      performDocumentReplaceRange([start, 0], [end + 1, 0], "");
    } else if (start > 0) {
      const prevLen = rep.lines.atIndex(start - 1).text.length;
      const lastLen = rep.lines.atIndex(end).text.length;
      performDocumentReplaceRange([start - 1, prevLen], [end, lastLen], "");
    } else {
      const lastLen = rep.lines.atIndex(end).text.length;
      performDocumentReplaceRange([0, 0], [end, lastLen], "");
    }
  }, "doDeleteSelectedLines");
  editorInfo.ace_doDuplicateSelectedLines = doDuplicateSelectedLines;
  editorInfo.ace_doDeleteSelectedLines = doDeleteSelectedLines;
  const doDeleteKey = /* @__PURE__ */ __name((optEvt) => {
    const evt = optEvt || {};
    let handled = false;
    if (rep.selStart) {
      if (isCaret()) {
        const lineNum = caretLine();
        const col = caretColumn();
        const lineEntry = rep.lines.atIndex(lineNum);
        const lineText = lineEntry.text;
        const lineMarker = lineEntry.lineMarker;
        if (evt.metaKey && col > lineMarker) {
          performDocumentReplaceRange([lineNum, lineMarker], [lineNum, col], "");
          handled = true;
        } else if (/^ +$/.exec(lineText.substring(lineMarker, col))) {
          const col2 = col - lineMarker;
          const tabSize = THE_TAB.length;
          const toDelete = (col2 - 1) % tabSize + 1;
          performDocumentReplaceRange([lineNum, col - toDelete], [lineNum, col], "");
          handled = true;
        }
      }
      if (!handled) {
        if (isCaret()) {
          const theLine = caretLine();
          const lineEntry = rep.lines.atIndex(theLine);
          if (caretColumn() <= lineEntry.lineMarker) {
            const prevLineListType = theLine > 0 ? getLineListType(theLine - 1) : "";
            const thisLineListType = getLineListType(theLine);
            const prevLineEntry = theLine > 0 && rep.lines.atIndex(theLine - 1);
            const prevLineBlank = prevLineEntry && prevLineEntry.text.length === prevLineEntry.lineMarker;
            const thisLineHasMarker = documentAttributeManager.lineHasMarker(theLine);
            if (thisLineListType) {
              if (prevLineBlank && !prevLineListType) {
                performDocumentReplaceRange(
                  [theLine - 1, prevLineEntry.text.length],
                  [theLine, 0],
                  ""
                );
              } else {
                performDocumentReplaceRange([theLine, 0], [theLine, lineEntry.lineMarker], "");
              }
            } else if (thisLineHasMarker && prevLineEntry) {
              performDocumentReplaceRange(
                [theLine - 1, prevLineEntry.text.length],
                [theLine, lineEntry.lineMarker],
                ""
              );
            } else if (theLine > 0) {
              performDocumentReplaceRange(
                [theLine - 1, prevLineEntry.text.length],
                [theLine, 0],
                ""
              );
            }
          } else {
            const docChar = caretDocChar();
            if (docChar > 0) {
              if (evt.metaKey || evt.ctrlKey || evt.altKey) {
                let deleteBackTo = docChar - 1;
                while (deleteBackTo > lineEntry.lineMarker && isWordChar(rep.alltext.charAt(deleteBackTo - 1))) {
                  deleteBackTo--;
                }
                performDocumentReplaceCharRange(deleteBackTo, docChar, "");
              } else {
                performDocumentReplaceCharRange(docChar - 1, docChar, "");
              }
            }
          }
        } else {
          performDocumentReplaceSelection("");
        }
      }
    }
    const line = caretLine();
    if (line !== -1 && renumberList(line + 1) == null) {
      renumberList(line);
    }
  }, "doDeleteKey");
  const isWordChar = /* @__PURE__ */ __name((c) => import_pad_utils.default.wordCharRegex.test(c), "isWordChar");
  editorInfo.ace_isWordChar = isWordChar;
  const handleKeyEvent = /* @__PURE__ */ __name((evt) => {
    if (!isEditable) return;
    const { type, charCode, keyCode, which, shiftKey } = evt;
    let altKey = evt.altKey;
    if (evt.originalEvent.location !== void 0) {
      altKey = altKey && evt.originalEvent.location === evt.originalEvent.DOM_KEY_LOCATION_LEFT;
    }
    const isModKey = !charCode && (type === "keyup" || type === "keydown") && (keyCode === 16 || keyCode === 17 || keyCode === 18 || keyCode === 20 || keyCode === 224 || keyCode === 91);
    if (isModKey) return;
    if (keyCode === 13 && browser.opera && type === "keypress") {
      return;
    }
    const isTypeForSpecialKey = browser.safari || browser.chrome || browser.firefox ? type === "keydown" : type === "keypress";
    const isTypeForCmdKey = browser.safari || browser.chrome || browser.firefox ? type === "keydown" : type === "keypress";
    let stopped = false;
    inCallStackIfNecessary("handleKeyEvent", function() {
      if (type === "keypress" || isTypeForSpecialKey && keyCode === 13) {
        if (!outsideKeyPress(evt)) {
          evt.preventDefault();
          stopped = true;
        }
      } else if (evt.key === "Dead") {
        stopped = true;
        return true;
      } else if (type === "keydown") {
        outsideKeyDown(evt);
      }
      let specialHandled = false;
      if (!stopped) {
        const specialHandledInHook = hooks.callAll("aceKeyEvent", {
          callstack: currentCallStack,
          editorInfo,
          rep,
          documentAttributeManager,
          evt
        });
        if (specialHandledInHook) {
          specialHandled = specialHandledInHook.indexOf(true) !== -1;
        }
        const padShortcutEnabled = window.clientVars.padShortcutEnabled;
        if (!specialHandled && isTypeForSpecialKey && altKey && keyCode === 120 && padShortcutEnabled.altF9) {
          const firstEditbarElement = window.$("#editbar").children("ul").first().children().first().children().first().children().first();
          $(this).trigger("blur");
          firstEditbarElement.trigger("focus");
          evt.preventDefault();
        }
        if (!specialHandled && type === "keydown" && altKey && keyCode === 67 && padShortcutEnabled.altC) {
          $(this).trigger("blur");
          window.chat.show();
          window.$("#chatinput").trigger("focus");
          evt.preventDefault();
        }
        if (!specialHandled && type === "keydown" && evt.ctrlKey && shiftKey && keyCode === 50 && padShortcutEnabled.cmdShift2) {
          const lineNumber = rep.selEnd[0];
          const alineAttrs = rep.alines[lineNumber];
          const apool = rep.apool;
          const authorIds = /* @__PURE__ */ new Set();
          if (alineAttrs) {
            for (const op of (0, import_Changeset.deserializeOps)(alineAttrs)) {
              const authorId = import_AttributeMap.default.fromString(op.attribs, apool).get("author");
              if (authorId) authorIds.add(authorId);
            }
          }
          const idToName = new Map(window.pad.userList().map((a) => [a.userId, a.name]));
          const myId = window.clientVars.userId;
          const authors = [...authorIds].map((id) => id === myId ? "me" : idToName.get(id) || "unknown");
          window.$.gritter.add({
            title: "Line Authors",
            text: authors.length === 0 ? "No author information is available" : authors.length === 1 ? `The author of this line is ${authors[0]}` : `The authors of this line are ${authors.join(" & ")}`,
            sticky: false,
            time: "4000"
          });
        }
        if (!specialHandled && isTypeForSpecialKey && keyCode === 8 && padShortcutEnabled.delete) {
          fastIncorp(3);
          evt.preventDefault();
          doDeleteKey(evt);
          specialHandled = true;
        }
        if (!specialHandled && isTypeForSpecialKey && keyCode === 13 && padShortcutEnabled.return) {
          fastIncorp(4);
          evt.preventDefault();
          doReturnKey();
          scheduler.setTimeout(() => {
            outerWin.scrollBy(-100, 0);
          }, 0);
          specialHandled = true;
        }
        if (!specialHandled && isTypeForSpecialKey && keyCode === 27 && padShortcutEnabled.esc) {
          fastIncorp(4);
          evt.preventDefault();
          specialHandled = true;
          const hasGritters = window.$(".gritter-item").length > 0;
          window.$.gritter.removeAll();
          if (!hasGritters) {
            try {
              const toolbar = window.parent.document.querySelector('[role="toolbar"]');
              const firstButton = toolbar?.querySelector("button");
              if (firstButton) firstButton.focus();
            } catch (e) {
            }
          }
        }
        if (!specialHandled && isTypeForCmdKey && /* Do a saved revision on ctrl S */
        (evt.metaKey || evt.ctrlKey) && String.fromCharCode(which).toLowerCase() === "s" && !evt.altKey && padShortcutEnabled.cmdS) {
          evt.preventDefault();
          const originalBackground = window.$("#revisionlink").css("background");
          window.$("#revisionlink").css({ background: "lightyellow" });
          scheduler.setTimeout(() => {
            window.$("#revisionlink").css({ background: originalBackground });
          }, 1e3);
          window.pad.collabClient.sendMessage({ type: "SAVE_REVISION" });
          specialHandled = true;
        }
        if (!specialHandled && isTypeForSpecialKey && // tab
        keyCode === 9 && !(evt.metaKey || evt.ctrlKey) && padShortcutEnabled.tab) {
          fastIncorp(5);
          evt.preventDefault();
          doTabKey(evt.shiftKey);
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-Z (undo)
        (evt.metaKey || evt.ctrlKey) && String.fromCharCode(which).toLowerCase() === "z" && !evt.altKey && padShortcutEnabled.cmdZ) {
          fastIncorp(6);
          evt.preventDefault();
          if (evt.shiftKey) {
            doUndoRedo("redo");
          } else {
            doUndoRedo("undo");
          }
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-Y (redo)
        (evt.metaKey || evt.ctrlKey) && String.fromCharCode(which).toLowerCase() === "y" && padShortcutEnabled.cmdY) {
          fastIncorp(10);
          evt.preventDefault();
          doUndoRedo("redo");
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-B (bold)
        (evt.metaKey || evt.ctrlKey) && String.fromCharCode(which).toLowerCase() === "b" && padShortcutEnabled.cmdB) {
          fastIncorp(13);
          evt.preventDefault();
          toggleAttributeOnSelection("bold");
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-I (italic)
        (evt.metaKey || evt.ctrlKey) && String.fromCharCode(which).toLowerCase() === "i" && padShortcutEnabled.cmdI) {
          fastIncorp(14);
          evt.preventDefault();
          toggleAttributeOnSelection("italic");
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-U (underline)
        (evt.metaKey || evt.ctrlKey) && String.fromCharCode(which).toLowerCase() === "u" && padShortcutEnabled.cmdU) {
          fastIncorp(15);
          evt.preventDefault();
          toggleAttributeOnSelection("underline");
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-5 (strikethrough)
        (evt.metaKey || evt.ctrlKey) && String.fromCharCode(which).toLowerCase() === "5" && evt.altKey !== true && padShortcutEnabled.cmd5) {
          fastIncorp(13);
          evt.preventDefault();
          toggleAttributeOnSelection("strikethrough");
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-shift-L (unorderedlist)
        (evt.metaKey || evt.ctrlKey) && String.fromCharCode(which).toLowerCase() === "l" && evt.shiftKey && padShortcutEnabled.cmdShiftL) {
          fastIncorp(9);
          evt.preventDefault();
          doInsertUnorderedList();
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-shift-N and cmd-shift-1 (orderedlist)
        (evt.metaKey || evt.ctrlKey) && evt.shiftKey && (String.fromCharCode(which).toLowerCase() === "n" && padShortcutEnabled.cmdShiftN || String.fromCharCode(which) === "1" && padShortcutEnabled.cmdShift1)) {
          fastIncorp(9);
          evt.preventDefault();
          doInsertOrderedList();
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-shift-C (clearauthorship)
        (evt.metaKey || evt.ctrlKey) && evt.shiftKey && String.fromCharCode(which).toLowerCase() === "c" && padShortcutEnabled.cmdShiftC) {
          fastIncorp(9);
          evt.preventDefault();
          CMDS.clearauthorship();
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-shift-D (duplicate line) — issue #6433
        (evt.metaKey || evt.ctrlKey) && evt.shiftKey && String.fromCharCode(which).toLowerCase() === "d" && padShortcutEnabled.cmdShiftD) {
          fastIncorp(21);
          evt.preventDefault();
          doDuplicateSelectedLines();
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-shift-K (delete line) — issue #6433
        (evt.metaKey || evt.ctrlKey) && evt.shiftKey && String.fromCharCode(which).toLowerCase() === "k" && padShortcutEnabled.cmdShiftK) {
          fastIncorp(22);
          evt.preventDefault();
          doDeleteSelectedLines();
          specialHandled = true;
        }
        if (!specialHandled && isTypeForCmdKey && // cmd-H (backspace)
        evt.ctrlKey && String.fromCharCode(which).toLowerCase() === "h" && padShortcutEnabled.cmdH) {
          fastIncorp(20);
          evt.preventDefault();
          doDeleteKey();
          specialHandled = true;
        }
        if (evt.ctrlKey === true && evt.which === 36 && // Control Home send to Y = 0
        padShortcutEnabled.ctrlHome) {
          scroll.setScrollY(0);
        }
        if ((evt.which === 33 || evt.which === 34) && type === "keydown" && !evt.ctrlKey) {
          evt.preventDefault();
          const isPageDown = evt.which === 34;
          const isPageUp = evt.which === 33;
          const oldVisibleLineRange = scroll.getVisibleLineRange(rep);
          let topOffset = rep.selStart[0] - oldVisibleLineRange[0];
          if (topOffset < 0) topOffset = 0;
          scheduler.setTimeout(() => {
            const newVisibleLineRange = scroll.getVisibleLineRange(rep);
            const linesCount = rep.lines.length();
            const viewportHeight = getInnerHeight();
            const visibleStart = newVisibleLineRange[0];
            const visibleEnd = newVisibleLineRange[1];
            let totalPixelHeight = 0;
            for (let i = visibleStart; i <= Math.min(visibleEnd, linesCount - 1); i++) {
              const entry = rep.lines.atIndex(i);
              if (entry && entry.lineNode) {
                totalPixelHeight += entry.lineNode.offsetHeight;
              }
            }
            const visibleLogicalLines = visibleEnd - visibleStart + 1;
            const numberOfLinesInViewport = visibleLogicalLines > 0 && totalPixelHeight > 0 ? Math.max(1, Math.round(visibleLogicalLines * viewportHeight / totalPixelHeight)) : Math.max(1, visibleLogicalLines);
            if (isPageUp && padShortcutEnabled.pageUp) {
              rep.selStart[0] -= numberOfLinesInViewport;
              rep.selEnd[0] -= numberOfLinesInViewport;
            }
            if (isPageDown && padShortcutEnabled.pageDown) {
              rep.selStart[0] += numberOfLinesInViewport;
              rep.selEnd[0] += numberOfLinesInViewport;
            }
            rep.selStart[0] = Math.max(0, Math.min(rep.selStart[0], linesCount - 1));
            rep.selEnd[0] = Math.max(0, Math.min(rep.selEnd[0], linesCount - 1));
            updateBrowserSelectionFromRep();
            const myselection = targetDoc.getSelection();
            let caretOffsetTop = myselection.focusNode.parentNode.offsetTop || myselection.focusNode.offsetTop;
            if (caretOffsetTop === -1) caretOffsetTop = myselection.focusNode.offsetTop;
            scroll.setScrollY(caretOffsetTop);
          }, 200);
        }
      }
      if (type === "keydown") {
        idleWorkTimer.atLeast(500);
      } else if (type === "keypress") {
        if (!specialHandled) {
          idleWorkTimer.atMost(0);
        } else {
          idleWorkTimer.atLeast(500);
        }
      } else if (type === "keyup") {
        const wait = 0;
        idleWorkTimer.atLeast(wait);
        idleWorkTimer.atMost(wait);
      }
      const isFirefoxHalfCharacter = browser.firefox && evt.altKey && charCode === 0 && keyCode === 0;
      const isSafariHalfCharacter = browser.safari && evt.altKey && keyCode === 229;
      const isCompositionKeyCode = keyCode === 229;
      if (thisKeyDoesntTriggerNormalize || isFirefoxHalfCharacter || isSafariHalfCharacter || isCompositionKeyCode) {
        idleWorkTimer.atLeast(3e3);
        thisKeyDoesntTriggerNormalize = true;
      }
      if (!specialHandled && !thisKeyDoesntTriggerNormalize && !inInternationalComposition && type !== "keyup") {
        observeChangesAroundSelection();
      }
      if (type === "keyup") {
        thisKeyDoesntTriggerNormalize = false;
      }
    });
  }, "handleKeyEvent");
  let thisKeyDoesntTriggerNormalize = false;
  const doUndoRedo = /* @__PURE__ */ __name((which) => {
    if (undoModule.enabled) {
      let whichMethod;
      if (which === "undo") whichMethod = "performUndo";
      if (which === "redo") whichMethod = "performRedo";
      if (whichMethod) {
        const oldEventType = currentCallStack.editEvent.eventType;
        currentCallStack.startNewEvent(which);
        undoModule[whichMethod]((backset, selectionInfo) => {
          if (backset) {
            performDocumentApplyChangeset(backset);
          }
          if (selectionInfo) {
            performSelectionChange(
              lineAndColumnFromChar(selectionInfo.selStart),
              lineAndColumnFromChar(selectionInfo.selEnd),
              selectionInfo.selFocusAtStart
            );
            const focusPoint = selectionInfo.selFocusAtStart ? lineAndColumnFromChar(selectionInfo.selStart) : lineAndColumnFromChar(selectionInfo.selEnd);
            const caretLineNode = rep.lines.atIndex(focusPoint[0])?.lineNode;
            if (caretLineNode && typeof caretLineNode.scrollIntoView === "function") {
              caretLineNode.scrollIntoView({ block: "center", behavior: "auto" });
            }
          }
          const oldEvent = currentCallStack.startNewEvent(oldEventType, true);
          return oldEvent;
        });
      }
    }
  }, "doUndoRedo");
  editorInfo.ace_doUndoRedo = doUndoRedo;
  const setSelection = /* @__PURE__ */ __name((selection) => {
    const copyPoint = /* @__PURE__ */ __name((pt) => ({
      node: pt.node,
      index: pt.index,
      maxIndex: pt.maxIndex
    }), "copyPoint");
    let isCollapsed;
    const pointToRangeBound = /* @__PURE__ */ __name((pt) => {
      const p = copyPoint(pt);
      if (isCollapsed) {
        const diveDeep = /* @__PURE__ */ __name(() => {
          while (p.node.childNodes.length > 0) {
            if (p.index === 0) {
              p.node = p.node.firstChild;
              p.maxIndex = nodeMaxIndex(p.node);
            } else if (p.index === p.maxIndex) {
              p.node = p.node.lastChild;
              p.maxIndex = nodeMaxIndex(p.node);
              p.index = p.maxIndex;
            } else {
              break;
            }
          }
        }, "diveDeep");
        if (isNodeText(p.node) && p.index === p.maxIndex) {
          let n = p.node;
          while (!n.nextSibling && n !== targetBody && n.parentNode !== targetBody) {
            n = n.parentNode;
          }
          if (n.nextSibling && !(typeof n.nextSibling.tagName === "string" && n.nextSibling.tagName.toLowerCase() === "br") && n !== p.node && n !== targetBody && n.parentNode !== targetBody) {
            p.node = n.nextSibling;
            p.maxIndex = nodeMaxIndex(p.node);
            p.index = 0;
            diveDeep();
          }
        }
        if (!isNodeText(p.node)) {
          diveDeep();
        }
      }
      if (isNodeText(p.node)) {
        return {
          container: p.node,
          offset: p.index
        };
      } else {
        return {
          container: p.node.parentNode,
          offset: childIndex(p.node) + p.index
        };
      }
    }, "pointToRangeBound");
    const browserSelection = targetDoc.getSelection();
    if (browserSelection) {
      browserSelection.removeAllRanges();
      if (selection) {
        isCollapsed = selection.startPoint.node === selection.endPoint.node && selection.startPoint.index === selection.endPoint.index;
        const start = pointToRangeBound(selection.startPoint);
        const end = pointToRangeBound(selection.endPoint);
        if (!isCollapsed && selection.focusAtStart && browserSelection.collapse && browserSelection.extend) {
          browserSelection.collapse(end.container, end.offset);
          browserSelection.extend(start.container, start.offset);
        } else {
          const range = document.createRange();
          range.setStart(start.container, start.offset);
          range.setEnd(end.container, end.offset);
          browserSelection.removeAllRanges();
          browserSelection.addRange(range);
        }
      }
    }
  }, "setSelection");
  const updateBrowserSelectionFromRep = /* @__PURE__ */ __name(() => {
    const selStart = rep.selStart;
    const selEnd = rep.selEnd;
    if (!(selStart && selEnd)) {
      setSelection(null);
      return;
    }
    const selection = {};
    const ss = [selStart[0], selStart[1]];
    selection.startPoint = getPointForLineAndChar(ss);
    const se = [selEnd[0], selEnd[1]];
    selection.endPoint = getPointForLineAndChar(se);
    selection.focusAtStart = !!rep.selFocusAtStart;
    setSelection(selection);
  }, "updateBrowserSelectionFromRep");
  editorInfo.ace_updateBrowserSelectionFromRep = updateBrowserSelectionFromRep;
  editorInfo.ace_focus = focus;
  editorInfo.ace_importText = importText;
  editorInfo.ace_importAText = importAText;
  editorInfo.ace_exportText = exportText;
  editorInfo.ace_editorChangedSize = editorChangedSize;
  editorInfo.ace_setOnKeyPress = setOnKeyPress;
  editorInfo.ace_setOnKeyDown = setOnKeyDown;
  editorInfo.ace_setNotifyDirty = setNotifyDirty;
  editorInfo.ace_dispose = dispose;
  editorInfo.ace_setEditable = setEditable;
  editorInfo.ace_execCommand = execCommand;
  editorInfo.ace_replaceRange = replaceRange;
  editorInfo.ace_getAuthorInfos = getAuthorInfos;
  editorInfo.ace_performDocumentReplaceRange = performDocumentReplaceRange;
  editorInfo.ace_performDocumentReplaceCharRange = performDocumentReplaceCharRange;
  editorInfo.ace_setSelection = setSelection;
  const nodeMaxIndex = /* @__PURE__ */ __name((nd) => {
    if (isNodeText(nd)) return nd.nodeValue.length;
    else return 1;
  }, "nodeMaxIndex");
  const getSelection = /* @__PURE__ */ __name(() => {
    const browserSelection = targetDoc.getSelection();
    if (!browserSelection || browserSelection.type === "None" || browserSelection.rangeCount === 0) {
      return null;
    }
    const range = browserSelection.getRangeAt(0);
    const isInBody = /* @__PURE__ */ __name((n) => {
      while (n && !(n.tagName && n.tagName.toLowerCase() === "body")) {
        n = n.parentNode;
      }
      return !!n;
    }, "isInBody");
    const pointFromRangeBound = /* @__PURE__ */ __name((container, offset) => {
      if (!isInBody(container)) {
        return {
          node: targetBody,
          index: 0,
          maxIndex: 1
        };
      }
      const n = container;
      const childCount = n.childNodes.length;
      if (isNodeText(n)) {
        return {
          node: n,
          index: offset,
          maxIndex: n.nodeValue.length
        };
      } else if (childCount === 0) {
        return {
          node: n,
          index: 0,
          maxIndex: 1
        };
      } else if (offset === childCount) {
        const nd = n.childNodes.item(childCount - 1);
        const max = nodeMaxIndex(nd);
        return {
          node: nd,
          index: max,
          maxIndex: max
        };
      } else {
        const nd = n.childNodes.item(offset);
        const max = nodeMaxIndex(nd);
        return {
          node: nd,
          index: 0,
          maxIndex: max
        };
      }
    }, "pointFromRangeBound");
    const selection = {
      startPoint: pointFromRangeBound(range.startContainer, range.startOffset),
      endPoint: pointFromRangeBound(range.endContainer, range.endOffset),
      focusAtStart: (range.startContainer !== range.endContainer || range.startOffset !== range.endOffset) && browserSelection.anchorNode && browserSelection.anchorNode === range.endContainer && browserSelection.anchorOffset === range.endOffset
    };
    if (selection.startPoint.node.ownerDocument !== targetDoc) {
      return null;
    }
    return selection;
  }, "getSelection");
  const childIndex = /* @__PURE__ */ __name((n) => {
    let idx = 0;
    while (n.previousSibling) {
      idx++;
      n = n.previousSibling;
    }
    return idx;
  }, "childIndex");
  const fixView = /* @__PURE__ */ __name(() => {
    if (getInnerWidth() === 0 || getInnerHeight() === 0) {
      return;
    }
    enforceEditability();
    $(sideDiv).addClass("sidedivdelayed");
  }, "fixView");
  const _teardownActions = [];
  const teardown = /* @__PURE__ */ __name(() => {
    for (const a of _teardownActions) a();
  }, "teardown");
  let inInternationalComposition = null;
  editorInfo.ace_getInInternationalComposition = () => inInternationalComposition;
  const bindTheEventHandlers = /* @__PURE__ */ __name(() => {
    $(targetDoc).on("keydown", handleKeyEvent);
    $(targetDoc).on("keypress", handleKeyEvent);
    $(targetDoc).on("keyup", handleKeyEvent);
    $(targetDoc).on("click", handleClick);
    $(outerDoc).on("click", hideEditBarDropdowns);
    let suppressPasteOnLink = null;
    $(targetBody).on("auxclick", (e) => {
      if (e.originalEvent.button === 1 && (e.target.a || e.target.localName === "a")) {
        suppressPasteOnLink = scheduler.setTimeout(() => {
          suppressPasteOnLink = null;
        }, 0);
      }
    });
    $(targetBody).on("paste", (e) => {
      if (suppressPasteOnLink != null && (e.target.a || e.target.localName === "a")) {
        scheduler.clearTimeout(suppressPasteOnLink);
        suppressPasteOnLink = null;
        e.preventDefault();
        return;
      }
      hooks.callAll("acePaste", {
        editorInfo,
        rep,
        documentAttributeManager,
        e
      });
      const clipboardData = e.originalEvent?.clipboardData || window.clipboardData;
      const pastedHtml = clipboardData?.getData("text/html");
      if (pastedHtml) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(pastedHtml, "text/html");
        const hasFormatting = doc.querySelector("b, strong, i, em, u, s, del, ins");
        if (hasFormatting) {
          e.preventDefault();
          for (const el of doc.body.querySelectorAll(
            "script, style, iframe, object, embed, form, link, meta"
          )) {
            el.remove();
          }
          for (const el of doc.body.querySelectorAll("*")) {
            for (const attr of Array.from(el.attributes)) {
              if (attr.name.startsWith("on") || attr.name === "href" && /^\s*javascript:/i.test(attr.value)) {
                el.removeAttribute(attr.name);
              }
            }
          }
          const sel = targetDoc.getSelection();
          if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            const frag = targetDoc.createDocumentFragment();
            for (const child of Array.from(doc.body.childNodes)) {
              frag.appendChild(targetDoc.importNode(child, true));
            }
            range.insertNode(frag);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
          }
          scheduler.setTimeout(() => {
            inCallStackIfNecessary("paste", () => {
              incorporateUserChanges();
            });
          }, 0);
        }
      }
    });
    $(targetBody).on("drop", (e) => {
      if (e.target.a || e.target.localName === "a") {
        e.preventDefault();
      }
      const selection = getSelection();
      let savedLineAttrs = null;
      if (selection) {
        const firstLineSelected = topLevel(selection.startPoint.node);
        const lastLineSelected = topLevel(selection.endPoint.node);
        const lineBeforeSelection = firstLineSelected.previousSibling;
        const lineAfterSelection = lastLineSelected.nextSibling;
        const neighbor = lineBeforeSelection || lineAfterSelection;
        neighbor.appendChild(targetDoc.createElement("style"));
        savedLineAttrs = [];
        const startEntry = firstLineSelected.id && rep.lines.atKey(firstLineSelected.id);
        const endEntry = lastLineSelected.id && rep.lines.atKey(lastLineSelected.id);
        if (!startEntry || !endEntry) {
          savedLineAttrs = null;
        }
        const startLine = startEntry ? rep.lines.indexOfEntry(startEntry) : -1;
        const endLine = endEntry ? rep.lines.indexOfEntry(endEntry) : -1;
        if (savedLineAttrs && endLine >= 0 && endLine + 1 < rep.lines.length()) {
          savedLineAttrs.push({
            lineNum: endLine + 1,
            listType: getLineListType(endLine + 1) || ""
          });
        }
        if (savedLineAttrs && startLine > 0) {
          savedLineAttrs.push({
            lineNum: startLine - 1,
            listType: getLineListType(startLine - 1) || ""
          });
        }
      }
      hooks.callAll("aceDrop", {
        editorInfo,
        rep,
        documentAttributeManager,
        e
      });
      if (savedLineAttrs && savedLineAttrs.length > 0) {
        scheduler.setTimeout(() => {
          inCallStackIfNecessary("dropRestore", () => {
            incorporateUserChanges();
            for (const { lineNum, listType } of savedLineAttrs) {
              if (lineNum < rep.lines.length()) {
                const currentType = getLineListType(lineNum) || "";
                if (currentType !== listType) {
                  if (listType) {
                    documentAttributeManager.setAttributeOnLine(lineNum, "list", listType);
                  } else {
                    documentAttributeManager.removeAttributeOnLine(lineNum, "list");
                    documentAttributeManager.removeAttributeOnLine(lineNum, "start");
                  }
                }
              }
            }
          });
        }, 100);
      }
    });
    $(targetDoc.documentElement).on("compositionstart", () => {
      if (inInternationalComposition) return;
      inInternationalComposition = new Promise((resolve) => {
        $(targetDoc.documentElement).one("compositionend", () => {
          inInternationalComposition = null;
          resolve();
        });
      });
    });
  }, "bindTheEventHandlers");
  const topLevel = /* @__PURE__ */ __name((n) => {
    if (!n || n === targetBody) return null;
    while (n.parentNode !== targetBody) {
      n = n.parentNode;
    }
    return n;
  }, "topLevel");
  const getSelectionPointX = /* @__PURE__ */ __name((point) => {
    const node = point.node;
    const index = point.index;
    const leftOf = /* @__PURE__ */ __name((n) => n.offsetLeft, "leftOf");
    const rightOf = /* @__PURE__ */ __name((n) => n.offsetLeft + n.offsetWidth, "rightOf");
    if (!isNodeText(node)) {
      if (index === 0) return leftOf(node);
      else return rightOf(node);
    } else {
      let charsToLeft = index;
      let charsToRight = node.nodeValue.length - index;
      let n;
      for (n = node.previousSibling; n && isNodeText(n); n = n.previousSibling) {
        charsToLeft += n.nodeValue;
      }
      const leftEdge = n ? rightOf(n) : leftOf(node.parentNode);
      for (n = node.nextSibling; n && isNodeText(n); n = n.nextSibling) charsToRight += n.nodeValue;
      const rightEdge = n ? leftOf(n) : rightOf(node.parentNode);
      const frac = charsToLeft / (charsToLeft + charsToRight);
      const pixLoc = leftEdge + frac * (rightEdge - leftEdge);
      return Math.round(pixLoc);
    }
  }, "getSelectionPointX");
  const getInnerHeight = /* @__PURE__ */ __name(() => {
    const h = browser.opera ? outerWin.innerHeight : outerDoc.documentElement.clientHeight;
    if (h) return h;
    return Number(editorInfo.frame.parentNode.style.height.replace(/[^0-9]/g, "") || 0);
  }, "getInnerHeight");
  const getInnerWidth = /* @__PURE__ */ __name(() => outerDoc.documentElement.clientWidth, "getInnerWidth");
  const scrollXHorizontallyIntoView = /* @__PURE__ */ __name((pixelX) => {
    const distInsideLeft = pixelX - outerWin.scrollX;
    const distInsideRight = outerWin.scrollX + getInnerWidth() - pixelX;
    if (distInsideLeft < 0) {
      outerWin.scrollBy(distInsideLeft, 0);
    } else if (distInsideRight < 0) {
      outerWin.scrollBy(-distInsideRight + 1, 0);
    }
  }, "scrollXHorizontallyIntoView");
  const scrollSelectionIntoView = /* @__PURE__ */ __name(() => {
    if (!rep.selStart) return;
    fixView();
    const innerHeight = getInnerHeight();
    scroll.scrollNodeVerticallyIntoView(rep, innerHeight);
    if (!doesWrap) {
      const browserSelection = getSelection();
      if (browserSelection) {
        const focusPoint = browserSelection.focusAtStart ? browserSelection.startPoint : browserSelection.endPoint;
        const selectionPointX = getSelectionPointX(focusPoint);
        scrollXHorizontallyIntoView(selectionPointX);
        fixView();
      }
    }
  }, "scrollSelectionIntoView");
  const listAttributeName = "list";
  const getLineListType = /* @__PURE__ */ __name((lineNum) => documentAttributeManager.getAttributeOnLine(lineNum, listAttributeName), "getLineListType");
  editorInfo.ace_getLineListType = getLineListType;
  const doInsertList = /* @__PURE__ */ __name((type) => {
    if (!(rep.selStart && rep.selEnd)) {
      return;
    }
    const firstLine = rep.selStart[0];
    const lastLine = Math.max(firstLine, rep.selEnd[0] - (rep.selEnd[1] === 0 ? 1 : 0));
    let allLinesAreList = true;
    for (let n = firstLine; n <= lastLine; n++) {
      const listType = getLineListType(n);
      if (!listType || listType.slice(0, type.length) !== type) {
        allLinesAreList = false;
        break;
      }
    }
    const mods = [];
    for (let n = firstLine; n <= lastLine; n++) {
      let level = 0;
      let togglingOn = true;
      const listType = /([a-z]+)([0-9]+)/.exec(getLineListType(n));
      if (allLinesAreList) {
        togglingOn = false;
      }
      if (listType) {
        level = Number(listType[2]);
      }
      const t = getLineListType(n);
      if (t === listType) togglingOn = false;
      if (togglingOn) {
        mods.push([n, allLinesAreList ? `indent${level}` : t ? type + level : `${type}1`]);
      } else {
        if (level === 1) {
          mods.push([n, ""]);
        } else if (level > 1) {
          mods.push([n, ""]);
          mods.push([n, `indent${level}`]);
        }
      }
    }
    _skipRenumber = true;
    try {
      for (const mod of mods) setLineListType(mod[0], mod[1]);
    } finally {
      _skipRenumber = false;
    }
    if (renumberList(firstLine + 1) == null) {
      renumberList(firstLine);
    }
  }, "doInsertList");
  const doInsertUnorderedList = /* @__PURE__ */ __name(() => {
    doInsertList("bullet");
  }, "doInsertUnorderedList");
  const doInsertOrderedList = /* @__PURE__ */ __name(() => {
    doInsertList("number");
  }, "doInsertOrderedList");
  editorInfo.ace_doInsertUnorderedList = doInsertUnorderedList;
  editorInfo.ace_doInsertOrderedList = doInsertOrderedList;
  const updateLineNumbers = /* @__PURE__ */ __name(() => {
    const lineOffsets = [];
    const lineHeights = [];
    const innerdocbodyStyles = getComputedStyle(targetBody);
    const defaultLineHeight = parseInt(innerdocbodyStyles["line-height"]);
    for (const docLine of targetBody.children) {
      let h;
      const nextDocLine = docLine.nextElementSibling;
      if (nextDocLine) {
        if (lineOffsets.length === 0) {
          h = nextDocLine.offsetTop - parseInt(
            window.getComputedStyle(targetBody).getPropertyValue("padding-top").split("px")[0]
          );
        } else {
          h = nextDocLine.offsetTop - docLine.offsetTop;
        }
      } else {
        h = docLine.clientHeight || docLine.offsetHeight;
      }
      lineOffsets.push(h);
      if (docLine.clientHeight !== defaultLineHeight) {
        const elementStyle = window.getComputedStyle(docLine.firstElementChild);
        const lineHeight = parseInt(elementStyle.getPropertyValue("line-height"));
        const marginBottom = parseInt(elementStyle.getPropertyValue("margin-bottom"));
        lineHeights.push(lineHeight + marginBottom);
      } else {
        lineHeights.push(defaultLineHeight);
      }
    }
    let newNumLines = rep.lines.length();
    if (newNumLines < 1) newNumLines = 1;
    while (sideDivInner.children.length < newNumLines) appendNewSideDivLine();
    while (sideDivInner.children.length > newNumLines) sideDivInner.lastElementChild.remove();
    for (const [i, sideDivLine] of Array.prototype.entries.call(sideDivInner.children)) {
      sideDivLine.style.height = `${lineOffsets[i]}px`;
      sideDivLine.style.lineHeight = `${lineHeights[i]}px`;
    }
  }, "updateLineNumbers");
  documentAttributeManager = new AttributeManager(rep, performDocumentApplyChangeset);
  editorInfo.ace_performDocumentApplyAttributesToRange = (...args) => documentAttributeManager.setAttributesOnRange(...args);
  this.init = async () => {
    await $.ready;
    inCallStack("setup", () => {
      if (browser.firefox) $(targetBody).addClass("mozilla");
      if (browser.safari) $(targetBody).addClass("safari");
      targetBody.classList.toggle("authorColors", true);
      targetBody.classList.toggle("doesWrap", doesWrap);
      enforceEditability();
      while (targetBody.firstChild) targetBody.removeChild(targetBody.firstChild);
      const oneEntry = createDomLineEntry("");
      doRepLineSplice(0, rep.lines.length(), [oneEntry]);
      insertDomLines(null, [oneEntry.domInfo]);
      rep.alines = (0, import_Changeset.splitAttributionLines)(
        (0, import_Changeset.makeAttribution)("\n"),
        "\n"
      );
      bindTheEventHandlers();
    });
    hooks.callAll("aceInitialized", {
      editorInfo,
      rep,
      documentAttributeManager
    });
  };
}
__name(Ace2Inner, "Ace2Inner");
exports.init = async (editorInfo, cssManagers) => {
  const editor = new Ace2Inner(editorInfo, cssManagers);
  await editor.init();
};
