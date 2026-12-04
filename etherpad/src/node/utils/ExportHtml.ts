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
var import_Changeset = require("../../static/js/Changeset");
var import_pad_utils = __toESM(require("../../static/js/pad_utils"));
var import_StringIterator = require("../../static/js/StringIterator");
var import_StringAssembler = require("../../static/js/StringAssembler");
const attributes = require("../../static/js/attributes");
const padManager = require("../db/PadManager");
const _ = require("underscore");
const Security = require("../../static/js/security");
const hooks = require("../../static/js/pluginfw/hooks");
const eejs = require("../eejs");
const _analyzeLine = require("./ExportHelper")._analyzeLine;
const _encodeWhitespace = require("./ExportHelper")._encodeWhitespace;
const getPadHTML = /* @__PURE__ */ __name(async (pad, revNum) => {
  let atext = pad.atext;
  if (revNum !== void 0) {
    atext = await pad.getInternalRevisionAText(revNum);
  }
  return await getHTMLFromAtext(pad, atext);
}, "getPadHTML");
const getHTMLFromAtext = /* @__PURE__ */ __name(async (pad, atext, authorColors) => {
  const apool = pad.apool();
  const textLines = atext.text.slice(0, -1).split("\n");
  const attribLines = (0, import_Changeset.splitAttributionLines)(atext.attribs, atext.text);
  const tags = ["h1", "h2", "strong", "em", "u", "s"];
  const props = ["heading1", "heading2", "bold", "italic", "underline", "strikethrough"];
  await Promise.all([
    // prepare tags stored as ['tag', true] to be exported
    hooks.aCallAll("exportHtmlAdditionalTags", pad).then((newProps) => {
      newProps.forEach((prop) => {
        tags.push(prop);
        props.push(prop);
      });
    }),
    // prepare tags stored as ['tag', 'value'] to be exported. This will generate HTML with tags
    // like <span data-tag="value">
    hooks.aCallAll("exportHtmlAdditionalTagsWithData", pad).then((newProps) => {
      newProps.forEach((prop) => {
        const dataName = String(prop[0]).replace(/[^a-zA-Z0-9_-]/g, "");
        tags.push(`span data-${dataName}="${Security.escapeHTMLAttribute(String(prop[1]))}"`);
        props.push(prop);
      });
    })
  ]);
  const anumMap = {};
  let css = "";
  const stripDotFromAuthorID = /* @__PURE__ */ __name((id) => id.replace(/[^A-Za-z0-9_-]/g, "_"), "stripDotFromAuthorID");
  const isSafeCssColor = /* @__PURE__ */ __name((color) => typeof color === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color), "isSafeCssColor");
  if (authorColors) {
    css += "<style>\n";
    for (const a of Object.keys(apool.numToAttrib)) {
      const attr = apool.numToAttrib[a];
      if (attr[0] === "author" && attr[1] !== "") {
        const propName = `author${stripDotFromAuthorID(attr[1])}`;
        const newLength = props.push(propName);
        anumMap[a] = newLength - 1;
        const color = authorColors[attr[1]];
        if (isSafeCssColor(color)) css += `.${propName} {background-color: ${color}}
`;
      } else if (attr[0] === "removed") {
        const propName = "removed";
        const newLength = props.push(propName);
        anumMap[a] = newLength - 1;
        css += ".removed {text-decoration: line-through; -ms-filter:'progid:DXImageTransform.Microsoft.Alpha(Opacity=80)'; filter: alpha(opacity=80); opacity: 0.8; }\n";
      }
    }
    css += "</style>";
  }
  props.forEach((propName, i) => {
    let attrib = [propName, true];
    if (Array.isArray(propName)) {
      attrib = propName;
    }
    const propTrueNum = apool.putAttrib(attrib, true);
    if (propTrueNum >= 0) {
      anumMap[propTrueNum] = i;
    }
  });
  const getLineHTML = /* @__PURE__ */ __name((text, attribs) => {
    const taker = new import_StringIterator.StringIterator(text);
    const assem = new import_StringAssembler.StringAssembler();
    const openTags = [];
    const getSpanClassFor = /* @__PURE__ */ __name((i) => {
      if (!authorColors) return false;
      const property = props[i];
      if (Array.isArray(property)) {
        return false;
      }
      if (property.substr(0, 6) === "author") {
        return stripDotFromAuthorID(property);
      }
      if (property === "removed") {
        return "removed";
      }
      return false;
    }, "getSpanClassFor");
    const isSpanWithData = /* @__PURE__ */ __name((i) => {
      const property = props[i];
      return Array.isArray(property);
    }, "isSpanWithData");
    const emitOpenTag = /* @__PURE__ */ __name((i) => {
      openTags.unshift(i);
      const spanClass = getSpanClassFor(i);
      if (spanClass) {
        assem.append('<span class="');
        assem.append(spanClass);
        assem.append('">');
      } else {
        assem.append("<");
        assem.append(tags[i]);
        assem.append(">");
      }
    }, "emitOpenTag");
    const emitCloseTag = /* @__PURE__ */ __name((i) => {
      openTags.shift();
      const spanClass = getSpanClassFor(i);
      const spanWithData = isSpanWithData(i);
      if (spanClass || spanWithData) {
        assem.append("</span>");
      } else {
        assem.append("</");
        assem.append(tags[i]);
        assem.append(">");
      }
    }, "emitCloseTag");
    const urls = import_pad_utils.default.findURLs(text);
    let idx = 0;
    const processNextChars = /* @__PURE__ */ __name((numChars) => {
      if (numChars <= 0) {
        return;
      }
      const ops = (0, import_Changeset.deserializeOps)((0, import_Changeset.subattribution)(attribs, idx, idx + numChars));
      idx += numChars;
      for (const o of ops) {
        const usedAttribs = [];
        for (const a of attributes.decodeAttribString(o.attribs)) {
          if (a in anumMap) {
            usedAttribs.push(String(anumMap[a]));
          }
        }
        let outermostTag = -1;
        for (let i = openTags.length - 1; i >= 0; i--) {
          if (usedAttribs.indexOf(openTags[i]) === -1) {
            outermostTag = i;
            break;
          }
        }
        if (outermostTag !== -1) {
          while (outermostTag >= 0) {
            emitCloseTag(openTags[0]);
            outermostTag--;
          }
        }
        for (let i = 0; i < usedAttribs.length; i++) {
          if (openTags.indexOf(usedAttribs[i]) === -1) {
            emitOpenTag(usedAttribs[i]);
          }
        }
        let chars = o.chars;
        if (o.lines) {
          chars--;
        }
        let s = taker.take(chars);
        s = s.replace(String.fromCharCode(12), "");
        assem.append(_encodeWhitespace(Security.escapeHTML(s)));
      }
      while (openTags.length > 0) {
        emitCloseTag(openTags[0]);
      }
    }, "processNextChars");
    if (urls) {
      urls.forEach((urlData) => {
        const startIndex = urlData[0];
        const url = urlData[1];
        const urlLength = url.length;
        processNextChars(startIndex - idx);
        assem.append(`<a href="${Security.escapeHTMLAttribute(url)}" rel="noreferrer noopener">`);
        processNextChars(urlLength);
        assem.append("</a>");
      });
    }
    processNextChars(text.length - idx);
    return _processSpaces(assem.toString());
  }, "getLineHTML");
  const pieces = [css];
  let openLists = [];
  const olItemCounts = {};
  for (let i = 0; i < textLines.length; i++) {
    let context;
    const line = _analyzeLine(textLines[i], attribLines[i], apool);
    const lineContent = getLineHTML(line.text, line.aline);
    if (line.listLevel) {
      context = {
        line,
        lineContent,
        apool,
        attribLine: attribLines[i],
        text: textLines[i],
        padId: pad.id
      };
      let prevLine = null;
      let nextLine = null;
      if (i > 0) {
        prevLine = _analyzeLine(textLines[i - 1], attribLines[i - 1], apool);
      }
      if (i < textLines.length) {
        nextLine = _analyzeLine(textLines[i + 1], attribLines[i + 1], apool);
      }
      await hooks.aCallAll("getLineHTMLForExport", context);
      if (!prevLine || prevLine.listLevel !== line.listLevel || line.listTypeName !== prevLine.listTypeName) {
        const exists = _.find(openLists, (item) => item.level === line.listLevel && item.type === line.listTypeName);
        if (!exists) {
          let prevLevel = 0;
          if (prevLine && prevLine.listLevel) {
            prevLevel = prevLine.listLevel;
          }
          if (prevLine && line.listTypeName !== prevLine.listTypeName) {
            prevLevel = 0;
          }
          for (let diff = prevLevel; diff < line.listLevel; diff++) {
            openLists.push({ level: diff, type: line.listTypeName });
            const prevPiece = pieces[pieces.length - 1];
            if (prevPiece.indexOf("<ul") === 0 || prevPiece.indexOf("<ol") === 0 || prevPiece.indexOf("</li>") === 0) {
              if (nextLine.listTypeName === "number" && nextLine.text === "") {
              } else {
                pieces.push("<li>");
              }
            }
            if (line.listTypeName === "number") {
              if (olItemCounts[line.listLevel] != null && olItemCounts[line.listLevel] > 0) {
                const startNum = olItemCounts[line.listLevel] + 1;
                pieces.push(`<ol start="${startNum}" class="${line.listTypeName}">`);
              } else if (olItemCounts[line.listLevel] != null) {
                pieces.push(`<ol class="${line.listTypeName}">`);
              } else {
                const explicitStart = Number(line.start);
                if (Number.isFinite(explicitStart) && explicitStart > 0) {
                  pieces.push(`<ol start="${explicitStart}" class="${line.listTypeName}">`);
                  olItemCounts[line.listLevel] = explicitStart - 1;
                } else {
                  pieces.push(`<ol class="${line.listTypeName}">`);
                }
              }
            } else if (line.listTypeName === "indent") {
              pieces.push(`<ul class="${line.listTypeName}" style="list-style-type: none;">`);
            } else {
              pieces.push(`<ul class="${line.listTypeName}">`);
            }
          }
        }
      }
      if (context.lineContent) {
        pieces.push("<li>", context.lineContent);
        if (line.listTypeName === "number") {
          if (!olItemCounts[line.listLevel]) {
            olItemCounts[line.listLevel] = 1;
          } else {
            olItemCounts[line.listLevel]++;
          }
        }
      }
      if (nextLine && nextLine.listLevel === line.listLevel && line.listTypeName === nextLine.listTypeName) {
        if (context.lineContent) {
          if (nextLine.listTypeName === "number" && nextLine.text === "") {
          } else {
            pieces.push("</li>");
          }
        }
      }
      if (!nextLine || !nextLine.listLevel || nextLine.listLevel < line.listLevel || line.listTypeName !== nextLine.listTypeName) {
        let nextLevel = 0;
        if (nextLine && nextLine.listLevel) {
          nextLevel = nextLine.listLevel;
        }
        const actualNextLevel = nextLine && nextLine.listLevel ? nextLine.listLevel : 0;
        if (nextLine && line.listTypeName !== nextLine.listTypeName) {
          nextLevel = 0;
        }
        for (let diff = nextLevel; diff < line.listLevel; diff++) {
          openLists = openLists.filter((el) => el.level !== diff && el.type !== line.listTypeName);
          if (line.listTypeName === "number" && diff + 1 > actualNextLevel) {
            olItemCounts[diff + 1] = 0;
          }
          if (pieces[pieces.length - 1].indexOf("</ul") === 0 || pieces[pieces.length - 1].indexOf("</ol") === 0) {
            pieces.push("</li>");
          }
          if (line.listTypeName === "number") {
            pieces.push("</ol>");
          } else {
            pieces.push("</ul>");
          }
        }
      }
    } else {
      for (const key of Object.keys(olItemCounts)) {
        delete olItemCounts[key];
      }
      context = {
        line,
        lineContent,
        apool,
        attribLine: attribLines[i],
        text: textLines[i],
        padId: pad.id
      };
      await hooks.aCallAll("getLineHTMLForExport", context);
      pieces.push(context.lineContent, "<br>");
    }
  }
  return pieces.join("");
}, "getHTMLFromAtext");
exports.getPadHTMLDocument = async (padId, revNum, readOnlyId) => {
  const pad = await padManager.getPad(padId);
  let stylesForExportCSS = "";
  const stylesForExport = await hooks.aCallAll("stylesForExport", padId);
  stylesForExport.forEach((css) => {
    stylesForExportCSS += css;
  });
  let html = await getPadHTML(pad, revNum);
  for (const hookHtml of await hooks.aCallAll("exportHTMLAdditionalContent", { padId })) {
    html += hookHtml;
  }
  return eejs.require("ep_etherpad-lite/templates/export_html.html", {
    body: html,
    padId: Security.escapeHTML(readOnlyId || padId),
    extraCSS: stylesForExportCSS,
    proxyPath: ""
  });
};
const _processSpaces = /* @__PURE__ */ __name((s) => {
  const doesWrap = true;
  if (s.indexOf("<") < 0 && !doesWrap) {
    return s.replace(/[ \u00a0]/g, "&nbsp;");
  }
  const parts = [];
  s.replace(/<[^>]*>?|[ \u00a0]|[^ \u00a0<]+/g, (m) => {
    parts.push(m);
    return m;
  });
  if (doesWrap) {
    let endOfLine = true;
    let beforeSpace = false;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p === " ") {
        if (endOfLine || beforeSpace) parts[i] = "&nbsp;";
        endOfLine = false;
        beforeSpace = true;
      } else if (p.charAt(0) !== "<") {
        endOfLine = false;
        beforeSpace = false;
      }
    }
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p === " ") {
        parts[i] = "&nbsp;";
        break;
      } else if (p.charAt(0) !== "<") {
        break;
      }
    }
  } else {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p === " ") {
        parts[i] = "&nbsp;";
      }
    }
  }
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === "\xA0") parts[i] = "&nbsp;";
  }
  return parts.join("");
}, "_processSpaces");
exports.getPadHTML = getPadHTML;
exports.getHTMLFromAtext = getHTMLFromAtext;
