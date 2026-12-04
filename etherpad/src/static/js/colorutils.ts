"use strict";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
const colorutils = {};
colorutils.isCssHex = (cssColor) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(cssColor);
colorutils.css2triple = (cssColor) => {
  const sixHex = colorutils.css2sixhex(cssColor);
  const hexToFloat = /* @__PURE__ */ __name((hh) => Number(`0x${hh}`) / 255, "hexToFloat");
  return [
    hexToFloat(sixHex.substr(0, 2)),
    hexToFloat(sixHex.substr(2, 2)),
    hexToFloat(sixHex.substr(4, 2))
  ];
};
colorutils.css2sixhex = (cssColor) => {
  let h = /[0-9a-fA-F]+/.exec(cssColor)[0];
  if (h.length !== 6) {
    const a = h.charAt(0);
    const b = h.charAt(1);
    const c = h.charAt(2);
    h = a + a + b + b + c + c;
  }
  return h;
};
colorutils.triple2css = (triple) => {
  const floatToHex = /* @__PURE__ */ __name((n) => {
    const n2 = colorutils.clamp(Math.round(n * 255), 0, 255);
    return `0${n2.toString(16)}`.slice(-2);
  }, "floatToHex");
  return `#${floatToHex(triple[0])}${floatToHex(triple[1])}${floatToHex(triple[2])}`;
};
colorutils.clamp = (v, bot, top) => v < bot ? bot : v > top ? top : v;
colorutils.min3 = (a, b, c) => a < b ? a < c ? a : c : b < c ? b : c;
colorutils.max3 = (a, b, c) => a > b ? a > c ? a : c : b > c ? b : c;
colorutils.colorMin = (c) => colorutils.min3(c[0], c[1], c[2]);
colorutils.colorMax = (c) => colorutils.max3(c[0], c[1], c[2]);
colorutils.scale = (v, bot, top) => colorutils.clamp(bot + v * (top - bot), 0, 1);
colorutils.unscale = (v, bot, top) => colorutils.clamp((v - bot) / (top - bot), 0, 1);
colorutils.scaleColor = (c, bot, top) => [
  colorutils.scale(c[0], bot, top),
  colorutils.scale(c[1], bot, top),
  colorutils.scale(c[2], bot, top)
];
colorutils.unscaleColor = (c, bot, top) => [
  colorutils.unscale(c[0], bot, top),
  colorutils.unscale(c[1], bot, top),
  colorutils.unscale(c[2], bot, top)
];
colorutils.luminosity = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
colorutils.saturate = (c) => {
  const min = colorutils.colorMin(c);
  const max = colorutils.colorMax(c);
  if (max - min <= 0) return [1, 1, 1];
  return colorutils.unscaleColor(c, min, max);
};
colorutils.blend = (c1, c2, t) => [
  colorutils.scale(t, c1[0], c2[0]),
  colorutils.scale(t, c1[1], c2[1]),
  colorutils.scale(t, c1[2], c2[2])
];
colorutils.invert = (c) => [1 - c[0], 1 - c[1], 1 - c[2]];
colorutils.complementary = (c) => {
  const inv = colorutils.invert(c);
  return [
    inv[0] >= c[0] ? Math.min(inv[0] * 1.3, 1) : c[0] * 0.3,
    inv[1] >= c[1] ? Math.min(inv[1] * 1.59, 1) : c[1] * 0.59,
    inv[2] >= c[2] ? Math.min(inv[2] * 1.11, 1) : c[2] * 0.11
  ];
};
colorutils.relativeLuminance = (c) => {
  const toLinear = /* @__PURE__ */ __name((v) => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), "toLinear");
  return 0.2126 * toLinear(c[0]) + 0.7152 * toLinear(c[1]) + 0.0722 * toLinear(c[2]);
};
colorutils.contrastRatio = (c1, c2) => {
  const l1 = colorutils.relativeLuminance(c1);
  const l2 = colorutils.relativeLuminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const SKIN_TEXT_COLORS = {
  colibris: { darkRef: "#485365", lightRef: "#ffffff", darkOut: "var(--super-dark-color)", lightOut: "var(--super-light-color)" },
  default: { darkRef: "#222222", lightRef: "#ffffff", darkOut: "#222", lightOut: "#fff" }
};
const skinTextColors = /* @__PURE__ */ __name((skinName) => SKIN_TEXT_COLORS[skinName] || SKIN_TEXT_COLORS.default, "skinTextColors");
colorutils.textColorFromBackgroundColor = (bgcolor, skinName) => {
  const refs = skinTextColors(skinName);
  const triple = colorutils.css2triple(bgcolor);
  const ratioDark = colorutils.contrastRatio(triple, colorutils.css2triple(refs.darkRef));
  const ratioLight = colorutils.contrastRatio(triple, colorutils.css2triple(refs.lightRef));
  return ratioDark >= ratioLight ? refs.darkOut : refs.lightOut;
};
colorutils.ensureReadableBackground = (cssColor, skinName, minContrast) => {
  if (!colorutils.isCssHex(cssColor)) return cssColor;
  if (minContrast == null) minContrast = 4.5;
  const refs = skinTextColors(skinName);
  const dark = colorutils.css2triple(refs.darkRef);
  const light = colorutils.css2triple(refs.lightRef);
  const triple = colorutils.css2triple(cssColor);
  const ratioDark = colorutils.contrastRatio(triple, dark);
  const ratioLight = colorutils.contrastRatio(triple, light);
  if (Math.max(ratioDark, ratioLight) >= minContrast) return cssColor;
  const blendTarget = ratioDark >= ratioLight ? [1, 1, 1] : [0, 0, 0];
  const textRef = ratioDark >= ratioLight ? dark : light;
  for (let i = 1; i <= 20; i++) {
    const blended = colorutils.blend(triple, blendTarget, i * 0.05);
    if (colorutils.contrastRatio(blended, textRef) >= minContrast) {
      return colorutils.triple2css(blended);
    }
  }
  return colorutils.triple2css(blendTarget);
};
exports.colorutils = colorutils;
