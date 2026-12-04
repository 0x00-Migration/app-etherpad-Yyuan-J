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
var promises_exports = {};
__export(promises_exports, {
  Gate: () => Gate,
  firstSatisfies: () => firstSatisfies,
  timesLimit: () => timesLimit
});
module.exports = __toCommonJS(promises_exports);
const firstSatisfies = /* @__PURE__ */ __name((promises, predicate) => {
  if (predicate == null) {
    predicate = /* @__PURE__ */ __name((x) => x, "predicate");
  }
  const newPromises = promises.map((p) => new Promise((resolve, reject) => p.then((v) => predicate(v) && resolve(v), reject)));
  newPromises.push(Promise.all(promises).then(() => {
  }));
  return Promise.race(newPromises);
}, "firstSatisfies");
const timesLimit = /* @__PURE__ */ __name(async (total, concurrency, promiseCreator) => {
  if (total > 0 && concurrency <= 0) throw new RangeError("concurrency must be positive");
  let next = 0;
  const addAnother = /* @__PURE__ */ __name(() => promiseCreator(next++).finally(() => {
    if (next < total) return addAnother();
  }), "addAnother");
  const promises = [];
  for (let i = 0; i < concurrency && i < total; i++) {
    promises.push(addAnother());
  }
  await Promise.all(promises);
}, "timesLimit");
class Gate extends Promise {
  static {
    __name(this, "Gate");
  }
  // Coax `.then()` into returning an ordinary Promise, not a Gate. See
  // https://stackoverflow.com/a/65669070 for the rationale.
  static get [Symbol.species]() {
    return Promise;
  }
  constructor() {
    let props;
    super((resolve, reject) => props = { resolve, reject });
    Object.assign(this, props);
  }
}
