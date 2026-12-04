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
var OpIter_exports = {};
__export(OpIter_exports, {
  OpIter: () => OpIter
});
module.exports = __toCommonJS(OpIter_exports);
var import_Op = __toESM(require("./Op"));
var import_Changeset = require("./Changeset");
class OpIter {
  static {
    __name(this, "OpIter");
  }
  gen;
  _next;
  /**
   * @param {string} ops - String encoding the change operations to iterate over.
   */
  constructor(ops) {
    this.gen = (0, import_Changeset.deserializeOps)(ops);
    this._next = this.gen.next();
  }
  /**
   * @returns {boolean} Whether there are any remaining operations.
   */
  hasNext() {
    return !this._next.done;
  }
  /**
   * Returns the next operation object and advances the iterator.
   *
   * Note: This does NOT implement the ECMAScript iterator protocol.
   *
   * @param {Op} [opOut] - Deprecated. Operation object to recycle for the return value.
   * @returns {Op} The next operation, or an operation with a falsy `opcode` property if there are
   *     no more operations.
   */
  next(opOut = new import_Op.default()) {
    if (this.hasNext()) {
      (0, import_Changeset.copyOp)(this._next.value, opOut);
      this._next = this.gen.next();
    } else {
      (0, import_Changeset.clearOp)(opOut);
    }
    return opOut;
  }
}
