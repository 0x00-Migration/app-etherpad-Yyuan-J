"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var import_stampAuthorOnInserts = require("./stampAuthorOnInserts");
const chat = require("./chat").chat;
const hooks = require("./pluginfw/hooks");
const browser = require("./vendors/browser");
let pad = void 0;
const getSocket = /* @__PURE__ */ __name(() => pad && pad.socket, "getSocket");
const getCollabClient = /* @__PURE__ */ __name((ace2editor, serverVars, initialUserInfo, options, _pad) => {
  const editor = ace2editor;
  pad = _pad;
  let rev = serverVars.rev;
  let committing = false;
  let stateMessage;
  let channelState = "CONNECTING";
  let lastCommitTime = 0;
  let initialStartConnectTime = 0;
  let commitDelay = 500;
  const userId = initialUserInfo.userId;
  const prepareUserChangeset = /* @__PURE__ */ __name(() => {
    const data = editor.prepareUserChangeset();
    if (data.changeset) {
      const stamped = (0, import_stampAuthorOnInserts.stampAuthorOnInserts)(data.changeset, data.apool, userId);
      data.changeset = stamped.changeset;
      data.apool = stamped.apool;
    }
    return data;
  }, "prepareUserChangeset");
  const userSet = {};
  userSet[userId] = initialUserInfo;
  let isPendingRevision = false;
  const callbacks = {
    onUserJoin: /* @__PURE__ */ __name(() => {
    }, "onUserJoin"),
    onUserLeave: /* @__PURE__ */ __name(() => {
    }, "onUserLeave"),
    onUpdateUserInfo: /* @__PURE__ */ __name(() => {
    }, "onUpdateUserInfo"),
    onChannelStateChange: /* @__PURE__ */ __name(() => {
    }, "onChannelStateChange"),
    onClientMessage: /* @__PURE__ */ __name(() => {
    }, "onClientMessage"),
    onInternalAction: /* @__PURE__ */ __name(() => {
    }, "onInternalAction"),
    onConnectionTrouble: /* @__PURE__ */ __name(() => {
    }, "onConnectionTrouble"),
    onServerMessage: /* @__PURE__ */ __name(() => {
    }, "onServerMessage")
  };
  if (browser.firefox) {
    $(window).on("keydown", (evt) => {
      if (evt.which === 27) {
        evt.preventDefault();
      }
    });
  }
  const handleUserChanges = /* @__PURE__ */ __name(() => {
    if (editor.getInInternationalComposition()) {
      return;
    }
    const now = Date.now();
    if (!getSocket() || channelState === "CONNECTING") {
      if (channelState === "CONNECTING" && now - initialStartConnectTime > 2e4) {
        setChannelState("DISCONNECTED", "initsocketfail");
      } else {
        setTimeout(handleUserChanges, 1e3);
      }
      return;
    }
    if (committing) {
      if (now - lastCommitTime > 2e4) {
        setChannelState("DISCONNECTED", "slowcommit");
      } else if (now - lastCommitTime > 5e3) {
        callbacks.onConnectionTrouble("SLOW");
      } else {
        setTimeout(handleUserChanges, 3e3);
      }
      return;
    }
    const earliestCommit = lastCommitTime + commitDelay;
    if (now < earliestCommit) {
      setTimeout(handleUserChanges, earliestCommit - now);
      return;
    }
    let sentMessage = false;
    if (!isPendingRevision) {
      const userChangesData = prepareUserChangeset();
      if (userChangesData.changeset) {
        lastCommitTime = now;
        committing = true;
        stateMessage = {
          type: "USER_CHANGES",
          baseRev: rev,
          changeset: userChangesData.changeset,
          apool: userChangesData.apool
        };
        sendMessage(stateMessage);
        sentMessage = true;
        callbacks.onInternalAction("commitPerformed");
      }
    } else {
      setTimeout(handleUserChanges, 3e3);
    }
    if (sentMessage) {
      setTimeout(handleUserChanges, 3e3);
    }
  }, "handleUserChanges");
  const acceptCommit = /* @__PURE__ */ __name(() => {
    editor.applyPreparedChangesetToBase();
    stateMessage = null;
    setStateIdle();
    try {
      callbacks.onInternalAction("commitAcceptedByServer");
      callbacks.onConnectionTrouble("OK");
    } catch (err) {
    }
    handleUserChanges();
  }, "acceptCommit");
  const setUpSocket = /* @__PURE__ */ __name(() => {
    setChannelState("CONNECTED");
    doDeferredActions();
    initialStartConnectTime = Date.now();
  }, "setUpSocket");
  const sendMessage = /* @__PURE__ */ __name((msg) => {
    getSocket().emit(
      "message",
      {
        type: "COLLABROOM",
        component: "pad",
        data: msg
      }
    );
  }, "sendMessage");
  const serverMessageTaskQueue = new class {
    constructor() {
      this._promiseChain = Promise.resolve();
    }
    async enqueue(fn) {
      const taskPromise = this._promiseChain.then(fn);
      this._promiseChain = taskPromise.catch(() => {
      });
      return await taskPromise;
    }
  }();
  const handleMessageFromServer = /* @__PURE__ */ __name((evt) => {
    if (!getSocket()) return;
    if (!evt.data) return;
    const wrapper = evt;
    if (wrapper.type !== "COLLABROOM" && wrapper.type !== "CUSTOM") return;
    const msg = wrapper.data;
    if (msg.type === "NEW_CHANGES") {
      serverMessageTaskQueue.enqueue(async () => {
        await editor.getInInternationalComposition();
        const { newRev, changeset, author = "", apool } = msg;
        if (newRev !== rev + 1) {
          window.console.warn(`bad message revision on NEW_CHANGES: ${newRev} not ${rev + 1}`);
          return;
        }
        rev = newRev;
        editor.applyChangesToBase(changeset, author, apool);
      });
    } else if (msg.type === "ACCEPT_COMMIT") {
      serverMessageTaskQueue.enqueue(() => {
        const { newRev } = msg;
        if (![rev, rev + 1].includes(newRev)) {
          window.console.warn(`bad message revision on ACCEPT_COMMIT: ${newRev} not ${rev + 1}`);
          return;
        }
        rev = newRev;
        acceptCommit();
      });
    } else if (msg.type === "CLIENT_RECONNECT") {
      serverMessageTaskQueue.enqueue(() => {
        if (msg.noChanges) {
          setIsPendingRevision(false);
          return;
        }
        const { headRev, newRev, changeset, author = "", apool } = msg;
        if (newRev !== rev + 1) {
          window.console.warn(`bad message revision on CLIENT_RECONNECT: ${newRev} not ${rev + 1}`);
          return;
        }
        rev = newRev;
        if (author === pad.getUserId()) {
          acceptCommit();
        } else {
          editor.applyChangesToBase(changeset, author, apool);
        }
        if (newRev === headRev) {
          setIsPendingRevision(false);
        }
      });
    } else if (msg.type === "USER_NEWINFO") {
      const userInfo = msg.userInfo;
      const id = userInfo.userId;
      if (userSet[id]) {
        userSet[id] = userInfo;
        callbacks.onUpdateUserInfo(userInfo);
      } else {
        userSet[id] = userInfo;
        callbacks.onUserJoin(userInfo);
      }
      tellAceActiveAuthorInfo(userInfo);
    } else if (msg.type === "USER_LEAVE") {
      const userInfo = msg.userInfo;
      const id = userInfo.userId;
      if (userSet[id]) {
        delete userSet[userInfo.userId];
        fadeAceAuthorInfo(userInfo);
        callbacks.onUserLeave(userInfo);
      }
    } else if (msg.type === "CLIENT_MESSAGE") {
      callbacks.onClientMessage(msg.payload);
    } else if (msg.type === "CHAT_MESSAGE") {
      chat.addMessage(msg.message, true, false);
    } else if (msg.type === "CHAT_MESSAGES") {
      for (let i = msg.messages.length - 1; i >= 0; i--) {
        chat.addMessage(msg.messages[i], true, true);
      }
      if (!chat.gotInitalMessages) {
        chat.scrollDown();
        chat.gotInitalMessages = true;
        chat.historyPointer = clientVars.chatHead - msg.messages.length;
      }
      $("#chatloadmessagesball").css("display", "none");
      if (chat.historyPointer <= 0) {
        $("#chatloadmessagesbutton").css("display", "none");
      } else {
        $("#chatloadmessagesbutton").css("display", "block");
      }
    }
    if (msg.type.indexOf("USER_") > -1) {
      msg.payload = msg.userInfo;
    }
    if (msg.type === "NEW_CHANGES") msg.payload = msg;
    hooks.callAll(`handleClientMessage_${msg.type}`, { payload: msg.payload });
  }, "handleMessageFromServer");
  const updateUserInfo = /* @__PURE__ */ __name((userInfo) => {
    userInfo.userId = userId;
    userSet[userId] = userInfo;
    tellAceActiveAuthorInfo(userInfo);
    if (!getSocket()) return;
    sendMessage(
      {
        type: "USERINFO_UPDATE",
        userInfo
      }
    );
  }, "updateUserInfo");
  const tellAceActiveAuthorInfo = /* @__PURE__ */ __name((userInfo) => {
    tellAceAuthorInfo(userInfo.userId, userInfo.colorId);
  }, "tellAceActiveAuthorInfo");
  const tellAceAuthorInfo = /* @__PURE__ */ __name((userId2, colorId, inactive) => {
    if (typeof colorId === "number") {
      colorId = clientVars.colorPalette[colorId];
    }
    const cssColor = colorId;
    if (inactive) {
      editor.setAuthorInfo(userId2, {
        bgcolor: cssColor,
        fade: 0.5
      });
    } else {
      editor.setAuthorInfo(userId2, {
        bgcolor: cssColor
      });
    }
  }, "tellAceAuthorInfo");
  const fadeAceAuthorInfo = /* @__PURE__ */ __name((userInfo) => {
    tellAceAuthorInfo(userInfo.userId, userInfo.colorId, true);
  }, "fadeAceAuthorInfo");
  const getConnectedUsers = /* @__PURE__ */ __name(() => valuesArray(userSet), "getConnectedUsers");
  const tellAceAboutHistoricalAuthors = /* @__PURE__ */ __name((hadata) => {
    for (const [author, data] of Object.entries(hadata)) {
      if (!userSet[author]) {
        tellAceAuthorInfo(author, data.colorId, true);
      }
    }
  }, "tellAceAboutHistoricalAuthors");
  const setChannelState = /* @__PURE__ */ __name((newChannelState, moreInfo) => {
    if (newChannelState !== channelState) {
      channelState = newChannelState;
      callbacks.onChannelStateChange(channelState, moreInfo);
    }
  }, "setChannelState");
  const valuesArray = /* @__PURE__ */ __name((obj) => {
    const array = [];
    $.each(obj, (k, v) => {
      array.push(v);
    });
    return array;
  }, "valuesArray");
  let deferredActions = [];
  const defer = /* @__PURE__ */ __name((func, tag) => function(...args) {
    const action = /* @__PURE__ */ __name(() => {
      func.call(this, ...args);
    }, "action");
    action.tag = tag;
    if (channelState === "CONNECTING") {
      deferredActions.push(action);
    } else {
      action();
    }
  }, "defer");
  const doDeferredActions = /* @__PURE__ */ __name((tag) => {
    const newArray = [];
    for (let i = 0; i < deferredActions.length; i++) {
      const a = deferredActions[i];
      if (!tag || tag === a.tag) {
        a();
      } else {
        newArray.push(a);
      }
    }
    deferredActions = newArray;
  }, "doDeferredActions");
  const sendClientMessage = /* @__PURE__ */ __name((msg) => {
    sendMessage(
      {
        type: "CLIENT_MESSAGE",
        payload: msg
      }
    );
  }, "sendClientMessage");
  const getCurrentRevisionNumber = /* @__PURE__ */ __name(() => rev, "getCurrentRevisionNumber");
  const getMissedChanges = /* @__PURE__ */ __name(() => {
    const obj = {};
    obj.userInfo = userSet[userId];
    obj.baseRev = rev;
    if (committing && stateMessage) {
      obj.committedChangeset = stateMessage.changeset;
      obj.committedChangesetAPool = stateMessage.apool;
      editor.applyPreparedChangesetToBase();
    }
    const userChangesData = prepareUserChangeset();
    if (userChangesData.changeset) {
      obj.furtherChangeset = userChangesData.changeset;
      obj.furtherChangesetAPool = userChangesData.apool;
    }
    return obj;
  }, "getMissedChanges");
  const setStateIdle = /* @__PURE__ */ __name(() => {
    committing = false;
    callbacks.onInternalAction("newlyIdle");
    schedulePerhapsCallIdleFuncs();
  }, "setStateIdle");
  const setIsPendingRevision = /* @__PURE__ */ __name((value) => {
    const wasPending = isPendingRevision;
    isPendingRevision = value;
    if (wasPending && !value) {
      handleUserChanges();
    }
  }, "setIsPendingRevision");
  const idleFuncs = [];
  const callWhenNotCommitting = /* @__PURE__ */ __name((func) => {
    idleFuncs.push(func);
    schedulePerhapsCallIdleFuncs();
  }, "callWhenNotCommitting");
  const schedulePerhapsCallIdleFuncs = /* @__PURE__ */ __name(() => {
    setTimeout(() => {
      if (!committing) {
        while (idleFuncs.length > 0) {
          const f = idleFuncs.shift();
          f();
        }
      }
    }, 0);
  }, "schedulePerhapsCallIdleFuncs");
  const self = {
    setOnUserJoin: /* @__PURE__ */ __name((cb) => {
      callbacks.onUserJoin = cb;
    }, "setOnUserJoin"),
    setOnUserLeave: /* @__PURE__ */ __name((cb) => {
      callbacks.onUserLeave = cb;
    }, "setOnUserLeave"),
    setOnUpdateUserInfo: /* @__PURE__ */ __name((cb) => {
      callbacks.onUpdateUserInfo = cb;
    }, "setOnUpdateUserInfo"),
    setOnChannelStateChange: /* @__PURE__ */ __name((cb) => {
      callbacks.onChannelStateChange = cb;
    }, "setOnChannelStateChange"),
    setOnClientMessage: /* @__PURE__ */ __name((cb) => {
      callbacks.onClientMessage = cb;
    }, "setOnClientMessage"),
    setOnInternalAction: /* @__PURE__ */ __name((cb) => {
      callbacks.onInternalAction = cb;
    }, "setOnInternalAction"),
    setOnConnectionTrouble: /* @__PURE__ */ __name((cb) => {
      callbacks.onConnectionTrouble = cb;
    }, "setOnConnectionTrouble"),
    updateUserInfo: defer(updateUserInfo),
    handleMessageFromServer,
    getConnectedUsers,
    sendClientMessage,
    sendMessage,
    getCurrentRevisionNumber,
    getMissedChanges,
    hasUnacceptedCommit: /* @__PURE__ */ __name(() => stateMessage != null, "hasUnacceptedCommit"),
    callWhenNotCommitting,
    addHistoricalAuthors: tellAceAboutHistoricalAuthors,
    setChannelState,
    setStateIdle,
    setIsPendingRevision,
    set commitDelay(ms) {
      commitDelay = ms;
    },
    get commitDelay() {
      return commitDelay;
    }
  };
  tellAceAboutHistoricalAuthors(serverVars.historicalAuthorData);
  tellAceActiveAuthorInfo(initialUserInfo);
  editor.setProperty("userAuthor", userId);
  editor.setBaseAttributedText(serverVars.initialAttributedText, serverVars.apool);
  editor.setUserChangeNotificationCallback(handleUserChanges);
  setUpSocket();
  return self;
}, "getCollabClient");
exports.getCollabClient = getCollabClient;
