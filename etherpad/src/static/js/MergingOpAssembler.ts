var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var MergingOpAssembler_exports = {};
__export(MergingOpAssembler_exports, {
  MergingOpAssembler: () => MergingOpAssembler
});
module.exports = __toCommonJS(MergingOpAssembler_exports);
var import_OpAssembler = require("./OpAssembler");
var import_Op = __toESM(require("./Op"));
var import_Changeset = require("./Changeset");
class MergingOpAssembler {
  static {
    __name(this, "MergingOpAssembler");
  }
  assem;
  bufOp;
  bufOpAdditionalCharsAfterNewline;
  constructor() {
    this.assem = new import_OpAssembler.OpAssembler();
    this.bufOp = new import_Op.default();
    this.bufOpAdditionalCharsAfterNewline = 0;
  }
  /**
   * @param {boolean} [isEndDocument]
   */
  flush = /* @__PURE__ */ __name((isEndDocument) => {
    if (!this.bufOp.opcode) return;
    if (isEndDocument && this.bufOp.opcode === "=" && !this.bufOp.attribs) {
    } else {
      this.assem.append(this.bufOp);
      if (this.bufOpAdditionalCharsAfterNewline) {
        this.bufOp.chars = this.bufOpAdditionalCharsAfterNewline;
        this.bufOp.lines = 0;
        this.assem.append(this.bufOp);
        this.bufOpAdditionalCharsAfterNewline = 0;
      }
    }
    this.bufOp.opcode = "";
  }, "flush");
  append = /* @__PURE__ */ __name((op) => {
    if (op.chars <= 0) return;
    if (this.bufOp.opcode === op.opcode && this.bufOp.attribs === op.attribs) {
      if (op.lines > 0) {
        this.bufOp.chars += this.bufOpAdditionalCharsAfterNewline + op.chars;
        this.bufOp.lines += op.lines;
        this.bufOpAdditionalCharsAfterNewline = 0;
      } else if (this.bufOp.lines === 0) {
        this.bufOp.chars += op.chars;
      } else {
        this.bufOpAdditionalCharsAfterNewline += op.chars;
      }
    } else {
      this.flush();
      (0, import_Changeset.copyOp)(op, this.bufOp);
    }
  }, "append");
  endDocument = /* @__PURE__ */ __name(() => {
    this.flush(true);
  }, "endDocument");
  toString = /* @__PURE__ */ __name(() => {
    this.flush();
    return this.assem.toString();
  }, "toString");
  clear = /* @__PURE__ */ __name(() => {
    this.assem.clear();
    (0, import_Changeset.clearOp)(this.bufOp);
  }, "clear");
}
