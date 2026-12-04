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
var skiplist_exports = {};
__export(skiplist_exports, {
  default: () => skiplist_default
});
module.exports = __toCommonJS(skiplist_exports);
const _entryWidth = /* @__PURE__ */ __name((e) => e && e.width || 0, "_entryWidth");
class Node {
  static {
    __name(this, "Node");
  }
  key;
  entry;
  levels;
  upPtrs;
  downPtrs;
  downSkips;
  downSkipWidths;
  constructor(entry, levels = 0, downSkips = 1, downSkipWidths = 0) {
    this.key = entry != null ? entry.key : null;
    this.entry = entry;
    this.levels = levels;
    this.upPtrs = Array(levels).fill(null);
    this.downPtrs = Array(levels).fill(null);
    this.downSkips = Array(levels).fill(downSkips);
    this.downSkipWidths = Array(levels).fill(downSkipWidths);
  }
  propagateWidthChange() {
    const oldWidth = this.downSkipWidths[0];
    const newWidth = _entryWidth(this.entry);
    const widthChange = newWidth - oldWidth;
    let n = this;
    let lvl = 0;
    while (lvl < n.levels) {
      n.downSkipWidths[lvl] += widthChange;
      lvl++;
      while (lvl >= n.levels && n.upPtrs[lvl - 1]) {
        n = n.upPtrs[lvl - 1];
      }
    }
    return widthChange;
  }
}
class Point {
  static {
    __name(this, "Point");
  }
  skipList;
  loc;
  idxs;
  nodes;
  widthSkips;
  constructor(skipList, loc) {
    this.skipList = skipList;
    this.loc = loc;
    const numLevels = this.skipList.start.levels;
    let lvl = numLevels - 1;
    let i = -1;
    let ws = 0;
    const nodes = new Array(numLevels);
    const idxs = new Array(numLevels);
    const widthSkips = new Array(numLevels);
    nodes[lvl] = this.skipList.start;
    idxs[lvl] = -1;
    widthSkips[lvl] = 0;
    while (lvl >= 0) {
      let n = nodes[lvl];
      while (n.downPtrs[lvl] && i + n.downSkips[lvl] < this.loc) {
        i += n.downSkips[lvl];
        ws += n.downSkipWidths[lvl];
        n = n.downPtrs[lvl];
      }
      nodes[lvl] = n;
      idxs[lvl] = i;
      widthSkips[lvl] = ws;
      lvl--;
      if (lvl >= 0) {
        nodes[lvl] = n;
      }
    }
    this.idxs = idxs;
    this.nodes = nodes;
    this.widthSkips = widthSkips;
  }
  toString() {
    return `Point(${this.loc})`;
  }
  insert(entry) {
    if (entry.key == null) throw new Error("entry.key must not be null");
    if (this.skipList.containsKey(entry.key)) {
      throw new Error(`an entry with key ${entry.key} already exists`);
    }
    const newNode = new Node(entry);
    const pNodes = this.nodes;
    const pIdxs = this.idxs;
    const pLoc = this.loc;
    const widthLoc = this.widthSkips[0] + this.nodes[0].downSkipWidths[0];
    const newWidth = _entryWidth(entry);
    while (newNode.levels === 0 || Math.random() < 0.01) {
      const lvl = newNode.levels;
      newNode.levels++;
      if (lvl === pNodes.length) {
        pNodes[lvl] = this.skipList.start;
        pIdxs[lvl] = -1;
        this.skipList.start.levels++;
        this.skipList.end.levels++;
        this.skipList.start.downPtrs[lvl] = this.skipList.end;
        this.skipList.end.upPtrs[lvl] = this.skipList.start;
        this.skipList.start.downSkips[lvl] = this.skipList.keyToNodeMap.size + 1;
        this.skipList.start.downSkipWidths[lvl] = this.skipList._totalWidth;
        this.widthSkips[lvl] = 0;
      }
      const me = newNode;
      const up = pNodes[lvl];
      const down = up.downPtrs[lvl];
      const skip1 = pLoc - pIdxs[lvl];
      const skip2 = up.downSkips[lvl] + 1 - skip1;
      up.downSkips[lvl] = skip1;
      up.downPtrs[lvl] = me;
      me.downSkips[lvl] = skip2;
      me.upPtrs[lvl] = up;
      me.downPtrs[lvl] = down;
      down.upPtrs[lvl] = me;
      const widthSkip1 = widthLoc - this.widthSkips[lvl];
      const widthSkip2 = up.downSkipWidths[lvl] + newWidth - widthSkip1;
      up.downSkipWidths[lvl] = widthSkip1;
      me.downSkipWidths[lvl] = widthSkip2;
    }
    for (let lvl = newNode.levels; lvl < pNodes.length; lvl++) {
      const up = pNodes[lvl];
      up.downSkips[lvl]++;
      up.downSkipWidths[lvl] += newWidth;
    }
    this.skipList.keyToNodeMap.set(newNode.key, newNode);
    this.skipList._totalWidth += newWidth;
  }
  delete() {
    const elem = this.nodes[0].downPtrs[0];
    const elemWidth = _entryWidth(elem.entry);
    for (let i = 0; i < this.nodes.length; i++) {
      if (i < elem.levels) {
        const up = elem.upPtrs[i];
        const down = elem.downPtrs[i];
        const totalSkip = up.downSkips[i] + elem.downSkips[i] - 1;
        up.downPtrs[i] = down;
        down.upPtrs[i] = up;
        up.downSkips[i] = totalSkip;
        const totalWidthSkip = up.downSkipWidths[i] + elem.downSkipWidths[i] - elemWidth;
        up.downSkipWidths[i] = totalWidthSkip;
      } else {
        const up = this.nodes[i];
        up.downSkips[i]--;
        up.downSkipWidths[i] -= elemWidth;
      }
    }
    this.skipList.keyToNodeMap.delete(elem.key);
    this.skipList._totalWidth -= elemWidth;
  }
  getNode() {
    return this.nodes[0].downPtrs[0];
  }
}
class SkipList {
  static {
    __name(this, "SkipList");
  }
  start;
  end;
  _totalWidth;
  keyToNodeMap;
  constructor() {
    this.start = new Node(null, 1);
    this.end = new Node(null, 1, null, null);
    this._totalWidth = 0;
    this.keyToNodeMap = /* @__PURE__ */ new Map();
    this.start.downPtrs[0] = this.end;
    this.end.upPtrs[0] = this.start;
  }
  _getNodeAtOffset(targetOffset) {
    let i = 0;
    let n = this.start;
    let lvl = this.start.levels - 1;
    while (lvl >= 0 && n.downPtrs[lvl]) {
      while (n.downPtrs[lvl] && i + n.downSkipWidths[lvl] <= targetOffset) {
        i += n.downSkipWidths[lvl];
        n = n.downPtrs[lvl];
      }
      lvl--;
    }
    if (n === this.start) return this.start.downPtrs[0] || null;
    if (n === this.end) {
      return targetOffset === this._totalWidth ? this.end.upPtrs[0] || null : null;
    }
    return n;
  }
  _getNodeIndex(node, byWidth) {
    let dist = byWidth ? 0 : -1;
    let n = node;
    while (n !== this.start) {
      const lvl = n.levels - 1;
      n = n.upPtrs[lvl];
      if (byWidth) dist += n.downSkipWidths[lvl];
      else dist += n.downSkips[lvl];
    }
    return dist;
  }
  totalWidth() {
    return this._totalWidth;
  }
  // Returns index of first entry such that entryFunc(entry) is truthy,
  // or length() if no such entry.  Assumes all falsy entries come before
  // all truthy entries.
  search(entryFunc) {
    let low = this.start;
    let lvl = this.start.levels - 1;
    let lowIndex = -1;
    const f = /* @__PURE__ */ __name((node) => {
      if (node === this.start) return false;
      else if (node === this.end) return true;
      else return entryFunc(node.entry);
    }, "f");
    while (lvl >= 0) {
      let nextLow = low.downPtrs[lvl];
      while (!f(nextLow)) {
        lowIndex += low.downSkips[lvl];
        low = nextLow;
        nextLow = low.downPtrs[lvl];
      }
      lvl--;
    }
    return lowIndex + 1;
  }
  length() {
    return this.keyToNodeMap.size;
  }
  atIndex(i) {
    if (i < 0) console.warn(`atIndex(${i})`);
    if (i >= this.keyToNodeMap.size) console.warn(`atIndex(${i}>=${this.keyToNodeMap.size})`);
    return new Point(this, i).getNode().entry;
  }
  // differs from Array.splice() in that new elements are in an array, not varargs
  splice(start, deleteCount, newEntryArray) {
    if (start < 0) console.warn(`splice(${start}, ...)`);
    if (start + deleteCount > this.keyToNodeMap.size) {
      console.warn(`splice(${start}, ${deleteCount}, ...), N=${this.keyToNodeMap.size}`);
      console.warn("%s %s %s", typeof start, typeof deleteCount, typeof this.keyToNodeMap.size);
      console.trace();
    }
    if (!newEntryArray) newEntryArray = [];
    const pt = new Point(this, start);
    for (let i = 0; i < deleteCount; i++) pt.delete();
    for (let i = newEntryArray.length - 1; i >= 0; i--) {
      const entry = newEntryArray[i];
      pt.insert(entry);
    }
  }
  next(entry) {
    return this.keyToNodeMap.get(entry.key).downPtrs[0].entry || null;
  }
  prev(entry) {
    return this.keyToNodeMap.get(entry.key).upPtrs[0].entry || null;
  }
  push(entry) {
    this.splice(this.keyToNodeMap.size, 0, [entry]);
  }
  slice(start, end) {
    if (start === void 0) start = 0;
    else if (start < 0) start += this.keyToNodeMap.size;
    if (end === void 0) end = this.keyToNodeMap.size;
    else if (end < 0) end += this.keyToNodeMap.size;
    if (start < 0) start = 0;
    if (start > this.keyToNodeMap.size) start = this.keyToNodeMap.size;
    if (end < 0) end = 0;
    if (end > this.keyToNodeMap.size) end = this.keyToNodeMap.size;
    if (end <= start) return [];
    let n = this.atIndex(start);
    const array = [n];
    for (let i = 1; i < end - start; i++) {
      n = this.next(n);
      array.push(n);
    }
    return array;
  }
  atKey(key) {
    return this.keyToNodeMap.get(key).entry;
  }
  indexOfKey(key) {
    return this._getNodeIndex(this.keyToNodeMap.get(key));
  }
  indexOfEntry(entry) {
    return this.indexOfKey(entry.key);
  }
  containsKey(key) {
    return this.keyToNodeMap.has(key);
  }
  // gets the last entry starting at or before the offset
  atOffset(offset) {
    return this._getNodeAtOffset(offset).entry;
  }
  keyAtOffset(offset) {
    return this.atOffset(offset).key;
  }
  offsetOfKey(key) {
    return this._getNodeIndex(this.keyToNodeMap.get(key), true);
  }
  offsetOfEntry(entry) {
    return this.offsetOfKey(entry.key);
  }
  setEntryWidth(entry, width) {
    entry.width = width;
    this._totalWidth += this.keyToNodeMap.get(entry.key).propagateWidthChange();
  }
  offsetOfIndex(i) {
    if (i < 0) return 0;
    if (i >= this.keyToNodeMap.size) return this._totalWidth;
    return this.offsetOfEntry(this.atIndex(i));
  }
  indexOfOffset(offset) {
    if (offset <= 0) return 0;
    if (offset >= this._totalWidth) return this.keyToNodeMap.size;
    return this.indexOfEntry(this.atOffset(offset));
  }
}
var skiplist_default = SkipList;
