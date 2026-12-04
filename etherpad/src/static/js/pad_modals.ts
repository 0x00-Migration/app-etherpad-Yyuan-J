"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const padeditbar = require("./pad_editbar").padeditbar;
const automaticReconnect = require("./pad_automatic_reconnect");
const padmodals = /* @__PURE__ */ (() => {
  let pad = void 0;
  const self = {
    init: /* @__PURE__ */ __name((_pad) => {
      pad = _pad;
    }, "init"),
    showModal: /* @__PURE__ */ __name((messageId) => {
      padeditbar.toggleDropDown("none");
      $("#connectivity .visible").removeClass("visible");
      $(`#connectivity .${messageId}`).addClass("visible");
      const $modal = $(`#connectivity .${messageId}`);
      automaticReconnect.showCountDownTimerToReconnectOnModal($modal, pad);
      padeditbar.toggleDropDown("connectivity");
    }, "showModal"),
    showOverlay: /* @__PURE__ */ __name(() => {
      $("#toolbar-overlay").show();
    }, "showOverlay"),
    hideOverlay: /* @__PURE__ */ __name(() => {
      $("#toolbar-overlay").hide();
    }, "hideOverlay")
  };
  return self;
})();
exports.padmodals = padmodals;
