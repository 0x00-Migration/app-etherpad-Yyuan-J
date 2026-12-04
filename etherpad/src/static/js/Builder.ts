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
var Builder_exports = {};
__export(Builder_exports, {
  Builder: () => Builder
});
module.exports = __toCommonJS(Builder_exports);
var import_SmartOpAssembler = require("./SmartOpAssembler");
var import_Op = __toESM(require("./Op"));
var import_StringAssembler = require("./StringAssembler");
var import_AttributeMap = __toESM(require("./AttributeMap"));
var import_Changeset = require("./Changeset");
class Builder {
  static {
    __name(this, "Builder");
  }
  oldLen;
  assem;
  o;
  charBank;
  constructor(oldLen) {
    this.oldLen = oldLen;
    this.assem = new import_SmartOpAssembler.SmartOpAssembler();
    this.o = new import_Op.default();
    this.charBank = new import_StringAssembler.StringAssembler();
  }
  /**
   * @param {number} N - Number of characters to keep.
   * @param {number} L - Number of newlines among the `N` characters. If positive, the last
   *     character must be a newline.
   * @param {(string|Attribute[])} attribs - Either [[key1,value1],[key2,value2],...] or '*0*1...'
   *     (no pool needed in latter case).
   * @param {?AttributePool.ts} pool - Attribute pool, only required if `attribs` is a list of
   *     attribute key, value pairs.
   * @returns {Builder} this
   */
  keep = /* @__PURE__ */ __name((N, L, attribs, pool) => {
    this.o.opcode = "=";
    this.o.attribs = typeof attribs === "string" ? attribs : new import_AttributeMap.default(pool).update(attribs || []).toString();
    this.o.chars = N;
    this.o.lines = L || 0;
    this.assem.append(this.o);
    return this;
  }, "keep");
  /**
   * @param {string} text - Text to keep.
   * @param {(string|Attribute[])} attribs - Either [[key1,value1],[key2,value2],...] or '*0*1...'
   *     (no pool needed in latter case).
   * @param {?AttributePool.ts} pool - Attribute pool, only required if `attribs` is a list of
   *     attribute key, value pairs.
   * @returns {Builder} this
   */
  keepText = /* @__PURE__ */ __name((text, attribs, pool) => {
    for (const op of (0, import_Changeset.opsFromText)("=", text, attribs, pool)) this.assem.append(op);
    return this;
  }, "keepText");
  /**
   * @param {string} text - Text to insert.
   * @param {(string|Attribute[])} attribs - Either [[key1,value1],[key2,value2],...] or '*0*1...'
   *     (no pool needed in latter case).
   * @param {?AttributePool.ts} pool - Attribute pool, only required if `attribs` is a list of
   *     attribute key, value pairs.
   * @returns {Builder} this
   */
  insert = /* @__PURE__ */ __name((text, attribs, pool) => {
    for (const op of (0, import_Changeset.opsFromText)("+", text, attribs, pool)) this.assem.append(op);
    this.charBank.append(text);
    return this;
  }, "insert");
  /**
   * @param {number} N - Number of characters to remove.
   * @param {number} L - Number of newlines among the `N` characters. If positive, the last
   *     character must be a newline.
   * @returns {Builder} this
   */
  remove = /* @__PURE__ */ __name((N, L) => {
    this.o.opcode = "-";
    this.o.attribs = "";
    this.o.chars = N;
    this.o.lines = L || 0;
    this.assem.append(this.o);
    return this;
  }, "remove");
  toString = /* @__PURE__ */ __name(() => {
    this.assem.endDocument();
    const newLen = this.oldLen + this.assem.getLengthChange();
    return (0, import_Changeset.pack)(this.oldLen, newLen, this.assem.toString(), this.charBank.toString());
  }, "toString");
}
