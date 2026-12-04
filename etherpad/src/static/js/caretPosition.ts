"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var caretPosition_exports = {};
__export(caretPosition_exports, {
  getBottomOfNextBrowserLine: () => getBottomOfNextBrowserLine,
  getNextVisibleLine: () => getNextVisibleLine,
  getPosition: () => getPosition,
  getPositionTopOfPreviousBrowserLine: () => getPositionTopOfPreviousBrowserLine,
  getPreviousVisibleLine: () => getPreviousVisibleLine
});
module.exports = __toCommonJS(caretPosition_exports);
const getPosition = /* @__PURE__ */ __name((doc) => {
  const range = getSelectionRange(doc);
  if (!range || getBodyOf(range.endContainer)?.id !== "innerdocbody") return null;
  const clonedRange = createSelectionRange(range);
  const shadowCaret = doc.createTextNode("|");
  clonedRange.insertNode(shadowCaret);
  clonedRange.selectNode(shadowCaret);
  const line = getPositionOfElementOrSelection(clonedRange);
  shadowCaret.remove();
  return line;
}, "getPosition");
const getBodyOf = /* @__PURE__ */ __name((node) => {
  const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  return element ? element.closest("body") : null;
}, "getBodyOf");
const createSelectionRange = /* @__PURE__ */ __name((range) => {
  const clonedRange = range.cloneRange();
  clonedRange.setStart(range.endContainer, range.endOffset);
  clonedRange.setEnd(range.endContainer, range.endOffset);
  return clonedRange;
}, "createSelectionRange");
const getPositionOfRepLineAtOffset = /* @__PURE__ */ __name((node, offset, doc) => {
  if (node.tagName === "BR" || node.tagName === "EMPTY") {
    return getPositionOfElementOrSelection(node);
  }
  while (node.length === 0 && node.nextSibling) {
    node = node.nextSibling;
  }
  const newRange = doc.createRange();
  newRange.setStart(node, offset);
  newRange.setEnd(node, offset);
  const linePosition = getPositionOfElementOrSelection(newRange);
  newRange.detach();
  return linePosition;
}, "getPositionOfRepLineAtOffset");
const getPositionOfElementOrSelection = /* @__PURE__ */ __name((element) => {
  const rect = element.getBoundingClientRect();
  return {
    bottom: rect.bottom,
    height: rect.height,
    top: rect.top
  };
}, "getPositionOfElementOrSelection");
const getPositionTopOfPreviousBrowserLine = /* @__PURE__ */ __name((caretLinePosition, rep, doc) => {
  let previousLineTop = caretLinePosition.top - caretLinePosition.height;
  const isCaretLineFirstBrowserLine = caretLineIsFirstBrowserLine(caretLinePosition.top, rep, doc);
  if (isCaretLineFirstBrowserLine) {
    const lineBeforeCaretLine = rep.selStart[0] - 1;
    const firstLineVisibleBeforeCaretLine = getPreviousVisibleLine(lineBeforeCaretLine, rep);
    const linePosition = getDimensionOfLastBrowserLineOfRepLine(firstLineVisibleBeforeCaretLine, rep, doc);
    previousLineTop = linePosition.top;
  }
  return previousLineTop;
}, "getPositionTopOfPreviousBrowserLine");
const caretLineIsFirstBrowserLine = /* @__PURE__ */ __name((caretLineTop, rep, doc) => {
  const caretRepLine = rep.selStart[0];
  const lineNode = rep.lines.atIndex(caretRepLine).lineNode;
  const firstRootNode = getFirstRootChildNode(lineNode);
  const positionOfFirstRootNode = getPositionOfRepLineAtOffset(firstRootNode, 1, doc);
  return positionOfFirstRootNode.top === caretLineTop;
}, "caretLineIsFirstBrowserLine");
const getFirstRootChildNode = /* @__PURE__ */ __name((node) => {
  if (!node.firstChild) {
    return node;
  } else {
    return getFirstRootChildNode(node.firstChild);
  }
}, "getFirstRootChildNode");
const getDimensionOfLastBrowserLineOfRepLine = /* @__PURE__ */ __name((line, rep, doc) => {
  const lineNode = rep.lines.atIndex(line).lineNode;
  const lastRootChildNode = getLastRootChildNode(lineNode);
  const lastRootChildNodePosition = getPositionOfRepLineAtOffset(lastRootChildNode.node, lastRootChildNode.length, doc);
  return lastRootChildNodePosition;
}, "getDimensionOfLastBrowserLineOfRepLine");
const getLastRootChildNode = /* @__PURE__ */ __name((node) => {
  if (!node.lastChild) {
    return {
      node,
      length: node.length
    };
  } else {
    return getLastRootChildNode(node.lastChild);
  }
}, "getLastRootChildNode");
const getBottomOfNextBrowserLine = /* @__PURE__ */ __name((caretLinePosition, rep, doc) => {
  let nextLineBottom = caretLinePosition.bottom + caretLinePosition.height;
  const isCaretLineLastBrowserLine = caretLineIsLastBrowserLineOfRepLine(caretLinePosition.top, rep, doc);
  if (isCaretLineLastBrowserLine) {
    const nextLineAfterCaretLine = rep.selStart[0] + 1;
    const firstNextLineVisibleAfterCaretLine = getNextVisibleLine(nextLineAfterCaretLine, rep);
    const linePosition = getDimensionOfFirstBrowserLineOfRepLine(firstNextLineVisibleAfterCaretLine, rep, doc);
    nextLineBottom = linePosition.bottom;
  }
  return nextLineBottom;
}, "getBottomOfNextBrowserLine");
const caretLineIsLastBrowserLineOfRepLine = /* @__PURE__ */ __name((caretLineTop, rep, doc) => {
  const caretRepLine = rep.selStart[0];
  const lineNode = rep.lines.atIndex(caretRepLine).lineNode;
  const lastRootChildNode = getLastRootChildNode(lineNode);
  const lastRootChildNodePosition = getPositionOfRepLineAtOffset(lastRootChildNode.node, lastRootChildNode.length, doc);
  return lastRootChildNodePosition.top === caretLineTop;
}, "caretLineIsLastBrowserLineOfRepLine");
const getPreviousVisibleLine = /* @__PURE__ */ __name((line, rep) => {
  const firstLineOfPad = 0;
  if (line <= firstLineOfPad) {
    return firstLineOfPad;
  } else if (isLineVisible(line, rep)) {
    return line;
  } else {
    return getPreviousVisibleLine(line - 1, rep);
  }
}, "getPreviousVisibleLine");
const getNextVisibleLine = /* @__PURE__ */ __name((line, rep) => {
  const lastLineOfThePad = rep.lines.length() - 1;
  if (line >= lastLineOfThePad) {
    return lastLineOfThePad;
  } else if (isLineVisible(line, rep)) {
    return line;
  } else {
    return getNextVisibleLine(line + 1, rep);
  }
}, "getNextVisibleLine");
const isLineVisible = /* @__PURE__ */ __name((line, rep) => rep.lines.atIndex(line).lineNode.offsetHeight > 0, "isLineVisible");
const getDimensionOfFirstBrowserLineOfRepLine = /* @__PURE__ */ __name((line, rep, doc) => {
  const lineNode = rep.lines.atIndex(line).lineNode;
  const firstRootChildNode = getFirstRootChildNode(lineNode);
  const firstRootChildNodePosition = getPositionOfRepLineAtOffset(firstRootChildNode, 1, doc);
  return firstRootChildNodePosition;
}, "getDimensionOfFirstBrowserLineOfRepLine");
const getSelectionRange = /* @__PURE__ */ __name((doc) => {
  const win = doc.defaultView;
  if (!win || !win.getSelection) {
    return null;
  }
  const selection = win.getSelection();
  if (selection && selection.type !== "None" && selection.rangeCount > 0) {
    return selection.getRangeAt(0);
  } else {
    return null;
  }
}, "getSelectionRange");
