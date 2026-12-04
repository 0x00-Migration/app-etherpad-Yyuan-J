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
var attributes_exports = {};
__export(attributes_exports, {
  attribsFromNums: () => attribsFromNums,
  attribsFromString: () => attribsFromString,
  attribsToNums: () => attribsToNums,
  attribsToString: () => attribsToString,
  decodeAttribString: () => decodeAttribString,
  default: () => attributes_default,
  encodeAttribString: () => encodeAttribString,
  sort: () => sort
});
module.exports = __toCommonJS(attributes_exports);
const decodeAttribString = /* @__PURE__ */ __name(function* (str) {
  const re = /\*([0-9a-z]+)|./gy;
  let match;
  while ((match = re.exec(str)) != null) {
    const [m, n] = match;
    if (n == null) throw new Error(`invalid character in attribute string: ${m}`);
    yield Number.parseInt(n, 36);
  }
}, "decodeAttribString");
const checkAttribNum = /* @__PURE__ */ __name((n) => {
  if (typeof n !== "number") throw new TypeError(`not a number: ${n}`);
  if (n < 0) throw new Error(`attribute number is negative: ${n}`);
  if (n !== Math.trunc(n)) throw new Error(`attribute number is not an integer: ${n}`);
}, "checkAttribNum");
const encodeAttribString = /* @__PURE__ */ __name((attribNums) => {
  let str = "";
  for (const n of attribNums) {
    checkAttribNum(n);
    str += `*${n.toString(36).toLowerCase()}`;
  }
  return str;
}, "encodeAttribString");
const attribsFromNums = /* @__PURE__ */ __name(function* (attribNums, pool) {
  for (const n of attribNums) {
    checkAttribNum(n);
    const attrib = pool.getAttrib(n);
    if (attrib == null) throw new Error(`attribute ${n} does not exist in pool`);
    yield attrib;
  }
}, "attribsFromNums");
const attribsToNums = /* @__PURE__ */ __name(function* (attribs, pool) {
  for (const attrib of attribs) yield pool.putAttrib(attrib);
}, "attribsToNums");
const attribsFromString = /* @__PURE__ */ __name(function* (str, pool) {
  yield* attribsFromNums(decodeAttribString(str), pool);
}, "attribsFromString");
const attribsToString = /* @__PURE__ */ __name((attribs, pool) => encodeAttribString(attribsToNums(attribs, pool)), "attribsToString");
const sort = /* @__PURE__ */ __name((attribs) => attribs.sort(([keyA], [keyB]) => (keyA > keyB ? 1 : 0) - (keyA < keyB ? 1 : 0)), "sort");
var attributes_default = {
  decodeAttribString,
  encodeAttribString,
  attribsFromNums,
  attribsToNums,
  attribsFromString,
  attribsToString,
  sort
};
