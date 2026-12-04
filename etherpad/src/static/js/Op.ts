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
var Op_exports = {};
__export(Op_exports, {
  default: () => Op
});
module.exports = __toCommonJS(Op_exports);
var import_ChangesetUtils = require("./ChangesetUtils");
class Op {
  static {
    __name(this, "Op");
  }
  opcode;
  chars;
  lines;
  attribs;
  /**
   * @param {(''|'='|'+'|'-')} [opcode=''] - Initial value of the `opcode` property.
   */
  constructor(opcode = "") {
    this.opcode = opcode;
    this.chars = 0;
    this.lines = 0;
    this.attribs = "";
  }
  toString() {
    if (!this.opcode) throw new TypeError("null op");
    if (typeof this.attribs !== "string") throw new TypeError("attribs must be a string");
    const l = this.lines ? `|${(0, import_ChangesetUtils.numToString)(this.lines)}` : "";
    return this.attribs + l + this.opcode + (0, import_ChangesetUtils.numToString)(this.chars);
  }
}
