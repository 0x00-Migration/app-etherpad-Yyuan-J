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
var import_html10n = __toESM(require("./vendors/html10n"));
const _ = require("./underscore");
const padmodals = require("./pad_modals").padmodals;
const colorutils = require("./colorutils").colorutils;
const loadBroadcastSliderJS = /* @__PURE__ */ __name((fireWhenAllScriptsAreLoaded) => {
  let BroadcastSlider;
  $("[data-key='timeslider_returnToPad'] > a > span").html(
    import_html10n.default.get("timeslider.toolbar.returnbutton")
  );
  (() => {
    let sliderLength = 1e3;
    let sliderPos = 0;
    let sliderActive = false;
    const slidercallbacks = [];
    const savedRevisions = [];
    let sliderPlaying = false;
    let playbackSpeed = "100";
    const getPlaybackDelay = /* @__PURE__ */ __name(() => {
      if (playbackSpeed !== "realtime") return Number(playbackSpeed);
      const path = window.revisionInfo.getPath(getSliderPosition(), getSliderPosition() + 1);
      if (path.status !== "complete" || path.times.length === 0) return null;
      const delay = Number(path.times[0]);
      return Number.isFinite(delay) ? Math.max(0, delay) : null;
    }, "getPlaybackDelay");
    const scheduleNextPlaybackStep = /* @__PURE__ */ __name(() => {
      const delay = getPlaybackDelay();
      if (delay == null) {
        setTimeout(() => {
          if (sliderPlaying) scheduleNextPlaybackStep();
        }, 100);
        return;
      }
      setTimeout(playButtonUpdater, delay);
    }, "scheduleNextPlaybackStep");
    const _callSliderCallbacks = /* @__PURE__ */ __name((newval) => {
      sliderPos = newval;
      for (let i = 0; i < slidercallbacks.length; i++) {
        slidercallbacks[i](newval);
      }
    }, "_callSliderCallbacks");
    const updateSliderElements = /* @__PURE__ */ __name(() => {
      for (let i = 0; i < savedRevisions.length; i++) {
        const position = parseInt(savedRevisions[i].attr("pos"));
        savedRevisions[i].css(
          "left",
          position * ($("#ui-slider-bar").width() - 2) / (sliderLength * 1) - 1
        );
      }
      $("#ui-slider-handle").css(
        "left",
        sliderPos * ($("#ui-slider-bar").width() - 2) / (sliderLength * 1)
      );
    }, "updateSliderElements");
    const addSavedRevision = /* @__PURE__ */ __name((position, info) => {
      const newSavedRevision = $("<div></div>");
      newSavedRevision.addClass("star");
      newSavedRevision.attr("pos", position);
      newSavedRevision.css(
        "left",
        position * ($("#ui-slider-bar").width() - 2) / (sliderLength * 1) - 1
      );
      $("#ui-slider-bar").append(newSavedRevision);
      newSavedRevision.on("mouseup", (evt) => {
        BroadcastSlider.setSliderPosition(position);
      });
      savedRevisions.push(newSavedRevision);
    }, "addSavedRevision");
    const onSlider = /* @__PURE__ */ __name((callback) => {
      slidercallbacks.push(callback);
    }, "onSlider");
    const getSliderPosition = /* @__PURE__ */ __name(() => sliderPos, "getSliderPosition");
    const setSliderPosition = /* @__PURE__ */ __name((newpos) => {
      newpos = Number(newpos);
      if (newpos < 0 || newpos > sliderLength) return;
      if (!newpos) {
        newpos = 0;
      }
      window.location.hash = `#${newpos}`;
      $("#ui-slider-handle").css(
        "left",
        newpos * ($("#ui-slider-bar").width() - 2) / (sliderLength * 1)
      );
      $("a.tlink").map(function() {
        $(this).attr("href", $(this).attr("thref").replace("%revision%", newpos));
      });
      $("#revision_label").html(import_html10n.default.get("timeslider.version", { version: newpos }));
      $("#leftstar, #leftstep").toggleClass("disabled", newpos === 0);
      $("#rightstar, #rightstep").toggleClass("disabled", newpos === sliderLength);
      sliderPos = newpos;
      _callSliderCallbacks(newpos);
    }, "setSliderPosition");
    const getSliderLength = /* @__PURE__ */ __name(() => sliderLength, "getSliderLength");
    const setSliderLength = /* @__PURE__ */ __name((newlength) => {
      sliderLength = newlength;
      updateSliderElements();
    }, "setSliderLength");
    const showReconnectUI = /* @__PURE__ */ __name(() => {
      padmodals.showModal("disconnected");
    }, "showReconnectUI");
    const setAuthors = /* @__PURE__ */ __name((authors) => {
      const authorsList = $("#authorsList");
      authorsList.empty();
      let numAnonymous = 0;
      let numNamed = 0;
      const colorsAnonymous = [];
      _.each(authors, (author) => {
        if (author) {
          const authorColor = clientVars.colorPalette[author.colorId] || author.colorId;
          if (author.name) {
            if (numNamed !== 0) authorsList.append(", ");
            const textColor = colorutils.textColorFromBackgroundColor(authorColor, clientVars.skinName);
            $("<span />").text(author.name || "unnamed").css("background-color", authorColor).css("color", textColor).addClass("author").appendTo(authorsList);
            numNamed++;
          } else {
            numAnonymous++;
            if (authorColor) colorsAnonymous.push(authorColor);
          }
        }
      });
      if (numAnonymous > 0) {
        const anonymousAuthorString = import_html10n.default.get("timeslider.unnamedauthors", { num: numAnonymous });
        if (numNamed !== 0) {
          authorsList.append(` + ${anonymousAuthorString}`);
        } else {
          authorsList.append(anonymousAuthorString);
        }
        if (colorsAnonymous.length > 0) {
          authorsList.append(" (");
          _.each(colorsAnonymous, (color, i) => {
            if (i > 0) authorsList.append(" ");
            $("<span>&nbsp;</span>").css("background-color", color).addClass("author author-anonymous").appendTo(authorsList);
          });
          authorsList.append(")");
        }
      }
      if (authors.length === 0) {
        authorsList.append(import_html10n.default.get("timeslider.toolbar.authorsList"));
      }
    }, "setAuthors");
    const playButtonUpdater = /* @__PURE__ */ __name(() => {
      if (sliderPlaying) {
        if (getSliderPosition() + 1 > sliderLength) {
          $("#playpause_button_icon").toggleClass("pause");
          sliderPlaying = false;
          return;
        }
        setSliderPosition(getSliderPosition() + 1);
        if (playbackSpeed === "realtime") {
          scheduleNextPlaybackStep();
        } else {
          setTimeout(playButtonUpdater, getPlaybackDelay());
        }
      }
    }, "playButtonUpdater");
    const playpause = /* @__PURE__ */ __name(() => {
      $("#playpause_button_icon").toggleClass("pause");
      if (!sliderPlaying) {
        if (getSliderPosition() === sliderLength) setSliderPosition(0);
        sliderPlaying = true;
        if (playbackSpeed === "realtime") {
          scheduleNextPlaybackStep();
        } else {
          playButtonUpdater();
        }
      } else {
        sliderPlaying = false;
      }
    }, "playpause");
    BroadcastSlider = {
      onSlider,
      getSliderPosition,
      setSliderPosition,
      getSliderLength,
      setSliderLength,
      setPlaybackSpeed: /* @__PURE__ */ __name((value) => {
        playbackSpeed = value;
      }, "setPlaybackSpeed"),
      getPlaybackSpeed: /* @__PURE__ */ __name(() => playbackSpeed, "getPlaybackSpeed"),
      isSliderActive: /* @__PURE__ */ __name(() => sliderActive, "isSliderActive"),
      playpause,
      addSavedRevision,
      showReconnectUI,
      setAuthors
    };
    fireWhenAllScriptsAreLoaded.push(() => {
      $(document).on("keyup", (e) => {
        if (!e) e = window.event;
        const code = e.keyCode || e.which;
        if (code === 37) {
          if (e.shiftKey) {
            $("#leftstar").trigger("click");
          } else {
            $("#leftstep").trigger("click");
          }
        } else if (code === 39) {
          if (e.shiftKey) {
            $("#rightstar").trigger("click");
          } else {
            $("#rightstep").trigger("click");
          }
        } else if (code === 32) {
          $("#playpause_button_icon").trigger("click");
        }
      });
      $(window).on("resize", () => {
        updateSliderElements();
      });
      $("#ui-slider-bar").on("mousedown", (evt) => {
        $("#ui-slider-handle").css("left", evt.clientX - $("#ui-slider-bar").offset().left);
        $("#ui-slider-handle").trigger(evt);
      });
      $("#ui-slider-handle").on("mousedown", function(evt) {
        this.startLoc = evt.clientX;
        this.currentLoc = parseInt($(this).css("left"));
        sliderActive = true;
        $(document).on("mousemove", (evt2) => {
          $(this).css("pointer", "move");
          let newloc = this.currentLoc + (evt2.clientX - this.startLoc);
          if (newloc < 0) newloc = 0;
          const maxPos = $("#ui-slider-bar").width() - 2;
          if (newloc > maxPos) newloc = maxPos;
          const version = Math.floor(newloc * sliderLength / maxPos);
          $("#revision_label").html(import_html10n.default.get("timeslider.version", { version }));
          $(this).css("left", newloc);
          if (getSliderPosition() !== version) _callSliderCallbacks(version);
        });
        $(document).on("mouseup", (evt2) => {
          $(document).off("mousemove");
          $(document).off("mouseup");
          sliderActive = false;
          let newloc = this.currentLoc + (evt2.clientX - this.startLoc);
          if (newloc < 0) newloc = 0;
          const maxPos = $("#ui-slider-bar").width() - 2;
          if (newloc > maxPos) newloc = maxPos;
          $(this).css("left", newloc);
          setSliderPosition(Math.floor(newloc * sliderLength / maxPos));
          if (parseInt($(this).css("left")) < 2) {
            $(this).css("left", "2px");
          } else {
            this.currentLoc = parseInt($(this).css("left"));
          }
        });
      });
      $("#playpause_button_icon").on("click", (evt) => {
        BroadcastSlider.playpause();
      });
      $(".stepper").on("click", function(evt) {
        switch ($(this).attr("id")) {
          case "leftstep":
            setSliderPosition(getSliderPosition() - 1);
            break;
          case "rightstep":
            setSliderPosition(getSliderPosition() + 1);
            break;
          case "leftstar": {
            let nextStar = 0;
            for (let i = 0; i < savedRevisions.length; i++) {
              const pos = parseInt(savedRevisions[i].attr("pos"));
              if (pos < getSliderPosition() && nextStar < pos) nextStar = pos;
            }
            setSliderPosition(nextStar);
            break;
          }
          case "rightstar": {
            let nextStar = sliderLength;
            for (let i = 0; i < savedRevisions.length; i++) {
              const pos = parseInt(savedRevisions[i].attr("pos"));
              if (pos > getSliderPosition() && nextStar > pos) nextStar = pos;
            }
            setSliderPosition(nextStar);
            break;
          }
        }
      });
      if (clientVars) {
        $("#timeslider-wrapper").show();
        if (window.location.hash.length > 1) {
          const hashRev = Number(window.location.hash.substr(1));
          if (!isNaN(hashRev)) {
            setTimeout(() => {
              setSliderPosition(hashRev);
            }, 1);
          }
        }
        setSliderLength(clientVars.collab_client_vars.rev);
        setSliderPosition(clientVars.collab_client_vars.rev);
        _.each(clientVars.savedRevisions, (revision) => {
          addSavedRevision(revision.revNum, revision);
        });
      }
    });
  })();
  BroadcastSlider.onSlider((loc) => {
    $("#viewlatest").html(
      `${loc === BroadcastSlider.getSliderLength() ? "Viewing" : "View"} latest content`
    );
  });
  return BroadcastSlider;
}, "loadBroadcastSliderJS");
exports.loadBroadcastSliderJS = loadBroadcastSliderJS;
