"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var import_Changeset = require("./Changeset");
const _ = require("./underscore");
const undoModule = (() => {
  const stack = (() => {
    const stackElements = [];
    let numUndoableEvents = 0;
    const UNDOABLE_EVENT = "undoableEvent";
    const EXTERNAL_CHANGE = "externalChange";
    const clearStack = /* @__PURE__ */ __name(() => {
      stackElements.length = 0;
      stackElements.push(
        {
          elementType: UNDOABLE_EVENT,
          eventType: "bottom"
        }
      );
      numUndoableEvents = 1;
    }, "clearStack");
    clearStack();
    const pushEvent = /* @__PURE__ */ __name((event) => {
      const e = _.extend(
        {},
        event
      );
      e.elementType = UNDOABLE_EVENT;
      stackElements.push(e);
      numUndoableEvents++;
    }, "pushEvent");
    const pushExternalChange = /* @__PURE__ */ __name((cs) => {
      const idx = stackElements.length - 1;
      if (stackElements[idx].elementType === EXTERNAL_CHANGE) {
        stackElements[idx].changeset = (0, import_Changeset.compose)(stackElements[idx].changeset, cs, getAPool());
      } else {
        stackElements.push(
          {
            elementType: EXTERNAL_CHANGE,
            changeset: cs
          }
        );
      }
    }, "pushExternalChange");
    const _exposeEvent = /* @__PURE__ */ __name((nthFromTop) => {
      const targetIndex = stackElements.length - 1 - nthFromTop;
      let idx = stackElements.length - 1;
      while (idx > targetIndex || stackElements[idx].elementType === EXTERNAL_CHANGE) {
        if (stackElements[idx].elementType === EXTERNAL_CHANGE) {
          const ex = stackElements[idx];
          const un = stackElements[idx - 1];
          if (un.backset) {
            const excs = ex.changeset;
            const unbs = un.backset;
            un.backset = (0, import_Changeset.follow)(excs, un.backset, false, getAPool());
            ex.changeset = (0, import_Changeset.follow)(unbs, ex.changeset, true, getAPool());
            if (typeof un.selStart === "number") {
              const newSel = (0, import_Changeset.characterRangeFollow)(excs, un.selStart, un.selEnd);
              un.selStart = newSel[0];
              un.selEnd = newSel[1];
              if (un.selStart === un.selEnd) {
                un.selFocusAtStart = false;
              }
            }
          }
          stackElements[idx - 1] = ex;
          stackElements[idx] = un;
          if (idx >= 2 && stackElements[idx - 2].elementType === EXTERNAL_CHANGE) {
            ex.changeset = (0, import_Changeset.compose)(stackElements[idx - 2].changeset, ex.changeset, getAPool());
            stackElements.splice(idx - 2, 1);
            idx--;
          }
        } else {
          idx--;
        }
      }
    }, "_exposeEvent");
    const getNthFromTop = /* @__PURE__ */ __name((n) => {
      _exposeEvent(n);
      return stackElements[stackElements.length - 1 - n];
    }, "getNthFromTop");
    const numEvents = /* @__PURE__ */ __name(() => numUndoableEvents, "numEvents");
    const popEvent = /* @__PURE__ */ __name(() => {
      _exposeEvent(0);
      numUndoableEvents--;
      return stackElements.pop();
    }, "popEvent");
    return {
      numEvents,
      popEvent,
      pushEvent,
      pushExternalChange,
      clearStack,
      getNthFromTop
    };
  })();
  let undoPtr = 0;
  const clearHistory = /* @__PURE__ */ __name(() => {
    stack.clearStack();
    undoPtr = 0;
  }, "clearHistory");
  const _charOccurrences = /* @__PURE__ */ __name((str, c) => {
    let i = 0;
    let count = 0;
    while (i >= 0 && i < str.length) {
      i = str.indexOf(c, i);
      if (i >= 0) {
        count++;
        i++;
      }
    }
    return count;
  }, "_charOccurrences");
  const _opcodeOccurrences = /* @__PURE__ */ __name((cs, opcode) => _charOccurrences((0, import_Changeset.unpack)(cs).ops, opcode), "_opcodeOccurrences");
  const _mergeChangesets = /* @__PURE__ */ __name((cs1, cs2) => {
    if (!cs1) return cs2;
    if (!cs2) return cs1;
    const plusCount1 = _opcodeOccurrences(cs1, "+");
    const plusCount2 = _opcodeOccurrences(cs2, "+");
    const minusCount1 = _opcodeOccurrences(cs1, "-");
    const minusCount2 = _opcodeOccurrences(cs2, "-");
    if (plusCount1 === 1 && plusCount2 === 1 && minusCount1 === 0 && minusCount2 === 0) {
      const merge = (0, import_Changeset.compose)(cs1, cs2, getAPool());
      const plusCount3 = _opcodeOccurrences(merge, "+");
      const minusCount3 = _opcodeOccurrences(merge, "-");
      if (plusCount3 === 1 && minusCount3 === 0) {
        return merge;
      }
    } else if (plusCount1 === 0 && plusCount2 === 0 && minusCount1 === 1 && minusCount2 === 1) {
      const merge = (0, import_Changeset.compose)(cs1, cs2, getAPool());
      const plusCount3 = _opcodeOccurrences(merge, "+");
      const minusCount3 = _opcodeOccurrences(merge, "-");
      if (plusCount3 === 0 && minusCount3 === 1) {
        return merge;
      }
    }
    return null;
  }, "_mergeChangesets");
  const reportEvent = /* @__PURE__ */ __name((event) => {
    const topEvent = stack.getNthFromTop(0);
    const applySelectionToTop = /* @__PURE__ */ __name(() => {
      if (typeof event.selStart === "number") {
        topEvent.selStart = event.selStart;
        topEvent.selEnd = event.selEnd;
        topEvent.selFocusAtStart = event.selFocusAtStart;
      }
    }, "applySelectionToTop");
    if (!event.backset || (0, import_Changeset.isIdentity)(event.backset)) {
      applySelectionToTop();
    } else {
      let merged = false;
      if (topEvent.eventType === event.eventType) {
        const merge = _mergeChangesets(event.backset, topEvent.backset);
        if (merge) {
          topEvent.backset = merge;
          applySelectionToTop();
          merged = true;
        }
      }
      if (!merged) {
        if (event) {
          stack.pushEvent(event);
        }
      }
      undoPtr = 0;
    }
  }, "reportEvent");
  const reportExternalChange = /* @__PURE__ */ __name((changeset) => {
    if (changeset && !(0, import_Changeset.isIdentity)(changeset)) {
      stack.pushExternalChange(changeset);
    }
  }, "reportExternalChange");
  const _getSelectionInfo = /* @__PURE__ */ __name((event) => {
    if (typeof event.selStart !== "number") {
      return null;
    } else {
      return {
        selStart: event.selStart,
        selEnd: event.selEnd,
        selFocusAtStart: event.selFocusAtStart
      };
    }
  }, "_getSelectionInfo");
  const performUndo = /* @__PURE__ */ __name((eventFunc) => {
    if (undoPtr < stack.numEvents() - 1) {
      const backsetEvent = stack.getNthFromTop(undoPtr);
      const selectionEvent = stack.getNthFromTop(undoPtr + 1);
      const undoEvent = eventFunc(backsetEvent.backset, _getSelectionInfo(selectionEvent));
      stack.pushEvent(undoEvent);
      undoPtr += 2;
    } else {
      eventFunc();
    }
  }, "performUndo");
  const performRedo = /* @__PURE__ */ __name((eventFunc) => {
    if (undoPtr >= 2) {
      const backsetEvent = stack.getNthFromTop(0);
      const selectionEvent = stack.getNthFromTop(1);
      eventFunc(backsetEvent.backset, _getSelectionInfo(selectionEvent));
      stack.popEvent();
      undoPtr -= 2;
    } else {
      eventFunc();
    }
  }, "performRedo");
  const getAPool = /* @__PURE__ */ __name(() => undoModule.apool, "getAPool");
  return {
    clearHistory,
    reportEvent,
    reportExternalChange,
    performUndo,
    performRedo,
    enabled: true,
    apool: null
  };
})();
exports.undoModule = undoModule;
