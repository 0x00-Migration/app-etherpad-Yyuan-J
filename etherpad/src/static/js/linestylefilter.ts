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
var import_Changeset = require("./Changeset");
var import_attributes = __toESM(require("./attributes"));
var import_pad_utils = __toESM(require("./pad_utils"));
var import_Op = __toESM(require("./Op"));
const hooks = require("./pluginfw/hooks");
const linestylefilter = {};
const AttributeManager = require("./AttributeManager");
linestylefilter.ATTRIB_CLASSES = {
  bold: "tag:b",
  italic: "tag:i",
  underline: "tag:u",
  strikethrough: "tag:s"
};
const lineAttributeMarker = "lineAttribMarker";
exports.lineAttributeMarker = lineAttributeMarker;
linestylefilter.getAuthorClassName = (author) => `author-${author.replace(/[^a-y0-9]/g, (c) => {
  if (c === ".") return "-";
  return `z${c.charCodeAt(0)}z`;
})}`;
linestylefilter.getLineStyleFilter = (lineLength, aline, textAndClassFunc, apool) => {
  for (const attribClasses of hooks.callAll("aceAttribClasses", linestylefilter.ATTRIB_CLASSES)) {
    Object.assign(linestylefilter.ATTRIB_CLASSES, attribClasses);
  }
  if (lineLength === 0) return textAndClassFunc;
  const nextAfterAuthorColors = textAndClassFunc;
  const authorColorFunc = (() => {
    const lineEnd = lineLength;
    let curIndex = 0;
    let extraClasses;
    let leftInAuthor;
    const attribsToClasses = /* @__PURE__ */ __name((attribs) => {
      let classes = "";
      let isLineAttribMarker = false;
      for (const [key, value] of import_attributes.default.attribsFromString(attribs, apool)) {
        if (!key || !value) continue;
        if (!isLineAttribMarker && AttributeManager.lineAttributes.indexOf(key) >= 0) {
          isLineAttribMarker = true;
        }
        if (key === "author") {
          classes += ` ${linestylefilter.getAuthorClassName(value)}`;
        } else if (key === "list") {
          if (/^[\w-]+$/.test(value)) classes += ` list:${value}`;
        } else if (key === "start") {
          if (/^-?\d+$/.test(value)) classes += ` start:${value}`;
        } else if (linestylefilter.ATTRIB_CLASSES[key]) {
          classes += ` ${linestylefilter.ATTRIB_CLASSES[key]}`;
        } else {
          const results = hooks.callAll("aceAttribsToClasses", { linestylefilter, key, value });
          classes += ` ${results.join(" ")}`;
        }
      }
      if (isLineAttribMarker) classes += ` ${lineAttributeMarker}`;
      return classes.substring(1);
    }, "attribsToClasses");
    const attrOps = (0, import_Changeset.deserializeOps)(aline);
    let attrOpsNext = attrOps.next();
    let nextOp, nextOpClasses;
    const goNextOp = /* @__PURE__ */ __name(() => {
      nextOp = attrOpsNext.done ? new import_Op.default() : attrOpsNext.value;
      if (!attrOpsNext.done) attrOpsNext = attrOps.next();
      nextOpClasses = nextOp.opcode && attribsToClasses(nextOp.attribs);
    }, "goNextOp");
    goNextOp();
    const nextClasses = /* @__PURE__ */ __name(() => {
      if (curIndex < lineEnd) {
        extraClasses = nextOpClasses;
        leftInAuthor = nextOp.chars;
        goNextOp();
        while (nextOp.opcode && nextOpClasses === extraClasses) {
          leftInAuthor += nextOp.chars;
          goNextOp();
        }
      }
    }, "nextClasses");
    nextClasses();
    return (txt, cls) => {
      const disableAuthColorForThisLine = hooks.callAll("disableAuthorColorsForThisLine", {
        linestylefilter,
        text: txt,
        class: cls
      });
      const disableAuthors = disableAuthColorForThisLine == null || disableAuthColorForThisLine.length === 0 ? false : disableAuthColorForThisLine[0];
      while (txt.length > 0) {
        if (leftInAuthor <= 0 || disableAuthors) {
          return nextAfterAuthorColors(txt, cls);
        }
        let spanSize = txt.length;
        if (spanSize > leftInAuthor) {
          spanSize = leftInAuthor;
        }
        const curTxt = txt.substring(0, spanSize);
        txt = txt.substring(spanSize);
        nextAfterAuthorColors(curTxt, (cls && `${cls} `) + extraClasses);
        curIndex += spanSize;
        leftInAuthor -= spanSize;
        if (leftInAuthor === 0) {
          nextClasses();
        }
      }
    };
  })();
  return authorColorFunc;
};
linestylefilter.getAtSignSplitterFilter = (lineText, textAndClassFunc) => {
  const at = /@/g;
  at.lastIndex = 0;
  let splitPoints = null;
  let execResult;
  while (execResult = at.exec(lineText)) {
    if (!splitPoints) {
      splitPoints = [];
    }
    splitPoints.push(execResult.index);
  }
  if (!splitPoints) return textAndClassFunc;
  return linestylefilter.textAndClassFuncSplitter(textAndClassFunc, splitPoints);
};
linestylefilter.getRegexpFilter = (regExp, tag) => (lineText, textAndClassFunc) => {
  regExp.lastIndex = 0;
  let regExpMatchs = null;
  let splitPoints = null;
  let execResult;
  while (execResult = regExp.exec(lineText)) {
    if (!regExpMatchs) {
      regExpMatchs = [];
      splitPoints = [];
    }
    const startIndex = execResult.index;
    const regExpMatch = execResult[0];
    regExpMatchs.push([startIndex, regExpMatch]);
    splitPoints.push(startIndex, startIndex + regExpMatch.length);
  }
  if (!regExpMatchs) return textAndClassFunc;
  const regExpMatchForIndex = /* @__PURE__ */ __name((idx) => {
    for (let k = 0; k < regExpMatchs.length; k++) {
      const u = regExpMatchs[k];
      if (idx >= u[0] && idx < u[0] + u[1].length) {
        return u[1];
      }
    }
    return false;
  }, "regExpMatchForIndex");
  const handleRegExpMatchsAfterSplit = /* @__PURE__ */ (() => {
    let curIndex = 0;
    return (txt, cls) => {
      const txtlen = txt.length;
      let newCls = cls;
      const regExpMatch = regExpMatchForIndex(curIndex);
      if (regExpMatch) {
        newCls += ` ${tag}:${regExpMatch}`;
      }
      textAndClassFunc(txt, newCls);
      curIndex += txtlen;
    };
  })();
  return linestylefilter.textAndClassFuncSplitter(handleRegExpMatchsAfterSplit, splitPoints);
};
linestylefilter.getURLFilter = linestylefilter.getRegexpFilter(import_pad_utils.default.urlRegex, "url");
linestylefilter.textAndClassFuncSplitter = (func, splitPointsOpt) => {
  let nextPointIndex = 0;
  let idx = 0;
  while (splitPointsOpt && nextPointIndex < splitPointsOpt.length && splitPointsOpt[nextPointIndex] === 0) {
    nextPointIndex++;
  }
  const spanHandler = /* @__PURE__ */ __name((txt, cls) => {
    if (!splitPointsOpt || nextPointIndex >= splitPointsOpt.length) {
      func(txt, cls);
      idx += txt.length;
    } else {
      const splitPoints = splitPointsOpt;
      const pointLocInSpan = splitPoints[nextPointIndex] - idx;
      const txtlen = txt.length;
      if (pointLocInSpan >= txtlen) {
        func(txt, cls);
        idx += txt.length;
        if (pointLocInSpan === txtlen) {
          nextPointIndex++;
        }
      } else {
        if (pointLocInSpan > 0) {
          func(txt.substring(0, pointLocInSpan), cls);
          idx += pointLocInSpan;
        }
        nextPointIndex++;
        spanHandler(txt.substring(pointLocInSpan), cls);
      }
    }
  }, "spanHandler");
  return spanHandler;
};
linestylefilter.getFilterStack = (lineText, textAndClassFunc, abrowser) => {
  let func = linestylefilter.getURLFilter(lineText, textAndClassFunc);
  const hookFilters = hooks.callAll("aceGetFilterStack", {
    linestylefilter,
    browser: abrowser
  });
  hookFilters.map((hookFilter) => {
    func = hookFilter(lineText, func);
  });
  return func;
};
linestylefilter.populateDomLine = (textLine, aline, apool, domLineObj) => {
  let text = textLine;
  if (text.slice(-1) === "\n") {
    text = text.substring(0, text.length - 1);
  }
  const textAndClassFunc = /* @__PURE__ */ __name((tokenText, tokenClass) => {
    domLineObj.appendSpan(tokenText, tokenClass);
  }, "textAndClassFunc");
  let func = linestylefilter.getFilterStack(text, textAndClassFunc);
  func = linestylefilter.getLineStyleFilter(text.length, aline, func, apool);
  func(text, "");
};
exports.linestylefilter = linestylefilter;
