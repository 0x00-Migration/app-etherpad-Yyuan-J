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
var VersionChecker_exports = {};
__export(VersionChecker_exports, {
  checkLatestRelease: () => checkLatestRelease,
  realFetcher: () => realFetcher
});
module.exports = __toCommonJS(VersionChecker_exports);
var import_refSafety = require("./refSafety");
const checkLatestRelease = /* @__PURE__ */ __name(async ({ fetcher, prevEtag, repo }) => {
  const url = `https://api.github.com/repos/${repo}/releases/latest`;
  const res = await fetcher(url, prevEtag);
  if (res.status === 304) return { kind: "notmodified" };
  if (res.status === 403 || res.status === 429) return { kind: "ratelimited" };
  if (res.status !== 200 || !res.json) return { kind: "error", status: res.status };
  const j = res.json;
  if (j.prerelease) return { kind: "skipped-prerelease", etag: res.etag };
  if (typeof j.tag_name !== "string" || typeof j.html_url !== "string" || typeof j.published_at !== "string") {
    return { kind: "error", status: 200 };
  }
  if (!(0, import_refSafety.isValidTag)(j.tag_name)) {
    return { kind: "error", status: 200 };
  }
  const tag = j.tag_name;
  const version = tag.replace(/^v/, "");
  const body = typeof j.body === "string" ? j.body : "";
  const release = {
    version,
    tag,
    body,
    publishedAt: j.published_at,
    prerelease: false,
    htmlUrl: j.html_url
  };
  return { kind: "updated", release, etag: res.etag };
}, "checkLatestRelease");
const realFetcher = /* @__PURE__ */ __name(async (url, etag) => {
  const headers = {
    "Accept": "application/vnd.github+json",
    "User-Agent": "etherpad-self-update"
  };
  if (etag) headers["If-None-Match"] = etag;
  const r = await fetch(url, { headers });
  const newEtag = r.headers.get("etag");
  let json = null;
  if (r.status === 200) {
    try {
      json = await r.json();
    } catch {
      json = null;
    }
  }
  return { status: r.status, etag: newEtag, json };
}, "realFetcher");
