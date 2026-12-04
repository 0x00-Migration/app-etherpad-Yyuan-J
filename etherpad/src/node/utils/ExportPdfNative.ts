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
var ExportPdfNative_exports = {};
__export(ExportPdfNative_exports, {
  exportedForTesting: () => exportedForTesting,
  htmlToPdfBuffer: () => htmlToPdfBuffer,
  normalizeFamilyName: () => normalizeFamilyName,
  parseFontFamily: () => parseFontFamily
});
module.exports = __toCommonJS(ExportPdfNative_exports);
var import_htmlparser2 = require("htmlparser2");
var import_stream = require("stream");
var import_fs = __toESM(require("fs"));
var import_path = __toESM(require("path"));
const log4js = require("log4js");
const logger = log4js.getLogger("ExportPdfNative");
const PDFDocument = require("pdfkit");
const BUILTIN_FONTS = {
  helvetica: {
    regular: "Helvetica",
    bold: "Helvetica-Bold",
    italic: "Helvetica-Oblique",
    boldItalic: "Helvetica-BoldOblique"
  },
  times: {
    regular: "Times-Roman",
    bold: "Times-Bold",
    italic: "Times-Italic",
    boldItalic: "Times-BoldItalic"
  },
  courier: {
    regular: "Courier",
    bold: "Courier-Bold",
    italic: "Courier-Oblique",
    boldItalic: "Courier-BoldOblique"
  }
};
const builtinFor = /* @__PURE__ */ __name((name) => Object.prototype.hasOwnProperty.call(BUILTIN_FONTS, name) ? name : void 0, "builtinFor");
const CSS_FAMILY_TO_BUILTIN = /* @__PURE__ */ Object.create(null);
const mapFamilies = /* @__PURE__ */ __name((key, names) => {
  for (const n of names) CSS_FAMILY_TO_BUILTIN[n] = key;
}, "mapFamilies");
mapFamilies("helvetica", [
  // generic
  "sans serif",
  "sans",
  "system ui",
  "ui sans serif",
  "fantasy",
  // concrete
  "helvetica",
  "helvetica neue",
  "arial",
  "arial black",
  "arial narrow",
  "liberation sans",
  "nimbus sans",
  "freesans",
  "verdana",
  "tahoma",
  "trebuchet ms",
  "segoe ui",
  "calibri",
  "candara",
  "geneva",
  "avant garde",
  "century gothic",
  "futura",
  "gill sans",
  "lucida grande",
  "lucida sans",
  "lucida sans unicode",
  "dejavu sans",
  "noto sans",
  "open sans",
  "roboto",
  "lato",
  "ubuntu",
  "franklin gothic medium",
  "impact",
  "optima",
  "inter"
]);
mapFamilies("times", [
  // generic
  "serif",
  "ui serif",
  "cursive",
  // concrete
  "times",
  "times new roman",
  "liberation serif",
  "nimbus roman",
  "freeserif",
  "georgia",
  "garamond",
  "eb garamond",
  "palatino",
  "palatino linotype",
  "book antiqua",
  "bookman",
  "bookman old style",
  "itc bookman",
  "century schoolbook",
  "new century schoolbook",
  "cambria",
  "constantia",
  "baskerville",
  "didot",
  "hoefler text",
  "dejavu serif",
  "noto serif",
  "pt serif",
  "merriweather",
  "charter",
  "utopia",
  "rockwell"
]);
mapFamilies("courier", [
  // generic
  "monospace",
  "mono",
  "ui monospace",
  // concrete
  "courier",
  "courier new",
  "liberation mono",
  "nimbus mono",
  "freemono",
  "consolas",
  "monaco",
  "menlo",
  "andale mono",
  "lucida console",
  "dejavu sans mono",
  "noto sans mono",
  "roboto mono",
  "source code pro",
  "fira code",
  "fira mono",
  "ibm plex mono",
  "inconsolata",
  "pt mono",
  "sf mono",
  "cascadia code",
  "cascadia mono",
  "jetbrains mono",
  "ubuntu mono"
]);
const normalizeFamilyName = /* @__PURE__ */ __name((raw) => raw.trim().replace(/^["']|["']$/g, "").toLowerCase().replace(/[\s_-]+/g, " ").trim(), "normalizeFamilyName");
const FONT_FAMILY_DECL_RE = /(?:^|;)\s*font-family\s*:\s*([^;]+)/gi;
const IMPORTANT_RE = /\s*!\s*important\s*$/i;
const parseFontFamily = /* @__PURE__ */ __name((style) => {
  if (!style) return [];
  let last;
  let lastImportant;
  FONT_FAMILY_DECL_RE.lastIndex = 0;
  let m;
  while ((m = FONT_FAMILY_DECL_RE.exec(style)) !== null) {
    const raw = m[1];
    const value = raw.replace(IMPORTANT_RE, "");
    if (value !== raw) lastImportant = value;
    last = value;
  }
  const winner = lastImportant !== void 0 ? lastImportant : last;
  if (winner === void 0) return [];
  return winner.split(",").map(normalizeFamilyName).filter((s) => s !== "");
}, "parseFontFamily");
const normalizeFontConfig = /* @__PURE__ */ __name((raw, root) => {
  const out = /* @__PURE__ */ new Map();
  if (!raw || typeof raw !== "object") return out;
  for (const [family, value] of Object.entries(raw)) {
    const key = normalizeFamilyName(family);
    if (!key) continue;
    const files = {};
    const resolve = /* @__PURE__ */ __name((p) => typeof p === "string" && p !== "" ? import_path.default.resolve(root, p) : void 0, "resolve");
    if (typeof value === "string") {
      files.regular = resolve(value);
    } else if (value && typeof value === "object") {
      const v = value;
      files.regular = resolve(v.regular);
      files.bold = resolve(v.bold);
      files.italic = resolve(v.italic);
      files.boldItalic = resolve(v.boldItalic);
      const fb = typeof v.fallback === "string" ? builtinFor(normalizeFamilyName(v.fallback)) : void 0;
      if (fb) files.fallback = fb;
    }
    if (!files.regular) continue;
    out.set(key, files);
  }
  return out;
}, "normalizeFontConfig");
let cachedConfigSource;
let cachedConfig = /* @__PURE__ */ new Map();
const getFontConfig = /* @__PURE__ */ __name(() => {
  let raw;
  let root = ".";
  try {
    const settings = require("./Settings");
    raw = settings.exportPdfFonts;
    if (typeof settings.root === "string") root = settings.root;
  } catch {
    return /* @__PURE__ */ new Map();
  }
  if (raw !== cachedConfigSource) {
    cachedConfigSource = raw;
    cachedConfig = normalizeFontConfig(raw, root);
  }
  return cachedConfig;
}, "getFontConfig");
const fontFileCache = /* @__PURE__ */ new Map();
const readFontFile = /* @__PURE__ */ __name((file) => {
  let stamp;
  try {
    const st = import_fs.default.statSync(file);
    stamp = `${st.mtimeMs}:${st.size}`;
  } catch (err) {
    logger.warn(`PDF export: cannot read font file "${file}": ${err.message}`);
    fontFileCache.delete(file);
    return null;
  }
  const cached = fontFileCache.get(file);
  if (cached && cached.stamp === stamp) return cached.buf;
  let buf;
  try {
    buf = import_fs.default.readFileSync(file);
  } catch (err) {
    logger.warn(`PDF export: cannot read font file "${file}": ${err.message}`);
    fontFileCache.delete(file);
    return null;
  }
  fontFileCache.set(file, { stamp, buf });
  return buf;
}, "readFontFile");
const exportedForTesting = {
  normalizeFamilyName,
  parseFontFamily,
  BUILTIN_FONTS,
  CSS_FAMILY_TO_BUILTIN,
  clearFontCache: /* @__PURE__ */ __name(() => {
    fontFileCache.clear();
    cachedConfigSource = void 0;
    cachedConfig = /* @__PURE__ */ new Map();
  }, "clearFontCache")
};
const resolveFamilyList = /* @__PURE__ */ __name((candidates) => {
  const configured = getFontConfig();
  for (const name of candidates) {
    if (configured.has(name)) return name;
    const builtin = CSS_FAMILY_TO_BUILTIN[name];
    if (builtin) return builtin;
  }
  return void 0;
}, "resolveFamilyList");
const parseAlign = /* @__PURE__ */ __name((style) => {
  if (!style) return void 0;
  const m = /text-align\s*:\s*(left|center|right|justify)/i.exec(style);
  return m ? m[1].toLowerCase() : void 0;
}, "parseAlign");
const HEADING_SIZES = {
  h1: 24,
  h2: 20,
  h3: 16,
  h4: 14,
  h5: 12,
  h6: 11
};
const SKIP_TAGS = /* @__PURE__ */ new Set(["head", "style", "script", "title", "meta", "link", "noscript"]);
const decodeDataUri = /* @__PURE__ */ __name((src) => {
  const m = /^data:[^;,]+;base64,(.+)$/i.exec(src);
  if (!m) return null;
  try {
    return Buffer.from(m[1], "base64");
  } catch {
    return null;
  }
}, "decodeDataUri");
const htmlToPdfBuffer = /* @__PURE__ */ __name((html) => new Promise((resolve, reject) => {
  const doc = new PDFDocument({ margin: 50, compress: false });
  const stream = new import_stream.PassThrough();
  const chunks = [];
  stream.on("data", (c) => chunks.push(c));
  stream.on("end", () => resolve(Buffer.concat(chunks)));
  stream.on("error", reject);
  doc.pipe(stream);
  const styleStack = [{
    bold: false,
    italic: false,
    underline: false,
    strike: false
  }];
  const listType = [];
  const listIndex = [];
  let pendingNewline = false;
  let skipDepth = 0;
  const top = /* @__PURE__ */ __name(() => styleStack[styleStack.length - 1], "top");
  const configuredFonts = getFontConfig();
  const registered = /* @__PURE__ */ new Set();
  const failed = /* @__PURE__ */ new Set();
  const pdfFontFor = /* @__PURE__ */ __name((family, variant) => {
    const key = family || "helvetica";
    const builtinKey = builtinFor(key);
    if (builtinKey) {
      const name = BUILTIN_FONTS[builtinKey][variant];
      return { name, fallback: name };
    }
    const files = configuredFonts.get(key);
    const fallbackKey = files && files.fallback ? files.fallback : "helvetica";
    const fallback = BUILTIN_FONTS[fallbackKey][variant];
    if (!files) return { name: fallback, fallback };
    const regName = `ep-${key}-${variant}`;
    if (failed.has(regName)) return { name: fallback, fallback };
    if (!registered.has(regName)) {
      const file = files[variant] || files.regular;
      const buf = file ? readFontFile(file) : null;
      if (!buf) {
        failed.add(regName);
        return { name: fallback, fallback };
      }
      try {
        doc.registerFont(regName, buf);
      } catch (err) {
        logger.warn(`PDF export: cannot register font "${key}": ${err.message}`);
        failed.add(regName);
        return { name: fallback, fallback };
      }
      registered.add(regName);
    }
    return { name: regName, fallback };
  }, "pdfFontFor");
  const applyFont = /* @__PURE__ */ __name(() => {
    const s = top();
    const variant = s.bold && s.italic ? "boldItalic" : s.bold ? "bold" : s.italic ? "italic" : "regular";
    const { name, fallback } = pdfFontFor(s.fontFamily, variant);
    try {
      doc.font(name);
    } catch (err) {
      logger.warn(`PDF export: cannot embed font "${name}": ${err.message}`);
      failed.add(name);
      doc.font(fallback);
    }
    doc.fontSize(s.fontSize || 11);
  }, "applyFont");
  let runStartedAligned = false;
  const writeText = /* @__PURE__ */ __name((raw) => {
    if (!raw) return;
    if (pendingNewline) {
      doc.moveDown(0.5);
      pendingNewline = false;
    }
    const s = top();
    applyFont();
    const opts = { continued: true };
    if (s.underline) opts.underline = true;
    if (s.strike) opts.strike = true;
    if (s.link) opts.link = s.link;
    if (s.align && !runStartedAligned) {
      opts.align = s.align;
      runStartedAligned = true;
    }
    doc.text(raw, opts);
  }, "writeText");
  const flushLine = /* @__PURE__ */ __name(() => {
    doc.text("", { continued: false });
    runStartedAligned = false;
  }, "flushLine");
  const breakLine = /* @__PURE__ */ __name(() => {
    flushLine();
    doc.moveDown(1);
  }, "breakLine");
  const parser = new import_htmlparser2.Parser({
    onopentag(name, attribs) {
      if (SKIP_TAGS.has(name)) skipDepth += 1;
      if (skipDepth > 0) {
        styleStack.push({ ...top() });
        return;
      }
      const cur = top();
      const next = { ...cur };
      switch (name) {
        case "b":
        case "strong":
          next.bold = true;
          break;
        case "i":
        case "em":
          next.italic = true;
          break;
        case "u":
          next.underline = true;
          break;
        case "s":
        case "strike":
        case "del":
          next.strike = true;
          break;
        case "a":
          next.link = attribs.href;
          next.underline = true;
          break;
        case "code":
        case "tt":
        case "kbd":
        case "samp": {
          next.fontFamily = "courier";
          const a = parseAlign(attribs.style);
          if (a) next.align = a;
          break;
        }
        case "pre": {
          next.fontFamily = "courier";
          const a = parseAlign(attribs.style);
          if (a) next.align = a;
          if (!pendingNewline) breakLine();
          break;
        }
        case "h1":
        case "h2":
        case "h3":
        case "h4":
        case "h5":
        case "h6": {
          next.fontSize = HEADING_SIZES[name];
          next.bold = true;
          const a = parseAlign(attribs.style);
          if (a) next.align = a;
          if (!pendingNewline) breakLine();
          break;
        }
        case "p":
        case "div": {
          const a = parseAlign(attribs.style);
          if (a) next.align = a;
          if (!pendingNewline) breakLine();
          break;
        }
        case "ul":
        case "ol":
          listType.push(name);
          listIndex.push(0);
          breakLine();
          break;
        case "li": {
          breakLine();
          const t = listType[listType.length - 1] || "ul";
          if (t === "ol") listIndex[listIndex.length - 1] += 1;
          const prefix = t === "ul" ? "\u2022 " : `${listIndex[listIndex.length - 1]}. `;
          const indent = "   ".repeat(Math.max(0, listType.length - 1));
          applyFont();
          doc.text(`${indent}${prefix}`, { continued: true });
          break;
        }
        case "br":
          breakLine();
          break;
        case "img": {
          const buf = decodeDataUri(attribs.src || "");
          if (buf) {
            flushLine();
            try {
              doc.image(buf, { fit: [400, 300] });
            } catch {
            }
          }
          break;
        }
      }
      const styleFamily = resolveFamilyList(parseFontFamily(attribs.style));
      if (styleFamily) {
        next.fontFamily = styleFamily;
      } else {
        const dataFamily = attribs["data-font-family"] || attribs["data-font"];
        if (dataFamily) {
          const resolved = resolveFamilyList(
            dataFamily.split(",").map(normalizeFamilyName).filter((n) => n !== "")
          );
          if (resolved) next.fontFamily = resolved;
        }
      }
      styleStack.push(next);
    },
    ontext(text) {
      if (skipDepth > 0) return;
      const collapsed = text.replace(/[\s ]+/g, " ");
      if (collapsed === " ") return;
      writeText(collapsed);
    },
    onclosetag(name) {
      if (skipDepth > 0) {
        if (SKIP_TAGS.has(name)) skipDepth -= 1;
        styleStack.pop();
        if (styleStack.length === 0) {
          styleStack.push({ bold: false, italic: false, underline: false, strike: false });
        }
        return;
      }
      switch (name) {
        case "h1":
        case "h2":
        case "h3":
        case "h4":
        case "h5":
        case "h6":
        case "p":
        case "div":
        case "pre":
          breakLine();
          pendingNewline = true;
          break;
        case "li":
          flushLine();
          break;
        case "ul":
        case "ol":
          listType.pop();
          listIndex.pop();
          doc.moveDown(0.3);
          break;
      }
      styleStack.pop();
      if (styleStack.length === 0) {
        styleStack.push({ bold: false, italic: false, underline: false, strike: false });
      }
    }
  }, { decodeEntities: true, lowerCaseTags: true });
  parser.write(html);
  parser.end();
  flushLine();
  doc.end();
}), "htmlToPdfBuffer");
