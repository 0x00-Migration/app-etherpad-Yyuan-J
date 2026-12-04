var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var APIKeyHandler_exports = {};
__export(APIKeyHandler_exports, {
  apikey: () => apikey
});
module.exports = __toCommonJS(APIKeyHandler_exports);
var absolutePaths = __toESM(require("../utils/AbsolutePaths"));
var import_fs = __toESM(require("fs"));
var import_log4js = __toESM(require("log4js"));
var import_randomstring = __toESM(require("../utils/randomstring"));
var import_Cli = require("../utils/Cli");
var import_Settings = __toESM(require("../utils/Settings"));
const apiHandlerLogger = import_log4js.default.getLogger("APIHandler");
let apikey = null;
const apikeyFilename = absolutePaths.makeAbsolute(import_Cli.argv.apikey || "./APIKEY.txt");
if (import_Settings.default.authenticationMethod === "apikey") {
  try {
    apikey = import_fs.default.readFileSync(apikeyFilename, "utf8");
    apiHandlerLogger.info(`Api key file read from: "${apikeyFilename}"`);
  } catch (e) {
    apiHandlerLogger.info(
      `Api key file "${apikeyFilename}" not found.  Creating with random contents.`
    );
    apikey = (0, import_randomstring.default)(32);
    import_fs.default.writeFileSync(apikeyFilename, apikey, "utf8");
  }
}
