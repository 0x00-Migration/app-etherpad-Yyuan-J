"use strict";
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
var stampAuthorOnInserts_exports = {};
__export(stampAuthorOnInserts_exports, {
  stampAuthorOnInserts: () => stampAuthorOnInserts
});
module.exports = __toCommonJS(stampAuthorOnInserts_exports);
var import_Changeset = require("./Changeset");
var import_AttributeMap = __toESM(require("./AttributeMap"));
var import_AttributePool = __toESM(require("./AttributePool"));
var import_SmartOpAssembler = require("./SmartOpAssembler");
const stampAuthorOnInserts = /* @__PURE__ */ __name((changeset, apoolJsonable, authorId) => {
  if (!authorId) return { changeset, apool: apoolJsonable };
  const pool = new import_AttributePool.default().fromJsonable(apoolJsonable);
  const unpacked = (0, import_Changeset.unpack)(changeset);
  const assem = new import_SmartOpAssembler.SmartOpAssembler();
  let modified = false;
  for (const op of (0, import_Changeset.deserializeOps)(unpacked.ops)) {
    if (op.opcode === "+") {
      const attribs = import_AttributeMap.default.fromString(op.attribs, pool);
      if (!attribs.get("author")) {
        attribs.set("author", authorId);
        op.attribs = attribs.toString();
        modified = true;
      }
    }
    assem.append(op);
  }
  if (!modified) return { changeset, apool: apoolJsonable };
  assem.endDocument();
  return {
    changeset: (0, import_Changeset.pack)(unpacked.oldLen, unpacked.newLen, assem.toString(), unpacked.charBank),
    apool: pool.toJsonable()
  };
}, "stampAuthorOnInserts");
