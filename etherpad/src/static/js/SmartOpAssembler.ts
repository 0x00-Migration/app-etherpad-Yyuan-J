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
var SmartOpAssembler_exports = {};
__export(SmartOpAssembler_exports, {
  SmartOpAssembler: () => SmartOpAssembler
});
module.exports = __toCommonJS(SmartOpAssembler_exports);
var import_MergingOpAssembler = require("./MergingOpAssembler");
var import_StringAssembler = require("./StringAssembler");
var import_pad_utils = __toESM(require("./pad_utils"));
var import_Changeset = require("./Changeset");
class SmartOpAssembler {
  static {
    __name(this, "SmartOpAssembler");
  }
  minusAssem;
  plusAssem;
  keepAssem;
  lastOpcode;
  lengthChange;
  assem;
  constructor() {
    this.minusAssem = new import_MergingOpAssembler.MergingOpAssembler();
    this.plusAssem = new import_MergingOpAssembler.MergingOpAssembler();
    this.keepAssem = new import_MergingOpAssembler.MergingOpAssembler();
    this.assem = new import_StringAssembler.StringAssembler();
    this.lastOpcode = "";
    this.lengthChange = 0;
  }
  flushKeeps = /* @__PURE__ */ __name(() => {
    this.assem.append(this.keepAssem.toString());
    this.keepAssem.clear();
  }, "flushKeeps");
  flushPlusMinus = /* @__PURE__ */ __name(() => {
    this.assem.append(this.minusAssem.toString());
    this.minusAssem.clear();
    this.assem.append(this.plusAssem.toString());
    this.plusAssem.clear();
  }, "flushPlusMinus");
  append = /* @__PURE__ */ __name((op) => {
    if (!op.opcode) return;
    if (!op.chars) return;
    if (op.opcode === "-") {
      if (this.lastOpcode === "=") {
        this.flushKeeps();
      }
      this.minusAssem.append(op);
      this.lengthChange -= op.chars;
    } else if (op.opcode === "+") {
      if (this.lastOpcode === "=") {
        this.flushKeeps();
      }
      this.plusAssem.append(op);
      this.lengthChange += op.chars;
    } else if (op.opcode === "=") {
      if (this.lastOpcode !== "=") {
        this.flushPlusMinus();
      }
      this.keepAssem.append(op);
    }
    this.lastOpcode = op.opcode;
  }, "append");
  /**
   * Generates operations from the given text and attributes.
   *
   * @deprecated Use `opsFromText` instead.
   * @param {('-'|'+'|'=')} opcode - The operator to use.
   * @param {string} text - The text to remove/add/keep.
   * @param {(string|Iterable<Attribute>)} attribs - The attributes to apply to the operations.
   * @param {?AttributePool.ts} pool - Attribute pool. Only required if `attribs` is an iterable of
   *     attribute key, value pairs.
   */
  appendOpWithText = /* @__PURE__ */ __name((opcode, text, attribs, pool) => {
    import_pad_utils.default.warnDeprecated("Changeset.smartOpAssembler().appendOpWithText() is deprecated; use opsFromText() instead.");
    for (const op of (0, import_Changeset.opsFromText)(opcode, text, attribs, pool)) this.append(op);
  }, "appendOpWithText");
  toString = /* @__PURE__ */ __name(() => {
    this.flushPlusMinus();
    this.flushKeeps();
    return this.assem.toString();
  }, "toString");
  clear = /* @__PURE__ */ __name(() => {
    this.minusAssem.clear();
    this.plusAssem.clear();
    this.keepAssem.clear();
    this.assem.clear();
    this.lengthChange = 0;
  }, "clear");
  endDocument = /* @__PURE__ */ __name(() => {
    this.keepAssem.endDocument();
  }, "endDocument");
  getLengthChange = /* @__PURE__ */ __name(() => this.lengthChange, "getLengthChange");
}
