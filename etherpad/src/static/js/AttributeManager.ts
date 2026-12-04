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
var import_AttributeMap = __toESM(require("./AttributeMap"));
var import_Changeset = require("./Changeset");
var import_Builder = require("./Builder");
var import_ChangesetUtils = require("./ChangesetUtils");
var import_attributes = __toESM(require("./attributes"));
var import_underscore = __toESM(require("underscore"));
const lineMarkerAttribute = "lmkr";
const DEFAULT_LINE_ATTRIBUTES = ["author", "lmkr", "insertorder", "start"];
const lineAttributes = [lineMarkerAttribute, "list"];
const AttributeManager = /* @__PURE__ */ __name(function(rep, applyChangesetCallback) {
  this.rep = rep;
  this.applyChangesetCallback = applyChangesetCallback;
  this.author = "";
}, "AttributeManager");
AttributeManager.DEFAULT_LINE_ATTRIBUTES = DEFAULT_LINE_ATTRIBUTES;
AttributeManager.lineAttributes = lineAttributes;
AttributeManager.prototype = import_underscore.default.default(AttributeManager.prototype).extend({
  applyChangeset(changeset) {
    if (!this.applyChangesetCallback) return changeset;
    const cs = changeset.toString();
    if (!(0, import_Changeset.isIdentity)(cs)) {
      this.applyChangesetCallback(cs);
    }
    return changeset;
  },
  /*
    Sets attributes on a range
    @param start [row, col] tuple pointing to the start of the range
    @param end [row, col] tuple pointing to the end of the range
    @param attribs: an array of attributes
  */
  setAttributesOnRange(start, end, attribs) {
    if (start[0] < 0) throw new RangeError("selection start line number is negative");
    if (start[1] < 0) throw new RangeError("selection start column number is negative");
    if (end[0] < 0) throw new RangeError("selection end line number is negative");
    if (end[1] < 0) throw new RangeError("selection end column number is negative");
    if (start[0] > end[0] || start[0] === end[0] && start[1] > end[1]) {
      throw new RangeError("selection ends before it starts");
    }
    let allChangesets;
    for (let row = start[0]; row <= end[0]; row++) {
      const [startCol, endCol] = this._findRowRange(row, start, end);
      const rowChangeset = this._setAttributesOnRangeByLine(row, startCol, endCol, attribs);
      if (allChangesets) {
        allChangesets = (0, import_Changeset.compose)(
          allChangesets.toString(),
          rowChangeset.toString(),
          this.rep.apool
        );
      } else {
        allChangesets = rowChangeset;
      }
    }
    return this.applyChangeset(allChangesets);
  },
  _findRowRange(row, start, end) {
    if (row < start[0] || row > end[0]) throw new RangeError(`line ${row} not in selection`);
    if (row >= this.rep.lines.length()) throw new RangeError(`selected line ${row} does not exist`);
    const lineLength = this.rep.lines.offsetOfIndex(row + 1) - this.rep.lines.offsetOfIndex(row) - 1;
    const markerWidth = this.lineHasMarker(row) ? 1 : 0;
    if (lineLength - markerWidth < 0) throw new Error(`line ${row} has negative length`);
    if (start[1] < 0) throw new RangeError("selection starts at negative column");
    const startCol = Math.max(markerWidth, row === start[0] ? start[1] : 0);
    if (startCol > lineLength) throw new RangeError("selection starts after line end");
    if (end[1] < 0) throw new RangeError("selection ends at negative column");
    const endCol = Math.max(markerWidth, row === end[0] ? end[1] : lineLength);
    if (endCol > lineLength) throw new RangeError("selection ends after line end");
    if (startCol > endCol) throw new RangeError("selection ends before it starts");
    return [startCol, endCol];
  },
  /**
   * Sets attributes on a range, by line
   * @param row the row where range is
   * @param startCol column where range starts
   * @param endCol column where range ends (one past the last selected column)
   * @param attribs an array of attributes
   */
  _setAttributesOnRangeByLine(row, startCol, endCol, attribs) {
    const builder = new import_Builder.Builder(this.rep.lines.totalWidth());
    (0, import_ChangesetUtils.buildKeepToStartOfRange)(this.rep, builder, [row, startCol]);
    (0, import_ChangesetUtils.buildKeepRange)(
      this.rep,
      builder,
      [row, startCol],
      [row, endCol],
      attribs,
      this.rep.apool
    );
    return builder;
  },
  /*
    Returns if the line already has a line marker
    @param lineNum: the number of the line
  */
  lineHasMarker(lineNum) {
    return lineAttributes.find(
      (attribute) => this.getAttributeOnLine(lineNum, attribute) !== ""
    ) !== void 0;
  },
  /*
    Gets a specified attribute on a line
    @param lineNum: the number of the line to set the attribute for
    @param attributeKey: the name of the attribute to get, e.g. list
  */
  getAttributeOnLine(lineNum, attributeName) {
    const aline = this.rep.alines[lineNum];
    if (!aline) return "";
    const [op] = (0, import_Changeset.deserializeOps)(aline);
    if (op == null) return "";
    return import_AttributeMap.default.fromString(op.attribs, this.rep.apool).get(attributeName) || "";
  },
  /*
    Gets all attributes on a line
    @param lineNum: the number of the line to get the attribute for
  */
  getAttributesOnLine(lineNum) {
    const aline = this.rep.alines[lineNum];
    if (!aline) return [];
    const [op] = (0, import_Changeset.deserializeOps)(aline);
    if (op == null) return [];
    return [...import_attributes.default.attribsFromString(op.attribs, this.rep.apool)];
  },
  /*
    Gets a given attribute on a selection
    @param attributeName
    @param prevChar
    returns true or false if an attribute is visible in range
  */
  getAttributeOnSelection(attributeName, prevChar) {
    const rep = this.rep;
    if (!(rep.selStart && rep.selEnd)) return;
    const isNotSelection = rep.selStart[0] === rep.selEnd[0] && rep.selEnd[1] === rep.selStart[1];
    if (isNotSelection) {
      if (prevChar) {
        if (rep.selStart[1] !== 0) {
          rep.selStart[1]--;
        }
      }
    }
    const withIt = new import_AttributeMap.default(rep.apool).set(attributeName, "true").toString();
    const withItRegex = new RegExp(`${withIt.replace(/\*/g, "\\*")}(\\*|$)`);
    const hasIt = /* @__PURE__ */ __name((attribs) => withItRegex.test(attribs), "hasIt");
    const rangeHasAttrib = /* @__PURE__ */ __name((selStart, selEnd) => {
      if (selStart[1] === selEnd[1] && selStart[0] === selEnd[0]) return false;
      if (selStart[0] !== selEnd[0]) {
        let hasAttrib2 = rangeHasAttrib(
          selStart,
          [selStart[0], rep.lines.atIndex(selStart[0]).text.length]
        );
        for (let n = selStart[0] + 1; n < selEnd[0]; n++) {
          hasAttrib2 = hasAttrib2 && rangeHasAttrib([n, 0], [n, rep.lines.atIndex(n).text.length]);
        }
        hasAttrib2 = hasAttrib2 && rangeHasAttrib([selEnd[0], 0], [selEnd[0], selEnd[1]]);
        return hasAttrib2;
      }
      const lineNum = selStart[0];
      const start = selStart[1];
      const end = selEnd[1];
      let hasAttrib = true;
      let indexIntoLine = 0;
      for (const op of (0, import_Changeset.deserializeOps)(rep.alines[lineNum])) {
        const opStartInLine = indexIntoLine;
        const opEndInLine = opStartInLine + op.chars;
        if (!hasIt(op.attribs)) {
          if (!(opEndInLine <= start || opStartInLine >= end)) {
            hasAttrib = false;
            break;
          }
        }
        indexIntoLine = opEndInLine;
      }
      return hasAttrib;
    }, "rangeHasAttrib");
    return rangeHasAttrib(rep.selStart, rep.selEnd);
  },
  /*
    Gets all attributes at a position containing line number and column
    @param lineNumber starting with zero
    @param column starting with zero
    returns a list of attributes in the format
    [ ["key","value"], ["key","value"], ...  ]
  */
  getAttributesOnPosition(lineNumber, column) {
    const aline = this.rep.alines[lineNumber];
    if (!aline) {
      return [];
    }
    let currentPointer = 0;
    for (const currentOperation of (0, import_Changeset.deserializeOps)(aline)) {
      currentPointer += currentOperation.chars;
      if (currentPointer <= column) continue;
      return [...import_attributes.default.attribsFromString(currentOperation.attribs, this.rep.apool)];
    }
    return [];
  },
  /*
    Gets all attributes at caret position
    if the user selected a range, the start of the selection is taken
    returns a list of attributes in the format
    [ ["key","value"], ["key","value"], ...  ]
  */
  getAttributesOnCaret() {
    return this.getAttributesOnPosition(this.rep.selStart[0], this.rep.selStart[1]);
  },
  /*
      Sets a specified attribute on a line
      @param lineNum: the number of the line to set the attribute for
      @param attributeKey: the name of the attribute to set, e.g. list
      @param attributeValue: an optional parameter to pass to the attribute (e.g. indention level)
  
    */
  setAttributeOnLine(lineNum, attributeName, attributeValue) {
    let loc = [0, 0];
    const builder = new import_Builder.Builder(this.rep.lines.totalWidth());
    const hasMarker = this.lineHasMarker(lineNum);
    (0, import_ChangesetUtils.buildKeepRange)(this.rep, builder, loc, loc = [lineNum, 0]);
    if (hasMarker) {
      (0, import_ChangesetUtils.buildKeepRange)(this.rep, builder, loc, loc = [lineNum, 1], [
        [attributeName, attributeValue]
      ], this.rep.apool);
    } else {
      builder.insert("*", [
        ["author", this.author],
        ["insertorder", "first"],
        [lineMarkerAttribute, "1"],
        [attributeName, attributeValue]
      ], this.rep.apool);
    }
    return this.applyChangeset(builder);
  },
  /**
   * Removes a specified attribute on a line
   *  @param lineNum the number of the affected line
   *  @param attributeName the name of the attribute to remove, e.g. list
   *  @param attributeValue if given only attributes with equal value will be removed
   */
  removeAttributeOnLine(lineNum, attributeName, attributeValue) {
    const builder = new import_Builder.Builder(this.rep.lines.totalWidth());
    const hasMarker = this.lineHasMarker(lineNum);
    let found = false;
    const attribs = this.getAttributesOnLine(lineNum).map((attrib) => {
      if (attrib[0] === attributeName && (!attributeValue || attrib[0] === attributeValue)) {
        found = true;
        return [attrib[0], ""];
      } else if (attrib[0] === "author") {
        return [attrib[0], this.author];
      }
      return attrib;
    });
    if (!found) {
      return;
    }
    (0, import_ChangesetUtils.buildKeepToStartOfRange)(this.rep, builder, [lineNum, 0]);
    const countAttribsWithMarker = import_underscore.default.chain(attribs).filter((a) => !!a[1]).map((a) => a[0]).difference(DEFAULT_LINE_ATTRIBUTES).size().value();
    if (hasMarker && !countAttribsWithMarker) {
      (0, import_ChangesetUtils.buildRemoveRange)(this.rep, builder, [lineNum, 0], [lineNum, 1]);
    } else {
      (0, import_ChangesetUtils.buildKeepRange)(
        this.rep,
        builder,
        [lineNum, 0],
        [lineNum, 1],
        attribs,
        this.rep.apool
      );
    }
    return this.applyChangeset(builder);
  },
  /*
     Toggles a line attribute for the specified line number
     If a line attribute with the specified name exists with any value it will be removed
     Otherwise it will be set to the given value
     @param lineNum: the number of the line to toggle the attribute for
     @param attributeKey: the name of the attribute to toggle, e.g. list
     @param attributeValue: the value to pass to the attribute (e.g. indention level)
  */
  toggleAttributeOnLine(lineNum, attributeName, attributeValue) {
    return this.getAttributeOnLine(lineNum, attributeName) ? this.removeAttributeOnLine(lineNum, attributeName) : this.setAttributeOnLine(lineNum, attributeName, attributeValue);
  },
  hasAttributeOnSelectionOrCaretPosition(attributeName) {
    const hasSelection = this.rep.selStart[0] !== this.rep.selEnd[0] || this.rep.selEnd[1] !== this.rep.selStart[1];
    let hasAttrib;
    if (hasSelection) {
      hasAttrib = this.getAttributeOnSelection(attributeName);
    } else {
      const attributesOnCaretPosition = this.getAttributesOnCaret();
      const allAttribs = [].concat(...attributesOnCaretPosition);
      hasAttrib = allAttribs.includes(attributeName);
    }
    return hasAttrib;
  }
});
module.exports = AttributeManager;
