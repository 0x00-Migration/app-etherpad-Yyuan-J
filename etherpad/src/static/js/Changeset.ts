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
var Changeset_exports = {};
__export(Changeset_exports, {
  appendATextToAssembler: () => appendATextToAssembler,
  applyToAText: () => applyToAText,
  applyToAttribution: () => applyToAttribution,
  applyToText: () => applyToText,
  assert: () => assert,
  attribsAttributeValue: () => attribsAttributeValue,
  attributeTester: () => attributeTester,
  characterRangeFollow: () => characterRangeFollow,
  checkRep: () => checkRep,
  clearOp: () => clearOp,
  cloneAText: () => cloneAText,
  compose: () => compose,
  composeAttributes: () => composeAttributes,
  copyAText: () => copyAText,
  copyOp: () => copyOp,
  deserializeOps: () => deserializeOps,
  eachAttribNumber: () => eachAttribNumber,
  equalIgnoringLineSplits: () => equalIgnoringLineSplits,
  exportedForTestingOnly: () => exportedForTestingOnly,
  filterAttribNumbers: () => filterAttribNumbers,
  follow: () => follow,
  identity: () => identity,
  inverse: () => inverse,
  isIdentity: () => isIdentity,
  joinAttributionLines: () => joinAttributionLines,
  makeAText: () => makeAText,
  makeAttribsString: () => makeAttribsString,
  makeAttribution: () => makeAttribution,
  makeSplice: () => makeSplice,
  mapAttribNumbers: () => mapAttribNumbers,
  moveOpsToNewPool: () => moveOpsToNewPool,
  mutateAttributionLines: () => mutateAttributionLines,
  mutateTextLines: () => mutateTextLines,
  newLen: () => newLen,
  newOp: () => newOp,
  oldLen: () => oldLen,
  opAttributeValue: () => opAttributeValue,
  opIterator: () => opIterator,
  opsFromAText: () => opsFromAText,
  opsFromText: () => opsFromText,
  pack: () => pack,
  prepareForWire: () => prepareForWire,
  slicerZipperFunc: () => slicerZipperFunc,
  splitAttributionLines: () => splitAttributionLines,
  splitOpsAtLineBoundaries: () => splitOpsAtLineBoundaries,
  splitTextLines: () => splitTextLines,
  subattribution: () => subattribution,
  unpack: () => unpack
});
module.exports = __toCommonJS(Changeset_exports);
var import_AttributeMap = __toESM(require("./AttributeMap"));
var import_AttributePool = __toESM(require("./AttributePool"));
var import_attributes = require("./attributes");
var import_pad_utils = __toESM(require("./pad_utils"));
var import_Op = __toESM(require("./Op"));
var import_ChangesetUtils = require("./ChangesetUtils");
var import_StringAssembler = require("./StringAssembler");
var import_OpIter = require("./OpIter");
var import_SmartOpAssembler = require("./SmartOpAssembler");
var import_TextLinesMutator = __toESM(require("./TextLinesMutator"));
var import_Builder = require("./Builder");
var import_StringIterator = require("./StringIterator");
var import_MergingOpAssembler = require("./MergingOpAssembler");
const error = /* @__PURE__ */ __name((msg) => {
  const e = new Error(msg);
  e.easysync = true;
  throw e;
}, "error");
const assert = /* @__PURE__ */ __name((b, msg) => {
  if (!b) error(`Failed assertion: ${msg}`);
}, "assert");
const oldLen = /* @__PURE__ */ __name((cs) => unpack(cs).oldLen, "oldLen");
const newLen = /* @__PURE__ */ __name((cs) => unpack(cs).newLen, "newLen");
const deserializeOps = /* @__PURE__ */ __name(function* (ops) {
  const regex = /((?:\*[0-9a-z]+)*)(?:\|([0-9a-z]+))?([-+=])([0-9a-z]+)|(.)/g;
  let match;
  while ((match = regex.exec(ops)) != null) {
    if (match[5] === "$") return;
    if (match[5] != null) error(`invalid operation: ${ops.slice(regex.lastIndex - 1)}`);
    const opMatch = match[3];
    const op = new import_Op.default(opMatch);
    op.lines = (0, import_ChangesetUtils.parseNum)(match[2] || "0");
    op.chars = (0, import_ChangesetUtils.parseNum)(match[4]);
    op.attribs = match[1];
    yield op;
  }
}, "deserializeOps");
const opIterator = /* @__PURE__ */ __name((opsStr) => {
  import_pad_utils.default.warnDeprecated(
    "Changeset.opIterator() is deprecated; use Changeset.deserializeOps() instead"
  );
  return new import_OpIter.OpIter(opsStr);
}, "opIterator");
const clearOp = /* @__PURE__ */ __name((op) => {
  op.opcode = "";
  op.chars = 0;
  op.lines = 0;
  op.attribs = "";
}, "clearOp");
const newOp = /* @__PURE__ */ __name((optOpcode) => {
  import_pad_utils.default.warnDeprecated("Changeset.newOp() is deprecated; use the Changeset.Op class instead");
  return new import_Op.default(optOpcode);
}, "newOp");
const copyOp = /* @__PURE__ */ __name((op1, op2 = new import_Op.default()) => Object.assign(op2, op1), "copyOp");
const opsFromText = /* @__PURE__ */ __name(function* (opcode, text, attribs = "", pool = null) {
  const op = new import_Op.default(opcode);
  op.attribs = typeof attribs === "string" ? attribs : new import_AttributeMap.default(pool).update(attribs || [], opcode === "+").toString();
  const lastNewlinePos = text.lastIndexOf("\n");
  if (lastNewlinePos < 0) {
    op.chars = text.length;
    op.lines = 0;
    yield op;
  } else {
    op.chars = lastNewlinePos + 1;
    op.lines = text.match(/\n/g).length;
    yield op;
    const op2 = copyOp(op);
    op2.chars = text.length - (lastNewlinePos + 1);
    op2.lines = 0;
    yield op2;
  }
}, "opsFromText");
const checkRep = /* @__PURE__ */ __name((cs) => {
  const unpacked = unpack(cs);
  const oldLen2 = unpacked.oldLen;
  const newLen2 = unpacked.newLen;
  const ops = unpacked.ops;
  let charBank = unpacked.charBank;
  const assem = new import_SmartOpAssembler.SmartOpAssembler();
  let oldPos = 0;
  let calcNewLen = 0;
  for (const o of deserializeOps(ops)) {
    switch (o.opcode) {
      case "=":
        oldPos += o.chars;
        calcNewLen += o.chars;
        break;
      case "-":
        oldPos += o.chars;
        assert(oldPos <= oldLen2, `${oldPos} > ${oldLen2} in ${cs}`);
        break;
      case "+": {
        assert(charBank.length >= o.chars, "Invalid changeset: not enough chars in charBank");
        const chars = charBank.slice(0, o.chars);
        const nlines = (chars.match(/\n/g) || []).length;
        assert(
          nlines === o.lines,
          "Invalid changeset: number of newlines in insert op does not match the charBank"
        );
        assert(
          o.lines === 0 || chars.endsWith("\n"),
          "Invalid changeset: multiline insert op does not end with a newline"
        );
        charBank = charBank.slice(o.chars);
        calcNewLen += o.chars;
        assert(calcNewLen <= newLen2, `${calcNewLen} > ${newLen2} in ${cs}`);
        break;
      }
      default:
        assert(false, `Invalid changeset: Unknown opcode: ${JSON.stringify(o.opcode)}`);
    }
    assem.append(o);
  }
  calcNewLen += oldLen2 - oldPos;
  assert(calcNewLen === newLen2, "Invalid changeset: claimed length does not match actual length");
  assert(charBank === "", "Invalid changeset: excess characters in the charBank");
  assem.endDocument();
  const normalized = pack(oldLen2, calcNewLen, assem.toString(), unpacked.charBank);
  assert(normalized === cs, "Invalid changeset: not in canonical form");
  return cs;
}, "checkRep");
const applyZip = /* @__PURE__ */ __name((in1, in2, func) => {
  const ops1 = deserializeOps(in1);
  const ops2 = deserializeOps(in2);
  let next1 = ops1.next();
  let next2 = ops2.next();
  const assem = new import_SmartOpAssembler.SmartOpAssembler();
  while (!next1.done || !next2.done) {
    if (!next1.done && !next1.value.opcode) next1 = ops1.next();
    if (!next2.done && !next2.value.opcode) next2 = ops2.next();
    if (next1.value == null) next1.value = new import_Op.default();
    if (next2.value == null) next2.value = new import_Op.default();
    if (!next1.value.opcode && !next2.value.opcode) break;
    const opOut = func(next1.value, next2.value);
    if (opOut && opOut.opcode) assem.append(opOut);
  }
  assem.endDocument();
  return assem.toString();
}, "applyZip");
const unpack = /* @__PURE__ */ __name((cs) => {
  const headerRegex = /Z:([0-9a-z]+)([><])([0-9a-z]+)|/;
  const headerMatch = headerRegex.exec(cs);
  if (!headerMatch || !headerMatch[0]) error(`Not a changeset: ${cs}`);
  const oldLen2 = (0, import_ChangesetUtils.parseNum)(headerMatch[1]);
  const changeSign = headerMatch[2] === ">" ? 1 : -1;
  const changeMag = (0, import_ChangesetUtils.parseNum)(headerMatch[3]);
  const newLen2 = oldLen2 + changeSign * changeMag;
  const opsStart = headerMatch[0].length;
  let opsEnd = cs.indexOf("$");
  if (opsEnd < 0) opsEnd = cs.length;
  return {
    oldLen: oldLen2,
    newLen: newLen2,
    ops: cs.substring(opsStart, opsEnd),
    charBank: cs.substring(opsEnd + 1)
  };
}, "unpack");
const pack = /* @__PURE__ */ __name((oldLen2, newLen2, opsStr, bank) => {
  const lenDiff = newLen2 - oldLen2;
  const lenDiffStr = lenDiff >= 0 ? `>${(0, import_ChangesetUtils.numToString)(lenDiff)}` : `<${(0, import_ChangesetUtils.numToString)(-lenDiff)}`;
  const a = [];
  a.push("Z:", (0, import_ChangesetUtils.numToString)(oldLen2), lenDiffStr, opsStr, "$", bank);
  return a.join("");
}, "pack");
const applyToText = /* @__PURE__ */ __name((cs, str) => {
  const unpacked = unpack(cs);
  assert(str.length === unpacked.oldLen, `mismatched apply: ${str.length} / ${unpacked.oldLen}`);
  const bankIter = new import_StringIterator.StringIterator(unpacked.charBank);
  const strIter = new import_StringIterator.StringIterator(str);
  const assem = new import_StringAssembler.StringAssembler();
  for (const op of deserializeOps(unpacked.ops)) {
    switch (op.opcode) {
      case "+":
        if (op.lines !== bankIter.peek(op.chars).split("\n").length - 1) {
          throw new Error(`newline count is wrong in op +; cs:${cs} and text:${str}`);
        }
        assem.append(bankIter.take(op.chars));
        break;
      case "-":
        if (op.lines !== strIter.peek(op.chars).split("\n").length - 1) {
          throw new Error(`newline count is wrong in op -; cs:${cs} and text:${str}`);
        }
        strIter.skip(op.chars);
        break;
      case "=":
        if (op.lines !== strIter.peek(op.chars).split("\n").length - 1) {
          throw new Error(`newline count is wrong in op =; cs:${cs} and text:${str}`);
        }
        assem.append(strIter.take(op.chars));
        break;
    }
  }
  assem.append(strIter.take(strIter.remaining()));
  return assem.toString();
}, "applyToText");
const splitOpsAtLineBoundaries = /* @__PURE__ */ __name((cs, text) => {
  const unpacked = unpack(cs);
  assert(text.length === unpacked.oldLen, `mismatched apply: ${text.length} / ${unpacked.oldLen}`);
  const assem = new import_SmartOpAssembler.SmartOpAssembler();
  let pos = 0;
  for (const op of deserializeOps(unpacked.ops)) {
    if (op.opcode === "+") {
      assem.append(op);
      continue;
    }
    const slice = text.substr(pos, op.chars);
    pos += op.chars;
    if (op.lines === 0 || slice.endsWith("\n")) {
      assem.append(op);
      continue;
    }
    for (const o of opsFromText(op.opcode, slice, op.attribs)) assem.append(o);
  }
  assem.endDocument();
  return pack(unpacked.oldLen, unpacked.newLen, assem.toString(), unpacked.charBank);
}, "splitOpsAtLineBoundaries");
const equalIgnoringLineSplits = /* @__PURE__ */ __name((a, b) => {
  if (a === b) return true;
  const ua = unpack(a);
  const ub = unpack(b);
  if (ua.oldLen !== ub.oldLen || ua.newLen !== ub.newLen || ua.charBank !== ub.charBank) {
    return false;
  }
  const merged = /* @__PURE__ */ __name((ops) => {
    const out = [];
    for (const { opcode, chars, lines, attribs } of deserializeOps(ops)) {
      const last = out[out.length - 1];
      if (last != null && opcode !== "+" && last.opcode === opcode && last.attribs === attribs) {
        last.chars += chars;
        last.lines += lines;
      } else {
        out.push({ opcode, chars, lines, attribs });
      }
    }
    return JSON.stringify(out);
  }, "merged");
  return merged(ua.ops) === merged(ub.ops);
}, "equalIgnoringLineSplits");
const mutateTextLines = /* @__PURE__ */ __name((cs, lines) => {
  const unpacked = unpack(cs);
  const bankIter = new import_StringIterator.StringIterator(unpacked.charBank);
  const mut = new import_TextLinesMutator.default(lines);
  for (const op of deserializeOps(unpacked.ops)) {
    switch (op.opcode) {
      case "+":
        mut.insert(bankIter.take(op.chars), op.lines);
        break;
      case "-":
        mut.remove(op.chars, op.lines);
        break;
      case "=":
        mut.skip(op.chars, op.lines, !!op.attribs);
        break;
    }
  }
  mut.close();
}, "mutateTextLines");
const composeAttributes = /* @__PURE__ */ __name((att1, att2, resultIsMutation, pool) => {
  if (!att1 && resultIsMutation) {
    return att2;
  }
  if (!att2) return att1;
  return import_AttributeMap.default.fromString(att1, pool).updateFromString(att2, !resultIsMutation).toString();
}, "composeAttributes");
const mutateAttributionLines = /* @__PURE__ */ __name((cs, lines, pool) => {
  const unpacked = unpack(cs);
  const csOps = deserializeOps(unpacked.ops);
  let csOpsNext = csOps.next();
  const csBank = unpacked.charBank;
  let csBankIndex = 0;
  const mut = new import_TextLinesMutator.default(lines);
  let lineOps = null;
  let lineOpsNext = null;
  const lineOpsHasNext = /* @__PURE__ */ __name(() => lineOpsNext && !lineOpsNext.done, "lineOpsHasNext");
  const isNextMutOp = /* @__PURE__ */ __name(() => lineOpsHasNext() || mut.hasMore(), "isNextMutOp");
  const nextMutOp = /* @__PURE__ */ __name(() => {
    if (!lineOpsHasNext() && mut.hasMore()) {
      const line = mut.removeLines(1);
      lineOps = deserializeOps(line);
      lineOpsNext = lineOps.next();
    }
    if (!lineOpsHasNext()) return new import_Op.default();
    const op = lineOpsNext.value;
    lineOpsNext = lineOps.next();
    return op;
  }, "nextMutOp");
  let lineAssem = null;
  const outputMutOp = /* @__PURE__ */ __name((op) => {
    if (!lineAssem) {
      lineAssem = new import_MergingOpAssembler.MergingOpAssembler();
    }
    lineAssem.append(op);
    if (op.lines <= 0) return;
    assert(op.lines === 1, `Can't have op.lines of ${op.lines} in attribution lines`);
    mut.insert(lineAssem.toString(), 1);
    lineAssem = null;
  }, "outputMutOp");
  let csOp = new import_Op.default();
  let attOp = new import_Op.default();
  while (csOp.opcode || !csOpsNext.done || attOp.opcode || isNextMutOp()) {
    if (!csOp.opcode && !csOpsNext.done) {
      csOp = csOpsNext.value;
      csOpsNext = csOps.next();
    }
    if (!csOp.opcode && !attOp.opcode && !lineAssem && !lineOpsHasNext()) {
      break;
    } else if (csOp.opcode === "=" && csOp.lines > 0 && !csOp.attribs && !attOp.opcode && !lineAssem && !lineOpsHasNext()) {
      mut.skipLines(csOp.lines);
      csOp.opcode = "";
    } else if (csOp.opcode === "+") {
      const opOut = copyOp(csOp);
      if (csOp.lines > 1) {
        const firstLineLen = csBank.indexOf("\n", csBankIndex) + 1 - csBankIndex;
        csOp.chars -= firstLineLen;
        csOp.lines--;
        opOut.lines = 1;
        opOut.chars = firstLineLen;
      } else {
        csOp.opcode = "";
      }
      outputMutOp(opOut);
      csBankIndex += opOut.chars;
    } else {
      if (!attOp.opcode && isNextMutOp()) attOp = nextMutOp();
      const opOut = slicerZipperFunc(attOp, csOp, pool);
      if (opOut.opcode) outputMutOp(opOut);
    }
  }
  assert(!lineAssem, `line assembler not finished:${cs}`);
  mut.close();
}, "mutateAttributionLines");
const slicerZipperFunc = /* @__PURE__ */ __name((attOp, csOp, pool) => {
  const opOut = new import_Op.default();
  if (!attOp.opcode) {
    copyOp(csOp, opOut);
    csOp.opcode = "";
  } else if (!csOp.opcode) {
    copyOp(attOp, opOut);
    attOp.opcode = "";
  } else if (attOp.opcode === "-") {
    copyOp(attOp, opOut);
    attOp.opcode = "";
  } else if (csOp.opcode === "+") {
    copyOp(csOp, opOut);
    csOp.opcode = "";
  } else {
    for (const op of [attOp, csOp]) {
      assert(op.chars >= op.lines, `op has more newlines than chars: ${op.toString()}`);
    }
    assert(
      attOp.chars < csOp.chars ? attOp.lines <= csOp.lines : attOp.chars > csOp.chars ? attOp.lines >= csOp.lines : attOp.lines === csOp.lines,
      `line count mismatch when composing changesets A*B; opA: ${attOp.toString()} opB: ${csOp.toString()}`
    );
    assert(["+", "="].includes(attOp.opcode), `unexpected opcode in op: ${attOp.toString()}`);
    assert(["-", "="].includes(csOp.opcode), `unexpected opcode in op: ${csOp.toString()}`);
    opOut.opcode = {
      "+": {
        "-": "",
        // The '-' cancels out (some of) the '+', leaving any remainder for the next call.
        "=": "+"
      },
      "=": {
        "-": "-",
        "=": "="
      }
    }[attOp.opcode][csOp.opcode];
    const [fullyConsumedOp, partiallyConsumedOp] = [attOp, csOp].sort((a, b) => a.chars - b.chars);
    opOut.chars = fullyConsumedOp.chars;
    opOut.lines = fullyConsumedOp.lines;
    opOut.attribs = csOp.opcode === "-" ? csOp.attribs : composeAttributes(attOp.attribs, csOp.attribs, attOp.opcode === "=", pool);
    partiallyConsumedOp.chars -= fullyConsumedOp.chars;
    partiallyConsumedOp.lines -= fullyConsumedOp.lines;
    if (!partiallyConsumedOp.chars) partiallyConsumedOp.opcode = "";
    fullyConsumedOp.opcode = "";
  }
  return opOut;
}, "slicerZipperFunc");
const applyToAttribution = /* @__PURE__ */ __name((cs, astr, pool) => {
  const unpacked = unpack(cs);
  return applyZip(astr, unpacked.ops, (op1, op2) => slicerZipperFunc(op1, op2, pool));
}, "applyToAttribution");
const joinAttributionLines = /* @__PURE__ */ __name((theAlines) => {
  const assem = new import_MergingOpAssembler.MergingOpAssembler();
  for (const aline of theAlines) {
    for (const op of deserializeOps(aline)) assem.append(op);
  }
  return assem.toString();
}, "joinAttributionLines");
const splitAttributionLines = /* @__PURE__ */ __name((attrOps, text) => {
  const assem = new import_MergingOpAssembler.MergingOpAssembler();
  const lines = [];
  let pos = 0;
  const appendOp = /* @__PURE__ */ __name((op) => {
    assem.append(op);
    if (op.lines > 0) {
      lines.push(assem.toString());
      assem.clear();
    }
    pos += op.chars;
  }, "appendOp");
  for (const op of deserializeOps(attrOps)) {
    let numChars = op.chars;
    let numLines = op.lines;
    while (numLines > 1) {
      const newlineEnd = text.indexOf("\n", pos) + 1;
      assert(newlineEnd > 0, "newlineEnd <= 0 in splitAttributionLines");
      op.chars = newlineEnd - pos;
      op.lines = 1;
      appendOp(op);
      numChars -= op.chars;
      numLines -= op.lines;
    }
    if (numLines === 1) {
      op.chars = numChars;
      op.lines = 1;
    }
    appendOp(op);
  }
  return lines;
}, "splitAttributionLines");
const splitTextLines = /* @__PURE__ */ __name((text) => text.match(/[^\n]*(?:\n|[^\n]$)/g), "splitTextLines");
const compose = /* @__PURE__ */ __name((cs1, cs2, pool) => {
  const unpacked1 = unpack(cs1);
  const unpacked2 = unpack(cs2);
  const len1 = unpacked1.oldLen;
  const len2 = unpacked1.newLen;
  assert(len2 === unpacked2.oldLen, "mismatched composition of two changesets");
  const len3 = unpacked2.newLen;
  const bankIter1 = new import_StringIterator.StringIterator(unpacked1.charBank);
  const bankIter2 = new import_StringIterator.StringIterator(unpacked2.charBank);
  const bankAssem = new import_StringAssembler.StringAssembler();
  const newOps = applyZip(unpacked1.ops, unpacked2.ops, (op1, op2) => {
    const op1code = op1.opcode;
    const op2code = op2.opcode;
    if (op1code === "+" && op2code === "-") {
      bankIter1.skip(Math.min(op1.chars, op2.chars));
    }
    const opOut = slicerZipperFunc(op1, op2, pool);
    if (opOut.opcode === "+") {
      if (op2code === "+") {
        bankAssem.append(bankIter2.take(opOut.chars));
      } else {
        bankAssem.append(bankIter1.take(opOut.chars));
      }
    }
    return opOut;
  });
  return pack(len1, len3, newOps, bankAssem.toString());
}, "compose");
const attributeTester = /* @__PURE__ */ __name((attribPair, pool) => {
  const never = /* @__PURE__ */ __name((attribs) => false, "never");
  if (!pool) return never;
  const attribNum = pool.putAttrib(attribPair, true);
  if (attribNum < 0) return never;
  const re = new RegExp(`\\*${(0, import_ChangesetUtils.numToString)(attribNum)}(?!\\w)`);
  return (attribs) => re.test(attribs);
}, "attributeTester");
const identity = /* @__PURE__ */ __name((N) => pack(N, N, "", ""), "identity");
const makeSplice = /* @__PURE__ */ __name((orig, start, ndel, ins, attribs, pool) => {
  if (start < 0) throw new RangeError(`start index must be non-negative (is ${start})`);
  if (ndel < 0) throw new RangeError(`characters to delete must be non-negative (is ${ndel})`);
  if (start > orig.length) start = orig.length;
  if (ndel > orig.length - start) ndel = orig.length - start;
  const deleted = orig.substring(start, start + ndel);
  const assem = new import_SmartOpAssembler.SmartOpAssembler();
  const ops = (function* () {
    yield* opsFromText("=", orig.substring(0, start));
    yield* opsFromText("-", deleted);
    yield* opsFromText("+", ins, attribs, pool);
  })();
  for (const op of ops) assem.append(op);
  assem.endDocument();
  return pack(orig.length, orig.length + ins.length - ndel, assem.toString(), ins);
}, "makeSplice");
const toSplices = /* @__PURE__ */ __name((cs) => {
  const unpacked = unpack(cs);
  const splices = [];
  let oldPos = 0;
  const charIter = new import_StringIterator.StringIterator(unpacked.charBank);
  let inSplice = false;
  for (const op of deserializeOps(unpacked.ops)) {
    if (op.opcode === "=") {
      oldPos += op.chars;
      inSplice = false;
    } else {
      if (!inSplice) {
        splices.push([oldPos, oldPos, ""]);
        inSplice = true;
      }
      if (op.opcode === "-") {
        oldPos += op.chars;
        splices[splices.length - 1][1] += op.chars;
      } else if (op.opcode === "+") {
        splices[splices.length - 1][2] += charIter.take(op.chars);
      }
    }
  }
  return splices;
}, "toSplices");
const characterRangeFollow = /* @__PURE__ */ __name((cs, startChar, endChar, insertionsAfter) => {
  let newStartChar = startChar;
  let newEndChar = endChar;
  let lengthChangeSoFar = 0;
  for (const splice of toSplices(cs)) {
    const spliceStart = splice[0] + lengthChangeSoFar;
    const spliceEnd = splice[1] + lengthChangeSoFar;
    const newTextLength = splice[2].length;
    const thisLengthChange = newTextLength - (spliceEnd - spliceStart);
    if (spliceStart <= newStartChar && spliceEnd >= newEndChar) {
      if (insertionsAfter) {
        newStartChar = newEndChar = spliceStart;
      } else {
        newStartChar = newEndChar = spliceStart + newTextLength;
      }
    } else if (spliceEnd <= newStartChar) {
      newStartChar += thisLengthChange;
      newEndChar += thisLengthChange;
    } else if (spliceStart >= newEndChar) {
    } else if (spliceStart >= newStartChar && spliceEnd <= newEndChar) {
      newEndChar += thisLengthChange;
    } else if (spliceEnd < newEndChar) {
      newStartChar = spliceStart + newTextLength;
      newEndChar += thisLengthChange;
    } else {
      newEndChar = spliceStart;
    }
    lengthChangeSoFar += thisLengthChange;
  }
  return [newStartChar, newEndChar];
}, "characterRangeFollow");
const moveOpsToNewPool = /* @__PURE__ */ __name((cs, oldPool, newPool) => {
  let dollarPos = cs.indexOf("$");
  if (dollarPos < 0) {
    dollarPos = cs.length;
  }
  const upToDollar = cs.substring(0, dollarPos);
  const fromDollar = cs.substring(dollarPos);
  return upToDollar.replace(/\*([0-9a-z]+)/g, (_, a) => {
    const oldNum = (0, import_ChangesetUtils.parseNum)(a);
    const pair = oldPool.getAttrib(oldNum);
    if (!pair) return "";
    const newNum = newPool.putAttrib(pair);
    return `*${(0, import_ChangesetUtils.numToString)(newNum)}`;
  }) + fromDollar;
}, "moveOpsToNewPool");
const makeAttribution = /* @__PURE__ */ __name((text) => {
  const assem = new import_SmartOpAssembler.SmartOpAssembler();
  for (const op of opsFromText("+", text)) assem.append(op);
  return assem.toString();
}, "makeAttribution");
const eachAttribNumber = /* @__PURE__ */ __name((cs, func) => {
  import_pad_utils.default.warnDeprecated(
    "Changeset.eachAttribNumber() is deprecated; use attributes.decodeAttribString() instead"
  );
  let dollarPos = cs.indexOf("$");
  if (dollarPos < 0) {
    dollarPos = cs.length;
  }
  const upToDollar = cs.substring(0, dollarPos);
  upToDollar.replace(/\*([0-9a-z]+)/g, (_, a) => {
    func((0, import_ChangesetUtils.parseNum)(a));
    return "";
  });
}, "eachAttribNumber");
const filterAttribNumbers = /* @__PURE__ */ __name((cs, filter) => mapAttribNumbers(cs, filter), "filterAttribNumbers");
const mapAttribNumbers = /* @__PURE__ */ __name((cs, func) => {
  let dollarPos = cs.indexOf("$");
  if (dollarPos < 0) {
    dollarPos = cs.length;
  }
  const upToDollar = cs.substring(0, dollarPos);
  const newUpToDollar = upToDollar.replace(/\*([0-9a-z]+)/g, (s, a) => {
    const n = func((0, import_ChangesetUtils.parseNum)(a));
    if (n === true) {
      return s;
    } else if (typeof n === "number") {
      return `*${(0, import_ChangesetUtils.numToString)(n)}`;
    } else {
      return "";
    }
  });
  return newUpToDollar + cs.substring(dollarPos);
}, "mapAttribNumbers");
const makeAText = /* @__PURE__ */ __name((text, attribs) => ({
  text,
  attribs: attribs || makeAttribution(text)
}), "makeAText");
const applyToAText = /* @__PURE__ */ __name((cs, atext, pool) => ({
  text: applyToText(cs, atext.text),
  attribs: applyToAttribution(cs, atext.attribs, pool)
}), "applyToAText");
const cloneAText = /* @__PURE__ */ __name((atext) => {
  if (!atext) error("atext is null");
  return {
    text: atext.text,
    attribs: atext.attribs
  };
}, "cloneAText");
const copyAText = /* @__PURE__ */ __name((atext1, atext2) => {
  atext2.text = atext1.text;
  atext2.attribs = atext1.attribs;
}, "copyAText");
const opsFromAText = /* @__PURE__ */ __name(function* (atext) {
  let lastOp = null;
  for (const op of deserializeOps(atext.attribs)) {
    if (lastOp != null) yield lastOp;
    lastOp = op;
  }
  if (lastOp == null) return;
  if (lastOp.lines <= 1) {
    lastOp.lines = 0;
    lastOp.chars--;
  } else {
    const nextToLastNewlineEnd = atext.text.lastIndexOf("\n", atext.text.length - 2) + 1;
    const lastLineLength = atext.text.length - nextToLastNewlineEnd - 1;
    lastOp.lines--;
    lastOp.chars -= lastLineLength + 1;
    yield copyOp(lastOp);
    lastOp.lines = 0;
    lastOp.chars = lastLineLength;
  }
  if (lastOp.chars) yield lastOp;
}, "opsFromAText");
const appendATextToAssembler = /* @__PURE__ */ __name((atext, assem) => {
  import_pad_utils.default.warnDeprecated(
    "Changeset.appendATextToAssembler() is deprecated; use Changeset.opsFromAText() instead"
  );
  for (const op of opsFromAText(atext)) assem.append(op);
}, "appendATextToAssembler");
const prepareForWire = /* @__PURE__ */ __name((cs, pool) => {
  const newPool = new import_AttributePool.default();
  const newCs = moveOpsToNewPool(cs, pool, newPool);
  return {
    translated: newCs,
    pool: newPool
  };
}, "prepareForWire");
const isIdentity = /* @__PURE__ */ __name((cs) => {
  const unpacked = unpack(cs);
  return unpacked.ops === "" && unpacked.oldLen === unpacked.newLen;
}, "isIdentity");
const _attribsAttributeValue = /* @__PURE__ */ __name((attribs, key, pool) => {
  if (!attribs) return "";
  for (const [k, v] of (0, import_attributes.attribsFromString)(attribs, pool)) {
    if (k === key) return v;
  }
  return "";
}, "_attribsAttributeValue");
const opAttributeValue = /* @__PURE__ */ __name((op, key, pool) => {
  import_pad_utils.default.warnDeprecated(
    "Changeset.opAttributeValue() is deprecated; use an AttributeMap instead"
  );
  return _attribsAttributeValue(op.attribs, key, pool);
}, "opAttributeValue");
const attribsAttributeValue = /* @__PURE__ */ __name((attribs, key, pool) => {
  import_pad_utils.default.warnDeprecated(
    "Changeset.attribsAttributeValue() is deprecated; use an AttributeMap instead"
  );
  return _attribsAttributeValue(attribs, key, pool);
}, "attribsAttributeValue");
const makeAttribsString = /* @__PURE__ */ __name((opcode, attribs, pool) => {
  import_pad_utils.default.warnDeprecated(
    "Changeset.makeAttribsString() is deprecated; use AttributeMap.prototype.toString() or attributes.attribsToString() instead"
  );
  if (!attribs || !["=", "+"].includes(opcode)) return "";
  if (typeof attribs === "string") return attribs;
  return new import_AttributeMap.default(pool).update(attribs, opcode === "+").toString();
}, "makeAttribsString");
const subattribution = /* @__PURE__ */ __name((astr, start, optEnd) => {
  const attOps = deserializeOps(astr);
  let attOpsNext = attOps.next();
  const assem = new import_SmartOpAssembler.SmartOpAssembler();
  let attOp = new import_Op.default();
  const csOp = new import_Op.default();
  const doCsOp = /* @__PURE__ */ __name(() => {
    if (!csOp.chars) return;
    while (csOp.opcode && (attOp.opcode || !attOpsNext.done)) {
      if (!attOp.opcode) {
        attOp = attOpsNext.value;
        attOpsNext = attOps.next();
      }
      if (csOp.opcode && attOp.opcode && csOp.chars >= attOp.chars && attOp.lines > 0 && csOp.lines <= 0) {
        csOp.lines++;
      }
      const opOut = slicerZipperFunc(attOp, csOp, null);
      if (opOut.opcode) assem.append(opOut);
    }
  }, "doCsOp");
  csOp.opcode = "-";
  csOp.chars = start;
  doCsOp();
  if (optEnd === void 0) {
    if (attOp.opcode) {
      assem.append(attOp);
    }
    while (!attOpsNext.done) {
      assem.append(attOpsNext.value);
      attOpsNext = attOps.next();
    }
  } else {
    csOp.opcode = "=";
    csOp.chars = optEnd - start;
    doCsOp();
  }
  return assem.toString();
}, "subattribution");
const inverse = /* @__PURE__ */ __name((cs, lines, alines, pool) => {
  const linesGet = /* @__PURE__ */ __name((idx) => {
    if ("get" in lines) {
      return lines.get(idx);
    } else {
      return lines[idx];
    }
  }, "linesGet");
  const alinesGet = /* @__PURE__ */ __name((idx) => {
    if ("get" in alines) {
      return alines.get(idx);
    } else {
      return alines[idx];
    }
  }, "alinesGet");
  let curLine = 0;
  let curChar = 0;
  let curLineOps = null;
  let curLineOpsNext = null;
  let curLineOpsLine;
  let curLineNextOp = new import_Op.default("+");
  const unpacked = unpack(cs);
  const builder = new import_Builder.Builder(unpacked.newLen);
  const consumeAttribRuns = /* @__PURE__ */ __name((numChars, func) => {
    if (!curLineOps || curLineOpsLine !== curLine) {
      curLineOps = deserializeOps(alinesGet(curLine));
      curLineOpsNext = curLineOps.next();
      curLineOpsLine = curLine;
      let indexIntoLine = 0;
      while (!curLineOpsNext.done) {
        curLineNextOp = curLineOpsNext.value;
        curLineOpsNext = curLineOps.next();
        if (indexIntoLine + curLineNextOp.chars >= curChar) {
          curLineNextOp.chars -= curChar - indexIntoLine;
          break;
        }
        indexIntoLine += curLineNextOp.chars;
      }
    }
    while (numChars > 0) {
      if (!curLineNextOp.chars && curLineOpsNext.done) {
        curLine++;
        curChar = 0;
        curLineOpsLine = curLine;
        curLineNextOp.chars = 0;
        curLineOps = deserializeOps(alinesGet(curLine));
        curLineOpsNext = curLineOps.next();
      }
      if (!curLineNextOp.chars) {
        if (curLineOpsNext.done) {
          curLineNextOp = new import_Op.default();
        } else {
          curLineNextOp = curLineOpsNext.value;
          curLineOpsNext = curLineOps.next();
        }
      }
      const charsToUse = Math.min(numChars, curLineNextOp.chars);
      func(charsToUse, curLineNextOp.attribs, charsToUse === curLineNextOp.chars && curLineNextOp.lines > 0);
      numChars -= charsToUse;
      curLineNextOp.chars -= charsToUse;
      curChar += charsToUse;
    }
    if (!curLineNextOp.chars && curLineOpsNext.done) {
      curLine++;
      curChar = 0;
    }
  }, "consumeAttribRuns");
  const skip = /* @__PURE__ */ __name((N, L) => {
    if (L) {
      curLine += L;
      curChar = 0;
    } else if (curLineOps && curLineOpsLine === curLine) {
      consumeAttribRuns(N, () => {
      });
    } else {
      curChar += N;
    }
  }, "skip");
  const nextText = /* @__PURE__ */ __name((numChars) => {
    let len = 0;
    const assem = new import_StringAssembler.StringAssembler();
    const firstString = linesGet(curLine).substring(curChar);
    len += firstString.length;
    assem.append(firstString);
    let lineNum = curLine + 1;
    while (len < numChars) {
      const nextString = linesGet(lineNum);
      len += nextString.length;
      assem.append(nextString);
      lineNum++;
    }
    return assem.toString().substring(0, numChars);
  }, "nextText");
  const cachedStrFunc = /* @__PURE__ */ __name((func) => {
    const cache = {};
    return (s) => {
      if (!cache[s]) {
        cache[s] = func(s);
      }
      return cache[s];
    };
  }, "cachedStrFunc");
  for (const csOp of deserializeOps(unpacked.ops)) {
    if (csOp.opcode === "=") {
      if (csOp.attribs) {
        const attribs = import_AttributeMap.default.fromString(csOp.attribs, pool);
        const undoBackToAttribs = cachedStrFunc((oldAttribsStr) => {
          const oldAttribs = import_AttributeMap.default.fromString(oldAttribsStr, pool);
          const backAttribs = new import_AttributeMap.default(pool);
          for (const [key, value] of attribs) {
            const oldValue = oldAttribs.get(key) || "";
            if (oldValue !== value) backAttribs.set(key, oldValue);
          }
          return backAttribs.toString();
        });
        consumeAttribRuns(csOp.chars, (len, attribs2, endsLine) => {
          builder.keep(len, endsLine ? 1 : 0, undoBackToAttribs(attribs2));
        });
      } else {
        skip(csOp.chars, csOp.lines);
        builder.keep(csOp.chars, csOp.lines);
      }
    } else if (csOp.opcode === "+") {
      builder.remove(csOp.chars, csOp.lines);
    } else if (csOp.opcode === "-") {
      const textBank = nextText(csOp.chars);
      let textBankIndex = 0;
      consumeAttribRuns(csOp.chars, (len, attribs) => {
        builder.insert(textBank.substr(textBankIndex, len), attribs);
        textBankIndex += len;
      });
    }
  }
  return checkRep(builder.toString());
}, "inverse");
const follow = /* @__PURE__ */ __name((cs1, cs2, reverseInsertOrder, pool) => {
  const unpacked1 = unpack(cs1);
  const unpacked2 = unpack(cs2);
  const len1 = unpacked1.oldLen;
  const len2 = unpacked2.oldLen;
  assert(len1 === len2, "mismatched follow - cannot transform cs1 on top of cs2");
  const chars1 = new import_StringIterator.StringIterator(unpacked1.charBank);
  const chars2 = new import_StringIterator.StringIterator(unpacked2.charBank);
  const oldLen2 = unpacked1.newLen;
  let oldPos = 0;
  let newLen2 = 0;
  const hasInsertFirst = attributeTester(["insertorder", "first"], pool);
  const newOps = applyZip(unpacked1.ops, unpacked2.ops, (op1, op2) => {
    const opOut = new import_Op.default();
    if (op1.opcode === "+" || op2.opcode === "+") {
      let whichToDo;
      if (op2.opcode !== "+") {
        whichToDo = 1;
      } else if (op1.opcode !== "+") {
        whichToDo = 2;
      } else {
        const firstChar1 = chars1.peek(1);
        const firstChar2 = chars2.peek(1);
        const insertFirst1 = hasInsertFirst(op1.attribs);
        const insertFirst2 = hasInsertFirst(op2.attribs);
        if (insertFirst1 && !insertFirst2) {
          whichToDo = 1;
        } else if (insertFirst2 && !insertFirst1) {
          whichToDo = 2;
        } else if (firstChar1 === "\n" && firstChar2 !== "\n") {
          whichToDo = 2;
        } else if (firstChar1 !== "\n" && firstChar2 === "\n") {
          whichToDo = 1;
        } else if (reverseInsertOrder) {
          whichToDo = 2;
        } else {
          whichToDo = 1;
        }
      }
      if (whichToDo === 1) {
        chars1.skip(op1.chars);
        opOut.opcode = "=";
        opOut.lines = op1.lines;
        opOut.chars = op1.chars;
        opOut.attribs = "";
        op1.opcode = "";
      } else {
        chars2.skip(op2.chars);
        copyOp(op2, opOut);
        op2.opcode = "";
      }
    } else if (op1.opcode === "-") {
      if (!op2.opcode) {
        op1.opcode = "";
      } else if (op1.chars <= op2.chars) {
        op2.chars -= op1.chars;
        op2.lines -= op1.lines;
        op1.opcode = "";
        if (!op2.chars) {
          op2.opcode = "";
        }
      } else {
        op1.chars -= op2.chars;
        op1.lines -= op2.lines;
        op2.opcode = "";
      }
    } else if (op2.opcode === "-") {
      copyOp(op2, opOut);
      if (!op1.opcode) {
        op2.opcode = "";
      } else if (op2.chars <= op1.chars) {
        op1.chars -= op2.chars;
        op1.lines -= op2.lines;
        op2.opcode = "";
        if (!op1.chars) {
          op1.opcode = "";
        }
      } else {
        opOut.lines = op1.lines;
        opOut.chars = op1.chars;
        op2.lines -= op1.lines;
        op2.chars -= op1.chars;
        op1.opcode = "";
      }
    } else if (!op1.opcode) {
      copyOp(op2, opOut);
      op2.opcode = "";
    } else if (!op2.opcode) {
      op1.opcode = "";
    } else {
      opOut.opcode = "=";
      opOut.attribs = followAttributes(op1.attribs, op2.attribs, pool);
      if (op1.chars <= op2.chars) {
        opOut.chars = op1.chars;
        opOut.lines = op1.lines;
        op2.chars -= op1.chars;
        op2.lines -= op1.lines;
        op1.opcode = "";
        if (!op2.chars) {
          op2.opcode = "";
        }
      } else {
        opOut.chars = op2.chars;
        opOut.lines = op2.lines;
        op1.chars -= op2.chars;
        op1.lines -= op2.lines;
        op2.opcode = "";
      }
    }
    switch (opOut.opcode) {
      case "=":
        oldPos += opOut.chars;
        newLen2 += opOut.chars;
        break;
      case "-":
        oldPos += opOut.chars;
        break;
      case "+":
        newLen2 += opOut.chars;
        break;
    }
    return opOut;
  });
  newLen2 += oldLen2 - oldPos;
  return pack(oldLen2, newLen2, newOps, unpacked2.charBank);
}, "follow");
const followAttributes = /* @__PURE__ */ __name((att1, att2, pool) => {
  if (!att2 || !pool) return "";
  if (!att1) return att2;
  const atts = /* @__PURE__ */ new Map();
  att2.replace(/\*([0-9a-z]+)/g, (_, a) => {
    const [key, val] = pool.getAttrib((0, import_ChangesetUtils.parseNum)(a));
    atts.set(key, val);
    return "";
  });
  att1.replace(/\*([0-9a-z]+)/g, (_, a) => {
    const [key, val] = pool.getAttrib((0, import_ChangesetUtils.parseNum)(a));
    if (atts.has(key) && val <= atts.get(key)) atts.delete(key);
    return "";
  });
  const buf = new import_StringAssembler.StringAssembler();
  for (const att of atts) {
    buf.append("*");
    buf.append((0, import_ChangesetUtils.numToString)(pool.putAttrib(att)));
  }
  return buf.toString();
}, "followAttributes");
const exportedForTestingOnly = {
  TextLinesMutator: import_TextLinesMutator.default,
  followAttributes,
  toSplices
};
