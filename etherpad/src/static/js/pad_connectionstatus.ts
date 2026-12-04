"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const padmodals = require("./pad_modals").padmodals;
const padconnectionstatus = /* @__PURE__ */ (() => {
  let status = {
    what: "connecting"
  };
  const self = {
    init: /* @__PURE__ */ __name(() => {
      $("button#forcereconnect").on("click", () => {
        window.location.reload();
      });
    }, "init"),
    connected: /* @__PURE__ */ __name(() => {
      status = {
        what: "connected"
      };
      padmodals.showModal("connected");
      padmodals.hideOverlay();
    }, "connected"),
    reconnecting: /* @__PURE__ */ __name(() => {
      status = {
        what: "reconnecting"
      };
      padmodals.showModal("reconnecting");
      padmodals.showOverlay();
    }, "reconnecting"),
    disconnected: /* @__PURE__ */ __name((msg) => {
      if (status.what === "disconnected") return;
      status = {
        what: "disconnected",
        why: msg
      };
      const knownReasons = [
        "badChangeset",
        "corruptPad",
        "deleted",
        "disconnected",
        "initsocketfail",
        "looping",
        "rateLimited",
        "rejected",
        "slowcommit",
        "unauth",
        "userdup"
      ];
      let k = String(msg);
      if (knownReasons.indexOf(k) === -1) {
        k = "disconnected";
      }
      padmodals.showModal(k);
      padmodals.showOverlay();
    }, "disconnected"),
    isFullyConnected: /* @__PURE__ */ __name(() => status.what === "connected", "isFullyConnected"),
    getStatus: /* @__PURE__ */ __name(() => status, "getStatus")
  };
  return self;
})();
exports.padconnectionstatus = padconnectionstatus;
