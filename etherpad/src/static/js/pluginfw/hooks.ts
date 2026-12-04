"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const pluginDefs = require("./plugin_defs");
exports.deprecationNotices = {};
const deprecationWarned = {};
const checkDeprecation = /* @__PURE__ */ __name((hook) => {
  const notice = exports.deprecationNotices[hook.hook_name];
  if (notice == null) return;
  if (deprecationWarned[hook.hook_fn_name]) return;
  console.warn(`${hook.hook_name} hook used by the ${hook.part.plugin} plugin (${hook.hook_fn_name}) is deprecated: ${notice}`);
  deprecationWarned[hook.hook_fn_name] = true;
}, "checkDeprecation");
const attachCallback = /* @__PURE__ */ __name((p, cb) => p.then(
  (val) => cb(null, val),
  // Callbacks often only check the truthiness, not the nullness, of the first parameter. To avoid
  // problems, always pass a truthy value as the first argument if the Promise is rejected.
  (err) => cb(err || new Error(err))
), "attachCallback");
const normalizeValue = /* @__PURE__ */ __name((val) => {
  if (val === void 0) return [];
  if (Array.isArray(val)) return val;
  return [val];
}, "normalizeValue");
const flatten1 = /* @__PURE__ */ __name((array) => array.reduce((a, b) => a.concat(b), []), "flatten1");
const callHookFnSync = /* @__PURE__ */ __name((hook, context) => {
  checkDeprecation(hook);
  let outcome;
  let doubleSettleErr;
  const settle = /* @__PURE__ */ __name((err, val2, how) => {
    doubleSettleErr = null;
    const state = err == null ? "resolved" : "rejected";
    if (outcome != null) {
      const action = err == null ? "resolve" : "reject";
      const msg = `DOUBLE SETTLE BUG IN HOOK FUNCTION (plugin: ${hook.part.plugin}, function name: ${hook.hook_fn_name}, hook: ${hook.hook_name}): Attempt to ${action} via ${how} but it already ${outcome.state} via ${outcome.how}. Ignoring this attempt to ${action}.`;
      console.error(msg);
      if (state !== outcome.state || (err == null ? val2 !== outcome.val : err !== outcome.err)) {
        doubleSettleErr = new Error(msg);
        throw doubleSettleErr;
      }
      return;
    }
    outcome = { state, err, val: val2, how };
    if (val2 && typeof val2.then === "function") {
      console.error(`PROHIBITED PROMISE BUG IN HOOK FUNCTION (plugin: ${hook.part.plugin}, function name: ${hook.hook_fn_name}, hook: ${hook.hook_name}): The hook function provided a "thenable" (e.g., a Promise) which is prohibited because the hook expects to get the value synchronously.`);
    }
  }, "settle");
  const callback = /* @__PURE__ */ __name((ret) => {
    settle(null, ret, "callback");
  }, "callback");
  let val;
  try {
    val = hook.hook_fn(hook.hook_name, context, callback);
  } catch (err) {
    if (err === doubleSettleErr) throw err;
    try {
      settle(err, null, "thrown exception");
    } catch (doubleSettleErr2) {
      Promise.resolve().then(() => {
        throw doubleSettleErr2;
      });
    }
    throw err;
  }
  if (val === void 0) {
    if (outcome != null) return outcome.val;
    if (hook.hook_fn.length >= 3) {
      console.error(`UNSETTLED FUNCTION BUG IN HOOK FUNCTION (plugin: ${hook.part.plugin}, function name: ${hook.hook_fn_name}, hook: ${hook.hook_name}): The hook function neither called the callback nor returned a non-undefined value. This is prohibited because it will result in freezes when a future version of Etherpad updates the hook to support asynchronous behavior.`);
    } else {
    }
  }
  settle(null, val, "returned value");
  return outcome.val;
}, "callHookFnSync");
exports.callAll = (hookName, context) => {
  if (context == null) context = {};
  const hooks = pluginDefs.hooks[hookName] || [];
  return flatten1(hooks.map((hook) => normalizeValue(callHookFnSync(hook, context))));
};
const callHookFnAsync = /* @__PURE__ */ __name(async (hook, context) => {
  checkDeprecation(hook);
  return await new Promise((resolve, reject) => {
    let outcome;
    const settle = /* @__PURE__ */ __name((err, val, how) => {
      const state = err == null ? "resolved" : "rejected";
      if (outcome != null) {
        const action = err == null ? "resolve" : "reject";
        const msg = `DOUBLE SETTLE BUG IN HOOK FUNCTION (plugin: ${hook.part.plugin}, function name: ${hook.hook_fn_name}, hook: ${hook.hook_name}): Attempt to ${action} via ${how} but it already ${outcome.state} via ${outcome.how}. Ignoring this attempt to ${action}.`;
        console.error(msg);
        if (state !== outcome.state || (err == null ? val !== outcome.val : err !== outcome.err)) {
          throw new Error(msg);
        }
        return;
      }
      outcome = { state, err, val, how };
      if (err == null) {
        resolve(val);
      } else {
        reject(err);
      }
    }, "settle");
    const callback = /* @__PURE__ */ __name((ret2) => {
      Promise.resolve(ret2).then(
        (val) => settle(null, val, "callback"),
        (err) => settle(err, null, "rejected Promise passed to callback")
      );
    }, "callback");
    let ret;
    try {
      ret = hook.hook_fn(hook.hook_name, context, callback);
    } catch (err) {
      try {
        settle(err, null, "thrown exception");
      } catch (doubleSettleErr) {
        Promise.resolve().then(() => {
          throw doubleSettleErr;
        });
      }
      throw err;
    }
    if (ret === void 0) {
      if (hook.hook_fn.length >= 3) {
        return;
      } else {
      }
    }
    Promise.resolve(ret).then(
      (val) => settle(null, val, "returned value"),
      (err) => settle(err, null, "Promise rejection")
    );
  });
}, "callHookFnAsync");
exports.aCallAll = async (hookName, context, cb = null) => {
  if (cb != null) return await attachCallback(exports.aCallAll(hookName, context), cb);
  if (context == null) context = {};
  const hooks = pluginDefs.hooks[hookName] || [];
  const results = await Promise.all(
    hooks.map(async (hook) => normalizeValue(await callHookFnAsync(hook, context)))
  );
  return flatten1(results);
};
exports.callAllSerial = async (hookName, context) => {
  if (context == null) context = {};
  const hooks = pluginDefs.hooks[hookName] || [];
  const results = [];
  for (const hook of hooks) {
    results.push(normalizeValue(await callHookFnAsync(hook, context)));
  }
  return flatten1(results);
};
exports.callFirst = (hookName, context) => {
  if (context == null) context = {};
  const predicate = /* @__PURE__ */ __name((val) => val.length, "predicate");
  const hooks = pluginDefs.hooks[hookName] || [];
  for (const hook of hooks) {
    const val = normalizeValue(callHookFnSync(hook, context));
    if (predicate(val)) return val;
  }
  return [];
};
exports.aCallFirst = async (hookName, context, cb = null, predicate = null) => {
  if (cb != null) {
    return await attachCallback(exports.aCallFirst(hookName, context, null, predicate), cb);
  }
  if (context == null) context = {};
  if (predicate == null) predicate = /* @__PURE__ */ __name((val) => val.length, "predicate");
  const hooks = pluginDefs.hooks[hookName] || [];
  for (const hook of hooks) {
    const val = normalizeValue(await callHookFnAsync(hook, context));
    if (predicate(val)) return val;
  }
  return [];
};
exports.exportedForTestingOnly = {
  callHookFnAsync,
  callHookFnSync,
  deprecationWarned
};
