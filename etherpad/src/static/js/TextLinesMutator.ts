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
var TextLinesMutator_exports = {};
__export(TextLinesMutator_exports, {
  default: () => TextLinesMutator_default
});
module.exports = __toCommonJS(TextLinesMutator_exports);
var import_Changeset = require("./Changeset");
class TextLinesMutator {
  static {
    __name(this, "TextLinesMutator");
  }
  _lines;
  // Args for a future this._lines.splice(): [index, deleteCount, ...linesToInsert].
  // Indexing past the two leading numbers yields `string | number` to the compiler even though
  // elements from index 2 on are always strings, hence the `as string` casts below.
  _curSplice;
  _inSplice;
  _curLine;
  _curCol;
  /**
   * @param {(string[]|StringArrayLike)} lines - Lines to mutate (in place).
   */
  constructor(lines) {
    this._lines = lines;
    this._curSplice = [0, 0];
    this._inSplice = false;
    this._curLine = 0;
    this._curCol = 0;
  }
  /**
   * Get a line from `lines` at given index.
   *
   * @param {number} idx - an index
   * @returns {string}
   */
  _linesGet(idx) {
    if ("get" in this._lines) {
      return this._lines.get(idx);
    } else {
      return this._lines[idx];
    }
  }
  /**
   * Return a slice from `lines`.
   *
   * @param {number} start - the start index
   * @param {number} end - the end index
   * @returns {string[]}
   */
  _linesSlice(start, end) {
    if (this._lines.slice) {
      return this._lines.slice(start, end);
    } else {
      return [];
    }
  }
  /**
   * Return the length of `lines`.
   *
   * @returns {number}
   */
  _linesLength() {
    if (typeof this._lines.length === "number") {
      return this._lines.length;
    } else {
      return this._lines.length();
    }
  }
  /**
   * Starts a new splice.
   */
  _enterSplice() {
    this._curSplice[0] = this._curLine;
    this._curSplice[1] = 0;
    if (this._curCol > 0) this._putCurLineInSplice();
    this._inSplice = true;
  }
  /**
   * Changes the lines array according to the values in curSplice and resets curSplice. Called via
   * close or TODO(doc).
   */
  _leaveSplice() {
    this._lines.splice(...this._curSplice);
    this._curSplice.length = 2;
    this._curSplice[0] = this._curSplice[1] = 0;
    this._inSplice = false;
  }
  /**
   * Indicates if curLine is already in the splice. This is necessary because the last element in
   * curSplice is curLine when this line is currently worked on (e.g. when skipping or inserting).
   *
   * @returns {boolean} true if curLine is in splice
   */
  _isCurLineInSplice() {
    return this._curLine - this._curSplice[0] < this._curSplice.length - 2;
  }
  /**
   * Incorporates current line into the splice and marks its old position to be deleted.
   *
   * @returns {number} the index of the added line in curSplice
   */
  _putCurLineInSplice() {
    if (!this._isCurLineInSplice()) {
      this._curSplice.push(this._linesGet(this._curSplice[0] + this._curSplice[1]));
      this._curSplice[1]++;
    }
    return 2 + this._curLine - this._curSplice[0];
  }
  /**
   * It will skip some newlines by putting them into the splice.
   *
   * @param {number} L -
   * @param {boolean} includeInSplice - Indicates that attributes are present.
   */
  skipLines(L, includeInSplice) {
    if (!L) return;
    if (includeInSplice) {
      if (!this._inSplice) this._enterSplice();
      for (let i = 0; i < L; i++) {
        this._curCol = 0;
        this._putCurLineInSplice();
        this._curLine++;
      }
    } else {
      if (this._inSplice) {
        if (L > 1) {
          this._leaveSplice();
        } else {
          this._putCurLineInSplice();
        }
      }
      this._curLine += L;
      this._curCol = 0;
    }
  }
  /**
   * Skip some characters. Can contain newlines.
   *
   * @param {number} N - number of characters to skip
   * @param {number} L - number of newlines to skip
   * @param {boolean} includeInSplice - indicates if attributes are present
   */
  skip(N, L, includeInSplice) {
    if (!N) return;
    if (L) {
      this.skipLines(L, includeInSplice);
    } else {
      if (includeInSplice && !this._inSplice) this._enterSplice();
      if (this._inSplice) {
        this._putCurLineInSplice();
      }
      this._curCol += N;
    }
  }
  /**
   * Remove whole lines from lines array.
   *
   * @param {number} L - number of lines to remove
   * @returns {string}
   */
  removeLines(L) {
    if (!L) return "";
    if (!this._inSplice) this._enterSplice();
    const nextKLinesText = /* @__PURE__ */ __name((k) => {
      const m = this._curSplice[0] + this._curSplice[1];
      return this._linesSlice(m, m + k).join("");
    }, "nextKLinesText");
    let removed = "";
    if (this._isCurLineInSplice()) {
      if (this._curCol === 0) {
        removed = this._curSplice[this._curSplice.length - 1];
        this._curSplice.length--;
        removed += nextKLinesText(L - 1);
        this._curSplice[1] += L - 1;
      } else {
        removed = nextKLinesText(L - 1);
        this._curSplice[1] += L - 1;
        const sline = this._curSplice.length - 1;
        removed = this._curSplice[sline].substring(this._curCol) + removed;
        this._curSplice[sline] = this._curSplice[sline].substring(0, this._curCol) + this._linesGet(this._curSplice[0] + this._curSplice[1]);
        this._curSplice[1] += 1;
      }
    } else {
      removed = nextKLinesText(L);
      this._curSplice[1] += L;
    }
    return removed;
  }
  /**
   * Remove text from lines array.
   *
   * @param {number} N - characters to delete
   * @param {number} L - lines to delete
   * @returns {string}
   */
  remove(N, L) {
    if (!N) return "";
    if (L) return this.removeLines(L);
    if (!this._inSplice) this._enterSplice();
    const sline = this._putCurLineInSplice();
    const line = this._curSplice[sline];
    const removed = line.substring(this._curCol, this._curCol + N);
    this._curSplice[sline] = line.substring(0, this._curCol) + line.substring(this._curCol + N);
    return removed;
  }
  /**
   * Inserts text into lines array.
   *
   * @param {string} text - the text to insert
   * @param {number} L - number of newlines in text
   */
  insert(text, L) {
    if (!text) return;
    if (!this._inSplice) this._enterSplice();
    if (L) {
      const newLines = (0, import_Changeset.splitTextLines)(text) ?? [];
      if (this._isCurLineInSplice()) {
        const sline = this._curSplice.length - 1;
        const theLine = this._curSplice[sline];
        const lineCol = this._curCol;
        this._curSplice[sline] = theLine.substring(0, lineCol) + newLines[0];
        this._curLine++;
        newLines.splice(0, 1);
        this._curSplice.push(...newLines);
        this._curLine += newLines.length;
        this._curSplice.push(theLine.substring(lineCol));
        this._curCol = 0;
      } else {
        this._curSplice.push(...newLines);
        this._curLine += newLines.length;
      }
    } else {
      const sline = this._putCurLineInSplice();
      if (!this._curSplice[sline]) {
        const err = new Error(
          `curSplice[sline] not populated, actual curSplice contents is ${JSON.stringify(this._curSplice)}. Possibly related to https://github.com/ether/etherpad-lite/issues/2802`
        );
        console.error(err.stack || err.toString());
      }
      const line = this._curSplice[sline];
      this._curSplice[sline] = line.substring(0, this._curCol) + text + line.substring(this._curCol);
      this._curCol += text.length;
    }
  }
  /**
   * Checks if curLine (the line we are in when curSplice is applied) is the last line in `lines`.
   *
   * @returns {boolean} indicates if there are lines left
   */
  hasMore() {
    let docLines = this._linesLength();
    if (this._inSplice) {
      docLines += this._curSplice.length - 2 - this._curSplice[1];
    }
    return this._curLine < docLines;
  }
  /**
   * Closes the splice
   */
  close() {
    if (this._inSplice) this._leaveSplice();
  }
}
var TextLinesMutator_default = TextLinesMutator;
