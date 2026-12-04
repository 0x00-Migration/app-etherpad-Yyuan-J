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
var ImportDocxNative_exports = {};
__export(ImportDocxNative_exports, {
  docxBufferToHtml: () => docxBufferToHtml
});
module.exports = __toCommonJS(ImportDocxNative_exports);
const mammoth = require("mammoth");
const JSZip = require("jszip");
const PARA_RE = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
const JC_RE = /<w:jc\s+w:val=["']([^"']+)["']/;
const JC_TO_CSS = {
  left: "left",
  start: "left",
  center: "center",
  right: "right",
  end: "right",
  both: "justify",
  justify: "justify",
  distribute: "justify"
};
const extractAlignmentMap = /* @__PURE__ */ __name(async (buffer) => {
  const aligns = [];
  try {
    const zip = await JSZip.loadAsync(buffer);
    const file = zip.file("word/document.xml");
    if (!file) return aligns;
    const xml = await file.async("text");
    let m;
    while ((m = PARA_RE.exec(xml)) !== null) {
      const jcMatch = JC_RE.exec(m[1]);
      const css = jcMatch ? JC_TO_CSS[jcMatch[1].toLowerCase()] : null;
      aligns.push(css || null);
    }
  } catch {
  }
  return aligns;
}, "extractAlignmentMap");
const applyAlignmentToHtml = /* @__PURE__ */ __name((html, aligns) => {
  if (aligns.length === 0 || !aligns.some((a) => a && a !== "left")) return html;
  let i = 0;
  return html.replace(/<(p|h[1-6])(\b[^>]*)>/gi, (whole, tag, attrs) => {
    const align = aligns[i++];
    if (!align || align === "left") return whole;
    if (/\bstyle\s*=/.test(attrs)) {
      return `<${tag}${attrs.replace(
        /\bstyle\s*=\s*(['"])([^'"]*)\1/i,
        (_full, q, val) => `style=${q}${val}; text-align:${align}${q}`
      )}>`;
    }
    return `<${tag}${attrs} style="text-align:${align}">`;
  });
}, "applyAlignmentToHtml");
const docxBufferToHtml = /* @__PURE__ */ __name(async (buffer) => {
  const aligns = await extractAlignmentMap(buffer);
  const result = await mammoth.convertToHtml(
    { buffer },
    {
      // Preserve empty paragraphs so blank pad lines survive a
      // round-trip. mammoth defaults to true and drops them, which
      // collapses blank lines in the middle of a pad's content.
      ignoreEmptyParagraphs: false,
      convertImage: mammoth.images.imgElement(async (image) => {
        const buf = await image.read();
        const contentType = image.contentType || "application/octet-stream";
        return { src: `data:${contentType};base64,${buf.toString("base64")}` };
      })
    }
  );
  let html = result.value || "";
  html = applyAlignmentToHtml(html, aligns);
  return html;
}, "docxBufferToHtml");
