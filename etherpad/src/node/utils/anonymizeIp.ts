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
var anonymizeIp_exports = {};
__export(anonymizeIp_exports, {
  anonymizeIp: () => anonymizeIp
});
module.exports = __toCommonJS(anonymizeIp_exports);
var import_node_net = require("node:net");
const IPV4_MAPPED = /^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/i;
const truncateIpv6 = /* @__PURE__ */ __name((ip) => {
  const [head, tail] = ip.split("::");
  const headParts = head === "" ? [] : head.split(":");
  const tailParts = tail == null ? [] : tail === "" ? [] : tail.split(":");
  const missing = 8 - headParts.length - tailParts.length;
  const full = [...headParts, ...Array(Math.max(0, missing)).fill("0"), ...tailParts];
  const keep = full.slice(0, 3).map((g) => g.toLowerCase().replace(/^0+(?=.)/, ""));
  while (keep.length > 0 && keep[keep.length - 1] === "0") keep.pop();
  return `${keep.join(":")}::`;
}, "truncateIpv6");
const anonymizeIp = /* @__PURE__ */ __name((ip, mode) => {
  if (ip == null || ip === "") return "ANONYMOUS";
  if (mode === "anonymous") return "ANONYMOUS";
  if (mode === "full") return ip;
  const mapped = IPV4_MAPPED.exec(ip);
  if (mapped != null) return `::ffff:${mapped[1].replace(/\.\d+$/, ".0")}`;
  switch ((0, import_node_net.isIP)(ip)) {
    case 4:
      return ip.replace(/\.\d+$/, ".0");
    case 6:
      return truncateIpv6(ip);
    default:
      return "ANONYMOUS";
  }
}, "anonymizeIp");
