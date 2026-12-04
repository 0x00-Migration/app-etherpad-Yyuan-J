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
var MaintenanceWindow_exports = {};
__export(MaintenanceWindow_exports, {
  inWindow: () => inWindow,
  nextWindowStart: () => nextWindowStart,
  parseWindow: () => parseWindow
});
module.exports = __toCommonJS(MaintenanceWindow_exports);
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const toMinutes = /* @__PURE__ */ __name((hhmm) => {
  const m = HHMM.exec(hhmm);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}, "toMinutes");
const parseWindow = /* @__PURE__ */ __name((raw) => {
  if (!raw || typeof raw !== "object") return null;
  const r = raw;
  if (typeof r.start !== "string" || typeof r.end !== "string") return null;
  if (r.tz !== "local" && r.tz !== "utc") return null;
  const s = toMinutes(r.start);
  const e = toMinutes(r.end);
  if (s == null || e == null) return null;
  if (s === e) return null;
  return { start: r.start, end: r.end, tz: r.tz };
}, "parseWindow");
const wallMinutes = /* @__PURE__ */ __name((now, tz) => tz === "utc" ? now.getUTCHours() * 60 + now.getUTCMinutes() : now.getHours() * 60 + now.getMinutes(), "wallMinutes");
const inWindow = /* @__PURE__ */ __name((now, window) => {
  const s = toMinutes(window.start);
  const e = toMinutes(window.end);
  if (s == null || e == null || s === e) return false;
  const m = wallMinutes(now, window.tz);
  return s < e ? m >= s && m < e : m >= s || m < e;
}, "inWindow");
const buildAt = /* @__PURE__ */ __name((year, month, day, mins, tz) => {
  const h = Math.floor(mins / 60);
  const mm = mins % 60;
  return tz === "utc" ? new Date(Date.UTC(year, month, day, h, mm, 0, 0)) : new Date(year, month, day, h, mm, 0, 0);
}, "buildAt");
const nextWindowStart = /* @__PURE__ */ __name((now, window) => {
  const s = toMinutes(window.start);
  if (s == null) return now;
  const isUtc = window.tz === "utc";
  const year = isUtc ? now.getUTCFullYear() : now.getFullYear();
  const month = isUtc ? now.getUTCMonth() : now.getMonth();
  const day = isUtc ? now.getUTCDate() : now.getDate();
  const todayStart = buildAt(year, month, day, s, window.tz);
  if (todayStart.getTime() > now.getTime()) return todayStart;
  return buildAt(year, month, day + 1, s, window.tz);
}, "nextWindowStart");
