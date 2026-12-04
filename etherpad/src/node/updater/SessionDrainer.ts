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
var SessionDrainer_exports = {};
__export(SessionDrainer_exports, {
  _resetForTests: () => _resetForTests,
  createDrainer: () => createDrainer,
  isAcceptingConnections: () => isAcceptingConnections
});
module.exports = __toCommonJS(SessionDrainer_exports);
let acceptingConnections = true;
const isAcceptingConnections = /* @__PURE__ */ __name(() => acceptingConnections, "isAcceptingConnections");
const _resetForTests = /* @__PURE__ */ __name(() => {
  acceptingConnections = true;
}, "_resetForTests");
const createDrainer = /* @__PURE__ */ __name(({ drainSeconds, broadcast }) => {
  const timers = [];
  let resolveDone = null;
  let cancelled = false;
  let started = false;
  const fire = /* @__PURE__ */ __name((key, secondsRemaining) => {
    if (cancelled) return;
    broadcast(key, { seconds: secondsRemaining });
  }, "fire");
  const start = /* @__PURE__ */ __name(() => {
    if (started) return Promise.reject(new Error("drainer already started"));
    started = true;
    acceptingConnections = false;
    return new Promise((resolve) => {
      resolveDone = resolve;
      const ms = drainSeconds * 1e3;
      fire("update.drain.t60", drainSeconds);
      if (drainSeconds > 30) {
        timers.push(setTimeout(() => fire("update.drain.t30", 30), ms - 3e4));
      }
      if (drainSeconds > 10) {
        timers.push(setTimeout(() => fire("update.drain.t10", 10), ms - 1e4));
      }
      timers.push(setTimeout(() => {
        if (cancelled) return;
        acceptingConnections = true;
        resolveDone?.({ outcome: "completed" });
        resolveDone = null;
      }, ms));
    });
  }, "start");
  const cancel = /* @__PURE__ */ __name(() => {
    if (cancelled) return;
    cancelled = true;
    for (const t of timers) clearTimeout(t);
    timers.length = 0;
    acceptingConnections = true;
    resolveDone?.({ outcome: "cancelled" });
    resolveDone = null;
  }, "cancel");
  return { start, cancel };
}, "createDrainer");
