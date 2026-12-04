"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var import_skin_toolbar_colors = require("./skin_toolbar_colors");
const containers = ["editor", "background", "toolbar"];
const colors = ["super-light", "light", "dark", "super-dark"];
const updateThemeColorMeta = /* @__PURE__ */ __name((newClasses) => {
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (!metas.length) return;
  const color = (0, import_skin_toolbar_colors.toolbarColorForTokens)(newClasses.join(" ").split(/\s+/).filter(Boolean));
  metas.forEach((meta) => {
    meta.setAttribute("content", color);
  });
}, "updateThemeColorMeta");
const updateSkinVariantsClasses = /* @__PURE__ */ __name((newClasses) => {
  const domsToUpdate = [
    $("html"),
    $("iframe[name=ace_outer]").contents().find("html"),
    $("iframe[name=ace_outer]").contents().find("iframe[name=ace_inner]").contents().find("html")
  ];
  const $hist = $("#history-frame");
  if ($hist.length) {
    domsToUpdate.push($hist.contents().find("html"));
    domsToUpdate.push($hist.contents().find("iframe[name=ace_outer]").contents().find("html"));
    domsToUpdate.push(
      $hist.contents().find("iframe[name=ace_outer]").contents().find("iframe[name=ace_inner]").contents().find("html")
    );
  }
  colors.forEach((color) => {
    containers.forEach((container) => {
      domsToUpdate.forEach((el) => {
        el.removeClass(`${color}-${container}`);
      });
    });
  });
  domsToUpdate.forEach((el) => {
    el.removeClass("full-width-editor");
  });
  domsToUpdate.forEach((el) => {
    el.addClass(newClasses.join(" "));
  });
  updateThemeColorMeta(newClasses);
}, "updateSkinVariantsClasses");
const isDarkMode = /* @__PURE__ */ __name(() => {
  return $("html").hasClass("super-dark-editor");
}, "isDarkMode");
const setDarkModeInLocalStorage = /* @__PURE__ */ __name((isDark) => {
  localStorage.setItem("ep_darkMode", isDark ? "true" : "false");
}, "setDarkModeInLocalStorage");
const isDarkModeEnabledInLocalStorage = /* @__PURE__ */ __name(() => {
  return localStorage.getItem("ep_darkMode") === "true";
}, "isDarkModeEnabledInLocalStorage");
const isWhiteModeEnabledInLocalStorage = /* @__PURE__ */ __name(() => {
  return localStorage.getItem("ep_darkMode") === "false";
}, "isWhiteModeEnabledInLocalStorage");
if (window.location.hash.toLowerCase() === "#skinvariantsbuilder") {
  $("#skin-variants").addClass("popup-show");
  const getNewClasses = /* @__PURE__ */ __name(() => {
    const newClasses = [];
    $("select.skin-variant-color").each(function() {
      newClasses.push(`${$(this).val()}-${$(this).data("container")}`);
    });
    if ($("#skin-variant-full-width").is(":checked")) newClasses.push("full-width-editor");
    $("#skin-variants-result").val(`"skinVariants": "${newClasses.join(" ")}",`);
    return newClasses;
  }, "getNewClasses");
  const updateCheckboxFromSkinClasses = /* @__PURE__ */ __name(() => {
    $("html").attr("class").split(" ").forEach((classItem) => {
      const container = classItem.substring(classItem.lastIndexOf("-") + 1, classItem.length);
      if (containers.indexOf(container) > -1) {
        const color = classItem.substring(0, classItem.lastIndexOf("-"));
        $(`.skin-variant-color[data-container="${container}"`).val(color);
      }
    });
    $("#skin-variant-full-width").prop("checked", $("html").hasClass("full-width-editor"));
  }, "updateCheckboxFromSkinClasses");
  $(".skin-variant").on("change", () => {
    updateSkinVariantsClasses(getNewClasses());
  });
  updateCheckboxFromSkinClasses();
  updateSkinVariantsClasses(getNewClasses());
}
exports.isDarkMode = isDarkMode;
exports.setDarkModeInLocalStorage = setDarkModeInLocalStorage;
exports.isWhiteModeEnabledInLocalStorage = isWhiteModeEnabledInLocalStorage;
exports.isDarkModeEnabledInLocalStorage = isDarkModeEnabledInLocalStorage;
exports.updateSkinVariantsClasses = updateSkinVariantsClasses;
