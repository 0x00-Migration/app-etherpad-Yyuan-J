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
var import_pad_utils = __toESM(require("./pad_utils"));
var import_html10n = __toESM(require("./vendors/html10n"));
const hooks = require("./pluginfw/hooks");
const chat = require("./chat").chat;
let myUserInfo = {};
let colorPickerOpen = false;
let colorPickerSetup = false;
const paduserlist = (() => {
  const rowManager = (() => {
    const nextRowId = /* @__PURE__ */ __name(() => `usertr${nextRowId.counter++}`, "nextRowId");
    nextRowId.counter = 1;
    const rowsFadingOut = [];
    const rowsFadingIn = [];
    const rowsPresent = [];
    const ANIMATION_START = -12;
    const ANIMATION_END = 12;
    const animateStep = /* @__PURE__ */ __name(() => {
      for (let i = rowsFadingIn.length - 1; i >= 0; i--) {
        const row = rowsFadingIn[i];
        const step = ++row.animationStep;
        const animHeight = getAnimationHeight(step, row.animationPower);
        const node = rowNode(row);
        const baseOpacity = row.opacity === void 0 ? 1 : row.opacity;
        if (step <= -OPACITY_STEPS) {
          node.find("td").height(animHeight);
        } else if (step === -OPACITY_STEPS + 1) {
          node.empty().append(createUserRowTds(animHeight, row.data)).find("td").css("opacity", baseOpacity * 1 / OPACITY_STEPS);
        } else if (step < 0) {
          node.find("td").css("opacity", baseOpacity * (OPACITY_STEPS - -step) / OPACITY_STEPS).height(animHeight);
        } else if (step === 0) {
          node.empty().append(createUserRowTds(animHeight, row.data)).find("td").css("opacity", baseOpacity * 1).height(animHeight);
          rowsFadingIn.splice(i, 1);
        }
      }
      for (let i = rowsFadingOut.length - 1; i >= 0; i--) {
        const row = rowsFadingOut[i];
        const step = ++row.animationStep;
        const node = rowNode(row);
        const animHeight = getAnimationHeight(step, row.animationPower);
        const baseOpacity = row.opacity === void 0 ? 1 : row.opacity;
        if (step < OPACITY_STEPS) {
          node.find("td").css("opacity", baseOpacity * (OPACITY_STEPS - step) / OPACITY_STEPS).height(animHeight);
        } else if (step === OPACITY_STEPS) {
          node.empty().append(createEmptyRowTds(animHeight));
        } else if (step <= ANIMATION_END) {
          node.find("td").height(animHeight);
        } else {
          rowsFadingOut.splice(i, 1);
          node.remove();
        }
      }
      handleOtherUserInputs();
      return rowsFadingIn.length > 0 || rowsFadingOut.length > 0;
    }, "animateStep");
    const getAnimationHeight = /* @__PURE__ */ __name((step, power) => {
      let a = Math.abs(step / 12);
      if (power === 2) a **= 2;
      else if (power === 3) a **= 3;
      else if (power === 4) a **= 4;
      else if (power >= 5) a **= 5;
      return Math.round(26 * (1 - a));
    }, "getAnimationHeight");
    const OPACITY_STEPS = 6;
    const ANIMATION_STEP_TIME = 20;
    const LOWER_FRAMERATE_FACTOR = 2;
    const { scheduleAnimation } = import_pad_utils.default.makeAnimationScheduler(animateStep, ANIMATION_STEP_TIME, LOWER_FRAMERATE_FACTOR);
    const NUMCOLS = 4;
    const createEmptyRowTds = /* @__PURE__ */ __name((height) => $("<td>").attr("colspan", NUMCOLS).css("border", 0).css("height", `${height}px`), "createEmptyRowTds");
    const isNameEditable = /* @__PURE__ */ __name((data) => !data.name && data.status !== "Disconnected", "isNameEditable");
    const replaceUserRowContents = /* @__PURE__ */ __name((tr, height, data) => {
      const tds = createUserRowTds(height, data);
      if (isNameEditable(data) && tr.find("td.usertdname input:enabled").length > 0) {
        tds.each((i, td) => {
          const oldTd = $(tr.find("td").get(i));
          if (!oldTd.hasClass("usertdname")) {
            oldTd.replaceWith(td);
          } else {
            $(td).remove();
          }
        });
      } else {
        tr.empty().append(tds);
      }
      return tr;
    }, "replaceUserRowContents");
    const createUserRowTds = /* @__PURE__ */ __name((height, data) => {
      let name;
      if (data.name) {
        name = document.createTextNode(data.name);
      } else {
        name = $("<input>").attr("data-l10n-id", "pad.userlist.unnamed").attr("type", "text").attr("maxlength", "128").addClass("editempty").addClass("newinput").attr("value", import_html10n.default.get("pad.userlist.unnamed"));
        if (isNameEditable(data)) name.attr("disabled", "disabled");
      }
      return $().add($("<td>").css("height", `${height}px`).addClass("usertdswatch").append($("<div>").addClass("swatch").css("background", import_pad_utils.default.escapeHtml(data.color)).html("&nbsp;"))).add($("<td>").css("height", `${height}px`).addClass("usertdname").append(name)).add($("<td>").css("height", `${height}px`).addClass("activity").text(data.activity));
    }, "createUserRowTds");
    const createRow = /* @__PURE__ */ __name((id, contents, authorId) => $("<tr>").attr("data-authorId", authorId).attr("id", id).append(contents), "createRow");
    const rowNode = /* @__PURE__ */ __name((row) => $(`#${row.domId}`), "rowNode");
    const handleRowData = /* @__PURE__ */ __name((row) => {
      if (row.data && row.data.status === "Disconnected") {
        row.opacity = 0.5;
      } else {
        delete row.opacity;
      }
    }, "handleRowData");
    const handleOtherUserInputs = /* @__PURE__ */ __name(() => {
      $("#otheruserstable input.newinput").each(function() {
        const input = $(this);
        const tr = input.closest("tr");
        if (tr.length > 0) {
          const index = tr.parent().children().index(tr);
          if (index >= 0 && rowsPresent.length > index) {
            const userId = rowsPresent[index].data.id;
            rowManagerMakeNameEditor($(this), userId);
          }
        }
      }).removeClass("newinput");
    }, "handleOtherUserInputs");
    const insertRow = /* @__PURE__ */ __name((position, data, animationPower) => {
      position = Math.max(0, Math.min(rowsPresent.length, position));
      animationPower = animationPower === void 0 ? 4 : animationPower;
      const domId = nextRowId();
      const row = {
        data,
        animationStep: ANIMATION_START,
        domId,
        animationPower
      };
      const authorId = data.id;
      handleRowData(row);
      rowsPresent.splice(position, 0, row);
      let tr;
      if (animationPower === 0) {
        tr = createRow(domId, createUserRowTds(getAnimationHeight(0), data), authorId);
        row.animationStep = 0;
      } else {
        rowsFadingIn.push(row);
        tr = createRow(domId, createEmptyRowTds(getAnimationHeight(ANIMATION_START)), authorId);
      }
      $("table#otheruserstable").show();
      if (position === 0) {
        $("table#otheruserstable").prepend(tr);
      } else {
        rowNode(rowsPresent[position - 1]).after(tr);
      }
      if (animationPower !== 0) {
        scheduleAnimation();
      }
      handleOtherUserInputs();
      return row;
    }, "insertRow");
    const updateRow = /* @__PURE__ */ __name((position, data) => {
      const row = rowsPresent[position];
      if (row) {
        row.data = data;
        handleRowData(row);
        if (row.animationStep === 0) {
          const tr = rowNode(row);
          replaceUserRowContents(tr, getAnimationHeight(0), row.data).find("td").css("opacity", row.opacity === void 0 ? 1 : row.opacity);
          handleOtherUserInputs();
        }
      }
    }, "updateRow");
    const removeRow = /* @__PURE__ */ __name((position, animationPower) => {
      animationPower = animationPower === void 0 ? 4 : animationPower;
      const row = rowsPresent[position];
      if (row) {
        rowsPresent.splice(position, 1);
        if (animationPower === 0) {
          rowNode(row).remove();
        } else {
          row.animationStep = -row.animationStep;
          row.animationPower = animationPower;
          rowsFadingOut.push(row);
          scheduleAnimation();
        }
      }
      if (rowsPresent.length === 0) {
        $("table#otheruserstable").hide();
      }
    }, "removeRow");
    const moveRow = /* @__PURE__ */ __name((oldPosition, newPosition, animationPower) => {
      animationPower = animationPower === void 0 ? 1 : animationPower;
      const row = rowsPresent[oldPosition];
      if (row && oldPosition !== newPosition) {
        const rowData = row.data;
        removeRow(oldPosition, animationPower);
        insertRow(newPosition, rowData, animationPower);
      }
    }, "moveRow");
    const self2 = {
      insertRow,
      removeRow,
      moveRow,
      updateRow
    };
    return self2;
  })();
  const otherUsersInfo = [];
  const otherUsersData = [];
  const rowManagerMakeNameEditor = /* @__PURE__ */ __name((jnode, userId) => {
    setUpEditable(jnode, () => {
      const existingIndex = findExistingIndex(userId);
      if (existingIndex >= 0) {
        return otherUsersInfo[existingIndex].name || "";
      } else {
        return "";
      }
    }, (newName) => {
      if (!newName) {
        jnode.addClass("editempty");
        jnode.val(import_html10n.default.get("pad.userlist.unnamed"));
      } else {
        jnode.attr("disabled", "disabled");
        pad2.suggestUserName(userId, newName);
      }
    });
  }, "rowManagerMakeNameEditor");
  const findExistingIndex = /* @__PURE__ */ __name((userId) => {
    let existingIndex = -1;
    for (let i = 0; i < otherUsersInfo.length; i++) {
      if (otherUsersInfo[i].userId === userId) {
        existingIndex = i;
        break;
      }
    }
    return existingIndex;
  }, "findExistingIndex");
  const setUpEditable = /* @__PURE__ */ __name((jqueryNode, valueGetter, valueSetter) => {
    jqueryNode.on("focus", (evt) => {
      const oldValue = valueGetter();
      if (jqueryNode.val() !== oldValue) {
        jqueryNode.val(oldValue);
      }
      jqueryNode.addClass("editactive").removeClass("editempty");
    });
    jqueryNode.on("blur", (evt) => {
      const newValue = jqueryNode.removeClass("editactive").val();
      valueSetter(newValue);
    });
    import_pad_utils.default.bindEnterAndEscape(jqueryNode, () => {
      jqueryNode.trigger("blur");
    }, () => {
      jqueryNode.val(valueGetter()).trigger("blur");
    });
    jqueryNode.prop("disabled", false).addClass("editable");
  }, "setUpEditable");
  let pad2 = void 0;
  const self = {
    init: /* @__PURE__ */ __name((myInitialUserInfo, _pad) => {
      pad2 = _pad;
      self.setMyUserInfo(myInitialUserInfo);
      if ($("#online_count").length === 0) {
        $("#editbar [data-key=showusers] > a").append(
          '<span id="online_count" role="status" aria-live="polite">1</span>'
        );
      }
      self.updateNumberOfOnlineUsers();
      if (import_html10n.default && typeof import_html10n.default.bind === "function") {
        import_html10n.default.bind("localized", () => self.updateNumberOfOnlineUsers());
      }
      $("#otheruserstable tr").remove();
      $("#myusernameedit").addClass("myusernameedithoverable");
      setUpEditable($("#myusernameedit"), () => myUserInfo.name || "", (newValue) => {
        myUserInfo.name = newValue;
        pad2.notifyChangeName(newValue);
        window.setTimeout(() => {
          self.renderMyUserInfo();
        }, 0);
      });
      $("#otheruserstable").on("click", "tr[data-authorId]", async function(event) {
        if ($(event.target).closest(".usertdswatch").length) return;
        if ($(event.target).closest("input, textarea, select, button, a, [contenteditable=true]").length) return;
        const tr = $(this);
        const authorId = tr.attr("data-authorId");
        if (!authorId) return;
        const name = (tr.find(".usertdname").text() || "").trim();
        let prefill = name ? `@${name.replace(/\s+/g, "_")} ` : "";
        try {
          const transforms = await hooks.aCallAll(
            "chatPrefillFromUser",
            { authorId, name, prefill }
          );
          if (Array.isArray(transforms)) {
            for (const tr2 of transforms) {
              if (typeof tr2 === "string" && tr2.length > 0) {
                prefill = tr2;
                break;
              }
            }
          }
        } catch {
        }
        try {
          chat.show();
        } catch {
        }
        setTimeout(() => {
          const $input = $("#chatinput");
          if (!$input.length) return;
          const current = $input.val() || "";
          if (!current.trim() || /^@\S+\s*$/.test(current.trim())) {
            $input.val(prefill);
          } else if (!current.includes(prefill.trim())) {
            $input.val(`${current.trimEnd()} ${prefill}`);
          }
          $input.trigger("focus");
          const elem = $input[0];
          try {
            elem.setSelectionRange(elem.value.length, elem.value.length);
          } catch (_e) {
          }
        }, 50);
      });
      $("#myswatchbox").on("click", showColorPicker);
      $("#mycolorpicker .pickerswatchouter").on("click", function() {
        $("#mycolorpicker .pickerswatchouter").removeClass("picked");
        $(this).addClass("picked");
      });
      $("#mycolorpickersave").on("click", () => {
        closeColorPicker(true);
      });
      $("#mycolorpickercancel").on("click", () => {
        closeColorPicker(false);
      });
    }, "init"),
    usersOnline: /* @__PURE__ */ __name(() => {
      const userList = [].concat(otherUsersInfo);
      userList.push(myUserInfo);
      return userList;
    }, "usersOnline"),
    users: /* @__PURE__ */ __name(() => {
      const userList = self.usersOnline();
      const historical = clientVars.collab_client_vars.historicalAuthorData;
      for (const [key, { userId }] of Object.entries(historical)) {
        let exists = false;
        userList.forEach((user) => {
          if (user.userId === userId) exists = true;
        });
        if (exists === false) {
          userList.push(historical[key]);
        }
      }
      return userList;
    }, "users"),
    setMyUserInfo: /* @__PURE__ */ __name((info) => {
      if (typeof info.colorId === "number") {
        info.colorId = clientVars.colorPalette[info.colorId];
      }
      myUserInfo = $.extend(
        {},
        info
      );
      self.renderMyUserInfo();
    }, "setMyUserInfo"),
    userJoinOrUpdate: /* @__PURE__ */ __name((info) => {
      if (!info.userId || info.userId === myUserInfo.userId) {
        return;
      }
      hooks.callAll("userJoinOrUpdate", {
        userInfo: info
      });
      const userData = {};
      userData.color = typeof info.colorId === "number" ? clientVars.colorPalette[info.colorId] : info.colorId;
      userData.name = info.name;
      userData.status = "";
      userData.activity = "";
      userData.id = info.userId;
      const existingIndex = findExistingIndex(info.userId);
      let numUsersBesides = otherUsersInfo.length;
      if (existingIndex >= 0) {
        numUsersBesides--;
      }
      const newIndex = import_pad_utils.default.binarySearch(numUsersBesides, (n) => {
        if (existingIndex >= 0 && n >= existingIndex) {
          n++;
        }
        const infoN = otherUsersInfo[n];
        const nameN = (infoN.name || "").toLowerCase();
        const nameThis = (info.name || "").toLowerCase();
        const idN = infoN.userId;
        const idThis = info.userId;
        return nameN > nameThis || nameN === nameThis && idN > idThis;
      });
      if (existingIndex >= 0) {
        if (existingIndex === newIndex) {
          otherUsersInfo[existingIndex] = info;
          otherUsersData[existingIndex] = userData;
          rowManager.updateRow(existingIndex, userData);
        } else {
          otherUsersInfo.splice(existingIndex, 1);
          otherUsersData.splice(existingIndex, 1);
          otherUsersInfo.splice(newIndex, 0, info);
          otherUsersData.splice(newIndex, 0, userData);
          rowManager.updateRow(existingIndex, userData);
          rowManager.moveRow(existingIndex, newIndex);
        }
      } else {
        otherUsersInfo.splice(newIndex, 0, info);
        otherUsersData.splice(newIndex, 0, userData);
        rowManager.insertRow(newIndex, userData);
      }
      self.updateNumberOfOnlineUsers();
    }, "userJoinOrUpdate"),
    updateNumberOfOnlineUsers: /* @__PURE__ */ __name(() => {
      let online = 1;
      for (let i = 0; i < otherUsersData.length; i++) {
        if (otherUsersData[i].status === "") {
          online++;
        }
      }
      if (localStorage.getItem("recentPads") != null) {
        const recentPadsList = JSON.parse(localStorage.getItem("recentPads"));
        const pathSegments = window.location.pathname.split("/");
        const padName = decodeURIComponent(pathSegments[pathSegments.length - 1]);
        const existingPad = recentPadsList.find((pad3) => pad3.name === padName);
        if (existingPad) {
          existingPad.members = online;
        }
        localStorage.setItem("recentPads", JSON.stringify(recentPadsList));
      }
      const $count = $("#online_count");
      $count.text(online);
      const label = import_html10n.default.get("pad.userlist.onlineCount", { count: online }) || `${online} connected user${online === 1 ? "" : "s"}`;
      $count.attr("aria-label", label);
      return online;
    }, "updateNumberOfOnlineUsers"),
    userLeave: /* @__PURE__ */ __name((info) => {
      const existingIndex = findExistingIndex(info.userId);
      if (existingIndex >= 0) {
        const userData = otherUsersData[existingIndex];
        userData.status = "Disconnected";
        rowManager.updateRow(existingIndex, userData);
        if (userData.leaveTimer) {
          window.clearTimeout(userData.leaveTimer);
        }
        const thisUserId = info.userId;
        const thisLeaveTimer = window.setTimeout(() => {
          const newExistingIndex = findExistingIndex(thisUserId);
          if (newExistingIndex >= 0) {
            const newUserData = otherUsersData[newExistingIndex];
            if (newUserData.status === "Disconnected" && newUserData.leaveTimer === thisLeaveTimer) {
              otherUsersInfo.splice(newExistingIndex, 1);
              otherUsersData.splice(newExistingIndex, 1);
              rowManager.removeRow(newExistingIndex);
              hooks.callAll("userLeave", {
                userInfo: info
              });
            }
          }
        }, 8e3);
        userData.leaveTimer = thisLeaveTimer;
      }
      self.updateNumberOfOnlineUsers();
    }, "userLeave"),
    renderMyUserInfo: /* @__PURE__ */ __name(() => {
      if (myUserInfo.name) {
        $("#myusernameedit").removeClass("editempty").val(myUserInfo.name);
      } else {
        $("#myusernameedit").attr("placeholder", import_html10n.default.get("pad.userlist.entername"));
      }
      if (colorPickerOpen) {
        $("#myswatchbox").addClass("myswatchboxunhoverable").removeClass("myswatchboxhoverable");
      } else {
        $("#myswatchbox").addClass("myswatchboxhoverable").removeClass("myswatchboxunhoverable");
      }
      $("#myswatch").css({ "background-color": myUserInfo.colorId });
      $("li[data-key=showusers] > a").css({ "box-shadow": `inset 0 0 30px ${myUserInfo.colorId}` });
    }, "renderMyUserInfo")
  };
  return self;
})();
const getColorPickerSwatchIndex = /* @__PURE__ */ __name((jnode) => $("#colorpickerswatches li").index(jnode), "getColorPickerSwatchIndex");
const closeColorPicker = /* @__PURE__ */ __name((accept) => {
  if (accept) {
    let newColor = $("#mycolorpickerpreview").css("background-color");
    const parts = newColor.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    if (parts) {
      delete parts[0];
      for (let i = 1; i <= 3; ++i) {
        parts[i] = parseInt(parts[i]).toString(16);
        if (parts[i].length === 1) parts[i] = `0${parts[i]}`;
      }
      newColor = `#${parts.join("")}`;
    }
    myUserInfo.colorId = newColor;
    pad.notifyChangeColor(newColor);
    paduserlist.renderMyUserInfo();
  } else {
  }
  colorPickerOpen = false;
  $("#mycolorpicker").removeClass("popup-show");
}, "closeColorPicker");
const showColorPicker = /* @__PURE__ */ __name(() => {
  $.farbtastic("#colorpicker").setColor(myUserInfo.colorId);
  if (!colorPickerOpen) {
    const palette = pad.getColorPalette();
    if (!colorPickerSetup) {
      const colorsList = $("#colorpickerswatches");
      for (let i = 0; i < palette.length; i++) {
        const li = $("<li>", {
          style: `background: ${palette[i]};`
        });
        li.appendTo(colorsList);
        li.on("click", (event) => {
          $("#colorpickerswatches li").removeClass("picked");
          $(event.target).addClass("picked");
          const newColorId = getColorPickerSwatchIndex($("#colorpickerswatches .picked"));
          pad.notifyChangeColor(newColorId);
        });
      }
      colorPickerSetup = true;
    }
    $("#mycolorpicker").addClass("popup-show");
    colorPickerOpen = true;
    $("#colorpickerswatches li").removeClass("picked");
    $($("#colorpickerswatches li")[myUserInfo.colorId]).addClass("picked");
  }
}, "showColorPicker");
exports.paduserlist = paduserlist;
