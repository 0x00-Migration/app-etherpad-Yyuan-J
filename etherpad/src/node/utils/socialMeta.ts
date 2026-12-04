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
var socialMeta_exports = {};
__export(socialMeta_exports, {
  buildSocialMetaHtml: () => buildSocialMetaHtml,
  renderSocialMeta: () => renderSocialMeta
});
module.exports = __toCommonJS(socialMeta_exports);
var import_sanitizeOrigin = require("./sanitizeOrigin");
const SOCIAL_DESCRIPTION_KEY = "pad.social.description";
const ESCAPE_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
};
const escapeHtml = /* @__PURE__ */ __name((s) => s.replace(/[&<>"']/g, (c) => ESCAPE_MAP[c]), "escapeHtml");
const resolveDescription = /* @__PURE__ */ __name((locales, renderLang) => {
  if (!locales) return "";
  if (locales[renderLang] && locales[renderLang][SOCIAL_DESCRIPTION_KEY]) {
    return locales[renderLang][SOCIAL_DESCRIPTION_KEY];
  }
  const primary = renderLang.split("-")[0];
  if (locales[primary] && locales[primary][SOCIAL_DESCRIPTION_KEY]) {
    return locales[primary][SOCIAL_DESCRIPTION_KEY];
  }
  if (locales.en && locales.en[SOCIAL_DESCRIPTION_KEY]) {
    return locales.en[SOCIAL_DESCRIPTION_KEY];
  }
  return "";
}, "resolveDescription");
const toOgLocale = /* @__PURE__ */ __name((renderLang) => {
  const parts = renderLang.split("-");
  if (parts.length >= 2) return `${parts[0].toLowerCase()}_${parts[1].toUpperCase()}`;
  return parts[0].toLowerCase();
}, "toOgLocale");
const buildSocialMetaHtml = /* @__PURE__ */ __name((opts) => {
  const tag = /* @__PURE__ */ __name((prop, value, attr = "property") => `  <meta ${attr}="${prop}" content="${escapeHtml(value)}">`, "tag");
  return [
    tag("og:type", "website"),
    tag("og:site_name", opts.siteName),
    tag("og:title", opts.title),
    tag("og:description", opts.description),
    tag("og:url", opts.url),
    tag("og:image", opts.imageUrl),
    tag("og:image:alt", opts.imageAlt),
    tag("og:locale", toOgLocale(opts.renderLang)),
    tag("twitter:card", "summary", "name"),
    tag("twitter:title", opts.title, "name"),
    tag("twitter:description", opts.description, "name"),
    tag("twitter:image", opts.imageUrl, "name"),
    tag("twitter:image:alt", opts.imageAlt, "name")
  ].join("\n");
}, "buildSocialMetaHtml");
const negotiateRenderLang = /* @__PURE__ */ __name((req, availableLangs) => {
  if (req && typeof req.acceptsLanguages === "function") {
    const negotiated = req.acceptsLanguages(Object.keys(availableLangs));
    if (negotiated) return negotiated;
  }
  return "en";
}, "negotiateRenderLang");
const buildAbsoluteUrl = /* @__PURE__ */ __name((req, pathname, publicURL, proxyPath) => {
  const trusted = (0, import_sanitizeOrigin.sanitizePublicURL)(publicURL);
  if (trusted) return `${trusted}${pathname}`;
  const proto = req.protocol === "https" ? "https" : "http";
  const host = (0, import_sanitizeOrigin.sanitizeHost)(req.get && req.get("host")) || "localhost";
  return `${proto}://${host}${proxyPath}${pathname}`;
}, "buildAbsoluteUrl");
const resolveImageUrl = /* @__PURE__ */ __name((req, faviconSetting, publicURL, proxyPath) => {
  if (faviconSetting && /^https?:\/\//i.test(faviconSetting)) return faviconSetting;
  return buildAbsoluteUrl(req, "/favicon.ico", publicURL, proxyPath);
}, "resolveImageUrl");
const resolveDescriptionWithOverride = /* @__PURE__ */ __name((override, locales, renderLang) => {
  if (override !== null && override !== void 0) {
    const s = String(override);
    if (s.trim() !== "") return s;
  }
  return resolveDescription(locales, renderLang);
}, "resolveDescriptionWithOverride");
const renderSocialMeta = /* @__PURE__ */ __name((o) => {
  const renderLang = negotiateRenderLang(o.req, o.availableLangs);
  const siteName = o.settings.title || "Etherpad";
  const description = resolveDescriptionWithOverride(
    o.settings.socialMeta && o.settings.socialMeta.description,
    o.locales,
    renderLang
  );
  const proxyPath = o.proxyPath || "";
  const imageUrl = resolveImageUrl(o.req, o.settings.favicon, o.settings.publicURL, proxyPath);
  const imageAlt = `${siteName} logo`;
  let title = siteName;
  let pathname = o.req && o.req.originalUrl || "/";
  if (o.padName) {
    if (o.kind === "pad") title = `${o.padName} | ${siteName}`;
    else if (o.kind === "timeslider") title = `${o.padName} (history) | ${siteName}`;
  }
  const qIdx = pathname.indexOf("?");
  if (qIdx >= 0) pathname = pathname.slice(0, qIdx);
  return buildSocialMetaHtml({
    url: buildAbsoluteUrl(o.req, pathname, o.settings.publicURL, proxyPath),
    siteName,
    title,
    description,
    imageUrl,
    imageAlt,
    renderLang
  });
}, "renderSocialMeta");
