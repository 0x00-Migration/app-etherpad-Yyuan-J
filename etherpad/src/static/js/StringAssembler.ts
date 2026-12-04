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
var StringAssembler_exports = {};
__export(StringAssembler_exports, {
  StringAssembler: () => StringAssembler
});
module.exports = __toCommonJS(StringAssembler_exports);
class StringAssembler {
  static {
    __name(this, "StringAssembler");
  }
  str = "";
  clear = /* @__PURE__ */ __name(() => {
    this.str = "";
  }, "clear");
  /**
   * @param {string} x -
   */
  append(x) {
    this.str += String(x);
  }
  toString() {
    return this.str;
  }
}
