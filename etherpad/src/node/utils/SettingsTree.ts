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
var SettingsTree_exports = {};
__export(SettingsTree_exports, {
  SettingsNode: () => SettingsNode,
  SettingsTree: () => SettingsTree
});
module.exports = __toCommonJS(SettingsTree_exports);
class SettingsTree {
  static {
    __name(this, "SettingsTree");
  }
  children;
  constructor() {
    this.children = /* @__PURE__ */ new Map();
  }
  addChild(key, value) {
    this.children.set(key, new SettingsNode(key, value));
  }
  removeChild(key) {
    this.children.delete(key);
  }
  getChild(key) {
    return this.children.get(key);
  }
  hasChild(key) {
    return this.children.has(key);
  }
}
class SettingsNode {
  static {
    __name(this, "SettingsNode");
  }
  key;
  value;
  children;
  constructor(key, value) {
    this.key = key;
    this.value = value;
    this.children = {};
  }
  addChild(path, value) {
    let currentNode = this;
    for (let i = 0; i < path.length; i++) {
      const key = path[i];
      if (key === this.key) {
        continue;
      }
      if (!currentNode.hasChild(key)) {
        currentNode = currentNode.children[key] = new SettingsNode(key, this.coerceValue(value));
      } else {
        currentNode = currentNode.getChild(key);
      }
    }
  }
  collectFromLeafsUpwards() {
    let collected = {};
    for (const key in this.children) {
      const child = this.children[key];
      if (child.hasChildren()) {
        collected[key] = child.collectFromLeafsUpwards();
      } else {
        collected[key] = child.value;
      }
    }
    return collected;
  }
  coerceValue = /* @__PURE__ */ __name((stringValue) => {
    const isNumeric = !isNaN(stringValue) && !isNaN(parseFloat(stringValue) && isFinite(stringValue));
    if (isNumeric) {
      return +stringValue;
    }
    switch (stringValue) {
      case "true":
        return true;
      case "false":
        return false;
      case "undefined":
        return void 0;
      case "null":
        return null;
      default:
        return stringValue;
    }
  }, "coerceValue");
  hasChildren() {
    return Object.keys(this.children).length > 0;
  }
  getChild(key) {
    return this.children[key];
  }
  hasChild(key) {
    return this.children[key] !== void 0;
  }
}
