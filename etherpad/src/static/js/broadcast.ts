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
var import_AttributePool = __toESM(require("./AttributePool"));
var import_Changeset = require("./Changeset");
var import_html10n = __toESM(require("./vendors/html10n"));
const makeCSSManager = require("./cssmanager").makeCSSManager;
const domline = require("./domline").domline;
const attributes = require("./attributes");
const linestylefilter = require("./linestylefilter").linestylefilter;
const colorutils = require("./colorutils").colorutils;
const _ = require("./underscore");
const hooks = require("./pluginfw/hooks");
const loadBroadcastJS = /* @__PURE__ */ __name((socket, sendSocketMsg, fireWhenAllScriptsAreLoaded, BroadcastSlider) => {
  let goToRevisionIfEnabledCount = 0;
  let changesetLoader = void 0;
  const debugLog = /* @__PURE__ */ __name((...args) => {
    try {
      if (window.console) console.log(...args);
    } catch (e) {
      if (window.console) console.log("error printing: ", e);
    }
  }, "debugLog");
  const padContents = window.padContents = {
    currentRevision: clientVars.collab_client_vars.rev,
    currentTime: clientVars.collab_client_vars.time,
    currentLines: (0, import_Changeset.splitTextLines)(clientVars.collab_client_vars.initialAttributedText.text),
    currentDivs: null,
    // to be filled in once the dom loads
    apool: new import_AttributePool.default().fromJsonable(clientVars.collab_client_vars.apool),
    alines: (0, import_Changeset.splitAttributionLines)(
      clientVars.collab_client_vars.initialAttributedText.attribs,
      clientVars.collab_client_vars.initialAttributedText.text
    ),
    // generates a jquery element containing HTML for a line
    lineToElement(line, aline) {
      const element = document.createElement("div");
      const emptyLine = line === "\n";
      const domInfo = domline.createDomLine(!emptyLine, true);
      linestylefilter.populateDomLine(line, aline, this.apool, domInfo);
      domInfo.prepareForAdd();
      element.className = domInfo.node.className;
      element.innerHTML = domInfo.node.innerHTML;
      element.id = Math.random();
      return $(element);
    },
    // splice the lines
    splice(start, numRemoved, ...newLines) {
      for (let i = start; i < start + numRemoved && i < this.currentDivs.length; i++) {
        this.currentDivs[i].remove();
      }
      this.currentDivs.splice(start, numRemoved);
      const newDivs = [];
      for (let i = 0; i < newLines.length; i++) {
        newDivs.push(this.lineToElement(newLines[i], this.alines[start + i]));
      }
      let startDiv = this.currentDivs[start - 1] || null;
      for (let i = 0; i < newDivs.length; i++) {
        if (startDiv) {
          startDiv.after(newDivs[i]);
        } else {
          $("#innerdocbody").prepend(newDivs[i]);
        }
        startDiv = newDivs[i];
      }
      this.currentDivs.splice(start, 0, ...newDivs);
      this.currentLines.splice(start, numRemoved, ...newLines);
    },
    // returns the contents of the specified line I
    get(i) {
      return this.currentLines[i];
    },
    // returns the number of lines in the document
    length() {
      return this.currentLines.length;
    },
    getActiveAuthors() {
      const authorIds = /* @__PURE__ */ new Set();
      for (const aline of this.alines) {
        for (const op of (0, import_Changeset.deserializeOps)(aline)) {
          for (const [k, v] of attributes.attribsFromString(op.attribs, this.apool)) {
            if (k !== "author") continue;
            if (v) authorIds.add(v);
          }
        }
      }
      return [...authorIds].sort();
    }
  };
  const targetBody = document.getElementById("innerdocbody");
  const sideDiv = document.getElementById("sidediv");
  const sideDivInner = document.getElementById("sidedivinner");
  const appendNewSideDivLine = /* @__PURE__ */ __name(() => {
    const lineDiv = document.createElement("div");
    sideDivInner.appendChild(lineDiv);
    const lineSpan = document.createElement("span");
    lineSpan.classList.add("line-number");
    lineSpan.appendChild(document.createTextNode(sideDivInner.children.length));
    lineDiv.appendChild(lineSpan);
  }, "appendNewSideDivLine");
  const updateLineNumbers = /* @__PURE__ */ __name(() => {
    if (!targetBody || !sideDiv || !sideDivInner) return;
    const lineOffsets = [];
    const lineHeights = [];
    const innerdocbodyStyles = getComputedStyle(targetBody);
    const defaultLineHeight = parseInt(innerdocbodyStyles.lineHeight);
    for (const docLine of targetBody.children) {
      let height;
      const nextDocLine = docLine.nextElementSibling;
      if (nextDocLine) {
        height = nextDocLine.offsetTop - docLine.offsetTop;
      } else {
        height = docLine.clientHeight || docLine.offsetHeight;
      }
      lineOffsets.push(height);
      if (docLine.clientHeight !== defaultLineHeight && docLine.firstElementChild != null) {
        const elementStyle = window.getComputedStyle(docLine.firstElementChild);
        const lineHeight = parseInt(elementStyle.getPropertyValue("line-height"));
        const marginBottom = parseInt(elementStyle.getPropertyValue("margin-bottom"));
        lineHeights.push(lineHeight + marginBottom);
      } else {
        lineHeights.push(defaultLineHeight);
      }
    }
    const newNumLines = Math.max(targetBody.children.length, 1);
    while (sideDivInner.children.length < newNumLines) appendNewSideDivLine();
    while (sideDivInner.children.length > newNumLines) sideDivInner.lastElementChild.remove();
    for (const [i, sideDivLine] of Array.prototype.entries.call(sideDivInner.children)) {
      sideDivLine.style.height = `${lineOffsets[i]}px`;
      sideDivLine.style.lineHeight = `${lineHeights[i]}px`;
    }
    $(sideDiv).addClass("sidedivdelayed");
  }, "updateLineNumbers");
  let lineNumberUpdatePending = false;
  const scheduleLineNumberUpdate = /* @__PURE__ */ __name(() => {
    if (lineNumberUpdatePending) return;
    lineNumberUpdatePending = true;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        lineNumberUpdatePending = false;
        updateLineNumbers();
      });
    });
  }, "scheduleLineNumberUpdate");
  const applyChangeset = /* @__PURE__ */ __name((changeset, revision, preventSliderMovement, timeDelta) => {
    if (!preventSliderMovement) {
      goToRevisionIfEnabledCount++;
      BroadcastSlider.setSliderPosition(revision);
    }
    if (!(0, import_Changeset.isIdentity)(changeset)) {
      const oldAlines = padContents.alines.slice();
      try {
        (0, import_Changeset.mutateAttributionLines)(changeset, padContents.alines, padContents.apool);
      } catch (e) {
        debugLog(e);
      }
      if ($("#options-followContents").is(":checked") || $("#options-followContents").prop("checked")) {
        let lineChanged;
        _.some(oldAlines, (line, index) => {
          if (line !== padContents.alines[index]) {
            lineChanged = index;
            return true;
          }
        });
        if (lineChanged === void 0) {
          const [op] = (0, import_Changeset.deserializeOps)((0, import_Changeset.unpack)(changeset).ops);
          lineChanged = op != null && op.opcode === "=" ? op.lines : 0;
        }
        const goToLineNumber = /* @__PURE__ */ __name((lineNumber) => {
          const line = $("#innerdocbody").find(`div:nth-child(${lineNumber + 1})`);
          const newY = $(line)[0].offsetTop;
          const ecb = document.getElementById("editorcontainerbox");
          if (ecb.scrollTo) {
            ecb.scrollTo({ top: newY, behavior: "auto" });
          } else {
            $("#editorcontainerbox").scrollTop(newY);
          }
        }, "goToLineNumber");
        goToLineNumber(lineChanged);
      }
      (0, import_Changeset.mutateTextLines)(changeset, padContents);
    }
    padContents.currentRevision = revision;
    padContents.currentTime += timeDelta;
    scheduleLineNumberUpdate();
    updateTimer();
    const authors = _.map(padContents.getActiveAuthors(), (name) => authorData[name]);
    BroadcastSlider.setAuthors(authors);
  }, "applyChangeset");
  const loadedNewChangeset = /* @__PURE__ */ __name((changesetForward, changesetBackward, revision, timeDelta) => {
    const revisionInfo = window.revisionInfo;
    const broadcasting = BroadcastSlider.getSliderPosition() === revisionInfo.latest;
    revisionInfo.addChangeset(
      revision,
      revision + 1,
      changesetForward,
      changesetBackward,
      timeDelta
    );
    BroadcastSlider.setSliderLength(revisionInfo.latest);
    if (broadcasting) {
      applyChangeset(changesetForward, revision + 1, false, timeDelta);
    }
  }, "loadedNewChangeset");
  const updateTimer = /* @__PURE__ */ __name(() => {
    const zpad = /* @__PURE__ */ __name((str, length) => {
      str = `${str}`;
      while (str.length < length) str = `0${str}`;
      return str;
    }, "zpad");
    const date = new Date(padContents.currentTime);
    const dateFormat = /* @__PURE__ */ __name(() => {
      const month = zpad(date.getMonth() + 1, 2);
      const day = zpad(date.getDate(), 2);
      const year = date.getFullYear();
      const hours = zpad(date.getHours(), 2);
      const minutes = zpad(date.getMinutes(), 2);
      const seconds = zpad(date.getSeconds(), 2);
      return import_html10n.default.get("timeslider.dateformat", {
        day,
        month,
        year,
        hours,
        minutes,
        seconds
      });
    }, "dateFormat");
    $("#timer").html(dateFormat());
    const revisionDate = import_html10n.default.get("timeslider.saved", {
      day: date.getDate(),
      month: [
        import_html10n.default.get("timeslider.month.january"),
        import_html10n.default.get("timeslider.month.february"),
        import_html10n.default.get("timeslider.month.march"),
        import_html10n.default.get("timeslider.month.april"),
        import_html10n.default.get("timeslider.month.may"),
        import_html10n.default.get("timeslider.month.june"),
        import_html10n.default.get("timeslider.month.july"),
        import_html10n.default.get("timeslider.month.august"),
        import_html10n.default.get("timeslider.month.september"),
        import_html10n.default.get("timeslider.month.october"),
        import_html10n.default.get("timeslider.month.november"),
        import_html10n.default.get("timeslider.month.december")
      ][date.getMonth()],
      year: date.getFullYear()
    });
    $("#revision_date").html(revisionDate);
  }, "updateTimer");
  updateTimer();
  const goToRevision = /* @__PURE__ */ __name((newRevision) => {
    padContents.targetRevision = newRevision;
    const path = window.revisionInfo.getPath(padContents.currentRevision, newRevision);
    hooks.aCallAll("goToRevisionEvent", {
      rev: newRevision
    });
    if (path.status === "complete") {
      const cs = path.changesets;
      let changeset = cs[0];
      let timeDelta = path.times[0];
      for (let i = 1; i < cs.length; i++) {
        changeset = (0, import_Changeset.compose)(changeset, cs[i], padContents.apool);
        timeDelta += path.times[i];
      }
      if (changeset) {
        applyChangeset(changeset, path.rev, true, timeDelta);
      }
    } else if (path.status === "partial") {
      const update = /* @__PURE__ */ __name((start, end) => {
        goToRevision(padContents.targetRevision);
      }, "update");
      const cs = path.changesets;
      let changeset = cs[0];
      let timeDelta = path.times[0];
      for (let i = 1; i < cs.length; i++) {
        changeset = (0, import_Changeset.compose)(changeset, cs[i], padContents.apool);
        timeDelta += path.times[i];
      }
      if (changeset) {
        applyChangeset(changeset, path.rev, true, timeDelta);
      }
      loadChangesetsForRevision(newRevision, update);
      loadChangesetsForRevision(padContents.currentRevision);
    }
    const authors = _.map(padContents.getActiveAuthors(), (name) => authorData[name]);
    BroadcastSlider.setAuthors(authors);
  }, "goToRevision");
  const loadChangesetsForRevision = /* @__PURE__ */ __name((revision, callback) => {
    if (BroadcastSlider.getSliderLength() > 1e4) {
      const start2 = Math.floor(revision / 1e4) * 1e4;
      changesetLoader.queueUp(start2, 100);
    }
    if (BroadcastSlider.getSliderLength() > 1e3) {
      const start2 = Math.floor(revision / 1e3) * 1e3;
      changesetLoader.queueUp(start2, 10);
    }
    const start = Math.floor(revision / 100) * 100;
    changesetLoader.queueUp(start, 1, callback);
  }, "loadChangesetsForRevision");
  changesetLoader = {
    running: false,
    resolved: [],
    requestQueue1: [],
    requestQueue2: [],
    requestQueue3: [],
    reqCallbacks: [],
    queueUp(revision, width, callback) {
      if (revision < 0) revision = 0;
      if (this.resolved.indexOf(`${revision}_${width}`) !== -1) {
        return;
      }
      this.resolved.push(`${revision}_${width}`);
      const requestQueue = width === 1 ? this.requestQueue3 : width === 10 ? this.requestQueue2 : this.requestQueue1;
      requestQueue.push(
        {
          rev: revision,
          res: width,
          callback
        }
      );
      if (!this.running) {
        this.running = true;
        setTimeout(() => this.loadFromQueue(), 10);
      }
    },
    loadFromQueue() {
      const requestQueue = this.requestQueue1.length > 0 ? this.requestQueue1 : this.requestQueue2.length > 0 ? this.requestQueue2 : this.requestQueue3.length > 0 ? this.requestQueue3 : null;
      if (!requestQueue) {
        this.running = false;
        return;
      }
      const request = requestQueue.pop();
      const granularity = request.res;
      const callback = request.callback;
      const start = request.rev;
      const requestID = Math.floor(Math.random() * 1e5);
      sendSocketMsg("CHANGESET_REQ", {
        start,
        granularity,
        requestID
      });
      this.reqCallbacks[requestID] = callback;
    },
    handleSocketResponse(message) {
      const start = message.data.start;
      const granularity = message.data.granularity;
      const callback = this.reqCallbacks[message.data.requestID];
      delete this.reqCallbacks[message.data.requestID];
      this.handleResponse(message.data, start, granularity, callback);
      setTimeout(() => this.loadFromQueue(), 10);
    },
    handleResponse: /* @__PURE__ */ __name((data, start, granularity, callback) => {
      const pool = new import_AttributePool.default().fromJsonable(data.apool);
      for (let i = 0; i < data.forwardsChangesets.length; i++) {
        const astart = start + i * granularity - 1;
        let aend = start + (i + 1) * granularity - 1;
        if (aend > data.actualEndNum - 1) aend = data.actualEndNum - 1;
        const forwardcs = (0, import_Changeset.moveOpsToNewPool)(data.forwardsChangesets[i], pool, padContents.apool);
        const backwardcs = (0, import_Changeset.moveOpsToNewPool)(data.backwardsChangesets[i], pool, padContents.apool);
        window.revisionInfo.addChangeset(astart, aend, forwardcs, backwardcs, data.timeDeltas[i]);
      }
      if (callback) callback(start - 1, start + data.forwardsChangesets.length * granularity - 1);
    }, "handleResponse"),
    handleMessageFromServer(obj) {
      if (obj.type === "COLLABROOM") {
        obj = obj.data;
        if (obj.type === "NEW_CHANGES") {
          const changeset = (0, import_Changeset.moveOpsToNewPool)(
            obj.changeset,
            new import_AttributePool.default().fromJsonable(obj.apool),
            padContents.apool
          );
          let changesetBack = (0, import_Changeset.inverse)(
            obj.changeset,
            padContents.currentLines,
            padContents.alines,
            padContents.apool
          );
          changesetBack = (0, import_Changeset.moveOpsToNewPool)(
            changesetBack,
            new import_AttributePool.default().fromJsonable(obj.apool),
            padContents.apool
          );
          loadedNewChangeset(changeset, changesetBack, obj.newRev - 1, obj.timeDelta);
        } else if (obj.type === "NEW_AUTHORDATA") {
          const authorMap = {};
          authorMap[obj.author] = obj.data;
          receiveAuthorData(authorMap);
          const authors = _.map(padContents.getActiveAuthors(), (name) => authorData[name]);
          BroadcastSlider.setAuthors(authors);
        } else if (obj.type === "NEW_SAVEDREV") {
          const savedRev = obj.savedRev;
          BroadcastSlider.addSavedRevision(savedRev.revNum, savedRev);
        }
        hooks.callAll(`handleClientTimesliderMessage_${obj.type}`, { payload: obj });
      } else if (obj.type === "CHANGESET_REQ") {
        this.handleSocketResponse(obj);
      } else {
        debugLog(`Unknown message type: ${obj.type}`);
      }
    }
  };
  fireWhenAllScriptsAreLoaded.push(() => {
    padContents.currentDivs = [];
    $("#innerdocbody").html("");
    for (let i = 0; i < padContents.currentLines.length; i++) {
      const div = padContents.lineToElement(padContents.currentLines[i], padContents.alines[i]);
      padContents.currentDivs.push(div);
      $("#innerdocbody").append(div);
    }
    updateLineNumbers();
    scheduleLineNumberUpdate();
    $(window).on("resize", scheduleLineNumberUpdate);
    window.addEventListener("load", scheduleLineNumberUpdate, { once: true });
    document.fonts?.ready?.then(scheduleLineNumberUpdate);
    $("#viewfontmenu").on("change", () => window.setTimeout(scheduleLineNumberUpdate, 0));
  });
  const goToRevisionIfEnabled = /* @__PURE__ */ __name((...args) => {
    if (goToRevisionIfEnabledCount > 0) {
      goToRevisionIfEnabledCount--;
    } else {
      goToRevision(...args);
    }
  }, "goToRevisionIfEnabled");
  BroadcastSlider.onSlider(goToRevisionIfEnabled);
  const dynamicCSS = makeCSSManager(document.querySelector('style[title="dynamicsyntax"]').sheet);
  const authorData = {};
  const receiveAuthorData = /* @__PURE__ */ __name((newAuthorData) => {
    for (const [author, data] of Object.entries(newAuthorData)) {
      const bgcolor = typeof data.colorId === "number" ? clientVars.colorPalette[data.colorId] : data.colorId;
      if (bgcolor) {
        const selector = dynamicCSS.selectorStyle(`.authorColors .${linestylefilter.getAuthorClassName(author)}`);
        selector.backgroundColor = bgcolor;
        selector.color = colorutils.luminosity(colorutils.css2triple(bgcolor)) < 0.5 ? "#ffffff" : "#000000";
      }
      authorData[author] = data;
    }
  }, "receiveAuthorData");
  receiveAuthorData(clientVars.collab_client_vars.historicalAuthorData);
  return changesetLoader;
}, "loadBroadcastJS");
exports.loadBroadcastJS = loadBroadcastJS;
