"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var import_Changeset = require("../../static/js/Changeset");
var import_StringIterator = require("../../static/js/StringIterator");
var import_StringAssembler = require("../../static/js/StringAssembler");
const attributes = require("../../static/js/attributes");
const padManager = require("../db/PadManager");
const _analyzeLine = require("./ExportHelper")._analyzeLine;
const getPadTXT = /* @__PURE__ */ __name(async (pad, revNum) => {
  let atext = pad.atext;
  if (revNum !== void 0) {
    atext = await pad.getInternalRevisionAText(revNum);
  }
  return getTXTFromAtext(pad, atext);
}, "getPadTXT");
const getTXTFromAtext = /* @__PURE__ */ __name((pad, atext, authorColors) => {
  const apool = pad.apool();
  const textLines = atext.text.slice(0, -1).split("\n");
  const attribLines = (0, import_Changeset.splitAttributionLines)(atext.attribs, atext.text);
  const props = ["heading1", "heading2", "bold", "italic", "underline", "strikethrough"];
  const anumMap = {};
  const css = "";
  props.forEach((propName, i) => {
    const propTrueNum = apool.putAttrib([propName, true], true);
    if (propTrueNum >= 0) {
      anumMap[propTrueNum] = i;
    }
  });
  const getLineTXT = /* @__PURE__ */ __name((text, attribs) => {
    const propVals = [false, false, false];
    const ENTER = 1;
    const STAY = 2;
    const LEAVE = 0;
    const taker = new import_StringIterator.StringIterator(text);
    const assem = new import_StringAssembler.StringAssembler();
    let idx = 0;
    const processNextChars = /* @__PURE__ */ __name((numChars) => {
      if (numChars <= 0) {
        return;
      }
      const ops = (0, import_Changeset.deserializeOps)((0, import_Changeset.subattribution)(attribs, idx, idx + numChars));
      idx += numChars;
      for (const o of ops) {
        let propChanged = false;
        for (const a of attributes.decodeAttribString(o.attribs)) {
          if (a in anumMap) {
            const i = anumMap[a];
            if (!propVals[i]) {
              propVals[i] = ENTER;
              propChanged = true;
            } else {
              propVals[i] = STAY;
            }
          }
        }
        for (let i = 0; i < propVals.length; i++) {
          if (propVals[i] === true) {
            propVals[i] = LEAVE;
            propChanged = true;
          } else if (propVals[i] === STAY) {
            propVals[i] = true;
          }
        }
        if (propChanged) {
          let left = false;
          for (let i = 0; i < propVals.length; i++) {
            const v = propVals[i];
            if (!left) {
              if (v === LEAVE) {
                left = true;
              }
            } else if (v === true) {
              propVals[i] = STAY;
            }
          }
          const tags2close2 = [];
          for (let i = propVals.length - 1; i >= 0; i--) {
            if (propVals[i] === LEAVE) {
              tags2close2.push(i);
              propVals[i] = false;
            } else if (propVals[i] === STAY) {
              tags2close2.push(i);
            }
          }
          for (let i = 0; i < propVals.length; i++) {
            if (propVals[i] === ENTER || propVals[i] === STAY) {
              propVals[i] = true;
            }
          }
        }
        let chars = o.chars;
        if (o.lines) {
          chars--;
        }
        const s = taker.take(chars);
        assem.append(s);
      }
      const tags2close = [];
      for (let i = propVals.length - 1; i >= 0; i--) {
        if (propVals[i]) {
          tags2close.push(i);
          propVals[i] = false;
        }
      }
    }, "processNextChars");
    processNextChars(text.length - idx);
    return assem.toString();
  }, "getLineTXT");
  const pieces = [css];
  const listNumbers = {};
  let prevListLevel;
  for (let i = 0; i < textLines.length; i++) {
    const line = _analyzeLine(textLines[i], attribLines[i], apool);
    let lineContent = getLineTXT(line.text, line.aline);
    if (line.listTypeName === "bullet") {
      lineContent = `* ${lineContent}`;
    }
    if (line.listTypeName !== "number") {
      for (const key of Object.keys(listNumbers)) {
        delete listNumbers[key];
      }
    }
    if (line.listLevel > 0) {
      for (let j = line.listLevel - 1; j >= 0; j--) {
        pieces.push("	");
        if (!listNumbers[line.listLevel]) {
          listNumbers[line.listLevel] = 0;
        }
      }
      if (line.listTypeName === "number") {
        if (line.listLevel < prevListLevel) {
          delete listNumbers[prevListLevel];
        }
        listNumbers[line.listLevel]++;
        if (line.listLevel > 1) {
          let x = 1;
          while (x <= line.listLevel - 1) {
            if (!listNumbers[x]) listNumbers[x] = 0;
            pieces.push(`${listNumbers[x]}.`);
            x++;
          }
        }
        pieces.push(`${listNumbers[line.listLevel]}. `);
        prevListLevel = line.listLevel;
      }
      pieces.push(lineContent, "\n");
    } else {
      pieces.push(lineContent, "\n");
    }
  }
  return pieces.join("");
}, "getTXTFromAtext");
exports.getTXTFromAtext = getTXTFromAtext;
exports.getPadTXTDocument = async (padId, revNum) => {
  const pad = await padManager.getPad(padId);
  return getPadTXT(pad, revNum);
};
