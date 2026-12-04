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
var import_ejs = __toESM(require("ejs"));
var import_fs = __toESM(require("fs"));
var import_node_path = __toESM(require("node:path"));
var import_resolve = __toESM(require("resolve"));
var import_Settings = __toESM(require("../utils/Settings"));
var import_installer = require("../../static/js/pluginfw/installer");
const hooks = require("../../static/js/pluginfw/hooks");
const templateCache = /* @__PURE__ */ new Map();
exports.info = {
  __output_stack: [],
  block_stack: [],
  file_stack: [],
  args: []
};
const getCurrentFile = /* @__PURE__ */ __name(() => exports.info.file_stack[exports.info.file_stack.length - 1], "getCurrentFile");
exports._init = (b, recursive) => {
  exports.info.__output_stack.push(exports.info.__output);
  exports.info.__output = b;
};
exports._exit = (b, recursive) => {
  exports.info.__output = exports.info.__output_stack.pop();
};
exports.begin_block = (name) => {
  exports.info.block_stack.push(name);
  exports.info.__output_stack.push(exports.info.__output.get());
  exports.info.__output.set("");
};
exports.end_block = () => {
  const name = exports.info.block_stack.pop();
  const renderContext = exports.info.args[exports.info.args.length - 1];
  const content = exports.info.__output.get();
  exports.info.__output.set(exports.info.__output_stack.pop());
  const args = { content, renderContext };
  hooks.callAll(`eejsBlock_${name}`, args);
  exports.info.__output.set(exports.info.__output.get().concat(args.content));
};
exports.require = (name, args, mod) => {
  if (args == null) args = {};
  let basedir = __dirname;
  let paths = [];
  if (exports.info.file_stack.length) {
    basedir = import_node_path.default.dirname(getCurrentFile().path);
  }
  if (mod) {
    basedir = import_node_path.default.dirname(mod.filename);
    paths = mod.paths;
  }
  if (!paths.includes(import_installer.pluginInstallPath)) {
    paths.push(import_installer.pluginInstallPath);
  }
  if (name.startsWith("ep_etherpad-lite/")) {
    name = import_node_path.default.join(import_Settings.default.root, "src", name.slice("ep_etherpad-lite/".length));
  }
  const ejspath = import_resolve.default.sync(name, { paths, basedir, extensions: [".html", ".ejs"] });
  args.e = exports;
  args.require = require;
  const cache = import_Settings.default.maxAge !== 0;
  const template = cache && templateCache.get(ejspath) || import_ejs.default.compile(
    `<% e._init({get: () => __output, set: (s) => { __output = s; }}); %>${import_fs.default.readFileSync(ejspath).toString()}<% e._exit(); %>`,
    { filename: ejspath }
  );
  if (cache) templateCache.set(ejspath, template);
  exports.info.args.push(args);
  exports.info.file_stack.push({ path: ejspath });
  const res = template(args);
  exports.info.file_stack.pop();
  exports.info.args.pop();
  return res;
};
