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
var import_AttributeMap = __toESM(require("./AttributeMap"));
var import_AttributePool = __toESM(require("./AttributePool"));
var import_Changeset = require("./Changeset");
var import_MergingOpAssembler = require("./MergingOpAssembler");
const makeChangesetTracker = /* @__PURE__ */ __name((scheduler, apool, aceCallbacksProvider) => {
  let baseAText = (0, import_Changeset.makeAText)("\n");
  let submittedChangeset = null;
  let userChangeset = (0, import_Changeset.identity)(1);
  let tracking = false;
  let applyingNonUserChanges = false;
  let changeCallback = null;
  let changeCallbackTimeout = null;
  const setChangeCallbackTimeout = /* @__PURE__ */ __name(() => {
    if (changeCallback && changeCallbackTimeout == null) {
      changeCallbackTimeout = scheduler.setTimeout(() => {
        try {
          changeCallback();
        } catch (pseudoError) {
        } finally {
          changeCallbackTimeout = null;
        }
      }, 0);
    }
  }, "setChangeCallbackTimeout");
  let self;
  return self = {
    isTracking: /* @__PURE__ */ __name(() => tracking, "isTracking"),
    setBaseText: /* @__PURE__ */ __name((text) => {
      self.setBaseAttributedText((0, import_Changeset.makeAText)(text), null);
    }, "setBaseText"),
    setBaseAttributedText: /* @__PURE__ */ __name((atext, apoolJsonObj) => {
      aceCallbacksProvider.withCallbacks("setBaseText", (callbacks) => {
        tracking = true;
        baseAText = (0, import_Changeset.cloneAText)(atext);
        if (apoolJsonObj) {
          const wireApool = new import_AttributePool.default().fromJsonable(apoolJsonObj);
          baseAText.attribs = (0, import_Changeset.moveOpsToNewPool)(baseAText.attribs, wireApool, apool);
        }
        submittedChangeset = null;
        userChangeset = (0, import_Changeset.identity)(atext.text.length);
        applyingNonUserChanges = true;
        try {
          callbacks.setDocumentAttributedText(atext);
        } finally {
          applyingNonUserChanges = false;
        }
      });
    }, "setBaseAttributedText"),
    composeUserChangeset: /* @__PURE__ */ __name((c) => {
      if (!tracking) return;
      if (applyingNonUserChanges) return;
      if ((0, import_Changeset.isIdentity)(c)) return;
      userChangeset = (0, import_Changeset.compose)(userChangeset, c, apool);
      setChangeCallbackTimeout();
    }, "composeUserChangeset"),
    applyChangesToBase: /* @__PURE__ */ __name((c, optAuthor, apoolJsonObj) => {
      if (!tracking) return;
      aceCallbacksProvider.withCallbacks("applyChangesToBase", (callbacks) => {
        if (apoolJsonObj) {
          const wireApool = new import_AttributePool.default().fromJsonable(apoolJsonObj);
          c = (0, import_Changeset.moveOpsToNewPool)(c, wireApool, apool);
        }
        baseAText = (0, import_Changeset.applyToAText)(c, baseAText, apool);
        let c2 = c;
        if (submittedChangeset) {
          const oldSubmittedChangeset = submittedChangeset;
          submittedChangeset = (0, import_Changeset.follow)(c, oldSubmittedChangeset, false, apool);
          c2 = (0, import_Changeset.follow)(oldSubmittedChangeset, c, true, apool);
        }
        const preferInsertingAfterUserChanges = true;
        const oldUserChangeset = userChangeset;
        userChangeset = (0, import_Changeset.follow)(
          c2,
          oldUserChangeset,
          preferInsertingAfterUserChanges,
          apool
        );
        const postChange = (0, import_Changeset.follow)(
          oldUserChangeset,
          c2,
          !preferInsertingAfterUserChanges,
          apool
        );
        const preferInsertionAfterCaret = true;
        applyingNonUserChanges = true;
        try {
          callbacks.applyChangesetToDocument(postChange, preferInsertionAfterCaret);
        } finally {
          applyingNonUserChanges = false;
        }
      });
    }, "applyChangesToBase"),
    prepareUserChangeset: /* @__PURE__ */ __name(() => {
      let toSubmit;
      if (submittedChangeset) {
        toSubmit = (0, import_Changeset.compose)(submittedChangeset, userChangeset, apool);
      } else {
        const authorId = window.pad.myUserInfo.userId;
        const cs2 = (0, import_Changeset.unpack)(userChangeset);
        const assem = new import_MergingOpAssembler.MergingOpAssembler();
        for (const op of (0, import_Changeset.deserializeOps)(cs2.ops)) {
          if (op.opcode === "+") {
            const attribs = import_AttributeMap.default.fromString(op.attribs, apool);
            const oldAuthorId = attribs.get("author");
            if (oldAuthorId != null && oldAuthorId !== authorId) {
              attribs.set("author", authorId);
              op.attribs = attribs.toString();
            }
          }
          assem.append(op);
        }
        assem.endDocument();
        userChangeset = (0, import_Changeset.pack)(cs2.oldLen, cs2.newLen, assem.toString(), cs2.charBank);
        (0, import_Changeset.checkRep)(userChangeset);
        if ((0, import_Changeset.isIdentity)(userChangeset)) toSubmit = null;
        else toSubmit = userChangeset;
      }
      let cs = null;
      if (toSubmit) {
        submittedChangeset = toSubmit;
        userChangeset = (0, import_Changeset.identity)((0, import_Changeset.newLen)(toSubmit));
        cs = toSubmit;
      }
      let wireApool = null;
      if (cs) {
        const forWire = (0, import_Changeset.prepareForWire)(cs, apool);
        wireApool = forWire.pool.toJsonable();
        cs = forWire.translated;
      }
      const data = {
        changeset: cs,
        apool: wireApool
      };
      return data;
    }, "prepareUserChangeset"),
    applyPreparedChangesetToBase: /* @__PURE__ */ __name(() => {
      if (!submittedChangeset) {
        throw new Error("applySubmittedChangesToBase: no submitted changes to apply");
      }
      baseAText = (0, import_Changeset.applyToAText)(submittedChangeset, baseAText, apool);
      submittedChangeset = null;
    }, "applyPreparedChangesetToBase"),
    setUserChangeNotificationCallback: /* @__PURE__ */ __name((callback) => {
      changeCallback = callback;
    }, "setUserChangeNotificationCallback"),
    hasUncommittedChanges: /* @__PURE__ */ __name(() => !!(submittedChangeset || !(0, import_Changeset.isIdentity)(userChangeset)), "hasUncommittedChanges")
  };
}, "makeChangesetTracker");
exports.makeChangesetTracker = makeChangesetTracker;
