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
var ExportSanitizeHtml_exports = {};
__export(ExportSanitizeHtml_exports, {
  applyMonospaceToCode: () => applyMonospaceToCode,
  collapseRedundantBrAfterBlocks: () => collapseRedundantBrAfterBlocks,
  dropEmptyBlocks: () => dropEmptyBlocks,
  extractBody: () => extractBody,
  sanitizeExportHtml: () => sanitizeExportHtml,
  separateAdjacentHeadingBlocks: () => separateAdjacentHeadingBlocks,
  stripRemoteImages: () => stripRemoteImages,
  wrapLooseLines: () => wrapLooseLines
});
module.exports = __toCommonJS(ExportSanitizeHtml_exports);
var import_htmlparser2 = require("htmlparser2");
var import_entities = require("entities");
const BODY_RE = /<body[^>]*>([\s\S]*?)<\/body>/i;
const extractBody = /* @__PURE__ */ __name((html) => {
  const m = BODY_RE.exec(html);
  if (!m) return html;
  return m[1].replace(/^[\s ]+/, "").replace(/[\s ]+$/, "");
}, "extractBody");
const REDUNDANT_BR_RE = /(<\/(?:p|h[1-6]|div|pre|blockquote|code|ul|ol|li|table|tr|td|th)>)\s*<br\s*\/?>/gi;
const collapseRedundantBrAfterBlocks = /* @__PURE__ */ __name((html) => html.replace(REDUNDANT_BR_RE, "$1"), "collapseRedundantBrAfterBlocks");
const ADJACENT_HEADING_BLOCKS_RE = /(<\/(?:h[1-6]|code)>)(\s*<(?:h[1-6]|code|p|pre|div|blockquote|ul|ol)\b)/gi;
const separateAdjacentHeadingBlocks = /* @__PURE__ */ __name((html) => html.replace(ADJACENT_HEADING_BLOCKS_RE, "$1<br>$2"), "separateAdjacentHeadingBlocks");
const MONO_TAGS_RE = /<(code|tt|kbd|samp|pre)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
const ANCHOR_RE = /<a\b[^>]*>[\s\S]*?<\/a>/gi;
const STYLE_ATTR_RE = /\bstyle\s*=\s*(['"])([^'"]*)\1/i;
const COURIER_OPEN = `<span style="font-family:'Courier New', monospace">`;
const COURIER_CLOSE = "</span>";
const wrapNonAnchorSegments = /* @__PURE__ */ __name((content) => {
  let out = "";
  let lastIndex = 0;
  let m;
  ANCHOR_RE.lastIndex = 0;
  while ((m = ANCHOR_RE.exec(content)) !== null) {
    const before = content.slice(lastIndex, m.index);
    if (before) out += `${COURIER_OPEN}${before}${COURIER_CLOSE}`;
    out += m[0];
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < content.length) {
    const after = content.slice(lastIndex);
    if (after) out += `${COURIER_OPEN}${after}${COURIER_CLOSE}`;
  }
  return out || `${COURIER_OPEN}${content}${COURIER_CLOSE}`;
}, "wrapNonAnchorSegments");
const applyMonospaceToCode = /* @__PURE__ */ __name((html) => html.replace(MONO_TAGS_RE, (_, tag, attrs, content) => {
  const styled = wrapNonAnchorSegments(content);
  const styleMatch = STYLE_ATTR_RE.exec(attrs);
  if (tag.toLowerCase() === "pre" || styleMatch) {
    const styleAttr = styleMatch ? ` style="${styleMatch[2]}"` : "";
    return `<p${styleAttr}>${styled}</p>`;
  }
  return styled;
}), "applyMonospaceToCode");
const EMPTY_BLOCK_RE = /<(h[1-6]|code|pre|div|blockquote)\b[^>]*>\s*<\/\1>/gi;
const dropEmptyBlocks = /* @__PURE__ */ __name((html) => {
  let prev;
  let cur = html;
  do {
    prev = cur;
    cur = cur.replace(EMPTY_BLOCK_RE, "");
  } while (cur !== prev);
  return cur;
}, "dropEmptyBlocks");
const BLOCK_HEAD_RE = /^<(?:p|h[1-6]|ul|ol|table|blockquote|pre|div)[\s>/]/i;
const BR_PARA_RE = /<br\s*\/?>(?:\s*<br\s*\/?>)+/gi;
const TRAILING_BR_RE = /(?:<br\s*\/?>\s*)+$/i;
const BR_COUNT_RE = /<br/gi;
const wrapLooseLines = /* @__PURE__ */ __name((html) => {
  const parts = html.split(/(<br\s*\/?>(?:\s*<br\s*\/?>)+)/gi);
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      const c = parts[i].replace(TRAILING_BR_RE, "").trim();
      if (!c) continue;
      out.push(BLOCK_HEAD_RE.test(c) ? c : `<p>${c}</p>`);
    } else {
      const n = (parts[i].match(BR_COUNT_RE) || []).length;
      for (let k = 0; k < n - 1; k++) out.push("<p></p>");
    }
  }
  return out.join("");
}, "wrapLooseLines");
const URL_IGNORED_RE = /[\u0000-\u0020\u007f]/g;
const canonicalizeUrl = /* @__PURE__ */ __name((raw) => {
  const decoded = (0, import_entities.decodeHTML)(raw).replace(URL_IGNORED_RE, "");
  let pctDecoded;
  try {
    pctDecoded = decodeURIComponent(decoded);
  } catch {
    pctDecoded = decoded;
  }
  return pctDecoded.replace(URL_IGNORED_RE, "");
}, "canonicalizeUrl");
const SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;
const hasScheme = /* @__PURE__ */ __name((v) => SCHEME_RE.test(v) || v.startsWith("//"), "hasScheme");
const isRemoteUrl = /* @__PURE__ */ __name((raw) => {
  const v = canonicalizeUrl(raw);
  if (!v) return false;
  if (/^data:/i.test(v)) return false;
  return hasScheme(v);
}, "isRemoteUrl");
const escapesBase = /* @__PURE__ */ __name((raw) => canonicalizeUrl(raw).split(/[/\\]/).includes(".."), "escapesBase");
const isFetchable = /* @__PURE__ */ __name((raw) => isRemoteUrl(raw) || escapesBase(raw), "isFetchable");
const hasFetchableToken = /* @__PURE__ */ __name((value) => value.split(/[\s,]+/).some((t) => t !== "" && isFetchable(t)), "hasFetchableToken");
const NAVIGATIONAL_URL_ATTRS = {
  a: /* @__PURE__ */ new Set(["href"]),
  area: /* @__PURE__ */ new Set(["href"])
};
const NAV_SCHEME_RE = /^(?:https?|mailto|ftp|ftps|tel|news|nntp|xmpp|irc):/i;
const isSafeNavUrl = /* @__PURE__ */ __name((raw) => {
  const v = canonicalizeUrl(raw);
  if (!v) return true;
  if (v.startsWith("//")) return true;
  if (!SCHEME_RE.test(v)) return true;
  return NAV_SCHEME_RE.test(v);
}, "isSafeNavUrl");
const CSS_FETCH_RE = /url\s*\(|@import|expression\s*\(|\\|\/\*/i;
const CSS_IMPORT_RE = /@import[^;]*;?/gi;
const CSS_URL_RE = /url\s*\(\s*(['"]?)([^)'"]*)\1\s*\)/gi;
const CSS_COMMENT_RE = /\/\*[\s\S]*?\*\//g;
const CSS_HEX_ESCAPE_RE = /\\([0-9a-f]{1,6})[ \t\n]?/gi;
const resolveCssObfuscation = /* @__PURE__ */ __name((css) => css.replace(CSS_COMMENT_RE, "").replace(CSS_HEX_ESCAPE_RE, (_, hex) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, "$1"), "resolveCssObfuscation");
const cssTextFetches = /* @__PURE__ */ __name((css) => {
  if (/@import/i.test(css)) return true;
  for (const m of css.matchAll(new RegExp(CSS_URL_RE.source, "gi"))) {
    if (isFetchable(m[2])) return true;
  }
  return false;
}, "cssTextFetches");
const sanitizeCssText = /* @__PURE__ */ __name((css) => {
  const surgical = css.replace(CSS_IMPORT_RE, "").replace(CSS_URL_RE, (match, _quote, target) => isFetchable(target) ? "none" : match);
  if (cssTextFetches(resolveCssObfuscation(surgical))) return "";
  return surgical;
}, "sanitizeCssText");
const FORBIDDEN_TAGS = /* @__PURE__ */ new Set([
  "script",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "applet",
  "base"
]);
const escapeAttr = /* @__PURE__ */ __name((s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"), "escapeAttr");
const escapeText = /* @__PURE__ */ __name((s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), "escapeText");
const VOID_TAGS = /* @__PURE__ */ new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr"
]);
const sanitizeAttribs = /* @__PURE__ */ __name((tag, attribs) => {
  const navAttrs = NAVIGATIONAL_URL_ATTRS[tag];
  let out = "";
  for (const [k, v] of Object.entries(attribs)) {
    const key = k.toLowerCase();
    if (key === "style") {
      if (CSS_FETCH_RE.test((0, import_entities.decodeHTML)(v))) continue;
    } else if (navAttrs && navAttrs.has(key)) {
      if (!isSafeNavUrl(v)) continue;
    } else if (hasFetchableToken(v)) {
      continue;
    }
    out += ` ${k}="${escapeAttr(v)}"`;
  }
  return out;
}, "sanitizeAttribs");
const sanitizeExportHtml = /* @__PURE__ */ __name((html) => {
  let out = "";
  let skipDepth = 0;
  let inStyle = false;
  const parser = new import_htmlparser2.Parser({
    onopentag(name, attribs) {
      if (skipDepth > 0 || FORBIDDEN_TAGS.has(name)) {
        skipDepth++;
        return;
      }
      if (name === "style") inStyle = true;
      if (name === "img" && isFetchable(attribs.src || "")) {
        out += escapeText(attribs.alt || "");
        return;
      }
      out += `<${name}${sanitizeAttribs(name, attribs)}>`;
    },
    ontext(text) {
      if (skipDepth > 0) return;
      out += inStyle ? sanitizeCssText(text) : text;
    },
    onclosetag(name) {
      if (skipDepth > 0) {
        skipDepth--;
        return;
      }
      if (name === "style") inStyle = false;
      if (VOID_TAGS.has(name)) return;
      out += `</${name}>`;
    },
    // Preserve document-level directives (notably `<!doctype html>`) and
    // comments. This runs on the FULL export document for the soffice path,
    // so dropping the doctype would flip LibreOffice into quirks mode.
    // htmlparser2 surfaces the doctype as a processing instruction whose
    // `data` is e.g. `!doctype html`.
    onprocessinginstruction(name, data) {
      if (skipDepth > 0) return;
      out += `<${data}>`;
    },
    oncomment(data) {
      if (skipDepth > 0) return;
      out += `<!--${data}-->`;
    }
  }, { decodeEntities: false, lowerCaseTags: true });
  parser.write(html);
  parser.end();
  return out;
}, "sanitizeExportHtml");
const stripRemoteImages = sanitizeExportHtml;
