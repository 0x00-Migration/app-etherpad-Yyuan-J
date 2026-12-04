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
var __toCommonJS = (mod2) => __copyProps(__defProp({}, "__esModule", { value: true }), mod2);
var SecretRotator_exports = {};
__export(SecretRotator_exports, {
  SecretRotator: () => SecretRotator,
  default: () => SecretRotator_default
});
module.exports = __toCommonJS(SecretRotator_exports);
const { Buffer: Buffer2 } = require("buffer");
const crypto = require("./crypto");
const db = require("../db/DB");
const log4js = require("log4js");
class Kdf {
  static {
    __name(this, "Kdf");
  }
  async generateParams() {
    throw new Error("not implemented");
  }
  async derive(params, info) {
    throw new Error("not implemented");
  }
}
class LegacyStaticSecret extends Kdf {
  static {
    __name(this, "LegacyStaticSecret");
  }
  async derive(params, info) {
    return params;
  }
}
class Hkdf extends Kdf {
  static {
    __name(this, "Hkdf");
  }
  _digest;
  _keyLen;
  constructor(digest, keyLen) {
    super();
    this._digest = digest;
    this._keyLen = keyLen;
  }
  async generateParams() {
    const [secret, salt] = (await Promise.all([
      crypto.randomBytes(this._keyLen),
      crypto.randomBytes(this._keyLen)
    ])).map((b) => b.toString("hex"));
    return { digest: this._digest, keyLen: this._keyLen, salt, secret };
  }
  async derive(p, info) {
    return Buffer2.from(
      await crypto.hkdf(p.digest, p.secret, p.salt, info, p.keyLen)
    ).toString("hex");
  }
}
const algorithms = [
  new LegacyStaticSecret(),
  new Hkdf("sha256", 32)
];
const defaultAlgId = algorithms.length - 1;
const mod = /* @__PURE__ */ __name((a, n) => (a % n + n) % n, "mod");
const intervalStart = /* @__PURE__ */ __name((t, interval) => t - mod(t, interval), "intervalStart");
class SecretRotator {
  static {
    __name(this, "SecretRotator");
  }
  secrets;
  _dbPrefix;
  _interval;
  _legacyStaticSecret;
  _lifetime;
  _logger;
  _updateTimeout;
  _t;
  /**
   * @param {string} dbPrefix - Database key prefix to use for tracking secret metadata.
   * @param {number} interval - How often to rotate in a new secret.
   * @param {number} lifetime - How long after the end of an interval before the secret is no longer
   *     useful.
   * @param {string} [legacyStaticSecret] - Optional secret to facilitate migration to secret
   *     rotation. If the oldest known secret starts after `lifetime` ago, this secret will cover
   *     the time period starting `lifetime` ago and ending at the start of that secret.
   */
  constructor(dbPrefix, interval, lifetime, legacyStaticSecret = null) {
    this.secrets = [];
    Object.defineProperty(this, "secrets", { writable: false });
    if (/[*:%]/.test(dbPrefix)) throw new Error(`dbPrefix contains an invalid char: ${dbPrefix}`);
    this._dbPrefix = dbPrefix;
    this._interval = interval;
    this._legacyStaticSecret = legacyStaticSecret;
    this._lifetime = lifetime;
    this._logger = log4js.getLogger(`secret-rotation ${dbPrefix}`);
    this._logger.debug(`new secret rotator (interval ${interval}, lifetime: ${lifetime})`);
    this._updateTimeout = null;
    this._t = { now: Date.now.bind(Date), setTimeout, clearTimeout, algorithms };
  }
  async _publish(params, id = null) {
    if (id == null) id = `${this._dbPrefix}:${(await crypto.randomBytes(32)).toString("hex")}`;
    await db.set(id, params);
    return id;
  }
  async start() {
    this._logger.debug("starting secret rotation");
    if (this._updateTimeout != null) return;
    await this._update();
  }
  stop() {
    this._logger.debug("stopping secret rotation");
    this._t.clearTimeout(this._updateTimeout);
    this._updateTimeout = null;
  }
  async _deriveSecrets(p, now) {
    this._logger.debug("deriving secrets from", p);
    if (!p.interval) return [await algorithms[p.algId].derive(p.algParams, null)];
    const t0 = intervalStart(now, p.interval);
    const tA = intervalStart(p.start - p.interval, p.interval);
    const tZ = intervalStart(p.end - 1, p.interval);
    this._logger.debug("now:", now, "t0:", t0, "tA:", tA, "tZ:", tZ);
    const tNs = [];
    const expired = /* @__PURE__ */ __name((tN) => now >= tN + 2 * p.interval + p.lifetime, "expired");
    for (let tN = Math.min(t0, tZ); tN >= tA && !expired(tN); tN -= p.interval) tNs.push(tN);
    if (t0 + p.interval <= tZ) tNs.push(t0 + p.interval);
    this._logger.debug("deriving secrets for intervals with start times:", tNs);
    return await Promise.all(
      tNs.map(async (tN) => await algorithms[p.algId].derive(p.algParams, `${tN}`))
    );
  }
  async _update() {
    const now = this._t.now();
    const t0 = intervalStart(now, this._interval);
    let next = t0 + this._interval;
    let legacyEnd = now;
    const dbKeys = await db.findKeys(`${this._dbPrefix}:*`, null) || [];
    let currentParams = null;
    let currentId = null;
    const dbWrites = [];
    const allParams = [];
    const legacyParams = [];
    await Promise.all(dbKeys.map(async (dbKey) => {
      const p = await db.get(dbKey);
      if (p.algId === 0 && p.algParams === this._legacyStaticSecret) legacyParams.push(p);
      if (p.start < legacyEnd) legacyEnd = p.start;
      if (now >= p.end + p.lifetime + (p.interval || this._interval)) {
        dbWrites.push(db.remove(dbKey));
        dbWrites[dbWrites.length - 1].catch(() => {
        });
        return;
      }
      const t1 = p.interval && intervalStart(now, p.interval) + p.interval;
      const tA = intervalStart(p.start, p.interval);
      if (p.interval) next = Math.min(next, t1);
      if (p.interval && p.interval === this._interval && p.lifetime === this._lifetime && tA <= t1 && p.end > now && (currentParams == null || p.start > currentParams.start)) {
        if (currentParams) allParams.push(currentParams);
        currentParams = p;
        currentId = dbKey;
      } else {
        allParams.push(p);
      }
    }));
    if (this._legacyStaticSecret && now < legacyEnd + this._lifetime + this._interval && !legacyParams.find((p) => p.end + p.lifetime >= legacyEnd + this._lifetime)) {
      const d = new Date(legacyEnd).toJSON();
      this._logger.debug(`adding legacy static secret for ${d} with lifetime ${this._lifetime}`);
      const p = {
        algId: 0,
        algParams: this._legacyStaticSecret,
        // The start time is equal to the end time so that this legacy secret does not affect the
        // end times of any legacy secrets published by other instances.
        start: legacyEnd,
        end: legacyEnd,
        interval: null,
        lifetime: this._lifetime
      };
      allParams.push(p);
      dbWrites.push(this._publish(p));
      dbWrites[dbWrites.length - 1].catch(() => {
      });
    }
    if (currentParams == null) {
      currentParams = {
        algId: defaultAlgId,
        algParams: await algorithms[defaultAlgId].generateParams(),
        start: now,
        end: now,
        // Extended below.
        interval: this._interval,
        lifetime: this._lifetime
      };
    }
    currentParams.end = Math.max(currentParams.end, t0 + 2 * this._interval);
    dbWrites.push(this._publish(currentParams, currentId));
    dbWrites[dbWrites.length - 1].catch(() => {
    });
    const secrets = await this._deriveSecrets(currentParams, now);
    await Promise.all(
      allParams.map(async (p) => secrets.push(...await this._deriveSecrets(p, now)))
    );
    this.secrets.length = 0;
    this.secrets.push(...secrets);
    this._logger.debug("active secrets:", this.secrets);
    await Promise.all(dbWrites);
    this._updateTimeout = this._t.setTimeout(async () => await this._update(), next - this._t.now());
  }
}
var SecretRotator_default = SecretRotator;
