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
const padimpexp = /* @__PURE__ */ (() => {
  let pad;
  const addImportFrames = /* @__PURE__ */ __name(() => {
    $("#import .importframe").remove();
    const iframe = $("<iframe>").css("display", "none").attr("name", "importiframe").addClass("importframe");
    $("#import").append(iframe);
  }, "addImportFrames");
  const fileInputUpdated = /* @__PURE__ */ __name(() => {
    $("#importsubmitinput").addClass("throbbold");
    $("#importformfilediv").addClass("importformenabled");
    $("#importsubmitinput").prop("disabled", false);
    $("#importmessagefail").fadeOut("fast");
  }, "fileInputUpdated");
  const fileInputSubmit = /* @__PURE__ */ __name(function(e) {
    e.preventDefault();
    $("#importmessagefail").fadeOut("fast");
    if (!window.confirm(import_html10n.default.get("pad.impexp.confirmimport"))) return;
    $("#importsubmitinput").attr({ disabled: true }).val(import_html10n.default.get("pad.impexp.importing"));
    window.setTimeout(() => $("#importfileinput").attr({ disabled: true }), 0);
    $("#importarrow").stop(true, true).hide();
    $("#importstatusball").show();
    (async () => {
      const { code, message, data: { directDatabaseAccess } = {} } = await $.ajax({
        url: `${window.location.href.split("?")[0].split("#")[0]}/import`,
        method: "POST",
        data: new FormData(this),
        processData: false,
        contentType: false,
        dataType: "json",
        timeout: 25e3
      }).catch((err) => {
        if (err.responseJSON) return err.responseJSON;
        return { code: 2, message: "Unknown import error" };
      });
      if (code !== 0) {
        importErrorMessage(message);
      } else {
        $("#import_export").removeClass("popup-show");
        if (directDatabaseAccess) window.location.reload();
      }
      $("#importsubmitinput").prop("disabled", false).val(import_html10n.default.get("pad.impexp.importbutton"));
      window.setTimeout(() => $("#importfileinput").prop("disabled", false), 0);
      $("#importstatusball").hide();
      addImportFrames();
    })();
  }, "fileInputSubmit");
  const importErrorMessage = /* @__PURE__ */ __name((status) => {
    const known = [
      "convertFailed",
      "uploadFailed",
      "padHasData",
      "maxFileSize",
      "permission"
    ];
    const msg = import_html10n.default.get(`pad.impexp.${known.indexOf(status) !== -1 ? status : "copypaste"}`);
    const showError = /* @__PURE__ */ __name((fade) => {
      const popup = $("#importmessagefail").empty().append($("<strong>").css("color", "red").text(`${import_html10n.default.get("pad.impexp.importfailed")}: `)).append(document.createTextNode(msg));
      popup[fade ? "fadeIn" : "show"]();
    }, "showError");
    if ($("#importexport .importmessage").is(":visible")) {
      $("#importmessagesuccess").fadeOut("fast");
      $("#importmessagefail").fadeOut("fast", () => showError(true));
    } else {
      showError();
    }
  }, "importErrorMessage");
  function cantExport() {
    let type = $(this);
    if (type.hasClass("exporthrefpdf")) {
      type = "PDF";
    } else if (type.hasClass("exporthrefdoc")) {
      type = "Microsoft Word";
    } else if (type.hasClass("exporthrefodt")) {
      type = "OpenDocument";
    } else {
      type = "this file";
    }
    alert(import_html10n.default.get("pad.impexp.exportdisabled", { type }));
    return false;
  }
  __name(cantExport, "cantExport");
  const self = {
    init: /* @__PURE__ */ __name((_pad) => {
      pad = _pad;
      const padRootPath = /.*\/p\/[^/]+/.exec(document.location.pathname) || clientVars.padId;
      $("#importsubmitinput").val(import_html10n.default.get("pad.impexp.importbutton"));
      import_html10n.default.bind("localized", () => {
        $("#importsubmitinput").val(import_html10n.default.get("pad.impexp.importbutton"));
      });
      $("#exporthtmla").attr("href", `${padRootPath}/export/html`);
      $("#exportetherpada").attr("href", `${padRootPath}/export/etherpad`);
      $("#exportplaina").attr("href", `${padRootPath}/export/txt`);
      const wordFormat = clientVars.docxExport ? "docx" : "doc";
      $("#exportworda").attr("href", `${padRootPath}/export/${wordFormat}`);
      $("#exportpdfa").attr("href", `${padRootPath}/export/pdf`);
      if (clientVars.exportAvailable === "no") {
        $("#exportopena").remove();
        $("#importmessagenoconverter").prop("hidden", false);
      } else {
        $("#exportopena").attr("href", `${padRootPath}/export/odt`);
      }
      addImportFrames();
      $("#importfileinput").on("change", fileInputUpdated);
      $("#importform").off("submit").on("submit", fileInputSubmit);
      $(".disabledexport").on("click", cantExport);
    }, "init"),
    disable: /* @__PURE__ */ __name(() => {
      $("#impexp-disabled-clickcatcher").show();
      $("#import").css("opacity", 0.5);
      $("#impexp-export").css("opacity", 0.5);
    }, "disable"),
    enable: /* @__PURE__ */ __name(() => {
      $("#impexp-disabled-clickcatcher").hide();
      $("#import").css("opacity", 1);
      $("#impexp-export").css("opacity", 1);
    }, "enable")
  };
  return self;
})();
exports.padimpexp = padimpexp;
