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
var takeOverSignal_exports = {};
__export(takeOverSignal_exports, {
  takeOverSignal: () => takeOverSignal
});
module.exports = __toCommonJS(takeOverSignal_exports);
const takeOverSignal = /* @__PURE__ */ __name((signal, listener, onRemove = (s, l) => {
  process.off(s, l);
}) => {
  if (!process.listeners(signal).includes(listener)) process.on(signal, listener);
  for (const other of process.listeners(signal)) {
    if (other !== listener) onRemove(signal, other);
  }
  while (process.listeners(signal).filter((l) => l === listener).length > 1) {
    process.off(signal, listener);
  }
}, "takeOverSignal");
