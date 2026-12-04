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
var installerTasks_exports = {};
__export(installerTasks_exports, {
  InstallerTaskQueue: () => InstallerTaskQueue
});
module.exports = __toCommonJS(installerTasks_exports);
class InstallerTaskQueue {
  constructor(onFinished) {
    this.onFinished = onFinished;
  }
  onFinished;
  static {
    __name(this, "InstallerTaskQueue");
  }
  tasks = 0;
  anyTaskSucceeded = false;
  wrap(cb) {
    this.tasks++;
    return (...args) => {
      if (!args[0]) this.anyTaskSucceeded = true;
      if (cb) cb(...args);
      this.tasks--;
      if (this.tasks === 0) {
        const shouldFinish = this.anyTaskSucceeded;
        this.anyTaskSucceeded = false;
        if (shouldFinish) this.onFinished();
      }
    };
  }
}
