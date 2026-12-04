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
var ChatMessage_exports = {};
__export(ChatMessage_exports, {
  ChatMessage: () => ChatMessage,
  default: () => ChatMessage_default
});
module.exports = __toCommonJS(ChatMessage_exports);
var import_pad_utils = __toESM(require("./pad_utils"));
class ChatMessage {
  static {
    __name(this, "ChatMessage");
  }
  customMetadata;
  text;
  authorId;
  displayName;
  time;
  static fromObject(obj) {
    obj = Object.assign({}, obj);
    if ("userId" in obj && !("authorId" in obj)) {
      obj.authorId = obj.userId;
    }
    delete obj.userId;
    if ("userName" in obj && !("displayName" in obj)) {
      obj.displayName = obj.userName;
    }
    delete obj.userName;
    return Object.assign(new ChatMessage(), obj);
  }
  /**
   * @param {?string} [text] - Initial value of the `text` property.
   * @param {?string} [authorId] - Initial value of the `authorId` property.
   * @param {?number} [time] - Initial value of the `time` property.
   */
  constructor(text = null, authorId = null, time = null) {
    this.text = text;
    this.authorId = authorId;
    this.time = time;
    this.displayName = null;
  }
  /**
   * Alias of `authorId`, for compatibility with old plugins.
   *
   * @deprecated Use `authorId` instead.
   * @type {string}
   */
  get userId() {
    import_pad_utils.default.warnDeprecated("ChatMessage.userId property is deprecated; use .authorId instead");
    return this.authorId;
  }
  set userId(val) {
    import_pad_utils.default.warnDeprecated("ChatMessage.userId property is deprecated; use .authorId instead");
    this.authorId = val;
  }
  /**
   * Alias of `displayName`, for compatibility with old plugins.
   *
   * @deprecated Use `displayName` instead.
   * @type {string}
   */
  get userName() {
    import_pad_utils.default.warnDeprecated("ChatMessage.userName property is deprecated; use .displayName instead");
    return this.displayName;
  }
  set userName(val) {
    import_pad_utils.default.warnDeprecated("ChatMessage.userName property is deprecated; use .displayName instead");
    this.displayName = val;
  }
  // TODO: Delete this method once users are unlikely to roll back to a version of Etherpad that
  // doesn't support authorId and displayName.
  toJSON() {
    const { authorId, displayName, ...obj } = this;
    obj.userId = authorId;
    obj.userName = displayName;
    return obj;
  }
}
var ChatMessage_default = ChatMessage;
