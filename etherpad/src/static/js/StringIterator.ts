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
var StringIterator_exports = {};
__export(StringIterator_exports, {
  StringIterator: () => StringIterator
});
module.exports = __toCommonJS(StringIterator_exports);
var import_Changeset = require("./Changeset");
class StringIterator {
  static {
    __name(this, "StringIterator");
  }
  curIndex;
  newLines;
  str;
  constructor(str) {
    this.curIndex = 0;
    this.str = str;
    this.newLines = str.split("\n").length - 1;
  }
  remaining = /* @__PURE__ */ __name(() => this.str.length - this.curIndex, "remaining");
  getnewLines = /* @__PURE__ */ __name(() => this.newLines, "getnewLines");
  assertRemaining = /* @__PURE__ */ __name((n) => {
    (0, import_Changeset.assert)(n <= this.remaining(), `!(${n} <= ${this.remaining()})`);
  }, "assertRemaining");
  take = /* @__PURE__ */ __name((n) => {
    this.assertRemaining(n);
    const s = this.str.substring(this.curIndex, this.curIndex + n);
    this.newLines -= s.split("\n").length - 1;
    this.curIndex += n;
    return s;
  }, "take");
  peek = /* @__PURE__ */ __name((n) => {
    this.assertRemaining(n);
    return this.str.substring(this.curIndex, this.curIndex + n);
  }, "peek");
  skip = /* @__PURE__ */ __name((n) => {
    this.assertRemaining(n);
    this.curIndex += n;
  }, "skip");
}
