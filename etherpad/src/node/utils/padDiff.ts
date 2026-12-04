"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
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
var import_AttributeMap = __toESM(require("../../static/js/AttributeMap"));
var import_Changeset = require("../../static/js/Changeset");
var import_Builder = require("../../static/js/Builder");
var import_OpAssembler = require("../../static/js/OpAssembler");
var import_ChangesetUtils = require("../../static/js/ChangesetUtils");
var import_Op = __toESM(require("../../static/js/Op"));
var import_StringAssembler = require("../../static/js/StringAssembler");
const attributes = require("../../static/js/attributes");
const exportHtml = require("./ExportHtml");
class PadDiff {
  static {
    __name(this, "PadDiff");
  }
  _pad;
  _fromRev;
  _toRev;
  _html;
  _authors;
  constructor(pad, fromRev, toRev) {
    if (!pad || !pad.id || !pad.atext || !pad.pool) {
      throw new Error("Invalid pad");
    }
    const range = pad.getValidRevisionRange(fromRev, toRev);
    if (!range) throw new Error(`Invalid revision range. startRev: ${fromRev} endRev: ${toRev}`);
    this._pad = pad;
    this._fromRev = range.startRev;
    this._toRev = range.endRev;
    this._html = null;
    this._authors = [];
  }
  _isClearAuthorship(changeset) {
    const unpacked = (0, import_Changeset.unpack)(changeset);
    if (unpacked.charBank !== "") {
      return false;
    }
    if (unpacked.oldLen !== unpacked.newLen) {
      return false;
    }
    const [clearOperator, anotherOp] = (0, import_Changeset.deserializeOps)(unpacked.ops);
    if (anotherOp != null) return false;
    if (clearOperator.opcode !== "=") {
      return false;
    }
    if (clearOperator.chars !== unpacked.oldLen - 1 && clearOperator.chars !== unpacked.oldLen) {
      return false;
    }
    const [appliedAttribute, anotherAttribute] = attributes.attribsFromString(clearOperator.attribs, this._pad.pool);
    if (appliedAttribute == null || anotherAttribute != null) return false;
    if (appliedAttribute[0] !== "author" || appliedAttribute[1] !== "") {
      return false;
    }
    return true;
  }
  async _createClearAuthorship(rev) {
    const atext = await this._pad.getInternalRevisionAText(rev);
    const builder = new import_Builder.Builder(atext.text.length);
    builder.keepText(atext.text, [["author", ""]], this._pad.pool);
    const changeset = builder.toString();
    return changeset;
  }
  async _createClearStartAtext(rev) {
    const atext = await this._pad.getInternalRevisionAText(rev);
    const changeset = await this._createClearAuthorship(rev);
    const newAText = (0, import_Changeset.applyToAText)(changeset, atext, this._pad.pool);
    return newAText;
  }
  async _getChangesetsInBulk(startRev, count) {
    const revisions = [];
    for (let i = startRev; i < startRev + count && i <= this._pad.head; i++) {
      revisions.push(i);
    }
    const changesets = [];
    const authors = [];
    await Promise.all(revisions.map((rev) => this._pad.getRevision(rev).then((revision) => {
      const arrayNum = rev - startRev;
      changesets[arrayNum] = revision.changeset;
      authors[arrayNum] = revision.meta.author;
    })));
    return { changesets, authors };
  }
  _addAuthors(authors) {
    authors.forEach((author) => {
      if (this._authors.indexOf(author) === -1) {
        this._authors.push(author);
      }
    });
  }
  async _createDiffAtext() {
    const bulkSize = 100;
    let atext = await this._createClearStartAtext(this._fromRev);
    let superChangeset = null;
    for (let rev = this._fromRev + 1; rev <= this._toRev; rev += bulkSize) {
      const { changesets, authors } = await this._getChangesetsInBulk(rev, bulkSize);
      const addedAuthors = [];
      for (let i = 0; i < changesets.length && rev + i <= this._toRev; ++i) {
        let changeset = changesets[i];
        if (this._isClearAuthorship(changeset)) {
          continue;
        }
        changeset = this._extendChangesetWithAuthor(changeset, authors[i], this._pad.pool);
        addedAuthors.push(authors[i]);
        if (superChangeset == null) {
          superChangeset = changeset;
        } else {
          superChangeset = (0, import_Changeset.compose)(superChangeset, changeset, this._pad.pool);
        }
      }
      this._addAuthors(addedAuthors);
    }
    if (superChangeset) {
      const deletionChangeset = this._createDeletionChangeset(superChangeset, atext, this._pad.pool);
      atext = (0, import_Changeset.applyToAText)(superChangeset, atext, this._pad.pool);
      atext = (0, import_Changeset.applyToAText)(deletionChangeset, atext, this._pad.pool);
    }
    return atext;
  }
  async getHtml() {
    if (this._html != null) {
      return this._html;
    }
    const atext = await this._createDiffAtext();
    const authorColors = await this._pad.getAllAuthorColors();
    this._html = await exportHtml.getHTMLFromAtext(this._pad, atext, authorColors);
    return this._html;
  }
  async getAuthors() {
    if (this._html == null) {
      await this.getHtml();
    }
    return this._authors;
  }
  _extendChangesetWithAuthor(changeset, author, apool) {
    const unpacked = (0, import_Changeset.unpack)(changeset);
    const assem = new import_OpAssembler.OpAssembler();
    const authorAttrib = apool.putAttrib(["author", author || ""]);
    const deletedAttrib = apool.putAttrib(["removed", true]);
    const attribs = `*${(0, import_ChangesetUtils.numToString)(authorAttrib)}*${(0, import_ChangesetUtils.numToString)(deletedAttrib)}`;
    for (const operator of (0, import_Changeset.deserializeOps)(unpacked.ops)) {
      if (operator.opcode === "-") {
        operator.attribs = attribs;
      } else if (operator.opcode === "=" && operator.attribs) {
        operator.attribs += `*${(0, import_ChangesetUtils.numToString)(authorAttrib)}`;
      }
      assem.append(operator);
    }
    return (0, import_Changeset.pack)(unpacked.oldLen, unpacked.newLen, assem.toString(), unpacked.charBank);
  }
  _createDeletionChangeset(cs, startAText, apool) {
    const lines = (0, import_Changeset.splitTextLines)(startAText.text);
    const alines = (0, import_Changeset.splitAttributionLines)(startAText.attribs, startAText.text);
    const linesGet = /* @__PURE__ */ __name((idx) => {
      if (lines.get) {
        return lines.get(idx);
      } else {
        return lines[idx];
      }
    }, "linesGet");
    const aLinesGet = /* @__PURE__ */ __name((idx) => {
      if (alines.get) {
        return alines.get(idx);
      } else {
        return alines[idx];
      }
    }, "aLinesGet");
    let curLine = 0;
    let curChar = 0;
    let curLineOps = null;
    let curLineOpsNext = null;
    let curLineOpsLine;
    let curLineNextOp = new import_Op.default("+");
    const unpacked = (0, import_Changeset.unpack)(cs);
    const builder = new import_Builder.Builder(unpacked.newLen);
    const consumeAttribRuns = /* @__PURE__ */ __name((numChars, func) => {
      if (!curLineOps || curLineOpsLine !== curLine) {
        curLineOps = (0, import_Changeset.deserializeOps)(aLinesGet(curLine));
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
          curLineOps = (0, import_Changeset.deserializeOps)(aLinesGet(curLine));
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
        func(
          charsToUse,
          curLineNextOp.attribs,
          charsToUse === curLineNextOp.chars && curLineNextOp.lines > 0
        );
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
    for (const csOp of (0, import_Changeset.deserializeOps)(unpacked.ops)) {
      if (csOp.opcode === "=") {
        const textBank = nextText(csOp.chars);
        if (csOp.attribs && textBank !== "*") {
          const attribs = import_AttributeMap.default.fromString(csOp.attribs, apool);
          const undoBackToAttribs = cachedStrFunc((oldAttribsStr) => {
            const oldAttribs = import_AttributeMap.default.fromString(oldAttribsStr, apool);
            const backAttribs = new import_AttributeMap.default(apool).set("author", "").set("removed", "true");
            for (const [key, value] of attribs) {
              const oldValue = oldAttribs.get(key);
              if (oldValue !== value) backAttribs.set(key, oldValue);
            }
            return backAttribs.toString();
          });
          let textLeftToProcess = textBank;
          while (textLeftToProcess.length > 0) {
            let lengthToProcess = textLeftToProcess.indexOf("\n");
            let lineBreak = false;
            switch (lengthToProcess) {
              case -1:
                lengthToProcess = textLeftToProcess.length;
                break;
              case 0:
                lineBreak = true;
                lengthToProcess = 1;
                break;
            }
            const processText = textLeftToProcess.substr(0, lengthToProcess);
            textLeftToProcess = textLeftToProcess.substr(lengthToProcess);
            if (lineBreak) {
              builder.keep(1, 1);
              consumeAttribRuns(1, () => {
              });
            } else {
              let textBankIndex = 0;
              consumeAttribRuns(lengthToProcess, (len, attribs2, endsLine) => {
                const oldAttribs = undoBackToAttribs(attribs2);
                builder.insert(processText.substr(textBankIndex, len), oldAttribs);
                textBankIndex += len;
              });
              builder.keep(lengthToProcess, 0);
            }
          }
        } else {
          skip(csOp.chars, csOp.lines);
          builder.keep(csOp.chars, csOp.lines);
        }
      } else if (csOp.opcode === "+") {
        builder.keep(csOp.chars, csOp.lines);
      } else if (csOp.opcode === "-") {
        const textBank = nextText(csOp.chars);
        let textBankIndex = 0;
        consumeAttribRuns(csOp.chars, (len, attribs, endsLine) => {
          builder.insert(textBank.substr(textBankIndex, len), attribs + csOp.attribs);
          textBankIndex += len;
        });
      }
    }
    return (0, import_Changeset.checkRep)(builder.toString());
  }
}
module.exports = PadDiff;
