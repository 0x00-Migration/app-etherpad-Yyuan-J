"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const Security = require("./security");
const hooks = require("./pluginfw/hooks");
const _ = require("./underscore");
const lineAttributeMarker = require("./linestylefilter").lineAttributeMarker;
const semanticBlockSelector = "p,ul,ol,li,dl,h1,h2,h3,h4,h5,h6,pre,blockquote,table,figure,hr";
const noop = /* @__PURE__ */ __name(() => {
}, "noop");
const domline = {};
domline.addToLineClass = (lineClass, cls) => {
  cls.replace(/\S+/g, (c) => {
    if (c.indexOf("line:") === 0) {
      lineClass = (lineClass ? `${lineClass} ` : "") + c.substring(5);
    }
  });
  return lineClass;
};
domline.createDomLine = (nonEmpty, doesWrap, optBrowser, optDocument) => {
  const result = {
    node: null,
    appendSpan: noop,
    prepareForAdd: noop,
    notifyAdded: noop,
    clearSpans: noop,
    finishUpdate: noop,
    lineMarker: 0
  };
  const document = optDocument;
  if (document) {
    result.node = document.createElement("div");
  } else {
    result.node = {
      innerHTML: "",
      className: ""
    };
  }
  let html = [];
  let preHtml = "";
  let postHtml = "";
  let curHTML = null;
  const processSpaces = /* @__PURE__ */ __name((s) => domline.processSpaces(s, doesWrap), "processSpaces");
  const perTextNodeProcess = doesWrap ? _.identity : processSpaces;
  const perHtmlLineProcess = doesWrap ? processSpaces : _.identity;
  let lineClass = "ace-line";
  result.appendSpan = (txt, cls) => {
    let processedMarker = false;
    if (cls.indexOf(lineAttributeMarker) >= 0) {
      let listType = /(?:^| )list:(\S+)/.exec(cls);
      const start = /(?:^| )start:(\S+)/.exec(cls);
      _.map(hooks.callAll("aceDomLinePreProcessLineAttributes", {
        domline,
        cls
      }), (modifier) => {
        preHtml += modifier.preHtml;
        postHtml += modifier.postHtml;
        processedMarker |= modifier.processedMarker;
      });
      if (listType) {
        listType = listType[1];
        if (listType) {
          if (listType.indexOf("number") < 0) {
            preHtml += `<ul class="list-${Security.escapeHTMLAttribute(listType)}"><li>`;
            postHtml = `</li></ul>${postHtml}`;
          } else {
            if (start) {
              const startNum = Number.parseInt(start[1]);
              if (startNum === 1) {
                lineClass = `${lineClass} list-start-${listType}`;
              }
              const startAttr = Number.isNaN(startNum) ? "" : ` start="${Security.escapeHTMLAttribute(String(startNum))}"`;
              preHtml += `<ol${startAttr} class="list-${Security.escapeHTMLAttribute(listType)}"><li>`;
            } else {
              preHtml += `<ol class="list-${Security.escapeHTMLAttribute(listType)}"><li>`;
            }
            postHtml += "</li></ol>";
          }
        }
        processedMarker = true;
      }
      _.map(hooks.callAll("aceDomLineProcessLineAttributes", {
        domline,
        cls
      }), (modifier) => {
        preHtml += modifier.preHtml;
        postHtml += modifier.postHtml;
        processedMarker |= modifier.processedMarker;
      });
      if (processedMarker) {
        result.lineMarker += txt.length;
        return;
      }
    }
    let href = null;
    let simpleTags = null;
    if (cls.indexOf("url") >= 0) {
      cls = cls.replace(/(^| )url:(\S+)/g, (x0, space, url) => {
        href = url;
        return `${space}url`;
      });
    }
    if (cls.indexOf("tag") >= 0) {
      cls = cls.replace(/(^| )tag:(\S+)/g, (x0, space, tag) => {
        if (/^[a-z][a-z0-9-]*$/i.test(tag)) {
          if (!simpleTags) simpleTags = [];
          simpleTags.push(tag.toLowerCase());
        }
        return space + tag;
      });
    }
    let extraOpenTags = "";
    let extraCloseTags = "";
    _.map(hooks.callAll("aceCreateDomLine", {
      domline,
      cls
    }), (modifier) => {
      cls = modifier.cls;
      extraOpenTags += modifier.extraOpenTags;
      extraCloseTags = modifier.extraCloseTags + extraCloseTags;
    });
    if (!txt && cls) {
      lineClass = domline.addToLineClass(lineClass, cls);
    } else if (txt) {
      if (href) {
        const urn_schemes = new RegExp("^(about|geo|mailto|tel):");
        if (!~href.indexOf("://") && !urn_schemes.test(href)) {
          href = `http://${href}`;
        }
        const escapedHref = Security.escapeHTMLAttribute(href);
        extraOpenTags = `${extraOpenTags}<a href="${escapedHref}" rel="noreferrer noopener">`;
        extraCloseTags = `</a>${extraCloseTags}`;
      }
      if (simpleTags) {
        simpleTags.sort();
        extraOpenTags = `${extraOpenTags}<${simpleTags.join("><")}>`;
        simpleTags.reverse();
        extraCloseTags = `</${simpleTags.join("></")}>${extraCloseTags}`;
      }
      html.push(
        '<span class="',
        Security.escapeHTMLAttribute(cls || ""),
        '">',
        extraOpenTags,
        perTextNodeProcess(Security.escapeHTML(txt)),
        extraCloseTags,
        "</span>"
      );
    }
  };
  result.clearSpans = () => {
    html = [];
    lineClass = "ace-line";
    result.lineMarker = 0;
  };
  const writeHTML = /* @__PURE__ */ __name(() => {
    let newHTML = perHtmlLineProcess(html.join(""));
    if (!newHTML) {
      if (!document || !optBrowser) {
        newHTML += "&nbsp;";
      } else {
        newHTML += "<br/>";
      }
    }
    if (nonEmpty) {
      newHTML = (preHtml || "") + newHTML + (postHtml || "");
    }
    html = preHtml = postHtml = "";
    if (newHTML !== curHTML) {
      curHTML = newHTML;
      result.node.innerHTML = curHTML;
    }
    if (lineClass != null) result.node.className = lineClass;
    if (document && result.node.setAttribute) {
      if (result.node.querySelector(semanticBlockSelector)) {
        if (result.node.hasAttribute("role")) result.node.removeAttribute("role");
      } else if (result.node.getAttribute("role") !== "paragraph") {
        result.node.setAttribute("role", "paragraph");
      }
    }
    hooks.callAll("acePostWriteDomLineHTML", {
      node: result.node
    });
  }, "writeHTML");
  result.prepareForAdd = writeHTML;
  result.finishUpdate = writeHTML;
  return result;
};
domline.processSpaces = (s, doesWrap) => {
  if (s.indexOf("<") < 0 && !doesWrap) {
    return s.replace(/[ \u00a0]/g, "&nbsp;");
  }
  const parts = [];
  s.replace(/<[^>]*>?|[ \u00a0]|[^ \u00a0<]+/g, (m) => {
    parts.push(m);
  });
  if (doesWrap) {
    let endOfLine = true;
    let beforeSpace = false;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p === " ") {
        if (endOfLine || beforeSpace) parts[i] = "&nbsp;";
        endOfLine = false;
        beforeSpace = true;
      } else if (p.charAt(0) !== "<") {
        endOfLine = false;
        beforeSpace = false;
      }
    }
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p === " ") {
        parts[i] = "&nbsp;";
        break;
      } else if (p.charAt(0) !== "<") {
        break;
      }
    }
  } else {
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p === " ") {
        parts[i] = "&nbsp;";
      }
    }
  }
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === "\xA0") parts[i] = "&nbsp;";
  }
  return parts.join("");
};
exports.domline = domline;
