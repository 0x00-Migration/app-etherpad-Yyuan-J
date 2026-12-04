var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
(function($) {
  $.fn.niceSelect = function(method) {
    if (typeof method == "string") {
      if (method == "update") {
        this.each(function() {
          var $select = $(this);
          var $dropdown = $(this).next(".nice-select");
          var open = $dropdown.hasClass("open");
          if ($dropdown.length) {
            $dropdown.remove();
            create_nice_select($select);
            if (open) {
              $select.next().trigger("click");
            }
          }
        });
      } else if (method == "destroy") {
        this.each(function() {
          var $select = $(this);
          var $dropdown = $(this).next(".nice-select");
          if ($dropdown.length) {
            $dropdown.remove();
            $select.css("display", "");
          }
        });
        if ($(".nice-select").length == 0) {
          $(document).off(".nice_select");
        }
      } else {
        console.log('Method "' + method + '" does not exist.');
      }
      return this;
    }
    this.hide();
    this.each(function() {
      var $select = $(this);
      if (!$select.next().hasClass("nice-select")) {
        create_nice_select($select);
      }
    });
    function create_nice_select($select) {
      $select.after(
        $("<div></div>").addClass("nice-select").addClass($select.attr("class") || "").addClass($select.attr("disabled") ? "disabled" : "").attr("tabindex", $select.attr("disabled") ? null : "0").html('<span class="current"></span><ul class="list thin-scrollbar"></ul>')
      );
      var $dropdown = $select.next();
      var $options = $select.find("option");
      var $selected = $select.find("option:selected");
      $dropdown.find(".current").html($selected.data("display") || $selected.text());
      $options.each(function(i) {
        var $option = $(this);
        var display = $option.data("display");
        $dropdown.find("ul").append(
          $("<li></li>").attr("data-value", $option.val()).attr("data-display", display || null).addClass("option" + ($option.is(":selected") ? " selected" : "") + ($option.is(":disabled") ? " disabled" : "")).html($option.text())
        );
      });
    }
    __name(create_nice_select, "create_nice_select");
    $(document).off(".nice_select");
    $(document).on("click.nice_select", ".nice-select", function(event) {
      var $dropdown = $(this);
      $(".nice-select").not($dropdown).removeClass("open");
      $dropdown.toggleClass("open");
      if ($dropdown.hasClass("open")) {
        $dropdown.find(".option");
        $dropdown.find(".focus").removeClass("focus");
        $dropdown.find(".selected").addClass("focus");
        if ($dropdown.closest(".toolbar").length > 0) {
          $dropdown.find(".list").css("left", $dropdown.offset().left);
          $dropdown.find(".list").css("top", $dropdown.offset().top + $dropdown.outerHeight());
          $dropdown.find(".list").css("min-width", $dropdown.outerWidth() + "px");
        }
        let $listHeight = $dropdown.find(".list").outerHeight();
        let $top = $dropdown.parent().offset().top;
        let $bottom = $("body").height() - $top;
        let $maxListHeight = $bottom - $dropdown.outerHeight() - 20;
        if ($maxListHeight < 200) {
          $dropdown.addClass("reverse");
          $maxListHeight = 250;
        } else {
          $dropdown.removeClass("reverse");
        }
        $dropdown.find(".list").css("max-height", $maxListHeight + "px");
        if ($dropdown.closest(".toolbar").length === 0 && $dropdown.closest(".popup-content").length > 0) {
          var rect = $dropdown[0].getBoundingClientRect();
          var $list = $dropdown.find(".list");
          $list.css("left", rect.left);
          $list.css("min-width", $dropdown.outerWidth() + "px");
          $list.css("bottom", "auto");
          $list.css("top", $dropdown.hasClass("reverse") ? rect.top - $maxListHeight - 5 : rect.bottom);
        }
      } else {
        $dropdown.trigger("focus");
      }
    });
    $(document).on("click.nice_select", function(event) {
      if ($(event.target).closest(".nice-select").length === 0) {
        $(".nice-select").removeClass("open").find(".option");
      }
    });
    $(document).on("click.nice_select", ".nice-select .option:not(.disabled)", function(event) {
      var $option = $(this);
      var $dropdown = $option.closest(".nice-select");
      $dropdown.find(".selected").removeClass("selected");
      $option.addClass("selected");
      var text = $option.data("display") || $option.text();
      $dropdown.find(".current").text(text);
      const $nativeSelect = $dropdown.prev("select");
      $nativeSelect.val($option.data("value")).trigger("change");
      $nativeSelect[0]?.dispatchEvent(new Event("change", { bubbles: true }));
    });
    $(document).on("keydown.nice_select", ".nice-select", function(event) {
      var $dropdown = $(this);
      var $focused_option = $($dropdown.find(".focus") || $dropdown.find(".list .option.selected"));
      if (event.keyCode == 32 || event.keyCode == 13) {
        if ($dropdown.hasClass("open")) {
          $focused_option.trigger("click");
        } else {
          $dropdown.trigger("click");
        }
        return false;
      } else if (event.keyCode == 40) {
        if (!$dropdown.hasClass("open")) {
          $dropdown.trigger("click");
        } else {
          var $next = $focused_option.nextAll(".option:not(.disabled)").first();
          if ($next.length > 0) {
            $dropdown.find(".focus").removeClass("focus");
            $next.addClass("focus");
          }
        }
        return false;
      } else if (event.keyCode == 38) {
        if (!$dropdown.hasClass("open")) {
          $dropdown.trigger("click");
        } else {
          var $prev = $focused_option.prevAll(".option:not(.disabled)").first();
          if ($prev.length > 0) {
            $dropdown.find(".focus").removeClass("focus");
            $prev.addClass("focus");
          }
        }
        return false;
      } else if (event.keyCode == 27) {
        if ($dropdown.hasClass("open")) {
          $dropdown.trigger("click");
        }
      } else if (event.keyCode == 9) {
        if ($dropdown.hasClass("open")) {
          return false;
        }
      }
    });
    var style = document.createElement("a").style;
    style.cssText = "pointer-events:auto";
    if (style.pointerEvents !== "auto") {
      $("html").addClass("no-csspointerevents");
    }
    return this;
  };
})(jQuery);
