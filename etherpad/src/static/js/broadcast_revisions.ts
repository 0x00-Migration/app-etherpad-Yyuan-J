"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const loadBroadcastRevisionsJS = /* @__PURE__ */ __name(() => {
  function Revision(revNum) {
    this.rev = revNum;
    this.changesets = [];
  }
  __name(Revision, "Revision");
  Revision.prototype.addChangeset = function(destIndex, changeset, timeDelta) {
    const changesetWrapper = {
      deltaRev: destIndex - this.rev,
      deltaTime: timeDelta,
      getValue: /* @__PURE__ */ __name(() => changeset, "getValue")
    };
    this.changesets.push(changesetWrapper);
    this.changesets.sort((a, b) => b.deltaRev - a.deltaRev);
  };
  const revisionInfo = {};
  revisionInfo.addChangeset = function(fromIndex, toIndex, changeset, backChangeset, timeDelta) {
    const startRevision = this[fromIndex] || this.createNew(fromIndex);
    const endRevision = this[toIndex] || this.createNew(toIndex);
    startRevision.addChangeset(toIndex, changeset, timeDelta);
    endRevision.addChangeset(fromIndex, backChangeset, -1 * timeDelta);
  };
  revisionInfo.latest = clientVars.collab_client_vars.rev || -1;
  revisionInfo.createNew = function(index) {
    this[index] = new Revision(index);
    if (index > this.latest) {
      this.latest = index;
    }
    return this[index];
  };
  revisionInfo.getPath = function(fromIndex, toIndex) {
    const changesets = [];
    const spans = [];
    const times = [];
    let elem = this[fromIndex] || this.createNew(fromIndex);
    if (elem.changesets.length !== 0 && fromIndex !== toIndex) {
      const reverse = !(fromIndex < toIndex);
      while (elem.rev < toIndex && !reverse || elem.rev > toIndex && reverse) {
        let couldNotContinue = false;
        const oldRev = elem.rev;
        for (let i = reverse ? elem.changesets.length - 1 : 0; reverse ? i >= 0 : i < elem.changesets.length; i += reverse ? -1 : 1) {
          if (elem.changesets[i].deltaRev < 0 && !reverse || elem.changesets[i].deltaRev > 0 && reverse) {
            couldNotContinue = true;
            break;
          }
          if (elem.rev + elem.changesets[i].deltaRev <= toIndex && !reverse || elem.rev + elem.changesets[i].deltaRev >= toIndex && reverse) {
            const topush = elem.changesets[i];
            changesets.push(topush.getValue());
            spans.push(elem.changesets[i].deltaRev);
            times.push(topush.deltaTime);
            elem = this[elem.rev + elem.changesets[i].deltaRev];
            break;
          }
        }
        if (couldNotContinue || oldRev === elem.rev) break;
      }
    }
    let status = "partial";
    if (elem.rev === toIndex) status = "complete";
    return {
      fromRev: fromIndex,
      rev: elem.rev,
      status,
      changesets,
      spans,
      times
    };
  };
  window.revisionInfo = revisionInfo;
}, "loadBroadcastRevisionsJS");
exports.loadBroadcastRevisionsJS = loadBroadcastRevisionsJS;
