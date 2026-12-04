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
var import_html10n = __toESM(require("./vendors/html10n"));
exports.showCountDownTimerToReconnectOnModal = ($modal, pad) => {
  if (clientVars.automaticReconnectionTimeout && $modal.is(".with_reconnect_timer")) {
    createCountDownElementsIfNecessary($modal);
    const timer = createTimerForModal($modal, pad);
    $modal.find("#cancelreconnect").one("click", () => {
      timer.cancel();
      disableAutomaticReconnection($modal);
    });
    enableAutomaticReconnection($modal);
  }
};
const createCountDownElementsIfNecessary = /* @__PURE__ */ __name(($modal) => {
  const elementsDoNotExist = $modal.find("#cancelreconnect").length === 0;
  if (elementsDoNotExist) {
    const $defaultMessage = $modal.find("#defaulttext");
    const $reconnectButton = $modal.find("#forcereconnect");
    const $reconnectTimerMessage = $("<p>").addClass("reconnecttimer").append(
      $("<span>").attr("data-l10n-id", "pad.modals.reconnecttimer").text("Trying to reconnect in")
    ).append(" ").append(
      $("<span>").addClass("timetoexpire")
    );
    const $cancelReconnect = $("<button>").attr("id", "cancelreconnect").attr("data-l10n-id", "pad.modals.cancel").text("Cancel");
    localize($reconnectTimerMessage);
    localize($cancelReconnect);
    $reconnectTimerMessage.insertAfter($defaultMessage);
    $cancelReconnect.insertAfter($reconnectButton);
  }
}, "createCountDownElementsIfNecessary");
const localize = /* @__PURE__ */ __name(($element) => {
  import_html10n.default.translateElement(import_html10n.default.translations, $element.get(0));
}, "localize");
const createTimerForModal = /* @__PURE__ */ __name(($modal, pad) => {
  const timeUntilReconnection = clientVars.automaticReconnectionTimeout * reconnectionTries.nextTry();
  const timer = new CountDownTimer(timeUntilReconnection);
  timer.onTick((minutes, seconds) => {
    updateCountDownTimerMessage($modal, minutes, seconds);
  }).onExpire(() => {
    const wasANetworkError = $modal.is(".disconnected");
    if (wasANetworkError) {
      waitUntilClientCanConnectToServerAndThen(() => {
        forceReconnection($modal);
      }, pad);
    } else {
      forceReconnection($modal);
    }
  }).start();
  return timer;
}, "createTimerForModal");
const disableAutomaticReconnection = /* @__PURE__ */ __name(($modal) => {
  toggleAutomaticReconnectionOption($modal, true);
}, "disableAutomaticReconnection");
const enableAutomaticReconnection = /* @__PURE__ */ __name(($modal) => {
  toggleAutomaticReconnectionOption($modal, false);
}, "enableAutomaticReconnection");
const toggleAutomaticReconnectionOption = /* @__PURE__ */ __name(($modal, disableAutomaticReconnect) => {
  $modal.find("#cancelreconnect, .reconnecttimer").toggleClass("hidden", disableAutomaticReconnect);
  $modal.find("#defaulttext").toggleClass("hidden", !disableAutomaticReconnect);
}, "toggleAutomaticReconnectionOption");
const waitUntilClientCanConnectToServerAndThen = /* @__PURE__ */ __name((callback, pad) => {
  whenConnectionIsRestablishedWithServer(callback, pad);
  pad.socket.connect();
}, "waitUntilClientCanConnectToServerAndThen");
const whenConnectionIsRestablishedWithServer = /* @__PURE__ */ __name((callback, pad) => {
  if (reconnectionTries.counter === 1) {
    pad.socket.once("connect", callback);
  }
}, "whenConnectionIsRestablishedWithServer");
const forceReconnection = /* @__PURE__ */ __name(($modal) => {
  $modal.find("#forcereconnect").trigger("click");
}, "forceReconnection");
const updateCountDownTimerMessage = /* @__PURE__ */ __name(($modal, minutes, seconds) => {
  minutes = minutes < 10 ? `0${minutes}` : minutes;
  seconds = seconds < 10 ? `0${seconds}` : seconds;
  $modal.find(".timetoexpire").text(`${minutes}:${seconds}`);
}, "updateCountDownTimerMessage");
const reconnectionTries = {
  counter: 0,
  nextTry() {
    const nextCounterFactor = 2 ** this.counter;
    this.counter++;
    return nextCounterFactor;
  }
};
const CountDownTimer = /* @__PURE__ */ __name(function(duration, granularity) {
  this.duration = duration;
  this.granularity = granularity || 1e3;
  this.running = false;
  this.onTickCallbacks = [];
  this.onExpireCallbacks = [];
}, "CountDownTimer");
CountDownTimer.prototype.start = function() {
  if (this.running) {
    return;
  }
  this.running = true;
  const start = Date.now();
  const that = this;
  let diff;
  const timer = /* @__PURE__ */ __name(() => {
    diff = that.duration - Math.floor((Date.now() - start) / 1e3);
    if (diff > 0) {
      that.timeoutId = setTimeout(timer, that.granularity);
      that.tick(diff);
    } else {
      that.running = false;
      that.tick(0);
      that.expire();
    }
  }, "timer");
  timer();
};
CountDownTimer.prototype.tick = function(diff) {
  const obj = CountDownTimer.parse(diff);
  this.onTickCallbacks.forEach(function(callback) {
    callback.call(this, obj.minutes, obj.seconds);
  }, this);
};
CountDownTimer.prototype.expire = function() {
  this.onExpireCallbacks.forEach(function(callback) {
    callback.call(this);
  }, this);
};
CountDownTimer.prototype.onTick = function(callback) {
  if (typeof callback === "function") {
    this.onTickCallbacks.push(callback);
  }
  return this;
};
CountDownTimer.prototype.onExpire = function(callback) {
  if (typeof callback === "function") {
    this.onExpireCallbacks.push(callback);
  }
  return this;
};
CountDownTimer.prototype.cancel = function() {
  this.running = false;
  clearTimeout(this.timeoutId);
  return this;
};
CountDownTimer.parse = (seconds) => ({
  minutes: seconds / 60 | 0,
  seconds: seconds % 60 | 0
});
