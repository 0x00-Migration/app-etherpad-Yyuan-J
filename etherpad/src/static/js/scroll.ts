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
var scroll_exports = {};
__export(scroll_exports, {
  default: () => scroll_default
});
module.exports = __toCommonJS(scroll_exports);
var import_caretPosition = require("./caretPosition");
class Scroll {
  static {
    __name(this, "Scroll");
  }
  outerWin;
  doc;
  rootDocument;
  scrollSettings;
  constructor(outerWin) {
    this.scrollSettings = window.clientVars.scrollWhenFocusLineIsOutOfViewport;
    this.outerWin = outerWin;
    this.doc = this.outerWin.contentDocument;
    this.rootDocument = document;
  }
  // `outerWin` is the ace_outer *iframe element*, not a window — this module is
  // bundled into the pad's top-level window and ace2_inner.ts hands us the
  // element. Scrolling therefore has to go through its contentWindow: calling
  // scrollTo()/scrollBy() on the element itself silently does nothing, because
  // an iframe element has no scrollable box of its own.
  _getOuterWin() {
    return this.outerWin.contentWindow;
  }
  scrollWhenCaretIsInTheLastLineOfViewportWhenNecessary(rep, isScrollableEvent, innerHeight) {
    const shouldScrollWhenCaretIsAtBottomOfViewport = this.scrollSettings.scrollWhenCaretIsInTheLastLineOfViewport;
    if (shouldScrollWhenCaretIsAtBottomOfViewport) {
      const multipleLinesSelected = rep.selStart[0] !== rep.selEnd[0];
      if (isScrollableEvent && !multipleLinesSelected && this._isCaretAtTheBottomOfViewport(rep)) {
        const pixelsToScroll = this._getPixelsRelativeToPercentageOfViewport(innerHeight);
        this._scrollYPage(pixelsToScroll);
      }
    }
  }
  scrollWhenPressArrowKeys(arrowUp, rep, innerHeight) {
    if (this._arrowUpWasPressedInTheFirstLineOfTheViewport(arrowUp, rep)) {
      const pixelsToScroll = this._getPixelsToScrollWhenUserPressesArrowUp(innerHeight);
      this._scrollYPageWithoutAnimation(-pixelsToScroll);
    } else {
      this.scrollNodeVerticallyIntoView(rep, innerHeight);
    }
  }
  // The editor document, i.e. the document of the ace_inner iframe nested
  // inside ace_outer. This module runs in the pad's top-level window, so every
  // caret measurement has to be made against this document rather than the
  // ambient one. Resolved on demand because browsers (Firefox in particular)
  // may replace an iframe's document after load.
  _getInnerDoc() {
    const innerFrame = this.doc.getElementsByName("ace_inner")[0];
    return innerFrame ? innerFrame.contentDocument : null;
  }
  _isCaretAtTheBottomOfViewport(rep) {
    const innerDoc = this._getInnerDoc();
    if (!innerDoc) return false;
    const caretLine = rep.selStart[0];
    const lineAfterCaretLine = caretLine + 1;
    const firstLineVisibleAfterCaretLine = (0, import_caretPosition.getNextVisibleLine)(lineAfterCaretLine, rep);
    const caretLineIsPartiallyVisibleOnViewport = this._isLinePartiallyVisibleOnViewport(caretLine, rep);
    const lineAfterCaretLineIsPartiallyVisibleOnViewport = this._isLinePartiallyVisibleOnViewport(firstLineVisibleAfterCaretLine, rep);
    if (caretLineIsPartiallyVisibleOnViewport || lineAfterCaretLineIsPartiallyVisibleOnViewport) {
      const caretLinePosition = (0, import_caretPosition.getPosition)(innerDoc);
      if (!caretLinePosition) return false;
      const viewportBottom = this._getViewPortTopBottom().bottom;
      const nextLineBottom = (0, import_caretPosition.getBottomOfNextBrowserLine)(caretLinePosition, rep, innerDoc);
      return nextLineBottom > viewportBottom;
    }
    return false;
  }
  _isLinePartiallyVisibleOnViewport(lineNumber, rep) {
    const lineNode = rep.lines.atIndex(lineNumber);
    const linePosition = this._getLineEntryTopBottom(lineNode);
    const lineTop = linePosition.top;
    const lineBottom = linePosition.bottom;
    const viewport = this._getViewPortTopBottom();
    const viewportBottom = viewport.bottom;
    const viewportTop = viewport.top;
    const topOfLineIsAboveOfViewportBottom = lineTop < viewportBottom;
    const bottomOfLineIsOnOrBelowOfViewportBottom = lineBottom >= viewportBottom;
    const topOfLineIsBelowViewportTop = lineTop >= viewportTop;
    const topOfLineIsAboveViewportBottom = lineTop <= viewportBottom;
    const bottomOfLineIsAboveViewportBottom = lineBottom <= viewportBottom;
    const bottomOfLineIsBelowViewportTop = lineBottom >= viewportTop;
    return topOfLineIsAboveOfViewportBottom && bottomOfLineIsOnOrBelowOfViewportBottom || topOfLineIsBelowViewportTop && topOfLineIsAboveViewportBottom || bottomOfLineIsAboveViewportBottom && bottomOfLineIsBelowViewportTop;
  }
  _getViewPortTopBottom() {
    const theTop = this.getScrollY();
    const doc = this.doc;
    const height = doc.documentElement.clientHeight;
    const viewportExtraSpacesAndPosition = this._getEditorPositionTop() + this._getPaddingTopAddedWhenPageViewIsEnable();
    return {
      top: theTop,
      bottom: theTop + height - viewportExtraSpacesAndPosition
    };
  }
  _getEditorPositionTop() {
    const editor = document.getElementsByTagName("iframe");
    const editorPositionTop = editor[0].offsetTop;
    return editorPositionTop;
  }
  _getPaddingTopAddedWhenPageViewIsEnable() {
    const aceOuter = this.rootDocument.getElementsByName("ace_outer");
    const aceOuterPaddingTop = parseInt($(aceOuter).css("padding-top"));
    return aceOuterPaddingTop;
  }
  _getScrollXY() {
    const win = this._getOuterWin();
    const odoc = this.doc;
    if (win && typeof win.pageYOffset === "number") {
      return {
        x: win.pageXOffset,
        y: win.pageYOffset
      };
    }
    const docel = odoc.documentElement;
    if (docel && typeof docel.scrollTop === "number") {
      return {
        x: docel.scrollLeft,
        y: docel.scrollTop
      };
    }
    return { x: 0, y: 0 };
  }
  getScrollX() {
    return this._getScrollXY().x;
  }
  getScrollY() {
    return this._getScrollXY().y;
  }
  setScrollX(x) {
    this.setScrollXY(x, this.getScrollY());
  }
  setScrollY(y) {
    this.setScrollXY(this.getScrollX(), y);
  }
  setScrollXY(x, y) {
    const win = this._getOuterWin();
    if (win) win.scrollTo(x, y);
  }
  _isCaretAtTheTopOfViewport(rep) {
    const innerDoc = this._getInnerDoc();
    if (!innerDoc) return false;
    const caretLine = rep.selStart[0];
    const linePrevCaretLine = caretLine - 1;
    const firstLineVisibleBeforeCaretLine = (0, import_caretPosition.getPreviousVisibleLine)(linePrevCaretLine, rep);
    const caretLineIsPartiallyVisibleOnViewport = this._isLinePartiallyVisibleOnViewport(caretLine, rep);
    const lineBeforeCaretLineIsPartiallyVisibleOnViewport = this._isLinePartiallyVisibleOnViewport(firstLineVisibleBeforeCaretLine, rep);
    if (caretLineIsPartiallyVisibleOnViewport || lineBeforeCaretLineIsPartiallyVisibleOnViewport) {
      const caretLinePosition = (0, import_caretPosition.getPosition)(innerDoc);
      if (!caretLinePosition) return false;
      const viewportPosition = this._getViewPortTopBottom();
      const viewportTop = viewportPosition.top;
      const viewportBottom = viewportPosition.bottom;
      const caretLineIsBelowViewportTop = caretLinePosition.bottom >= viewportTop;
      const caretLineIsAboveViewportBottom = caretLinePosition.top < viewportBottom;
      const caretLineIsInsideOfViewport = caretLineIsBelowViewportTop && caretLineIsAboveViewportBottom;
      if (caretLineIsInsideOfViewport) {
        const prevLineTop = (0, import_caretPosition.getPositionTopOfPreviousBrowserLine)(caretLinePosition, rep, innerDoc);
        const previousLineIsAboveViewportTop = prevLineTop < viewportTop;
        return previousLineIsAboveViewportTop;
      }
    }
    return false;
  }
  // By default, when user makes an edition in a line out of viewport, this line goes
  // to the edge of viewport. This function gets the extra pixels necessary to get the
  // caret line in a position X relative to Y% viewport.
  _getPixelsRelativeToPercentageOfViewport(innerHeight, aboveOfViewport) {
    let pixels = 0;
    const scrollPercentageRelativeToViewport = this._getPercentageToScroll(aboveOfViewport);
    if (scrollPercentageRelativeToViewport > 0 && scrollPercentageRelativeToViewport <= 1) {
      pixels = parseInt(String(innerHeight * scrollPercentageRelativeToViewport));
    }
    return pixels;
  }
  // we use different percentages when change selection. It depends on if it is
  // either above the top or below the bottom of the page
  _getPercentageToScroll(aboveOfViewport) {
    let percentageToScroll = this.scrollSettings.percentage.editionBelowViewport;
    if (aboveOfViewport) {
      percentageToScroll = this.scrollSettings.percentage.editionAboveViewport;
    }
    return percentageToScroll;
  }
  _getPixelsToScrollWhenUserPressesArrowUp(innerHeight) {
    let pixels = 0;
    const percentageToScrollUp = this.scrollSettings.percentageToScrollWhenUserPressesArrowUp;
    if (percentageToScrollUp > 0 && percentageToScrollUp <= 1) {
      pixels = parseInt(String(innerHeight * percentageToScrollUp));
    }
    return pixels;
  }
  _scrollYPage(pixelsToScroll) {
    const durationOfAnimationToShowFocusline = this.scrollSettings.duration;
    if (durationOfAnimationToShowFocusline) {
      this._scrollYPageWithAnimation(pixelsToScroll, durationOfAnimationToShowFocusline);
    } else {
      this._scrollYPageWithoutAnimation(pixelsToScroll);
    }
  }
  _scrollYPageWithoutAnimation(pixelsToScroll) {
    const win = this._getOuterWin();
    if (win) win.scrollBy(0, pixelsToScroll);
  }
  _scrollYPageWithAnimation(pixelsToScroll, durationOfAnimationToShowFocusline) {
    const outerDocBody = this.doc.getElementById("outerdocbody");
    const $outerDocBody = $(outerDocBody);
    this._triggerScrollWithAnimation(
      $outerDocBody,
      pixelsToScroll,
      durationOfAnimationToShowFocusline
    );
    const $outerDocBodyParent = $outerDocBody.parent();
    this._triggerScrollWithAnimation(
      $outerDocBodyParent,
      pixelsToScroll,
      durationOfAnimationToShowFocusline
    );
  }
  _triggerScrollWithAnimation($elem, pixelsToScroll, durationOfAnimationToShowFocusline) {
    $elem.stop("scrollanimation");
    $elem.animate({
      scrollTop: `+=${pixelsToScroll}`
    }, {
      duration: durationOfAnimationToShowFocusline,
      queue: "scrollanimation"
    }).dequeue("scrollanimation");
  }
  scrollNodeVerticallyIntoView(rep, innerHeight) {
    const innerDoc = this._getInnerDoc();
    if (!innerDoc) return;
    const viewport = this._getViewPortTopBottom();
    const linePosition = (0, import_caretPosition.getPosition)(innerDoc);
    if (linePosition) {
      const distanceOfTopOfViewport = linePosition.top - viewport.top;
      const distanceOfBottomOfViewport = viewport.bottom - linePosition.bottom - linePosition.height;
      const caretIsAboveOfViewport = distanceOfTopOfViewport < 0;
      const caretIsBelowOfViewport = distanceOfBottomOfViewport < 0;
      if (caretIsAboveOfViewport) {
        const pixelsToScroll = distanceOfTopOfViewport - this._getPixelsRelativeToPercentageOfViewport(innerHeight, true);
        this._scrollYPage(pixelsToScroll);
      } else if (caretIsBelowOfViewport) {
        setTimeout(() => {
          const outer = this._getOuterWin();
          if (outer) outer.scrollTo(0, innerDoc.documentElement.scrollHeight);
        }, 150);
      }
    }
  }
  _partOfRepLineIsOutOfViewport(viewportPosition, rep) {
    const focusLine = rep.selFocusAtStart ? rep.selStart[0] : rep.selEnd[0];
    const line = rep.lines.atIndex(focusLine);
    const linePosition = this._getLineEntryTopBottom(line);
    const lineIsAboveOfViewport = linePosition.top < viewportPosition.top;
    const lineIsBelowOfViewport = linePosition.bottom > viewportPosition.bottom;
    return lineIsBelowOfViewport || lineIsAboveOfViewport;
  }
  _getLineEntryTopBottom(entry, destObj) {
    const dom = entry.lineNode;
    const top = dom.offsetTop;
    const height = dom.offsetHeight;
    const obj = destObj || {};
    obj.top = top;
    obj.bottom = top + height;
    return obj;
  }
  _arrowUpWasPressedInTheFirstLineOfTheViewport(arrowUp, rep) {
    const percentageScrollArrowUp = this.scrollSettings.percentageToScrollWhenUserPressesArrowUp;
    return percentageScrollArrowUp && arrowUp && this._isCaretAtTheTopOfViewport(rep);
  }
  getVisibleLineRange(rep) {
    const viewport = this._getViewPortTopBottom();
    const obj = {};
    const self = this;
    const start = rep.lines.search((e) => self._getLineEntryTopBottom(e, obj).bottom > viewport.top);
    let end = rep.lines.search((e) => self._getLineEntryTopBottom(e, obj).top >= viewport.bottom);
    if (end < start) end = start;
    return [start, end - 1];
  }
  getVisibleCharRange(rep) {
    const lineRange = this.getVisibleLineRange(rep);
    return [rep.lines.offsetOfIndex(lineRange[0]), rep.lines.offsetOfIndex(lineRange[1])];
  }
}
var scroll_default = Scroll;
