"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
// @license magnet:?xt=urn:btih:8e4f440f4c65981c5bf93c76d35135ba5064d8b7&dn=apache-2.0.txt Apache-2.0
const randomPadName = /* @__PURE__ */ __name(() => {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
  const stringLength = 20;
  const randomarray = new Uint8Array(stringLength);
  crypto.getRandomValues(randomarray);
  let randomstring = "";
  for (let i = 0; i < stringLength; i++) {
    const rnum = Math.floor(randomarray[i] / 4);
    randomstring += chars.substring(rnum, rnum + 1);
  }
  return randomstring;
}, "randomPadName");
$(() => {
  $("#go2Name").on("submit", () => {
    const padname = $("#padname").val();
    if (padname.length > 0) {
      window.location.href = `p/${encodeURIComponent(padname.trim())}`;
    } else {
      alert("Please enter a name");
    }
    return false;
  });
  $("#button").on("click", () => {
    window.location.href = `p/${randomPadName()}`;
  });
  if (typeof window.customStart === "function") window.customStart();
});
// @license-end
