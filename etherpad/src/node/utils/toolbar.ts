"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var import_underscore = require("underscore");
const removeItem = /* @__PURE__ */ __name((array, what) => {
  let ax;
  while ((ax = array.indexOf(what)) !== -1) {
    array.splice(ax, 1);
  }
  return array;
}, "removeItem");
const defaultButtonAttributes = /* @__PURE__ */ __name((name, overrides) => ({
  command: name,
  localizationId: `pad.toolbar.${name}.title`,
  class: `buttonicon buttonicon-${name}`
}), "defaultButtonAttributes");
const tag = /* @__PURE__ */ __name((name, attributes, contents) => {
  const aStr = tagAttributes(attributes);
  if ((0, import_underscore.isString)(contents) && contents.length > 0) {
    return `<${name}${aStr}>${contents}</${name}>`;
  } else {
    return `<${name}${aStr}></${name}>`;
  }
}, "tag");
const tagAttributes = /* @__PURE__ */ __name((attributes) => {
  attributes = (0, import_underscore.reduce)(attributes || {}, (o, val, name) => {
    if (!(0, import_underscore.isUndefined)(val)) {
      o[name] = val;
    }
    return o;
  }, {});
  return ` ${(0, import_underscore.map)(attributes, (val, name) => `${name}="${(0, import_underscore.escape)(val)}"`).join(" ")}`;
}, "tagAttributes");
class ButtonGroup {
  static {
    __name(this, "ButtonGroup");
  }
  buttons;
  constructor() {
    this.buttons = [];
  }
  static fromArray = /* @__PURE__ */ __name(function(array) {
    const btnGroup = new ButtonGroup();
    (0, import_underscore.each)(array, (btnName) => {
      const button = Button.load(btnName);
      btnGroup.addButton(button);
    });
    return btnGroup;
  }, "fromArray");
  addButton(button) {
    this.buttons.push(button);
    return this;
  }
  render() {
    if (this.buttons && this.buttons.length === 1) {
      this.buttons[0].grouping = "";
    } else if (this.buttons && this.buttons.length > 1) {
      (0, import_underscore.first)(this.buttons).grouping = "grouped-left";
      (0, import_underscore.last)(this.buttons).grouping = "grouped-right";
      (0, import_underscore.each)(this.buttons.slice(1, -1), (btn) => {
        btn.grouping = "grouped-middle";
      });
    }
    return (0, import_underscore.map)(this.buttons, (btn) => {
      if (btn) return btn.render();
    }).join("\n");
  }
}
class Button {
  static {
    __name(this, "Button");
  }
  attributes;
  grouping;
  constructor(attributes) {
    this.attributes = attributes;
    this.grouping = "";
  }
  static load(btnName) {
    const button = module.exports.availableButtons[btnName];
    try {
      if (button.constructor === Button || button.constructor === SelectButton) {
        return button;
      } else {
        return new Button(button);
      }
    } catch (e) {
      console.warn("Error loading button", btnName);
      return false;
    }
  }
  render() {
    const liAttributes = {
      "data-type": "button",
      "data-key": this.attributes.command,
      "role": "presentation"
    };
    return tag(
      "li",
      liAttributes,
      tag(
        "a",
        {
          "class": this.grouping,
          "role": "presentation",
          "data-l10n-id": this.attributes.localizationId
        },
        tag("button", {
          "class": ` ${this.attributes.class}`,
          "data-l10n-id": this.attributes.localizationId
        })
      )
    );
  }
}
class SelectButton extends Button {
  static {
    __name(this, "SelectButton");
  }
  options;
  constructor(attrs) {
    super(attrs);
    this.options = [];
  }
  addOption(value, text, attributes) {
    this.options.push({
      value,
      text,
      attributes
    });
    return this;
  }
  select(attributes) {
    const options = [];
    (0, import_underscore.each)(this.options, (opt) => {
      const a = (0, import_underscore.extend)({
        value: opt.value
      }, opt.attributes);
      options.push(tag("option", a, opt.text));
    });
    return tag("select", attributes, options.join(""));
  }
  render() {
    const attributes = {
      "id": this.attributes.id,
      "data-key": this.attributes.command,
      "data-type": "select",
      // See Button.render() above for the role="presentation" rationale.
      "role": "presentation"
    };
    return tag("li", attributes, this.select({ id: this.attributes.selectId }));
  }
}
class Separator {
  static {
    __name(this, "Separator");
  }
  constructor() {
  }
  render() {
    return tag("li", {
      "class": "separator",
      "role": "presentation",
      "aria-hidden": "true"
    });
  }
}
module.exports = {
  availableButtons: {
    bold: defaultButtonAttributes("bold"),
    italic: defaultButtonAttributes("italic"),
    underline: defaultButtonAttributes("underline"),
    strikethrough: defaultButtonAttributes("strikethrough"),
    orderedlist: {
      command: "insertorderedlist",
      localizationId: "pad.toolbar.ol.title",
      class: "buttonicon buttonicon-insertorderedlist"
    },
    unorderedlist: {
      command: "insertunorderedlist",
      localizationId: "pad.toolbar.ul.title",
      class: "buttonicon buttonicon-insertunorderedlist"
    },
    indent: defaultButtonAttributes("indent"),
    outdent: {
      command: "outdent",
      localizationId: "pad.toolbar.unindent.title",
      class: "buttonicon buttonicon-outdent"
    },
    undo: defaultButtonAttributes("undo"),
    redo: defaultButtonAttributes("redo"),
    clearauthorship: {
      command: "clearauthorship",
      localizationId: "pad.toolbar.clearAuthorship.title",
      class: "buttonicon buttonicon-clearauthorship"
    },
    importexport: {
      command: "import_export",
      localizationId: "pad.toolbar.import_export.title",
      class: "buttonicon buttonicon-import_export"
    },
    timeslider: {
      command: "showTimeSlider",
      localizationId: "pad.toolbar.timeslider.title",
      class: "buttonicon buttonicon-history"
    },
    savedrevision: defaultButtonAttributes("savedRevision"),
    settings: defaultButtonAttributes("settings"),
    embed: defaultButtonAttributes("embed"),
    showusers: defaultButtonAttributes("showusers"),
    home: defaultButtonAttributes("home"),
    timeslider_export: {
      command: "import_export",
      localizationId: "timeslider.toolbar.exportlink.title",
      class: "buttonicon buttonicon-import_export"
    },
    timeslider_settings: {
      command: "settings",
      localizationId: "pad.toolbar.settings.title",
      class: "buttonicon buttonicon-settings"
    },
    timeslider_returnToPad: {
      command: "timeslider_returnToPad",
      localizationId: "timeslider.toolbar.returnbutton",
      class: "buttontext"
    }
  },
  registerButton(buttonName, buttonInfo) {
    this.availableButtons[buttonName] = buttonInfo;
  },
  button: /* @__PURE__ */ __name((attributes) => new Button(attributes), "button"),
  separator: /* @__PURE__ */ __name(() => new Separator().render(), "separator"),
  selectButton: /* @__PURE__ */ __name((attributes) => new SelectButton(attributes), "selectButton"),
  /*
   * Valid values for whichMenu: 'left' | 'right' | 'timeslider-right'
   * Valid values for page:      'pad'  | 'timeslider'
   */
  menu(buttons, isReadOnly, whichMenu, page) {
    if (!buttons || buttons.length === 0 || !buttons[0]) {
      return "";
    }
    if (isReadOnly) {
      if (buttons[0].indexOf("bold") !== -1) {
        buttons = [];
      } else {
        removeItem(buttons[0], "savedrevision");
      }
    } else if (buttons[0].indexOf("savedrevision") === -1 && whichMenu === "right" && page === "pad") {
      buttons[0].push("savedrevision");
    }
    const groups = (0, import_underscore.map)(buttons, (group) => ButtonGroup.fromArray(group).render());
    return groups.join(this.separator());
  }
};
