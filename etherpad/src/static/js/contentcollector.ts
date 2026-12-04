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
var import_Op = __toESM(require("./Op"));
var import_AttributeMap = __toESM(require("./AttributeMap"));
var import_Changeset = require("./Changeset");
var import_SmartOpAssembler = require("./SmartOpAssembler");
const _MAX_LIST_LEVEL = 16;
const hooks = require("./pluginfw/hooks");
const sanitizeUnicode = /* @__PURE__ */ __name((s) => s.normalize("NFC"), "sanitizeUnicode");
const tagName = /* @__PURE__ */ __name((n) => n.tagName && n.tagName.toLowerCase(), "tagName");
const supportedElems = /* @__PURE__ */ new Set([
  "author",
  "b",
  "bold",
  "br",
  "div",
  "font",
  "i",
  "insertorder",
  "italic",
  "li",
  "lmkr",
  "ol",
  "p",
  "pre",
  "strong",
  "s",
  "span",
  "u",
  "ul"
]);
const makeContentCollector = /* @__PURE__ */ __name((collectStyles, abrowser, apool, className2Author) => {
  const _blockElems = {
    div: 1,
    p: 1,
    pre: 1,
    li: 1
  };
  hooks.callAll("ccRegisterBlockElements").forEach((element) => {
    _blockElems[element] = 1;
    supportedElems.add(element);
  });
  const isBlockElement = /* @__PURE__ */ __name((n) => !!_blockElems[tagName(n) || ""], "isBlockElement");
  const textify = /* @__PURE__ */ __name((str) => sanitizeUnicode(
    str.replace(/(\n | \n)/g, " ").replace(/[\n\r ]/g, " ").replace(/\t/g, "        ")
  ), "textify");
  const canonicalizeNbspRuns = /* @__PURE__ */ __name((s) => s.replace(
    /[ \u00a0]+/g,
    (run, offset, src) => {
      const before = offset > 0 ? src[offset - 1] : "";
      const after = offset + run.length < src.length ? src[offset + run.length] : "";
      const pureNbsp = !run.includes(" ");
      const interiorOfWord = /\S/.test(before) && /\S/.test(after);
      return pureNbsp && interiorOfWord ? run : " ".repeat(run.length);
    }
  ), "canonicalizeNbspRuns");
  const getAssoc = /* @__PURE__ */ __name((node, name) => node[`_magicdom_${name}`], "getAssoc");
  const lines = (() => {
    const textArray = [];
    const attribsArray = [];
    let attribsBuilder = null;
    const op = new import_Op.default("+");
    const self = {
      length: /* @__PURE__ */ __name(() => textArray.length, "length"),
      atColumnZero: /* @__PURE__ */ __name(() => textArray[textArray.length - 1] === "", "atColumnZero"),
      startNew: /* @__PURE__ */ __name(() => {
        textArray.push("");
        self.flush(true);
        attribsBuilder = new import_SmartOpAssembler.SmartOpAssembler();
      }, "startNew"),
      textOfLine: /* @__PURE__ */ __name((i) => textArray[i], "textOfLine"),
      appendText: /* @__PURE__ */ __name((txt, attrString = "") => {
        textArray[textArray.length - 1] += txt;
        op.attribs = attrString;
        op.chars = txt.length;
        attribsBuilder.append(op);
      }, "appendText"),
      textLines: /* @__PURE__ */ __name(() => textArray.slice(), "textLines"),
      attribLines: /* @__PURE__ */ __name(() => attribsArray, "attribLines"),
      // call flush only when you're done
      flush: /* @__PURE__ */ __name((withNewline) => {
        if (attribsBuilder) {
          attribsArray.push(attribsBuilder.toString());
          attribsBuilder = null;
        }
      }, "flush")
    };
    self.startNew();
    return self;
  })();
  const cc = {};
  const _ensureColumnZero = /* @__PURE__ */ __name((state) => {
    if (!lines.atColumnZero()) {
      cc.startNewLine(state);
    }
  }, "_ensureColumnZero");
  let selection, startPoint, endPoint;
  let selStart = [-1, -1];
  let selEnd = [-1, -1];
  const _isEmpty = /* @__PURE__ */ __name((node, state) => {
    if (node.childNodes.length === 0) return true;
    if (node.childNodes.length === 1 && getAssoc(node, "shouldBeEmpty") && node.innerHTML === "&nbsp;" && !getAssoc(node, "unpasted")) {
      if (state) {
        const child = node.childNodes[0];
        _reachPoint(child, 0, state);
        _reachPoint(child, 1, state);
      }
      return true;
    }
    return false;
  }, "_isEmpty");
  const _pointHere = /* @__PURE__ */ __name((charsAfter, state) => {
    const ln = lines.length() - 1;
    let chr = lines.textOfLine(ln).length;
    if (chr === 0 && Object.keys(state.lineAttributes).length !== 0) {
      chr += 1;
    }
    chr += charsAfter;
    return [ln, chr];
  }, "_pointHere");
  const _reachBlockPoint = /* @__PURE__ */ __name((nd, idx, state) => {
    if (nd.nodeType !== nd.TEXT_NODE) _reachPoint(nd, idx, state);
  }, "_reachBlockPoint");
  const _reachPoint = /* @__PURE__ */ __name((nd, idx, state) => {
    if (startPoint && nd === startPoint.node && startPoint.index === idx) {
      selStart = _pointHere(0, state);
    }
    if (endPoint && nd === endPoint.node && endPoint.index === idx) {
      selEnd = _pointHere(0, state);
    }
  }, "_reachPoint");
  cc.incrementFlag = (state, flagName) => {
    state.flags[flagName] = (state.flags[flagName] || 0) + 1;
  };
  cc.decrementFlag = (state, flagName) => {
    state.flags[flagName]--;
  };
  cc.incrementAttrib = (state, attribName) => {
    if (!state.attribs[attribName]) {
      state.attribs[attribName] = 1;
    } else {
      state.attribs[attribName]++;
    }
    _recalcAttribString(state);
  };
  cc.decrementAttrib = (state, attribName) => {
    state.attribs[attribName]--;
    _recalcAttribString(state);
  };
  const _enterList = /* @__PURE__ */ __name((state, listType) => {
    if (!listType) return;
    const oldListType = state.lineAttributes.list;
    if (listType !== "none") {
      state.listNesting = (state.listNesting || 0) + 1;
      if (listType.indexOf("number") !== -1) {
        state.start = (state.start || 0) + 1;
      }
    }
    if (listType === "none") {
      delete state.lineAttributes.list;
    } else {
      state.lineAttributes.list = listType;
    }
    _recalcAttribString(state);
    return oldListType;
  }, "_enterList");
  const _exitList = /* @__PURE__ */ __name((state, oldListType) => {
    if (state.lineAttributes.list) {
      state.listNesting--;
    }
    if (oldListType && oldListType !== "none") {
      state.lineAttributes.list = oldListType;
    } else {
      delete state.lineAttributes.list;
      delete state.lineAttributes.start;
    }
    _recalcAttribString(state);
  }, "_exitList");
  const _enterAuthor = /* @__PURE__ */ __name((state, author) => {
    const oldAuthor = state.author;
    state.authorLevel = (state.authorLevel || 0) + 1;
    state.author = author;
    _recalcAttribString(state);
    return oldAuthor;
  }, "_enterAuthor");
  const _exitAuthor = /* @__PURE__ */ __name((state, oldAuthor) => {
    state.authorLevel--;
    state.author = oldAuthor;
    _recalcAttribString(state);
  }, "_exitAuthor");
  const _recalcAttribString = /* @__PURE__ */ __name((state) => {
    const attribs = new import_AttributeMap.default(apool);
    for (const [a, count] of Object.entries(state.attribs)) {
      if (!count) continue;
      const ATTRIBUTE_SPLIT_STRING = "::";
      const attributeSplits = a.split(ATTRIBUTE_SPLIT_STRING);
      if (attributeSplits.length > 1) {
        const [k, v] = attributeSplits;
        if (v) attribs.set(k, v);
      } else {
        attribs.set(a, "true");
      }
    }
    if (state.authorLevel > 0) {
      if (apool.putAttrib(["author", state.author], true) >= 0) {
        if (state.author) attribs.set("author", state.author);
      }
    }
    state.attribString = attribs.toString();
  }, "_recalcAttribString");
  const _produceLineAttributesMarker = /* @__PURE__ */ __name((state) => {
    const attribs = new import_AttributeMap.default(apool).set("lmkr", "1").set("insertorder", "first").update(Object.entries(state.lineAttributes).map(([k, v]) => [k, v || ""]), true);
    lines.appendText("*", attribs.toString());
  }, "_produceLineAttributesMarker");
  cc.startNewLine = (state) => {
    if (state) {
      const atBeginningOfLine = lines.textOfLine(lines.length() - 1).length === 0;
      if (atBeginningOfLine && Object.keys(state.lineAttributes).length !== 0) {
        _produceLineAttributesMarker(state);
      }
    }
    lines.startNew();
  };
  cc.notifySelection = (sel) => {
    if (sel) {
      selection = sel;
      startPoint = selection.startPoint;
      endPoint = selection.endPoint;
    }
  };
  cc.doAttrib = (state, na) => {
    state.localAttribs = state.localAttribs || [];
    state.localAttribs.push(na);
    cc.incrementAttrib(state, na);
  };
  cc.collectContent = function(node, state) {
    let unsupportedElements = null;
    if (!state) {
      state = {
        flags: {
          /* name -> nesting counter*/
        },
        localAttribs: null,
        attribs: {
          /* name -> nesting counter*/
        },
        attribString: "",
        // lineAttributes maintain a map from attributes to attribute values set on a line
        lineAttributes: {
          /*
          example:
          'list': 'bullet1',
          */
        },
        unsupportedElements: /* @__PURE__ */ new Set()
      };
      unsupportedElements = state.unsupportedElements;
    }
    const localAttribs = state.localAttribs;
    state.localAttribs = null;
    const isBlock = isBlockElement(node);
    if (!isBlock && node.name && node.name !== "body") {
      if (!supportedElems.has(node.name)) state.unsupportedElements.add(node.name);
    }
    const isEmpty = _isEmpty(node, state);
    if (isBlock) _ensureColumnZero(state);
    const startLine = lines.length() - 1;
    _reachBlockPoint(node, 0, state);
    if (node.nodeType === node.TEXT_NODE) {
      const tname = node.parentNode.getAttribute("name");
      const context = { cc: this, state, tname, node, text: node.nodeValue };
      const [hookTxt] = hooks.callAll("collectContentLineText", context).filter((s) => typeof s === "string");
      let txt = context.text === node.nodeValue && hookTxt != null ? hookTxt : context.text;
      let rest = "";
      let x = 0;
      if (txt.length === 0) {
        if (startPoint && node === startPoint.node) {
          selStart = _pointHere(0, state);
        }
        if (endPoint && node === endPoint.node) {
          selEnd = _pointHere(0, state);
        }
      }
      while (txt.length > 0) {
        let consumed = 0;
        if (state.flags.preMode) {
          const firstLine = txt.split("\n", 1)[0];
          consumed = firstLine.length + 1;
          rest = txt.substring(consumed);
          txt = firstLine;
        } else {
        }
        if (startPoint && node === startPoint.node && startPoint.index - x <= txt.length) {
          selStart = _pointHere(startPoint.index - x, state);
        }
        if (endPoint && node === endPoint.node && endPoint.index - x <= txt.length) {
          selEnd = _pointHere(endPoint.index - x, state);
        }
        let txt2 = txt;
        if (!state.flags.preMode && /^[\r\n]*$/.exec(txt)) {
          txt2 = "";
        }
        const atBeginningOfLine = lines.textOfLine(lines.length() - 1).length === 0;
        if (atBeginningOfLine) {
          txt2 = txt2.replace(/^\n*/, "");
        }
        if (atBeginningOfLine && Object.keys(state.lineAttributes).length !== 0) {
          _produceLineAttributesMarker(state);
        }
        lines.appendText(textify(txt2), state.attribString);
        x += consumed;
        txt = rest;
        if (txt.length > 0) {
          cc.startNewLine(state);
        }
      }
    } else if (node.nodeType === node.ELEMENT_NODE) {
      const tname = tagName(node) || "";
      if (tname === "img") {
        hooks.callAll("collectContentImage", {
          cc,
          state,
          tname,
          styl: null,
          cls: null,
          node
        });
      } else {
        delete state.lineAttributes.img;
      }
      if (tname === "br") {
        this.breakLine = true;
        const tvalue = node.getAttribute("value");
        const [startNewLine = true] = hooks.callAll("collectContentLineBreak", {
          cc: this,
          state,
          tname,
          tvalue,
          styl: null,
          cls: null
        });
        if (startNewLine) {
          cc.startNewLine(state);
        }
      } else if (tname === "script" || tname === "style") {
      } else if (!isEmpty) {
        let styl = node.getAttribute("style");
        let cls = node.getAttribute("class");
        let isPre = tname === "pre";
        if (!isPre && abrowser && abrowser.safari) {
          isPre = styl && /\bwhite-space:\s*pre\b/i.exec(styl);
        }
        if (isPre) cc.incrementFlag(state, "preMode");
        let oldListTypeOrNull = null;
        let oldAuthorOrNull = null;
        if (cls === "Numbering_20_Symbols" || cls === "Bullet_20_Symbols") {
          styl = null;
          cls = null;
          return;
        }
        if (collectStyles) {
          hooks.callAll("collectContentPre", {
            cc,
            state,
            tname,
            styl,
            cls
          });
          if (tname === "b" || styl && /\bfont-weight:\s*bold\b/i.exec(styl) || tname === "strong") {
            cc.doAttrib(state, "bold");
          }
          if (tname === "i" || styl && /\bfont-style:\s*italic\b/i.exec(styl) || tname === "em") {
            cc.doAttrib(state, "italic");
          }
          if (tname === "u" || styl && /\btext-decoration:\s*underline\b/i.exec(styl) || tname === "ins") {
            cc.doAttrib(state, "underline");
          }
          if (tname === "s" || styl && /\btext-decoration:\s*line-through\b/i.exec(styl) || tname === "del") {
            cc.doAttrib(state, "strikethrough");
          }
          if (tname === "ul" || tname === "ol") {
            let type = node.getAttribute("class");
            const rr = cls && /(?:^| )list-([a-z]+[0-9]+)\b/.exec(cls);
            if (!rr && !type) {
              for (const child of node.childNodes) {
                if (tagName(child) !== "ul") continue;
                type = child.getAttribute("class");
                if (type) break;
              }
            }
            if (rr && rr[1]) {
              type = rr[1];
            } else {
              if (tname === "ul") {
                const cls2 = node.getAttribute("class");
                if (type && type.match("indent") || cls2 && cls2.match("indent")) {
                  type = "indent";
                } else {
                  type = "bullet";
                }
              } else {
                type = "number";
              }
              type += String(Math.min(_MAX_LIST_LEVEL, (state.listNesting || 0) + 1));
            }
            oldListTypeOrNull = _enterList(state, type) || "none";
          } else if ((tname === "div" || tname === "p") && cls && cls.match(/(?:^| )ace-line\b/)) {
            if (!abrowser.chrome) oldListTypeOrNull = _enterList(state, void 0) || "none";
          } else if (tname === "li") {
            if (!state.lineAttributes.list) {
              oldListTypeOrNull = _enterList(state, "bullet1") || "none";
            }
            state.lineAttributes.start = state.start || 0;
            _recalcAttribString(state);
            if (state.lineAttributes.list && state.lineAttributes.list.indexOf("number") !== -1) {
              if (node.parentNode && tagName(node.parentNode) !== "ol") {
                state.start++;
              }
            }
            if (node.parentNode && tagName(node.parentNode) === "ul") {
              state.start++;
            }
          } else {
          }
          if (className2Author && cls) {
            const classes = cls.match(/\S+/g);
            if (classes && classes.length > 0) {
              for (let i = 0; i < classes.length; i++) {
                const c = classes[i];
                const a = className2Author(c);
                if (a) {
                  oldAuthorOrNull = _enterAuthor(state, a) || "none";
                  break;
                }
              }
            }
          }
        }
        for (const c of node.childNodes) {
          cc.collectContent(c, state);
        }
        if (collectStyles) {
          hooks.callAll("collectContentPost", {
            cc,
            state,
            tname,
            styl,
            cls
          });
        }
        if (isPre) cc.decrementFlag(state, "preMode");
        if (state.localAttribs) {
          for (let i = 0; i < state.localAttribs.length; i++) {
            cc.decrementAttrib(state, state.localAttribs[i]);
          }
        }
        if (oldListTypeOrNull) {
          _exitList(state, oldListTypeOrNull);
        }
        if (oldAuthorOrNull) {
          _exitAuthor(state, oldAuthorOrNull);
        }
      }
    }
    _reachBlockPoint(node, 1, state);
    if (isBlock) {
      if (lines.length() - 1 === startLine) {
        if (state.lineAttributes && !state.lineAttributes.list || typeof window === "undefined") {
          cc.startNewLine(state);
        }
      } else {
        _ensureColumnZero(state);
      }
    }
    state.localAttribs = localAttribs;
    if (unsupportedElements && unsupportedElements.size) {
      console.warn(`Ignoring unsupported elements (you might want to install a plugin): ${[...unsupportedElements].join(", ")}`);
    }
  };
  cc.notifyNextNode = (node) => {
    if (!node || isBlockElement(node) && !_isEmpty(node)) {
      _ensureColumnZero(null);
    }
  };
  const getSelectionStart = /* @__PURE__ */ __name(() => selStart, "getSelectionStart");
  const getSelectionEnd = /* @__PURE__ */ __name(() => selEnd, "getSelectionEnd");
  cc.getLines = () => lines.textLines();
  cc.finish = () => {
    lines.flush();
    const lineAttribs = lines.attribLines();
    const lineStrings = cc.getLines();
    lineStrings.length--;
    lineAttribs.length--;
    for (let i = 0; i < lineStrings.length; i++) {
      lineStrings[i] = canonicalizeNbspRuns(lineStrings[i]);
    }
    const ss = getSelectionStart();
    const se = getSelectionEnd();
    const fixLongLines = /* @__PURE__ */ __name(() => {
      const lineLimit = 2e3;
      const buffer = 10;
      let linesWrapped = 0;
      let numLinesAfter = 0;
      for (let i = lineStrings.length - 1; i >= 0; i--) {
        let oldString = lineStrings[i];
        let oldAttribString = lineAttribs[i];
        if (oldString.length > lineLimit + buffer) {
          const newStrings = [];
          const newAttribStrings = [];
          while (oldString.length > lineLimit) {
            const lengthToTake = lineLimit;
            newStrings.push(oldString.substring(0, lengthToTake));
            oldString = oldString.substring(lengthToTake);
            newAttribStrings.push((0, import_Changeset.subattribution)(oldAttribString, 0, lengthToTake));
            oldAttribString = (0, import_Changeset.subattribution)(oldAttribString, lengthToTake);
          }
          if (oldString.length > 0) {
            newStrings.push(oldString);
            newAttribStrings.push(oldAttribString);
          }
          const fixLineNumber = /* @__PURE__ */ __name((lineChar) => {
            if (lineChar[0] < 0) return;
            let n = lineChar[0];
            let c = lineChar[1];
            if (n > i) {
              n += newStrings.length - 1;
            } else if (n === i) {
              let a = 0;
              while (c > newStrings[a].length) {
                c -= newStrings[a].length;
                a++;
              }
              n += a;
            }
            lineChar[0] = n;
            lineChar[1] = c;
          }, "fixLineNumber");
          fixLineNumber(ss);
          fixLineNumber(se);
          linesWrapped++;
          numLinesAfter += newStrings.length;
          lineStrings.splice(i, 1, ...newStrings);
          lineAttribs.splice(i, 1, ...newAttribStrings);
        }
      }
      return {
        linesWrapped,
        numLinesAfter
      };
    }, "fixLongLines");
    const wrapData = fixLongLines();
    return {
      selStart: ss,
      selEnd: se,
      linesWrapped: wrapData.linesWrapped,
      numLinesAfter: wrapData.numLinesAfter,
      lines: lineStrings,
      lineAttribs
    };
  };
  return cc;
}, "makeContentCollector");
exports.sanitizeUnicode = sanitizeUnicode;
exports.makeContentCollector = makeContentCollector;
exports.supportedElems = supportedElems;
