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
var import_express_session = __toESM(require("express-session"));
const DB = require("./DB");
const log4js = require("log4js");
const util = require("util");
const logger = log4js.getLogger("SessionStore");
const CLEANUP_INTERVAL_MS = 60 * 60 * 1e3;
const CLEANUP_PAGE_SIZE = 500;
const CLEANUP_MAX_RUNTIME_MS = 10 * 60 * 1e3;
class SessionStore extends import_express_session.default.Store {
  static {
    __name(this, "SessionStore");
  }
  /**
   * @param {?number} [refresh] - How often (in milliseconds) `touch()` will update a session's
   *     database record with the cookie's latest expiration time. If the difference between the
   *     value saved in the database and the actual value is greater than this amount, the database
   *     record will be updated to reflect the actual value. Use this to avoid continual database
   *     writes caused by express-session's rolling=true feature (see
   *     https://github.com/expressjs/session#rolling). A good value is high enough to keep query
   *     rate low but low enough to avoid annoying premature logouts (session invalidation) if
   *     Etherpad is restarted. Use `null` to prevent `touch()` from ever updating the record.
   *     Ignored if the cookie does not expire.
   */
  constructor(refresh = null) {
    super();
    this._refresh = refresh;
    this._expirations = /* @__PURE__ */ new Map();
    this._cleanupTimer = null;
    this._cleanupRunning = false;
    this._timers = globalThis;
  }
  /**
   * Start periodic cleanup of expired/stale sessions from the database.
   * Uses chained setTimeout (not setInterval) to prevent overlapping runs.
   */
  startCleanup() {
    this._scheduleCleanup(5e3);
  }
  _scheduleCleanup(delay) {
    this._cleanupTimer = setTimeout(async () => {
      try {
        await this._cleanup();
      } catch (err) {
        logger.error("Session cleanup error:", err);
      }
      this._scheduleCleanup(CLEANUP_INTERVAL_MS);
    }, delay);
    if (this._cleanupTimer.unref) this._cleanupTimer.unref();
  }
  shutdown() {
    for (const { timeout } of this._expirations.values()) this._timers.clearTimeout(timeout);
    if (this._cleanupTimer) {
      clearTimeout(this._cleanupTimer);
      this._cleanupTimer = null;
    }
  }
  /**
   * Remove expired and empty sessions from the database.
   *
   * - Sessions with an `expires` date in the past are removed (expired).
   * - Sessions with no expiry that contain no data beyond the default cookie are removed.
   *   These are the empty sessions that accumulate indefinitely (bug #5010) — they have
   *   `{cookie: {path: "/", _expires: null, ...}}` and nothing else.
   *
   * Iterates the keyspace in fixed-size pages (CLEANUP_PAGE_SIZE) so a large
   * sessionstorage table (#7830) doesn't load every key into memory at once.
   */
  async _cleanup() {
    const now = Date.now();
    const startMs = Date.now();
    let removed = 0;
    let scanned = 0;
    let after;
    let budgetExhausted = false;
    while (true) {
      const page = await DB.findKeysPaged("sessionstorage:*", null, {
        limit: CLEANUP_PAGE_SIZE,
        ...after != null ? { after } : {}
      });
      if (!page || page.length === 0) break;
      if (after != null && page[0] <= after) {
        logger.error(
          `Session cleanup: paged cursor did not advance (after=${after}, page[0]=${page[0]}); aborting this run to prevent an infinite loop`
        );
        break;
      }
      for (const key of page) {
        scanned++;
        const sess = await DB.get(key);
        if (!sess) {
          await DB.remove(key);
          removed++;
          continue;
        }
        const expires = sess.cookie?.expires;
        if (expires) {
          if (new Date(expires).getTime() <= now) {
            await DB.remove(key);
            removed++;
          }
        } else {
          const hasData = Object.keys(sess).some((k) => k !== "cookie");
          if (!hasData) {
            await DB.remove(key);
            removed++;
          }
        }
      }
      after = page[page.length - 1];
      if (Date.now() - startMs > CLEANUP_MAX_RUNTIME_MS) {
        budgetExhausted = true;
        break;
      }
      await new Promise((resolve) => setImmediate(resolve));
    }
    if (budgetExhausted) {
      logger.warn(
        `Session cleanup: hit ${CLEANUP_MAX_RUNTIME_MS}ms budget after scanning ${scanned} keys (${removed} removed); next scheduled run will continue`
      );
    } else if (removed > 0) {
      logger.info(`Session cleanup: removed ${removed} expired/stale sessions out of ${scanned}`);
    }
  }
  async _updateExpirations(sid, sess, updateDbExp = true) {
    const exp = this._expirations.get(sid) || {};
    this._timers.clearTimeout(exp.timeout);
    const { cookie: { expires } = {} } = sess || {};
    if (expires) {
      const sessExp = new Date(expires).getTime();
      if (updateDbExp) exp.db = sessExp;
      exp.real = Math.max(exp.real || 0, exp.db || 0, sessExp);
      const now = this._timers.Date.now();
      if (exp.real <= now) return await this._destroy(sid);
      if (typeof expires === "string") sess.cookie.expires = new Date(exp.real).toJSON();
      exp.timeout = this._timers.setTimeout(() => {
        const currentExp = this._expirations.get(sid);
        if (currentExp && currentExp.real > this._timers.Date.now()) {
          currentExp.timeout = this._timers.setTimeout(
            () => this._get(sid),
            currentExp.real - this._timers.Date.now()
          );
          return;
        }
        this._get(sid);
      }, exp.real - now);
      this._expirations.set(sid, exp);
    } else {
      this._expirations.delete(sid);
    }
    return sess;
  }
  async _write(sid, sess) {
    await DB.set(`sessionstorage:${sid}`, sess);
  }
  async _get(sid) {
    logger.debug(`GET ${sid}`);
    const s = await DB.get(`sessionstorage:${sid}`);
    return await this._updateExpirations(sid, s);
  }
  async _set(sid, sess) {
    logger.debug(`SET ${sid}`);
    sess = await this._updateExpirations(sid, sess);
    if (sess != null) await this._write(sid, sess);
  }
  async _destroy(sid) {
    logger.debug(`DESTROY ${sid}`);
    this._timers.clearTimeout((this._expirations.get(sid) || {}).timeout);
    this._expirations.delete(sid);
    await DB.remove(`sessionstorage:${sid}`);
  }
  // Note: express-session might call touch() before it calls set() for the first time. Ideally this
  // would behave like set() in that case but it's OK if it doesn't -- express-session will call
  // set() soon enough.
  async _touch(sid, sess) {
    logger.debug(`TOUCH ${sid}`);
    sess = await this._updateExpirations(sid, sess, false);
    if (sess == null) return;
    const exp = this._expirations.get(sid);
    if (exp == null) return;
    if (exp.db != null && (this._refresh == null || exp.real < exp.db + this._refresh)) return;
    await this._write(sid, sess);
    exp.db = new Date(sess.cookie.expires).getTime();
  }
}
for (const m of ["get", "set", "destroy", "touch"]) {
  SessionStore.prototype[m] = util.callbackify(SessionStore.prototype[`_${m}`]);
}
module.exports = SessionStore;
