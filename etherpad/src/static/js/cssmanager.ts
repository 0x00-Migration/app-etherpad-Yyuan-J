"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
exports.makeCSSManager = (browserSheet) => {
  const browserRules = /* @__PURE__ */ __name(() => browserSheet.cssRules || browserSheet.rules, "browserRules");
  const browserDeleteRule = /* @__PURE__ */ __name((i) => {
    if (browserSheet.deleteRule) browserSheet.deleteRule(i);
    else browserSheet.removeRule(i);
  }, "browserDeleteRule");
  const browserInsertRule = /* @__PURE__ */ __name((i, selector) => {
    if (browserSheet.insertRule) browserSheet.insertRule(`${selector} {}`, i);
    else browserSheet.addRule(selector, null, i);
  }, "browserInsertRule");
  const selectorList = [];
  const indexOfSelector = /* @__PURE__ */ __name((selector) => {
    for (let i = 0; i < selectorList.length; i++) {
      if (selectorList[i] === selector) {
        return i;
      }
    }
    return -1;
  }, "indexOfSelector");
  const selectorStyle = /* @__PURE__ */ __name((selector) => {
    let i = indexOfSelector(selector);
    if (i < 0) {
      browserInsertRule(0, selector);
      selectorList.splice(0, 0, selector);
      i = 0;
    }
    return browserRules().item(i).style;
  }, "selectorStyle");
  const removeSelectorStyle = /* @__PURE__ */ __name((selector) => {
    const i = indexOfSelector(selector);
    if (i >= 0) {
      browserDeleteRule(i);
      selectorList.splice(i, 1);
    }
  }, "removeSelectorStyle");
  return {
    selectorStyle,
    removeSelectorStyle,
    info: /* @__PURE__ */ __name(() => `${selectorList.length}:${browserRules().length}`, "info")
  };
};
