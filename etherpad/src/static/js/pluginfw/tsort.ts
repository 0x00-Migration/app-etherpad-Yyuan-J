"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const tsort = /* @__PURE__ */ __name((edges) => {
  const nodes = {};
  const sorted = [];
  const visited = {};
  const Node = /* @__PURE__ */ __name(function(id) {
    this.id = id;
    this.afters = [];
  }, "Node");
  edges.forEach((v) => {
    const from = v[0];
    const to = v[1];
    if (!nodes[from]) nodes[from] = new Node(from);
    if (!nodes[to]) nodes[to] = new Node(to);
    nodes[from].afters.push(to);
  });
  const visit = /* @__PURE__ */ __name((idstr, ancestors) => {
    const node = nodes[idstr];
    const id = node.id;
    if (visited[idstr]) return;
    if (!Array.isArray(ancestors)) ancestors = [];
    ancestors.push(id);
    visited[idstr] = true;
    node.afters.forEach((afterID) => {
      if (ancestors.indexOf(afterID) >= 0) throw new Error(`closed chain : ${afterID} is in ${id}`);
      visit(afterID.toString(), ancestors.map((v) => v));
    });
    sorted.unshift(id);
  }, "visit");
  Object.keys(nodes).forEach(visit);
  return sorted;
}, "tsort");
const tsortTest = /* @__PURE__ */ __name(() => {
  let edges = [
    [1, 2],
    [1, 3],
    [2, 4],
    [3, 4]
  ];
  let sorted = tsort(edges);
  edges = [
    ["A", "B"],
    ["B", "C"],
    ["C", "A"]
  ];
  try {
    sorted = tsort(edges);
    console.log("succeeded", sorted);
  } catch (e) {
    console.log(e.message);
  }
  const max = 100;
  const iteration = 30;
  const randomInt = /* @__PURE__ */ __name((max2) => Math.floor(Math.random() * max2) + 1, "randomInt");
  edges = (() => {
    const ret = [];
    let i = 0;
    while (i++ < iteration) ret.push([randomInt(max), randomInt(max)]);
    return ret;
  })();
  try {
    sorted = tsort(edges);
    console.log("succeeded", sorted);
  } catch (e) {
    console.log("failed", e.message);
  }
}, "tsortTest");
if (typeof exports === "object" && exports === exports) {
  module.exports = tsort;
  if (process.argv[1] === __filename) tsortTest();
}
