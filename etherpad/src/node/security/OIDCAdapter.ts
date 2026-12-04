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
var OIDCAdapter_exports = {};
__export(OIDCAdapter_exports, {
  default: () => OIDCAdapter_default
});
module.exports = __toCommonJS(OIDCAdapter_exports);
var import_lru_cache = require("lru-cache");
const options = {
  max: 500,
  sizeCalculation: /* @__PURE__ */ __name((item, key) => 1, "sizeCalculation"),
  maxSize: 5e3,
  ttl: 1e3 * 60 * 5,
  allowStale: false,
  updateAgeOnGet: false,
  updateAgeOnHas: false
};
const epochTime = /* @__PURE__ */ __name((date = Date.now()) => Math.floor(date / 1e3), "epochTime");
const storage = new import_lru_cache.LRUCache(options);
function grantKeyFor(id) {
  return `grant:${id}`;
}
__name(grantKeyFor, "grantKeyFor");
function userCodeKeyFor(userCode) {
  return `userCode:${userCode}`;
}
__name(userCodeKeyFor, "userCodeKeyFor");
class MemoryAdapter {
  static {
    __name(this, "MemoryAdapter");
  }
  name;
  constructor(name) {
    this.name = name;
  }
  key(id) {
    return `${this.name}:${id}`;
  }
  destroy(id) {
    const key = this.key(id);
    const found = storage.get(key);
    const grantId = found?.grantId;
    if (found?.userCode) {
      storage.delete(userCodeKeyFor(found.userCode));
    }
    storage.delete(key);
    if (grantId) {
      const grantKey = grantKeyFor(grantId);
      const tokens = storage.get(grantKey);
      tokens?.forEach((token) => storage.delete(token));
      storage.delete(grantKey);
    }
    return Promise.resolve();
  }
  consume(id) {
    const key = this.key(id);
    const payload = storage.get(key);
    if (payload) {
      payload.consumed = epochTime();
      storage.set(key, payload);
    }
    return Promise.resolve();
  }
  find(id) {
    if (storage.has(this.key(id))) {
      return Promise.resolve(storage.get(this.key(id)));
    }
    return Promise.resolve(void 0);
  }
  findByUserCode(userCode) {
    const id = storage.get(userCodeKeyFor(userCode));
    return this.find(id);
  }
  upsert(id, payload, expiresIn) {
    const key = this.key(id);
    if (payload.grantId) {
      const grantKey = grantKeyFor(payload.grantId);
      const grant = storage.get(grantKey) || [];
      if (!grant.includes(key)) grant.push(key);
      storage.set(grantKey, grant);
    }
    if (payload.userCode) {
      storage.set(userCodeKeyFor(payload.userCode), id);
    }
    storage.set(key, payload, { ttl: expiresIn * 1e3 });
    return Promise.resolve();
  }
  findByUid(uid) {
    for (const [_, value] of storage.entries()) {
      if (typeof value === "object" && "uid" in value && value.uid === uid) {
        return Promise.resolve(value);
      }
    }
    return Promise.resolve(void 0);
  }
  revokeByGrantId(grantId) {
    const grantKey = grantKeyFor(grantId);
    const grant = storage.get(grantKey);
    if (grant) {
      grant.forEach((token) => storage.delete(token));
      storage.delete(grantKey);
    }
    return Promise.resolve();
  }
}
var OIDCAdapter_default = MemoryAdapter;
