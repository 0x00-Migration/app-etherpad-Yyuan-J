"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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
var Cli_exports = {};
__export(Cli_exports, {
  argv: () => argv
});
module.exports = __toCommonJS(Cli_exports);
const argv = {};
const argvInternal = process.argv.slice(2);
let arg, prevArg = "";
for (let i = 0; i < argvInternal.length; i++) {
  arg = argvInternal[i];
  if (prevArg && prevArg === "--settings" || prevArg === "-s") {
    console.log("Using specified settings from command line");
    argv.settings = arg;
  }
  if (prevArg && prevArg === "--credentials") {
    console.log("Using specified credentials from command line");
    argv.credentials = arg;
  }
  if (prevArg && prevArg === "--sessionkey") {
    console.log("Using specified session key from command line");
    argv.sessionkey = arg;
  }
  if (prevArg && prevArg === "--apikey") {
    console.log("Using specified API key from command line");
    argv.apikey = arg;
  }
  prevArg = arg;
}
